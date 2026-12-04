import React, { memo, useState } from 'react';
import { Edit3, Link2, Play, Trash2, BookOpen } from 'lucide-react';
import type { SetProgress, StudySet } from '../types/study';

interface LibraryCardProps {
  set: StudySet;
  progress: SetProgress | undefined;
  onStartStudy: (set: StudySet) => void;
  onEditSet: (set: StudySet) => void;
  onDeleteSet: (setId: string) => void;
  onCopyLink: (set: StudySet) => void;
}

const LibrarySetCard = memo<LibraryCardProps>(
  ({ set, progress, onStartStudy, onEditSet, onDeleteSet, onCopyLink }) => {
    const [confirmDelete, setConfirmDelete] = useState(false);

    const total = set.cards.length;
    const validIds = new Set(set.cards.map((c) => c.id));
    const masteredCount = progress
      ? progress.masteredIds.filter((id) => validIds.has(id)).length
      : 0;
    const pct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

    return (
      <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span className="font-semibold text-blue-600 dark:text-blue-400 shrink-0">
                {set.subject}
              </span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{set.isPublic ? '전체 공개' : '나만 보기'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{total}문제</span>
            </div>
            <span className="font-mono text-xs shrink-0 tabular-nums">#{set.shareCode}</span>
          </div>

          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2">
            {set.title}
          </h3>

          {/* Mastery progress gauge */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 dark:text-slate-400">암기 숙달도</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                {masteredCount}/{total} 완료 · {pct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-500 transition-[width] duration-150"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onStartStudy(set)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors duration-100 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>이어서 학습</span>
            </button>
            <button
              type="button"
              onClick={() => onCopyLink(set)}
              title="공유 링크 복사"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>링크 복사</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onEditSet(set)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>수정</span>
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onDeleteSet(set.id)}
                  className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  삭제 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>삭제</span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }
);

LibrarySetCard.displayName = 'LibrarySetCard';

interface MyLibraryProps {
  sets: StudySet[];
  progressMap: Record<string, SetProgress>;
  onStartStudy: (set: StudySet) => void;
  onEditSet: (set: StudySet) => void;
  onDeleteSet: (setId: string) => void;
  onCopyLink: (set: StudySet) => void;
  onGoToHub: () => void;
  onGoToCreator: () => void;
}

export const MyLibrary: React.FC<MyLibraryProps> = ({
  sets,
  progressMap,
  onStartStudy,
  onEditSet,
  onDeleteSet,
  onCopyLink,
  onGoToHub,
  onGoToCreator,
}) => {
  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            내 학습 세트
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            내가 만들었거나 보관함으로 복사한 세트의 암기 숙달도와 오답 기록이 안전하게 저장됩니다.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToCreator}
          className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors duration-100 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          새 세트 만들기
        </button>
      </div>

      {sets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-500 dark:text-slate-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              보관함에 저장된 학습 세트가 아직 없습니다
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              모두의 학습 세트에서 원하는 단어를 복사하거나 새 세트를 바로 만들어 보세요.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={onGoToHub}
              className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              모두의 세트 둘러보기
            </button>
            <button
              type="button"
              onClick={onGoToCreator}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
            >
              새 세트 만들기
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sets.map((set) => (
            <LibrarySetCard
              key={set.id}
              set={set}
              progress={progressMap[set.id]}
              onStartStudy={onStartStudy}
              onEditSet={onEditSet}
              onDeleteSet={onDeleteSet}
              onCopyLink={onCopyLink}
            />
          ))}
        </div>
      )}
    </section>
  );
};
