import React, { useState, useRef, useEffect } from 'react';
import { sendChatMessage } from '../services/geminiService';
import { Message, GroundingMetadata } from '../types';
import { GroundingDisplay } from './GroundingDisplay';

export const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm HealthMate. I can help answer general health questions or search the web for recent medical information. How can I help?",
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Format history for API
    const historyForApi = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    try {
      const response = await sendChatMessage(userMsg.text, historyForApi);
      
      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: response.text,
        timestamp: new Date(),
        groundingMetadata: response.groundingMetadata
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "I'm sorry, I encountered an error connecting to the service.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Helper to parse bold text **bold**
  const parseContent = (text: string, isUser: boolean) => {
    return text.split(/(\*\*.*?\*\*)/g).map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong 
            key={index} 
            className={`font-bold ${isUser ? 'text-white' : 'text-slate-900 dark:text-white'}`}
          >
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  // Helper to render formatted text with headers and bullets
  const renderFormattedText = (text: string, isUser: boolean) => {
    if (!text) return null;
    return text.split('\n').map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-2" />;

      // Headlines
      if (trimmed.startsWith('### ')) {
        return (
          <h3 key={i} className={`text-lg font-bold mt-3 mb-1 ${isUser ? 'text-white' : 'text-slate-800 dark:text-white'}`}>
            {parseContent(trimmed.replace(/^###\s/, ''), isUser)}
          </h3>
        );
      }
      if (trimmed.startsWith('## ')) {
        return (
          <h2 key={i} className={`text-xl font-bold mt-4 mb-2 pb-1 ${isUser ? 'text-white border-white/30' : 'text-slate-900 dark:text-white border-slate-100 dark:border-slate-700'} border-b`}>
            {parseContent(trimmed.replace(/^##\s/, ''), isUser)}
          </h2>
        );
      }
      if (trimmed.startsWith('# ')) {
        return (
           <h1 key={i} className={`text-2xl font-bold mt-4 mb-2 ${isUser ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
             {parseContent(trimmed.replace(/^#\s/, ''), isUser)}
           </h1>
        );
      }
      
      // Bullets (* or -)
      if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
        return (
          <div key={i} className="flex items-start gap-2 mb-1 ml-1">
             <div className={`mt-2 w-1.5 h-1.5 rounded-full flex-shrink-0 ${isUser ? 'bg-teal-200' : 'bg-teal-500'}`} />
             <div className={`leading-relaxed ${isUser ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>
               {parseContent(trimmed.replace(/^[\*\-]\s/, ''), isUser)}
             </div>
          </div>
        );
      }

      // Numbered Lists (1. )
      if (/^\d+\.\s/.test(trimmed)) {
          const number = trimmed.match(/^\d+\./)?.[0];
          const content = trimmed.replace(/^\d+\.\s/, '');
          return (
          <div key={i} className="flex items-start gap-2 mb-1 ml-1">
             <span className={`font-bold mt-0 min-w-[1.2rem] ${isUser ? 'text-teal-100' : 'text-teal-600 dark:text-teal-400'}`}>{number}</span>
             <div className={`leading-relaxed ${isUser ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>
               {parseContent(content, isUser)}
             </div>
          </div>
        );
      }

      // Regular Paragraph
      return (
        <p key={i} className={`mb-2 leading-relaxed ${isUser ? 'text-white' : 'text-slate-700 dark:text-slate-300'}`}>
          {parseContent(trimmed, isUser)}
        </p>
      );
    });
  };

  return (
    <div className="flex flex-col h-[75vh] md:h-[80vh] bg-white dark:bg-slate-800 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden transition-colors">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-slate-50 dark:bg-slate-900 scrollbar-hide">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] md:max-w-[75%] rounded-3xl px-6 py-4 shadow-sm ${
                msg.role === 'user'
                  ? 'bg-teal-600 text-white rounded-br-none'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-none'
              }`}
            >
              <div className="text-sm md:text-base">
                {renderFormattedText(msg.text, msg.role === 'user')}
              </div>
              
              {msg.groundingMetadata && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700">
                  <GroundingDisplay metadata={msg.groundingMetadata} />
                </div>
              )}
              
              <div className={`text-xs mt-2 ${msg.role === 'user' ? 'text-teal-200' : 'text-slate-400 dark:text-slate-500'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-slate-800 rounded-3xl rounded-bl-none px-6 py-4 shadow-sm border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <span className="w-2 h-2 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce"></span>
              <span className="w-2 h-2 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce delay-100"></span>
              <span className="w-2 h-2 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce delay-200"></span>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSend} className="p-4 bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your health question..."
            className="flex-1 px-5 py-3 rounded-2xl border border-slate-300 dark:border-slate-600 focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none transition-all bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-100 dark:disabled:text-slate-500 text-white rounded-2xl px-6 font-medium transition-all shadow-md hover:shadow-lg flex items-center justify-center"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 transform rotate-90" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
};