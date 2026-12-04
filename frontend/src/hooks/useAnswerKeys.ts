import { useEffect, useRef } from 'react';

/** The option for a pressed number key: "1" is the first option. Only 1–9; anything else is null. */
export function optionForKey(key: string, optionKeys: readonly string[]): string | null {
  if (!/^[1-9]$/.test(key)) return null;
  return optionKeys[Number(key) - 1] ?? null;
}

/** True when keys should go to the focused control instead of the shortcuts: text fields, selects, editors. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) return true;
  return tag === 'INPUT' && (target as HTMLInputElement).type !== 'radio';
}

/**
 * Number keys 1–9 choose an option of a multiple-choice question, unless the user is typing or holds a modifier.
 * `onEnter`, if given, runs on Enter outside buttons and links; it returns true when it handled the key.
 */
export function useAnswerKeys({
  enabled,
  optionKeys,
  onChoose,
  onEnter,
}: {
  enabled: boolean;
  optionKeys: readonly string[];
  onChoose: (optionKey: string) => void;
  onEnter?: () => boolean;
}) {
  const handlers = useRef({ onChoose, onEnter });
  useEffect(() => {
    handlers.current = { onChoose, onEnter };
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || isTypingTarget(event.target)) return;
      const option = optionForKey(event.key, optionKeys);
      if (option) {
        event.preventDefault();
        handlers.current.onChoose(option);
        return;
      }
      const tag = event.target instanceof HTMLElement ? event.target.tagName : '';
      if (event.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A' && handlers.current.onEnter?.()) {
        event.preventDefault();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, optionKeys]);
}
