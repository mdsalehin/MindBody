# Slice 1 — Studio, Locations, Staff & Class Schedule — Design

Date: 2026-11-15
Status: Draft, awaiting approval

## 1. Intent

Build a fitness and wellness studio platform in the style of Mindbody / Glofox / Vagaro:
class and appointment booking, memberships and packages, check-in, payments, staff
schedules, and a branded client booking app.

The whole platform is built in five slices, one at a time, each with its own design:

1. **Studio, locations, staff & class schedule** ← this document
2. Client accounts, class booking, waitlist, check-in
3. Memberships, packages, payments (Stripe Connect)
4. Appointments (1:1 services)
5. Branded client app

Slice 1 is the foundation: everything later (bookings, payments, check-in) attaches to
the sessions, staff and locations defined here.

## 2. Goals, non-goals, anti-goals

**Goals**
- A studio owner can sign up, which creates their studio and their owner login.
- The owner can set up locations, rooms, staff, and class types.
- Staff have roles that control what they can see and change.
- Staff record weekly availability and request time off; managers approve or reject.
- Managers create weekly recurring class schedules that generate individual sessions.
- A single session can be cancelled or given a substitute instructor without changing
  its recurring rule.
- The system prevents scheduling clashes (see §6).
- A back office week calendar shows sessions per location, with rooms as lanes.

**Non-goals (later slices)**
- Clients, booking, waitlists, check-in (slice 2)
- Memberships, packages, payments (slice 3)
- 1:1 appointments (slice 4)
- Client-facing app and branding display (slice 5) — branding is *stored* in slice 1
- Front-desk shift rosters, payroll, staff pay rates

**Anti-goals (would be a failure even if it "works")**
- Any studio able to see or change another studio's data.
- Sessions shown at the wrong local time (time zones / daylight saving).
- Silent scheduling clashes — a room or instructor double-booked without an error.
- Over-engineering: microservices, abstractions or dependencies without a concrete need.

## 3. Constraints

- Stack follows the user's existing project (TaskFlowApi): **ASP.NET Core on .NET 10,
  EF Core, MySQL**. Back office in **Angular**.
- User's engineering standards apply: layered responsibilities, intent-revealing names,
  no magic values, centralized error handling, no secrets in code, config validated at
  startup, debuggable request tracing, tests for independently testable components.
- Built test-first (TDD).
- The user will supply a coding structure (folder layout, naming, patterns). If supplied
  before implementation, it overrides the structure proposed here.

## 4. Approaches considered

| Approach | Summary | Trade-off | Decision |
|---|---|---|---|
| **A. Modular monolith, web-first** | One ASP.NET Core API split into modules; Angular back office; client app later as a branded installable web app; Stripe Connect | No app-store app at first; can be added against the same API | **Chosen by the user** |
| B. Same backend, native client app from day one | Expo/React Native client app | Extra front-end technology and store work before core features are proven | Rejected |
| C. Separate services | Booking, billing, identity deployed separately | Operational complexity unjustified at this size; conflicts with user's standards | Rejected |

## 5. Domain model

All tenant-owned tables carry `StudioId`.

**Studio** — `Id`, `Name`, `CurrencyCode` (ISO 4217), `LogoUrl`, `PrimaryColor`,
`SecondaryColor`, `CreatedAtUtc`.

**Location** — `Id`, `StudioId`, `Name`, `Address`, `TimeZoneId` (IANA, e.g.
`Asia/Dhaka`), `IsArchived`.

**Room** — `Id`, `LocationId`, `Name`, `MaxCapacity`, `IsArchived`.

**StaffMember** — `Id`, `StudioId`, `UserId` (Identity login), `FirstName`, `LastName`,
`Email`, `Role` (`Owner` | `Manager` | `Instructor`), `CanTeach`, `IsArchived`.
Teaching is a capability, not a role: anyone with `CanTeach = true` (including owners and
managers) can be assigned as instructor/substitute and has availability. `Instructor`
role implies `CanTeach = true`. Instructor pickers, availability and conflict checks use
`CanTeach`, never `Role`.

**StaffLocationAccess** — `StaffMemberId`, `LocationId`. Which locations a staff member
can work at (instructors) or manage (managers). Owners implicitly have all locations.

**StaffAvailability** — `Id`, `StaffMemberId`, `LocationId`, `DayOfWeek`, `StartLocalTime`,
`EndLocalTime`. Recurring weekly windows in the location's local time.

**TimeOffRequest** — `Id`, `StaffMemberId`, `StartUtc`, `EndUtc`, `Reason`, `Status`
(`Pending` | `Approved` | `Rejected`), `DecidedByStaffMemberId`, `DecidedAtUtc`.

**ClassType** — `Id`, `StudioId`, `Name`, `Description`, `DurationMinutes`,
`DefaultCapacity`, `IsArchived`.

