import React, { memo, useEffect, useMemo, useState } from 'react';
import { Heart, Link2, RefreshCw, Search, Copy, Play } from 'lucide-react';
import {
  HUB_SUBJECT_FILTERS,
  type HubSubjectFilter,
  type SortOrder,
  type StudySet,
} from '../types/study';

interface PublicSetCardProps {
  set: StudySet;
  isLiked: boolean;
  onStartStudy: (set: StudySet) => void;
  onCloneSet: (set: StudySet) => void;
  onCopyLink: (set: StudySet) => void;
  onToggleLike: (set: StudySet) => void;
}

const PublicSetCard = memo<PublicSetCardProps>(
  ({ set, isLiked, onStartStudy, onCloneSet, onCopyLink, onToggleLike }) => {
    return (
      <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors duration-100">
        <div className="space-y-2.5">
          {/* Unboxed metadata row with typographic separators */}
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                {set.subject}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{set.author}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{set.cards.length}문제</span>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
              #{set.shareCode}
            </span>
          </div>

          {/* Primary Title */}
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
            {set.title}
          </h3>

          {/* Preview of first 2 terms */}
          {set.cards.length > 0 && (
            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">
              {set.cards
                .slice(0, 3)
                .map((c) => c.front)
                .join(' · ')}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{set.playCount.toLocaleString()}회 학습</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleLike(set)}
                aria-label={isLiked ? '좋아요 취소' : '좋아요'}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-medium tabular-nums transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0 ${
                  isLiked
                    ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-current' : ''}`} />
                <span>{set.likeCount}</span>
              </button>
              <button
                type="button"
                onClick={() => onCopyLink(set)}
                title="공유 링크 복사"
                aria-label="공유 링크 복사"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>링크</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStartStudy(set)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>바로 학습하기</span>
            </button>
            <button
              type="button"
              onClick={() => onCloneSet(set)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>내 보관함에 복사</span>
            </button>
          </div>
        </div>
      </article>
    );
  }
);

PublicSetCard.displayName = 'PublicSetCard';

interface PublicHubProps {
  sets: StudySet[];
  isLoading: boolean;
  errorMessage: string | null;
  sortOrder: SortOrder;
  onChangeSort: (sort: SortOrder) => void;
  onRefresh: () => void;
  likedSetIds: ReadonlySet<string>;
  onStartStudy: (set: StudySet) => void;
  onCloneSet: (set: StudySet) => void;
  onCopyLink: (set: StudySet) => void;
  onToggleLike: (set: StudySet) => void;
  onGoToCreator: () => void;
}

export const PublicHub: React.FC<PublicHubProps> = ({
  sets,
  isLoading,
  errorMessage,
  sortOrder,
  onChangeSort,
  onRefresh,
  likedSetIds,
  onStartStudy,
  onCloneSet,
  onCopyLink,
  onToggleLike,
  onGoToCreator,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<HubSubjectFilter>('전체');

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim().toLowerCase());
    }, 150);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const filteredSets = useMemo(() => {
    const sorted = [...sets].sort((a, b) => {
      if (sortOrder === 'popular') {
        if (b.playCount !== a.playCount) return b.playCount - a.playCount;
        if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
        return b.createdAt - a.createdAt;
      }
      return b.createdAt - a.createdAt;
    });

    return sorted.filter((set) => {
      if (subjectFilter !== '전체' && set.subject !== subjectFilter) {
        return false;
      }
      if (!debouncedQuery) return true;

      if (
        set.title.toLowerCase().includes(debouncedQuery) ||
        set.author.toLowerCase().includes(debouncedQuery) ||
        set.subject.toLowerCase().includes(debouncedQuery) ||
        set.shareCode.toLowerCase().includes(debouncedQuery)
      ) {
        return true;
      }

      for (let i = 0; i < set.cards.length; i++) {
        const c = set.cards[i];
        if (
          c.front.toLowerCase().includes(debouncedQuery) ||
          c.back.toLowerCase().includes(debouncedQuery)
        ) {
          return true;
        }
      }
      return false;
    });
  }, [sets, sortOrder, subjectFilter, debouncedQuery]);

  return (
    <section className="space-y-6">
      {/* Hero / Page Intro */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            모두의 학습 세트
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            친구들과 선생님이 공유한 암기 세트를 검색하고 즉시 학습하거나 내 보관함으로 복사하세요.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToCreator}
          className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          새 세트 직접 만들기
        </button>
      </div>

      {/* Search & Controls Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="세트 제목, 작성자, 과목, 단어 내용으로 검색..."
              aria-label="학습 세트 검색"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => onChangeSort('newest')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-100 whitespace-nowrap cursor-pointer ${
                  sortOrder === 'newest'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                최신순
              </button>
              <button
                type="button"
                onClick={() => onChangeSort('popular')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-100 whitespace-nowrap cursor-pointer ${
                  sortOrder === 'popular'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                인기순
              </button>
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>새로고침</span>
            </button>
          </div>
        </div>

        {/* Subject filter buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {HUB_SUBJECT_FILTERS.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer ${
                subjectFilter === subj
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      {/* Status notice if API error occurred while showing cached sets */}
      {errorMessage && (
        <div className="px-4 py-3 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-3">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="font-semibold underline whitespace-nowrap cursor-pointer"
          >
            다시 시도
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && sets.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-44 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse"
            />
          ))}
        </div>
      ) : sets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-4">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            아직 등록된 학습 세트가 없습니다. 첫 번째 세트를 만들어 보세요!
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            새 세트를 만들어 전체 공개로 게시하면 모든 사용자와 즉시 공유됩니다.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onGoToCreator}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              첫 번째 세트 만들기
            </button>
          </div>
        </div>
      ) : filteredSets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            검색 조건에 맞는 학습 세트가 없습니다.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            검색어나 과목 필터를 변경하거나, 직접 새 학습 세트를 만들어 공유해 보세요.
          </p>
          <div className="pt-1 flex items-center justify-center gap-2">
            {(searchInput || subjectFilter !== '전체') && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSubjectFilter('전체');
                }}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                필터 초기화
              </button>
            )}
            <button
              type="button"
              onClick={onGoToCreator}
              className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 cursor-pointer"
            >
              새 세트 만들기
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSets.map((set) => (
            <PublicSetCard
              key={set.id}
              set={set}
              isLiked={likedSetIds.has(set.id)}
              onStartStudy={onStartStudy}
              onCloneSet={onCloneSet}
              onCopyLink={onCopyLink}
              onToggleLike={onToggleLike}
            />
          ))}
        </div>
      )}
    </section>
  );
};
