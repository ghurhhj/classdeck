import React, { useState } from 'react';
import { Moon, Sun, Hash, ArrowRight } from 'lucide-react';
import type { AppTab } from '../types/study';

interface HeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onJoinByCode: (code: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isJoiningCode: boolean;
  isStudying: boolean;
  libraryCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  onJoinByCode,
  isDark,
  onToggleTheme,
  isJoiningCode,
  isStudying,
  libraryCount,
}) => {
  const [codeInput, setCodeInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim().toUpperCase();
    if (!trimmed) return;
    onJoinByCode(trimmed);
    setCodeInput('');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('hub')}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-100 focus-visible:outline-2 focus-visible:outline-blue-600 rounded"
        >
          클래스덱
        </button>

        {/* Zone 2: 3-Tab Navigation */}
        <nav
          aria-label="주요 메뉴"
          className="hidden md:flex items-center gap-6 h-full"
        >
          <button
            type="button"
            onClick={() => onSelectTab('hub')}
            className={`h-full inline-flex items-center text-sm font-medium border-b-2 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
              !isStudying && activeTab === 'hub'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            모두의 학습 세트
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('library')}
            className={`h-full inline-flex items-center gap-1.5 text-sm font-medium border-b-2 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
              !isStudying && activeTab === 'library'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span>내 학습 세트</span>
            {libraryCount > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                ({libraryCount})
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('creator')}
            className={`h-full inline-flex items-center text-sm font-medium border-b-2 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
              !isStudying && activeTab === 'creator'
                ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            새 세트 만들기
          </button>
        </nav>

        {/* Zone 3: Share Code Quick-Join + Theme Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <form onSubmit={handleSubmit} className="flex items-center">
            <div className="relative flex items-center">
              <Hash
                className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="공유 코드 입력"
                maxLength={12}
                aria-label="공유 코드 입력"
                className="w-32 sm:w-40 pl-7 pr-8 py-1.5 text-xs font-mono uppercase bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
              />
              <button
                type="submit"
                disabled={isJoiningCode || !codeInput.trim()}
                aria-label="공유 코드로 바로 열기"
                className="absolute right-1 p-1 rounded text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
            title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
            className="p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors duration-100 cursor-pointer shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile compact single-line nav row */}
      <nav
        aria-label="모바일 메뉴"
        className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between gap-2 h-10 bg-slate-50 dark:bg-slate-900"
      >
        <button
          type="button"
          onClick={() => onSelectTab('hub')}
          className={`text-xs font-medium py-1.5 px-2 whitespace-nowrap shrink-0 ${
            !isStudying && activeTab === 'hub'
              ? 'text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          모두의 세트
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('library')}
          className={`text-xs font-medium py-1.5 px-2 whitespace-nowrap shrink-0 ${
            !isStudying && activeTab === 'library'
              ? 'text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          내 보관함 ({libraryCount})
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('creator')}
          className={`text-xs font-medium py-1.5 px-2 whitespace-nowrap shrink-0 ${
            !isStudying && activeTab === 'creator'
              ? 'text-blue-600 dark:text-blue-400 font-semibold'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          + 새 세트
        </button>
      </nav>
    </header>
  );
};
