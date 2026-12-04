export type SubjectTag = '영어' | '한국사' | '과학' | '사회' | '국어/암기' | '기타';

export const SUBJECT_OPTIONS: SubjectTag[] = [
  '영어',
  '한국사',
  '과학',
  '사회',
  '국어/암기',
  '기타',
];

export type HubSubjectFilter = '전체' | SubjectTag;

export const HUB_SUBJECT_FILTERS: HubSubjectFilter[] = [
  '전체',
  '영어',
  '한국사',
  '과학',
  '사회',
  '국어/암기',
  '기타',
];

export interface StudyCard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  distractors?: string[];
}

export interface StudySet {
  id: string;
  shareCode: string;
  title: string;
  author: string;
  subject: SubjectTag;
  cards: StudyCard[];
  isPublic: boolean;
  playCount: number;
  likeCount: number;
  createdAt: number;
  updatedAt: number;
  editToken?: string;
}

export interface SetProgress {
  masteredIds: string[];
  weakIds: string[];
  starredIds: string[];
  lastStudiedAt: number;
  bestAccuracy?: number;
}

export type AppTab = 'hub' | 'library' | 'creator';

export type SortOrder = 'newest' | 'popular';

export type StudyMode = 'flashcards' | 'quiz' | 'written' | 'wrong_loop';

export interface SessionResult {
  mode: StudyMode;
  totalAttempted: number;
  correctCount: number;
  accuracy: number;
  elapsedMs: number;
  missedCards: StudyCard[];
}
