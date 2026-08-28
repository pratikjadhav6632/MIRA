import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import decisionService from "../../api/decisionService";

const initialState = {
  decisions: [],
  isError: false,
  isSuccess: false,
  isLoading: false,
  message: "",
};

export const fetchDecisions = createAsyncThunk(
  "decisions/fetchAll",
  async (spaceId, thunkAPI) => {
    try {
      return await decisionService.getDecisions(spaceId);
    } catch (error) {
      const message = error.response?.data?.message || error.message || error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const createDecision = createAsyncThunk(
  "decisions/create",
  async (decisionData, thunkAPI) => {
    try {
      return await decisionService.createDecision(decisionData);
    } catch (error) {
      const message = error.response?.data?.message || error.message || error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const decisionSlice = createSlice({
  name: "decisions",
  initialState,
  reducers: {
    resetDecisionState: (state) => {
      state.isError = false;
      state.isSuccess = false;
      state.isLoading = false;
      state.message = "";
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchDecisions.pending, (state) => { state.isLoading = true; })
      .addCase(fetchDecisions.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.decisions = action.payload;
      })
      .addCase(fetchDecisions.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Create
      .addCase(createDecision.pending, (state) => { state.isLoading = true; })
      .addCase(createDecision.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.decisions.unshift(action.payload); // Add new decision to front
      })
      .addCase(createDecision.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      });
  },
});

export const { resetDecisionState } = decisionSlice.actions;
export default decisionSlice.reducer;
