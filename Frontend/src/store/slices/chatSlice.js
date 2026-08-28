import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import chatService from "../../api/chatService";

const initialState = {
  conversations: [],
  activeConversationId: null,
  messages: [],
  isLoading: false,
  isError: false,
  message: "",
};

export const sendMessage = createAsyncThunk(
  "chat/sendMessage",
  async (query, thunkAPI) => {
    try {
      const state = thunkAPI.getState();
      const token = state.auth.user.token;
      const conversationId = state.chat.activeConversationId;
      return await chatService.chatWithMira(query, conversationId, token);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const fetchConversations = createAsyncThunk(
  "chat/fetchConversations",
  async (_, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token;
      return await chatService.getConversations(token);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const fetchConversationById = createAsyncThunk(
  "chat/fetchConversationById",
  async (id, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token;
      return await chatService.getConversation(id, token);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const deleteConversation = createAsyncThunk(
  "chat/deleteConversation",
  async (id, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token;
      await chatService.deleteConversation(id, token);
      return id;
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const streamChatMessage = createAsyncThunk(
  "chat/streamChatMessage",
  async (query, thunkAPI) => {
    const state = thunkAPI.getState();
    const token = state.auth.user.token;
    const conversationId = state.chat.activeConversationId;

    return new Promise((resolve, reject) => {
      chatService.streamChatWithMira(query, conversationId, token, {
        onStart: (data) => {
          if (data.conversationId) {
            thunkAPI.dispatch(chatSlice.actions.setActiveConversationId(data.conversationId));
          }
        },
        onChunk: (chunk) => {
          thunkAPI.dispatch(chatSlice.actions.appendStreamChunk(chunk));
        },
        onDone: (data) => {
          thunkAPI.dispatch(chatSlice.actions.finishStream(data));
          resolve(data);
        },
        onError: (err) => {
          const message = err.message || "Failed to stream message";
          thunkAPI.dispatch(chatSlice.actions.streamError(message));
          reject(message);
        },
      });
    });
  }
);

export const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    startNewChat: (state) => {
      state.activeConversationId = null;
      state.messages = [];
      state.isError = false;
      state.message = "";
    },
    resetChat: (state) => {
      state.conversations = [];
      state.activeConversationId = null;
      state.messages = [];
      state.isError = false;
      state.message = "";
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setActiveConversationId: (state, action) => {
      state.activeConversationId = action.payload;
    },
    startAiMessage: (state) => {
      state.isLoading = true;
      state.messages.push({
        role: "ai",
        content: "",
        contextUsed: 0,
        isStreaming: true,
      });
    },
    appendStreamChunk: (state, action) => {
      state.isLoading = false; // We got first chunk! TTFT < 1s achieved
      const lastMessage = state.messages[state.messages.length - 1];
      if (lastMessage && lastMessage.role === "ai") {
        lastMessage.content += action.payload;
        lastMessage.isStreaming = true;
      }
    },
    finishStream: (state, action) => {
      state.isLoading = false;
      const lastMessage = state.messages[state.messages.length - 1];
      if (lastMessage && lastMessage.role === "ai") {
        if (action.payload?.fullText) {
          lastMessage.content = action.payload.fullText;
        }
        lastMessage.contextUsed = action.payload?.contextUsed || 0;
        lastMessage.isStreaming = false;
      }
      if (!state.activeConversationId && action.payload?.conversationId) {
        state.activeConversationId = action.payload.conversationId;
      }
    },
    streamError: (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.message = action.payload;
      const lastMessage = state.messages[state.messages.length - 1];
      if (lastMessage && lastMessage.role === "ai") {
        if (!lastMessage.content) {
          lastMessage.content = "Sorry, I ran into an error processing that.";
        }
        lastMessage.isStreaming = false;
      }
    }
  },
  extraReducers: (builder) => {
    builder
      // sendMessage
      .addCase(sendMessage.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.isLoading = false;
        state.messages.push({
          role: "ai",
          content: action.payload.reply,
          contextUsed: action.payload.contextUsed
        });
        
        // If it was a new conversation, set the active ID and refresh history later
        if (!state.activeConversationId && action.payload.conversationId) {
          state.activeConversationId = action.payload.conversationId;
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
        state.messages.push({
          role: "ai",
          content: "Sorry, I ran into an error processing that.",
        });
      })
      // fetchConversations
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.conversations = action.payload;
      })
      // fetchConversationById
      .addCase(fetchConversationById.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchConversationById.fulfilled, (state, action) => {
        state.isLoading = false;
        state.activeConversationId = action.payload._id;
        state.messages = action.payload.messages;
      })
      // deleteConversation
      .addCase(deleteConversation.fulfilled, (state, action) => {
        state.conversations = state.conversations.filter(c => c._id !== action.payload);
        if (state.activeConversationId === action.payload) {
          state.activeConversationId = null;
          state.messages = [];
        }
      });
  },
});

export const {
  startNewChat,
  resetChat,
  addMessage,
  startAiMessage,
  appendStreamChunk,
  finishStream,
  streamError,
  setActiveConversationId
} = chatSlice.actions;

export default chatSlice.reducer;
