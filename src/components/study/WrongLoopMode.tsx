import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Flame, Star, XCircle, Eye, ArrowLeft, ArrowRight } from 'lucide-react';
import type { SessionResult, StudyCard } from '../../types/study';
import { generateChoices, shuffleArray } from '../../utils/studyEngine';

interface WrongLoopModeProps {
  initialCards: StudyCard[];
  allSetCards: StudyCard[];
  starredIds: ReadonlySet<string>;
  usingFallbackAll: boolean;
  onToggleStar: (cardId: string) => void;
  onRecordResult: (cardId: string, isCorrect: boolean) => void;
  onComplete: (result: SessionResult) => void;
}

interface QueueEntry {
  card: StudyCard;
  streak: number;
}

export const WrongLoopMode: React.FC<WrongLoopModeProps> = ({
  initialCards,
  allSetCards,
  starredIds,
  usingFallbackAll,
  onToggleStar,
  onRecordResult,
  onComplete,
}) => {
  const [queue, setQueue] = useState<QueueEntry[]>(() =>
    shuffleArray(initialCards).map((card) => ({ card, streak: 0 }))
  );
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [showAnswerFlip, setShowAnswerFlip] = useState(false);
  const [useSelfCheck, setUseSelfCheck] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);
  const [missedOnceMap, setMissedOnceMap] = useState<Map<string, StudyCard>>(() => new Map());

  const startedAtRef = useRef<number>(Date.now());
  const timerRef = useRef<number | null>(null);

  const currentEntry = queue[0];
  const currentCard = currentEntry?.card;

  const choices = useMemo(() => {
    if (!currentCard || useSelfCheck) return [];
    return generateChoices(currentCard, allSetCards);
  }, [currentCard, allSetCards, useSelfCheck]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const processAnswer = useCallback(
    (isCorrect: boolean) => {
      if (!currentEntry) return;
      const card = currentEntry.card;

      onRecordResult(card.id, isCorrect);
      const nextAttempts = attempts + 1;
      const nextCorrect = isCorrect ? correctAttempts + 1 : correctAttempts;
      setAttempts(nextAttempts);
      setCorrectAttempts(nextCorrect);

      let nextMissedMap = missedOnceMap;
      if (!isCorrect && !missedOnceMap.has(card.id)) {
        nextMissedMap = new Map(missedOnceMap);
        nextMissedMap.set(card.id, card);
        setMissedOnceMap(nextMissedMap);
      }

      const nextStreak = isCorrect ? currentEntry.streak + 1 : 0;
      const remaining = queue.slice(1);

      let nextQueue: QueueEntry[];
      if (nextStreak >= 2) {
        nextQueue = remaining;
      } else {
        const updatedEntry: QueueEntry = { card, streak: nextStreak };
        if (remaining.length === 0) {
          nextQueue = [updatedEntry];
        } else {
          const minOffset = Math.min(1, remaining.length);
          const insertIdx =
            minOffset + Math.floor(Math.random() * (remaining.length - minOffset + 1));
          nextQueue = [
            ...remaining.slice(0, insertIdx),
            updatedEntry,
            ...remaining.slice(insertIdx),
          ];
        }
      }

      if (nextQueue.length === 0) {
        onComplete({
          mode: 'wrong_loop',
          totalAttempted: nextAttempts,
          correctCount: nextCorrect,
          accuracy: nextAttempts > 0 ? Math.round((nextCorrect / nextAttempts) * 100) : 100,
          elapsedMs: Date.now() - startedAtRef.current,
          missedCards: Array.from(nextMissedMap.values()),
        });
        return;
      }

      setSelectedChoice(null);
      setShowAnswerFlip(false);
      setQueue(nextQueue);
    },
    [currentEntry, queue, attempts, correctAttempts, missedOnceMap, onRecordResult, onComplete]
  );

  const handleChoiceSelect = useCallback(
    (choice: string) => {
      if (!currentCard || selectedChoice !== null) return;
      setSelectedChoice(choice);
      const isCorrect = choice === currentCard.back.trim();
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        processAnswer(isCorrect);
      }, 320);
    },
    [currentCard, selectedChoice, processAnswer]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (useSelfCheck) {
        if (e.code === 'Space') {
          e.preventDefault();
          setShowAnswerFlip((f) => !f);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          processAnswer(false);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          processAnswer(true);
        }
      } else {
        if (e.key >= '1' && e.key <= '5') {
          const idx = Number(e.key) - 1;
          if (choices[idx] !== undefined && selectedChoice === null) {
            e.preventDefault();
            handleChoiceSelect(choices[idx]);
          }
        }
      }

      if ((e.key === 's' || e.key === 'S') && currentCard) {
        e.preventDefault();
        onToggleStar(currentCard.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [useSelfCheck, choices, selectedChoice, handleChoiceSelect, processAnswer, currentCard, onToggleStar]);

  if (!currentCard || !currentEntry) return null;

  const isStarred = starredIds.has(currentCard.id);
  const clearedCount = initialCards.length - queue.length;
  const isAnswered = selectedChoice !== null;
  const trimmedExpected = currentCard.back.trim();

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/30">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300">
          <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>
            {usingFallbackAll
              ? '오답·별표 카드가 없어 전체 카드로 연속 2회 정답 훈련 중'
              : '오답 지옥 탈출 · 연속 2회 정답 시 탈출!'}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs tabular-nums">
          <span className="font-bold text-rose-700 dark:text-rose-300">
            남은 오답: {queue.length}문제
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            (탈출 {clearedCount}/{initialCards.length})
          </span>
        </div>
      </div>

      {/* Card Stage */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              이 문제 연속 정답:
            </span>
            <span className="font-mono font-bold tabular-nums text-blue-600 dark:text-blue-400">
              {currentEntry.streak} / 2
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUseSelfCheck((v) => !v);
                setShowAnswerFlip(false);
                setSelectedChoice(null);
              }}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {useSelfCheck ? '5지선다로 풀기' : '카드 뒤집기로 확인'}
            </button>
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
        </div>

        <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 py-2 break-words leading-snug">
          {currentCard.front}
        </p>

        {useSelfCheck ? (
          <div className="space-y-4">
            {showAnswerFlip ? (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center space-y-2">
                <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                  {currentCard.back}
                </p>
                {currentCard.hint && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    힌트: {currentCard.hint}
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAnswerFlip(true)}
                className="w-full py-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>정답 확인하기 (Space)</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => processAnswer(false)}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm font-semibold hover:bg-rose-100 dark:hover:bg-rose-950/70 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>아직 헷갈려요 (초기화)</span>
              </button>
              <button
                type="button"
                onClick={() => processAnswer(true)}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-950/70 cursor-pointer"
              >
                <span>확실히 알아요 (+1)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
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
                  key={`${currentCard.id}_loop_${idx}`}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleChoiceSelect(choice)}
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
        )}
      </div>
    </div>
  );
};
