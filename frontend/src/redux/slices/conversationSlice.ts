import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  conversations: [],
  refreshKey: 0,
  allConversations: [],
  conversationMessages: [],
};
const conversationSlice = createSlice({
  name: "conversations",
  initialState,
  reducers: {
    setConversations: (state, action) => {
      state.conversations = action.payload;
    },
    triggerRefreshKey: (state) => {
      state.refreshKey += 1;
    },
    setAllConversations: (state, action) => {
      state.allConversations = action.payload;
    },
    setConvoMessages: (state, action) => {
      state.conversationMessages = action.payload;
    },
  },
});

export const { setConversations, triggerRefreshKey, setAllConversations,setConvoMessages} =conversationSlice.actions;
export default conversationSlice.reducer;
