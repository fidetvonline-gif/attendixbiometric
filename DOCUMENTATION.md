# Attendix: Biometric Attendance & Intelligent Analytics System

## 1. Overview
Attendix is a full-stack web application designed for modern educational institutions to manage attendance securely and intelligently. It leverages biometric authentication (WebAuthn) to eliminate proxy attendance and uses Gemini AI to provide predictive analytics on student success.

---

## 2. Core Features

### 🔐 Biometric Authentication
- **Fingerprint/FaceID Enrollment:** Students register their hardware-bound credentials during the first-time setup.
- **Secure Check-In:** Uses the WebAuthn API to verify identity locally on the device. No biometric data is ever stored on the server.
- **Anti-Proxy:** Since credentials are bound to the physical device and biometric scan, students cannot "sign in" for their peers.

### 📊 Intelligent Analytics (AI-Powered)
- **Predictive Success Modeling:** Analyzes attendance trends to predict the probability of student success.
- **Risk Categorization:** Automatically flags students as High, Medium, or Low risk based on engagement.
- **Actionable AI Advice:** Uses Gemini 3 Flash to generate specific intervention strategies for lecturers to help struggling students.

### ⚡ Real-Time Monitoring
- **Live Session Tracking:** Lecturers see check-ins as they happen via Supabase Realtime (PostgreSQL changes).
- **Instant Feedback:** Students receive immediate confirmation upon successful biometric verification.

### 📋 Management Tools
- **Class Management:** Create, edit, and delete classes.
- **Attendance History:** View and export historical data to CSV.
- **Student ID Cards:** Digital ID cards with QR codes for quick identification.

---

## 3. User Roles

### 🎓 Students
- Register biometric credentials.
- Check-in to active sessions.
- View and download digital Student ID cards.

### 👨‍🏫 Lecturers
- Manage their own classes.
- Start/Stop attendance sessions.
- View real-time attendance lists.
- Access AI-powered student success analytics.
- Export attendance data for grading.

### 🛠️ Administrators
- Full oversight of all classes in the system.
- Manage lecturers and student records.
- Access global attendance history.

---

## 4. Technical Architecture

### Frontend
- **Framework:** React 19 with Vite.
- **Styling:** Tailwind CSS with Shadcn UI components.
- **Icons:** Lucide React.
- **Animations:** Motion (formerly Framer Motion).
- **Charts:** Recharts for data visualization.

### Backend & Database
- **Database:** Supabase (PostgreSQL).
- **Authentication:** Supabase Auth (Email/Password for Lecturers, WebAuthn for Students).
- **Real-time:** Supabase Realtime for live attendance updates.

### AI Integration
- **Model:** Gemini 3 Flash via `@google/genai` SDK.
- **Purpose:** Analyzing attendance patterns and generating natural language predictions and advice.

---

## 5. Security & Privacy
- **WebAuthn:** The gold standard for web security. Actual biometric data (fingerprints) stays on the student's device secure enclave.
- **Admin Controls:** Restricted access to sensitive management features based on user metadata and email verification.

---

## 6. Setup Instructions
1. **Environment Variables:**
   - `VITE_SUPABASE_URL`: Your Supabase project URL.
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anonymous key.
   - `GEMINI_API_KEY`: Your Google AI Studio API key.
2. **Database:** Run the provided migrations to set up `students`, `classes`, `sessions`, and `attendance` tables.
3. **Deployment:** Compatible with any modern static hosting (Vercel, Netlify, Cloud Run).

---
*Built with ❤️ by Fidetvmedia Studio*
