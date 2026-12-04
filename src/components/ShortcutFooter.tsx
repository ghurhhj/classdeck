import React from 'react';

export const ShortcutFooter: React.FC = () => {
  return (
    <footer className="sticky bottom-0 z-20 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
          <span>
            <kbd className="font-mono px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              Space
            </kbd>{' '}
            뒤집기
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <kbd className="font-mono px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              1~5
            </kbd>{' '}
            객관식 선택
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <kbd className="font-mono px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              ←/→
            </kbd>{' '}
            모름/알음
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <kbd className="font-mono px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              S
            </kbd>{' '}
            별표
          </span>
        </div>
        <span className="hidden sm:inline whitespace-nowrap shrink-0">
          0ms 즉시 학습 엔진
        </span>
      </div>
    </footer>
  );
};
