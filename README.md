# 🎯 InterviewPilot – AI Mock Interview Platform

A modern **AI-powered mock interview web application** designed to simulate realistic technical interviews for students and job seekers. InterviewPilot supports **role-based interviews, resume-aware questioning, voice input, AI-powered evaluation, per-question timers, interview history, and two interview modes — Standard and Realistic.**

---

🔗 **Live Demo:** Coming Soon

---

## 📌 Table of Contents

- [✨ Features](#-features)
- [📸 Screenshots](#-screenshots)
- [🛠️ Tech Stack](#️-tech-stack)
- [📦 Installation](#-installation)
- [🚀 Usage](#-usage)
- [🎨 UI & UX Highlights](#-ui--ux-highlights)
- [🤖 AI Interview Flow](#-ai-interview-flow)
- [📄 Resume-Aware Interviews](#-resume-aware-interviews)
- [🎙️ Voice Input](#-voice-input)
- [🎥 Realistic Interview Mode](#-realistic-interview-mode)
- [📊 AI Evaluation & Reports](#-ai-evaluation--reports)
- [📈 Interview Dashboard](#-interview-dashboard)
- [🔐 Authentication & Data Security](#-authentication--data-security)
- [🗂️ Project Structure](#️-project-structure)
- [📚 What I Learned](#-what-i-learned)
- [🚢 Deployment](#-deployment)
- [🔮 Future Improvements](#-future-improvements)
- [📄 License](#-license)
- [👨‍💻 Author](#-author)

---

## ✨ Features

### 🎯 Core Features

- **Role-Based Interviews** – Choose from SDE Intern, Data Analyst, and Frontend Developer roles
- **AI-Powered Interviewer** – AI conducts a structured interview one question at a time
- **Exactly 5 Main Questions** – Each interview follows a controlled five-question structure
- **Per-Question Evaluation** – Every main answer receives an individual score out of 10
- **Automated Final Report** – Generates a complete performance report after the interview
- **Per-Question Timer** – Each question has its own countdown timer
- **Automatic Submission** – Answers are automatically submitted when the timer expires
- **Short-Answer Confirmation** – Prevents accidental submission of incomplete responses
- **Follow-Up Questions** – Resume-related follow-up questions can be asked without replacing the five main questions

### 📄 Resume-Aware Interviewing

- Optional **PDF/DOCX resume upload**
- Resume text extracted directly for the interview session
- AI can generate questions based on resume projects and experience
- Resume-aware follow-up questions
- Resume content remains session-only and is not stored as persistent interview history

### 🎙️ Voice Interaction

- Live speech-to-text transcription
- Microphone input for interview responses
- Editable generated transcripts
- Manual stop functionality
- Silence detection
- Explicit answer submission
- Keyboard editing available for correcting transcription errors

### 🎥 Realistic Interview Mode

- Camera and microphone enabled throughout the interview
- Live candidate video preview
- AI interviewer status panel
- Voice-first response experience
- Coding questions supported with a code editor
- Keyboard input available for coding questions
- Internal scrolling for questions, transcripts, and code
- Camera and microphone are not recorded or uploaded

### 📊 Interview Reports

- Individual score for each of the five main questions
- One-line justification for every score
- Exactly 2 overall strengths
- Exactly 2 overall weaknesses
- Weakest answer identification
- AI-generated model answer for the weakest response

### 🔐 Authentication & Persistence

- Email/password authentication
- Google authentication
- Persistent login sessions
- Cloud-based interview history
- User-specific interview records
- Secure database access using Row Level Security (RLS)

### 📈 Dashboard

- Completed interview history
- Role-based filtering
- Date filtering
- Score filtering
- Performance statistics
- Skill-trend insights
- Reopen previous interview reports
- Cloud-persisted interview data

---

## 📸 Screenshots

> Screenshots showing the role selection, interview modes, AI interview interface, realistic interview experience, and evaluation reports.

![Role Selection](screenshots/role-selection.png)

![Standard Interview](screenshots/standard-interview.png)

![Realistic Interview](screenshots/realistic-interview.png)

![Interview Report](screenshots/interview-report.png)

![Dashboard](screenshots/dashboard.png)

> **Note:** Replace the image paths above with the actual screenshot filenames in the repository.

---

## 🛠️ Tech Stack

### Frontend

- **React** – Component-based user interface
- **TypeScript** – Type-safe application development
- **HTML5** – Application structure
- **CSS** – Responsive layouts and styling

### AI & Conversational Logic

- **Claude / Anthropic AI** – Interview question generation and response evaluation
- **System Prompt Engineering** – Structured interviewer behavior
- **Multi-Turn Conversation Context** – Maintains previous questions and answers throughout the interview
- **AI Evaluation Logic** – Per-answer scoring and automated feedback generation

### Backend & Database

- **Supabase** – Backend infrastructure and cloud persistence
- **PostgreSQL** – Interview history database
- **Supabase Authentication** – User authentication and session management
- **Row Level Security (RLS)** – User-level data isolation

### Browser APIs

- **Web Speech API** – Speech-to-text transcription
- **MediaDevices API** – Camera and microphone access

### Development & Deployment

- **Lovable** – AI-assisted application development
- **GitHub** – Source control and project versioning
- **Vercel** – Deployment

---

## 📦 Installation

### Prerequisites

Make sure you have:

- Node.js installed
- npm installed
- A Supabase project
- Required AI API configuration

### Clone the Repository

~~~bash
git clone https://github.com/vedansh-pandey18/InterviewPilot.git
cd InterviewPilot
~~~

### Install Dependencies

~~~bash
npm install
~~~

### Environment Variables

Create a `.env` file in the project root and configure the required environment variables.

~~~env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
~~~

Configure the AI provider according to the API integration used by the application.

> **Important:** Never commit private API keys, service-role keys, passwords, or other secrets to GitHub.

### Start the Development Server

~~~bash
npm run dev
~~~

The application should now be available at the local development URL provided by the development server.

---

## 🚀 Usage

### Getting Started

1. Open InterviewPilot
2. Create an account or sign in
3. Select an interview role
4. Choose **Standard Mode** or **Realistic Mode**
5. Optionally upload your resume
6. Start the interview
7. Answer five main questions
8. Review your AI-generated evaluation
9. View your performance in the dashboard

### 🎯 Available Roles

- **SDE Intern**
- **Data Analyst**
- **Frontend Developer**

### 📝 Standard Mode

Standard Mode provides a conversational interview experience where the candidate can respond using text and voice transcription.

### 🎥 Realistic Mode

Realistic Mode provides a more immersive interview experience using the candidate's:

- Camera
- Microphone
- Voice transcription
- Code editor for coding questions

---

## 🎨 UI & UX Highlights

- Clean and professional interview interface
- Navy and white visual theme
- Role-based onboarding
- Dedicated Standard and Realistic interview modes
- Per-question timer
- Clear question and answer sections
- Live microphone status
- Candidate camera preview
- AI interviewer status indicators
- Editable voice transcripts
- Internal scrolling for long questions and answers
- Dedicated coding interface for programming questions
- Structured final evaluation report
- Responsive design for different screen sizes
- Authentication-protected interview history

The interface is designed to keep the candidate focused on the interview while providing clear feedback and controls throughout the session.

---

## 🤖 AI Interview Flow

InterviewPilot follows a structured conversational workflow.

~~~text
User Login
    ↓
Select Interview Role
    ↓
Choose Interview Mode
    ↓
Optional Resume Upload
    ↓
Start Interview
    ↓
AI asks Question 1
    ↓
Candidate Answers
    ↓
AI acknowledges response
    ↓
AI asks Question 2
    ↓
Candidate Answers
    ↓
        ...
    ↓
AI asks Question 5
    ↓
Candidate Answers
    ↓
Full Conversation Context
    ↓
AI Evaluation
    ↓
Final Interview Report
    ↓
Save Interview History
    ↓
Dashboard
~~~

### Multi-Turn Context Management

The application maintains the full interview conversation context across AI requests.

This allows the AI to retain:

- Previous questions
- Previous answers
- Interview role
- Resume context
- Follow-up interactions
- Overall interview state

Maintaining conversation history is important because each AI request is otherwise treated as an independent interaction.

---

## 📄 Resume-Aware Interviews

Candidates can optionally upload their resume before beginning an interview.

### Supported Formats

- PDF
- DOCX

The resume is processed for the current interview session and can be used by the AI to generate more personalized questions.

For example, the AI may ask about:

- Projects
- Technologies
- Development experience
- Skills listed on the resume
- Specific achievements

### Resume Privacy

Resume content is kept **session-only** and is not stored as part of the persistent interview history.

---

## 🎙️ Voice Input

InterviewPilot supports live speech-to-text responses through the browser.

### Voice Flow

~~~text
Click Microphone
      ↓
Start Listening
      ↓
Speak Answer
      ↓
Live Transcription
      ↓
Review / Edit Transcript
      ↓
Submit Answer
~~~

The transcript remains editable before submission.

This allows users to correct speech-recognition mistakes involving:

- Technical terminology
- Programming languages
- Company names
- Acronyms
- SQL keywords
- Other incorrectly recognized words

The application does not automatically submit the generated transcript.

---

## 🎥 Realistic Interview Mode

Realistic Mode is designed to make the interview experience closer to a real video interview.

### Features

- Camera enabled throughout the session
- Microphone enabled throughout the session
- Live candidate video preview
- AI interviewer status
- Voice-first answering
- Live speech transcription
- Editable transcripts
- Coding question support
- Keyboard input for coding questions
- Per-question timer

### Realistic Mode Flow

~~~text
Camera + Microphone Permission
              ↓
      Candidate Preview
              ↓
       AI Asks Question
              ↓
       Candidate Answers
              ↓
     Speech Transcription
              ↓
      Candidate Reviews
              ↓
        Submit Answer
              ↓
      Next Question
~~~

Camera and microphone data are used for the live interview experience.

**Audio and video are not recorded or uploaded.**

---

## 📊 AI Evaluation & Reports

After the fifth main question is answered, InterviewPilot generates a structured evaluation.

### Per-Question Evaluation

Each of the five main questions receives:

- Question
- Score out of 10
- One-line justification

### Overall Evaluation

The report contains:

- **2 Strengths**
- **2 Weaknesses**
- **Weakest Answer**
- **Model Answer for Weakest Response**

This makes the evaluation actionable rather than providing only a numerical score.

### Example

~~~text
Question 1
Score: 8/10
Good understanding of the concept, but the explanation could be more structured.

Question 2
Score: 6/10
The approach was correct but lacked sufficient technical detail.

...

Overall Strengths
1. Strong technical fundamentals
2. Clear communication

Overall Weaknesses
1. Improve answer structure
2. Provide more concrete examples

Weakest Answer
Question 2

Model Answer
A stronger candidate response would...
~~~

---

## 📈 Interview Dashboard

The dashboard provides a centralized view of completed interviews.

### Dashboard Features

- Interview history
- Interview scores
- Role filtering
- Date filtering
- Score filtering
- Skill trends
- Performance insights
- Previous report reopening

Because interview history is associated with the authenticated account, users can access their previous interview reports across sessions.

---

## 🔐 Authentication & Data Security

InterviewPilot uses Supabase Authentication and cloud persistence.

### Authentication

Users can authenticate using:

- Email & Password
- Google

Authentication sessions persist across page refreshes.

### Data Isolation

Interview records are associated with the authenticated user's ID.

Supabase Row Level Security ensures that users can only access their own interview data.

### Privacy

- Resume text remains session-only
- Audio is not recorded or uploaded
- Video is not recorded or uploaded
- Interview history is stored securely in the authenticated user's account

---

## 🗂️ Project Structure

~~~text
InterviewPilot/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── interview/
│   │   ├── dashboard/
│   │   ├── auth/
│   │   └── ui/
│   │
│   ├── pages/
│   │   ├── Auth/
│   │   ├── Dashboard/
│   │   ├── Interview/
│   │   └── ...
│   │
│   ├── services/
│   │   ├── ai/
│   │   ├── supabase/
│   │   └── ...
│   │
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── App.tsx
│
├── screenshots/
│   ├── role-selection.png
│   ├── standard-interview.png
│   ├── realistic-interview.png
│   ├── interview-report.png
│   └── dashboard.png
│
├── .env.example
├── package.json
├── README.md
└── ...
~~~

> The exact folder structure may vary depending on the current implementation.

---

## 🧪 Testing

InterviewPilot has been tested across multiple interview scenarios, including:

- SDE Intern interviews
- Data Analyst interviews
- Frontend Developer interviews
- Standard Mode
- Realistic Mode
- Resume-based interviews
- Interviews without resumes
- Voice responses
- Coding questions
- Timer expiration
- Short answers
- Follow-up questions
- AI evaluation
- Final report generation
- Interview history persistence
- Authentication
- Dashboard functionality

Example development test results:

| Role | Score | Improvement Area |
|------|------:|------------------|
| SDE Intern | 7.4/10 | STAR structure |
| Data Analyst | 6.8/10 | Use of metrics |
| Frontend Developer | 8.1/10 | Performance explanations |

> These are development test results and are not intended as standardized performance benchmarks.

---

## 📚 What I Learned

Building InterviewPilot provided practical experience with:

- Conversational AI application development
- System prompt engineering
- Multi-turn context management
- AI-powered evaluation
- Structured AI responses
- Role-based AI behavior
- Resume-aware AI interactions
- Speech recognition
- Browser camera and microphone APIs
- React application architecture
- Authentication
- Supabase database integration
- PostgreSQL
- Row Level Security
- Cloud persistence
- Responsive UI design
- State management for conversational applications

One of the most important concepts I learned was **conversation context management**.

An AI model does not automatically retain the complete conversation between independent API requests. Therefore, the relevant conversation history must be maintained and sent appropriately so the interviewer can understand previous questions, answers, and context.

---

## 🚢 Deployment

InterviewPilot can be deployed using **Vercel**.

### Deployment Flow

~~~text
Lovable
   ↓
GitHub
   ↓
Vercel
   ↓
Production
~~~

### Deployment Steps

1. Push the project to GitHub
2. Connect the repository to Vercel
3. Configure the required environment variables
4. Configure Supabase authentication URLs for production
5. Deploy the application
6. Test authentication, AI calls, camera/microphone permissions, and dashboard functionality

> Make sure sensitive environment variables are configured through Vercel's environment variable settings rather than committed to GitHub.

---

## 🔮 Future Improvements

Potential future improvements include:

- More interview roles
- Custom interview role creation
- Difficulty selection
- Company-specific interview presets
- More advanced coding-question evaluation
- Improved speech recognition
- Detailed skill-level analytics
- Interview performance comparison over time
- Interview session replay
- More realistic AI interviewer behavior
- Additional accessibility improvements
- Advanced behavioral interview evaluation
- Personalized interview preparation plans

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 👨‍💻 Author

**Vedansh Pandey**

Computer Engineering Student  
Interested in **Artificial Intelligence, Machine Learning**.

---

⭐ If you found this project interesting, consider giving the repository a star!
