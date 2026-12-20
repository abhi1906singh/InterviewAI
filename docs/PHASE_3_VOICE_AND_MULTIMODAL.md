# Phase 3: Voice Synthesis & Multimodal Interviewing

> **Status**: `🚀 IN ACTIVE PROGRESS (Steps 1 & 2 Complete)`  
> **Target**: Realistic AI interviewer voice synthesis (TTS), Audio-to-Text First conversational follow-up loop (STT ➔ Gemini ➔ TTS), in-browser coding sandbox, and delivery analytics.

---

## 🎯 Objective

Transform the mock interview experience from one-turn static question-and-answer into a lifelike spoken interview with an AI interviewer persona that converses, dynamically probes candidate answers, and conducts comprehensive evaluations.

---

## 📋 Implementation Checklist

### 1. Text-to-Speech (TTS) — AI Interviewer Voice (Step 1 - Completed ✅)

- [x] **Browser SpeechSynthesis Hook (`app/hooks/useTextToSpeech.ts`)**
  - [x] Continuous speech synthesis lifecycle with `window.speechSynthesis`.
  - [x] Dynamic voice selection with persona heuristics (`female-pro`, `male-pro`, `default`).
  - [x] Speed / speaking rate controls (0.85x, 1.0x, 1.15x) persisted in `localStorage`.
  - [x] State management: `isSpeaking`, `isPaused`, `isSupported`, `speak()`, `pause()`, `resume()`, `stop()`.
- [x] **AI Interviewer Visual Persona Card (`app/components/AIInterviewerCard.tsx`)**
  - [x] AI avatar with active pulsing ring and dynamic audio visualizer bars when speaking.
  - [x] Action controls: Read Question, Pause, Resume, Replay, Stop.
  - [x] Voice settings drawer: voice persona selection and speed buttons.
  - [x] Auto-play toggle option (`🔊 Auto-read questions`) persisted in `localStorage`.
- [x] **Interview Room Integration (`app/interview/page.tsx`)**
  - [x] Auto-read question trigger when navigating to a new question if auto-play is enabled.
  - [x] Automatic speech cancellation on answer submission, question skip, or interview completion.
  - [x] Speaker button on the main question card synchronized with the interviewer voice engine.

---

### 2. Conversational Probing — Audio-to-Text First (STT ➔ Gemini ➔ TTS) (Step 2 - Completed ✅)

- [x] **Audio-to-Text First Architecture (No Direct Audio WebSockets)**
  - [x] Candidate speaks into the microphone $\rightarrow$ converted to text in real-time by client-side STT (`useSpeechToText.ts`).
  - [x] Candidate has full visual transparency and manual editing control over transcribed text.
  - [x] Low latency and high resilience without requiring complex external audio streaming servers.
- [x] **Dynamic Follow-Up Route (`POST /api/interview-followup`)**
  - [x] Authenticated route using Clerk `auth()` and Prisma `ensureUser`.
  - [x] Analyzes candidate's initial spoken answer against question requirements, role, and difficulty.
  - [x] Formulates realistic, conversational follow-up probing questions (e.g. edge cases, scale trade-offs, STAR metrics).
  - [x] Provides natural interviewer reaction commentary (`interviewerReaction`).
- [x] **Conversational Voice AI Card Integration (`app/components/AIInterviewerCard.tsx`)**
  - [x] Dynamic dialogue bubble displaying interviewer's spoken follow-up with theme tags.
  - [x] Visualizer status indicating when the interviewer is "Thinking (analyzing transcript with Gemini)" vs "Asking Follow-Up (TTS)".
  - [x] Replay button (`🔊 Replay Follow-Up`) to listen to the interviewer ask the probe again.
- [x] **Multi-Turn Answer Component (`app/components/AnswerBox.tsx`)**
  - [x] `Interviewer Follow-Up (STT ➔ Gemini ➔ TTS)` action button when candidate provides an answer.
  - [x] Dedicated follow-up voice input box (`Voice Follow-Up (STT)`) enabling candidate to verbally answer the probe.
  - [x] Unified submission merging initial response and follow-up elaboration into a complete interview turn.
- [x] **Multi-Turn Answer Evaluation (`POST /api/evaluate-answer`)**
  - [x] Enhanced Gemini evaluation prompt assessing both initial answer and follow-up elaboration, rewarding agility and technical depth.

---

### 3. In-Browser Coding Sandbox (Practical Coding Questions) (Step 3 - Upcoming ⏳)

- [ ] **Code Editor Component (Embedded Editor)**
  - [ ] Integrated into `app/interview/page.tsx` for practical coding questions (`question.type === "practical"`).
  - [ ] Multi-language support (JavaScript, TypeScript, Python, Java, C++).
  - [ ] Syntax indentation, line numbers, and starter boilerplate.
- [ ] **AI Code Analysis & Rubric Evaluation**
  - [ ] Review code structure, algorithmic correctness, time complexity ($O(N)$), space complexity, and edge cases.

---

### 4. Video / Webcam & Delivery Analysis (Step 4 - Upcoming ⏳)

- [ ] **Webcam Feed & Delivery Analysis**
  - [ ] Display candidate video preview in the interview room.
  - [ ] Analysis of speaking pace (WPM: Words Per Minute), filler words ("um", "ah", "like"), and delivery confidence.
