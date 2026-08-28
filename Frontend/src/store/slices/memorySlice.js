import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import memoryService from "../../api/memoryService";

const initialState = {
  searchResults: [],
  isSearching: false,
  isSaving: false,
  isError: false,
  isSuccess: false,
  message: "",
};

export const saveMemory = createAsyncThunk(
  "memory/save",
  async (memoryData, thunkAPI) => {
    try {
      return await memoryService.saveMemory(memoryData);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const searchMemories = createAsyncThunk(
  "memory/search",
  async (queryData, thunkAPI) => {
    try {
      return await memoryService.searchMemories(queryData);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const toggleMemoryPrivacy = createAsyncThunk(
  "memory/togglePrivacy",
  async (_, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token;
      return await memoryService.toggleMemory(token);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const uploadVoiceMemory = createAsyncThunk(
  "memory/uploadVoice",
  async (audioBlob, thunkAPI) => {
    try {
      const token = thunkAPI.getState().auth.user.token;
      return await memoryService.uploadVoiceMemory(audioBlob, token);
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const memorySlice = createSlice({
  name: "memory",
  initialState,
  reducers: {
    resetMemoryState: (state) => {
      state.isError = false;
      state.isSuccess = false;
      state.message = "";
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
    }
  },
  extraReducers: (builder) => {
    builder
      // Save Memory
      .addCase(saveMemory.pending, (state) => {
        state.isSaving = true;
      })
      .addCase(saveMemory.fulfilled, (state) => {
        state.isSaving = false;
        state.isSuccess = true;
      })
      .addCase(saveMemory.rejected, (state, action) => {
        state.isSaving = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Search Memories
      .addCase(searchMemories.pending, (state) => {
        state.isSearching = true;
      })
      .addCase(searchMemories.fulfilled, (state, action) => {
        state.isSearching = false;
        state.isSuccess = true;
        state.searchResults = action.payload.results;
      })
      .addCase(searchMemories.rejected, (state, action) => {
        state.isSearching = false;
        state.isError = true;
        state.message = action.payload;
      });
  },
});

export const { resetMemoryState, clearSearchResults } = memorySlice.actions;
export default memorySlice.reducer;
