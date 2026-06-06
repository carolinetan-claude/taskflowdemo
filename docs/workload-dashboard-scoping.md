# Scoping Brief: Team Workload Dashboard

_Input: `docs/workload-dashboard-notes.md`_

---

## What You'd Need to Build

**1. A new API endpoint: `GET /api/team/workload`** (`server/routes/teams.js`)
The current team endpoint (`GET /api/team`) returns names and avatars only — no task data. You need a single SQL query that joins `team_members` with `tasks` and groups by member, returning each person's active task count broken down by priority. Without this endpoint, the frontend would have to make one request per team member, which doesn't scale.

**2. Enhanced `MemberCard` component** (`client/src/components/team/MemberCard.jsx`)
The current card shows avatar + name/role/email and nothing else. It needs a workload section: task totals by priority (urgent / high / medium / low) and an overload indicator (color or icon). The notes explicitly ask to reuse the existing card — this is an extension, not a replacement.

**3. Overload threshold logic** (frontend, inside MemberCard or a helper)
Something has to define what "overloaded" means so the warning indicator knows when to fire. This is a product decision (e.g., more than X urgent tasks, or total active tasks above Y) that needs to be made before engineering can implement it. The color tokens (`--color-error`, `--color-warning`, `--color-success`) already exist for the visual treatment.

**4. Triage view — likely v2** (new component + existing Modal)
Clicking into a member's workload to see reassignable tasks. The API already supports this (`GET /api/team/:id/tasks` exists and returns the full task list for a member), and the existing `Modal` component could wrap it. The reassignment action would call the existing `PUT /api/tasks/:id` with a new `assignee_id`. The UI work here is the bulk of the complexity if this goes into v1.

---

## What Already Exists

| Existing piece | Where | How it helps |
|---------------|-------|-------------|
| `MemberCard.jsx` | `client/src/components/team/MemberCard.jsx` | Card structure, avatar pattern — extend rather than replace |
| `MemberList.jsx` | `client/src/components/team/MemberList.jsx` | Responsive grid layout already handles N members |
| `Badge.jsx` | `client/src/components/common/Badge.jsx` | Priority color map already defined (urgent=red, high=orange, medium=yellow, low=gray) |
| `GET /api/team/:id/tasks` | `server/routes/teams.js:24` | Already returns all tasks for a member — usable for the triage view |
| `PUT /api/tasks/:id` | `server/routes/tasks.js:88` | Reassignment is already supported — just pass a new `assignee_id` |
| `useApi` hook | `client/src/hooks/useApi.js` | Drop-in for fetching the new workload endpoint |
| Status/priority color tokens | `client/src/styles/tokens.css` | `--color-error`, `--color-warning`, `--color-success` — overload indicator colors are free |
| `Modal.jsx` | `client/src/components/common/Modal.jsx` | Triage view could reuse this directly |

The most important thing here: **reassignment already works at the API level.** If you build the triage UI, you're not asking engineering to build a new capability — you're building a UI on top of something that already exists.

---

## Dependencies & Unknowns

**What does "overloaded" mean?**
This is undefined in the notes. Engineering can't implement the warning indicator until there's a threshold — is it total active tasks over 10? More than 3 urgent tasks? A combination? This is a product call that needs to happen before the indicator can be spec'd.

**Active tasks vs. all tasks**
The workload query should probably filter out `done` tasks, otherwise someone who's completed 20 tasks looks as loaded as someone who has 20 open ones. Needs a decision on which statuses count toward "workload."

**Triage in v1 or v2?**
The notes flag this as uncertain. It's the most complex piece — but the API already supports reassignment, which reduces the risk. The question is whether the workload view is useful without it, or whether the whole point is the triage action.

---

## Where the Difficulty Is

**Straightforward — extending MemberCard**
The card pattern is well-established. Adding a priority breakdown row below the existing name/role/email section follows the same inline-style pattern everything else uses. Badge colors are already mapped. This is the most mechanical part of the build.

**Medium — the workload API endpoint**
The SQL isn't complex (a GROUP BY with CASE WHEN counts), but it's new backend work that doesn't follow an existing pattern in the codebase. The current team routes are simple SELECT queries — this is the first aggregation query in the app. Worth a conversation with engineering about the right query structure before committing.

**The real difficulty is product clarity, not engineering**
The overload threshold is undefined. The v1/v2 boundary on triage is undefined. Engineering can build whatever you spec — but the two decisions above will significantly change the scope. Nail those first, and the build becomes much more predictable.

**Triage (if v1)** — most complex piece
A triage modal requires fetching a member's task list, rendering it, and supporting reassignment. The infrastructure exists (endpoint + API), but it's new UI surface: a task list inside a modal with an assignee-change action. Doable, but it's roughly as much work as the rest of the feature combined.

---

## Summary

The core workload view (task counts per person + overload indicator) is well-supported by the existing codebase. The hardest parts are a product decision (what is "overloaded"?) and one new backend query. Triage is a larger addition that's architecturally feasible but should probably be scoped separately once the core view is validated.
