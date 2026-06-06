# Task Creation Flow

_End-to-end trace: from "+ New Task" click to task appearing in the list._

---

## Sequence Diagram

```mermaid
sequenceDiagram
    participant User
    participant Tasks.jsx
    participant Modal
    participant TaskForm.jsx
    participant api-client.js
    participant ViteProxy
    participant tasks.js (Express route)
    participant connection.js
    participant SQLite

    User->>Tasks.jsx: Clicks "+ New Task"
    Tasks.jsx->>Tasks.jsx: setShowForm(true)
    Tasks.jsx->>Modal: renders isOpen=true, title="New Task"
    Modal->>TaskForm.jsx: renders with teamMembers, projects props

    User->>TaskForm.jsx: Fills in title, status, priority, assignee, etc.
    User->>TaskForm.jsx: Clicks "Create Task" (submit)

    TaskForm.jsx->>TaskForm.jsx: handleSubmit() — e.preventDefault()
    TaskForm.jsx->>Tasks.jsx: onSubmit({ title, description, status, priority, assignee_id, project_id, due_date, estimated_hours })

    Tasks.jsx->>api-client.js: api.post('/tasks', taskData)
    api-client.js->>api-client.js: JSON.stringify(body), set Content-Type header
    api-client.js->>ViteProxy: POST /api/tasks

    ViteProxy->>tasks.js (Express route): POST /api/tasks (proxied to port 3001)
    tasks.js (Express route)->>tasks.js (Express route): Validates — title required (400 if missing)
    tasks.js (Express route)->>connection.js: getDb()
    connection.js->>SQLite: Returns cached db instance

    tasks.js (Express route)->>SQLite: INSERT INTO tasks (...) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    SQLite-->>tasks.js (Express route): result.lastInsertRowid

    tasks.js (Express route)->>SQLite: SELECT * FROM tasks WHERE id = ?
    SQLite-->>tasks.js (Express route): new task row

    tasks.js (Express route)-->>api-client.js: 201 Created — { id, title, status, ... }
    api-client.js-->>Tasks.jsx: resolved promise with new task object

    Tasks.jsx->>Tasks.jsx: setShowForm(false) — modal closes
    Tasks.jsx->>Tasks.jsx: refetch() — calls useTasks fetchData()

    Tasks.jsx->>api-client.js: api.get('/tasks')
    api-client.js->>ViteProxy: GET /api/tasks
    ViteProxy->>tasks.js (Express route): GET /api/tasks
    tasks.js (Express route)->>SQLite: SELECT t.*, tm.name, p.name FROM tasks LEFT JOIN ...
    SQLite-->>tasks.js (Express route): full task list (including new task)
    tasks.js (Express route)-->>Tasks.jsx: updated task array

    Tasks.jsx->>User: Re-renders list — new task visible
```

---

## Step-by-Step Walkthrough

**1. User clicks "+ New Task"** — `Tasks.jsx:52`
> `setShowForm(true)` flips local state. The `<Modal>` component re-renders with `isOpen=true`.

**2. Modal opens with TaskForm** — `Tasks.jsx:102-109`
> The Modal renders TaskForm as its child, passing in `teamMembers` and `projects` (already fetched by `useTeam` and `useApi('/projects')` when the page loaded).

**3. User fills the form** — `TaskForm.jsx:1-26`
> Each field has its own `useState`. Eight fields total: title, description, status (default: "todo"), priority (default: "medium"), assignee_id, project_id, due_date, estimated_hours. Title has `required` on the HTML input — browser validates before submit fires.

**4. Submit fires** — `TaskForm.jsx:14-26`
> `handleSubmit` calls `e.preventDefault()` (stops browser page refresh), then calls `onSubmit(...)` with the assembled data object. Empty strings become `null` for optional fields.

**5. `handleCreate` in Tasks.jsx** — `Tasks.jsx:34-38`
> Calls `api.post('/tasks', taskData)`. This is a simple async call — it `await`s the response, then closes the modal and triggers a refetch.

**6. api-client sends the request** — `api-client.js:1-32`
> Prepends `/api` to the endpoint → `/api/tasks`. Stringifies the body to JSON. Sets `Content-Type: application/json`. Calls native `fetch`.

**7. Vite proxy intercepts** — `client/vite.config.js`
> The dev server sees a request to `/api/tasks` and proxies it to `http://localhost:3001/api/tasks`. This is invisible to the client code.

**8. Express routes the request** — `server/routes/tasks.js:61-85`
> The `POST /` handler destructures the request body. First check: if `title` is missing, returns `400 { error: 'Title is required' }`. Otherwise proceeds.

**9. SQLite insert** — `server/routes/tasks.js:69-81`
> A parameterized prepared statement inserts the row. `status` defaults to `'todo'` if not provided, `priority` defaults to `'medium'`. Prevents SQL injection via `?` placeholders.

**10. Fetch the new row back** — `server/routes/tasks.js:83-84`
> After insert, immediately fetches the new row by `lastInsertRowid`. Returns it as `201 Created`.

**11. Modal closes, refetch triggers** — `Tasks.jsx:36-37`
> `setShowForm(false)` closes the modal. `refetch()` calls `fetchData()` inside `useTasks`, which fires a fresh `GET /api/tasks` and updates the task list state.

**12. New task appears in the list**
> React re-renders `TaskRow` components with the updated data array. The new task is now visible.

---

## Files Involved

| File | Role in the flow |
|------|-----------------|
| `client/src/pages/Tasks.jsx` | Owns modal state, calls `api.post`, triggers refetch |
| `client/src/components/tasks/TaskForm.jsx` | Form state, field validation, calls `onSubmit` |
| `client/src/components/common/Modal.jsx` | Wraps form in overlay |
| `client/src/hooks/useTasks.js` | Manages task list state, exposes `refetch()` |
| `client/src/utils/api-client.js` | Wraps `fetch` with `/api` prefix + JSON handling |
| `server/routes/tasks.js` | Validates, inserts, returns new task |
| `server/db/connection.js` | Returns cached SQLite db instance |
| `server/taskflow.db` | Persists the task row |

---

## What Can Go Wrong (and where to look)

| Symptom | Likely layer | Where to investigate |
|---------|-------------|---------------------|
| Form submits but modal stays open | `Tasks.jsx:35-36` | `api.post` threw an error — check `handleCreate` for missing error handling |
| Modal closes but task doesn't appear | `Tasks.jsx:37` / `useTasks.js` | `refetch()` fired but GET failed, or state didn't update |
| 400 error on submit | `server/routes/tasks.js:65` | `title` is missing from the request body |
| Task saves but assignee name shows blank | `server/routes/tasks.js:83` | The SELECT after INSERT doesn't JOIN — it returns the raw row without `assignee_name` |
| Task appears then disappears | `useTasks.js:29-31` | `useEffect` re-runs and overwrites state with stale data |
