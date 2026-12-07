import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import productReducer from "./slices/productSlice";
import conversationReducer from "./slices/conversationSlice";


const store = configureStore({
  reducer: {
    userInfo: authReducer,
    productInfo: productReducer,
    conversationInfo: conversationReducer,

  },
});
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export default store;
