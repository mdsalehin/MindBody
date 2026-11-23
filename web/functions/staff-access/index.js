// staff-access: lets a studio owner invite staff and switch them off or on.
//
// POST invite  { fullName, email, role, phone?, canTeach? } -> { staffId, userId }
// POST status  { staffId, active }                          -> { staffId, status }
//
// Studio data (StaffMember, AuditLog) is written with the calling owner's own token, so the
// Data rules still apply. Creating and switching IAM accounts needs a machine token from the
// "pulse-staff-access" client credential, which only has the IAM invite / activate /
// deactivate / manage-roles permissions. Its secret is a Blocks secret (SVC_CLIENT_SECRET).
import { createBlocksClient } from "@seliseblocks/client";

// ---- Pure checks (tested in index.test.js) ----

/** The roles an owner may give. Owners themselves are created by the platform admin (phase 3). */
export const INVITE_ROLES = ["frontdesk", "instructor"];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Validates an invite request body. Returns the cleaned values or an error code the app translates. */
export function checkInvite(body) {
  const fullName = String(body?.fullName ?? "").trim().replace(/\s+/g, " ");
  const email = String(body?.email ?? "").trim().toLowerCase();
  const role = String(body?.role ?? "");
  const phone = String(body?.phone ?? "").trim();
  if (fullName.length < 2 || fullName.length > 80) return { ok: false, error: "bad_name" };
  if (!EMAIL.test(email) || email.length > 120) return { ok: false, error: "bad_email" };
  if (!INVITE_ROLES.includes(role)) return { ok: false, error: "bad_role" };
  // An instructor always teaches; front desk may tick it.
  const canTeach = role === "instructor" ? true : body?.canTeach === true;
  return { ok: true, value: { fullName, email, role, phone, canTeach } };
}

/** First name and the rest, for IAM's firstName / lastName. */
export function splitName(fullName) {
  const [firstName, ...rest] = fullName.split(" ");
  return { firstName, lastName: rest.join(" ") };
}

/** Whether `caller` (their own staff row) may switch `target` (a staff row) on or off. */
export function checkStatusChange(caller, target) {
  if (!target) return "not_found";
  if (target.studioId !== caller.studioId) return "not_found";
  if (target.itemId === caller.itemId || target.userId === caller.userId) return "not_yourself";
  if (!INVITE_ROLES.includes(target.role)) return "not_owner_rows";
  if (!target.userId) return "no_login";
  return undefined;
}

// ---- Blocks calls ----

const STAFF_FIELDS = ["studioId", "userId", "fullName", "email", "role", "status", "isArchived", "canTeach", "phone"];

const answer = (statusCode, body) => ({ statusCode, body });

function client(ctx, accessToken) {
  return createBlocksClient({
    apiUrl: ctx.env.API_URL,
    xBlocksKey: ctx.context.tenantId,
    accessToken: accessToken ? () => accessToken : undefined
  });
}

function items(response, plural) {
  return (response?.data?.[`get${plural}`]?.items ?? []).map((row) => ({ ...row, itemId: row.ItemId ?? row.itemId }));
}

function savedId(response) {
  return /"itemId":"([^"]+)"/.exec(JSON.stringify(response ?? {}))?.[1];
}

async function machineToken(ctx) {
  const response = await client(ctx).auth.oidc.clientCredentials({
    clientId: ctx.env.SVC_CLIENT_ID,
    clientSecret: ctx.env.SVC_CLIENT_SECRET
  });
  // IAM answers this grant in camelCase (accessToken); accept the OAuth spelling too.
  const token = response?.access_token ?? response?.accessToken;
  if (!token) {
    // Field names and IAM's error text only: never the secret or a token.
    ctx.log.error("machine token refused", { fields: Object.keys(response ?? {}), error: response?.error, description: response?.error_description });
    throw new Error(`machine token refused: ${response?.error ?? "no token"}`);
  }
  return token;
}

