import { useEffect, useRef, useState } from 'react';

export function CopyButton({ label, value, disabled }: { label: string; value: string; disabled?: boolean }) {
  const [feedback, setFeedback] = useState('');
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback('Kopyalandı!');
    } catch {
      setFeedback('Kopyalanamadı.');
    }
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setFeedback(''), 2000);
  }
  return <button disabled={disabled} onClick={copy} aria-live="polite">{feedback || label}</button>;
}
