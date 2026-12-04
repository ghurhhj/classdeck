import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppTab,
  SetProgress,
  SortOrder,
  StudyCard,
  StudySet,
  SubjectTag,
} from './types/study';
import {
  loadAllProgress,
  loadHubCache,
  loadLibrarySets,
  loadLikedSetIds,
  removeLibrarySet,
  saveHubCache,
  saveLikedSetIds,
  saveSetProgress,
  upsertLibrarySet,
} from './utils/storage';
import { buildShareUrl, decodeSharedPayload } from './utils/shareCodec';
import { Header } from './components/Header';
import { PublicHub } from './components/PublicHub';
import { MyLibrary } from './components/MyLibrary';
import { SetCreator } from './components/SetCreator';
import { StudyWorkspace } from './components/StudyWorkspace';
import { ShortcutFooter } from './components/ShortcutFooter';

interface ToastState {
  id: number;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('hub');
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  // Public Hub state
  const [publicSets, setPublicSets] = useState<StudySet[]>(() => loadHubCache());
  const [hubLoading, setHubLoading] = useState(false);
  const [hubError, setHubError] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const hasFetchedHubOnMount = useRef(false);

  // My Library & Progress state
  const [librarySets, setLibrarySets] = useState<StudySet[]>(() => loadLibrarySets());
  const [progressMap, setProgressMap] = useState<Record<string, SetProgress>>(() =>
    loadAllProgress()
  );
  const [likedIds, setLikedIds] = useState<string[]>(() => loadLikedSetIds());

