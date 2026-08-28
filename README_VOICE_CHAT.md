# MIRA Voice Chat Feature

This document explains the architecture and roadmap for MIRA's real-time 2-way voice communication feature.

## Overview
MIRA's voice chat is designed to mimic a natural human conversation. Users can speak seamlessly without holding a button, and MIRA responds in real-time with voice. The conversation is fully interruptible, meaning if a user starts speaking while MIRA is answering, MIRA will stop and listen.

## Architecture
To achieve low-latency communication, we are exploring WebSockets connecting the React frontend to our Node.js backend. The backend acts as a secure proxy to AI services (like OpenAI's Realtime API) to handle Speech-To-Text (STT), Large Language Model (LLM) inference, and Text-To-Speech (TTS).

### Frontend (React/Vite)
- **AudioWorklet / MediaRecorder:** Captures microphone input in chunks.
- **WebSocket Client:** Streams audio chunks to the backend and receives TTS chunks.
- **Audio Playback:** Queues and plays incoming audio buffers seamlessly.
- **UI:** A dedicated 'Call Mode' interface with waveform animations.

### Backend (Node.js/Express)
- **WebSocket Server:** Uses ws or socket.io to manage active client sessions.
- **Realtime API Integration:** Bridges the client WebSocket stream to OpenAI's Realtime WebSocket API, managing state and ensuring API keys remain secure on the server.
- **Context Sync:** Ensures the conversation is saved to MIRA's long-term memory via the existing MongoDB/Pinecone vector database.

## Milestones
1. **Setup WebSocket Infrastructure:** Establish basic bidirectional connection between frontend and backend.
2. **Audio Streaming:** Implement raw audio streaming from client to server and server to client.
3. **AI Integration:** Connect backend proxy to OpenAI Realtime API.
4. **UI/UX Polish:** Build the active call screen and audio visualization.
5. **Integration with MIRA Memory:** Save transcripts of voice calls to standard chat history.