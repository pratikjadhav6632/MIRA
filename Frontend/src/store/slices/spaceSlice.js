import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import spaceService from "../../api/spaceService";

const initialState = {
  spaces: [],
  isError: false,
  isSuccess: false,
  isLoading: false,
  message: "",
};

export const fetchSpaces = createAsyncThunk(
  "spaces/fetchAll",
  async (_, thunkAPI) => {
    try {
      return await spaceService.getSpaces();
    } catch (error) {
      const message = error.response?.data?.message || error.message || error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const createSpace = createAsyncThunk(
  "spaces/create",
  async (spaceData, thunkAPI) => {
    try {
      return await spaceService.createSpace(spaceData);
    } catch (error) {
      const message = error.response?.data?.message || error.message || error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const spaceSlice = createSlice({
  name: "spaces",
  initialState,
  reducers: {
    resetSpaceState: (state) => {
      state.isError = false;
      state.isSuccess = false;
      state.isLoading = false;
      state.message = "";
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchSpaces.pending, (state) => { state.isLoading = true; })
      .addCase(fetchSpaces.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.spaces = action.payload;
      })
      .addCase(fetchSpaces.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      // Create
      .addCase(createSpace.pending, (state) => { state.isLoading = true; })
      .addCase(createSpace.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.spaces.push(action.payload); // Optimistically add to state
      })
      .addCase(createSpace.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      });
  },
});

export const { resetSpaceState } = spaceSlice.actions;
export default spaceSlice.reducer;