  // Active Study / Edit state
  const [activeStudySet, setActiveStudySet] = useState<StudySet | null>(null);
  const [editingSet, setEditingSet] = useState<StudySet | null>(null);
  const [isJoiningCode, setIsJoiningCode] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastState['tone'] = 'info') => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), message, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, 2800);
    },
    []
  );

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem('classdeck_theme', next ? 'dark' : 'light');
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  // Fetch public sets ONLY on Public Hub mount or explicit Refresh click (zero background polling)
  const fetchPublicSets = useCallback(async (sort: SortOrder) => {
    setHubLoading(true);
    setHubError(null);
    try {
      const res = await fetch(`/api/sets?sort=${encodeURIComponent(sort)}`);
      if (!res.ok) {
        throw new Error('서버 응답 오류');
      }
      const data = (await res.json()) as { sets?: StudySet[] };
      if (Array.isArray(data.sets)) {
        setPublicSets(data.sets);
        saveHubCache(data.sets);
      }
    } catch {
      setHubError('서버와 연결하지 못해 저장된 세트를 표시 중입니다.');
    } finally {
      setHubLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'hub' && !activeStudySet && !hasFetchedHubOnMount.current) {
      hasFetchedHubOnMount.current = true;
      fetchPublicSets(sortOrder);
    }
  }, [activeTab, activeStudySet, fetchPublicSets, sortOrder]);

  // Open shared set immediately via ?set=CODE (& optional &d=payload)
  const openSetByCode = useCallback(
    async (rawCode: string, payloadParam?: string | null) => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return;

      // 1. Check inline URL payload first (instant 0ms, supports private sets!)
      if (payloadParam) {
        const decoded = decodeSharedPayload(payloadParam, code);
        if (decoded) {
          setActiveStudySet(decoded);
          showToast(`공유 세트 "${decoded.title}"을(를) 열었습니다.`, 'success');
          return;
        }
      }

      // 2. Check in-memory library & public sets
      const localMatch =
        librarySets.find((s) => s.shareCode.toUpperCase() === code) ||
        publicSets.find((s) => s.shareCode.toUpperCase() === code);

      if (localMatch) {
        setActiveStudySet(localMatch);
        return;
      }

      // 3. Query /api/sets?code=CODE
      setIsJoiningCode(true);
      try {
        const res = await fetch(`/api/sets?code=${encodeURIComponent(code)}`);
        if (!res.ok) {
          showToast(`공유 코드 "${code}"에 해당하는 세트를 찾지 못했습니다.`, 'error');
          return;
        }
        const data = (await res.json()) as { set?: StudySet };
        if (data.set) {
          setActiveStudySet(data.set);
          showToast(`"${data.set.title}" 세트로 이동했습니다.`, 'success');
        }
      } catch {
        showToast('공유 세트를 불러오는 중 연결 오류가 발생했습니다.', 'error');
      } finally {
        setIsJoiningCode(false);
      }
    },
    [librarySets, publicSets, showToast]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const setCode = params.get('set');
    const dataPayload = params.get('d');
    if (setCode) {
      openSetByCode(setCode, dataPayload);
    }
    // Run only once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleStartStudy = useCallback((set: StudySet) => {
    setActiveStudySet(set);
    window.scrollTo({ top: 0, behavior: 'auto' });

    // Non-blocking fire-and-forget play counter increment
    if (set.isPublic) {
      fetch('/api/sets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'incrementPlay',
          id: set.id,
          shareCode: set.shareCode,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { playCount?: number } | null) => {
          if (data && typeof data.playCount === 'number') {
            setPublicSets((prev) =>
              prev.map((item) =>
                item.id === set.id ? { ...item, playCount: data.playCount! } : item
              )
            );
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleCopyLink = useCallback(
    async (set: StudySet) => {
      const url = buildShareUrl(set);
      try {
        await navigator.clipboard.writeText(url);
        showToast(`링크 복사 완료! (코드: ${set.shareCode})`, 'success');
      } catch {
        showToast(`공유 코드: ${set.shareCode}`, 'info');
      }
    },
    [showToast]
  );

  const handleCloneSet = useCallback(
    (set: StudySet) => {
      const cloned: StudySet = {
        ...set,
        id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        title: `${set.title} (사본)`,
        isPublic: false,
        playCount: 0,
        likeCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        cards: set.cards.map((c, i) => ({ ...c, id: `${c.id}_c${i}` })),
      };
      const updated = upsertLibrarySet(cloned);
      setLibrarySets(updated);
      showToast('내 학습 세트 보관함에 복사했습니다.', 'success');
    },
    [showToast]
  );

  const handleToggleLike = useCallback(
    async (set: StudySet) => {
      const alreadyLiked = likedIds.includes(set.id);
      const delta = alreadyLiked ? -1 : 1;

      const nextLikedIds = alreadyLiked
        ? likedIds.filter((id) => id !== set.id)
        : [...likedIds, set.id];
      setLikedIds(nextLikedIds);
      saveLikedSetIds(nextLikedIds);

      // Optimistic update
      setPublicSets((prev) =>
        prev.map((item) =>
          item.id === set.id
            ? { ...item, likeCount: Math.max(0, item.likeCount + delta) }
            : item
        )
      );

      try {
        const res = await fetch('/api/sets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'like',
            id: set.id,
            shareCode: set.shareCode,
            delta,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { likeCount?: number };
          if (typeof data.likeCount === 'number') {
            setPublicSets((prev) =>
              prev.map((item) =>
                item.id === set.id ? { ...item, likeCount: data.likeCount! } : item
              )
            );
          }
        }
      } catch {
        // Keep optimistic state seamlessly
      }
    },
    [likedIds]
  );

  const handleSaveSet = useCallback(
    async (payload: {
      existingId?: string;
      existingShareCode?: string;
      editToken?: string;
      title: string;
      author: string;
      subject: SubjectTag;
      isPublic: boolean;
      cards: StudyCard[];
    }): Promise<StudySet | null> => {
      const now = Date.now();
      let savedSet: StudySet = {
        id:
          payload.existingId ||
          `local_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        shareCode:
          payload.existingShareCode ||
          Math.random().toString(36).substring(2, 8).toUpperCase(),
        title: payload.title,
        author: payload.author,
        subject: payload.subject,
        isPublic: payload.isPublic,
        cards: payload.cards,
        playCount: 0,
        likeCount: 0,
        createdAt: now,
        updatedAt: now,
        editToken: payload.editToken,
      };

      if (payload.isPublic) {
        try {
          const res = await fetch('/api/sets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'publish',
              id: payload.existingId,
              editToken: payload.editToken,
              title: payload.title,
              author: payload.author,
              subject: payload.subject,
              isPublic: true,
              cards: payload.cards,
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              set?: StudySet;
              editToken?: string;
            };
            if (data.set) {
              savedSet = {
                ...data.set,
                editToken: data.editToken || payload.editToken,
              };
              setPublicSets((prev) => {
                const exists = prev.some((s) => s.id === savedSet.id);
                const next = exists
                  ? prev.map((s) => (s.id === savedSet.id ? savedSet : s))
                  : [savedSet, ...prev];
                saveHubCache(next);
                return next;
              });
            }
          }
        } catch {
          showToast('서버 연결이 불안정해 내 보관함에 우선 저장했습니다.', 'info');
        }
      }

      const nextLibrary = upsertLibrarySet(savedSet);
      setLibrarySets(nextLibrary);
      setEditingSet(null);
      showToast(
        payload.isPublic
          ? `게시 완료! 공유 코드: ${savedSet.shareCode}`
          : '내 학습 세트에 저장했습니다.',
        'success'
      );
      return savedSet;
    },
    [showToast]
  );

  const handleDeleteLibrarySet = useCallback(
    (setId: string) => {
      const next = removeLibrarySet(setId);
      setLibrarySets(next);
      showToast('학습 세트를 삭제했습니다.', 'info');
    },
    [showToast]
  );

  const handleUpdateProgress = useCallback(
    (setId: string, updater: (prev: SetProgress) => SetProgress) => {
      setProgressMap((prevMap) => {
        const current = prevMap[setId] || {
          masteredIds: [],
          weakIds: [],
          starredIds: [],
          lastStudiedAt: 0,
        };
        const updated = updater(current);
        return saveSetProgress(setId, updated);
      });
    },
    []
  );

  const likedSetIdSet = useMemo(() => new Set(likedIds), [likedIds]);
  const libraryIdSet = useMemo(() => new Set(librarySets.map((s) => s.id)), [librarySets]);

  const activeProgress: SetProgress = useMemo(() => {
    if (!activeStudySet) {
      return { masteredIds: [], weakIds: [], starredIds: [], lastStudiedAt: 0 };
    }
    return (
      progressMap[activeStudySet.id] || {
        masteredIds: [],
        weakIds: [],
        starredIds: [],
        lastStudiedAt: 0,
      }
    );
  }, [activeStudySet, progressMap]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveStudySet(null);
          if (tab !== 'creator') setEditingSet(null);
          setActiveTab(tab);
        }}
        onJoinByCode={(code) => openSetByCode(code)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        isJoiningCode={isJoiningCode}
        isStudying={Boolean(activeStudySet)}
        libraryCount={librarySets.length}
      />

      {/* Toast Notice */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 right-4 z-40 max-w-sm px-4 py-2.5 rounded-lg border text-xs font-semibold bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
        >
          <span
            className={
              toast.tone === 'success'
                ? 'text-emerald-600 dark:text-emerald-400'
                : toast.tone === 'error'
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-blue-600 dark:text-blue-400'
            }
          >
            {toast.message}
          </span>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeStudySet ? (
          <StudyWorkspace
            set={activeStudySet}
            progress={activeProgress}
            isInLibrary={libraryIdSet.has(activeStudySet.id)}
            onBack={() => setActiveStudySet(null)}
            onCloneToLibrary={handleCloneSet}
            onCopyLink={handleCopyLink}
            onUpdateProgress={handleUpdateProgress}
          />
        ) : activeTab === 'hub' ? (
          <PublicHub
            sets={publicSets}
            isLoading={hubLoading}
            errorMessage={hubError}
            sortOrder={sortOrder}
            onChangeSort={setSortOrder}
            onRefresh={() => fetchPublicSets(sortOrder)}
            likedSetIds={likedSetIdSet}
            onStartStudy={handleStartStudy}
            onCloneSet={handleCloneSet}
            onCopyLink={handleCopyLink}
            onToggleLike={handleToggleLike}
            onGoToCreator={() => {
              setEditingSet(null);
              setActiveTab('creator');
            }}
          />
        ) : activeTab === 'library' ? (
          <MyLibrary
            sets={librarySets}
            progressMap={progressMap}
            onStartStudy={handleStartStudy}
            onEditSet={(set) => {
              setEditingSet(set);
              setActiveTab('creator');
            }}
            onDeleteSet={handleDeleteLibrarySet}
            onCopyLink={handleCopyLink}
            onGoToHub={() => setActiveTab('hub')}
            onGoToCreator={() => {
              setEditingSet(null);
              setActiveTab('creator');
            }}
          />
        ) : (
          <SetCreator
            key={editingSet ? editingSet.id : 'new-set'}
            editingSet={editingSet}
            onCancelEdit={() => {
              setEditingSet(null);
              setActiveTab('library');
            }}
            onSaveSet={handleSaveSet}
            onStartStudy={handleStartStudy}
            onCopyLink={handleCopyLink}
          />
        )}
      </main>

      <ShortcutFooter />
    </div>
  );
}
