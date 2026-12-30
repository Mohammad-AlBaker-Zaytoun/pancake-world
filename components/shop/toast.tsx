'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface ToastAction {
  label: string;
  run(): void;
}

interface Message {
  text: string;
  action?: ToastAction;
}

export type ShowToast = (text: string, action?: ToastAction) => void;

const SHOWN_FOR = 6000;

export function useToast(): { message: Message; toast: ShowToast } {
  const [message, setMessage] = useState<Message>({ text: '' });
  const toast = useCallback<ShowToast>((text, action) => setMessage({ text, action }), []);
  return { message, toast };
}

/** A short note at the top. It waits as long as somebody is on its button. */
export function Toast({ message, toast }: { message: Message; toast: ShowToast }) {
  const ref = useRef<HTMLDivElement>(null);
  const { text, action } = message;

  useEffect(() => {
    if (!text) return;
    const timer = setInterval(() => {
      if (!ref.current?.contains(document.activeElement)) toast('');
    }, SHOWN_FOR);
    return () => clearInterval(timer);
  }, [message, text, toast]);

  return (
    <div className={text ? 'toast' : 'toast off'} role="status" ref={ref}>
      {text}
      {action && (
        <button
          type="button"
          className="link"
          onClick={() => {
            toast('');
            action.run();
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
