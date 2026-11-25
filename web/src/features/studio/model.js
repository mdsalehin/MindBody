import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { recordStore } from "../../lib/blocks/records";
import { useMyStudio } from "../../lib/studio/StudioProvider";
export const stores = {
    studio: recordStore("Studio", "Studios", ["name", "currencyCode", "timeZone", "primaryColor", "logoUrl", "freeCancelHours", "businessType", "phone", "address", "graceDays", "opensAt", "closesAt", "logoFileId"]),
    member: recordStore("Member", "Members", ["memberNo", "fullName", "phone", "phoneLast4", "email", "gender", "photoFileId", "homeLocationId", "joinedOn", "notes", "status", "archivedAt", "userId"]),
    // Blocks builds the plural by adding "s": MemberPass -> getMemberPasss (checked in dev).
    holiday: recordStore("Holiday", "Holidays", ["date", "reason", "extendedPasses", "isArchived", "archivedAt"]),
    memberPass: recordStore("MemberPass", "MemberPasss", ["memberId", "passTypeId", "startDate", "endDate", "visitsLeft", "price", "paid", "due", "status", "soldByStaffId", "promisedDate", "frozenFrom", "frozenUntil", "frozenDays"]),
    checkIn: recordStore("CheckIn", "CheckIns", ["memberId", "memberPassId", "locationId", "at", "byStaffId", "result", "backdated", "enteredAt"]),
    payment: recordStore("Payment", "Payments", ["memberId", "memberPassId", "amount", "method", "receiptNo", "receivedByStaffId", "receivedAt", "status", "voidReason", "voidedByStaffId", "voidedAt", "cashDayId", "kind", "note", "backdated", "enteredAt", "trxId"]),
    auditLog: recordStore("AuditLog", "AuditLogs", ["actorStaffId", "action", "entity", "entityId", "before", "after", "at"]),
    booking: recordStore("Booking", "Bookings", ["sessionId", "memberId", "memberPassId", "status", "creditTaken", "bookedAt", "waitSince", "cancelledAt", "byStaffId"]),
    noticeLog: recordStore("NoticeLog", "NoticeLogs", ["memberId", "kind", "channel", "refId", "sentAt", "status"]),
    cashDay: recordStore("CashDay", "CashDays", ["staffId", "date", "expected", "counted", "difference", "note", "closedAt"]),
    passType: recordStore("PassType", "PassTypes", ["name", "kind", "durationDays", "visits", "price", "admissionFee", "isIntroOffer", "coversClasses", "allowFreeze", "maxFreezeDays", "freezeFee", "isActive"]),
    location: recordStore("Location", "Locations", ["name", "address", "isArchived", "archivedAt"]),
    room: recordStore("Room", "Rooms", ["locationId", "name", "capacity", "isArchived", "archivedAt"]),
    staff: recordStore("StaffMember", "StaffMembers", ["fullName", "email", "phone", "role", "canTeach", "isArchived", "status", "userId"]),
    classType: recordStore("ClassType", "ClassTypes", ["name", "description", "durationMinutes", "defaultCapacity", "color", "isArchived", "archivedAt"]),
    rule: recordStore("ScheduleRule", "ScheduleRules", ["classTypeId", "roomId", "instructorId", "daysOfWeek", "startTime", "startDate", "weeks", "capacity"]),
    session: recordStore("ClassSession", "ClassSessions", ["ruleId", "classTypeId", "roomId", "instructorId", "startAt", "endAt", "capacity", "status"])
};
/** The signed-in person's studio id; every read and write below is limited to it. */
export function useStudioId() {
    return useMyStudio()?.studioId;
}
/** Loads every record of one table for the signed-in person's studio; cached by React Query. */
export function useRecords(name) {
    const studioId = useStudioId();
    return useQuery({
        queryKey: ["records", studioId, name],
        queryFn: () => stores[name].listAll(studioId),
        enabled: Boolean(studioId)
    });
}
/** Create / update / delete for one table; new records go into the person's studio. */
export function useRecordMutations(name) {
    const queryClient = useQueryClient();
    const studioId = useStudioId();
    const refresh = async () => {
        await queryClient.invalidateQueries({ queryKey: ["records", studioId, name] });
        // The sidebar's studio name and the menu (gym or class studio) come from the studio context.
        if (name === "studio")
            await queryClient.invalidateQueries({ queryKey: ["my-studio"] });
    };
    const store = stores[name];
    return {
        create: useMutation({
            mutationFn: (input) => {
                if (!studioId)
                    throw new Error("No studio for this account.");
                return store.create(studioId, input);
            },
            onSuccess: refresh
        }),
        update: useMutation({ mutationFn: ({ itemId, input }) => store.update(itemId, input), onSuccess: refresh }),
        remove: useMutation({ mutationFn: (itemId) => store.remove(itemId), onSuccess: refresh })
    };
}
export function byId(rows) {
    return new Map((rows ?? []).map((row) => [row.itemId, row]));
}
