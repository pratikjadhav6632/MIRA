# MIRA Backend Development Plan

Welcome to the MIRA Backend. This document outlines the core architecture, required features, database models, and the step-by-step roadmap tailored specifically to MIRA's core **Personal Memory Engine** and **Goal Intelligence**.

## 🎯 Project Overview
MIRA is an AI-powered personal productivity companion. The backend serves as the core intelligence hub, managing a **Personal Memory Engine**, voice journals, goal tracking, and decision memory. It prioritizes privacy, allowing users full control over what the AI remembers.

---

## 🛠 Tech Stack
- **Framework:** Node.js with Express.js
- **Database:** MongoDB (using Mongoose) for structured data. 
- **Vector Database:** Pinecone or Qdrant for semantic "Memory Search".
- **Authentication:** JSON Web Tokens (JWT) & bcrypt.
- **Audio Processing:** Whisper API / Deepgram for Voice Journal transcription.
- **AI Integration:** OpenAI API (for semantic search, reasoning, and reflection).
- **Background Jobs:** `node-cron` or `bullmq` for weekly/monthly AI reflections.

---

## 📦 Required Core Modules & Features

### 1. Authentication, Privacy & Subscription
- Secure JWT-based authentication.
- End-to-end encryption considerations for sensitive memories.
- Subscription tracking (`Free` vs `Premium`) to enforce memory limits and advanced features.

### 2. Personal Memory Engine & Spaces
- Store user-approved information across dedicated Project Spaces (Startups, Career, Education, Health).
- Feature to completely edit, delete, or temporarily disable memory recording.
- Semantic Memory Search (Natural language querying of past interactions).

### 3. Voice Journal & Decision Memory
- Audio upload endpoints to process and transcribe voice notes.
- Specific schema for "Decisions" (recording the decision made + reasoning/context).

### 4. Goal Intelligence & Reflections
- Track progress on personal and professional goals.
- AI scheduled jobs to generate automated weekly/monthly reflection summaries identifying patterns.

---

## 🏗 Database Schema (High-Level)

1. **User Model**: `name`, `email`, `passwordHash`, `subscriptionTier` (Free/Premium), `memoryEnabled` (boolean).
2. **Space Model**: `userId`, `name` (e.g. Startups, Health), `description`.
3. **Memory Model**: `userId`, `spaceId`, `content`, `type` (Note, Decision, VoiceJournal), `vectorEmbeddingId`, `timestamp`.
4. **Goal Model**: `userId`, `spaceId`, `title`, `milestones`, `progress`, `deadline`.
5. **Reflection Model**: `userId`, `period` (Weekly/Monthly), `insights`, `createdAt`.

---

## 🚀 Step-by-Step Implementation Roadmap

### Phase 1: Foundation & Privacy-First Auth
- [ ] Connect to MongoDB using Mongoose.
- [ ] Create `User` model with Subscription (Freemium logic).
- [ ] Implement secure `POST /api/auth/register` and `POST /api/auth/login`.

### Phase 2: Spaces, Goals & Decision Models
- [ ] Create `Space`, `Goal`, and `Decision` CRUD routes.
- [ ] Build the dashboard aggregation endpoint to fetch overviews of goals and projects.

### Phase 3: The Personal Memory Engine & Vector Search
- [ ] Integrate a Vector DB (Pinecone/Chroma) and OpenAI Embeddings.
- [ ] Create endpoints for saving a "Memory" and performing Natural Language Search.
- [ ] Implement privacy toggles (Pause Memory, Delete Memory).

### Phase 4: Voice Journaling & AI Brain
- [ ] Set up Audio upload processing (Multer) & Whisper API transcription.
- [ ] Implement the Conversational Chat endpoint that retrieves context from the Vector DB.

### Phase 5: Automated Reflections
- [ ] Set up `node-cron` or background workers.
- [ ] Create weekly jobs that analyze a user's recent memories and generate AI Insights/Reflections.

---

## 📝 How to run this project

1. Ensure MongoDB is running locally or provide a MongoDB Atlas URI in `.env`.
2. Run `npm install` to install dependencies.
3. Run `npm run dev` to start the server with hot-reloading.
