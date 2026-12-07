const ChatInterface = () => {
  return (
    <section
      aria-labelledby="chat-prompt"
      className="flex min-w-0 flex-1 flex-col"
    >
      <div className="flex min-h-48 flex-1 flex-col items-center justify-center border-b border-gray-200 px-4 text-center">
        <h2 id="chat-prompt" className="mb-4 text-2xl font-bold">
          What are you shopping for?
        </h2>
        <p>Tell us what you're looking for and what matters most to you.</p>
      </div>
      
    </section>
  );
};

export default ChatInterface;
