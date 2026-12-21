/**
 * Cấu hình VAT theo thời điểm cho Gói / Dịch vụ (bảng vat).
 * Mỗi gói / dịch vụ có nhiều giai đoạn thuế suất, khoảng hiệu lực [effectiveFrom, effectiveTo).
 * Thời gian lưu dạng 'YYYY-MM-DDTHH:mm' theo giờ Việt Nam.
 */

export type VatProductType = 'PACKAGE' | 'SERVICE';

export interface VatPeriodRecord {
  id: number;
  productType: VatProductType;
  productCode: string;
  vatRate: number;
  effectiveFrom: string;
  /** null = Vô thời hạn. */
  effectiveTo: string | null;
  note: string;
}

/** Dòng giai đoạn trên form. locked = Giai đoạn đã bắt đầu (quá khứ / đang áp dụng), không được sửa. */
export interface VatPeriodDraft {
  key: string;
  vatRate: string;
  effectiveFrom: string;
  note: string;
  locked: boolean;
}

export const VAT_SWITCH_AT = '2027-01-01T00:00';
const SEED_FROM = '2000-01-01T00:00';

const store = new Map<string, VatPeriodRecord[]>();
let nextId = 1;

const keyOf = (type: VatProductType, code: string) => `${type}:${code.trim()}`;

const pad = (n: number) => String(n).padStart(2, '0');

/** Thời điểm hiện tại dạng 'YYYY-MM-DDTHH:mm' (giờ máy, coi là giờ Việt Nam). */
export const nowLocal = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const formatVatDateTime = (value: string | null): string => {
  if (!value) return '';
  const [date, time = '00:00'] = value.split('T');
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y} ${time.slice(0, 5)}`;
};

const seedPeriods = (type: VatProductType, code: string): VatPeriodRecord[] => [
  {
    id: nextId++,
    productType: type,
    productCode: code,
    vatRate: 8,
    effectiveFrom: SEED_FROM,
    effectiveTo: VAT_SWITCH_AT,
    note: 'Dữ liệu khởi tạo — Giảm thuế VAT 8%',
  },
  {
    id: nextId++,
    productType: type,
    productCode: code,
    vatRate: 10,
    effectiveFrom: VAT_SWITCH_AT,
    effectiveTo: null,
    note: 'Dữ liệu khởi tạo — VAT 10% từ 01/01/2027',
  },
];

/** Danh sách giai đoạn VAT của 1 gói / dịch vụ, sắp theo Hiệu lực từ. Gói / dịch vụ có sẵn được khởi tạo 8% → 10%. */
export const getVatPeriods = (type: VatProductType, code: string): VatPeriodRecord[] => {
  if (!code.trim()) return [];
  const key = keyOf(type, code);
  if (!store.has(key)) store.set(key, seedPeriods(type, code.trim()));
  return [...(store.get(key) ?? [])].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
};

/** Thuế suất hiệu lực tại thời điểm at. null = Không có cấu hình. */
export const getVatRateAt = (type: VatProductType, code: string, at: string = nowLocal()): number | null => {
  const row = getVatPeriods(type, code).find(
    (p) => p.effectiveFrom <= at && (p.effectiveTo == null || p.effectiveTo > at),
  );
  return row ? row.vatRate : null;
};

const newKey = () => `vat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const draftsFromRecords = (records: VatPeriodRecord[], now: string): VatPeriodDraft[] =>
  records.map((r) => ({
    key: `vat-${r.id}`,
    vatRate: String(r.vatRate),
    effectiveFrom: r.effectiveFrom,
    note: r.note,
    locked: r.effectiveFrom <= now,
  }));

