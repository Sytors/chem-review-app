export type MasteryStatus = 'unreviewed' | 'fuzzy' | 'mastered';

export type MasteryMap = Record<string, MasteryStatus>;

const STORAGE_KEY = 'chem_review_mastery_v1';
const WRONG_BOOK_KEY = 'chem_review_wrong_book_v1';

export function loadMasteryMap(): MasteryMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    const clean: MasteryMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'unreviewed' || v === 'fuzzy' || v === 'mastered') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveMasteryMap(map: MasteryMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function loadWrongBook(): string[] {
  try {
    const raw = localStorage.getItem(WRONG_BOOK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string')));
  } catch {
    return [];
  }
}

export function saveWrongBook(ids: string[]): void {
  try {
    localStorage.setItem(WRONG_BOOK_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function exportProgressJson(map: MasteryMap, wrongIds: string[] = []): string {
  return JSON.stringify(
    {
      app: 'chem_review_app',
      version: 2,
      exportedAt: new Date().toISOString(),
      mastery: map,
      wrongIds: Array.from(new Set(wrongIds)),
    },
    null,
    2
  );
}

export interface ImportedProgress {
  mastery: MasteryMap;
  wrongIds?: string[];
}

export function parseImportedProgress(raw: string): ImportedProgress | null {
  try {
    const parsed = JSON.parse(raw);
    const source = parsed?.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : parsed;
    if (typeof source !== 'object' || source === null) return null;
    const clean: MasteryMap = {};
    for (const [k, v] of Object.entries(source)) {
      if (v === 'unreviewed' || v === 'fuzzy' || v === 'mastered') {
        clean[k] = v;
      }
    }
    const wrongIds: string[] | undefined = Array.isArray(parsed?.wrongIds)
      ? Array.from(
          new Set<string>(
            parsed.wrongIds.filter((x: unknown): x is string => typeof x === 'string')
          )
        )
      : undefined;
    return { mastery: clean, wrongIds };
  } catch {
    return null;
  }
}
