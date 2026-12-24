# 🚀 PrepAi

### **AI-Powered Job Interview Preparation Platform**

🔗 **Live Frontend URL**: [gen-ai-job-preparation-web-applicat-eta.vercel.app](https://gen-ai-job-preparation-web-applicat-eta.vercel.app)

🔗 **Backend Service URL**: [gen-ai-job-preparation-web-application-5rhs.onrender.com](https://gen-ai-job-preparation-web-application-5rhs.onrender.com)


PrepAi helps you prepare for a job interview. Add a job description and your resume, and it makes a plan for that job: likely questions, a live practice interview, a match score, a one-minute pitch, a day-by-day road map, a tailored resume and a cover letter.

---

## ✨ Features

* **Live interview**: choose the kind, difficulty and length. Each question follows from your last answer, and you get scored feedback at the end. An interview continues after a page reload.
* **Questions**: technical and behavioral questions with coaching, scored practice answers and your earlier scores.
* **Resume match**: the score is counted in plain code, not guessed by AI, so the same resume always gets the same score for a job. The page shows how it was counted.
* **Honest resume**: the AI may only reorder and reword your own facts. Numbers and skills your resume doesn't mention are left out or marked for you to check, and the PDF is locked until every marked line is settled.
* **Cover letter and pitch**: written from your own details, with a warning if a number isn't in your resume.
* **Road map**: 1 to 14 days, fitted to your interview date.
* **Applications**: status, company, dates and notes for every job.
* **Progress**: scores over time, weakest skills, and questions worth trying again.
* **Accounts**: sign in, reset a forgotten password by email, and keep one resume for many jobs.

### Security
* Every plan, answer and interview can only be opened by its owner.
* Reset links work once, for 30 minutes, and sign out every other device.
* Only the PrepAi website may call the backend from a browser. The address is in `Backend/src/config/site.js`.
* Rate limits, input checks, NoSQL operator removal and Helmet headers.

---

## 🛠️ Technology Stack

### **Frontend**
* **React 19** & **Vite** (Next-Gen frontend tooling)
* **React Router** (Client-side routing)
* **Sass (SCSS)** (Structured stylesheets & transitions)
* **Axios** (HTTP client with interceptors)

### **Backend**
* **Node.js** & **Express** (REST API architecture)
* **MongoDB** & **Mongoose** (Database modeling)
* **Google GenAI SDK** (Gemini Flash models)
* **Puppeteer** (Chromium headless PDF renderer)

---

## 🚀 Setup & Installation

### **Prerequisites**
* [Node.js](https://nodejs.org/) (v20.19 or higher)
* [MongoDB](https://www.mongodb.com/) (Local server or MongoDB Atlas cluster)

---

### **1. Clone & Project Directory**
```bash
git clone https://github.com/vaibhavpokhriyal13/Gen-AI-Job-Preparation-Web-Application.git
cd Gen-AI-Job-Preparation-Web-Application
```

---

### **2. Backend Configuration**
1. Navigate to the `Backend` directory:
   ```bash
   cd Backend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and fill it in:

   | Name | What it is |
   |---|---|
   | `MONGO_URI` | MongoDB connection string |
   | `JWT_SECRET` | A long random text that signs sessions |
   | `GOOGLE_GENAI_API_KEY` | Gemini API key |
   | `CLIENT_URL` | Address of the website, such as `http://localhost:5173` |
   | `BREVO_API_KEY` | Sends password reset emails. Without it, the link is printed in the backend log while developing |
   | `EMAIL_FROM` | A sender address you have verified in Brevo |
4. Start the development server:
   ```bash
   npm run dev
   ```

---

### **3. Frontend Configuration**
1. Navigate to the `Frontend` directory:
   ```bash
   cd ../Frontend
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Create a `.env` configuration file:
   ```env
   VITE_API_URL=http://localhost:3000
   ```
4. Run locally:
   ```bash
   npm run dev
   ```

---

## 🧪 Tests

From `Backend`:

```bash
npm test          # uses a temporary database and a stand-in for the AI
npm run test:email -- you@example.com  # sends one real email to check the Brevo setup
npm run dev:fake  # the same setup as a running backend, for trying the website for free
```

---

## 📂 Project Architecture

```text
├── Backend/
│   ├── src/
│   │   ├── controllers/      # API controller callbacks
│   │   ├── middlewares/      # JWT protection, file-upload & sanitizers
│   │   ├── models/           # Mongoose Database Schemas
│   │   ├── routes/           # Router endpoints (Auth, Interview)
│   │   ├── services/         # AI, score, resume checks, email, PDF
│   │   └── app.js            # Express server initialization
│   ├── test/                 # Automatic tests and the practice backend
│   └── package.json
│
├── Frontend/
│   ├── public/               # Favicon & assets
│   ├── src/
│   │   ├── features/
│   │   │   ├── auth/         # Sign in, create account, forgotten password
│   │   │   └── interview/    # New plan, applications, progress, and one file per plan tab
│   │   ├── ui/               # Artwork, header, speech, API client
│   │   ├── style.scss        # The whole design system
│   │   └── main.jsx          # Entry point
│   └── package.json
```

---

## ⚡ Render Free Tier Warm-up Note
This project is built to handle Render's free tier limitations gracefully:
* **Waking up**: if the server is asleep, the website says so while it waits.
* **Keep-Alive Recommendation**: Configure a free cron checker at [cron-job.org](https://cron-job.org/) pointing to `https://your-backend.onrender.com/api/auth/get-me` every 14 minutes to keep the server awake. Render gives a limited number of free hours each month, so check your usage.

---

## 📄 License
This project is open-source. Feel free to clone, edit, or submit pull requests.
