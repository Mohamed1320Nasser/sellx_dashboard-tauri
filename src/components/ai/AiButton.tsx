import React from "react";
import { Sparkles } from "lucide-react";

/** The AI features' button: a slowly moving green gradient, a twinkling star and an "AI" tag */
const AiButton: React.FC<{ onClick: () => void; children: React.ReactNode; title?: string }> = ({ onClick, children, title }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    className="ai-btn inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
  >
    <Sparkles className="ai-star h-4 w-4" />
    {children}
    <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold tracking-wide">AI</span>
  </button>
);

export default AiButton;
