import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import dashboardReducer from "./slices/dashboardSlice";
import spaceReducer from "./slices/spaceSlice";
import goalReducer from "./slices/goalSlice";
import decisionReducer from "./slices/decisionSlice";
import memoryReducer from "./slices/memorySlice";
import chatReducer from "./slices/chatSlice";
import reflectionReducer from "./slices/reflectionSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    dashboard: dashboardReducer,
    spaces: spaceReducer,
    goals: goalReducer,
    decisions: decisionReducer,
    memory: memoryReducer,
    chat: chatReducer,
    reflections: reflectionReducer,
  },
});

export default store;
