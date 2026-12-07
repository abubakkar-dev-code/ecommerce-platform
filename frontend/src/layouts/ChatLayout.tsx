import { useEffect, useState } from "react";
import Sidebar from "../pages/assistant/Sidebar";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import { chatWithAi, createConversation } from "../services/aiService";
import { useDispatch, useSelector } from "react-redux";
import { triggerRefreshKey } from "../redux/slices/conversationSlice";
import type { RootState } from "../redux/store";

const ChatLayout = () => {
  const [isAiTyping, setIsAiTyping] = useState(false);
  const { conversationId } = useParams();
  const [isNewConvo, setIsNewConvo] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const oldConversations = useSelector(
    (state: RootState) => state.conversationInfo.conversationMessages,
  );
  const [newConversations, setNewConversations] = useState([]);
  const [title, setTitle] = useState("");
  console.log(title);
  console.log("convo from redux", oldConversations);
  const handleSend = async (e) => {
    e.preventDefault();
    setIsAiTyping(true);
    try {
      setTitle("");
      if (isNewConvo) {
        const response = await createConversation(title);
        console.log(response, "send");
        setNewConversations(response.data);
        dispatch(triggerRefreshKey());
        const res = await chatWithAi({
          conversationId: response.data._id,
          message: title,
        });
        console.log("res", res);

        if (response?.data) {
          navigate(`/assistant/conversations/${response.data._id}`);
        }
      } else {
        const response = await chatWithAi({ conversationId, message: title });
        console.log("response", response);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setIsAiTyping(false);
    }
  };
  console.log("is", isNewConvo);

  return (
    <main className="mx-auto mt-6 w-[calc(100%-2rem)] max-w-7xl">
      <header className="border-b border-gray-300 pb-8">
        <h1 className="text-4xl font-bold sm:text-5xl">Shopping Assistant</h1>
        <p className="mt-3 tracking-wide">
          Ask about features, budgets and what to look for in your next device
        </p>
      </header>
      <div className="mt-10 flex overflow-hidden flex-row h-150 rounded-lg border border-gray-300">
        <Sidebar setIsNewConvo={setIsNewConvo} />
        <div className="flex flex-col min-h-0 min-w-0 flex-1">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto border-b border-gray-200">
            <Outlet context={{ isAiTyping }} />
          </div>
          <div className="px-3 py-6 sm:gap-5">
            <form
              onSubmit={handleSend}
              className="w-full flex items-center  gap-3"
            >
              <input
                aria-label="Ask the shopping assistant"
                className="min-w-0 flex-1 rounded-md border border-gray-300 px-4 py-2"
                type="text"
                name="conversation"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ask about queries..."
              />
              <button
                type="submit"
                disabled={isAiTyping}
                className="shrink-0 rounded-md border bg-indigo-800 px-5 py-2 text-white transition-all duration-100 active:scale-95 disabled:opacity-60"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
};

export default ChatLayout;