export default async function handler(input, ctx) {
  if (input.method !== "POST") return answer(405, { error: "post_only" });
  if (!ctx.context.isAuthenticated || !ctx.context.roles?.includes("owner")) return answer(403, { error: "owner_only" });

  const asOwner = client(ctx, await ctx.blocks.getAccessToken());
  const staff = asOwner.data.collection("StaffMember", { fields: STAFF_FIELDS });
  // The activity log is written only with the machine key (role pulse-service); nobody can edit it.
  const asService = client(ctx, await machineToken(ctx));
  const audit = asService.data.collection("AuditLog", { fields: ["studioId"] });

  // The caller's own staff row says which studio they run.
  const mine = items(await staff.list({ pageNo: 1, pageSize: 10, filter: { userId: ctx.context.userId } }), "StaffMembers")
    .find((row) => row.studioId && row.studioId !== "rule-test" && row.role === "owner" && row.status === "active" && !row.isArchived);
  if (!mine) return answer(403, { error: "no_studio" });

  const writeAudit = (action, entityId, before, after) => audit.create({
    studioId: mine.studioId, actorStaffId: mine.itemId, action, entity: "StaffMember", entityId,
    before: before ? JSON.stringify(before) : "", after: after ? JSON.stringify(after) : "", at: new Date().toISOString()
  });

  if (input.path === "invite") {
    const check = checkInvite(input.body);
    if (!check.ok) return answer(400, { error: check.error });
    const invite = check.value;

    const sameEmail = items(await staff.list({ pageNo: 1, pageSize: 10, filter: { studioId: mine.studioId, email: invite.email } }), "StaffMembers");
    if (sameEmail.length) return answer(409, { error: "already_staff" });

    // Creating the account without a password makes IAM send its activation email.
    const created = await asService.iam.users.create({ email: invite.email, ...splitName(invite.fullName), roles: ["clouduser", invite.role] });
    if (!created?.isSuccess || !created.itemId) {
      ctx.log.warn("iam create refused", { errors: created?.errors });
      return answer(409, { error: "email_taken" });
    }

    const row = { studioId: mine.studioId, fullName: invite.fullName, email: invite.email, phone: invite.phone, role: invite.role, canTeach: invite.canTeach, userId: created.itemId, status: "active", isArchived: false };
    const staffId = savedId(await staff.create(row));
    if (!staffId) return answer(500, { error: "staff_not_saved", userId: created.itemId });
    await writeAudit("staff.invited", staffId, null, { email: invite.email, role: invite.role });
    ctx.log.info("invited", { staffId, role: invite.role });
    return { staffId, userId: created.itemId };
  }

  if (input.path === "status") {
    const active = input.body?.active === true;
    const staffId = String(input.body?.staffId ?? "");
    const target = items(await staff.list({ pageNo: 1, pageSize: 1, filter: { ItemId: staffId } }), "StaffMembers")[0];
    const refused = checkStatusChange(mine, target);
    if (refused) return answer(refused === "not_found" ? 404 : 400, { error: refused });

    const result = active
      ? await asService.iam.users.activate({ userId: target.userId, reason: "Switched on by the studio owner" })
      : await asService.iam.users.deactivate({ userId: target.userId });
    if (result?.isSuccess === false) {
      ctx.log.warn("iam status refused", { errors: result?.errors });
      return answer(409, { error: "iam_refused" });
    }

    // IAM's activate also marks a never-activated invite as active, which kills its
    // activation link while the person still has no password. A reset email covers that
    // case; someone who already has a password can ignore it.
    if (active) await client(ctx).auth.recover({ email: target.email }).catch((error) => ctx.log.warn("reset email failed", { message: String(error) }));

    const status = active ? "active" : "disabled";
    await staff.update(staffId, { status });
    await writeAudit(active ? "staff.enabled" : "staff.disabled", staffId, { status: target.status }, { status });
    return { staffId, status };
  }

  return answer(404, { error: "unknown_path" });
}
