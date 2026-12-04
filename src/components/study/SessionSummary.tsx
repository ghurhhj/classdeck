import React from 'react';
import { Award, Flame, RotateCcw, Star, CheckCircle2 } from 'lucide-react';
import type { SessionResult, StudyCard } from '../../types/study';
import { formatDurationKorean } from '../../utils/studyEngine';

interface SessionSummaryProps {
  result: SessionResult;
  totalMasteredInSet: number;
  totalCardsInSet: number;
  starredIds: ReadonlySet<string>;
  onToggleStar: (cardId: string) => void;
  onRetryMissed: (missedCards: StudyCard[]) => void;
  onRetryAll: () => void;
  onBackToOverview: () => void;
}

const MODE_LABELS: Record<SessionResult['mode'], string> = {
  flashcards: '암기 카드',
  quiz: '객관식 5지선다',
  written: '주관식 타이핑',
  wrong_loop: '오답 지옥 탈출',
};

export const SessionSummary: React.FC<SessionSummaryProps> = ({
  result,
  totalMasteredInSet,
  totalCardsInSet,
  starredIds,
  onToggleStar,
  onRetryMissed,
  onRetryAll,
  onBackToOverview,
}) => {
  // Deduplicate missed cards preserving order
  const uniqueMissed: StudyCard[] = [];
  const seen = new Set<string>();
  for (const c of result.missedCards) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      uniqueMissed.push(c);
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              {MODE_LABELS[result.mode]} 완료
            </span>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              학습 결과 리포트
            </h2>
          </div>
          <div className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-semibold text-sm">
            <Award className="w-5 h-5" />
            <span>수고하셨습니다!</span>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">정답률</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {result.accuracy}%
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">소요 시간</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatDurationKorean(result.elapsedMs)}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">이번 세션 정답</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {result.correctCount}/{result.totalAttempted}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">누적 암기 완료</div>
            <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400 tabular-nums">
              {totalMasteredInSet}/{totalCardsInSet}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {uniqueMissed.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryMissed(uniqueMissed)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-4 h-4" />
              <span>틀린 문제만 바로 재도전 ({uniqueMissed.length}문제)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRetryAll}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>같은 모드로 다시 풀기</span>
          </button>
          <button
            type="button"
            onClick={onBackToOverview}
            className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            세트 전체 목록 보기
          </button>
        </div>
      </div>

      {/* Missed Cards Review List */}
      {uniqueMissed.length > 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            틀린 문제 복습 ({uniqueMissed.length}개)
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {uniqueMissed.map((card) => {
              const isStarred = starredIds.has(card.id);
              return (
                <div
                  key={card.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-4 flex-1 min-w-0">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
                      {card.front}
                    </span>
                    <span className="text-sm text-slate-600 dark:text-slate-300 break-words">
                      {card.back}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleStar(card.id)}
                    aria-label={isStarred ? '별표 해제' : '별표 체크'}
                    className={`p-1.5 rounded-md border shrink-0 cursor-pointer ${
                      isStarred
                        ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${isStarred ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-5 flex items-center gap-3 text-sm font-medium text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>이번 학습에서 틀린 문제가 하나도 없습니다! 완벽한 암기입니다.</span>
        </div>
      )}
    </div>
  );
};
