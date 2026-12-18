import React from 'react';
import { MessageSquare } from 'lucide-react';
import { useAIAssistant } from '../../context/AIAssistantContext';
import { PageRoute } from '../../types/tripwise';
import { ChatWindow } from './ChatWindow';

interface AIAssistantProps {
  onNavigate: (page: PageRoute) => void;
}

export function AIAssistant({ onNavigate }: AIAssistantProps) {
  const { isOpen, setIsOpen } = useAIAssistant();

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open TripWise AI Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="whitespace-nowrap">Ask AI Planner</span>
        </button>
      )}
      <ChatWindow onNavigate={onNavigate} />
    </>
  );
}
