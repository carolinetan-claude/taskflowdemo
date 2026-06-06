# Feature Spec: Team Workload Dashboard

## Vision

Team leads and managers can see the team's overall capacity at a glance — active task counts broken down by priority per member, overload indicators for anyone who's over threshold, and the ability to reassign tasks to balance workload — all without leaving the Team page. The feature is a mode on the existing Team page, not a replacement.

**Primary user:** Team leads / managers  
**Core purpose:** Snapshot of overall team capacity  
**Demo scenario:** Open Team page, spot an overloaded member, click in, reassign a task, see counts update.

---

## Constraints

- **Active tasks only** — completed (`done`) tasks are excluded from all workload counts
- **Read + reassign only** — no task creation or deletion from this view
- **Mode, not replacement** — the existing name/role/email Team view still exists; workload is an additional mode
- **Extend existing patterns** — use `MemberCard.jsx` structure and `Badge.jsx` priority color map; no new component patterns or color tokens

---

## Acceptance Criteria

Ordered by priority — ship #1 first if scope must be cut.

1. Team page shows each member's active task count broken down by priority (urgent / high / medium / low) — completed tasks excluded from all counts
2. Members with **>5 total active tasks OR >2 urgent tasks** show a visible overload indicator using `--color-error`
3. Members with zero active tasks show a green "available" indicator using `--color-success`
4. Clicking a member opens a detail view showing their full task list
5. Tasks can be reassigned to another team member from the detail view
6. Workload is a toggleable mode on the existing Team page — the name/role/email view remains accessible
7. Priority counts use the existing `Badge` component color map: urgent=red, high=orange, medium=yellow, low=gray

---

## Edge Cases & Error States

| Scenario | Expected behavior |
|----------|------------------|
| Member has zero active tasks | Show all-zero counts with a green "available" indicator — positive signal, not a blank card |
| API fails or times out | Show loading spinner while fetching; on failure, show error message with retry button |
| Member has only completed tasks | Show all-zero counts (completed tasks are excluded) — treat same as zero active tasks |
| Team member name is very long | Name truncates with ellipsis — does not break card layout |

---

## Variant Directions

### Variant A — Expandable Rows

**Interaction model:** Click a member card and it expands inline, showing their task list directly below the card. You never leave the overview — all detail is visible in context alongside other members.

**Strongest argument:** No context switch. Managers scanning the team don't lose their mental model when they drill in — detail appears in place.

**Biggest risk:** Discoverability. Expandable rows are more common in tables than card grids — users may not know to click. Needs a clear affordance (chevron or "view tasks" label).

---

### Variant B — Slide-Out Panel

**Interaction model:** Click a member and a panel slides in from the right. The team grid stays visible but dimmed. Close by clicking outside or pressing Escape.

**Strongest argument:** Familiar pattern. Slide-out panels are standard in Notion, Linear, and GitHub — users already know this interaction model and expect it to work this way.

**Biggest risk:** Panel width limits task list detail. A side panel is narrower than a modal — long task names or descriptions may be truncated or require horizontal scrolling.

---

### Variant C — Modal Deep-Dive

**Interaction model:** Click a member and a full modal opens with their complete task list and reassignment controls. Maximum screen real estate for the detail view. Uses the existing `Modal.jsx` component.

**Strongest argument:** Most focused experience. Nothing else competes for attention — you're fully in that person's workload context with maximum space for task detail.

**Biggest risk:** Hard to navigate between members. Checking multiple people requires close → find → open for each person. Friction compounds during a capacity planning session where you're reviewing the whole team.

---

## Test Plan

### Visual verification
- Screenshot Team page in workload mode with mixed data: at least one overloaded member (red indicator), one normal, one available (zero tasks)
- Screenshot overload indicator active on a member card
- Screenshot each of the 3 variant detail views (Variant A expanded, Variant B panel open, Variant C modal open)

### Functional verification
- Toggle between workload mode and existing name/role/email view — both should work correctly
- Verify overload indicator fires at correct threshold: >5 total active OR >2 urgent
- Verify completed tasks are excluded — a member with only `done` tasks should show zero counts
- Reassign a task from the detail view; verify task counts update to reflect the change

### Edge case verification
- Zero-task member shows green "available" indicator, not a blank or broken card
- Simulate API error (kill server); verify spinner appears then error message with retry button renders correctly
- Test with a member whose name is unusually long — confirm no layout breakage

---

## API Requirements

**New endpoint needed:** `GET /api/team/workload`  
Returns each team member's active task count grouped by priority. Filters out `done` tasks. See `server/routes/teams.js`.

**Existing endpoints (no changes needed):**
- `GET /api/team/:id/tasks` — returns full task list for a member (used by detail view)
- `PUT /api/tasks/:id` — reassignment already supported, pass `assignee_id`

---

_Generated via `/grill-me` spec interview · saved to `docs/workload-dashboard-spec.md`_
