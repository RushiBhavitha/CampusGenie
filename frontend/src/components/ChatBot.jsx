import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Sparkles,
  Key,
  ChevronRight,
  Minimize2,
  Cpu,
  RefreshCw,
  X,
  Bot
} from 'lucide-react';

// Simple markdown-style bold renderer: **text** → <strong>
const renderMarkdown = (text) => {
  if (!text) return '';
  // Bold
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="text-white font-bold">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

const MessageBubble = ({ msg }) => {
  const isUser = msg.sender === 'user';
  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      {!isUser && (
        <div className="flex items-center gap-1.5 mb-1.5 ml-1">
          <div className="w-5 h-5 rounded-md bg-indigo-600/50 flex items-center justify-center">
            <Bot className="w-3 h-3 text-indigo-300" />
          </div>
          <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wide">CampusGenie AI</span>
        </div>
      )}
      <div
        className={`max-w-[88%] px-4 py-3 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
          isUser
            ? 'bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-600/20'
            : 'bg-slate-800/80 border border-white/5 text-slate-200 rounded-tl-none'
        }`}
      >
        {isUser ? msg.text : renderMarkdown(msg.text)}
      </div>

      {/* Agent Route Badge */}
      {!isUser && msg.route && (
        <div className="mt-1.5 ml-1 px-3 py-1 rounded-full bg-slate-900/80 border border-indigo-500/20 text-[10px] text-indigo-300 font-semibold flex items-center gap-1.5 tracking-wide">
          <Cpu className="w-3 h-3 text-indigo-400 animate-pulse" />
          <span>Route:</span>
          <span className="uppercase text-white font-bold">{msg.route.intent}</span>
          {msg.route.entity && (
            <>
              <ChevronRight className="w-2.5 h-2.5 text-indigo-400" />
              <span className="text-purple-300 italic">"{msg.route.entity}"</span>
            </>
          )}
          {msg.route.confidence && (
            <span className="text-slate-500 ml-1">{Math.round(msg.route.confidence * 100)}%</span>
          )}
        </div>
      )}
    </div>
  );
};

const SUGGESTIONS = [
  "What is my attendance?",
  "Show my marks",
  "My exam schedule",
  "Any assignments due?",
  "Predict my success score",
  "Am I eligible for Google?",
  "Show timetable for Monday",
  "What are my pending fees?",
];

const ChatBot = ({ studentRoll, activeTab }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: "Hello! I'm CampusGenie, your AI academic assistant 🎓\n\nAsk me about your attendance, marks, timetables, assignments, exams, fees, placements, or academic risk analysis!",
      route: null
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  // Reactively read the API key from localStorage on every send
  const getApiKey = () => localStorage.getItem('gemini_api_key') || '';

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSend = async (textToSend) => {
    const queryText = (textToSend || input).trim();
    if (!queryText) return;

    const userMsg = { sender: 'user', text: queryText };
    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const apiKey = getApiKey();
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { 'X-Gemini-Key': apiKey } : {})
        },
        body: JSON.stringify({
          query: queryText,
          roll_number: studentRoll || '21031A0501'
        })
      });

      if (!response.ok) throw new Error('Backend error');

      const data = await response.json();
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: data.response,
        route: data.route
      }]);
    } catch {
      setMessages(prev => [...prev, {
        sender: 'bot',
        text: "⚠️ Could not connect to the CampusGenie backend.\n\nPlease make sure the FastAPI server is running on http://localhost:8000",
        route: null
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasApiKey = !!getApiKey();

  return (
    <>
      {/* ── Floating Toggle Button ── */}
      {!isOpen && (
        <button
          id="chatbot-toggle"
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 px-5 py-3.5 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-xl shadow-indigo-600/30 flex items-center gap-2.5 group transition-all duration-300 hover:scale-105 z-50 border border-white/10"
        >
          <Sparkles className="w-5 h-5 animate-spin" style={{ animationDuration: '4s' }} />
          <span className="font-bold text-sm">Ask CampusGenie</span>
          {!hasApiKey && (
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" title="No Gemini key set — running in fallback mode" />
          )}
        </button>
      )}

      {/* ── Chat Window ── */}
      {isOpen && (
        <div
          id="chatbot-window"
          className="fixed bottom-6 right-6 w-96 h-[620px] glass-panel rounded-3xl shadow-2xl flex flex-col z-50 overflow-hidden border border-white/15 glow-card-indigo"
          style={{ animation: 'slideUp 0.25s ease' }}
        >
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-indigo-900/70 to-purple-900/50 border-b border-white/10 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center shadow-md">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white font-heading m-0 leading-none">CampusGenie AI</h3>
                <span className="text-[10px] text-indigo-300 font-semibold uppercase tracking-wider">
                  {hasApiKey ? '✨ Gemini-Powered' : '⚡ Fallback Mode'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* API Key Notice (when no key) */}
          {!hasApiKey && (
            <div className="px-4 py-2.5 bg-amber-500/5 border-b border-amber-500/15 text-[11px] text-amber-300 flex items-center gap-2">
              <Key className="w-3.5 h-3.5 shrink-0" />
              <span>Add a Gemini API Key via Sidebar → Settings for richer AI responses.</span>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {messages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} />
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-slate-400 text-xs ml-1">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                <span>Coordinator routing query to agents...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestion Chips */}
          <div className="px-3 py-2 border-t border-white/5 bg-slate-900/20 flex gap-1.5 overflow-x-auto shrink-0" style={{ scrollbarWidth: 'none' }}>
            {SUGGESTIONS.map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSend(sug)}
                disabled={loading}
                className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-indigo-600/30 border border-white/5 hover:border-indigo-500/30 text-slate-300 hover:text-white text-[11px] transition-all shrink-0 font-medium disabled:opacity-40"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="p-3 border-t border-white/10 bg-slate-950/50 shrink-0">
            <div className="flex gap-2">
              <input
                ref={inputRef}
                id="chatbot-input"
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your academics..."
                disabled={loading}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-white text-xs focus:outline-none focus:border-indigo-500 placeholder-slate-500 disabled:opacity-50 transition-colors"
              />
              <button
                id="chatbot-send"
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-colors shadow-lg shadow-indigo-600/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-up keyframe */}
      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.97); }
          to   { opacity: 1; transform: translateY(0)    scale(1);    }
        }
      `}</style>
    </>
  );
};

export default ChatBot;
