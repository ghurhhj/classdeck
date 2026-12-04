import crypto from 'node:crypto';

export interface ApiRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

export interface ApiResponse {
  status: (code: number) => ApiResponse;
  json: (data: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (data?: string) => void;
}

export type SubjectTag = '영어' | '한국사' | '과학' | '사회' | '국어/암기' | '기타';

export interface StoredStudyCard {
  id: string;
  front: string;
  back: string;
  hint?: string;
  distractors?: string[];
}

export interface StoredStudySet {
  id: string;
  shareCode: string;
  title: string;
  author: string;
  subject: SubjectTag;
  cards: StoredStudyCard[];
  isPublic: boolean;
  playCount: number;
  likeCount: number;
  createdAt: number;
  updatedAt: number;
  editTokenHash?: string;
}

const ALLOWED_SUBJECTS: ReadonlySet<string> = new Set([
  '영어',
  '한국사',
  '과학',
  '사회',
  '국어/암기',
  '기타',
]);

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KV_KEY = 'classdeck:public_sets:v2';
const MAX_CARDS_PER_SET = 2000;

declare global {
  var __classdeckPublicSets: Map<string, StoredStudySet> | undefined;
}

function getMemoryStore(): Map<string, StoredStudySet> {
  if (!globalThis.__classdeckPublicSets) {
    globalThis.__classdeckPublicSets = new Map<string, StoredStudySet>();
  }
  return globalThis.__classdeckPublicSets;
}

function getKvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    return { url: url.replace(/\/+$/, ''), token };
  }
  return null;
}

