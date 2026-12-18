import React from 'react';

interface SuggestedQuestionsProps {
  questions: string[];
  onSelect: (question: string) => void;
  disabled?: boolean;
}

export function SuggestedQuestions({ questions, onSelect, disabled }: SuggestedQuestionsProps) {
  if (!questions || questions.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {questions.map((q) => (
        <button
          key={q}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(q)}
          className="text-left text-xs text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200/80 rounded-lg px-2.5 py-1.5 transition-colors disabled:opacity-50 cursor-pointer"
        >
          {q}
        </button>
      ))}
    </div>
  );
}
