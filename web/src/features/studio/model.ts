import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recordStore } from "../../lib/blocks/records";
import type { WithId } from "../../lib/blocks/records";
import { useMyStudio } from "../../lib/studio/StudioProvider";

// Field names match blocks/data/schemas/*.json exactly.

/** businessType: "gym" (come any time, check in at the door) or "studio" (come for scheduled classes). */
export type Studio = {
  name: string; currencyCode: string; timeZone: string; primaryColor: string; logoUrl: string; freeCancelHours: number;
  businessType: string; phone: string; address: string; graceDays: number;
  /** Opening hours, local "HH:MM"; empty when not set. */
  opensAt: string; closesAt: string;
  /** The studio logo in Blocks Data Storage; empty when there is none. */
  logoFileId: string;
};
/** A gym member. phone is "+8801XXXXXXXXX"; phoneLast4 is kept for quick search. joinedOn is an ISO date. */
export type Member = {
  memberNo: string; fullName: string; phone: string; phoneLast4: string; email: string; gender: string;
  photoFileId: string; homeLocationId: string; joinedOn: string; notes: string; status: string;
  /** When it was removed (status "archived"); restorable from the bin for 30 days (FR-EASY-04). */
  archivedAt?: string | null;
  /** The member's own login (M2.3), set by "Give app login"; empty when they have none. */
  userId?: string | null;
};
/** A day the studio is closed (FR-SET-06); date is the local day "yyyy-mm-dd". */
export type Holiday = { date: string; reason: string; extendedPasses: boolean; isArchived: boolean; archivedAt?: string | null };
/** The owner's expense book (FR-BD-05). kind: rent | bill | salary | other; amount in whole taka; spentOn is the local day. */
export type Expense = { kind: string; amount: number; spentOn: string; isArchived: boolean; archivedAt?: string | null };
/** Someone who asked about prices (FR-GROW-07). followUpOn is the local day to call back, or empty. */
export type Enquiry = { fullName: string; phone: string; followUpOn: string; isArchived: boolean; archivedAt?: string | null; CreatedDate?: string | null };
/** A pass a member bought (or brought in by import). Money in whole taka; dates ISO. */
export type MemberPass = {
  memberId: string; passTypeId: string; startDate: string; endDate: string; visitsLeft: number;
  price: number; paid: number; due: number; status: string; soldByStaffId: string; promisedDate?: string | null;
  /** A freeze (FR-PAS-04): the dates of the latest freeze and the days frozen so far. */
  frozenFrom?: string | null; frozenUntil?: string | null; frozenDays?: number | null;
};
/** A cash payment. Never deleted: a mistake is voided with a reason (FR-SAFE-02). */
export type Payment = {
  memberId: string; memberPassId: string; amount: number; method: string; receiptNo: string; receivedByStaffId: string;
  receivedAt: string; status: string; voidReason: string; voidedByStaffId: string; voidedAt: string;
  /** Set when the day's cash close covered this payment; it is locked from then on (FR-PAY-04). */
  cashDayId: string;
  /** "payment" (default), "refund" (negative amount, FR-PAY-05) or "freeze-fee"; note holds a refund's reason. */
  kind?: string | null; note?: string | null;
  /** FR-PAY-08: written on paper and entered later; receivedAt is the stated time, enteredAt the real one. */
  backdated?: boolean | null; enteredAt?: string | null;
  /** The wallet transaction id (bKash/Nagad/Rocket) or a card/bank reference; empty for cash. */
  trxId?: string | null;
};
/** One staff member's cash handed over (FR-PAY-04). difference = counted - expected; a non-zero one has a note. */
/** "Who did what" (FR-SAFE-01). Written only by the server's machine key; nobody can edit it. before/after are JSON text. */
export type AuditLog = { actorStaffId: string; action: string; entity: string; entityId: string; before: string; after: string; at: string };
/** An email the app sent (or couldn't): receipt, expiry, due, void-alert, cash-alert. status: sent, no_email, failed. */
export type NoticeLog = { memberId: string; kind: string; channel: string; refId: string; sentAt: string; status: string };
/** A member's place in a class (M2.1). Written only by the booking function. */
export type Booking = {
  sessionId: string; memberId: string; memberPassId: string;
  /** booked | waitlist | cancelled | late-cancelled (later attended | no-show) */
  status: string; creditTaken: boolean; bookedAt: string; waitSince?: string | null; cancelledAt?: string | null; byStaffId: string; CreatedDate?: string | null;
};
export type CashDay = { staffId: string; date: string; expected: number; counted: number; difference: number; note: string; closedAt: string };
/** A visit at the desk. result: "ok", "grace" (let in after the pass ended) or "blocked" (kept too). */
export type CheckIn = { memberId: string; memberPassId: string; locationId: string; at: string; byStaffId: string; result: "ok" | "grace" | "blocked"; backdated?: boolean | null; enteredAt?: string | null };
/** kind "time": lasts durationDays. kind "visits": `visits` entries within durationDays. Money in whole taka. */
export type PassType = {
  name: string; kind: "time" | "visits"; durationDays: number; visits: number; price: number; admissionFee: number;
  isIntroOffer: boolean; coversClasses: boolean; allowFreeze: boolean; maxFreezeDays: number; freezeFee: number; isActive: boolean;
};
export type Location = { name: string; address: string; isArchived: boolean; archivedAt?: string | null };
export type Room = { locationId: string; name: string; capacity: number; isArchived: boolean; archivedAt?: string | null };
/** Same slugs as the Blocks IAM roles. */
export type StaffRole = "owner" | "frontdesk" | "instructor";
/** "disabled" when the owner switched the person off (their login is off too). */
export type StaffStatus = "active" | "disabled";
export type StaffMember = { fullName: string; email: string; phone: string; role: StaffRole; canTeach: boolean; isArchived: boolean; status: StaffStatus; userId: string };
export type ClassType = { name: string; description: string; durationMinutes: number; defaultCapacity: number; color: string; isArchived: boolean; archivedAt?: string | null };
export type ScheduleRule = {
  classTypeId: string; roomId: string; instructorId: string;
  /** 0 = Sunday ... 6 = Saturday (JavaScript Date.getDay()). */
  daysOfWeek: number[];
  /** Local start time, "HH:MM". */
  startTime: string;
  startDate: string;
  weeks: number;
  capacity: number;
};
export type SessionStatus = "Scheduled" | "Cancelled";
export type ClassSession = {
  ruleId: string; classTypeId: string; roomId: string; instructorId: string;
  startAt: string; endAt: string; capacity: number; status: SessionStatus;
};

