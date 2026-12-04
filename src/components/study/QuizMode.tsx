import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, Star, XCircle } from 'lucide-react';
import type { SessionResult, StudyCard } from '../../types/study';
import { generateChoices } from '../../utils/studyEngine';

interface QuizModeProps {
  deck: StudyCard[];
  allSetCards: StudyCard[];
  starredIds: ReadonlySet<string>;
  onToggleStar: (cardId: string) => void;
  onRecordResult: (cardId: string, isCorrect: boolean) => void;
  onComplete: (result: SessionResult) => void;
}

export const QuizMode: React.FC<QuizModeProps> = ({
  deck,
  allSetCards,
  starredIds,
  onToggleStar,
  onRecordResult,
  onComplete,
}) => {
  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedCards, setMissedCards] = useState<StudyCard[]>([]);
  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  const currentCard = deck[index];

  const choices = useMemo(() => {
    if (!currentCard) return [];
    return generateChoices(currentCard, allSetCards);
  }, [currentCard, allSetCards]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const advance = useCallback(
    (nextCorrect: number, nextMissed: StudyCard[]) => {
      if (index + 1 >= deck.length) {
        onComplete({
          mode: 'quiz',
          totalAttempted: deck.length,
          correctCount: nextCorrect,
          accuracy: deck.length > 0 ? Math.round((nextCorrect / deck.length) * 100) : 0,
          elapsedMs: Date.now() - startedAtRef.current,
          missedCards: nextMissed,
        });
        return;
      }
      setSelectedChoice(null);
      setIndex((i) => i + 1);
    },
    [index, deck.length, onComplete]
  );

  const handleSelect = useCallback(
    (choice: string) => {
      if (!currentCard || selectedChoice !== null) return;

      const isCorrect = choice === currentCard.back.trim();
      setSelectedChoice(choice);
      onRecordResult(currentCard.id, isCorrect);

      const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
      const nextMissed = isCorrect ? missedCards : [...missedCards, currentCard];
      setCorrectCount(nextCorrect);
      setMissedCards(nextMissed);
      setCombo((c) => (isCorrect ? c + 1 : 0));

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        advance(nextCorrect, nextMissed);
      }, 350);
    },
    [currentCard, selectedChoice, correctCount, missedCards, onRecordResult, advance]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        if (choices[idx] !== undefined && selectedChoice === null) {
          e.preventDefault();
          handleSelect(choices[idx]);
        }
      } else if ((e.key === 'Enter' || e.code === 'Space') && selectedChoice !== null) {
        e.preventDefault();
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
        advance(correctCount, missedCards);
      } else if ((e.key === 's' || e.key === 'S') && currentCard) {
        e.preventDefault();
        onToggleStar(currentCard.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [choices, selectedChoice, handleSelect, advance, correctCount, missedCards, currentCard, onToggleStar]);

  if (!currentCard) return null;

  const isStarred = starredIds.has(currentCard.id);
  const progressPct = Math.round(((index + 1) / deck.length) * 100);
  const isAnswered = selectedChoice !== null;
  const trimmedExpected = currentCard.back.trim();
  const wasCorrect = isAnswered && selectedChoice === trimmedExpected;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Progress & Combo */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span>
            문제 <strong className="text-slate-900 dark:text-slate-100">{index + 1}</strong> /{' '}
            {deck.length}
          </span>
          <div className="flex items-center gap-3">
            {combo >= 2 && (
              <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                <Flame className="w-3.5 h-3.5 fill-current" />
                <span>{combo} COMBO!</span>
              </span>
            )}
            <span>
              정답 {correctCount} · 오답 {missedCards.length}
            </span>
          </div>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Exam Question & 5-Choice List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            알맞은 정답을 선택하세요 (숫자 1~5 단축키)
          </span>
          <button
            type="button"
            onClick={() => onToggleStar(currentCard.id)}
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

        <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 py-2 break-words leading-snug">
          {currentCard.front}
        </p>

        {/* Real Exam-Style 1~5 Vertical Choices */}
        <div className="flex flex-col gap-2">
          {choices.map((choice, idx) => {
            const isThisSelected = selectedChoice === choice;
            const isThisCorrect = choice === trimmedExpected;

            let btnStyle =
              'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-blue-500 dark:hover:border-blue-400 text-slate-900 dark:text-slate-100';

            if (isAnswered) {
              if (isThisCorrect) {
                btnStyle =
                  'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200';
              } else if (isThisSelected) {
                btnStyle =
                  'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200';
              } else {
                btnStyle =
                  'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-400 dark:text-slate-500';
              }
            }

            return (
              <button
                key={`${currentCard.id}_${idx}`}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelect(choice)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors duration-100 cursor-pointer disabled:cursor-default ${btnStyle}`}
              >
                <div className="flex items-baseline gap-2.5 min-w-0">
                  <span className="font-mono text-sm font-bold shrink-0 tabular-nums">
                    {idx + 1} :
                  </span>
                  <span className="text-sm sm:text-base font-medium break-words">
                    {choice}
                  </span>
                </div>
                {isAnswered && isThisCorrect && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                )}
                {isAnswered && isThisSelected && !isThisCorrect && (
                  <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Explicit status label */}
        {isAnswered && (
          <div
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 ${
              wasCorrect
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
            }`}
          >
            {wasCorrect ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>정답입니다! 다음 문제로 넘어갑니다.</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 shrink-0" />
                <span>오답 · 정답은 &ldquo;{trimmedExpected}&rdquo; 입니다.</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
