'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export default function CopyTemplateBox({ title = 'Template', text = '' }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'absolute';
        el.style.left = '-9999px';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="cb-pane overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--cb-line)] bg-[var(--cb-surface-2)] px-5 py-3">
        <span className="text-xs font-bold uppercase tracking-wider cb-muted">
          {title}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-live="polite"
          className="cb-btn cb-btn-sm cb-btn-ink"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy Template</span>
            </>
          )}
        </button>
      </div>
      <pre className="custom-scrollbar overflow-x-auto whitespace-pre-wrap break-words p-5 font-sans text-sm leading-relaxed cb-muted">
        {text}
      </pre>
    </div>
  );
}
