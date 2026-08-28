# The Definitive (Free-Tier Optimized) Tech Stack for MIRA

This stack removes the guesswork. It selects exactly one tool for each job, prioritizing the best possible developer experience while maximizing free tiers to keep your initial costs as close to $0 as possible while you build the MVP.

## 1. Frontend & Mobile
*The best open-source tools for rapid UI development.*
- **Web**: **Next.js** (React)
- **Mobile**: **React Native with Expo** (Write once, deploy to iOS & Android)
- **Styling**: **Tailwind CSS** + **Shadcn UI** (Beautiful, customizable, and completely free)
- **State Management**: **Zustand** (Simplest and most efficient)

## 2. Real-Time Voice Agent (Low Latency, Cost-Effective)
*A custom voice pipeline optimized for speed and free/cheap credits.*
- **WebRTC (Audio Streaming)**: **LiveKit** (Their cloud free tier is incredibly generous for early projects).
- **Voice Orchestration**: **Pipecat** (Open-source framework by Daily.co. You run it yourself, so no platform markup fees).
- **Speech-to-Text (Hearing)**: **Deepgram** ($200 in free startup credits, fastest transcription on the market).
- **The AI Brain (Reasoning)**: **Groq** using the Llama-3 model (Groq's LPU hardware makes the AI respond almost instantly, and they have an excellent free tier).
- **Text-to-Speech (Speaking)**: **ElevenLabs** (Use their free tier for the most realistic voices).

## 3. The "All-in-One" Backend & Database
*Instead of managing 5 different services, we use one tool that handles everything on a massive free tier.*
- **The Platform**: **Supabase**
  - **Database**: PostgreSQL (Store users, projects, goals).
  - **Memory (Vector DB)**: Supabase natively supports `pgvector`. No need to pay for Pinecone!
  - **Authentication**: Built-in Supabase Auth (Free up to 50,000 active users).
  - **Storage**: Supabase Storage (For saving recorded voice journals and files).
- **Custom Backend Logic**: **Node.js with Express** (If you need to run Pipecat or custom API routes outside of Supabase Edge Functions).

## 4. Artificial Intelligence (Memory & Text)
*For generating weekly reflections, summarizing goals, and storing memories.*
- **Text Generation**: **Groq (Llama-3)** (Fast and free) or **Google Gemini Flash** (Extremely cheap/free tier with massive context windows, perfect for summarizing a user's entire history).
- **Embeddings (Memory Creation)**: **Cohere** or **HuggingFace** open-source models (Completely free APIs for turning text into vectors so MIRA can remember things).

## 5. Hosting & DevOps
*Where your code lives for free.*
- **Frontend Hosting**: **Vercel** (Deploy Next.js with one click. Free tier is more than enough for MVP).
- **Backend/Voice Server Hosting**: **Render** (Offers a free tier to host your Node.js/Pipecat server).
- **Version Control**: **GitHub** (Free repositories and free CI/CD with GitHub Actions).

## Summary of the Strategy:
By choosing **Supabase**, you instantly eliminate the need to pay for Auth, a Relational Database, a Vector Database, and File Storage separately. 
By choosing **Groq** and **LiveKit/Pipecat**, you get ultra-low latency voice AI without paying the premium markup of managed services. 
Everything here is designed to let you build the complete MIRA experience for free until you have real paying users.
