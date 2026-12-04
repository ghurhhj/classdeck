import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, HelpCircle, Star, XCircle } from 'lucide-react';
import type { SessionResult, StudyCard } from '../../types/study';
import { evaluateWrittenAnswer } from '../../utils/studyEngine';

interface WrittenModeProps {
  deck: StudyCard[];
  starredIds: ReadonlySet<string>;
  onToggleStar: (cardId: string) => void;
  onRecordResult: (cardId: string, isCorrect: boolean) => void;
  onComplete: (result: SessionResult) => void;
}

export const WrittenMode: React.FC<WrittenModeProps> = ({
  deck,
  starredIds,
  onToggleStar,
  onRecordResult,
  onComplete,
}) => {
  const [index, setIndex] = useState(0);
  const [answerInput, setAnswerInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [status, setStatus] = useState<'answering' | 'correct' | 'wrong'>('answering');
  const [correctCount, setCorrectCount] = useState(0);
  const [missedCards, setMissedCards] = useState<StudyCard[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const startedAtRef = useRef<number>(Date.now());

  const currentCard = deck[index];

  useEffect(() => {
    if (status === 'answering') {
      inputRef.current?.focus();
    }
  }, [index, status]);

  const advance = useCallback(
    (nextCorrect: number, nextMissed: StudyCard[]) => {
      if (index + 1 >= deck.length) {
        onComplete({
          mode: 'written',
          totalAttempted: deck.length,
          correctCount: nextCorrect,
          accuracy: deck.length > 0 ? Math.round((nextCorrect / deck.length) * 100) : 0,
          elapsedMs: Date.now() - startedAtRef.current,
          missedCards: nextMissed,
        });
        return;
      }
      setAnswerInput('');
      setShowHint(false);
      setStatus('answering');
      setIndex((i) => i + 1);
    },
    [index, deck.length, onComplete]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard) return;

    if (status !== 'answering') {
      advance(correctCount, missedCards);
      return;
    }

    const isCorrect = evaluateWrittenAnswer(answerInput, currentCard.back);
    onRecordResult(currentCard.id, isCorrect);

    if (isCorrect) {
      setCorrectCount((c) => c + 1);
      setStatus('correct');
    } else {
      setMissedCards((prev) => [...prev, currentCard]);
      setStatus('wrong');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (status !== 'answering' && e.key === 'Enter') {
        e.preventDefault();
        advance(correctCount, missedCards);
      } else if (
        (e.key === 's' || e.key === 'S') &&
        document.activeElement !== inputRef.current &&
        currentCard
      ) {
        e.preventDefault();
        onToggleStar(currentCard.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, advance, correctCount, missedCards, currentCard, onToggleStar]);

  if (!currentCard) return null;

  const isStarred = starredIds.has(currentCard.id);
  const progressPct = Math.round(((index + 1) / deck.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span>
            문제 <strong className="text-slate-900 dark:text-slate-100">{index + 1}</strong> /{' '}
            {deck.length}
          </span>
          <span>
            정답 {correctCount} · 오답 {missedCards.length}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            정답과 정확히 일치하게 입력한 뒤 Enter를 누르세요
          </span>
          <div className="flex items-center gap-2">
            {currentCard.hint && (
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showHint ? '힌트 숨기기' : '힌트 보기'}</span>
              </button>
            )}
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

        <div className="text-center py-4 space-y-2">
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 break-words leading-snug">
            {currentCard.front}
          </p>
          {showHint && currentCard.hint && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              힌트: {currentCard.hint}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <input
            ref={inputRef}
            type="text"
            value={answerInput}
            onChange={(e) => setAnswerInput(e.target.value)}
            disabled={status !== 'answering'}
            placeholder="정확한 정답을 입력하세요..."
            aria-label="주관식 정답 입력"
            className="w-full px-4 py-3 text-base rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400 disabled:opacity-80"
          />

          {status === 'answering' && (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  onRecordResult(currentCard.id, false);
                  setMissedCards((prev) => [...prev, currentCard]);
                  setStatus('wrong');
                }}
                className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                모르겠어요
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                정답 확인 (Enter)
              </button>
            </div>
          )}

          {status === 'correct' && (
            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>⭕ 정답입니다!</span>
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  정답: {currentCard.back.trim()}
                </p>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                다음 문제 (Enter)
              </button>
            </div>
          )}

          {status === 'wrong' && (
            <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-sm font-bold text-rose-700 dark:text-rose-300">
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>오답입니다 (정확히 일치해야 정답 인정)</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400 block">
                    정확한 정답
                  </span>
                  <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {currentCard.back.trim()}
                  </span>
                </div>
                {answerInput.trim() && (
                  <p className="text-xs text-rose-700 dark:text-rose-300">
                    내 입력: {answerInput.trim()}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  다음 문제 (Enter)
                </button>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
