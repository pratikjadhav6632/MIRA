import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import reflectionService from "../../api/reflectionService";

const initialState = {
  reflections: [],
  isLoading: false,
  isError: false,
  isSuccess: false,
  message: "",
};

export const fetchReflections = createAsyncThunk(
  "reflections/getAll",
  async (_, thunkAPI) => {
    try {
      return await reflectionService.getReflections();
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const generateReflection = createAsyncThunk(
  "reflections/generate",
  async (_, thunkAPI) => {
    try {
      return await reflectionService.generateReflection();
    } catch (error) {
      const message =
        (error.response && error.response.data && error.response.data.message) ||
        error.message ||
        error.toString();
      return thunkAPI.rejectWithValue(message);
    }
  }
);

export const reflectionSlice = createSlice({
  name: "reflection",
  initialState,
  reducers: {
    reset: (state) => {
      state.isLoading = false;
      state.isError = false;
      state.isSuccess = false;
      state.message = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReflections.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(fetchReflections.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.reflections = action.payload;
      })
      .addCase(fetchReflections.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      })
      .addCase(generateReflection.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(generateReflection.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isSuccess = true;
        state.reflections = [action.payload, ...state.reflections];
      })
      .addCase(generateReflection.rejected, (state, action) => {
        state.isLoading = false;
        state.isError = true;
        state.message = action.payload;
      });
  },
});

export const { reset } = reflectionSlice.actions;
export default reflectionSlice.reducer;
