import React, { memo, useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  Link2,
  PenLine,
  Shuffle,
  Star,
  Layers,
  ListChecks,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { SessionResult, SetProgress, StudyCard, StudyMode, StudySet } from '../types/study';
import { shuffleArray } from '../utils/studyEngine';
import { FlashcardMode } from './study/FlashcardMode';
import { QuizMode } from './study/QuizMode';
import { WrittenMode } from './study/WrittenMode';
import { WrongLoopMode } from './study/WrongLoopMode';
import { SessionSummary } from './study/SessionSummary';

interface PreviewRowProps {
  index: number;
  card: StudyCard;
  isStarred: boolean;
  isMastered: boolean;
  isWeak: boolean;
  onToggleStar: (cardId: string) => void;
}

const PreviewCardRow = memo<PreviewRowProps>(
  ({ index, card, isStarred, isMastered, isWeak, onToggleStar }) => {
    return (
      <div className="card-row-contain py-3 px-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors duration-100">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 pt-0.5 w-7 shrink-0">
            {index + 1}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 sm:gap-6 flex-1 min-w-0">
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 break-words">
              {card.front}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-300 break-words">
              {card.back}
              {card.hint && (
                <span className="block text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                  힌트: {card.hint}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isMastered && (
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>완료</span>
            </span>
          )}
          {!isMastered && isWeak && (
            <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>오답</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => onToggleStar(card.id)}
            aria-label={isStarred ? '별표 해제' : '별표 체크'}
            className={`p-1.5 rounded-md border transition-colors duration-100 cursor-pointer ${
              isStarred
                ? 'border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400'
                : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-500'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>
    );
  }
);

PreviewCardRow.displayName = 'PreviewCardRow';

interface StudyWorkspaceProps {
  set: StudySet;
  progress: SetProgress;
  isInLibrary: boolean;
  onBack: () => void;
  onCloneToLibrary: (set: StudySet) => void;
  onCopyLink: (set: StudySet) => void;
  onUpdateProgress: (setId: string, updater: (prev: SetProgress) => SetProgress) => void;
}

const PREVIEW_PAGE_SIZE = 50;

export const StudyWorkspace: React.FC<StudyWorkspaceProps> = ({
  set,
  progress,
  isInLibrary,
  onBack,
  onCloneToLibrary,
  onCopyLink,
  onUpdateProgress,
}) => {
  const [mode, setMode] = useState<StudyMode>('flashcards');
  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [weakOnly, setWeakOnly] = useState(false);
  const [sessionSeed, setSessionSeed] = useState(1);
  const [overrideDeck, setOverrideDeck] = useState<StudyCard[] | null>(null);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);

  const [previewOpen, setPreviewOpen] = useState(true);
  const [previewSearch, setPreviewSearch] = useState('');
  const [previewPage, setPreviewPage] = useState(0);

  const starredSet = useMemo(() => new Set(progress.starredIds), [progress.starredIds]);
  const weakSet = useMemo(() => new Set(progress.weakIds), [progress.weakIds]);
  const masteredSet = useMemo(() => new Set(progress.masteredIds), [progress.masteredIds]);

  const weakAndStarredCards = useMemo(() => {
    return set.cards.filter((c) => starredSet.has(c.id) || weakSet.has(c.id));
  }, [set.cards, starredSet, weakSet]);

  // 0ms synchronous in-memory active deck computation
  const activeDeck = useMemo(() => {
    if (overrideDeck && overrideDeck.length > 0) {
      return shuffleEnabled ? shuffleArray(overrideDeck) : overrideDeck;
    }

    let base = set.cards;
    if (weakOnly && weakAndStarredCards.length > 0) {
      base = weakAndStarredCards;
    }
    return shuffleEnabled ? shuffleArray(base) : base;
    // sessionSeed forces immediate re-shuffle or restart on demand
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set.cards, weakOnly, weakAndStarredCards, shuffleEnabled, overrideDeck, sessionSeed]);

  const handleToggleStar = useCallback(
    (cardId: string) => {
      onUpdateProgress(set.id, (prev) => {
        const exists = prev.starredIds.includes(cardId);
        return {
          ...prev,
          starredIds: exists
            ? prev.starredIds.filter((id) => id !== cardId)
            : [...prev.starredIds, cardId],
        };
      });
    },
    [set.id, onUpdateProgress]
  );

  const handleRecordResult = useCallback(
    (cardId: string, isCorrect: boolean) => {
      onUpdateProgress(set.id, (prev) => {
        const masteredSetLocal = new Set(prev.masteredIds);
        const weakSetLocal = new Set(prev.weakIds);

        if (isCorrect) {
          masteredSetLocal.add(cardId);
          weakSetLocal.delete(cardId);
        } else {
          weakSetLocal.add(cardId);
          masteredSetLocal.delete(cardId);
        }

        return {
          ...prev,
          masteredIds: Array.from(masteredSetLocal),
          weakIds: Array.from(weakSetLocal),
          lastStudiedAt: Date.now(),
        };
      });
    },
    [set.id, onUpdateProgress]
  );

  const handleSelectMode = (nextMode: StudyMode) => {
    setMode(nextMode);
    setOverrideDeck(null);
    setSessionResult(null);
    setSessionSeed((s) => s + 1);
  };

  const handleToggleShuffle = () => {
    setShuffleEnabled((prev) => !prev);
    setSessionResult(null);
    setSessionSeed((s) => s + 1);
  };

  const handleToggleWeakOnly = () => {
    if (weakAndStarredCards.length === 0) return;
    setWeakOnly((prev) => !prev);
    setOverrideDeck(null);
    setSessionResult(null);
    setSessionSeed((s) => s + 1);
  };

  const handleRetryMissed = (missedCards: StudyCard[]) => {
    setOverrideDeck(missedCards);
    setMode('wrong_loop');
    setSessionResult(null);
    setSessionSeed((s) => s + 1);
  };

  const handleRetryAll = () => {
    setSessionResult(null);
    setSessionSeed((s) => s + 1);
  };

  const handleSessionComplete = (result: SessionResult) => {
    setSessionResult(result);
    onUpdateProgress(set.id, (prev) => ({
      ...prev,
      lastStudiedAt: Date.now(),
      bestAccuracy: Math.max(prev.bestAccuracy || 0, result.accuracy),
    }));
  };

  const wrongLoopTargets = useMemo(() => {
    if (overrideDeck && overrideDeck.length > 0) {
      return { cards: overrideDeck, usingFallbackAll: false };
    }
    if (weakAndStarredCards.length > 0) {
      return { cards: weakAndStarredCards, usingFallbackAll: false };
    }
    return { cards: set.cards, usingFallbackAll: true };
  }, [overrideDeck, weakAndStarredCards, set.cards]);

  // Filtered preview list for 500+ card smooth skimming
  const filteredPreviewCards = useMemo(() => {
    const q = previewSearch.trim().toLowerCase();
    if (!q) return set.cards;
    return set.cards.filter(
      (c) =>
        c.front.toLowerCase().includes(q) ||
        c.back.toLowerCase().includes(q) ||
        (c.hint && c.hint.toLowerCase().includes(q))
    );
  }, [set.cards, previewSearch]);

  const previewTotalPages = Math.max(1, Math.ceil(filteredPreviewCards.length / PREVIEW_PAGE_SIZE));
  const clampedPreviewPage = Math.min(previewPage, previewTotalPages - 1);
  const visiblePreviewCards = useMemo(() => {
    const start = clampedPreviewPage * PREVIEW_PAGE_SIZE;
    return filteredPreviewCards.slice(start, start + PREVIEW_PAGE_SIZE);
  }, [filteredPreviewCards, clampedPreviewPage]);

  const masteredCountInSet = useMemo(() => {
    const validIds = new Set(set.cards.map((c) => c.id));
    return progress.masteredIds.filter((id) => validIds.has(id)).length;
  }, [set.cards, progress.masteredIds]);

  return (
    <section className="space-y-6">
      {/* Set Overview Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>목록으로</span>
              </button>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-blue-600 dark:text-blue-400">
                {set.subject}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{set.author}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{set.cards.length}문제</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono shrink-0">#{set.shareCode}</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 truncate">
              {set.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCopyLink(set)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>링크 복사</span>
            </button>

            {!isInLibrary && (
              <button
                type="button"
                onClick={() => onCloneToLibrary(set)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>내 보관함에 복사</span>
              </button>
            )}
          </div>
        </div>

        {/* Mode Switcher + Global Study Toggles */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* 4 Study Mode Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => handleSelectMode('flashcards')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'flashcards'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>암기 카드</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('quiz')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'quiz'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>객관식 5지선다</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('written')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'written'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>주관식 타이핑</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectMode('wrong_loop')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0 ${
                mode === 'wrong_loop'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>오답 지옥 탈출</span>
            </button>
          </div>

          {/* Global Toggles: Shuffle & Weak Cards Only */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleShuffle}
              aria-pressed={shuffleEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                shuffleEnabled
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>순서 랜덤</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWeakOnly}
              disabled={weakAndStarredCards.length === 0}
              aria-pressed={weakOnly}
              title={
                weakAndStarredCards.length === 0
                  ? '별표 체크하거나 틀린 문제가 생기면 활성화됩니다'
                  : '별표·오답 카드만 집중 학습'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed ${
                weakOnly
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span className="tabular-nums">
                별표·오답만 집중 ({weakAndStarredCards.length})
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Study Stage OR Summary Report */}
      <div>
        {sessionResult ? (
          <SessionSummary
            result={sessionResult}
            totalMasteredInSet={masteredCountInSet}
            totalCardsInSet={set.cards.length}
            starredIds={starredSet}
            onToggleStar={handleToggleStar}
            onRetryMissed={handleRetryMissed}
            onRetryAll={handleRetryAll}
            onBackToOverview={() => {
              setSessionResult(null);
              setPreviewOpen(true);
            }}
          />
        ) : mode === 'flashcards' ? (
          <FlashcardMode
            key={`fc_${set.id}_${sessionSeed}`}
            deck={activeDeck}
            starredIds={starredSet}
            onToggleStar={handleToggleStar}
            onRecordResult={handleRecordResult}
            onComplete={handleSessionComplete}
            onResetDeck={() => setSessionSeed((s) => s + 1)}
          />
        ) : mode === 'quiz' ? (
          <QuizMode
            key={`qz_${set.id}_${sessionSeed}`}
            deck={activeDeck}
            allSetCards={set.cards}
            starredIds={starredSet}
            onToggleStar={handleToggleStar}
            onRecordResult={handleRecordResult}
            onComplete={handleSessionComplete}
          />
        ) : mode === 'written' ? (
          <WrittenMode
            key={`wr_${set.id}_${sessionSeed}`}
            deck={activeDeck}
            starredIds={starredSet}
            onToggleStar={handleToggleStar}
            onRecordResult={handleRecordResult}
            onComplete={handleSessionComplete}
          />
        ) : (
          <WrongLoopMode
            key={`wl_${set.id}_${sessionSeed}`}
            initialCards={wrongLoopTargets.cards}
            allSetCards={set.cards}
            starredIds={starredSet}
            usingFallbackAll={wrongLoopTargets.usingFallbackAll}
            onToggleStar={handleToggleStar}
            onRecordResult={handleRecordResult}
            onComplete={handleSessionComplete}
          />
        )}
      </div>

      {/* Card Preview Accordion / List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setPreviewOpen((o) => !o)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors duration-100 cursor-pointer"
        >
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            <span>전체 카드 미리보기 ({set.cards.length}문제)</span>
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              · 암기 완료 {masteredCountInSet} · 별표 {starredSet.size}
            </span>
          </div>
          {previewOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {previewOpen && (
          <div className="border-t border-slate-200 dark:border-slate-800">
            {set.cards.length > 15 && (
              <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <input
                  type="search"
                  value={previewSearch}
                  onChange={(e) => {
                    setPreviewSearch(e.target.value);
                    setPreviewPage(0);
                  }}
                  placeholder="이 세트 안에서 단어 검색..."
                  className="w-full sm:w-64 px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                />

                {previewTotalPages > 1 && (
                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                    <button
                      type="button"
                      disabled={clampedPreviewPage === 0}
                      onClick={() => setPreviewPage((p) => Math.max(0, p - 1))}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    >
                      이전
                    </button>
                    <span className="font-mono">
                      {clampedPreviewPage + 1} / {previewTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={clampedPreviewPage >= previewTotalPages - 1}
                      onClick={() =>
                        setPreviewPage((p) => Math.min(previewTotalPages - 1, p + 1))
                      }
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                    >
                      다음
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visiblePreviewCards.map((card, idx) => (
                <PreviewCardRow
                  key={card.id}
                  index={clampedPreviewPage * PREVIEW_PAGE_SIZE + idx}
                  card={card}
                  isStarred={starredSet.has(card.id)}
                  isMastered={masteredSet.has(card.id)}
                  isWeak={weakSet.has(card.id)}
                  onToggleStar={handleToggleStar}
                />
              ))}
              {visiblePreviewCards.length === 0 && (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                  검색어와 일치하는 카드가 없습니다.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
