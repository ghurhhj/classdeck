import type { StudyCard, StudySet, SubjectTag } from '../types/study';

interface CompactSharePayload {
  t: string;
  a: string;
  s: SubjectTag;
  c: Array<
    | [string, string]
    | [string, string, string]
    | [string, string, string, string[]]
  >;
}

const VALID_SUBJECTS: ReadonlySet<string> = new Set([
  '영어',
  '한국사',
  '과학',
  '사회',
  '국어/암기',
  '기타',
]);

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64: string): string {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildShareUrl(set: StudySet): string {
  const base = `${window.location.origin}${window.location.pathname}?set=${encodeURIComponent(set.shareCode)}`;
  try {
    const payload: CompactSharePayload = {
      t: set.title,
      a: set.author,
      s: set.subject,
      c: set.cards.map((card) => {
        if (card.distractors && card.distractors.length > 0) {
          return [card.front, card.back, card.hint || '', card.distractors];
        }
        return card.hint ? [card.front, card.back, card.hint] : [card.front, card.back];
      }),
    };
    const encoded = toBase64Url(JSON.stringify(payload));
    if (encoded.length <= 7500) {
      return `${base}&d=${encoded}`;
    }
  } catch {
    // Fallback to code-only share URL
  }
  return base;
}

export function decodeSharedPayload(encoded: string, shareCode: string): StudySet | null {
  try {
    const raw = fromBase64Url(encoded);
    const parsed = JSON.parse(raw) as Partial<CompactSharePayload>;
    if (!parsed || typeof parsed.t !== 'string' || !Array.isArray(parsed.c)) {
      return null;
    }

    const cards: StudyCard[] = [];
    for (let i = 0; i < parsed.c.length; i++) {
      const tuple = parsed.c[i];
      if (!Array.isArray(tuple) || typeof tuple[0] !== 'string' || typeof tuple[1] !== 'string') {
        continue;
      }
      const front = tuple[0].trim();
      const back = tuple[1].trim();
      const hint = typeof tuple[2] === 'string' ? tuple[2].trim() : '';
      const distractors = Array.isArray(tuple[3])
        ? tuple[3].filter((d): d is string => typeof d === 'string' && d.trim().length > 0).slice(0, 4)
        : [];
      if (!front || !back) continue;
      cards.push({
        id: `shared_${shareCode}_${i}`,
        front,
        back,
        ...(hint ? { hint } : {}),
        ...(distractors.length > 0 ? { distractors } : {}),
      });
    }

    if (cards.length === 0) return null;

    const subject: SubjectTag =
      typeof parsed.s === 'string' && VALID_SUBJECTS.has(parsed.s)
        ? (parsed.s as SubjectTag)
        : '기타';

    return {
      id: `shared_${shareCode}`,
      shareCode: shareCode.toUpperCase(),
      title: parsed.t.trim().slice(0, 120) || '공유된 학습 세트',
      author: typeof parsed.a === 'string' ? parsed.a.trim().slice(0, 40) : '친구',
      subject,
      cards,
      isPublic: false,
      playCount: 0,
      likeCount: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}
