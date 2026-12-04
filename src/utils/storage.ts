import type { SetProgress, StudySet } from '../types/study';

const LIBRARY_KEY = 'classdeck_library_v1';
const PROGRESS_KEY = 'classdeck_progress_v1';
const NICKNAME_KEY = 'classdeck_nickname_v1';
const LIKED_KEY = 'classdeck_liked_v1';
const HUB_CACHE_KEY = 'classdeck_hub_cache_v2';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadLibrarySets(): StudySet[] {
  try {
    const parsed = safeParse<StudySet[]>(localStorage.getItem(LIBRARY_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLibrarySets(sets: StudySet[]): void {
  try {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(sets));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function upsertLibrarySet(set: StudySet): StudySet[] {
  const current = loadLibrarySets();
  const idx = current.findIndex((s) => s.id === set.id);
  const next = idx >= 0
    ? current.map((s, i) => (i === idx ? set : s))
    : [set, ...current];
  saveLibrarySets(next);
  return next;
}

export function removeLibrarySet(setId: string): StudySet[] {
  const current = loadLibrarySets();
  const next = current.filter((s) => s.id !== setId);
  saveLibrarySets(next);
  return next;
}

export function loadAllProgress(): Record<string, SetProgress> {
  try {
    const parsed = safeParse<Record<string, SetProgress>>(localStorage.getItem(PROGRESS_KEY), {});
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getSetProgress(setId: string): SetProgress {
  const all = loadAllProgress();
  return (
    all[setId] || {
      masteredIds: [],
      weakIds: [],
      starredIds: [],
      lastStudiedAt: 0,
    }
  );
}

export function saveSetProgress(setId: string, progress: SetProgress): Record<string, SetProgress> {
  const all = loadAllProgress();
  const next = { ...all, [setId]: progress };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadNickname(): string {
  try {
    return localStorage.getItem(NICKNAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveNickname(name: string): void {
  try {
    localStorage.setItem(NICKNAME_KEY, name.trim().slice(0, 40));
  } catch {
    // Ignore
  }
}

export function loadLikedSetIds(): string[] {
  try {
    const parsed = safeParse<string[]>(localStorage.getItem(LIKED_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLikedSetIds(ids: string[]): void {
  try {
    localStorage.setItem(LIKED_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

export function loadHubCache(): StudySet[] {
  try {
    const parsed = safeParse<StudySet[]>(localStorage.getItem(HUB_CACHE_KEY), []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHubCache(sets: StudySet[]): void {
  try {
    localStorage.setItem(HUB_CACHE_KEY, JSON.stringify(sets));
  } catch {
    // Ignore
  }
}
