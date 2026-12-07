import api from "../api/api";

export const getAllConversation = async () => {
  const response = await api.get("/ai/conversations");
  return response.data;
};

export const conversationMessages = async (conversationId) => {
  const response = await api.get(`/ai/conversations/${conversationId}`);
  return response.data;
};

export const createConversation = async (title) => {
  const response = await api.post(`/ai/conversations`, {title});
  return response.data;
};

export const chatWithAi=async(data:{conversationId,message})=>{
  const response=await api.post(`/ai/chat`,data)
  return response.data
}