/** Giai đoạn mặc định khi tạo mới: 8% từ thời điểm tạo đến 01/01/2027, 10% từ 01/01/2027. */
export const defaultCreateDrafts = (now: string): VatPeriodDraft[] => {
  const today = `${now.slice(0, 10)}T00:00`;
  if (today >= VAT_SWITCH_AT) {
    return [{ key: newKey(), vatRate: '10', effectiveFrom: today, note: '', locked: false }];
  }
  return [
    { key: newKey(), vatRate: '8', effectiveFrom: today, note: '', locked: false },
    { key: newKey(), vatRate: '10', effectiveFrom: VAT_SWITCH_AT, note: '', locked: false },
  ];
};

export const emptyDraft = (): VatPeriodDraft => ({
  key: newKey(),
  vatRate: '',
  effectiveFrom: '',
  note: '',
  locked: false,
});

export const sortDrafts = (drafts: VatPeriodDraft[]): VatPeriodDraft[] =>
  [...drafts].sort((a, b) => {
    if (!a.effectiveFrom) return 1;
    if (!b.effectiveFrom) return -1;
    return a.effectiveFrom.localeCompare(b.effectiveFrom);
  });

/**
 * Kiểm tra danh sách giai đoạn (BR-VAT-08, BR-VAT-14).
 * Hiệu lực đến của mỗi giai đoạn = Hiệu lực từ của giai đoạn sau → Luôn liên tục, không chồng, không khoảng trống.
 */
export const validateVatDrafts = (drafts: VatPeriodDraft[], now: string): string => {
  if (drafts.length === 0) return 'Cấu hình VAT: Phải có ít nhất 1 giai đoạn.';
  for (const [i, d] of sortDrafts(drafts).entries()) {
    const label = `Cấu hình VAT, dòng ${i + 1}`;
    if (d.vatRate.trim() === '') return `${label}: Vui lòng nhập Thuế suất.`;
    const rate = Number(d.vatRate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) return `${label}: Thuế suất phải là số từ 0 đến 100.`;
    if (!d.effectiveFrom) return `${label}: Vui lòng nhập Hiệu lực từ.`;
    if (!d.locked && d.effectiveFrom <= now && drafts.some((x) => x.locked)) {
      return `${label}: Giai đoạn mới phải có Hiệu lực từ sau thời điểm hiện tại. Không sửa phần thời gian đã qua.`;
    }
  }
  const sorted = sortDrafts(drafts);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].effectiveFrom === sorted[i - 1].effectiveFrom) {
      return `Cấu hình VAT: Có 2 giai đoạn cùng Hiệu lực từ ${formatVatDateTime(sorted[i].effectiveFrom)}.`;
    }
  }
  if (sorted[0].effectiveFrom > now) {
    return 'Cấu hình VAT: Phải có giai đoạn hiệu lực tại thời điểm hiện tại (Hiệu lực từ của giai đoạn đầu ≤ hiện tại).';
  }
  return '';
};

/** Lưu toàn bộ giai đoạn của 1 gói / dịch vụ. Hiệu lực đến = Hiệu lực từ của giai đoạn sau. */
export const saveVatPeriods = (type: VatProductType, code: string, drafts: VatPeriodDraft[]): VatPeriodRecord[] => {
  const sorted = sortDrafts(drafts);
  const records: VatPeriodRecord[] = sorted.map((d, i) => ({
    id: nextId++,
    productType: type,
    productCode: code.trim(),
    vatRate: Number(d.vatRate),
    effectiveFrom: d.effectiveFrom,
    effectiveTo: sorted[i + 1]?.effectiveFrom ?? null,
    note: d.note.trim(),
  }));
  store.set(keyOf(type, code), records);
  return records;
};

/** Thuế suất đang áp dụng tại now theo danh sách giai đoạn trên form. */
export const currentRateOfDrafts = (drafts: VatPeriodDraft[], now: string): number | null => {
  const active = sortDrafts(drafts).filter((d) => d.effectiveFrom && d.effectiveFrom <= now).pop();
  return active && active.vatRate.trim() !== '' ? Number(active.vatRate) : null;
};
