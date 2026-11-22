# Pulse Studio demo: phase 1 design

Status: **draft for approval** (tasks 1.1–1.4 of the demo plan). Date: 2026-11-19.
Plan page (Bangla): https://claude.ai/artifact/CE3gDyKNy1ZnMHJ1uGCsPm
Scope source: `docs/prd/word/generator/data/demo.js`. It maps all 103 PRD requirements to a demo phase, a change, a cut or later.

## 1. Scope in one paragraph

The demo is a working **English web app** on SELISE Blocks. It runs only in Blocks **dev and stg**, with no prod and no custom domain.

- **Who logs in:** Admin (us), Owner, Front desk and Instructor. Members are records only and do not log in.
- **Payments:** cash only.
- **Messages:** go to the in-app notification bell (Blocks Notifier) and email (Blocks Mail).
- **Cut:** SMS, OTP, bKash, offline mode, WhatsApp, the phone app, and member photos other than the profile photo.

## Decisions after the spike (2026-11-19)

- **Multi-organization is postponed** (user's decision). For now:
  - every table keeps `studioId`;
  - the app filters by the signed-in staff member's studio;
  - writes that matter go through Logic Functions that check the caller's studio.

  Row-level policies are still used for role rules (e.g. Payment and AuditLog writable only by server functions). When multi-org is switched on later, add `OrganizationId == Auth.OrganizationId` policies. No table needs to change.
- **Two languages** (user's decision): **English is the default, Bangla is the second language**, chosen with the switcher in the top bar.
  - Blocks Localization already has `en-US` (default) and `bn-BD` for this tenant; `de-DE` also exists but is hidden in the app.
  - All UI strings go through `t()`, in module `common`. Local English and Bangla dictionaries are the fallback; the Blocks dictionaries (`blocks/localization/common.en-US.json`, `common.bn-BD.json`) override them.
- Spike clean-up done:
  - `IsoTest` schema and both policies deleted;
  - test users deactivated (the CLI cannot delete users);
  - `rules.json` restored, data reloaded.

## 2. Studio isolation (spike record)

Every table gets a `studioId`. Two ways to enforce it are tested in dev before any table is created.

| Option | How | Pros | Cons |
|---|---|---|---|
| A. Blocks Organizations | One organization per studio. Blocks stamps `OrganizationId` on every row. The user switches org with `auth.switchOrganization`. | Native to Blocks. Studio staff can never see another org. | `isMultiOrgEnabled` is **false** in this project. Turning it on is a project-level change that needs approval. Unknown whether Data Gateway filters by the active org automatically. |
| B. `studioId` + row-level policy | Custom access (`accessLevel 3`) with an RLS policy matching `studioId` to the user's studio. Money tables are written only by Logic Functions. | No project-level switch. Explicit in `rules.json`. | The policy `ruleGroup` syntax is undocumented. Must prove it can compare a row field with a user attribute. |

**Spike results so far (2026-11-19, dev, throwaway schema `IsoTest` and users `iso-a/iso-b.pulse@example.com`):**

1. **With the default "User" access, any signed-in user reads every row.** User B saw user A's row, and every row had `OrganizationId = "default"`. Isolation must therefore be added.
2. **Row-level policies work and can compare a row field with the signed-in user.** The policy `CreatedBy == Auth.UserId` made each user see only their own row.
3. **Policy shape**, learned from API errors and confirmed by `data rules policy get`:
   ```json
   { "logicalOperator": 0,
     "rules": [ { "leftSource": 1, "leftOperand": "<row field>", "operator": 0,
                  "rightSource": 0, "rightOperand": "<Auth value>" } ],
     "nestedGroups": [] }
   ```
   - `operator` 0 = equals.
   - `leftSource` 1 = row field; `rightSource` 0 = Auth.
   - Auth values: `UserId`, `Email`, `Roles`, `Permissions`, `OrganizationId`, `TenantId`.
   - Using `rightSource` 2 with a literal value matched nothing.
4. **Consequence:** a user has no custom attribute such as `studioId`. Studio isolation can compare a row with the user only through `OrganizationId` (option A), or through `Roles`/`Permissions` (a per-studio role; needs an "in/contains" operator, not yet found).

**Recommendation:** option A.

- One Blocks organization per studio.
- Policy `OrganizationId == Auth.OrganizationId` on every table, for read, write, edit and delete.
- `studioId` is kept as a readable copy.

This needs `isMultiOrgEnabled` switched on in **dev**, which is a project-level IAM change that needs the user's explicit go-ahead. It is then tested with the same two users in two organizations.

Users created with `--password` are **inactive** until `iam users activate`. Phase 2 must account for this: invited staff activate through the email link.

**Fallback if neither can be proven:** keep `studioId`, filter in the app, and route every write through Logic Functions that check the caller's studio. This is acceptable for a demo but not for real software. If used, it will be stated in the demo notes.

**Spike steps** (needs approval because it changes dev):

1. Create a throwaway schema `IsoTest`.
2. Create two test users in two studios.
3. Try option B, then option A.
4. Delete everything created.

## 3. Data model (task 1.1)

Conventions:

- Every table has `studioId: String` (required).
- Blocks adds `ItemId`, `CreatedDate`, `CreatedBy`, `LastUpdatedDate`, `LastUpdatedBy` and `OrganizationId`. We never define these ourselves.
- Money is stored as `Int` whole taka (BDT has no paisa in practice at a gym counter).
- Dates are ISO `DateTime`, shown in Asia/Dhaka.
- Status values are lower-case strings.

Legend: **E** = exists today, **E\*** = exists, fields change, **N** = new.

### Studio and people

| Table | St | Fields | Rules |
|---|---|---|---|
| Studio | E\* | name, businessType (gym/studio/both), logoFileId, phone, address, currencyCode (BDT), timeZone (Asia/Dhaka), graceDays (Int, default 3), isActive | Created only by Admin. Owner edits own studio. Drop `freeCancelHours` and `primaryColor` from the demo UI (keep the fields). |
| Location | E\* | studioId, name, address, isArchived | |
| Room | E\* | studioId, locationId, name, capacity, isArchived | |
| StaffMember | E\* | studioId, userId (Blocks IAM user id), fullName, email, phone, role (owner/frontdesk/instructor), canTeach, status (active/disabled) | Never deleted, only disabled, so names stay on old records. Replaces `isArchived` with `status`. |

### Members and passes

| Table | St | Fields | Rules |
|---|---|---|---|
| Member | N | studioId, memberNo (M-0001), fullName, phone (+880…), phoneLast4, email, gender, photoFileId, homeLocationId, joinedOn, notes, status (active/archived) | `phoneLast4` is stored for fast search. Phone is unique per studio. Email is optional; without it no email notices are sent. |
| PassType | N | studioId, name, kind (time/visits), durationDays, visits, price, admissionFee, isIntroOffer, coversClasses, allowFreeze, maxFreezeDays, isActive | A price change never alters passes already sold. |
| MemberPass | N | studioId, memberId, passTypeId, startDate, endDate, visitsLeft, price, paid, due, promisedDate, status (active/frozen/expired/cancelled), frozenFrom, frozenTo, soldByStaffId | Price and validity are copied at sale. `due = price + admission − paid`. |

### Money and attendance

| Table | St | Fields | Rules |
|---|---|---|---|
| Payment | N | studioId, memberId, memberPassId, amount, method (cash), receiptNo (R-2026-0001), receivedByStaffId, receivedAt, cashDayId, status (paid/voided), voidReason, voidedByStaffId, voidedAt | **Never deleted. Written only by Logic Functions.** Void needs a reason and the Owner role. |
| CashDay | N | studioId, locationId, staffId, date, expected, counted, difference, note, closedAt | One open day per staff per location. A difference requires a note. |
| CheckIn | N | studioId, memberId, memberPassId, locationId, at, byStaffId, result (ok/grace/blocked) | `grace` = inside graceDays after expiry. `blocked` rows are kept, so refused visits are visible. |

### Classes (already built in slice 1)

| Table | St | Fields | Rules |
|---|---|---|---|
| ClassType | E\* | studioId, name, description, durationMinutes, defaultCapacity, color, isArchived | |
| ScheduleRule | E\* | studioId, classTypeId, roomId, instructorId, daysOfWeek, startTime, startDate, weeks, capacity | |
| ClassSession | E\* | studioId, ruleId, classTypeId, roomId, instructorId, startAt, endAt, capacity, status (scheduled/cancelled) | The clash check moves to a Logic Function (FR-SCH-03). |

### Logs

| Table | St | Fields | Rules |
|---|---|---|---|
| AuditLog | N | studioId, actorStaffId, action (e.g. payment.void, staff.disable, pass.freeze), entity, entityId, before (JSON string), after (JSON string), at | Written only by Logic Functions. No edit or delete for anyone. Read by Owner only. |
| NoticeLog | N | studioId, memberId, kind (receipt/expiry_soon/expired/payment_voided), channel (email/inapp), refId, sentAt, status (sent/failed) | Stops the daily workflow from sending the same notice twice. |

Later, only if time allows: **Booking** (studioId, sessionId, memberId, status, bookedByStaffId), front-desk booking only (FR-BKG-05).

## 4. Roles and permissions (task 1.2)

Blocks IAM roles: `platform-admin`, `owner`, `frontdesk`, `instructor`.

Legend: ✓ do · V view · ✕ none.

| Action | Admin | Owner | Front desk | Instructor |
|---|---|---|---|---|
| Create studio, list all studios | ✓ | ✕ | ✕ | ✕ |
| Studio settings (name, branches, rooms, grace days) | ✕ | ✓ | V | ✕ |
| Invite and disable staff | creates Owner | ✓ | ✕ | ✕ |
| Members: add, edit, import | ✕ | ✓ | ✓ | V (name, last 3 phone digits) |
| Pass types and prices | ✕ | ✓ | V | ✕ |
| Sell pass, take cash | ✕ | ✓ | ✓ | ✕ |
| Void payment (with reason) | ✕ | ✓ | ✕ | ✕ |
| Close cash day | ✕ | all | own | ✕ |
| Check members in | ✕ | ✓ | ✓ | ✕ |
| Schedule and class types | ✕ | ✓ | V | own classes V |
| Activity (audit) log | ✕ | V | ✕ | ✕ |

### 4b. Data rules per table (task 1.12, draft)

- All 15 tables exist in dev since 2026-11-19 with "User" access.
- 1.12 switches them to Custom access with role policies. Each rule compares `Auth.Roles` with a role slug.
- Delete is closed on every table, because the app archives or voids instead.

| Tables | Read | Write / edit |
|---|---|---|
| Studio, Location, Room, PassType, ClassType, ScheduleRule, ClassSession | all staff roles | owner, platform-admin |
| StaffMember | all staff roles | owner, platform-admin (later via the inviteStaff function) |
| Member | owner, frontdesk, instructor | owner, frontdesk |
| MemberPass, Payment, CashDay, CheckIn, NoticeLog | owner, frontdesk | server functions only (phase 5). Until then owner, so the pages can be built and tested. |
| AuditLog | owner | server functions only |

The "server functions only" role is decided in phase 5, as the client the Logic Functions run as.

**Deployed and proven (2026-11-19).** The rules are generated by `web/scripts/build-data-rules.mjs` into `web/blocks/data/rules.json`: 60 security entries (Custom access for read, write, edit and delete on 15 tables) and 45 allow policies.

- **Rule codes**, found with a throwaway schema in dev:
  - `leftSource 0` = the signed-in user (Auth); `rightSource 2` = a fixed value in `rightOperand`/`staticValue`.
  - `operator 6` = list contains (8 behaves the same, 7 is "does not contain").
  - `logicalOperator 1` = OR.
  - With no allow policy, Custom access denies (403).
- **Test matrix:** test users `test-owner|test-frontdesk|test-instructor.pulse@example.com`, kept for later phases. Every table was checked for read, create, edit and delete per role: **180 checks, 0 mismatches**. The test rows carry `studioId = "rule-test"`, and since delete is closed they stay in dev.
- **Roles in IAM:** `platform-admin`, `owner`, `frontdesk`, `instructor` (plus the existing `clouduser`). The project owner's account has clouduser + owner + platform-admin.
- **Gotcha:** `iam users access grant --roles` **replaces** the role list. Always pass the full list.

## 5. Screens and menus (task 1.3)

| # | Screen | Route | Phase | Admin | Owner | Desk | Instr. |
|---|---|---|---|---|---|---|---|
| 1 | Sign in (Blocks hosted) | /login | built | ✓ | ✓ | ✓ | ✓ |
| 2 | Today (role home, ≤ 3 big actions) | / | 2 | | ✓ | ✓ | ✓ |
| 3 | Studios (admin) | /admin/studios | 3 | ✓ | | | |
| 4 | New studio + owner (admin) | /admin/studios/new | 3 | ✓ | | | |
| 5 | Studio setup (profile, branches, rooms, grace days) | /setup | 3 | | ✓ | | |
| 6 | Staff (invite, disable) | /staff | 2 | | ✓ | | |
| 7 | Members list and search | /members | 4 | | ✓ | ✓ | V |
| 8 | Member detail (passes, payments, visits) | /members/:id | 4 | | ✓ | ✓ | |
| 9 | Add / edit member | /members/new | 4 | | ✓ | ✓ | |
| 10 | Import members from Excel | /members/import | 4 | | ✓ | ✓ | |
| 11 | Pass types | /passes | 4 | | ✓ | V | |
| 12 | Class types | /class-types | 4 | | ✓ | | |
| 13 | Schedule | /schedule | 4 | | ✓ | V | own |
| 14 | Sell pass (checkout, cash, receipt) | /sell | 5 | | ✓ | ✓ | |
| 15 | Check-in | /check-in | 5 | | ✓ | ✓ | |
| 16 | Payments (list, void) | /payments | 5 | | ✓ | own | |
| 17 | Cash day (close and count) | /cash | 5 | | ✓ | ✓ | |
| 18 | Activity log | /activity | 5 | | ✓ | | |
| 19 | Notifications (bell) | top bar | 5 | ✓ | ✓ | ✓ | ✓ |
| 20 | Profile | /profile | built | ✓ | ✓ | ✓ | ✓ |

**Menus:**

- **Owner:** Today, Check-in, Sell pass, Members, Payments, Cash, Schedule, Passes, Class types, Staff, Studio setup, Activity.
- **Front desk:** Today, Check-in, Sell pass, Members, Cash, Schedule.
- **Instructor:** Today, Schedule, Members.
- **Admin:** Studios.

The current "Start here" page becomes the Owner's setup checklist inside Studio setup (FR-SET-05).

## 6. Server work (task 1.4)

**Logic Functions** (Node, called from the app with `blocksClient.logic.functions.call`):

| Function | Does | Phase |
|---|---|---|
| createStudio | Admin only. Creates Studio + StaffMember(owner) + IAM user and role, then sends the activation email. | 3 |
| inviteStaff / setStaffStatus | Owner only. Creates the IAM user with a role, or disables the user and the StaffMember. Writes AuditLog. | 2 |
| saveSessions | Clash check (room, instructor) on the server, then save. | 4 |
| importMembers | Validates rows (phone format, duplicates) and returns the rows with errors. Saves only the valid rows. | 4 |
| sellPass | Creates MemberPass + Payment (receipt number, cash day). Writes AuditLog, queues the receipt notice. | 5 |
| voidPayment | Owner only, reason required. Sets the payment to voided and adjusts MemberPass due. Writes AuditLog, notifies the owner. | 5 |
| checkIn | Reads the active pass and grace days. Writes CheckIn with ok, grace or blocked. Decrements visits. | 5 |
| closeCashDay | Sums cash payments into expected, takes counted, and requires a note on any difference. | 5 |

**Workflow** (schedule): every day at 07:00 Asia/Dhaka, find passes expiring in 3 days or expired yesterday. Skip anything already in NoticeLog. Send the email and the in-app notice, then write NoticeLog. Phase 5.

**Email templates** (Blocks Mail):

- staff invite: Blocks activation, existing;
- payment receipt;
- pass expiring in 3 days;
- pass expired;
- payment voided (to the owner).

**Secrets:** none needed for the demo (no SMS or payment gateway).

## 7. Open points

- **Staff invite key (2.4):** Blocks resolves a Logic Function's `{{secret.…}}` as the calling user. The staff-access function's machine-key secret must therefore be readable by the owner role, which lets any owner read it. Fine for the demo. Real software needs the IAM calls done without exposing the key to owners (for example a platform-run service or a narrower Blocks feature).

- Studio isolation option: decided by the spike (§2).
- Whether an Owner can call IAM user creation from the browser. Assumed no, so it goes through a Logic Function with its own credentials. To verify in phase 2.
- Blocks Release builds from the GitHub repo. The app lives in `web/` (Dockerfile there). Check whether Release supports a subfolder or needs the Dockerfile at the root. Phase 1, task 1.19.