export const stores = {
  studio: recordStore<Studio>("Studio", "Studios", ["name", "currencyCode", "timeZone", "primaryColor", "logoUrl", "freeCancelHours", "businessType", "phone", "address", "graceDays", "opensAt", "closesAt", "logoFileId"]),
  member: recordStore<Member>("Member", "Members", ["memberNo", "fullName", "phone", "phoneLast4", "email", "gender", "photoFileId", "homeLocationId", "joinedOn", "notes", "status", "archivedAt", "userId"]),
  // Blocks builds the plural by adding "s": MemberPass -> getMemberPasss (checked in dev).
  holiday: recordStore<Holiday>("Holiday", "Holidays", ["date", "reason", "extendedPasses", "isArchived", "archivedAt"]),
  expense: recordStore<Expense>("Expense", "Expenses", ["kind", "amount", "spentOn", "isArchived", "archivedAt"]),
  enquiry: recordStore<Enquiry>("Enquiry", "Enquirys", ["fullName", "phone", "followUpOn", "isArchived", "archivedAt", "CreatedDate"]),
  memberPass: recordStore<MemberPass>("MemberPass", "MemberPasss", ["memberId", "passTypeId", "startDate", "endDate", "visitsLeft", "price", "paid", "due", "status", "soldByStaffId", "promisedDate", "frozenFrom", "frozenUntil", "frozenDays"]),
  checkIn: recordStore<CheckIn>("CheckIn", "CheckIns", ["memberId", "memberPassId", "locationId", "at", "byStaffId", "result", "backdated", "enteredAt"]),
  payment: recordStore<Payment>("Payment", "Payments", ["memberId", "memberPassId", "amount", "method", "receiptNo", "receivedByStaffId", "receivedAt", "status", "voidReason", "voidedByStaffId", "voidedAt", "cashDayId", "kind", "note", "backdated", "enteredAt", "trxId"]),
  auditLog: recordStore<AuditLog>("AuditLog", "AuditLogs", ["actorStaffId", "action", "entity", "entityId", "before", "after", "at"]),
  booking: recordStore<Booking>("Booking", "Bookings", ["sessionId", "memberId", "memberPassId", "status", "creditTaken", "bookedAt", "waitSince", "cancelledAt", "byStaffId", "CreatedDate"]),
  noticeLog: recordStore<NoticeLog>("NoticeLog", "NoticeLogs", ["memberId", "kind", "channel", "refId", "sentAt", "status"]),
  cashDay: recordStore<CashDay>("CashDay", "CashDays", ["staffId", "date", "expected", "counted", "difference", "note", "closedAt"]),
  passType: recordStore<PassType>("PassType", "PassTypes", ["name", "kind", "durationDays", "visits", "price", "admissionFee", "isIntroOffer", "coversClasses", "allowFreeze", "maxFreezeDays", "freezeFee", "isActive"]),
  location: recordStore<Location>("Location", "Locations", ["name", "address", "isArchived", "archivedAt"]),
  room: recordStore<Room>("Room", "Rooms", ["locationId", "name", "capacity", "isArchived", "archivedAt"]),
  staff: recordStore<StaffMember>("StaffMember", "StaffMembers", ["fullName", "email", "phone", "role", "canTeach", "isArchived", "status", "userId"]),
  classType: recordStore<ClassType>("ClassType", "ClassTypes", ["name", "description", "durationMinutes", "defaultCapacity", "color", "isArchived", "archivedAt"]),
  rule: recordStore<ScheduleRule>("ScheduleRule", "ScheduleRules", ["classTypeId", "roomId", "instructorId", "daysOfWeek", "startTime", "startDate", "weeks", "capacity"]),
  session: recordStore<ClassSession>("ClassSession", "ClassSessions", ["ruleId", "classTypeId", "roomId", "instructorId", "startAt", "endAt", "capacity", "status"])
};

