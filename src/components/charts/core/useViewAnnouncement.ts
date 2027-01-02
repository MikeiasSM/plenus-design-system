import { useEffect, useRef, useState } from 'react';

const SETTLE = 400;

export function useViewAnnouncement(text: string, busy: boolean) {
  const [message, setMessage] = useState('');
  const announced = useRef(text);

  useEffect(() => {
    if (busy || text === announced.current) {
      return;
    }

    const timer = setTimeout(() => {
      announced.current = text;
      setMessage(text);
    }, SETTLE);

    return () => clearTimeout(timer);
  }, [busy, text]);

  return message;
}
