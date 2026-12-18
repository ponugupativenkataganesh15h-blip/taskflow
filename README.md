# TaskFlow — Full-Stack Project & Task Management Web Application

**TaskFlow** is a full-stack collaborative project and task management web application built to help individuals and teams organize projects, manage tasks across a 4-stage Kanban workflow, track deadlines, and monitor real-time productivity metrics.

## Tech Stack

- **Frontend:** HTML5, CSS3, Bootstrap 5, Vanilla JavaScript, Chart.js
- **Backend:** Node.js, Express.js, RESTful APIs
- **Authentication & Security:** JSON Web Tokens (JWT), bcryptjs password hashing, parameterized SQL queries (`mysql2`)
- **Database:** MySQL (6 normalized relational tables)

## Key Features

- **User Authentication:** Secure registration and login with bcrypt password hashing and stateless JWT-protected API routes.
- **Analytics Dashboard:** Real-time KPI summary cards (Total Projects, Active Projects, Completed Tasks, Overdue Tasks), completion progress bar, and Chart.js visualizations.
- **Project Management:** Full CRUD operations for projects with status (`Planning`, `In Progress`, `On Hold`, `Completed`), priority (`Low`–`Urgent`), deadlines, and search/filtering.
- **Kanban & Task Tracking:** Interactive 4-stage Kanban board (`To Do` → `In Progress` → `Review` → `Completed`) with instant status updates and project-level filtering.
- **Task Collaboration:** Timestamped comment threads inside task cards for team updates and review notes.
- **Data Isolation:** All project and task queries are scoped strictly to the authenticated user via the `project_members` junction table.

## Database Schema (MySQL)

The database (`taskflow_db`) uses 6 normalized tables with foreign key constraints (`ON DELETE CASCADE`):

1. `users` — Account credentials and profile details
2. `projects` — Project metadata, status, priority, and deadlines
3. `project_members` — Many-to-many mapping of users to projects with role assignments
4. `tasks` — Individual tasks linked to projects and assignees
5. `comments` — Task-level discussion threads linked to users
6. `notifications` — Activity alerts with read/unread flags

## Project Structure

```text
TaskFlow/
├── index.html          # Landing page
├── login.html          # User login
├── register.html       # User registration
├── dashboard.html      # Main workspace (KPIs, Projects, Kanban & Tasks)
├── js/
│   ├── api.js          # Centralized fetch wrapper with JWT Authorization header
│   ├── auth.js         # Registration, login, and logout handling
│   └── dashboard.js    # Dashboard charts, project/task CRUD, comments
└── backend/
    ├── server.js       # Express entry point & route mounting
    ├── database.sql    # MySQL schema definition
    ├── .env.example    # Environment variable template
    └── middleware/
        └── auth.js     # JWT verification middleware
Local Setup & Execution
Prerequisites
Node.js (v18+ recommended)

MySQL Server

1. Database Setup
Start your local MySQL server.

Import backend/database.sql into MySQL to create taskflow_db and its 6 tables.

2. Backend Setup
Bash
cd backend
npm install
Create a .env file inside backend/ based on .env.example:

Code snippet
PORT=8000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=taskflow_db
JWT_SECRET=your_jwt_secret_key
Start the backend server:

Bash
npm run dev
The API will run at http://127.0.0.1:8000.

3. Frontend Setup
Open the root TaskFlow folder in VS Code, right-click index.html, and choose Open with Live Server (runs at http://127.0.0.1:5500).

Author
Ponugupati Venkata Ganesh

GitHub: ponugupativenkataganesh15h-blip
