/**
 * Xuất hóa đơn hàng loạt: import danh sách Đơn cứu hộ / Gói cứu hộ cần xuất hóa đơn Gốc,
 * kiểm tra, rồi xuất từng dòng hoặc cả lượt qua luồng xuất hóa đơn điện tử hiện có.
 *
 * Bước: 1 Import dữ liệu → 2 Xem dữ liệu → 3 Kiểm tra → 4 Xuất hóa đơn
 * Sau khi kiểm tra xong (sang bước 4), dòng chưa xuất có 24h để xuất, quá hạn tự chuyển EXPIRED.
 * Khi ấn Xuất, hệ thống kiểm tra lại với bảng invoice theo đúng logic như khi import.
 * File không có cột tiền: Số tiền lấy theo số tiền phải thu của đơn/gói. Kế toán chỉnh trên màn Xem trước (draft) rồi xuất.
 */
import {
  BUYER_TYPE_OPTIONS,
  OBJECT_TYPE_OPTIONS,
  labelOf,
  matchOption,
  type InvoiceBuyerType,
  type InvoiceRecord,
  type InvoiceTargetObject,
} from './invoiceImportMockData';
import { BULK_SEED_TARGETS } from './invoiceBulkDemoTargets';
import type { EInvoiceGenerateRequest } from '../shared/InvoicePreviewModal';

export type BulkField =
  | 'objectType'
  | 'objectCode'
  | 'buyerType'
  | 'customerName'
  | 'orgName'
  | 'taxCode'
  | 'address'
  | 'phone'
  | 'email'
  | 'paymentMethod';

export type BulkValues = Record<BulkField, string>;
export type BulkMessages = Partial<Record<BulkField, string>>;

export interface BulkColumn {
  field: BulkField;
  header: string;
  required: 'Có' | 'Không' | 'Có điều kiện';
  /** Nguồn dữ liệu khi ấn "Lấy thông tin" */
  source: string;
  note: string;
}

/** Thứ tự cột = thứ tự trong file mẫu mau_xuat_hoa_don_hang_loat.xlsx */
export const BULK_ISSUE_COLUMNS: BulkColumn[] = [
  { field: 'objectType', header: 'Loại đối tượng', required: 'Có', source: 'Theo mã', note: '"Đơn cứu hộ" hoặc "Gói cứu hộ".' },
  { field: 'objectCode', header: 'Mã đơn / Mã mua gói', required: 'Có', source: '—', note: 'Đơn cứu hộ: mã RS1… (đơn Hoàn thành). Gói cứu hộ: mã mua gói (gói đã thanh toán).' },
  { field: 'buyerType', header: 'Đối tượng mua', required: 'Có', source: 'Thông tin xuất hóa đơn trên đơn/gói', note: '"Cá nhân" hoặc "Doanh nghiệp".' },
  { field: 'customerName', header: 'Tên người mua', required: 'Có', source: 'Tên khách hàng', note: 'Tên người mua hàng trên hóa đơn.' },
  { field: 'orgName', header: 'Tên đơn vị', required: 'Có điều kiện', source: 'Tên công ty', note: 'Bắt buộc với Doanh nghiệp.' },
  { field: 'taxCode', header: 'Mã số thuế', required: 'Có điều kiện', source: 'Mã số thuế', note: 'Bắt buộc với Doanh nghiệp. 10 số hoặc 10 số-3 số.' },
  { field: 'address', header: 'Địa chỉ', required: 'Có điều kiện', source: 'Địa chỉ xuất hóa đơn', note: 'Bắt buộc với Doanh nghiệp.' },
  { field: 'phone', header: 'Số điện thoại', required: 'Không', source: 'SĐT khách hàng', note: '10–11 số, bắt đầu bằng 0.' },
  { field: 'email', header: 'Email nhận hóa đơn', required: 'Không', source: 'Email nhận hóa đơn', note: 'Nhiều email cách nhau bằng dấu ;' },
  { field: 'paymentMethod', header: 'Hình thức thanh toán', required: 'Không', source: 'Hình thức thanh toán', note: 'VD: Chuyển khoản/Tiền mặt.' },
];

export const BULK_FIELDS = BULK_ISSUE_COLUMNS.map((c) => c.field);
export const BULK_FIELD_TO_HEADER = Object.fromEntries(BULK_ISSUE_COLUMNS.map((c) => [c.field, c.header])) as Record<
  BulkField,
  string
