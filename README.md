# Task Management System

## 1. Project name and description

**Task Management System (TaskFlow)** is a MERN-stack web application I planned to make team work easier to organize. It gives admins one place to create teams, assign and track work, while members can join a team, acknowledge tasks, and update the status of their own assignments.

I wanted the application to make responsibilities and deadlines clear without giving every user the same permissions.

## 2. Features and functionality

- Separate registration and sign-in pages for Admin and Member accounts.
- Admins can create teams, manage team members, and share or regenerate a joining code. A team can have up to 8 members and up to 2 admins.
- Members can join an existing team with its joining code. Only Admin accounts can create teams.
- Admins can create, edit, and delete tasks; assign each task to one or more current team members; and set a priority and deadline.
- Members can see their assigned tasks, acknowledge them, and move their assignment between Pending and In Progress. Acknowledgement is required before starting.
- Admins can see team task progress, finalize tasks as Completed, and reopen completed tasks.
- Tasks past their deadline are displayed as **Delayed** until an admin finalizes them.
- Task lists support search, priority filtering, sorting by priority or deadline, and pagination.
- Role-specific dashboards summarize task progress, completion, deadlines, and delayed work.
- Task activity history records events such as task creation, assignment changes, acknowledgement, status changes, completion, and reopening.
- Passwords are hashed before they are stored. Authenticated API requests use JWTs that expire after two hours.

### Website workflow for a new user

The website has two role-specific journeys. An Admin account is used to set up teams and manage work; a Member account is used to join teams and complete assigned work.

**Admin journey**

```mermaid
flowchart LR
    A["Register with admin code or sign in"] --> B["Admin dashboard"]
    B --> C["Create a team"]
    C --> D["Share the team joining code"]
    D --> E["Manage team members"]
    E --> F["Create tasks and assign members"]
    F --> G["Monitor progress and activity"]
    G --> H["Finalize or reopen tasks"]
```

**Member journey**

```mermaid
flowchart LR
    A["Register or sign in"] --> B["Enter a team joining code"]
    B --> C["Open My Teams"]
    C --> D["View assigned tasks"]
    D --> E["Acknowledge a task"]
    E --> F["Update status to In Progress"]
    F --> G["Admin reviews and finalizes completion"]
```

The two journeys meet when a Member joins the team using the code shared by an Admin. The Admin can then assign tasks to current team members. Members see their own assignments; Admins see and manage the tasks for teams they administer.

**Task lifecycle:** Admin creates and assigns the task → Member acknowledges it → Member starts work → Admin finalizes it as Completed. If its deadline passes first, it is shown as Delayed. An Admin can reopen a completed task.

## 3. Technologies used

| Area | Technologies |
| --- | --- |
| Frontend | React, React Router, Vite, CSS |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication and security | JWT, bcryptjs |
| Supporting tools | CORS, Morgan, concurrently, Oxlint |

## 4. Application architecture

The application uses a browser-based React frontend, a REST API built with Express, and MongoDB accessed through Mongoose. The frontend sends authenticated requests to the API with a Bearer token. The API checks the user’s account role and team membership before returning or changing team and task data.

```mermaid
flowchart LR
    Browser["Browser / React UI"] -->|"HTTP + JSON, JWT"| API["Express REST API"]
    API --> Auth["Authentication and authorization"]
    API --> Models["Mongoose models"]
    Models --> DB[("MongoDB")]
```

The backend groups API routes by responsibility:

- `/api/auth` — member/admin registration, sign-in, and current-user lookup.
- `/api/teams` — team creation, joining, member administration, and joining codes.
- `/api/tasks` — task lists, assignments, acknowledgements, statuses, and dashboard data.
- `/api/users` — profile and activity-history data.

The main database entities are Users, Teams, Tasks, and Activity records. Each task contains individual assignment records so that each assignee has their own acknowledgement and task status.

## 5. Setup and installation

### Requirements

- Node.js 20 or later and npm.
- MongoDB running locally, or a MongoDB connection URI.

### Install

1. Open a terminal in the project folder.
2. Install the root development dependency and the frontend/backend dependencies:

   ```sh
   npm install
   npm run install:all
   ```

3. Create the backend environment file:

   **PowerShell**

   ```powershell
   Copy-Item backend/.env.example backend/.env
   ```

   **macOS/Linux**

   ```sh
   cp backend/.env.example backend/.env
   ```

4. Edit `backend/.env` and set private values:

   ```dotenv
   PORT=5000
   MONGODB_URI=mongodb://127.0.0.1:27017/task_management
   JWT_SECRET=replace-with-a-long-random-secret
   ADMIN_REGISTRATION_CODE=set-a-private-admin-registration-code
   ```

   Use a strong random `JWT_SECRET` and a private admin registration code. Do not commit `backend/.env` or share the admin code. The `.env.example` file is a template, not a production secret.

## 6. Instructions to run the application

1. Make sure MongoDB is running and `backend/.env` contains a valid connection string and secrets.
2. From the project root, start the API and frontend together:

   ```sh
   npm run dev
   ```

3. Open `http://localhost:5173` in a browser. The API runs at `http://localhost:5000`; its health endpoint is `http://localhost:5000/api/health`.

To run the services separately, use two terminals:

```sh
cd backend
npm run dev
```

```sh
cd frontend
npm run dev
```

Members register and sign in at `/register` and `/login`. Admins register at `/admin/register` using the configured admin registration code, then sign in at `/admin/login`.

## 7. Short demonstration

This is the end-to-end flow I designed the application around:

1. I register an Admin account and sign in to the Admin portal.
2. I create a team and share its joining code with the people who should join.
3. A Member registers, signs in to the Member portal, and joins the team with that code.
4. I create a task, assign it to one or more team members, and set its priority and deadline.
5. The Member opens the assignment, acknowledges it, and starts work. The task appears as delayed if its deadline passes before completion.
6. I review the team’s progress and finalize the task as Completed, or reopen it if more work is needed.

The dashboards and task detail pages show each role the information and actions available to it.

## 8. My AI development experience with Code0

I used **Code0** as an AI development assistant to turn my project idea and requirements into a working application. I asked it to help plan the Admin and Member workflows, implement the features I described, connect the frontend, backend, and database, and refine the interface. I reviewed the changes, ran the application, and used linting, builds, and API checks to verify the result.

### Specific tasks I used Code0 for

1. I asked Code0 to set up the MERN project structure, database models, and JWT-based registration and sign-in flows.
2. I asked Code0 to build separate Admin and Member experiences, including team-level permissions and protected actions.
3. I asked Code0 to implement task assignment and lifecycle rules for deadlines, priorities, acknowledgements, status updates, admin completion, and reopening.
4. I asked Code0 to connect the React pages and add dashboard metrics, task search/filter/sort, pagination, and password visibility controls.
5. I used Code0 to troubleshoot API and UI behavior, improve the responsive styling, and validate the frontend with lint and production-build checks.

Using Code0 helped me iterate from written requirements to a connected prototype while keeping the important business rules visible throughout development.
