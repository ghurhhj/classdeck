import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Star, ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import type { SessionResult, StudyCard } from '../../types/study';

interface FlashcardModeProps {
  deck: StudyCard[];
  starredIds: ReadonlySet<string>;
  onToggleStar: (cardId: string) => void;
  onRecordResult: (cardId: string, isCorrect: boolean) => void;
  onComplete: (result: SessionResult) => void;
  onResetDeck: () => void;
}

export const FlashcardMode: React.FC<FlashcardModeProps> = ({
  deck,
  starredIds,
  onToggleStar,
  onRecordResult,
  onComplete,
  onResetDeck,
}) => {
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedCards, setMissedCards] = useState<StudyCard[]>([]);
  const startedAtRef = useRef<number>(Date.now());

  const currentCard = deck[index];

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev);
  }, []);

  const handleGrade = useCallback(
    (known: boolean) => {
      if (!currentCard) return;
      onRecordResult(currentCard.id, known);

      const nextCorrect = known ? correctCount + 1 : correctCount;
      const nextMissed = known ? missedCards : [...missedCards, currentCard];

      if (index + 1 >= deck.length) {
        const total = deck.length;
        onComplete({
          mode: 'flashcards',
          totalAttempted: total,
          correctCount: nextCorrect,
          accuracy: total > 0 ? Math.round((nextCorrect / total) * 100) : 0,
          elapsedMs: Date.now() - startedAtRef.current,
          missedCards: nextMissed,
        });
        return;
      }

      setCorrectCount(nextCorrect);
      setMissedCards(nextMissed);
      setIsFlipped(false);
      setIndex((i) => i + 1);
    },
    [currentCard, correctCount, missedCards, index, deck.length, onRecordResult, onComplete]
  );

  const handleRestart = useCallback(() => {
    setIndex(0);
    setIsFlipped(false);
    setCorrectCount(0);
    setMissedCards([]);
    startedAtRef.current = Date.now();
    onResetDeck();
  }, [onResetDeck]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleGrade(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleGrade(true);
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        if (currentCard) onToggleStar(currentCard.id);
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleRestart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFlip, handleGrade, handleRestart, currentCard, onToggleStar]);

  if (!currentCard) {
    return null;
  }

  const isStarred = starredIds.has(currentCard.id);
  const progressPct = Math.round(((index + 1) / deck.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span>
            진행률 <strong className="text-slate-900 dark:text-slate-100">{index + 1}</strong> /{' '}
            {deck.length}
          </span>
          <span>
            알아요 {correctCount} · 몰라요 {missedCards.length}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 3D Flip Card */}
      <div className="card-perspective w-full h-72 sm:h-80">
        <div
          role="button"
          tabIndex={0}
          onClick={handleFlip}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleFlip();
            }
          }}
          aria-label={isFlipped ? '앞면 문제 보기' : '뒷면 정답 보기'}
          className={`card-inner cursor-pointer select-none focus:outline-none ${
            isFlipped ? 'is-flipped' : ''
          }`}
        >
          {/* Front Face */}
          <div className="card-face rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                문제 (앞면) · 클릭 또는 Space로 뒤집기
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar(currentCard.id);
                }}
                aria-label={isStarred ? '별표 해제' : '별표 체크'}
                className={`p-1.5 rounded-md border transition-colors duration-100 cursor-pointer ${
                  isStarred
                    ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                }`}
              >
                <Star className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="my-auto text-center px-2">
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
                {currentCard.front}
              </p>
            </div>

            <div className="text-center text-xs text-slate-400 dark:text-slate-500">
              정답을 떠올린 뒤 카드를 뒤집어 확인하세요
            </div>
          </div>

          {/* Back Face */}
          <div className="card-face card-face-back rounded-xl border border-blue-200 dark:border-blue-900 bg-slate-50 dark:bg-slate-900 p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                정답 (뒷면)
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar(currentCard.id);
                }}
                aria-label={isStarred ? '별표 해제' : '별표 체크'}
                className={`p-1.5 rounded-md border transition-colors duration-100 cursor-pointer ${
                  isStarred
                    ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                }`}
              >
                <Star className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="my-auto text-center px-2 space-y-3">
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
                {currentCard.back}
              </p>
              {currentCard.hint && (
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
                  힌트: {currentCard.hint}
                </p>
              )}
            </div>

            <div className="text-center text-xs text-slate-500 dark:text-slate-400">
              문제: {currentCard.front}
            </div>
          </div>
        </div>
      </div>

      {/* Grading Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => handleGrade(false)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-rose-700 dark:text-rose-300 text-sm font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>몰라요</span>
        </button>

        <button
          type="button"
          onClick={handleFlip}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-4 h-4 shrink-0" />
          <span>뒤집기</span>
        </button>

        <button
          type="button"
          onClick={() => handleGrade(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-sm font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap"
        >
          <span>알아요</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>

        <button
          type="button"
          onClick={handleRestart}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 text-sm font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>처음부터 다시</span>
        </button>
      </div>
    </div>
  );
};
