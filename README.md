
# M.Tech Entrance Examination Registration and Application Management System

A full-stack web application for managing M.Tech entrance examination registrations, student applications, course selection, and administrative application verification.

## Project Overview

The M.Tech Entrance Portal provides a centralized platform where students can register, maintain their profiles, submit M.Tech applications, and track application status.

Administrators can manage courses, view applicant records, search and filter applications, verify student applications, and maintain application status history.

The application runs locally using React, Node.js, Express, and MySQL.

## Key Features

### Student Module

- Student registration and secure login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Student profile management.
- Automatic profile information retrieval.
- M.Tech course selection.
- Online application submission.
- Application status tracking.

### Admin Module

- Secure administrator login.
- Admin dashboard and applicant reports.
- View complete applicant information.
- Search applicants.
- Filter applications by course.
- Paginated applicant records.
- Manage M.Tech course options.
- Update application verification status.
- View application status history, including administrator and timestamp.

### Application Status Management

The portal supports the following application statuses:

- Draft
- Submitted
- Under Verification
- Approved
- Rejected

Status changes are stored in the database for tracking and accountability.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Backend | Node.js |
| API Framework | Express.js |
| Database | MySQL 8 |
| Authentication | JWT |
| Password Security | bcrypt |
| Email | Nodemailer (optional) |
| Development Environment | VS Code |

## Project Structure

```text
MTech-Entrance-Portal/
│
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── style.css
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── student.js
│   │   └── admin.js
│   ├── scripts/
│   │   └── create-admin.js
│   ├── db.js
│   ├── email.js
│   ├── server.js
│   └── .env.example
│
├── database/
│   └── schema.sql
│
├── .gitignore
└── README.md
```

## Database Design

Database name: `mtech_entrance_db`

Main tables:

| Table | Purpose |
|---|---|
| users | Student and administrator login details |
| students | Student personal information |
| courses | Available M.Tech specializations |
| applications | Submitted entrance applications |
| application_status_history | Application status change records |

MySQL is used for persistent storage and relational data management.

## Installation and Execution

### 1. Requirements

Install the following:

- Node.js
- MySQL Community Server 8
- MySQL Workbench (recommended)
- Visual Studio Code
- Git

### 2. Create the Database

1. Open MySQL Workbench.
2. Open `database/schema.sql`.
3. Execute the SQL script.
4. Verify that `mtech_entrance_db` and its tables are created.

### 3. Configure the Backend

Open a terminal in the project directory:

```bash
cd server
npm install
```

Create the environment file:

```powershell
Copy-Item .env.example .env
```

Update the `.env` file with your local MySQL credentials and a secure JWT secret.

Example configuration:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=mtech_entrance_db
JWT_SECRET=your_long_random_secret
```

Start the backend:

```bash
npm run dev
```

Backend URL: `http://localhost:5000`

### 4. Configure the Frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

### 5. Create an Administrator Account

From the `server` directory:

```bash
node scripts/create-admin.js admin@example.com StrongPassword123 "Portal Admin"
```

Use the generated administrator credentials to access the admin module. Replace the sample password with a strong private password.

## Application Workflow

1. Student creates an account.
2. Student logs in.
3. Student completes or updates their profile.
4. Student selects an M.Tech specialization.
5. Student submits the application.
6. Administrator views the submitted application.
7. Administrator verifies the application and updates its status.
8. Student views the updated application status.
9. Application status history records administrative changes.

## Security Features

- JWT-based authentication.
- bcrypt password hashing.
- Role-based access control.
- Protected student and administrator routes.
- Environment-based configuration.
- Sensitive files excluded through `.gitignore`.

## Optional Email Configuration

The application supports optional Gmail SMTP integration using Nodemailer.

SMTP can be configured through the backend `.env` file using a Google App Password.

Email functionality is not required for the core registration and application workflow.

## Future Enhancements

Possible future modules, subject to institutional requirements:

- Email and OTP verification.
- Online application fee payment.
- CAPTCHA integration.
- Admit card generation.
- Entrance examination scheduling.
- Examination results and merit lists.
- Application document uploads.
- Advanced reporting and analytics.

## Project Information

**Project Name:** M.Tech Entrance Examination Registration and Application Management System

**Project Type:** Full-Stack Web Application

**Development Mode:** Local Development

**Database:** MySQL

**Repository:** GitHub

---

*Note: This project is a local development implementation. Production deployment requires additional security, privacy, testing, backup, and institutional approval reviews.*
