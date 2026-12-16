import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { APP_META } from '../config/appMeta';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-xl dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
          <div>
            <h2
              id="about-modal-title"
              className="font-serif text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50"
            >
              {APP_META.name}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              {APP_META.tagline}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-4">
          <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {APP_META.description}
          </p>

          {/* Version & Last Changed Metadata */}
          <dl className="grid grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50/80 p-3.5 dark:border-zinc-800 dark:bg-zinc-900/60">
            <div>
              <dt className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Version
              </dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                v{APP_META.version}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Last Changed
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {APP_META.lastUpdated}
              </dd>
            </div>
          </dl>

          <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              Included Tools
            </h3>
            <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              <li>Local .txt files &amp; folders</li>
              <li>Rhymes &amp; synonyms sidebar</li>
              <li>Offline spell &amp; meter check</li>
              <li>June Jordan critique guide</li>
              <li>Import &amp; anthology export</li>
              <li>Encrypted password vault</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-zinc-200 px-5 py-3 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
