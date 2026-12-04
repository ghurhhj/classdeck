import React, { memo, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Link2,
  Lock,
  Play,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  SUBJECT_OPTIONS,
  type StudyCard,
  type StudySet,
  type SubjectTag,
} from '../types/study';
import { createCardId, parseBulkText } from '../utils/studyEngine';
import { loadNickname, saveNickname } from '../utils/storage';

interface CardEditorRowProps {
  index: number;
  card: StudyCard;
  onChange: (id: string, field: 'front' | 'back' | 'hint', value: string) => void;
  onChangeDistractors: (id: string, distractors: string[]) => void;
  onRemove: (id: string) => void;
  onEnterNext: (index: number) => void;
  registerFrontRef: (id: string, el: HTMLInputElement | null) => void;
}

const CardEditorRow = memo<CardEditorRowProps>(
  ({ index, card, onChange, onChangeDistractors, onRemove, onEnterNext, registerFrontRef }) => {
    const [distractorsRaw, setDistractorsRaw] = useState(
      () => card.distractors?.join(', ') || ''
    );

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onEnterNext(index);
      }
    };

    const handleDistractorsInput = (val: string) => {
      setDistractorsRaw(val);
      const parsed = val
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .slice(0, 4);
      onChangeDistractors(card.id, parsed);
    };

    return (
      <div className="card-row-contain p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
        <div className="grid grid-cols-1 md:grid-cols-[40px_1fr_1fr_1fr_36px] gap-2 items-center">
          <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 md:text-center">
            {index + 1}
          </span>

          <input
            ref={(el) => registerFrontRef(card.id, el)}
            type="text"
            value={card.front}
            onChange={(e) => onChange(card.id, 'front', e.target.value)}
            placeholder="문제 (앞면)"
            aria-label={`${index + 1}번 문제 앞면`}
            className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
          />

          <input
            type="text"
            value={card.back}
            onChange={(e) => onChange(card.id, 'back', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="정답 (뒷면) · Enter로 다음 추가"
            aria-label={`${index + 1}번 정답 뒷면`}
            className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
          />

          <input
            type="text"
            value={card.hint || ''}
            onChange={(e) => onChange(card.id, 'hint', e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="선택 힌트 (예: 어원/연상법)"
            aria-label={`${index + 1}번 선택 힌트`}
            className="w-full px-3 py-2 text-sm rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
          />

          <button
            type="button"
            onClick={() => onRemove(card.id)}
            aria-label={`${index + 1}번 카드 삭제`}
            className="p-2 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors duration-100 cursor-pointer justify-self-end md:justify-self-center"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="md:pl-12 md:pr-11">
          <input
            type="text"
            value={distractorsRaw}
            onChange={(e) => handleDistractorsInput(e.target.value)}
            placeholder="5지선다 커스텀 오답 보기 (쉼표로 구분, 최대 4개 · 비워두면 자동 생성)"
            aria-label={`${index + 1}번 커스텀 오답 보기`}
            className="w-full px-3 py-1.5 text-xs rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
          />
        </div>
      </div>
    );
  }
);

CardEditorRow.displayName = 'CardEditorRow';

interface SetCreatorProps {
  editingSet: StudySet | null;
  onCancelEdit: () => void;
  onSaveSet: (payload: {
    existingId?: string;
    existingShareCode?: string;
    editToken?: string;
    title: string;
    author: string;
    subject: SubjectTag;
    isPublic: boolean;
    cards: StudyCard[];
  }) => Promise<StudySet | null>;
  onStartStudy: (set: StudySet) => void;
  onCopyLink: (set: StudySet) => void;
}

const EDITOR_PAGE_SIZE = 60;

export const SetCreator: React.FC<SetCreatorProps> = ({
  editingSet,
  onCancelEdit,
  onSaveSet,
  onStartStudy,
  onCopyLink,
}) => {
  const [author, setAuthor] = useState(() => editingSet?.author || loadNickname() || '');
  const [title, setTitle] = useState(() => editingSet?.title || '');
  const [subject, setSubject] = useState<SubjectTag>(() => editingSet?.subject || '영어');
  const [isPublic, setIsPublic] = useState(() =>
    editingSet ? editingSet.isPublic : true
  );
  const [cards, setCards] = useState<StudyCard[]>(() =>
    editingSet && editingSet.cards.length > 0
      ? editingSet.cards
      : [
          { id: createCardId(), front: '', back: '' },
          { id: createCardId(), front: '', back: '' },
          { id: createCardId(), front: '', back: '' },
        ]
  );

  const [bulkText, setBulkText] = useState('');
  const [editorPage, setEditorPage] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<StudySet | null>(null);

  const frontRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const registerFrontRef = (id: string, el: HTMLInputElement | null) => {
    if (el) {
      frontRefs.current.set(id, el);
    } else {
      frontRefs.current.delete(id);
    }
  };

  const bulkPreview = useMemo(() => parseBulkText(bulkText), [bulkText]);

  const validCardCount = useMemo(
    () => cards.filter((c) => c.front.trim() && c.back.trim()).length,
    [cards]
  );

  const totalPages = Math.max(1, Math.ceil(cards.length / EDITOR_PAGE_SIZE));
  const clampedPage = Math.min(editorPage, totalPages - 1);
  const visibleCards = useMemo(() => {
    const start = clampedPage * EDITOR_PAGE_SIZE;
    return cards.slice(start, start + EDITOR_PAGE_SIZE);
  }, [cards, clampedPage]);

  const handleBulkImport = () => {
    if (bulkPreview.cards.length === 0) return;
    setCards((prev) => {
      const nonEmpty = prev.filter((c) => c.front.trim() || c.back.trim() || c.hint?.trim());
      return [...nonEmpty, ...bulkPreview.cards];
    });
    setBulkText('');
    setFormError(null);
  };

  const handleCardChange = (id: string, field: 'front' | 'back' | 'hint', value: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleDistractorsChange = (id: string, distractors: string[]) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, distractors: distractors.length > 0 ? distractors : undefined }
          : c
      )
    );
  };

  const handleRemoveCard = (id: string) => {
    setCards((prev) => {
      if (prev.length <= 1) {
        return [{ id: createCardId(), front: '', back: '' }];
      }
      return prev.filter((c) => c.id !== id);
    });
  };

  const appendCardAndFocus = () => {
    const newId = createCardId();
    setCards((prev) => {
      const next = [...prev, { id: newId, front: '', back: '' }];
      const nextLastPage = Math.max(0, Math.ceil(next.length / EDITOR_PAGE_SIZE) - 1);
      setEditorPage(nextLastPage);
      return next;
    });
    window.requestAnimationFrame(() => {
      frontRefs.current.get(newId)?.focus();
    });
  };

  const handleEnterNext = (globalIndex: number) => {
    if (globalIndex === cards.length - 1) {
      appendCardAndFocus();
    } else {
      const nextCard = cards[globalIndex + 1];
      if (nextCard) {
        const targetPage = Math.floor((globalIndex + 1) / EDITOR_PAGE_SIZE);
        if (targetPage !== clampedPage) {
          setEditorPage(targetPage);
          window.requestAnimationFrame(() => {
            frontRefs.current.get(nextCard.id)?.focus();
          });
        } else {
          frontRefs.current.get(nextCard.id)?.focus();
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim() || '익명 학습자';
    const cleanedCards = cards
      .map((c) => {
        const back = c.back.trim();
        const distractors = (c.distractors || [])
          .map((d) => d.trim())
          .filter((d) => d.length > 0 && d !== back)
          .slice(0, 4);
        return {
          id: c.id,
          front: c.front.trim(),
          back,
          ...(c.hint?.trim() ? { hint: c.hint.trim() } : {}),
          ...(distractors.length > 0 ? { distractors } : {}),
        };
      })
      .filter((c) => c.front && c.back);

    if (!trimmedTitle) {
      setFormError('세트 제목을 입력해 주세요.');
      return;
    }

    if (cleanedCards.length === 0) {
      setFormError('문제(앞면)와 정답(뒷면)이 모두 입력된 카드를 최소 1개 이상 추가해 주세요.');
      return;
    }

    saveNickname(trimmedAuthor);
    setIsSaving(true);
    try {
      const result = await onSaveSet({
        existingId: editingSet?.id,
        existingShareCode: editingSet?.shareCode,
        editToken: editingSet?.editToken,
        title: trimmedTitle,
        author: trimmedAuthor,
        subject,
        isPublic,
        cards: cleanedCards,
      });
      if (result) {
        setSavedResult(result);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {editingSet ? '학습 세트 수정' : '새 학습 세트 만들기'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            단어장을 빠르게 입력하거나 엑셀·메모장 목록을 붙여넣어 바로 친구들과 공유하세요.
          </p>
        </div>
        {editingSet && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            수정 취소
          </button>
        )}
      </div>

      {/* Publish Success Banner */}
      {savedResult && (
        <div className="p-5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-bold text-sm">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                {savedResult.isPublic
                  ? '모두의 학습 세트에 게시 및 내 보관함 저장 완료!'
                  : '내 보관함에 비공개 저장 완료!'}
              </span>
            </div>
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              공유 코드{' '}
              <span className="font-mono font-bold text-sm px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800">
                {savedResult.shareCode}
              </span>{' '}
              · 링크를 복사해 친구에게 바로 공유할 수 있습니다.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onCopyLink(savedResult)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>링크 복사</span>
            </button>
            <button
              type="button"
              onClick={() => onStartStudy(savedResult)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>바로 학습하기</span>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="set-title"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                세트 제목
              </label>
              <input
                id="set-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="예: 중간고사 영어 3과 필수 어휘"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
              />
            </div>

            <div>
              <label
                htmlFor="set-author"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
              >
                작성자 닉네임
              </label>
              <input
                id="set-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                maxLength={40}
                placeholder="예: 2학년 3반 김민수"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 mr-1">
                과목
              </span>
              {SUBJECT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSubject(opt)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                    subject === opt
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                  isPublic
                    ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>전체 공개</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                  !isPublic
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>나만 보기</span>
              </button>
            </div>
          </div>
        </div>

        {/* 1-Second Bulk Import Panel */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500 shrink-0" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                1초 일괄 붙여넣기
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              구분자: <code className="font-mono">-</code>, <code className="font-mono">/</code>,{' '}
              <code className="font-mono">:</code> 또는 <code className="font-mono">Tab</code> 지원
            </span>
          </div>

          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder={
              '한 줄에 한 문제씩 붙여넣으세요 (10~200줄도 즉시 인식됩니다):\n광합성 - 빛에너지를 이용해 포도당을 합성하는 과정\ninvestigate / 조사하다, 연구하다 / 어원: in + vestige\n갑오개혁 : 1894년 신분제·과거제 폐지'
            }
            className="w-full p-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 dark:focus:border-blue-400 font-sans leading-relaxed"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              인식된 문제:{' '}
              <strong className="text-blue-600 dark:text-blue-400">
                {bulkPreview.cards.length}개
              </strong>
              {bulkPreview.skippedLines > 0 && (
                <span className="ml-2 text-amber-600 dark:text-amber-400">
                  (구분자 없는 {bulkPreview.skippedLines}줄 제외)
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleBulkImport}
              disabled={bulkPreview.cards.length === 0}
              className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-slate-200 disabled:opacity-40 transition-colors duration-100 cursor-pointer whitespace-nowrap"
            >
              일괄 추가하기
            </button>
          </div>
        </div>

        {/* Manual Card List Editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              카드 목록 ({validCardCount}문제 완성 / 총 {cards.length}줄)
            </h2>
            <button
              type="button"
              onClick={appendCardAndFocus}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>카드 한 줄 추가</span>
            </button>
          </div>

          {/* Pagination bar for 60+ cards */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              <span>
                {clampedPage * EDITOR_PAGE_SIZE + 1}~
                {Math.min((clampedPage + 1) * EDITOR_PAGE_SIZE, cards.length)}번 카드 표시 중
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={clampedPage === 0}
                  onClick={() => setEditorPage((p) => Math.max(0, p - 1))}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  이전
                </button>
                <span className="font-mono px-1">
                  {clampedPage + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={clampedPage >= totalPages - 1}
                  onClick={() => setEditorPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
                >
                  다음
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            {visibleCards.map((card, idx) => (
              <CardEditorRow
                key={card.id}
                index={clampedPage * EDITOR_PAGE_SIZE + idx}
                card={card}
                onChange={handleCardChange}
                onChangeDistractors={handleDistractorsChange}
                onRemove={handleRemoveCard}
                onEnterNext={handleEnterNext}
                registerFrontRef={registerFrontRef}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={appendCardAndFocus}
            className="w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors duration-100 cursor-pointer"
          >
            + 새 카드 추가하기
          </button>
        </div>

        {formError && (
          <div className="px-4 py-3 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs font-medium text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors duration-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isSaving
              ? '저장 중...'
              : editingSet
              ? '수정 내용 저장하기'
              : isPublic
              ? '전체 공개로 게시하기'
              : '내 보관함에 저장하기'}
          </button>
        </div>
      </form>
    </section>
  );
};
