import type { Id, PmeError, PrivateCase, Result, WorldPack } from '../types.ts';
import { err, ok } from '../types.ts';
import { findPack } from '../world/packs/index.ts';
import { validateCase } from '../validation/validate-case.ts';
import { hasKey } from '../util/order.ts';

export type CaseStatus = 'draft' | 'validated' | 'published' | 'retired';
export interface CaseRecord { status: CaseStatus; case: PrivateCase }
export type LibraryErrorCode = 'DUPLICATE_ID' | 'DUPLICATE_SIGNATURE' | 'NOT_FOUND' | 'BAD_TRANSITION' | 'VALIDATION_FAILED' | 'UNKNOWN_PACK' | 'BAD_FILE';
export type LibraryError = PmeError<LibraryErrorCode>;

const NEXT: Readonly<Record<CaseStatus, readonly CaseStatus[]>> = {
  draft: ['validated'], validated: ['published', 'retired'], published: ['retired'], retired: [],
};

/**
 * 案件庫（記憶體＋JSONL）：狀態只能 draft → validated → published → retired。
 * validated 與 published 兩個關卡都會重新完整驗證；同 signature 不重複入庫。
 * 內容全是私有資料，只能放在伺服器端。
 */
export class CaseLibrary {
  private readonly records = new Map<Id, CaseRecord>();
  private readonly signatures = new Map<string, Id>();
  private readonly packs: readonly WorldPack[] | undefined;
  constructor(packs?: readonly WorldPack[]) { this.packs = packs; }

  get size(): number { return this.records.size; }
  get(id: Id): CaseRecord | undefined { return this.records.get(id); }
  list(status?: CaseStatus): CaseRecord[] { return [...this.records.values()].filter((r) => status === undefined || r.status === status); }

  add(c: PrivateCase): Result<CaseRecord, LibraryError> {
    if (this.records.has(c.id)) return err({ code: 'DUPLICATE_ID', message: c.id });
    const twin = this.signatures.get(c.signatures.case);
    if (twin !== undefined) return err({ code: 'DUPLICATE_SIGNATURE', message: `與 ${twin} 是同一個案件`, details: { existing: twin } });
    const record: CaseRecord = { status: 'draft', case: c };
    this.records.set(c.id, record);
    this.signatures.set(c.signatures.case, c.id);
    return ok(record);
  }
  private check(c: PrivateCase): LibraryError | null {
    const pack = findPack(c.packId, c.packVersion, this.packs);
    if (!pack) return { code: 'UNKNOWN_PACK', message: `${c.packId}@${c.packVersion}` };
    const v = validateCase(c, pack);
    return v.ok ? null : { code: 'VALIDATION_FAILED', message: v.error.map((e) => e.code).join(', '), details: { problems: v.error } };
  }
  transition(id: Id, to: CaseStatus): Result<CaseRecord, LibraryError> {
    const r = this.records.get(id);
    if (!r) return err({ code: 'NOT_FOUND', message: id });
    if (!NEXT[r.status].includes(to)) return err({ code: 'BAD_TRANSITION', message: `${r.status} 不能變成 ${to}` });
    if (to === 'validated' || to === 'published') {
      const problem = this.check(r.case);
      if (problem) return err(problem);
    }
    const next: CaseRecord = { status: to, case: r.case };
    this.records.set(id, next);
    return ok(next);
  }
  /** 一次完成入庫、驗證、發布；任何一關失敗都不會留下半成品。 */
  publish(c: PrivateCase): Result<CaseRecord, LibraryError> {
    const added = this.add(c);
    if (!added.ok) return added;
    for (const to of ['validated', 'published'] as const) {
      const r = this.transition(c.id, to);
      if (!r.ok) { this.records.delete(c.id); this.signatures.delete(c.signatures.case); return r; }
    }
    return ok(this.records.get(c.id) as CaseRecord);
  }

  toJsonl(): string { return this.list().map((r) => `${JSON.stringify({ visibility: 'PRIVATE', ...r })}\n`).join(''); }
  /** 讀回時重新驗證每一筆已驗證或已發布的案件；有任何問題就整批拒絕。 */
  static fromJsonl(text: string, packs?: readonly WorldPack[]): Result<CaseLibrary, LibraryError> {
    const lib = new CaseLibrary(packs);
    const lines = text.split('\n').filter((l) => l.trim() !== '');
    for (const [i, line] of lines.entries()) {
      const bad = (message: string): Result<never, LibraryError> => err({ code: 'BAD_FILE', message: `第 ${i + 1} 行：${message}` });
      let row: { status?: CaseStatus; case?: PrivateCase };
      try { row = JSON.parse(line); } catch { return bad('不是合法的 JSON'); }
      if (!row?.status || !hasKey(NEXT, row.status) || typeof row.case?.signatures?.case !== 'string') return bad('格式錯誤');
      const added = lib.add(row.case);
      if (!added.ok) return bad(`${added.error.code} ${added.error.message}`);
      if (row.status !== 'draft') {
        const problem = lib.check(row.case);
        if (problem) return bad(`${problem.code} ${problem.message}`);
      }
      lib.records.set(row.case.id, { status: row.status, case: row.case });
    }
    return ok(lib);
  }
}
