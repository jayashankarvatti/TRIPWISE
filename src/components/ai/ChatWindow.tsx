import React, { useEffect, useRef, useState } from 'react';
import { History, Plus, Send, Trash2, X } from 'lucide-react';
import { useAIAssistant } from '../../context/AIAssistantContext';
import { useAuth } from '../../context/AuthContext';
import { PageRoute } from '../../types/tripwise';
import { ChatMessage } from './ChatMessage';
import { TypingIndicator } from './TypingIndicator';

interface ChatWindowProps {
  onNavigate: (page: PageRoute) => void;
}

export function ChatWindow({ onNavigate }: ChatWindowProps) {
  const {
    isOpen,
    setIsOpen,
    messages,
    isLoading,
    conversations,
    conversationId,
    fallbackBanner,
    sendMessage,
    startNewConversation,
    clearActiveConversation,
    loadConversations,
    selectConversation,
  } = useAIAssistant();
  const { user, setAuthModalOpen } = useAuth();

  const [input, setInput] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && user) {
      void loadConversations();
    }
  }, [isOpen, user, loadConversations]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input;
    setInput('');
    void sendMessage(text);
  };

  return (
    <section
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] sm:w-[460px] md:w-[500px] h-[min(82vh,680px)] bg-slate-50 border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      aria-label="TripWise AI Travel Assistant"
    >
      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 font-display">
            TripWise Travel Assistant
          </h3>
          <p className="text-[11px] text-slate-500">
            Central AI Orchestrator · 6 Specialized Agents
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            title="Conversation History"
            aria-label="Toggle conversation history"
            className={`p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer ${
              showHistory ? 'bg-slate-100 text-sky-700' : ''
            }`}
          >
            <History className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={startNewConversation}
            title="New Conversation"
            aria-label="New conversation"
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => void clearActiveConversation()}
            title="Clear Conversation"
            aria-label="Clear conversation"
            className="p-2 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close AI Assistant"
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Fallback notification */}
      {fallbackBanner && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-[11px] text-amber-800 shrink-0">
          {fallbackBanner}
        </div>
      )}

      {/* History drawer or message list */}
      {showHistory ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-white">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-semibold text-slate-900">Saved Conversations</h4>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="text-xs text-sky-700 hover:underline cursor-pointer"
            >
              Back to chat
            </button>
          </div>
          {!user ? (
            <div className="p-4 border border-slate-200 rounded-xl text-center space-y-2">
              <p className="text-xs text-slate-600">
                Sign in to persist and revisit your multi-agent conversation history.
              </p>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-3 py-1.5 text-xs font-medium text-white bg-sky-700 rounded-lg cursor-pointer"
              >
                Sign In
              </button>
            </div>
          ) : conversations.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No saved conversations yet. Send a message to start one.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {conversations.map((conv) => (
                <button
                  key={conv._id}
                  type="button"
                  onClick={() => {
                    void selectConversation(conv._id);
                    setShowHistory(false);
                  }}
                  className={`w-full text-left py-2.5 px-2 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer ${
                    conversationId === conv._id ? 'bg-sky-50' : ''
                  }`}
                >
                  <div className="text-xs font-medium text-slate-900 truncate">
                    {conv.conversationTitle}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {new Date(conv.updatedAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              onQuickPrompt={(q) => void sendMessage(q)}
              onNavigate={(p) => {
                onNavigate(p);
                setIsOpen(false);
              }}
              isBusy={isLoading}
            />
          ))}
          {isLoading && <TypingIndicator />}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border-t border-slate-200 p-3 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about destinations, budgets, itineraries, packing…"
          className="flex-1 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:border-sky-700"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label="Send message"
          className="p-2.5 bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white rounded-xl transition-colors cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
}
