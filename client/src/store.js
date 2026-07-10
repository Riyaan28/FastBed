import {
  configureStore,
  createAsyncThunk,
  createSlice,
} from "@reduxjs/toolkit";
import { api } from "./api";

export const fetchProducts = createAsyncThunk(
  "products/fetchProducts",
  async () => {
    const { data } = await api.get("/products?featured=true");
    return data.products;
  },
);

export const fetchAllProducts = createAsyncThunk(
  "products/fetchAllProducts",
  async (query = "") => {
    const { data } = await api.get(`/products${query}`);
    return data.products;
  },
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async (payload, thunkAPI) => {
    try {
      const { data } = await api.post("/auth/login", payload);
      localStorage.setItem("fastbed_token", data.token);
      return data.user;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Login failed",
      );
    }
  },
);

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async (payload, thunkAPI) => {
    try {
      const { data } = await api.post("/auth/register", payload);
      localStorage.setItem("fastbed_token", data.token);
      return data.user;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Registration failed",
      );
    }
  },
);

export const hydrateSession = createAsyncThunk(
  "auth/hydrateSession",
  async () => {
    const token = localStorage.getItem("fastbed_token");
    if (!token) return null;
    const { data } = await api.get("/auth/me");
    return data.user;
  },
);

export const createOrder = createAsyncThunk(
  "orders/createOrder",
  async (payload, thunkAPI) => {
    try {
      const { data } = await api.post("/orders", payload);
      return data.order;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Order failed",
      );
    }
  },
);

export const createProduct = createAsyncThunk(
  "admin/createProduct",
  async (payload, thunkAPI) => {
    try {
      const { data } = await api.post("/admin/products", payload);
      return data.product;
    } catch (error) {
      return thunkAPI.rejectWithValue(
        error.response?.data?.error || "Create product failed",
      );
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState: { user: null, status: "idle", error: null },
  reducers: {
    logout(state) {
      state.user = null;
      localStorage.removeItem("fastbed_token");
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.error = null;
      })
      .addCase(hydrateSession.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

const productsSlice = createSlice({
  name: "products",
  initialState: { items: [], status: "idle", error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(fetchAllProducts.fulfilled, (state, action) => {
        state.items = action.payload;
      });
  },
});

const cartSlice = createSlice({
  name: "cart",
  initialState: { items: [] },
  reducers: {
    addItem(state, action) {
      const existing = state.items.find(
        (item) => item.productId === action.payload.productId,
      );
      if (existing) {
        existing.quantity += action.payload.quantity || 1;
      } else {
        state.items.push({
          ...action.payload,
          quantity: action.payload.quantity || 1,
        });
      }
    },
    removeItem(state, action) {
      state.items = state.items.filter(
        (item) => item.productId !== action.payload,
      );
    },
    updateQuantity(state, action) {
      const item = state.items.find(
        (entry) => entry.productId === action.payload.productId,
      );
      if (item) item.quantity = action.payload.quantity;
    },
    clearCart(state) {
      state.items = [];
    },
  },
});

const adminSlice = createSlice({
  name: "admin",
  initialState: { createdProduct: null, order: null, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createProduct.fulfilled, (state, action) => {
        state.createdProduct = action.payload;
      })
      .addCase(createOrder.fulfilled, (state, action) => {
        state.order = action.payload;
      })
      .addCase(createOrder.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { addItem, removeItem, updateQuantity, clearCart } =
  cartSlice.actions;
export const { logout } = authSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer,
    products: productsSlice.reducer,
    cart: cartSlice.reducer,
    admin: adminSlice.reducer,
  },
});
