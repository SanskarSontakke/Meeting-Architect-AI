import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, Bot, User, Minimize2 } from 'lucide-react';
import { Button } from './ui/Button';
import { generateChatResponse } from '../services/geminiService';
import { ChatMessage } from '../types';

interface ChatBotProps {
  documentContext: string;
}

export const ChatBot: React.FC<ChatBotProps> = ({ documentContext }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hi! I can help you answer questions about your meeting agenda or the uploaded document.",
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);

    try {
      const historyForApi = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await generateChatResponse(historyForApi, userMsg.text, documentContext);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Sorry, I encountered an error. Please check your connection or API key.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none print:hidden`}>
      {/* Chat Window */}
      <div 
        className={`
          pointer-events-auto bg-black rounded-sm shadow-2xl border-2 border-white overflow-hidden transition-all duration-300 ease-in-out
          ${isOpen ? 'w-96 h-[500px] opacity-100 translate-y-0 mb-4' : 'w-96 h-0 opacity-0 translate-y-10'}
        `}
      >
        <div className="flex items-center justify-between p-4 bg-zinc-900 border-b-2 border-zinc-800 text-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-yellow-400 rounded-sm flex items-center justify-center text-black">
               <Bot size={20} strokeWidth={2.5} />
            </div>
            <span className="font-bold text-base uppercase tracking-wide">Assistant</span>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-white">
            <Minimize2 size={20} />
          </button>
        </div>

        <div className="flex-1 h-[calc(100%-9rem)] overflow-y-auto p-5 bg-black space-y-6">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div 
                className={`
                  w-8 h-8 rounded-sm flex items-center justify-center flex-shrink-0 mt-1 border border-zinc-800
                  ${msg.role === 'user' ? 'bg-white text-black' : 'bg-zinc-900 text-white'}
                `}
              >
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div 
                className={`
                  max-w-[85%] rounded-sm px-4 py-3 text-sm leading-relaxed font-medium
                  ${msg.role === 'user' 
                    ? 'bg-yellow-400 text-black border-2 border-yellow-400' 
                    : 'bg-black border-2 border-zinc-700 text-zinc-100'}
                `}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-zinc-500 text-xs ml-11">
              <span className="animate-pulse font-mono">Thinking...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSendMessage} className="absolute bottom-0 left-0 right-0 p-4 bg-zinc-900 border-t-2 border-zinc-800">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 text-sm bg-black border-2 border-zinc-700 rounded-sm px-4 py-2 text-white focus:outline-none focus:border-yellow-400 placeholder-zinc-600 font-medium"
            />
            <Button 
              type="submit" 
              size="icon" 
              variant="primary"
              disabled={isLoading || !inputText.trim()}
              className={isLoading ? 'opacity-50' : 'rounded-sm'}
            >
              <Send size={18} />
            </Button>
          </div>
        </form>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          pointer-events-auto w-16 h-16 rounded-full shadow-none flex items-center justify-center transition-all duration-300 hover:scale-105 border-4
          ${isOpen 
            ? 'bg-black text-white border-zinc-700 rotate-90' 
            : 'bg-yellow-400 text-black border-white hover:bg-white'}
        `}
      >
        {isOpen ? <X size={28} /> : <MessageSquare size={28} strokeWidth={2.5} />}
      </button>
    </div>
  );
};