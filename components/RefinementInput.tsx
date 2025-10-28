import React, { useState } from 'react';
import { SendIcon } from './icons';

interface RefinementInputProps {
  onSubmit: (feedback: string) => void;
  isLoading: boolean;
}

const RefinementInput: React.FC<RefinementInputProps> = ({ onSubmit, isLoading }) => {
    const [feedback, setFeedback] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!feedback.trim() || isLoading) return;
        onSubmit(feedback);
        setFeedback('');
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit(e as unknown as React.FormEvent);
      }
    }

    return (
      <div className="w-full">
        <form onSubmit={handleSubmit} className="relative">
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g., Change the primary color to blue, and make the buttons larger."
            className="w-full p-4 pr-28 bg-slate-800/80 border border-slate-700 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:outline-none transition-shadow text-slate-200 resize-none"
            rows={2}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !feedback.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center gap-2 bg-cyan-600 text-white font-semibold py-2 px-4 rounded-md hover:bg-cyan-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-all"
            aria-label="Submit refinement feedback"
          >
            <SendIcon />
            <span>Refine</span>
          </button>
        </form>
      </div>
    );
};

export default RefinementInput;
