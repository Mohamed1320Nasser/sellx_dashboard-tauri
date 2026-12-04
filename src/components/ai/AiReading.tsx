import React from "react";
import { CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface Props {
  title: string;
  steps: string[];
  /** the step in progress (the ones before it show as done) */
  step: number;
  fileName?: string;
  hint?: string;
}

/** While the AI reads a file: a page being scanned and the steps it goes through */
const AiReading: React.FC<Props> = ({ title, steps, step, fileName, hint = "عادةً من 10 إلى 30 ثانية. لا تغلق النافذة." }) => (
  <div className="flex flex-col items-center gap-6 py-4 sm:flex-row sm:items-center sm:gap-8" role="status" aria-live="polite">
    <div className="ai-scan h-48 w-36 flex-shrink-0 rounded-xl border border-gray-200 bg-white p-3 shadow-md">
      <div className="ai-bar mb-3 h-3 w-2/3 rounded bg-gray-300" />
      <div className="ai-bar mb-4 h-2 w-1/2 rounded bg-gray-200" />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <div key={i} className="mb-2 flex gap-1.5">
          <div className="ai-bar h-2 flex-1 rounded bg-gray-200" style={{ animationDelay: `${i * 120}ms` }} />
          <div className="ai-bar h-2 w-4 rounded bg-gray-200" style={{ animationDelay: `${i * 120}ms` }} />
          <div className="ai-bar h-2 w-6 rounded bg-gray-200" style={{ animationDelay: `${i * 120}ms` }} />
        </div>
      ))}
      <div className="ai-bar mt-3 ms-auto h-2.5 w-1/3 rounded bg-primary-200" />
    </div>
    <div className="w-full max-w-sm">
      <p className="flex items-center gap-2 text-lg font-bold text-gray-900">
        <Sparkles className="h-5 w-5 animate-pulse text-primary-600" />
        {title}
      </p>
      {fileName && <p className="mt-0.5 truncate text-xs text-gray-500">{fileName}</p>}
      <ol className="mt-4 space-y-2.5">
        {steps.map((label, i) => {
          const done = i < step;
          const now = i === step;
          return (
            <li key={label} className={`flex items-center gap-2.5 text-sm transition-colors ${done ? "text-emerald-700" : now ? "font-semibold text-gray-900" : "text-gray-400"}`}>
              {done ? (
                <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
              ) : now ? (
                <Loader2 className="h-4 w-4 flex-shrink-0 animate-spin text-primary-600" />
              ) : (
                <span className="flex h-4 w-4 flex-shrink-0 items-center justify-center">
                  <span className="h-1.5 w-1.5 rounded-full bg-gray-300" />
                </span>
              )}
              {label}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs text-gray-500">{hint}</p>
    </div>
  </div>
);

export default AiReading;
