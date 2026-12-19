# StudyPilot AI

An AI-powered study app for students. Organise subjects, write notes, track tasks and deadlines, and use Google Gemini to summarise notes and create quizzes. **Every person has a private account, and nobody else can see their data.**

**Tech stack:** React + Vite · Node.js + Express · MongoDB Atlas + Mongoose · Google Gemini (`@google/genai`) · Nodemailer (Gmail) · JWT + bcrypt · Axios

---

## Features

**Study tools**
- **Subjects**: create, rename, colour-code and delete.
- **Notes**: write, edit and filter by subject, with a saved AI summary on each note.
- **Tasks**: due dates, priorities, subjects, and complete/incomplete filters.
- **AI summaries**: one click to summarise any note.
- **AI quizzes**: generate multiple-choice quizzes from a note, with scores and explanations; quiz history with retake, last score and best score.
- **Dashboard**: tasks left, overdue count, totals, "Up next" and recent notes.

**Accounts and security**
- Sign up with a 6-digit code sent to your email, plus a welcome email.
- Login, forgot/reset password by email code, change password, and delete account (password + emailed code).
- Codes expire in 10 minutes, allow 5 wrong tries, and are stored only as hashes. Passwords are stored only as bcrypt hashes.
- 7-day login sessions (JWT); changing a password logs out other devices.
- Rate limiting on login/code routes and AI routes.
- Strict data privacy: the server checks ownership on every request.

**Design**
- Warm orange theme with a calm, clean look.
- Collapsible sidebar with a three-line toggle (icon-only on desktop, slide-in menu on phones).
- Top bar, footer and an About page.
- Light and dark mode, remembered on each device.
- Fully responsive for phone, tablet and desktop.

---

## Project structure

```
studypilot/
├── backend/    Express API, MongoDB models, email and Gemini services
└── frontend/   React + Vite web app
```

---

## Run it on your computer

You need [Node.js](https://nodejs.org) (LTS version). Open **two** terminal windows.

### 1. Backend
```bash
cd backend
npm install
```
Create `backend/.env` (copy `.env.example`) with:
```
PORT=5000
MONGO_URI=<your MongoDB Atlas connection string>
GEMINI_API_KEY=<your Google AI Studio key>
GEMINI_MODEL=<a Gemini model your key can use>
CLIENT_URL=http://localhost:5173

JWT_SECRET=<any long random text, 30+ characters>
EMAIL_USER=<your Gmail address>
EMAIL_PASS=<16-letter Gmail App password>

# Optional
EMAIL_FROM="StudyPilot AI" <your Gmail address>
EMAIL_HOST=
EMAIL_PORT=587
```
Start it:
```bash
npm run dev
```
You should see `MongoDB Atlas connected successfully`, then an email status line.

> **Try it without email:** leave `EMAIL_USER` and `EMAIL_PASS` empty. The 6-digit codes are then printed in the backend terminal instead of being emailed.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

### 3. Gmail sending (one time)
1. In your Google Account, turn on **2-Step Verification**.
2. Search for **App passwords** and create one named `StudyPilot`.
3. Paste the 16-letter code as `EMAIL_PASS` and your Gmail address as `EMAIL_USER`.
4. Restart the backend. Using a separate Gmail for the app is recommended.

### Old data from before accounts existed
Create your account first, then run once:
```bash
cd backend
npm run claim-data -- your@email.com
```

---

## Troubleshooting
- **MongoDB connection failed**: in Atlas, open *Network Access* and allow your IP; URL-encode special characters in the password.
- **JWT_SECRET is missing**: add it to `backend/.env`.
- **Email not arriving**: check spam, re-check the App password and that 2-Step Verification is on. The backend terminal shows the exact error.
- **Gemini key rejected or limit reached**: check `GEMINI_API_KEY`; the free tier has per-minute limits.
- **Frontend cannot reach the backend**: make sure the backend terminal is still running.

> Never share or upload your `.env` file. It is listed in `.gitignore`.

---

## API overview (`/api`)
- **Auth**: `/auth/register`, `/verify-email`, `/resend-otp`, `/login`, `/forgot-password`, `/reset-password`, `/me`, `/change-password`, `/delete-account/request`, `/delete-account/confirm`
- **Subjects, Notes, Tasks**: create, list, edit, delete (tasks can be marked complete)
- **AI**: note summarisation and quiz generation
- **Quizzes**: history and attempts
- `/stats` for the dashboard and `/health` for status

## Database (MongoDB)
`User`, `Subject`, `Note`, `Task` and `Quiz` collections. Every study document has a required, indexed `userId`.

---

## License
Add a license of your choice (for example MIT) before sharing the code publicly.