type StoreName = keyof typeof stores;
type RecordOf<K extends StoreName> = Parameters<(typeof stores)[K]["create"]>[1];

/** The signed-in person's studio id; every read and write below is limited to it. */
export function useStudioId(): string | undefined {
  return useMyStudio()?.studioId;
}

/** Loads every record of one table for the signed-in person's studio; cached by React Query. */
export function useRecords<K extends StoreName>(name: K) {
  const studioId = useStudioId();
  return useQuery({
    queryKey: ["records", studioId, name],
    queryFn: () => stores[name].listAll(studioId as string) as Promise<(RecordOf<K> & WithId)[]>,
    enabled: Boolean(studioId)
  });
}

/** Create / update / delete for one table; new records go into the person's studio. */
export function useRecordMutations<K extends StoreName>(name: K) {
  const queryClient = useQueryClient();
  const studioId = useStudioId();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["records", studioId, name] });
    // The sidebar's studio name and the menu (gym or class studio) come from the studio context.
    if (name === "studio") await queryClient.invalidateQueries({ queryKey: ["my-studio"] });
  };
  const store = stores[name] as unknown as ReturnType<typeof recordStore<RecordOf<K>>>;
  return {
    create: useMutation({
      mutationFn: (input: RecordOf<K>) => {
        if (!studioId) throw new Error("No studio for this account.");
        return store.create(studioId, input);
      },
      onSuccess: refresh
    }),
    update: useMutation({ mutationFn: ({ itemId, input }: { itemId: string; input: Partial<RecordOf<K>> }) => store.update(itemId, input), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (itemId: string) => store.remove(itemId), onSuccess: refresh })
  };
}

export function byId<T extends WithId>(rows: T[] | undefined): Map<string, T> {
  return new Map((rows ?? []).map((row) => [row.itemId, row]));
}
