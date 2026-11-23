// studio-admin: lets the platform admin open a new studio with its owner.
//
// POST create { studioName, businessType, ownerName, ownerEmail } -> { studioId, ownerUserId }
//
// Studio, StaffMember and AuditLog rows are written with the admin's own token, so the Data
// rules still apply. Creating the owner's IAM account needs the machine token from the
// "pulse-staff-access" client credential (the same one staff-access uses); its secret is a
// Blocks secret (SVC_CLIENT_SECRET), resolved as the caller, so platform-admin must be on
// that secret's access list.
import { createBlocksClient } from "@seliseblocks/client";

// ---- Pure checks (tested in index.test.js) ----

export const BUSINESS_TYPES = ["gym", "studio"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");

/** Validates a create request. Returns the cleaned values or an error code the app translates. */
export function checkCreate(body) {
  const studioName = clean(body?.studioName);
  const ownerName = clean(body?.ownerName);
  const ownerEmail = String(body?.ownerEmail ?? "").trim().toLowerCase();
  const businessType = String(body?.businessType ?? "");
  if (studioName.length < 2 || studioName.length > 60) return { ok: false, error: "bad_studio_name" };
  if (!BUSINESS_TYPES.includes(businessType)) return { ok: false, error: "bad_business_type" };
  if (ownerName.length < 2 || ownerName.length > 80) return { ok: false, error: "bad_name" };
  if (!EMAIL.test(ownerEmail) || ownerEmail.length > 120) return { ok: false, error: "bad_email" };
  return { ok: true, value: { studioName, businessType, ownerName, ownerEmail } };
}

/** A readable, unique studio id: "iron-temple-gym-7k2q". */
export function makeStudioId(studioName, random = Math.random) {
  const slug = studioName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "studio";
  const suffix = Array.from({ length: 4 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(random() * 31)]).join("");
  return `${slug}-${suffix}`;
}

/** First name and the rest, for IAM's firstName / lastName. */
export function splitName(fullName) {
  const [firstName, ...rest] = fullName.split(" ");
  return { firstName, lastName: rest.join(" ") };
}

/** The settings every new studio starts with; the owner changes them in Studio setup. */
export function newStudioRow(studioId, invite) {
  return {
    studioId, name: invite.studioName, businessType: invite.businessType,
    currencyCode: "BDT", timeZone: "Asia/Dhaka", graceDays: 3, freeCancelHours: 12,
    primaryColor: "#0d7a62", logoUrl: "", logoFileId: "", phone: "", address: "", isActive: true
  };
}

// ---- Blocks calls ----

const answer = (statusCode, body) => ({ statusCode, body });

function client(ctx, accessToken) {
  return createBlocksClient({
    apiUrl: ctx.env.API_URL,
    xBlocksKey: ctx.context.tenantId,
    accessToken: accessToken ? () => accessToken : undefined
  });
}

function savedId(response) {
  return /"itemId":"([^"]+)"/.exec(JSON.stringify(response ?? {}))?.[1];
}

async function machineToken(ctx) {
  const response = await client(ctx).auth.oidc.clientCredentials({ clientId: ctx.env.SVC_CLIENT_ID, clientSecret: ctx.env.SVC_CLIENT_SECRET });
  // IAM answers this grant in camelCase (accessToken); accept the OAuth spelling too.
  const token = response?.access_token ?? response?.accessToken;
  if (!token) {
    ctx.log.error("machine token refused", { fields: Object.keys(response ?? {}), error: response?.error });
    throw new Error("machine token refused");
  }
  return token;
}

export default async function handler(input, ctx) {
  if (input.method !== "POST") return answer(405, { error: "post_only" });
  if (!ctx.context.isAuthenticated || !ctx.context.roles?.includes("platform-admin")) return answer(403, { error: "admin_only" });
  if (input.path !== "create") return answer(404, { error: "unknown_path" });

  const check = checkCreate(input.body);
  if (!check.ok) return answer(400, { error: check.error });
  const invite = check.value;

  const asAdmin = client(ctx, await ctx.blocks.getAccessToken());
  const studios = asAdmin.data.collection("Studio", { fields: ["studioId", "name"] });
  const staff = asAdmin.data.collection("StaffMember", { fields: ["studioId"] });
  // The activity log is written only with the machine key (role pulse-service).

  const sameName = (await studios.list({ pageNo: 1, pageSize: 5, filter: { name: invite.studioName } }))?.data?.getStudios?.items ?? [];
  if (sameName.length) return answer(409, { error: "studio_name_taken" });

  // The owner's account first: without it the studio would have nobody to run it.
  // Created without a password, so IAM sends its activation email.
  const asService = client(ctx, await machineToken(ctx));
  const audit = asService.data.collection("AuditLog", { fields: ["studioId"] });
  const created = await asService.iam.users.create({ email: invite.ownerEmail, ...splitName(invite.ownerName), roles: ["clouduser", "owner"] });
  if (!created?.isSuccess || !created.itemId) {
    ctx.log.warn("iam create refused", { errors: created?.errors });
    return answer(409, { error: "email_taken" });
  }

  const studioId = makeStudioId(invite.studioName);
  const studioItemId = savedId(await studios.create(newStudioRow(studioId, invite)));
  if (!studioItemId) return answer(500, { error: "studio_not_saved", ownerUserId: created.itemId });

  const staffId = savedId(await staff.create({
    studioId, fullName: invite.ownerName, email: invite.ownerEmail, phone: "", role: "owner",
    canTeach: false, userId: created.itemId, status: "active", isArchived: false
  }));
  if (!staffId) return answer(500, { error: "owner_not_saved", studioId, ownerUserId: created.itemId });

  await audit.create({
    studioId, actorStaffId: "", action: "studio.created", entity: "Studio", entityId: studioItemId,
    before: "", after: JSON.stringify({ name: invite.studioName, ownerEmail: invite.ownerEmail, by: ctx.context.userId }), at: new Date().toISOString()
  });
  ctx.log.info("studio created", { studioId });
  return { studioId, ownerUserId: created.itemId };
}