>;

/** Thuế suất mock — thực tế lấy theo cấu hình thuế suất của dịch vụ. */
export const BULK_VAT_RATE = 0.08;
/** Thời hạn xuất kể từ lúc kiểm tra xong. */
export const BULK_HOLD_MS = 24 * 60 * 60 * 1000;

export const emptyBulkValues = (): BulkValues =>
  Object.fromEntries(BULK_FIELDS.map((f) => [f, ''])) as BulkValues;

export const splitVat = (total: number) => {
  const amount = Math.round(total / (1 + BULK_VAT_RATE));
  return { amount, tax: total - amount };
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Tên dịch vụ trên hóa đơn theo loại đối tượng. */
export const bulkItemName = (objectType: string, code: string) =>
  objectType === 'PACKAGE_PURCHASE' ? `Gói dịch vụ cứu hộ - Mã mua gói ${code}` : `Dịch vụ cứu hộ - Mã đơn ${code}`;

/** Nội dung hóa đơn mặc định của dòng: Thông tin người mua trên dòng + số tiền phải thu của đơn/gói. */
export const buildBulkDraft = (line: Pick<BulkIssueLine, 'values' | 'target'>): EInvoiceGenerateRequest => {
  const v = line.values;
  const total = line.target?.payableAmount ?? 0;
  return {
    buyer: {
      name: v.customerName,
      idNumber: '',
      company: v.buyerType === 'CORPORATE' ? v.orgName : '',
      taxCode: v.buyerType === 'CORPORATE' ? v.taxCode : '',
      budgetCode: '',
      address: v.address,
      phone: v.phone,
      paymentMethod: v.paymentMethod,
      email: v.email,
    },
    items: [
      {
        name: bulkItemName(v.objectType, v.objectCode),
        unit: 'Lần',
        quantity: 1,
        unitPrice: round2(total / (1 + BULK_VAT_RATE)),
        taxRate: Math.round(BULK_VAT_RATE * 100),
      },
    ],
  };
};

/** Tiền của dòng: Theo nội dung đã chỉnh (draft), không có → Số tiền phải thu của đơn/gói. */
export const lineMoney = (line: Pick<BulkIssueLine, 'draft' | 'target'>) => {
  if (line.draft) {
    const amount = Math.round(line.draft.items.reduce((s, it) => s + it.quantity * it.unitPrice, 0));
    const tax = Math.round(line.draft.items.reduce((s, it) => s + (it.quantity * it.unitPrice * it.taxRate) / 100, 0));
    return { amount, tax, total: amount + tax };
  }
  const total = line.target?.payableAmount ?? 0;
  return { ...splitVat(total), total };
};

/** Ghi nội dung đã chỉnh lên các cột thông tin người mua của dòng. */
export const applyDraftToValues = (values: BulkValues, d: EInvoiceGenerateRequest): BulkValues => ({
  ...values,
  customerName: d.buyer.name.trim(),
  orgName: d.buyer.company.trim(),
  taxCode: d.buyer.taxCode.trim(),
  address: d.buyer.address.trim(),
  phone: d.buyer.phone.trim(),
  email: d.buyer.email.trim(),
  paymentMethod: d.buyer.paymentMethod.trim(),
});

export const normalizeBulkValues = (raw: BulkValues): BulkValues => {
  const v = { ...raw };
  (Object.keys(v) as BulkField[]).forEach((k) => {
    v[k] = String(v[k] ?? '').trim();
  });
  v.objectType = matchOption(OBJECT_TYPE_OPTIONS, v.objectType) || v.objectType;
  v.buyerType = matchOption(BUYER_TYPE_OPTIONS, v.buyerType) || v.buyerType;
  v.objectCode = v.objectCode.toUpperCase();
  return v;
};

/** Thông tin xuất hóa đơn lấy từ đơn/gói (nút "Lấy thông tin"). */
export const valuesFromTarget = (t: InvoiceTargetObject): BulkValues => {
  const corporate = t.buyerType === 'CORPORATE';
  return {
    objectType: t.type,
    objectCode: t.code,
    buyerType: t.buyerType ?? 'INDIVIDUAL',
    customerName: t.customerName,
    orgName: corporate ? t.orgName ?? '' : '',
    taxCode: corporate ? t.taxCode ?? '' : '',
    address: t.address ?? '',
    phone: t.phone ?? '',
    email: t.email ?? '',
    paymentMethod: t.paymentMethod ?? '',
  };
};

// ---------------------------------------------------------------------------
// Lượt xuất
// ---------------------------------------------------------------------------

/**
 * Trạng thái dòng:
 *  - PENDING  : Đã tải lên, chưa kiểm tra xong (bước 2–3)
 *  - READY    : Đã kiểm tra, chờ xuất (bước 4, trong 24h)
 *  - ISSUING  : Đã gửi xuất, chờ phần mềm hóa đơn trả kết quả
 *  - ISSUED   : Đã xuất, có số hóa đơn
 *  - FAILED   : Xuất thất bại (kiểm tra lại khi xuất không đạt, hoặc phần mềm hóa đơn trả lỗi)
 *  - EXPIRED  : Quá 24h chưa xuất
 */
export type BulkLineStatus = 'PENDING' | 'READY' | 'ISSUING' | 'ISSUED' | 'FAILED' | 'EXPIRED';

/**
 * Trạng thái lượt:
 *  - CHECKING : Bước 2–3, chưa kiểm tra xong
 *  - READY    : Bước 4, còn dòng chờ xuất, chưa hết hạn
 *  - DONE     : Không còn dòng chờ xuất (đã xuất hết hoặc có dòng thất bại)
 *  - EXPIRED  : Hết 24h, còn dòng chưa xuất
 */
export type BulkBatchStatus = 'CHECKING' | 'READY' | 'DONE' | 'EXPIRED';

export interface BulkIssueLine {
  id: string;
  excelRow: number;
  values: BulkValues;
  errors: BulkMessages;
  warnings: BulkMessages;
  target?: InvoiceTargetObject;
  action?: 'INSERT' | 'UPDATE';
  updateInvoiceId?: number;
  status: BulkLineStatus;
  /** Bước 3: dòng đã sửa sau lần kiểm tra gần nhất (hoặc chưa kiểm tra) → kết quả cũ không còn giá trị */
  dirty?: boolean;
  /** Lý do thất bại khi xuất */
  message?: string;
  invoiceId?: number;
  invoiceCode?: string;
  issuedAt?: string;
  issuedBy?: string;
  /** Nội dung hóa đơn kế toán đã chỉnh trên màn Xem trước. Không có → Dựng từ dòng + số tiền phải thu */
  draft?: EInvoiceGenerateRequest;
}

export interface BulkIssueBatch {
  id: string;
  batchCode: string;
  fileName: string;
  createdAt: string;
  createdBy: string;
  /** Bước hiện tại của lượt: 2 Xem dữ liệu, 3 Kiểm tra, 4 Xuất */
  step: 2 | 3 | 4;
  /** Thời điểm kiểm tra xong (ms) — bắt đầu tính 24h */
  checkedAt?: number;
  expiresAt?: number;
  lines: BulkIssueLine[];
}

export const BULK_BATCH_STATUS: Record<BulkBatchStatus, { label: string; className: string }> = {
  CHECKING: { label: 'Đang kiểm tra', className: 'bg-gray-50 text-gray-600 border-gray-200' },
  READY: { label: 'Chờ xuất', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  DONE: { label: 'Hoàn tất', className: 'bg-green-50 text-green-700 border-green-200' },
  EXPIRED: { label: 'Hết hạn', className: 'bg-red-50 text-red-700 border-red-200' },
};

export const BULK_LINE_STATUS: Record<BulkLineStatus, { label: string; className: string }> = {
  PENDING: { label: 'Chưa kiểm tra', className: 'bg-gray-50 text-gray-600 border-gray-200' },
  READY: { label: 'Chờ xuất', className: 'bg-blue-50 text-blue-700 border-blue-200' },
  ISSUING: { label: 'Đang xuất', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  ISSUED: { label: 'Đã xuất', className: 'bg-green-50 text-green-700 border-green-200' },
  FAILED: { label: 'Thất bại', className: 'bg-red-50 text-red-700 border-red-200' },
  EXPIRED: { label: 'Hết hạn', className: 'bg-gray-100 text-gray-500 border-gray-300' },
};

/** Dòng đã hết hạn (lưu READY nhưng quá expiresAt) — job thực tế sẽ cập nhật status = EXPIRED. */
export const effectiveLineStatus = (line: BulkIssueLine, batch: BulkIssueBatch, now: number): BulkLineStatus =>
  line.status === 'READY' && batch.expiresAt && now > batch.expiresAt ? 'EXPIRED' : line.status;

export const batchStatus = (batch: BulkIssueBatch, now: number): BulkBatchStatus => {
  if (batch.step < 4) return 'CHECKING';
  const statuses = batch.lines.map((l) => effectiveLineStatus(l, batch, now));
  if (statuses.includes('EXPIRED')) return 'EXPIRED';
  if (statuses.some((s) => s === 'READY' || s === 'ISSUING')) return 'READY';
  return 'DONE';
};

export const formatRemain = (ms: number) => {
  if (ms <= 0) return '00:00';
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

export const stampOf = (ms: number) => {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

// ---------------------------------------------------------------------------
// Kiểm tra (dùng chung cho bước 3 và lúc ấn Xuất)
// ---------------------------------------------------------------------------

interface BulkValidateContext {
  targets: InvoiceTargetObject[];
  existing: InvoiceRecord[];
  /** Mã đơn/gói đang được giữ ở lượt xuất khác còn hạn → mã lượt + hạn */
  reserved: Map<string, { batchCode: string; expiresAt: number }>;
}

const TAX_CODE = /^\d{10}(-\d{3})?$/;
const PHONE = /^0\d{9,10}$/;
const EMAIL = /^[^\s@;]+@[^\s@;]+\.[^\s@;]+$/;

export const validateBulkRow = (values: BulkValues, ctx: BulkValidateContext) => {
  const errors: BulkMessages = {};
  const warnings: BulkMessages = {};
  let target: InvoiceTargetObject | undefined;
  let action: 'INSERT' | 'UPDATE' = 'INSERT';
  let updateInvoiceId: number | undefined;

  BULK_ISSUE_COLUMNS.forEach((c) => {
    if (c.required === 'Có' && !values[c.field]) errors[c.field] = 'Bắt buộc nhập';
  });
  if (values.objectType && !OBJECT_TYPE_OPTIONS.some((o) => o.value === values.objectType))
    errors.objectType = 'Chỉ nhận "Đơn cứu hộ" hoặc "Gói cứu hộ"';
  if (values.buyerType && !BUYER_TYPE_OPTIONS.some((o) => o.value === values.buyerType))
    errors.buyerType = 'Chỉ nhận "Cá nhân" hoặc "Doanh nghiệp"';

  // Đối tượng — giống Import hóa đơn
  if (values.objectCode && !errors.objectType) {
    target = ctx.targets.find((t) => t.code === values.objectCode);
    if (!target) errors.objectCode = 'Không tìm thấy mã trên hệ thống';
    else if (values.objectType && target.type !== values.objectType)
      errors.objectCode = `Mã này là ${labelOf(OBJECT_TYPE_OPTIONS, target.type)}, không khớp Loại đối tượng`;
    else if (!target.eligible)
      errors.objectCode =
        target.type === 'RESCUE_ORDER'
          ? `Đơn đang ${target.statusLabel}, chỉ nhận đơn Hoàn thành`
          : `Gói ${target.statusLabel}, chỉ nhận gói đã thanh toán`;
  }

  // Hóa đơn hiện có của đối tượng — giống Import hóa đơn (Gốc)
  if (target && !errors.objectCode) {
    const ofTarget = ctx.existing.filter((i) => i.objectType === target!.type && i.objectId === target!.id);
    const signedNew = ofTarget.find(
      (i) => i.invoiceKind === 'NEW' && (i.invoiceStatus === 'SIGNED' || i.invoiceStatus === 'ADJUSTED'),
    );
    const unsigned = ofTarget.find((i) => ['FAILED', 'DRAFT', 'CREATED'].includes(i.invoiceStatus));
    const hold = ctx.reserved.get(target.code);
    if (signedNew) errors.objectCode = `Đã có hóa đơn Gốc đã ký (${signedNew.serial} · ${signedNew.invoiceCode})`;
    else if (hold) errors.objectCode = `Đang chờ xuất ở lượt ${hold.batchCode} (hết hạn ${stampOf(hold.expiresAt)})`;
    else if (unsigned) {
      action = 'UPDATE';
      updateInvoiceId = unsigned.invoiceId;
      warnings.objectCode = `Sẽ ghi đè hóa đơn #${unsigned.invoiceId} đang ${unsigned.invoiceStatus}`;
    }
  }

  // Người mua
  if (values.buyerType === 'CORPORATE') {
    if (!values.orgName) errors.orgName = 'Bắt buộc với Doanh nghiệp';
    if (!values.taxCode) errors.taxCode = 'Bắt buộc với Doanh nghiệp';
    if (!values.address) errors.address = 'Bắt buộc với Doanh nghiệp';
  }
  if (values.taxCode && !TAX_CODE.test(values.taxCode)) errors.taxCode = 'Sai định dạng (10 số hoặc 10 số-3 số)';
  if (values.phone && !PHONE.test(values.phone.replace(/[\s.]/g, ''))) errors.phone = 'Sai định dạng số điện thoại';
  if (values.email && !values.email.split(';').every((e) => EMAIL.test(e.trim())))
    errors.email = 'Sai định dạng email';

  // Tiền: Không nhập trên file, lấy theo số tiền phải thu của đơn/gói
  if (target && !errors.objectCode && (target.payableAmount == null || target.payableAmount < 0))
    errors.objectCode = target.type === 'RESCUE_ORDER' ? 'Đơn chưa có số tiền phải thu' : 'Gói chưa có số tiền thanh toán';

  return { errors, warnings, target, action, updateInvoiceId };
};

/** Kiểm tra toàn bộ dòng + trùng mã trong file. */
export const validateBulkAll = <T extends { id: string; excelRow: number; values: BulkValues }>(
  rows: T[],
  ctx: BulkValidateContext,
) => {
  const seen = new Map<string, number>();
  return rows.map((r) => {
    const values = normalizeBulkValues(r.values);
    const res = validateBulkRow(values, ctx);
    if (values.objectCode) {
      if (seen.has(values.objectCode) && !res.errors.objectCode)
        res.errors.objectCode = `Trùng mã với dòng ${seen.get(values.objectCode)}`;
      else if (!seen.has(values.objectCode)) seen.set(values.objectCode, r.excelRow);
    }
    return { ...r, values, ...res };
  });
};

export const bulkHasError = (r: { errors: BulkMessages }) => Object.keys(r.errors).length > 0;
export const bulkHasWarning = (r: { warnings: BulkMessages }) => Object.keys(r.warnings).length > 0;

/** Mã đơn/gói đang được giữ bởi các lượt còn hạn (dòng READY / ISSUING). */
export const buildReservations = (batches: BulkIssueBatch[], now: number, exceptBatchId?: string) => {
  const map = new Map<string, { batchCode: string; expiresAt: number }>();
  batches.forEach((b) => {
    if (b.id === exceptBatchId || !b.expiresAt || now > b.expiresAt) return;
    b.lines.forEach((l) => {
      if (l.status === 'READY' || l.status === 'ISSUING')
        map.set(l.values.objectCode, { batchCode: b.batchCode, expiresAt: b.expiresAt! });
    });
  });
  return map;
};

/** Hóa đơn sinh ra khi xuất 1 dòng (mock: phần mềm hóa đơn trả về số + mã tra cứu ngay). */
export const buildIssuedInvoice = (
  line: BulkIssueLine,
  batch: BulkIssueBatch,
  opts: { invoiceId: number; invoiceCode: string; sequence: number; secureId: string; at: string; by: string },
): InvoiceRecord => {
  const { amount, tax, total } = lineMoney(line);
  const target = line.target!;
  const day = opts.at.slice(0, 10);
  return {
    invoiceId: opts.invoiceId,
    objectType: target.type,
    objectId: target.id,
    objectCode: target.code,
    invoiceKind: 'NEW',
    invoiceStatus: 'SIGNED',
    serial: '1C26TAA',
    invoiceCode: opts.invoiceCode,
    invoiceDate: day,
    secureId: opts.secureId,
    invoiceLink: `https://www.meinvoice.vn/tra-cuu/?sc=${opts.secureId}`,
    buyerType: line.values.buyerType as InvoiceBuyerType,
    customerName: line.values.customerName,
    orgName: line.values.orgName || line.values.customerName,
    amount,
    tax,
    totalAmount: total,
    paymentMethod: line.values.paymentMethod,
    issuedBy: opts.by,
    sequence: opts.sequence,
    sourceTransId: `${target.code}C${String(opts.sequence).padStart(2, '0')}`,
    source: 'BULK',
    importCode: batch.batchCode,
    createdAt: opts.at,
    createdBy: opts.by,
  };
};

export const randomSecureId = () =>
  Array.from({ length: 12 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[Math.floor(Math.random() * 34)]).join('');

// ---------------------------------------------------------------------------
// Lượt xuất mẫu (thời gian tính tương đối so với lúc mở trang)
// ---------------------------------------------------------------------------

const NOW = Date.now();
const HOUR = 3_600_000;
const S = BULK_SEED_TARGETS;

const seedLine = (
  id: string,
  excelRow: number,
  t: InvoiceTargetObject,
  status: BulkLineStatus,
  extra: Partial<BulkIssueLine> = {},
): BulkIssueLine => ({
  id,
  excelRow,
  values: valuesFromTarget(t),
  errors: {},
  warnings: {},
  target: t,
  action: 'INSERT',
  status,
  ...extra,
});

const issued = (n: number, at: number) => ({
  invoiceId: 211200 + n,
  invoiceCode: String(4900 + n).padStart(8, '0'),
  issuedAt: stampOf(at),
  issuedBy: 'lytd2',
});

export const MOCK_BULK_BATCHES: BulkIssueBatch[] = [
  {
    id: 'xb4',
    batchCode: 'XHD261204-002',
    fileName: 'xuat_hd_don_ho_tro_tuan49.xlsx',
    createdAt: stampOf(NOW - 0.5 * HOUR),
    createdBy: 'lytd2',
    step: 3,
    lines: [
      { ...seedLine('xb4-1', 2, S[8], 'PENDING'), dirty: true },
      { ...seedLine('xb4-2', 3, S[9], 'PENDING'), values: { ...valuesFromTarget(S[9]), customerName: '' }, dirty: true },
    ],
  },
  {
    id: 'xb3',
    batchCode: 'XHD261204-001',
    fileName: 'xuat_hd_thang_11_dot2.xlsx',
    createdAt: stampOf(NOW - 20.5 * HOUR),
    createdBy: 'lytd2',
    step: 4,
    checkedAt: NOW - 20 * HOUR,
    expiresAt: NOW + 4 * HOUR,
    lines: [
      seedLine('xb3-1', 2, S[0], 'ISSUED', issued(1, NOW - 19 * HOUR)),
      seedLine('xb3-2', 3, S[1], 'ISSUED', issued(2, NOW - 19 * HOUR)),
      seedLine('xb3-3', 4, S[2], 'READY'),
      seedLine('xb3-4', 5, S[3], 'READY'),
      seedLine('xb3-5', 6, S[4], 'READY'),
    ],
  },
  {
    id: 'xb2',
    batchCode: 'XHD261203-001',
    fileName: 'xuat_hd_goi_doanh_nghiep.xlsx',
    createdAt: stampOf(NOW - 26 * HOUR),
    createdBy: 'hoangpt',
    step: 4,
    checkedAt: NOW - 25.5 * HOUR,
    expiresAt: NOW - 1.5 * HOUR,
    lines: [
      seedLine('xb2-1', 2, S[5], 'ISSUED', { ...issued(3, NOW - 25 * HOUR), issuedBy: 'hoangpt' }),
      seedLine('xb2-2', 3, S[6], 'FAILED', { message: 'Phần mềm hóa đơn trả lỗi: Mã số thuế người mua không tồn tại' }),
    ],
  },
  {
    id: 'xb1',
    batchCode: 'XHD261201-001',
    fileName: 'xuat_hd_thang_11_dot1.xlsx',
    createdAt: stampOf(NOW - 74 * HOUR),
    createdBy: 'lytd2',
    step: 4,
    checkedAt: NOW - 73 * HOUR,
    expiresAt: NOW - 49 * HOUR,
    lines: [
      seedLine('xb1-1', 2, S[7], 'READY'),
    ],
  },
];

/** Hóa đơn của các dòng đã xuất trong lượt mẫu — để tab Hóa đơn và kiểm tra trùng có dữ liệu. */
export const MOCK_BULK_INVOICES: InvoiceRecord[] = MOCK_BULK_BATCHES.flatMap((b) =>
  b.lines
    .filter((l) => l.status === 'ISSUED')
    .map((l) =>
      buildIssuedInvoice(l, b, {
        invoiceId: l.invoiceId!,
        invoiceCode: l.invoiceCode!,
        sequence: 1,
        secureId: `BULK${l.invoiceCode}`,
        at: l.issuedAt!,
        by: l.issuedBy!,
      }),
    ),
);

