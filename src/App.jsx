import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import "./App.css";

const API = "http://localhost:5000/api";
function api(path, options = {}) {
  const token = localStorage.getItem("token");
  return fetch(API + path, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } })
    .then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.message || "The request could not be completed."); return data; });
}

function AppShell({ user, onLogout, children }) {
  return <div className="app-shell">
    <aside><h1>Task<span>Flow</span></h1><nav>
      <NavLink to={user.accountRole === "Admin" ? "/admin" : "/"}>{user.accountRole === "Admin" ? "Admin dashboard" : "Dashboard"}</NavLink><NavLink to="/teams">My Teams</NavLink><NavLink to="/tasks">My Tasks</NavLink><NavLink to="/profile">Profile</NavLink>
    </nav><div className="account-menu"><span className={`role-pill ${user.accountRole === "Admin" ? "admin" : ""}`}>{user.accountRole === "Admin" ? "Admin" : "Member"}</span><button className="logout" onClick={onLogout}>Log out</button></div></aside>
    <main><header><div><b>{user.name}</b><small>{user.email}</small></div></header>{children}</main>
  </div>;
}
function Protected({ user, onLogout, children }) {
  return user ? <AppShell user={user} onLogout={onLogout}>{children}</AppShell> : <Navigate to="/login" replace />;
}
function AdminOnly({ user, children }) {
  return user?.accountRole === "Admin" ? children : <Navigate to={user ? "/" : "/admin/login"} replace />;
}
function AuthPage({ mode, setUser }) {
  const isAdmin = mode.startsWith("admin-");
  const isRegister = mode.endsWith("register");
  const endpoint = mode === "admin-login" ? "admin/login" : mode === "admin-register" ? "admin/register" : mode;
  const [form, setForm] = useState({ name: "", email: "", password: "", adminRegistrationCode: "" });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  async function submit(e) {
    e.preventDefault(); setError("");
    try {
      const data = await api(`/auth/${endpoint}`, { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("token", data.token); localStorage.setItem("user", JSON.stringify(data.user)); setUser(data.user); navigate(data.user.accountRole === "Admin" ? "/admin" : "/");
    } catch (err) { setError(err.message); }
  }
  return <div className={`auth-page ${isAdmin ? "admin-auth" : ""}`}><form className="auth-card" onSubmit={submit}>
    <Link className="auth-brand" to="/login">Task<span>Flow</span></Link>
    <span className={`auth-role ${isAdmin ? "admin" : ""}`}>{isAdmin ? "ADMIN PORTAL" : "MEMBER PORTAL"}</span>
    <h1>{isRegister ? isAdmin ? "Create admin account" : "Create your account" : isAdmin ? "Admin sign in" : "Welcome back"}</h1>
    {isRegister && <label>Name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>}
    <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
    <label>Password<div className="password-field"><input type={showPassword ? "text" : "password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /><button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? "Hide" : "Show"}</button></div></label>
    {mode === "admin-register" && <label>Admin registration code<input type="password" value={form.adminRegistrationCode} onChange={(e) => setForm({ ...form, adminRegistrationCode: e.target.value })} required /></label>}
    {mode === "admin-register" && <small className="form-hint">Use the code configured by the system owner in the backend environment.</small>}
    {isRegister && <small className="form-hint">Use at least 8 characters with uppercase and lowercase letters, a number, and a special character.</small>}
    {error && <div className="error">{error}</div>}<button className="primary" type="submit">{isRegister ? "Create account" : "Sign in"}</button>
    {mode === "login" && <Link className="auth-switch" to="/register">Create a member account</Link>}
    {mode === "register" && <Link className="auth-switch" to="/login">Already a member? Sign in</Link>}
    {mode === "login" && <Link className="auth-switch secondary-link" to="/admin/login">Admin sign in</Link>}
    {mode === "admin-login" && <Link className="auth-switch" to="/admin/register">Register an admin account</Link>}
    {mode === "admin-register" && <Link className="auth-switch" to="/admin/login">Already an admin? Sign in</Link>}
    {isAdmin && <Link className="auth-switch secondary-link" to="/login">Use member sign in</Link>}
  </form></div>;
}
function PageTitle({ title, action }) { return <div className="page-title"><h2>{title}</h2>{action}</div>; }
function Status({ task, status = task.status }) { return <span className={`badge ${status === "Completed" ? "green" : task.delayed ? "red" : "blue"}`}>{task.delayed && status !== "Completed" ? "Delayed" : status}</span>; }
function TaskFilters({ search, setSearch, priority, setPriority, sort, setSort }) {
  return <div className="task-filters">
    <input aria-label="Search tasks" placeholder="Search title or description..." value={search} onChange={(event) => setSearch(event.target.value)} />
    <select aria-label="Filter by priority" value={priority} onChange={(event) => setPriority(event.target.value)}><option value="">All priorities</option><option>High</option><option>Medium</option><option>Low</option></select>
    <select aria-label="Sort tasks" value={sort} onChange={(event) => setSort(event.target.value)}><option value="deadline">Sort: Deadline</option><option value="priority">Sort: Priority</option></select>
  </div>;
}

function Dashboard({ adminView = false }) {
  const [tasks, setTasks] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [search, setSearch] = useState(""); const [priority, setPriority] = useState(""); const [sort, setSort] = useState("deadline");
  const [now] = useState(() => Date.now());
  const user = JSON.parse(localStorage.getItem("user") || "null");
  useEffect(() => {
    api("/tasks/dashboard").then(setTasks).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, []);
  const summary = useMemo(() => {
    const statusOf = (task) => task.viewerRole === "Member" ? task.assignments[0]?.taskStatus || task.status : task.status;
    const completed = tasks.filter((task) => statusOf(task) === "Completed").length;
    return {
      completed,
      inProgress: tasks.filter((task) => statusOf(task) === "In Progress").length,
      pending: tasks.filter((task) => statusOf(task) === "Pending").length,
      delayed: tasks.filter((task) => task.delayed).length,
      completion: tasks.length ? Math.round(completed / tasks.length * 100) : 0,
      upcoming: tasks.filter((task) => statusOf(task) !== "Completed" && new Date(task.deadline).getTime() >= now).sort((a, b) => new Date(a.deadline) - new Date(b.deadline)).slice(0, 5),
    };
  }, [tasks, now]);
  const visibleTasks = useMemo(() => tasks.filter((task) => (!priority || task.priority === priority) && `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === "priority" ? ["High", "Medium", "Low"].indexOf(a.priority) - ["High", "Medium", "Low"].indexOf(b.priority) : new Date(a.deadline) - new Date(b.deadline)), [tasks, priority, search, sort]);
  return <>
    <div className="dashboard-hero"><div><span className="eyebrow">{adminView ? "ADMIN WORKSPACE" : "YOUR WORKSPACE"}</span><h2>{adminView ? `Welcome, ${user?.name || "Admin"}` : `Welcome back, ${user?.name || "there"}`}</h2><p>{adminView ? "Manage your teams and keep everyone moving forward." : "Here is your task progress and what needs attention."}</p></div><div className="dashboard-hero-actions"><Link className="button-link secondary" to="/teams">View teams</Link>{adminView && <Link className="primary button-link" to="/teams">Create a team</Link>}</div></div>
    <div className="metrics">
      <div className="metric-card"><span className="metric-label">Total tasks</span><strong>{tasks.length}</strong><small>{adminView ? "Across teams you administer" : "Assigned to you"}</small></div>
      <div className="metric-card"><span className="metric-label">In progress</span><strong>{summary.inProgress}</strong><small>Work currently underway</small></div>
      <div className="metric-card"><span className="metric-label">Completed</span><strong>{summary.completed}</strong><small>{summary.completion}% completion</small></div>
      <div className="metric-card overdue"><span className="metric-label">Delayed</span><strong>{summary.delayed}</strong><small>Past deadline and not finalized</small></div>
    </div>
    <div className="dashboard-panels">
      <section className="card progress-card"><div className="section-heading"><div><span className="eyebrow">OVERVIEW</span><h3>Task completion</h3></div><b>{summary.completion}%</b></div><div className="progress-track"><div style={{ width: `${summary.completion}%` }} /></div><div className="progress-legend"><span>{summary.completed} completed</span><span>{summary.pending} pending</span></div></section>
      <section className="card upcoming-card"><div className="section-heading"><div><span className="eyebrow">COMING UP</span><h3>Upcoming deadlines</h3></div><Link to="/tasks">See all</Link></div>{summary.upcoming.length ? summary.upcoming.map((task) => <Link className="deadline-item" to={`/tasks/${task._id}`} key={task._id}><span className="deadline-dot" /><span className="deadline-task"><b>{task.title}</b><small>{task.team?.name || "Team task"}</small></span><time>{new Date(task.deadline).toLocaleDateString()}</time></Link>) : <p className="muted">No upcoming tasks. You’re all caught up.</p>}</section>
    </div>
    <section className="dashboard-task-section"><div className="section-heading"><div><span className="eyebrow">{adminView ? "TEAM WORK" : "YOUR WORK"}</span><h3>{adminView ? "Team tasks" : "My tasks"}</h3></div><Link to="/tasks">Open task list</Link></div>
      <TaskFilters search={search} setSearch={setSearch} priority={priority} setPriority={setPriority} sort={sort} setSort={setSort} />
      {error && <div className="error">{error}</div>}{loading ? <div className="empty">Loading your dashboard...</div> : <TaskList tasks={visibleTasks} />}
    </section>
  </>;
}
function TaskList({ tasks, ownStatus = false }) {
  const [page, setPage] = useState(0); const pageSize = 10; const pageCount = Math.ceil(tasks.length / pageSize); const currentPage = Math.min(page, pageCount - 1);
  if (!tasks.length) return <div className="empty">No tasks to show.</div>;
  return <div className="card"><table><thead><tr><th>Task</th><th>Team</th><th>Priority</th><th>Deadline</th><th>Status</th></tr></thead><tbody>
    {tasks.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((t) => <tr key={t._id}><td><Link to={`/tasks/${t._id}`}>{t.title}</Link></td><td>{t.team?.name || "-"}</td><td>{t.priority}</td><td>{new Date(t.deadline).toLocaleDateString()}</td><td><Status task={t} status={ownStatus || t.viewerRole === "Member" ? t.assignments[0]?.taskStatus || t.status : t.status} /></td></tr>)}
  </tbody></table>{pageCount > 1 && <div className="pagination"><button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</button><span>Page {currentPage + 1} of {pageCount}</span><button disabled={currentPage >= pageCount - 1} onClick={() => setPage(currentPage + 1)}>Next</button></div>}</div>;
}
function Teams() {
  const [teams, setTeams] = useState([]); const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [code, setCode] = useState(""); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const isAdmin = user?.accountRole === "Admin";
  const load = useCallback(() => api("/teams").then(setTeams).finally(() => setLoading(false)), []);
  useEffect(() => { Promise.resolve().then(load).catch((err) => setError(err.message)); }, [load]);
  async function create(e) { e.preventDefault(); setError(""); try { const team = await api("/teams", { method: "POST", body: JSON.stringify({ name, description }) }); setName(""); setDescription(""); load(); navigate(`/teams/${team._id}`); } catch (err) { setError(err.message); } }
  async function join(e) { e.preventDefault(); setError(""); try { await api("/teams/join", { method: "POST", body: JSON.stringify({ joiningCode: code }) }); setCode(""); load(); } catch (err) { setError(err.message); } }
  return <><PageTitle title="My Teams" /><div className="teams-intro"><span className="eyebrow">{isAdmin ? "ADMIN CONTROLS" : "MEMBER ACCESS"}</span><p>{isAdmin ? "Create and manage teams, or join a team using its invite code." : "Join a team with an invite code. Team creation is reserved for admins."}</p></div><div className={`grid-two ${isAdmin ? "" : "single-panel"}`}>
    {isAdmin && <form className="card form" onSubmit={create}><h3>Create a team</h3><label>Team name<input value={name} onChange={(e) => setName(e.target.value)} required /></label><label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label><button className="primary">Create team</button></form>}
    <form className="card form" onSubmit={join}><h3>Join a team</h3><label>Joining code<input value={code} onChange={(e) => setCode(e.target.value)} required /></label><button className="primary">Join team</button></form>
  </div>{error && <div className="error">{error}</div>}{loading ? <div className="empty">Loading your teams...</div> : teams.length ? <div className="team-grid">{teams.map((t) => <Link className="team-card" to={`/teams/${t._id}`} key={t._id}><h3>{t.name}</h3><p>{t.description || "No description"}</p><span>{t.members.length} / 8 members</span></Link>)}</div> : <div className="empty">{isAdmin ? "You have not created or joined any teams yet." : "You have not joined a team yet. Enter an invite code above to get started."}</div>}</>;
}
function MyTasks() {
  const [tasks, setTasks] = useState([]); const [search, setSearch] = useState(""); const [priority, setPriority] = useState(""); const [sort, setSort] = useState("deadline"); const [error, setError] = useState("");
  useEffect(() => { api("/tasks/my").then(setTasks).catch((err) => setError(err.message)); }, []);
  const visible = tasks.filter((task) => (!priority || task.priority === priority) && `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === "priority" ? ["High", "Medium", "Low"].indexOf(a.priority) - ["High", "Medium", "Low"].indexOf(b.priority) : new Date(a.deadline) - new Date(b.deadline));
  return <><PageTitle title="My Tasks" /><TaskFilters search={search} setSearch={setSearch} priority={priority} setPriority={setPriority} sort={sort} setSort={setSort} />{error && <div className="error">{error}</div>}<TaskList tasks={visible} ownStatus /></>;
}
function TeamDetails() {
  const { id } = useParams(); const navigate = useNavigate(); const [team, setTeam] = useState(null); const [tasks, setTasks] = useState([]); const [userRole, setUserRole] = useState("Member"); const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState(""); const [priority, setPriority] = useState(""); const [sort, setSort] = useState("deadline");
  const load = useCallback(async () => {
    const data = await api(`/teams/${id}`); setTeam(data);
    const me = JSON.parse(atob(localStorage.getItem("token").split(".")[1])).id;
    const membership = data.members.find((m) => m.user._id === me);
    const currentUser = JSON.parse(localStorage.getItem("user") || "null");
    setUserRole(currentUser?.accountRole === "Admin" && membership?.role === "Admin" ? "Admin" : "Member");
    const taskData = await api(`/tasks/team/${id}`); setTasks(taskData);
  }, [id]);
  useEffect(() => { Promise.resolve().then(load).catch((err) => setError(err.message)); }, [load]);
  if (!team) return <div className="empty">{error || "Loading team..."}</div>;
  async function removeMember(memberId) { if (!window.confirm("Remove this member?")) return; try { await api(`/teams/${id}/members/${memberId}`, { method: "DELETE" }); await load(); } catch (err) { setError(err.message); } }
  async function toggleAdmin(member) { try { await api(`/teams/${id}/members/${member.user._id}/admin`, { method: "PATCH" }); await load(); } catch (err) { setError(err.message); } }
  async function regenerateCode() {
    if (!window.confirm("Regenerate the joining code? The old code will stop working.")) return;
    try { const result = await api(`/teams/${id}/code`, { method: "PATCH" }); setTeam({ ...team, joiningCode: result.joiningCode }); setNotice("Joining code regenerated."); }
    catch (err) { setError(err.message); }
  }
  async function copyCode() {
    try { await navigator.clipboard.writeText(team.joiningCode); setNotice("Joining code copied."); }
    catch { setNotice(`Joining code: ${team.joiningCode}`); }
  }
  async function deleteTeam() {
    if (!window.confirm(`Delete "${team.name}" and all its tasks?`)) return;
    try { await api(`/teams/${id}`, { method: "DELETE" }); navigate("/teams"); }
    catch (err) { setError(err.message); }
  }
  const visibleTasks = tasks.filter((task) => (!priority || task.priority === priority) && `${task.title} ${task.description}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === "priority" ? ["High", "Medium", "Low"].indexOf(a.priority) - ["High", "Medium", "Low"].indexOf(b.priority) : new Date(a.deadline) - new Date(b.deadline));
  return <><PageTitle title={team.name} action={userRole === "Admin" && <div className="title-actions"><Link className="primary button-link" to={`/teams/${id}/tasks/new`}>Create task</Link><button className="danger-button" onClick={deleteTeam}>Delete team</button></div>} />
    {error && <div className="error">{error}</div>}{notice && <div className="notice" role="status">{notice}</div>}
    {userRole === "Admin" && <section className="card join-code"><div><h3>Team joining code</h3><p>Share this code with people you want to invite.</p><code>{team.joiningCode}</code></div><div className="actions"><button onClick={copyCode}>Copy code</button><button onClick={regenerateCode}>Regenerate</button></div></section>}
    <div className="grid-two"><section><h3>Team tasks</h3><TaskFilters search={search} setSearch={setSearch} priority={priority} setPriority={setPriority} sort={sort} setSort={setSort} /><TaskList tasks={visibleTasks} ownStatus={userRole !== "Admin"} /></section><section className="card"><h3>Members</h3>{team.members.map((m) => <div className="member" key={m.user._id}><div><b>{m.user.name}</b><small>{m.user.email}</small></div><span>{m.role}</span>{userRole === "Admin" && <><button onClick={() => toggleAdmin(m)}>{m.role === "Admin" ? "Make member" : "Make admin"}</button><button onClick={() => removeMember(m.user._id)}>Remove</button></>}</div>)}</section></div>
  </>;
}
function TaskFormPage({ editing = false }) {
  const { id, teamId } = useParams(); const navigate = useNavigate();
  const [team, setTeam] = useState(null); const [form, setForm] = useState({ title: "", description: "", priority: "Medium", deadline: "", assigneeIds: [] });
  const [error, setError] = useState(""); const [saving, setSaving] = useState(false);
  useEffect(() => {
    async function load() {
      try {
        if (editing) {
          const task = await api(`/tasks/${id}`);
          const loadedTeam = await api(`/teams/${task.team._id}`);
          const currentUser = JSON.parse(localStorage.getItem("user"));
          if (currentUser.accountRole !== "Admin" || !loadedTeam.members.some((member) => member.user._id === currentUser.id && member.role === "Admin")) {
            throw new Error("Only team admins can create or edit tasks.");
          }
          setTeam(loadedTeam);
          setForm({ title: task.title, description: task.description || "", priority: task.priority, deadline: new Date(task.deadline).toISOString().slice(0, 16), assigneeIds: task.assignments.map((assignment) => assignment.user._id) });
        } else {
          const loadedTeam = await api(`/teams/${teamId}`);
          const currentUser = JSON.parse(localStorage.getItem("user"));
          if (currentUser.accountRole !== "Admin" || !loadedTeam.members.some((member) => member.user._id === currentUser.id && member.role === "Admin")) {
            throw new Error("Only team admins can create or edit tasks.");
          }
          setTeam(loadedTeam);
        }
      } catch (err) { setError(err.message); }
    }
    load();
  }, [editing, id, teamId]);
  async function submit(event) {
    event.preventDefault(); setError(""); setSaving(true);
    try {
      if (editing) await api(`/tasks/${id}`, { method: "PATCH", body: JSON.stringify(form) });
      else await api("/tasks", { method: "POST", body: JSON.stringify({ teamId, ...form }) });
      navigate(editing ? `/tasks/${id}` : `/teams/${teamId}`);
    } catch (err) { setError(err.message); } finally { setSaving(false); }
  }
  return <><PageTitle title={editing ? "Edit task" : "Create task"} action={<Link className="button-link secondary" to={editing ? `/tasks/${id}` : `/teams/${teamId}`}>Cancel</Link>} />
    {error && <div className="error">{error}</div>}
    {!team ? <div className="empty">{error || "Loading task form..."}</div> : <form className="card form task-form" onSubmit={submit}>
      <label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
      <label>Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
      <div className="grid-two"><label>Priority<select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label><label>Deadline<input type="datetime-local" value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} required /></label></div>
      <label>Assign members<select multiple value={form.assigneeIds} onChange={(event) => setForm({ ...form, assigneeIds: Array.from(event.target.selectedOptions, (option) => option.value) })} required>{team.members.map((member) => <option key={member.user._id} value={member.user._id}>{member.user.name} ({member.role})</option>)}</select><small>Hold Ctrl (Windows) or Command (Mac) to select multiple members. At least one assignee is required.</small></label>
      <button className="primary" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create and assign task"}</button>
    </form>}
  </>;
}
function TaskDetails() {
  const { id } = useParams(); const navigate = useNavigate(); const [task, setTask] = useState(null); const [error, setError] = useState(""); const [activity, setActivity] = useState([]); const [admin, setAdmin] = useState(false);
  const load = useCallback(async () => {
    const found = await api(`/tasks/${id}`); setTask(found);
    const team = await api(`/teams/${found.team._id}`);
    const storedUser = JSON.parse(localStorage.getItem("user"));
    setAdmin(storedUser.accountRole === "Admin" && team.members.some((member) => member.user._id === storedUser.id && member.role === "Admin"));
    const events = await api("/users/activity"); setActivity(events.filter((e) => e.task?._id === id || e.task === id));
  }, [id]);
  useEffect(() => { Promise.resolve().then(load).catch((err) => setError(err.message)); }, [load]);
  async function action(path, body) { setError(""); try { await api(`/tasks/${id}${path}`, body ? { method: "PATCH", body: JSON.stringify(body) } : { method: "PATCH" }); await load(); } catch (err) { setError(err.message); } }
  if (!task) return <div className="empty">{error || "Loading task..."}</div>;
  const user = JSON.parse(localStorage.getItem("user"));
  const assignment = task.assignments.find((item) => item.user._id === user.id);
  const displayedStatus = assignment?.taskStatus || task.status;
  async function deleteTask() {
    if (!window.confirm("Delete this task?")) return;
    try { await api(`/tasks/${id}`, { method: "DELETE" }); navigate("/teams"); } catch (err) { setError(err.message); }
  }
  return <><PageTitle title={task.title} action={<Link className="button-link secondary" to={`/teams/${task.team._id}`}>Back to {task.team.name}</Link>} />
    {error && <div className="error">{error}</div>}
    <div className="grid-two">
      <section className="card task-detail">
        <p>{task.description || "No description provided."}</p>
        <p><b>Priority:</b> {task.priority}</p><p><b>Deadline:</b> {new Date(task.deadline).toLocaleString()}</p>
        <p><b>Task status:</b> <span className={`badge ${displayedStatus === "Completed" ? "green" : task.delayed ? "red" : "blue"}`}>{task.delayed ? "Delayed" : displayedStatus}</span></p>
        {assignment && <p><b>Acknowledgement:</b> {assignment.acknowledgementStatus}</p>}
        {assignment && <div className="actions task-actions">
          {assignment.acknowledgementStatus !== "Acknowledged" && <button className="primary" onClick={() => action("/acknowledge")}>Acknowledge task</button>}
          {assignment.taskStatus !== "In Progress" && assignment.taskStatus !== "Completed" && <button disabled={assignment.acknowledgementStatus !== "Acknowledged"} title={assignment.acknowledgementStatus !== "Acknowledged" ? "Acknowledge the task first" : ""} onClick={() => action("/status", { status: "In Progress" })}>Start task</button>}
        </div>}
        {admin && <div className="actions task-actions">
          <Link className="button-link secondary" to={`/tasks/${id}/edit`}>Edit task</Link>
          {task.status !== "Completed" ? <button className="primary" onClick={() => action("/complete")}>Finalize as completed</button> : <button onClick={() => action("/reopen")}>Reopen task</button>}
          <button className="danger-button" onClick={deleteTask}>Delete task</button>
        </div>}
        {admin && <div className="assignee-list"><h3>Assignee progress</h3>{task.assignments.map((item) => <div className="member" key={item._id}><div><b>{item.user.name}</b><small>{item.user.email}</small></div><span>{item.acknowledgementStatus}</span><span>{item.taskStatus}</span></div>)}</div>}
      </section>
      <section className="card"><h3>Activity history</h3>{activity.length ? activity.map((event) => <div className="member" key={event._id}><div><b>{event.action.replaceAll("_", " ")}</b><small>{event.actor?.name || "Team member"} · {new Date(event.createdAt).toLocaleString()}</small>{event.details && <small>{event.details}</small>}</div></div>) : <div className="empty">No activity recorded.</div>}</section>
    </div>
  </>;
}
function Profile() {
  const [user, setUser] = useState(null);
  useEffect(() => { api("/auth/me").then((d) => setUser(d.user)).catch(console.error); }, []);
  return <><PageTitle title="Profile" /><div className="card profile">{user ? <><b>{user.name}</b><p>{user.email}</p><span className={`role-pill ${user.accountRole === "Admin" ? "admin" : ""}`}>{user.accountRole === "Admin" ? "Admin account" : "Member account"}</span></> : "Loading..."}</div></>;
}
function App() {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } });
  function logout() { localStorage.removeItem("token"); localStorage.removeItem("user"); setUser(null); }
  useEffect(() => { if (user) localStorage.setItem("user", JSON.stringify(user)); }, [user]);
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    api("/auth/me").then((data) => {
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
    }).catch((err) => {
      if (err.message.includes("session has expired") || err.message.includes("Please log in")) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      }
    });
  }, []);
  return <BrowserRouter><Routes>
    <Route path="/login" element={<AuthPage mode="login" setUser={setUser} />} /><Route path="/register" element={<AuthPage mode="register" setUser={setUser} />} />
    <Route path="/admin/login" element={<AuthPage mode="admin-login" setUser={setUser} />} /><Route path="/admin/register" element={<AuthPage mode="admin-register" setUser={setUser} />} />
    <Route path="/" element={<Protected user={user} onLogout={logout}>{user?.accountRole === "Admin" ? <Navigate to="/admin" replace /> : <Dashboard />}</Protected>} />
    <Route path="/admin" element={<Protected user={user} onLogout={logout}><AdminOnly user={user}><Dashboard adminView /></AdminOnly></Protected>} />
    <Route path="/teams" element={<Protected user={user} onLogout={logout}><Teams /></Protected>} />
    <Route path="/teams/:id" element={<Protected user={user} onLogout={logout}><TeamDetails /></Protected>} />
    <Route path="/teams/:teamId/tasks/new" element={<Protected user={user} onLogout={logout}><TaskFormPage /></Protected>} />
    <Route path="/tasks" element={<Protected user={user} onLogout={logout}><MyTasks /></Protected>} />
    <Route path="/tasks/:id/edit" element={<Protected user={user} onLogout={logout}><TaskFormPage editing /></Protected>} />
    <Route path="/tasks/:id" element={<Protected user={user} onLogout={logout}><TaskDetails /></Protected>} />
    <Route path="/profile" element={<Protected user={user} onLogout={logout}><Profile /></Protected>} />
  </Routes></BrowserRouter>;
}
export default App;