**ScheduleRule** — `Id`, `StudioId`, `ClassTypeId`, `LocationId`, `RoomId`,
`InstructorStaffMemberId`, `DaysOfWeek` (set), `StartLocalTime`, `Capacity`,
`EffectiveFromDate`, `EffectiveUntilDate` (nullable = ongoing).

**ClassSession** — `Id`, `StudioId`, `ScheduleRuleId` (nullable for one-off sessions),
`ClassTypeId`, `LocationId`, `RoomId`, `InstructorStaffMemberId`,
`SubstituteStaffMemberId` (nullable), `OccurrenceLocalDate` (nullable; the rule date this
session was generated for — the stable key used to match sessions on regeneration),
`StartUtc`, `EndUtc`, `Capacity`, `Status` (`Scheduled` | `Cancelled`),
`IsModifiedFromRule`, `AttentionReason` (`None` | `NeedsSubstitute` | `Conflict`).
Unique index on (`ScheduleRuleId`, `OccurrenceLocalDate`).

### Rules
- Session `Capacity` ≤ room `MaxCapacity`.
- A session's instructor/substitute must have `StaffLocationAccess` to its location.
- Records referenced by sessions are **archived, not deleted**.

## 6. Scheduling behaviour

### Time and time zones
- Schedule rules and availability are defined in the **location's local time**, so
  "every Monday 07:00" stays 07:00 across daylight-saving changes.
- Sessions are stored as **UTC** (`StartUtc`/`EndUtc`), converted from local time using
  the location's `TimeZoneId` when generated.
- The API returns UTC plus the location's time zone; the back office displays local time.

### Generating sessions from a rule
- Creating a rule generates sessions from `EffectiveFromDate` up to a rolling horizon
  (`SessionGenerationHorizonWeeks`, config, default 8).
- A daily background job extends every active rule's sessions up to the horizon. The job
  runs the same conflict checks; an occurrence that clashes is **still created** with
  `AttentionReason = Conflict` (never silently skipped), logged at Warning, and shown
  highlighted on the calendar until a manager fixes or cancels it.
- **Editing a rule** updates its *future, unmodified* sessions **in place**, matched by
  `OccurrenceLocalDate`, so session IDs stay stable (slice 2 attaches bookings to them).
  Occurrences the edited rule no longer produces (e.g. a removed weekday) are deleted;
  new occurrences are inserted. Sessions with `IsModifiedFromRule = true` are kept as
  they are, but the edited rule's new occurrences are conflict-checked against them.
- **Ending a rule** (setting `EffectiveUntilDate`) removes its future unmodified sessions
  after that date.
- One-off sessions (no rule) can be created directly.

### Editing a single session
- A manager can change a single session's start time, room, instructor, substitute and
  capacity, or cancel it. Any such change sets `IsModifiedFromRule = true` and re-runs
  the conflict checks for that session.
- A cancelled session can be **restored** if the conflict checks still pass.
- Fixing the cause of an `AttentionReason` (assigning a substitute, resolving a
  conflict) resets it to `None`.

### Conflict checks (hard blocks)
On creating/editing a rule, a one-off session, or assigning a substitute, the system
rejects the change if any affected session would:

1. overlap another non-cancelled session in the **same room**;
2. overlap another non-cancelled session taught by the **same instructor** (or
   substitute) at **any location**;
3. fall outside the instructor's **availability** windows for that location;
4. overlap the instructor's **approved time off**;
5. use an instructor without **access** to that location;
6. exceed the room's **max capacity**.

For a rule, every generated occurrence up to the horizon is checked; the error lists
each conflicting date and the reason. The whole change is rejected — nothing partial
is saved. Errors are returned as RFC 7807 Problem Details with a list of conflicts.

### Time off
- Instructors submit requests for themselves; managers (for their locations) and owners
  approve or reject.
- Approving a request **is allowed even when the instructor has sessions in that window**.
  Those sessions get `AttentionReason = NeedsSubstitute` and are highlighted on the
  calendar until a substitute is assigned or the session is cancelled.
- **Who approves:**
  - an instructor's request — the owner, or any manager who manages at least one of the
    instructor's locations;
  - a manager's own request — the owner;
  - the owner's own request — auto-approved.

### Changes to things sessions depend on
| Change | Behaviour |
|---|---|
| Archive a staff member, or set `CanTeach = false` | Allowed; their future sessions get `NeedsSubstitute` |
| Remove a staff member's access to a location | Allowed; their future sessions at that location get `NeedsSubstitute` |
| Shrink a staff member's availability | Allowed; future sessions now outside it get `NeedsSubstitute` |
| Archive a room or location with future non-cancelled sessions | **Blocked**; error lists the sessions to move or cancel first |
| Lower a room's `MaxCapacity` below a future session's capacity | **Blocked**; error lists the affected sessions |

Rationale: a staff gap has an obvious fix (a substitute), so the change is allowed and
surfaced; a room disappearing has no automatic fix, so it is blocked.