async function kvGetAllSets(): Promise<StoredStudySet[] | null> {
  const kv = getKvConfig();
  if (!kv) return null;
  try {
    const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${kv.token}` },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (!data.result) {
      return [];
    }
    const parsed = JSON.parse(data.result);
    if (Array.isArray(parsed)) {
      return parsed as StoredStudySet[];
    }
    return null;
  } catch {
    return null;
  }
}

async function kvSaveAllSets(sets: StoredStudySet[]): Promise<boolean> {
  const kv = getKvConfig();
  if (!kv) return false;
  try {
    const res = await fetch(`${kv.url}/set/${encodeURIComponent(KV_KEY)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kv.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(sets)),
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function loadAllSets(): Promise<{ sets: StoredStudySet[]; source: 'kv' | 'memory' }> {
  const kvSets = await kvGetAllSets();
  if (kvSets) {
    const mem = getMemoryStore();
    for (const s of kvSets) {
      mem.set(s.id, s);
    }
    return { sets: kvSets, source: 'kv' };
  }
  return { sets: Array.from(getMemoryStore().values()), source: 'memory' };
}

async function persistSet(set: StoredStudySet, allSets: StoredStudySet[], usingKv: boolean): Promise<void> {
  const mem = getMemoryStore();
  mem.set(set.id, set);

  if (usingKv) {
    const idx = allSets.findIndex((s) => s.id === set.id);
    const updated = idx >= 0
      ? allSets.map((s, i) => (i === idx ? set : s))
      : [set, ...allSets];
    await kvSaveAllSets(updated);
  }
}

function generateShareCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 24; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function sanitizePublicSet(set: StoredStudySet): Omit<StoredStudySet, 'editTokenHash'> {
  const { editTokenHash: _removed, ...rest } = set;
  return rest;
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');

  const method = (req.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (method === 'GET') {
    const { sets, source } = await loadAllSets();
    const rawCode = req.query?.code;
    const codeParam = Array.isArray(rawCode) ? rawCode[0] : rawCode;

    if (codeParam && typeof codeParam === 'string') {
      const normalizedCode = codeParam.trim().toUpperCase();
      const found = sets.find((s) => s.shareCode.toUpperCase() === normalizedCode);
      if (!found) {
        res.status(404).json({ error: '해당 공유 코드의 세트를 찾을 수 없습니다.' });
        return;
      }
      res.status(200).json({ set: sanitizePublicSet(found), source });
      return;
    }

    const rawSort = req.query?.sort;
    const sortParam = Array.isArray(rawSort) ? rawSort[0] : rawSort;
    const publicSets = sets.filter((s) => s.isPublic !== false);

    publicSets.sort((a, b) => {
      if (sortParam === 'popular') {
        if (b.playCount !== a.playCount) return b.playCount - a.playCount;
        if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
        return b.createdAt - a.createdAt;
      }
      return b.createdAt - a.createdAt;
    });

    res.status(200).json({
      sets: publicSets.map(sanitizePublicSet),
      source,
    });
    return;
  }

  if (method === 'POST') {
    let body: Record<string, unknown> = {};
    if (typeof req.body === 'string') {
      try {
        body = JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        res.status(400).json({ error: '올바른 JSON 형식이 아닙니다.' });
        return;
      }
    } else if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      body = req.body as Record<string, unknown>;
    }

    const action = cleanString(body.action, 32);
    const { sets, source } = await loadAllSets();
    const usingKv = source === 'kv';

    if (action === 'publish') {
      const title = cleanString(body.title, 120);
      const author = cleanString(body.author, 40) || '익명 학습자';
      const subjectRaw = cleanString(body.subject, 24);
      const subject: SubjectTag = ALLOWED_SUBJECTS.has(subjectRaw)
        ? (subjectRaw as SubjectTag)
        : '기타';

      if (!title) {
        res.status(400).json({ error: '세트 제목을 입력해 주세요.' });
        return;
      }

      if (!Array.isArray(body.cards) || body.cards.length === 0) {
        res.status(400).json({ error: '최소 1개 이상의 카드를 추가해 주세요.' });
        return;
      }

      if (body.cards.length > MAX_CARDS_PER_SET) {
        res.status(400).json({ error: `한 세트당 최대 ${MAX_CARDS_PER_SET}개까지 등록할 수 있습니다.` });
        return;
      }

      const sanitizedCards: StoredStudyCard[] = [];
      for (let i = 0; i < body.cards.length; i++) {
        const rawCard = body.cards[i];
        if (!rawCard || typeof rawCard !== 'object') continue;
        const c = rawCard as Record<string, unknown>;
        const front = cleanString(c.front, 500);
        const back = cleanString(c.back, 500);
        const hint = cleanString(c.hint, 300);
        const rawDistractors = Array.isArray(c.distractors) ? c.distractors : [];
        const distractors = rawDistractors
          .map((d) => cleanString(d, 200))
          .filter((d) => d.length > 0 && d !== back)
          .slice(0, 4);
        if (!front || !back) continue;
        sanitizedCards.push({
          id: cleanString(c.id, 64) || `c_${crypto.randomBytes(6).toString('hex')}`,
          front,
          back,
          ...(hint ? { hint } : {}),
          ...(distractors.length > 0 ? { distractors } : {}),
        });
      }

      if (sanitizedCards.length === 0) {
        res.status(400).json({ error: '앞면(문제)과 뒷면(정답)이 모두 입력된 카드가 없습니다.' });
        return;
      }

      const requestedId = cleanString(body.id, 64);
      const editToken = cleanString(body.editToken, 128);
      const existing = requestedId ? sets.find((s) => s.id === requestedId) : undefined;
      const canUpdateExisting = Boolean(
        existing &&
          existing.editTokenHash &&
          editToken &&
          existing.editTokenHash === hashToken(editToken)
      );

      const now = Date.now();
      const existingCodes = new Set(sets.map((s) => s.shareCode.toUpperCase()));

      if (canUpdateExisting && existing) {
        const updatedSet: StoredStudySet = {
          ...existing,
          title,
          author,
          subject,
          cards: sanitizedCards,
          isPublic: body.isPublic !== false,
          updatedAt: now,
        };
        await persistSet(updatedSet, sets, usingKv);
        res.status(200).json({
          set: sanitizePublicSet(updatedSet),
          shareCode: updatedSet.shareCode,
          source,
        });
        return;
      }

      const newId = `set_${crypto.randomBytes(6).toString('hex')}`;
      const newShareCode = generateShareCode(existingCodes);
      const newEditToken = editToken || crypto.randomBytes(16).toString('hex');

      const newSet: StoredStudySet = {
        id: newId,
        shareCode: newShareCode,
        title,
        author,
        subject,
        cards: sanitizedCards,
        isPublic: body.isPublic !== false,
        playCount: 0,
        likeCount: 0,
        createdAt: now,
        updatedAt: now,
        editTokenHash: hashToken(newEditToken),
      };

      await persistSet(newSet, sets, usingKv);
      res.status(201).json({
        set: sanitizePublicSet(newSet),
        shareCode: newSet.shareCode,
        editToken: newEditToken,
        source,
      });
      return;
    }

    if (action === 'incrementPlay') {
      const targetId = cleanString(body.id, 64);
      const targetCode = cleanString(body.shareCode, 16).toUpperCase();
      const found = sets.find(
        (s) => (targetId && s.id === targetId) || (targetCode && s.shareCode.toUpperCase() === targetCode)
      );
      if (!found) {
        res.status(404).json({ error: '세트를 찾을 수 없습니다.' });
        return;
      }
      const updated: StoredStudySet = {
        ...found,
        playCount: (found.playCount || 0) + 1,
      };
      await persistSet(updated, sets, usingKv);
      res.status(200).json({ playCount: updated.playCount, source });
      return;
    }

    if (action === 'like') {
      const targetId = cleanString(body.id, 64);
      const targetCode = cleanString(body.shareCode, 16).toUpperCase();
      const delta = body.delta === -1 ? -1 : 1;
      const found = sets.find(
        (s) => (targetId && s.id === targetId) || (targetCode && s.shareCode.toUpperCase() === targetCode)
      );
      if (!found) {
        res.status(404).json({ error: '세트를 찾을 수 없습니다.' });
        return;
      }
      const updated: StoredStudySet = {
        ...found,
        likeCount: Math.max(0, (found.likeCount || 0) + delta),
      };
      await persistSet(updated, sets, usingKv);
      res.status(200).json({ likeCount: updated.likeCount, source });
      return;
    }

    res.status(400).json({ error: '지원하지 않는 요청 작업입니다.' });
    return;
  }

  res.status(405).json({ error: '허용되지 않은 HTTP 메서드입니다.' });
}
