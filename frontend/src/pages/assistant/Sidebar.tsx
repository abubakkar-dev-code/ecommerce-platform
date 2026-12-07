import { useEffect, useState } from "react";
import { getAllConversation } from "../../services/aiService";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "../../redux/store";
import { setAllConversations } from "../../redux/slices/conversationSlice";

const Sidebar = ({setIsNewConvo}) => {
  const dispatch=useDispatch()
  const refresh = useSelector(
    (state:RootState) => state.conversationInfo.refreshKey,
  );
  const [reloadHistory, setReloadHistroy] = useState(false);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState(null);
  useEffect(() => {
    const fetchConversations = async () => {
      setLoading(true);
      setErrors("");
      try {
        const response = await getAllConversation();
        console.log(response);
        setConversations(response.data);
        dispatch(setAllConversations(response.data))
      } catch (error) {
        console.log(error.message);
        setErrors(error?.response?.message);
      } finally {
        setLoading(false);
      }
    };
    fetchConversations();
  }, [reloadHistory,refresh]);
  return (
    <aside
      aria-label="Conversation history"
      className="flex flex-col items-center min-h-0 bg-gray-100 px-2 py-6 md:w-1/5 md:shrink-0"
    >
      <Link
        to="/assistant"
        type="button"
        onClick={()=>setIsNewConvo(true)}
        className="w-[80%] text-center shrink-0 rounded-md border border-gray-400 py-2 transition-all active:scale-95 duration-100"
      >
        + New chat
      </Link>
      <div className="mt-6 self-stretch pl-6 min-h-0 flex flex-1 flex-col">
        <h2 className="font-semibold">Conversation history</h2>
        <p className="mt-2 text-sm text-gray-600">
          Account history is unavailable. Showing recent chats from this
          browser.
        </p>
        <button
          type="button"
          onClick={() => setReloadHistroy((prev) => !prev)}
          className="mt-3 font-medium text-blue-600 transition-all active:scale-95"
        >
          Reload history
        </button>
        <ul className="mt-8 space-y-7 flex-1 overflow-y-auto min-h-0">
          {loading ? (
            <div className="flex justify-center items-center">
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500"></span>
            </div>
          ) : (
            conversations.map((item) => (
              <Link
                to={`/assistant/conversations/${item._id}`}
                key={item._id}
                onClick={()=>setIsNewConvo(false)}
                className="hover:bg-gray-200 p-2 hover:rounded-md inline-block w-full"
              >
                <span aria-hidden="true" className="mr-2">
                  💬
                </span>
                {item.title.length > 16
                  ? item.title.slice(0, 16) + "..."
                  : item.title}
              </Link>
            ))
          )}
        </ul>
      </div>
    </aside>
  );
};

export default Sidebar;