## 7. Roles and permissions

| Action | Owner | Manager | Instructor |
|---|---|---|---|
| Edit studio details & branding | ✅ | ❌ | ❌ |
| Create/archive locations | ✅ | ❌ | ❌ |
| Manage rooms | ✅ | own locations | ❌ |
| Invite/archive staff, set roles & location access | ✅ | instructors at own locations | ❌ |
| Manage class types | ✅ | ✅ | ❌ |
| Create/edit schedule rules & sessions | ✅ | own locations | ❌ |
| Cancel session / assign substitute | ✅ | own locations | ❌ |
| Edit own availability | ✅ | ✅ | ✅ |
| Request time off | ✅ | ✅ | ✅ |
| Approve/reject time off | ✅ | own locations | ❌ |
| View calendar | all | own locations | own locations (read-only) |

Exactly one owner per studio in slice 1.

**One login belongs to one studio** in slice 1: emails are unique across the system, and
inviting an email that is already registered is rejected. Supporting one person across
several studios (studio picker at login) is deferred.

## 8. Architecture

### Backend
- **ASP.NET Core Web API**, one project split by module folders: `Studios`,
  `Locations`, `Staff`, `ClassTypes`, `Scheduling`, plus shared `Common`
  (errors, tenancy, auth, logging).
- **Layers:** Controller (HTTP, input validation) → Service (business rules, conflict
  checks) → EF Core `DbContext` (data access). A separate repository layer is added only
  where a service needs it for testability or query reuse.
- **Tenancy:** the logged-in user's `StudioId` comes from a JWT claim; an EF Core
  **global query filter** scopes every tenant-owned query to it. Writes set `StudioId`
  from the claim, never from request input.
- **Auth:** ASP.NET Core Identity for logins; JWT bearer tokens; role and
  location-access checks via authorization policies.
- **Staff invites:** owner/manager creates a staff member with an email; the system
  issues a one-time invite token to set a password. *Slice 1 returns/logs the invite link
  instead of sending email* (email delivery is a later concern).
- **Errors:** centralized exception handling → Problem Details; no internal details
  leaked.
- **Logging:** built-in `ILogger`, correlation ID per request (middleware, returned in a
  response header), no secrets/PII in logs.
- **Config:** connection string, JWT signing key, horizon weeks — from configuration /
  user-secrets / environment variables, validated at startup.
- **Background job:** a hosted service runs the daily session-generation extension.
- **API docs:** OpenAPI (as in TaskFlowApi).

### Back office (Angular)
- Login, studio settings & branding, locations & rooms, staff (invite, roles, location
  access, availability), time-off requests & approvals, class types, schedule rules.
- **Week calendar:** location selector, rooms as lanes, sessions showing class,
  instructor/substitute, capacity; cancelled and needs-substitute states visibly marked;
  click a session to cancel or assign a substitute.

```
Location: Downtown ▾      Week of 16 Nov
        Room A                 Room B
07:00   Vinyasa (Sara) 20      —
18:00   HIIT (Ali) ⚠ needs sub Pilates (Mia) 12
```

## 9. Testing

- **TDD** throughout: failing test first.
- **Unit tests (xUnit):** conflict checks, rule-to-session generation (including a DST
  transition), time-off approval flagging, permission rules.
- **Integration tests:** `WebApplicationFactory` against a real MySQL in a container
  (Testcontainers) — needed to prove the tenant query filter and real SQL behaviour.
  Key test: a user from Studio A cannot read or change Studio B's data through any
  endpoint.
- **Angular:** Jest unit tests for calendar rendering and forms.

## 10. Decisions made by Claude (user may override)

- Availability and time off are in slice 1; front-desk shifts and payroll are deferred.
- Owner self-signup creates the studio.
- Rolling 8-week session horizon, extended daily.
- All conflicts are hard blocks; whole change rejected with a list of conflicts.
- Time-off approval allowed over existing sessions, which get flagged "needs substitute".
- Archive instead of delete for referenced records.
- One owner per studio.
- Invite links logged/returned instead of emailed in slice 1.
- Testcontainers for integration tests (one justified dependency).
- Teaching is a `CanTeach` capability, so owners and managers can teach.
- Daily extension job creates clashing occurrences flagged `Conflict` rather than
  skipping them.
- Rule edits update sessions in place, keyed by occurrence date, keeping session IDs stable.
- Single sessions can be fully edited (time, room, instructor, capacity) and restored
  after cancellation.
- Time-off approval chain: any relevant manager → owner; owner auto-approved.
- Staff-side changes are allowed and flag sessions; room/location changes that strand
  sessions are blocked.
- One login per studio; unique emails.

## 11. Left to the builder

- Exact folder/file layout within modules (unless the user's coding structure arrives).
- Endpoint paths and DTO shapes.
- Angular component structure and UI library choice.
- Index design and migration naming.
