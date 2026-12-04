import type { StudyCard } from '../types/study';

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

const TEXT_FALLBACK_DISTRACTORS = [
  '해당 없음',
  '반대 의미',
  '관련 개념 아님',
  '정의 불일치',
  '조건 불충분',
  '예외 항목',
];

function buildNumericFallbacks(correctNum: number, isInteger: boolean): string[] {
  const offsets = isInteger
    ? [1, -1, 2, -2, 3, -3, 5, 10, -5, 12, 20, -10]
    : [0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 5, 10];
  const candidates: string[] = [];
  for (const offset of offsets) {
    const val = correctNum + offset;
    const formatted = isInteger ? String(Math.round(val)) : String(Number(val.toFixed(2)));
    candidates.push(formatted);
  }
  if (correctNum !== 0) {
    const doubled = isInteger ? String(Math.round(correctNum * 2)) : String(Number((correctNum * 2).toFixed(2)));
    candidates.push(doubled);
  }
  return candidates;
}

export function generateChoices(target: StudyCard, allCards: readonly StudyCard[]): string[] {
  const correct = target.back.trim();
  const distractorSet = new Set<string>();

  // 1. Custom distractors defined on the card
  if (Array.isArray(target.distractors)) {
    for (const raw of target.distractors) {
      const text = raw.trim();
      if (text && text !== correct && !distractorSet.has(text)) {
        distractorSet.add(text);
        if (distractorSet.size === 4) break;
      }
    }
  }

  // 2. Shuffled answers from other cards in the same set
  if (distractorSet.size < 4) {
    const candidates = shuffleArray(allCards);
    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      if (candidate.id === target.id) continue;
      const text = candidate.back.trim();
      if (text && text !== correct && !distractorSet.has(text)) {
        distractorSet.add(text);
        if (distractorSet.size === 4) break;
      }
    }
  }

  // 3. Realistic fallback distractors if set has < 5 distinct cards
  if (distractorSet.size < 4) {
    const numericMatch = /^-?\d+(?:\.\d+)?$/.test(correct);
    const fallbacks = numericMatch
      ? buildNumericFallbacks(Number(correct), !correct.includes('.'))
      : TEXT_FALLBACK_DISTRACTORS;

    for (const fb of fallbacks) {
      if (fb !== correct && !distractorSet.has(fb)) {
        distractorSet.add(fb);
        if (distractorSet.size === 4) break;
      }
    }
  }

  // Final safety fill so we always return 5 choices
  let suffix = 1;
  while (distractorSet.size < 4) {
    const fallback = `${correct} (${suffix})`;
    if (!distractorSet.has(fallback)) {
      distractorSet.add(fallback);
    }
    suffix++;
  }

  return shuffleArray([correct, ...Array.from(distractorSet)]);
}

export function evaluateWrittenAnswer(userInput: string, expected: string): boolean {
  const trimmedInput = userInput.trim();
  const trimmedExpected = expected.trim();
  if (!trimmedExpected) return false;
  return trimmedInput === trimmedExpected;
}

export function parseBulkText(rawText: string): { cards: StudyCard[]; skippedLines: number } {
  const lines = rawText.split(/\r?\n/);
  const cards: StudyCard[] = [];
  let skippedLines = 0;
  const baseStamp = Date.now().toString(36);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    let parts: string[] = [];

    if (line.includes('\t')) {
      parts = line.split('\t').map((p) => p.trim());
    } else if (line.includes(' - ')) {
      const first = line.indexOf(' - ');
      const rest = line.slice(first + 3);
      const second = rest.indexOf(' - ');
      if (second >= 0) {
        parts = [line.slice(0, first).trim(), rest.slice(0, second).trim(), rest.slice(second + 3).trim()];
      } else {
        parts = [line.slice(0, first).trim(), rest.trim()];
      }
    } else if (line.includes(' / ')) {
      parts = line.split(' / ').map((p) => p.trim());
    } else if (line.includes(' : ')) {
      parts = line.split(' : ').map((p) => p.trim());
    } else if (line.includes('/')) {
      const idx = line.indexOf('/');
      parts = [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    } else if (line.includes(':')) {
      const idx = line.indexOf(':');
      parts = [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    } else if (line.includes('-')) {
      const idx = line.indexOf('-');
      parts = [line.slice(0, idx).trim(), line.slice(idx + 1).trim()];
    }

    const front = (parts[0] || '').slice(0, 500);
    const back = (parts[1] || '').slice(0, 500);
    const hint = (parts[2] || '').slice(0, 300);

    if (!front || !back) {
      skippedLines++;
      continue;
    }

    cards.push({
      id: `bulk_${baseStamp}_${i}`,
      front,
      back,
      ...(hint ? { hint } : {}),
    });
  }

  return { cards, skippedLines };
}

export function formatDurationKorean(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min === 0) return `${sec}초`;
  return `${min}분 ${sec}초`;
}

export function createCardId(): string {
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
