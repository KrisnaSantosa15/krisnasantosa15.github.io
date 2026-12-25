import { useEffect, useRef, useState } from "react";

const PHRASES = ["reading emotion in faces", "susah tidur", "a dynamic island for windows", "sorting rubbish", "silsilah keluarga", "help for deaf children", "files I forgot the name of", "belajar ngoding"];
const ROUNDS = 2;

/**
 * Types example searches into the empty field until the visitor takes over.
 * onPhrase(text) runs when a phrase is complete, onStop() when typing is interrupted.
 */
export function useGhostTyping(active, onPhrase, onStop) {
  const [text, setText] = useState(null);
  const calls = useRef({ onPhrase, onStop }), next = useRef(0);
  useEffect(() => { calls.current = { onPhrase, onStop }; });
  useEffect(() => {
    if (!active || matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) return;
    let timer = 0, showing = false;
    const wait = (fn, ms) => { timer = setTimeout(() => { if (document.hidden) wait(fn, 500); else fn(); }, ms); };
    const type = (phrase, n) => {
      setText(phrase.slice(0, n));
      if (n < phrase.length) wait(() => type(phrase, n + 1), 45 + Math.random() * 60);
      else { showing = true; calls.current.onPhrase(phrase); wait(() => erase(phrase, n), 4200); }
    };
    const erase = (phrase, n) => {
      setText(phrase.slice(0, n));
      if (n > 0) wait(() => erase(phrase, n - 1), 20);
      else if (++next.current < PHRASES.length * ROUNDS) wait(begin, 450);
      else { setText(null); calls.current.onStop(); }
    };
    const begin = () => type(PHRASES[next.current % PHRASES.length], 1);
    if (next.current < PHRASES.length * ROUNDS) wait(begin, next.current ? 1200 : 2800);
    return () => { clearTimeout(timer); setText(null); if (showing) calls.current.onStop(); };
  }, [active]);
  return text;
}
