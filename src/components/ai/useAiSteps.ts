import { useEffect, useState } from "react";

/**
 * The reading steps move on by time (the server does not report progress): the usual timing of a read.
 * Returns the step in progress while `active`.
 */
export function useAiSteps(active: boolean, at: number[] = [3500, 8000, 14000]) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return;
    setStep(0);
    const timers = at.map((ms, i) => setTimeout(() => setStep(i + 1), ms));
    return () => timers.forEach(clearTimeout);
  }, [active]); // eslint-disable-line react-hooks/exhaustive-deps
  return step;
}
