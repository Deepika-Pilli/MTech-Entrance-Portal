# M.Tech Entrance Portal (Local Development)

A local full-stack starter project:
- React + Vite frontend
- Node.js + Express backend
- MySQL database
- JWT authentication + bcrypt password hashing
- Optional Gmail SMTP using Nodemailer

## Folder layout

```text
MTech-Entrance-Portal/
  client/       React frontend
  server/       Express backend
  database/     MySQL schema and sample courses
  README.md
```

No cloud database or hosting is required. MySQL and the app run on your computer.
Email sending is optional and uses internet only when SMTP is configured.

## 1. Requirements

Install:
- Node.js LTS
- MySQL Community Server
- (Optional) MySQL Workbench
- VS Code

## 2. Create the database

Open MySQL Workbench, open `database/schema.sql`, and execute it.
It creates `mtech_entrance_db`, its tables, and sample M.Tech courses.

## 3. Configure the backend

Open a terminal in `server/`:

```bash
npm install
```

Copy `.env.example` to `.env` and update the MySQL settings.

Windows PowerShell:
```powershell
Copy-Item .env.example .env
```

Start the backend:
```bash
npm run dev
```

Backend: http://localhost:5000

## 4. Configure the frontend

Open another terminal in `client/`:

```bash
npm install
npm run dev
```

Frontend: http://localhost:5173

## 5. First use

1. Open the frontend URL.
2. Register a student account.
3. Log in using the email and password created during registration.
4. Complete the M.Tech application.
5. To test the admin reports, create an admin account directly in MySQL only after generating a bcrypt hash, or use the provided admin setup instructions below.

### Create an admin account

In the `server/` folder, run:
```bash
node scripts/create-admin.js admin@example.com StrongPassword123 "Portal Admin"
```
Then log in using that email and password. Change the sample password immediately.

## Email configuration (optional)

To send registration confirmation emails, set:
- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=465`
- `SMTP_SECURE=true`
- `SMTP_USER=your-gmail-address`
- `SMTP_PASS=your-16-character-google-app-password`
- `MAIL_FROM=your-gmail-address`

Use a Google App Password, not your normal Gmail password. If SMTP is not configured, registration still works locally and the backend logs that email is not configured.

## Important notes

- This is a development starter, not a production-ready government examination portal.
- Do not use real student personal data until security, privacy, backup, access-control and validation reviews are completed.
- Course names are sample data. Confirm the actual M.Tech specializations and required fields with the CEO.
- Fee payment, CAPTCHA, OTP, admit card and result modules are not included because their requirements are not confirmed.
