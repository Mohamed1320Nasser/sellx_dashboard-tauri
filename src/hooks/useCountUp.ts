import { useEffect, useRef, useState } from 'react';

const NUM = /-?\d[\d,]*(?:\.\d+)?/;
const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Counts the first number inside a formatted value ("5,040.00 ج.م", "12", "3 / 1" → the 3) up to its
 * final value, keeping the text around it and its decimals and thousands commas.
 * From 0 on first show, from the old value when it changes. Non-numbers pass through.
 */
export function useCountUp(value: unknown, ms = 700): unknown {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : null;
  const match = text?.match(NUM);
  const target = match ? Number(match[0].replace(/,/g, '')) : null;
  const decimals = match?.[0].split('.')[1]?.length ?? 0;
  const commas = !!match?.[0].includes(',') || (typeof value === 'number' && Math.abs(value) >= 1000);
  const from = useRef(0);
  const [shown, setShown] = useState<number | null>(target === null || reduced() ? target : 0);

  useEffect(() => {
    if (target === null || reduced()) {
      setShown(target);
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(start + (target - start) * eased);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
    };
  }, [target, ms]);

  if (target === null || shown === null || !text || !match) return value;
  const n = shown.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: commas });
  return text.replace(match[0], n);
}
