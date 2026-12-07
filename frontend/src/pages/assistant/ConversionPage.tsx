import { useEffect, useState } from "react";
import { conversationMessages } from "../../services/aiService";
import { useOutletContext, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { setConvoMessages } from "../../redux/slices/conversationSlice";

const ConversionPage = () => {
  const dispatch=useDispatch()
  const [messages, setMessages] = useState([]);
  const { conversationId } = useParams();
  const { isAiTyping } = useOutletContext<{ isAiTyping: boolean }>();

  useEffect(() => {
    const fetchMessages = async () => {
      try {
        const response = await conversationMessages(conversationId);
        setMessages(response.data);
        dispatch(setConvoMessages(response.data))
      } catch (error) {
        console.log(error);
      }
    };
    fetchMessages();
  }, [conversationId,messages]);

  return (
    <div className="flex flex-col gap-4 px-6 py-8">
      {messages.map((message, index) =>
        message.role === "assistant" ? (
          <div key={index} className="flex justify-start">
            <div className="max-w-[75%] rounded-2xl rounded-bl-sm border border-gray-200 bg-gray-100 px-4 py-2.5 text-sm text-gray-900">
              {message.content}
            </div>
          </div>
        ) : (
          <div key={index} className="flex justify-end">
            <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-indigo-800 px-4 py-2.5 text-sm text-white">
              {message.content}
            </div>
          </div>
        ),
      )}
      {isAiTyping && (
        <div className="flex justify-start">
          <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-gray-200 bg-gray-100 px-4 py-3">
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ConversionPage;
