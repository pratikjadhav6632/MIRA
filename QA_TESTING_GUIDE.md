# MIRA QA & Testing Guide

This document outlines the current state of the MIRA application (Frontend + Backend) and provides a step-by-step guide for Quality Assurance (QA) to test the implemented features.

---

## 🏗 What Has Been Built So Far?

We have successfully completed **Phase 1 (Auth)** and **Phase 2 (Data Models & Dashboard)** of the MIRA backend, along with a fully connected Redux-powered frontend layout.

### Backend Infrastructure
- **MongoDB Connection**: Stabilized and running.
- **Authentication**: JWT-based auth with password hashing (bcrypt).
- **Core Models**: `User`, `Space`, `Goal`, `Decision`.
- **API Routes**:
  - **Auth**: `/api/auth/register`, `/api/auth/login`, `/api/auth/profile`
  - **Spaces**: `/api/spaces` (Full CRUD operations)
  - **Goals**: `/api/goals` (Full CRUD operations)
  - **Decisions**: `/api/decisions` (Full CRUD operations)
  - **Dashboard**: `/api/dashboard/overview` (Aggregated statistics)

### Frontend Architecture
- **State Management**: Redux Toolkit (`store.js`, `authSlice.js`, `dashboardSlice.js`).
- **API Client**: Axios instance (`axiosClient.js`) with an automatic interceptor to attach JWT tokens to all requests.
- **Routing**: React Router with a `ProtectedRoute` wrapper preventing unauthorized access.
- **Premium UI**: Glass-morphism design using a custom dark theme (`bg-100`, `primary-200`, `accent-100`) and Plus Jakarta Sans typography.

---

## 🧪 What Can A User Do Right Now? (Testing Scenarios)

For testing purposes, a user (or QA engineer) can perform the following flows:

### 1. End-to-End Authentication Flow (UI)
1. **Sign Up**: Navigate to `http://localhost:5173/signup`. Fill in the name, email, and password. The button will show a loading state, and upon success, you will be automatically redirected to the Dashboard.
2. **Log In**: Navigate to `http://localhost:5173/login`. Enter your credentials. Upon success, you are routed to the Dashboard.
3. **Session Persistence**: Refresh the page. The Redux state reads from `localStorage`, ensuring you stay logged in.
4. **Sign Out**: Click the "Sign Out" button in the bottom left of the Sidebar. You will be redirected to the Login page and cannot access the Dashboard by pressing the back button.

### 2. Frontend Dashboard Navigation (UI)
1. **View Dashboard Overview**: On the Home page (`/`), you will see 4 statistic cards (Total Spaces, Total Goals, Completed Goals, Active Goals). Because no data exists yet, these will display `0`.
2. **Empty States**: The "Recent Spaces" and "Decision Memory" panels correctly show empty state messages ("No spaces yet", "No decisions recorded yet").
3. **Sidebar Navigation**: Click on `Spaces`, `Goals`, and `Decisions` in the sidebar. The UI will smoothly route to these placeholder pages without reloading the browser.

### 3. Backend API Testing (Postman / cURL)
Since the UI forms for Spaces and Goals are not built yet, QA can test the actual Phase 2 backend logic via Postman:

1. **Get a Token**: Log in via POST `http://localhost:5000/api/auth/login`. Copy the `token`.
2. **Create a Space**: 
   - POST `http://localhost:5000/api/spaces`
   - Headers: `Authorization: Bearer <token>`
   - Body: `{ "name": "Health Project", "description": "Tracking my fitness" }`
3. **Create a Goal**:
   - POST `http://localhost:5000/api/goals`
   - Headers: `Authorization: Bearer <token>`
   - Body: `{ "spaceId": "<ID_FROM_SPACE>", "title": "Run 5k" }`
4. **Create a Decision**:
   - POST `http://localhost:5000/api/decisions`
   - Headers: `Authorization: Bearer <token>`
   - Body: `{ "spaceId": "<ID>", "title": "Buy Shoes", "decision": "Bought Nike" }`
5. **Verify Dashboard**: 
   - After creating the above data via Postman, **refresh your Frontend browser**. The Dashboard UI will now dynamically fetch and display `1 Active Space`, `1 Total Goal`, and list the decision in the timeline!

---

## 🔜 Coming Next
- Forms and Modals on the Frontend to create Spaces, Goals, and Decisions directly from the UI.
- Phase 3: Vector Database Integration for the Personal Memory Engine.
