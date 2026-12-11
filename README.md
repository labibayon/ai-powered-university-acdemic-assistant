# VidyaDesk — Bilingual University Academic Assistant

**VidyaDesk** is a bilingual (**English + বাংলা**) university academic workspace built for students and faculty. It combines multimodal lecture PDF analysis, structured note summarization, an interactive MCQ quiz studio with faculty grading review, real-time faculty-student seminar chat, and live upcoming class/quiz notifications.

---

## Key Features

- **Role-Verified Student & Faculty Portals**
  - Strict role isolation between Student and Faculty accounts (`scrypt` salted password hashing + HMAC-SHA256 bearer sessions).
  - First-time faculty setup or `FACULTY_ACCESS_CODE` verification prevents students from registering or signing in under faculty portals.
- **Faculty Profile, Contact & Course Management**
  - Faculty can add their contact number, update department details, assign existing courses to their profile, or create new courses directly from **Profile & Courses**.
  - Instructor contact details appear on the course overview for students.
- **Uploaded PDF Question & Answer**
  - Upload course PDFs or lecture notes (up to 15 MB) and ask questions in English or বাংলা with source citations and suggested follow-up questions.
- **Lecture Note Summarizer**
  - Turn uploaded PDFs or pasted lecture transcripts into concise, comprehensive, or exam-focused study briefs in English, বাংলা, or Bilingual mode.
- **MCQ Studio & Faculty Answer Checker**
  - Generate AI practice quizzes from course materials or author custom MCQ decks manually.
  - Server-graded quiz submissions preserve every student attempt securely.
  - Faculty can inspect each student's answer sheet question-by-question and save written feedback remarks.
- **Real-Time Faculty–Student Seminar Chat**
  - Live Server-Sent Events (SSE) course chat with announcements, message pinning, faculty answer endorsement, study-pack sharing, and AI-assisted reply drafting for faculty.
- **Upcoming Class & Quiz Notifications**
  - Faculty can schedule upcoming quizzes, classes, and assignments; students receive live in-app alert banners, countdowns, unread badges, and optional desktop notifications.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend**: Express, Node.js (`tsx` in development, native TypeScript execution in Node 22+ for production), Server-Sent Events (SSE)
- **AI Integration**: Server-side `@google/genai` SDK
- **Persistence**: Local file-backed JSON store & uploaded file storage under `.data/` (git-ignored)

---

## Getting Started

### 1. Prerequisites
- Node.js **22+**
- A valid `GEMINI_API_KEY`

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

```env
GEMINI_API_KEY="your_api_key_here"
APP_URL="http://localhost:3000"
FACULTY_ACCESS_CODE="optional_faculty_signup_code"
```

> **Note:** If `FACULTY_ACCESS_CODE` is left empty, the first faculty member who registers on the Faculty Portal sets the department Faculty Access Code.

### 4. Run in Development
```bash
npm run dev
```
The server starts on `http://localhost:3000`.

### 5. Build & Run in Production
```bash
npm run build
npm start
```

---

## Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Starts the Express + Vite development server on port `3000` |
| `npm run build` | Builds the frontend production bundle into `dist/` |
| `npm start` | Runs the production Node server serving API routes and `dist/` |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |

---

## Project Structure

```text
├── server.ts                  # Express API, auth/RBAC, SSE streams, and AI routes
├── index.html                 # HTML entry point and Google Fonts (Bricolage Grotesque & Hind Siliguri)
├── src/
│   ├── App.tsx                # Main academic studio shell & session state
│   ├── i18n.ts                # English and বাংলা UI dictionaries
│   ├── types.ts               # Shared TypeScript interfaces
│   └── components/
│       ├── AuthPortal.tsx     # Role-locked Student & Faculty login/registration
│       ├── OverviewPanel.tsx  # Course dashboard, instructor contact, schedule & library
│       ├── PdfQaPanel.tsx     # Multimodal PDF & lecture note Q&A
│       ├── SummarizerPanel.tsx# Bilingual lecture note summarizer
│       ├── McqStudioPanel.tsx # AI/manual MCQ generator & faculty submission checker
│       ├── FacultyChatPanel.tsx # Real-time seminar chat & announcements
│       ├── ProfileModal.tsx   # Profile, contact number & faculty course management
│       ├── NewCourseModal.tsx # Create course modal (Faculty only)
│       ├── ScheduleEventModal.tsx # Schedule class/quiz modal (Faculty only)
│       └── UploadMaterialModal.tsx # Upload PDFs or lecture notes
└── .env.example               # Sample environment configuration
```

---

## License

Apache-2.0
