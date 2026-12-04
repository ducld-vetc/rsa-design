import { DEMO_INVOICE_TARGETS } from './invoiceImportDemoTargets';
import { BULK_DEMO_TARGETS, BULK_SEED_TARGETS } from './invoiceBulkDemoTargets';
/**
 * Import hóa đơn đã xuất từ phần mềm bên thứ 3 (MISA meInvoice, ...) vào bảng `invoice`.
 * Một dòng Excel = một bản ghi `invoice`, gắn với ĐÚNG MỘT trong hai đối tượng:
 *  - Đơn cứu hộ  → invoice.rescue_order_v2_id  (mã đơn dạng RS1…)
 *  - Gói cứu hộ  → invoice.package_purchase_id (package_purchase.purchase_code)
 *
 * Cột template ↔ cột DB: xem INVOICE_IMPORT_COLUMNS.
 * Cột hệ thống tự sinh khi ghi: invoice_status = SIGNED, version = 1,
 * sequence = số hóa đơn hiện có của đối tượng + 1, source_trans_id = <mã đối tượng>C<sequence 2 số>,
 * created_by = người import.
 */

export type InvoiceObjectType = 'RESCUE_ORDER' | 'PACKAGE_PURCHASE';
export type InvoiceKind = 'NEW' | 'ADJUST' | 'REPLACE';
export type InvoiceBuyerType = 'INDIVIDUAL' | 'CORPORATE';
export type InvoiceStatus = 'SIGNED' | 'FAILED' | 'DRAFT' | 'CREATED' | 'ADJUSTED';

export type InvoiceImportField =
  | 'objectType'
  | 'objectCode'
  | 'invoiceKind'
  | 'originalInvoiceCode'
  | 'serial'
  | 'invoiceCode'
  | 'invoiceDate'
  | 'secureId'
  | 'invoiceLink'
  | 'buyerType'
  | 'customerName'
  | 'orgName'
  | 'amount'
  | 'tax'
  | 'totalAmount'
  | 'paymentMethod'
  | 'issuedBy';

export type InvoiceImportValues = Record<InvoiceImportField, string>;

export interface InvoiceImportColumn {
  field: InvoiceImportField;
  header: string;
  dbColumn: string;
  required: 'Có' | 'Không' | 'Có điều kiện';
  note: string;
  example: string;
}

/** Thứ tự cột = thứ tự trong file mẫu. Header phải khớp chính xác (không phân biệt hoa thường, bỏ dấu *). */
export const INVOICE_IMPORT_COLUMNS: InvoiceImportColumn[] = [
  {
    field: 'objectType',
    header: 'Loại đối tượng',
    dbColumn: 'rescue_order_v2_id / package_purchase_id',
    required: 'Có',
    note: '"Đơn cứu hộ" hoặc "Gói cứu hộ". Quyết định hóa đơn gắn vào bảng nào.',
    example: 'Đơn cứu hộ',
  },
  {
    field: 'objectCode',
    header: 'Mã đơn / Mã mua gói',
    dbColumn: 'rescue_order_v2.rescue_order_code / package_purchase.purchase_code',
    required: 'Có',
    note: 'Đơn cứu hộ: mã RS1… (đơn phải ở trạng thái Hoàn thành). Gói cứu hộ: mã mua gói (gói đã thanh toán).',
    example: 'RS12608200007',
  },
  {
    field: 'invoiceKind',
    header: 'Loại hóa đơn',
    dbColumn: 'invoice_kind',
    required: 'Có',
    note: '"Gốc" (NEW), "Điều chỉnh" (ADJUST) hoặc "Thay thế" (REPLACE).',
    example: 'Gốc',
  },
  {
    field: 'originalInvoiceCode',
    header: 'Số hóa đơn gốc',
    dbColumn: '(tham chiếu) invoice.invoice_code',
    required: 'Có điều kiện',
    note: 'Bắt buộc khi Loại hóa đơn là Điều chỉnh/Thay thế. Phải là hóa đơn đã có của cùng đơn/gói.',
    example: '',
  },
  {
    field: 'serial',
    header: 'Ký hiệu hóa đơn',
    dbColumn: 'serial',
    required: 'Có',
    note: 'Ký hiệu theo TT78, 7 ký tự. VD: 1C26TAA.',
    example: '1C26TAA',
  },
  {
    field: 'invoiceCode',
    header: 'Số hóa đơn',
    dbColumn: 'invoice_code',
    required: 'Có',
    note: 'Chỉ gồm chữ số, tối đa 8 số. Hệ thống tự thêm số 0 đằng trước cho đủ 8 số.',
    example: '00004563',
  },
  {
    field: 'invoiceDate',
    header: 'Ngày hóa đơn',
    dbColumn: 'issued_at (đề xuất bổ sung)',
    required: 'Có',
    note: 'Định dạng dd/MM/yyyy. Không được sau ngày import.',
    example: '20/08/2026',
  },
  {
    field: 'secureId',
    header: 'Mã tra cứu',
    dbColumn: 'secure_id',
    required: 'Có',
    note: 'Mã tra cứu trên phần mềm hóa đơn.',
    example: '7NFGHZKJ0N82',
  },
  {
    field: 'invoiceLink',
    header: 'Link tra cứu',
    dbColumn: 'invoice_link',
    required: 'Không',
    note: 'Để trống → hệ thống tự ghép https://www.meinvoice.vn/tra-cuu/?sc=<Mã tra cứu>.',
    example: 'https://www.meinvoice.vn/tra-cuu/?sc=7NFGHZKJ0N82',
  },
  {
    field: 'buyerType',
    header: 'Đối tượng mua',
    dbColumn: 'invoice_object_type',
    required: 'Có',
    note: '"Cá nhân" (INDIVIDUAL) hoặc "Doanh nghiệp" (CORPORATE).',
    example: 'Cá nhân',
  },
  {
    field: 'customerName',
    header: 'Tên người mua',
    dbColumn: 'customer_name',
    required: 'Có',
    note: 'Tên người mua hàng trên hóa đơn.',
    example: 'Nguyễn Văn A',
  },
  {
    field: 'orgName',
    header: 'Tên đơn vị',
    dbColumn: 'org_name',
    required: 'Có điều kiện',
    note: 'Bắt buộc với Doanh nghiệp. Cá nhân để trống → lấy theo Tên người mua.',
    example: '',
  },
  {
    field: 'amount',
    header: 'Tiền trước thuế',
    dbColumn: 'amount',
    required: 'Có',
    note: 'Số, đơn vị VNĐ. Chỉ hóa đơn Điều chỉnh được nhập số âm (điều chỉnh giảm).',
    example: '462963',
  },
  {
    field: 'tax',
    header: 'Tiền thuế GTGT',
    dbColumn: 'tax',
    required: 'Có',
    note: 'Số, đơn vị VNĐ.',
    example: '37037',
  },
  {
    field: 'totalAmount',
    header: 'Tổng tiền thanh toán',
    dbColumn: 'total_amount',
    required: 'Có',
    note: 'Phải bằng Tiền trước thuế + Tiền thuế GTGT (lệch tối đa 1 đ).',
    example: '500000',
  },
  {
    field: 'paymentMethod',
    header: 'Hình thức thanh toán',
    dbColumn: 'payment_method',
    required: 'Không',
    note: 'Ghi như trên hóa đơn. VD: Chuyển khoản/Tiền mặt.',
    example: 'Chuyển khoản/Tiền mặt',
  },
  {
    field: 'issuedBy',
    header: 'Người xuất hóa đơn',
    dbColumn: 'issued_by',
    required: 'Không',
    note: 'Username kế toán xuất hóa đơn. Để trống → lấy người import.',
    example: 'lytd2',
  },
];

export const INVOICE_IMPORT_FIELDS = INVOICE_IMPORT_COLUMNS.map((c) => c.field);
export const INVOICE_IMPORT_HEADERS = INVOICE_IMPORT_COLUMNS.map((c) => c.header);
export const INVOICE_FIELD_TO_HEADER = Object.fromEntries(
  INVOICE_IMPORT_COLUMNS.map((c) => [c.field, c.header]),
) as Record<InvoiceImportField, string>;

export const OBJECT_TYPE_OPTIONS: Array<{ value: InvoiceObjectType; label: string }> = [
  { value: 'RESCUE_ORDER', label: 'Đơn cứu hộ' },
  { value: 'PACKAGE_PURCHASE', label: 'Gói cứu hộ' },
];
export const INVOICE_KIND_OPTIONS: Array<{ value: InvoiceKind; label: string }> = [
  { value: 'NEW', label: 'Gốc' },
  { value: 'ADJUST', label: 'Điều chỉnh' },
  { value: 'REPLACE', label: 'Thay thế' },
];
export const BUYER_TYPE_OPTIONS: Array<{ value: InvoiceBuyerType; label: string }> = [
  { value: 'INDIVIDUAL', label: 'Cá nhân' },
  { value: 'CORPORATE', label: 'Doanh nghiệp' },
];
export const PAYMENT_METHOD_SUGGESTIONS = ['Chuyển khoản/Tiền mặt', 'Chuyển khoản', 'Tiền mặt', 'Thẻ ngân hàng', 'Ví VETC'];

export const labelOf = <T extends string>(options: Array<{ value: T; label: string }>, value: string) =>
  options.find((o) => o.value === value)?.label ?? value;

/** Chuẩn hóa giá trị người dùng gõ ("Đơn cứu hộ", "rescue_order", "don cuu ho") → mã enum. */
export const stripVn = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toLowerCase();

export const matchOption = <T extends string>(options: Array<{ value: T; label: string }>, raw: string): T | '' => {
  const key = stripVn(raw);
  if (!key) return '';
  const hit = options.find((o) => stripVn(o.value) === key || stripVn(o.label) === key);
  return hit ? hit.value : '';
};

// ---------------------------------------------------------------------------
// Dữ liệu tham chiếu (mock thay cho tra cứu DB)
// ---------------------------------------------------------------------------

export interface InvoiceTargetObject {
  id: number;
  code: string;
  type: InvoiceObjectType;
  /** Đơn: status rescue_order_v2; Gói: trạng thái thanh toán package_purchase */
  status: string;
  statusLabel: string;
  eligible: boolean;
  customerName: string;
  /** Số tiền KH phải trả trên hệ thống — dùng để cảnh báo khi lệch Tổng tiền. */
  payableAmount: number;
  /** Thông tin xuất hóa đơn lưu trên đơn/gói — dùng cho nút "Lấy thông tin" (Xuất hàng loạt). */
  buyerType?: InvoiceBuyerType;
  orgName?: string;
  taxCode?: string;
  address?: string;
  phone?: string;
  email?: string;
  paymentMethod?: string;
}

export const MOCK_INVOICE_TARGETS: InvoiceTargetObject[] = [
  { id: 15020, code: 'RS12608200007', type: 'RESCUE_ORDER', status: 'COMPLETED', statusLabel: 'Hoàn thành', eligible: true, customerName: 'Nguyễn Văn Cảnh', payableAmount: 500000 },
  { id: 16977, code: 'RS12608300060', type: 'RESCUE_ORDER', status: 'COMPLETED', statusLabel: 'Hoàn thành', eligible: true, customerName: 'Trần Thị Mai', payableAmount: 1250000 },
  { id: 16401, code: 'RS12608270083', type: 'RESCUE_ORDER', status: 'COMPLETED', statusLabel: 'Hoàn thành', eligible: true, customerName: 'Công ty CP Vận tải Minh Phát', payableAmount: 3240000 },
  { id: 13542, code: 'RS12608100015', type: 'RESCUE_ORDER', status: 'COMPLETED', statusLabel: 'Hoàn thành', eligible: true, customerName: 'Lê Hoàng Long', payableAmount: 850000 },
  { id: 15388, code: 'RS12608220046', type: 'RESCUE_ORDER', status: 'PROCESSING', statusLabel: 'Đang xử lý', eligible: false, customerName: 'Phạm Quốc Huy', payableAmount: 0 },
  { id: 19149, code: 'RS12609160010', type: 'RESCUE_ORDER', status: 'COMPLETED', statusLabel: 'Hoàn thành', eligible: true, customerName: 'Đỗ Minh Tuấn', payableAmount: 700000 },
  { id: 9001, code: 'RS32606260000080', type: 'PACKAGE_PURCHASE', status: 'PAID', statusLabel: 'Đã thanh toán', eligible: true, customerName: 'Ngô Tiến Sơn', payableAmount: 299000 },
  { id: 9002, code: 'RS32606250000079', type: 'PACKAGE_PURCHASE', status: 'PAID', statusLabel: 'Đã thanh toán', eligible: true, customerName: 'Vũ Thị Hằng', payableAmount: 499000 },
  { id: 9003, code: 'RS32606240000078', type: 'PACKAGE_PURCHASE', status: 'UNPAID', statusLabel: 'Chưa thanh toán', eligible: false, customerName: 'Hoàng Văn Nam', payableAmount: 299000 },
  { id: 9004, code: 'RS32606200000077', type: 'PACKAGE_PURCHASE', status: 'PAID', statusLabel: 'Đã thanh toán', eligible: true, customerName: 'Công ty TNHH Logistics An Khang', payableAmount: 2990000 },
  // Đơn/gói cho file demo 50 dòng (public/templates/demo_import_hoa_don_50.xlsx)
  ...DEMO_INVOICE_TARGETS,
  // Đơn/gói cho Xuất hóa đơn hàng loạt (file demo + các lượt xuất mẫu)
  ...BULK_DEMO_TARGETS,
  ...BULK_SEED_TARGETS,
];

export interface InvoiceRecord {
  invoiceId: number;
  objectType: InvoiceObjectType;
  objectId: number;
  objectCode: string;
  invoiceKind: InvoiceKind;
  invoiceStatus: InvoiceStatus;
  serial: string;
  invoiceCode: string;
  invoiceDate: string;
  secureId: string;
  invoiceLink: string;
  buyerType: InvoiceBuyerType;
  customerName: string;
  orgName: string;
  amount: number;
  tax: number;
  totalAmount: number;
  paymentMethod: string;
  issuedBy: string;
  sequence: number;
  sourceTransId: string;
  /** AUTO = hệ thống tự xuất; IMPORT = nhập từ Excel; BULK = xuất hàng loạt */
  source: 'AUTO' | 'IMPORT' | 'BULK';
  /** Mã lượt import (IHD…) hoặc mã lượt xuất hàng loạt (XHD…) */
  importCode?: string;
  createdAt: string;
  createdBy: string;
}

export const MOCK_EXISTING_INVOICES: InvoiceRecord[] = [
  {
    invoiceId: 211050,
    objectType: 'RESCUE_ORDER',
    objectId: 13542,
    objectCode: 'RS12608100015',
    invoiceKind: 'NEW',
    invoiceStatus: 'SIGNED',
    serial: '1C26TAA',
    invoiceCode: '00004501',
    invoiceDate: '10/08/2026',
    secureId: 'GJF_HM218DZK',
    invoiceLink: 'https://www.meinvoice.vn/tra-cuu/?sc=GJF_HM218DZK',
    buyerType: 'INDIVIDUAL',
    customerName: 'Lê Hoàng Long',
    orgName: 'Lê Hoàng Long',
    amount: 787037,
    tax: 62963,
    totalAmount: 850000,
    paymentMethod: 'Chuyển khoản',
    issuedBy: 'system',
    sequence: 1,
    sourceTransId: 'RS12608100015C01',
    source: 'AUTO',
    createdAt: '10/08/2026 17:20',
    createdBy: 'system',
  },
  {
    invoiceId: 211081,
    objectType: 'RESCUE_ORDER',
    objectId: 19149,
    objectCode: 'RS12609160010',
    invoiceKind: 'NEW',
    invoiceStatus: 'FAILED',
    serial: '1C26TAA',
    invoiceCode: '',
    invoiceDate: '',
    secureId: '',
    invoiceLink: '',
    buyerType: 'INDIVIDUAL',
    customerName: 'Đỗ Minh Tuấn',
    orgName: 'Đỗ Minh Tuấn',
    amount: 648148,
    tax: 51852,
    totalAmount: 700000,
    paymentMethod: '',
    issuedBy: 'system',
    sequence: 1,
    sourceTransId: 'RS12609160010C01',
    source: 'AUTO',
    createdAt: '16/09/2026 10:02',
    createdBy: 'system',
  },
  {
    invoiceId: 210990,
    objectType: 'PACKAGE_PURCHASE',
    objectId: 9002,
    objectCode: 'RS32606250000079',
    invoiceKind: 'NEW',
    invoiceStatus: 'SIGNED',
    serial: '1C26TAA',
    invoiceCode: '00004450',
    invoiceDate: '25/06/2026',
    secureId: 'PKFWH972WB9R',
    invoiceLink: 'https://www.meinvoice.vn/tra-cuu/?sc=PKFWH972WB9R',
    buyerType: 'INDIVIDUAL',
    customerName: 'Vũ Thị Hằng',
    orgName: 'Vũ Thị Hằng',
    amount: 462037,
    tax: 36963,
    totalAmount: 499000,
    paymentMethod: 'Ví VETC',
    issuedBy: 'system',
    sequence: 1,
    sourceTransId: 'RS32606250000079C01',
    source: 'AUTO',
    createdAt: '25/06/2026 09:41',
    createdBy: 'system',
  },
];

// ---------------------------------------------------------------------------
// Preview + validate
// ---------------------------------------------------------------------------

export type FieldMessages = Partial<Record<InvoiceImportField, string>>;

export interface InvoiceImportPreviewRow {
  id: string;
  excelRow: number;
  values: InvoiceImportValues;
  errors: FieldMessages;
  warnings: FieldMessages;
  /** Kết quả tra cứu đối tượng (nếu tìm thấy) */
  target?: InvoiceTargetObject;
  /** INSERT bản ghi mới, hoặc UPDATE đè lên hóa đơn chưa ký (FAILED/DRAFT/CREATED) của đối tượng */
  action?: 'INSERT' | 'UPDATE';
  updateInvoiceId?: number;
}

export const emptyValues = (): InvoiceImportValues =>
  Object.fromEntries(INVOICE_IMPORT_FIELDS.map((f) => [f, ''])) as InvoiceImportValues;

export const rowHasError = (row: { errors: FieldMessages }) => Object.keys(row.errors).length > 0;
export const rowHasWarning = (row: { warnings: FieldMessages }) => Object.keys(row.warnings).length > 0;

export const parseVnDate = (raw: string): Date | null => {
  const m = raw.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (d.getDate() !== Number(m[1]) || d.getMonth() !== Number(m[2]) - 1) return null;
  return d;
};

export const formatVnDate = (d: Date) =>
  `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

/** Nhận số dạng "462,963" / "462.963" / "462963" / -100000. Trả null nếu không phải số. */
export const parseMoney = (raw: string): number | null => {
  const s = raw.trim().replace(/\s|đ|vnđ|vnd/gi, '');
  if (!s) return null;
  const normalized = /^-?\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(/,/g, '');
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
};

export const formatMoney = (n: number) => n.toLocaleString('vi-VN');

const SERIAL_PATTERN = /^[0-9][A-Z][0-9]{2}[A-Z]{3}$/;

/** Chuẩn hóa giá trị đọc từ Excel trước khi kiểm tra (map nhãn → enum, pad số HĐ, upper case ký hiệu). */
export const normalizeValues = (raw: InvoiceImportValues): InvoiceImportValues => {
  const v = { ...raw };
  (Object.keys(v) as InvoiceImportField[]).forEach((k) => {
    v[k] = String(v[k] ?? '').trim();
  });
  v.objectType = matchOption(OBJECT_TYPE_OPTIONS, v.objectType) || v.objectType;
  v.invoiceKind = matchOption(INVOICE_KIND_OPTIONS, v.invoiceKind) || v.invoiceKind;
  v.buyerType = matchOption(BUYER_TYPE_OPTIONS, v.buyerType) || v.buyerType;
  v.objectCode = v.objectCode.toUpperCase();
  v.serial = v.serial.toUpperCase();
  if (/^\d{1,8}$/.test(v.invoiceCode)) v.invoiceCode = v.invoiceCode.padStart(8, '0');
  if (/^\d{1,8}$/.test(v.originalInvoiceCode)) v.originalInvoiceCode = v.originalInvoiceCode.padStart(8, '0');
  return v;
};

interface ValidateContext {
  targets: InvoiceTargetObject[];
  existing: InvoiceRecord[];
  today?: Date;
}

/** Kiểm tra một dòng độc lập (chưa xét trùng trong file). */
export const validateRow = (values: InvoiceImportValues, ctx: ValidateContext) => {
  const errors: FieldMessages = {};
  const warnings: FieldMessages = {};
  const today = ctx.today ?? new Date();
  let target: InvoiceTargetObject | undefined;
  let action: 'INSERT' | 'UPDATE' = 'INSERT';
  let updateInvoiceId: number | undefined;

  INVOICE_IMPORT_COLUMNS.forEach((col) => {
    if (col.required === 'Có' && !values[col.field]) errors[col.field] = 'Bắt buộc nhập';
  });

  if (values.objectType && !OBJECT_TYPE_OPTIONS.some((o) => o.value === values.objectType))
    errors.objectType = 'Chỉ nhận "Đơn cứu hộ" hoặc "Gói cứu hộ"';
  if (values.invoiceKind && !INVOICE_KIND_OPTIONS.some((o) => o.value === values.invoiceKind))
    errors.invoiceKind = 'Chỉ nhận Gốc / Điều chỉnh / Thay thế';
  if (values.buyerType && !BUYER_TYPE_OPTIONS.some((o) => o.value === values.buyerType))
    errors.buyerType = 'Chỉ nhận "Cá nhân" hoặc "Doanh nghiệp"';

  // Đối tượng
  if (values.objectCode && !errors.objectType) {
    target = ctx.targets.find((t) => t.code === values.objectCode);
    if (!target) {
      errors.objectCode = 'Không tìm thấy mã trên hệ thống';
    } else if (values.objectType && target.type !== values.objectType) {
      errors.objectCode = `Mã này là ${labelOf(OBJECT_TYPE_OPTIONS, target.type)}, không khớp Loại đối tượng`;
    } else if (!target.eligible) {
      errors.objectCode =
        target.type === 'RESCUE_ORDER'
          ? `Đơn đang ${target.statusLabel}, chỉ nhận đơn Hoàn thành`
          : `Gói ${target.statusLabel}, chỉ nhận gói đã thanh toán`;
    }
  }

  // Ký hiệu / số
  if (values.serial && !SERIAL_PATTERN.test(values.serial)) errors.serial = 'Sai định dạng ký hiệu (VD: 1C26TAA)';
  if (values.invoiceCode && !/^\d{8}$/.test(values.invoiceCode)) errors.invoiceCode = 'Chỉ gồm chữ số, tối đa 8 số';
  if (values.serial && values.invoiceCode && !errors.serial && !errors.invoiceCode) {
    const dup = ctx.existing.find((i) => i.serial === values.serial && i.invoiceCode === values.invoiceCode);
    if (dup) errors.invoiceCode = `Ký hiệu + số đã tồn tại trên hệ thống (${dup.objectCode})`;
  }

  // Ngày
  if (values.invoiceDate) {
    const d = parseVnDate(values.invoiceDate);
    if (!d) errors.invoiceDate = 'Sai định dạng dd/MM/yyyy';
    else {
      const end = new Date(today);
      end.setHours(23, 59, 59, 999);
      if (d > end) errors.invoiceDate = 'Ngày hóa đơn không được sau hôm nay';
    }
  }

  if (values.invoiceLink && !/^https?:\/\//i.test(values.invoiceLink)) errors.invoiceLink = 'Link phải bắt đầu bằng http(s)://';

  // Người mua
  if (values.buyerType === 'CORPORATE' && !values.orgName) errors.orgName = 'Bắt buộc với Doanh nghiệp';

  // Tiền
  const amount = values.amount ? parseMoney(values.amount) : null;
  const tax = values.tax ? parseMoney(values.tax) : null;
  const total = values.totalAmount ? parseMoney(values.totalAmount) : null;
  const allowNegative = values.invoiceKind === 'ADJUST';
  ([['amount', amount], ['tax', tax], ['totalAmount', total]] as const).forEach(([f, n]) => {
    if (!values[f]) return;
    if (n === null) errors[f] = 'Phải là số';
    else if (n < 0 && !allowNegative) errors[f] = 'Không được âm (chỉ HĐ Điều chỉnh)';
  });
  if (amount !== null && tax !== null && total !== null && !errors.totalAmount && Math.abs(amount + tax - total) > 1)
    errors.totalAmount = `Phải bằng tiền trước thuế + thuế (${formatMoney(amount + tax)})`;

  // Quan hệ với hóa đơn đã có của đối tượng
  if (target && !errors.objectCode) {
    const ofTarget = ctx.existing.filter((i) => i.objectType === target!.type && i.objectId === target!.id);
    const signed = ofTarget.filter((i) => i.invoiceStatus === 'SIGNED' || i.invoiceStatus === 'ADJUSTED');
    const unsigned = ofTarget.find((i) => ['FAILED', 'DRAFT', 'CREATED'].includes(i.invoiceStatus));

    if (values.invoiceKind === 'NEW') {
      if (signed.some((i) => i.invoiceKind === 'NEW')) {
        errors.invoiceKind = 'Đối tượng đã có hóa đơn gốc đã ký — dùng Điều chỉnh/Thay thế';
      } else if (unsigned) {
        action = 'UPDATE';
        updateInvoiceId = unsigned.invoiceId;
        warnings.objectCode = `Sẽ ghi đè hóa đơn #${unsigned.invoiceId} đang ${unsigned.invoiceStatus}`;
      }
      if (total !== null && !errors.totalAmount && target.payableAmount > 0 && Math.abs(total - target.payableAmount) > 1)
        warnings.totalAmount = `Lệch số tiền phải thu trên hệ thống (${formatMoney(target.payableAmount)})`;
    }

    if (values.invoiceKind === 'ADJUST' || values.invoiceKind === 'REPLACE') {
      if (!values.originalInvoiceCode) errors.originalInvoiceCode = 'Bắt buộc với Điều chỉnh/Thay thế';
      else if (!signed.some((i) => i.invoiceCode === values.originalInvoiceCode))
        errors.originalInvoiceCode = 'Không phải hóa đơn đã ký của đơn/gói này';
    }
  }
  if (values.invoiceKind === 'NEW' && values.originalInvoiceCode)
    warnings.originalInvoiceCode = 'Hóa đơn Gốc không cần số HĐ gốc — sẽ bỏ qua';

  if (target && !errors.objectCode && values.customerName && stripVn(values.customerName) !== stripVn(target.customerName) && !errors.customerName)
    warnings.customerName = `Khác tên khách trên hệ thống (${target.customerName})`;

  return { errors, warnings, target, action, updateInvoiceId };
};

/** Kiểm tra toàn bộ preview: từng dòng + trùng trong file. */
export const validateAll = (
  rows: Array<Pick<InvoiceImportPreviewRow, 'id' | 'excelRow' | 'values'>>,
  ctx: ValidateContext,
): InvoiceImportPreviewRow[] => {
  const result: InvoiceImportPreviewRow[] = rows.map((r) => ({ ...r, ...validateRow(normalizeValues(r.values), ctx) }));
  const seenNumber = new Map<string, number>();
  const seenNewTarget = new Map<string, number>();
  result.forEach((r) => {
    const v = normalizeValues(r.values);
    if (v.serial && v.invoiceCode) {
      const key = `${v.serial}|${v.invoiceCode}`;
      if (seenNumber.has(key) && !r.errors.invoiceCode) r.errors.invoiceCode = `Trùng ký hiệu + số với dòng ${seenNumber.get(key)}`;
      else seenNumber.set(key, r.excelRow);
    }
    if (v.invoiceKind === 'NEW' && v.objectCode) {
      if (seenNewTarget.has(v.objectCode) && !r.errors.objectCode)
        r.errors.objectCode = `Đã có hóa đơn Gốc cho mã này ở dòng ${seenNewTarget.get(v.objectCode)}`;
      else seenNewTarget.set(v.objectCode, r.excelRow);
    }
  });
  return result;
};

// ---------------------------------------------------------------------------
// Lượt import
// ---------------------------------------------------------------------------

export type InvoiceImportBatchStatus = 'success' | 'partial' | 'failed';

export interface InvoiceImportBatch {
  id: string;
  importCode: string;
  fileName: string;
  totalRows: number;
  successRows: number;
  errorRows: number;
  rescueOrderRows: number;
  packageRows: number;
  status: InvoiceImportBatchStatus;
  createdAt: string;
  createdBy: string;
}

export interface InvoiceImportLine {
  id: string;
  importCode: string;
  excelRow: number;
  values: InvoiceImportValues;
  errors: FieldMessages;
  result: 'success' | 'failed';
  invoiceId?: number;
  action?: 'INSERT' | 'UPDATE';
}

export const MOCK_INVOICE_IMPORT_BATCHES: InvoiceImportBatch[] = [
  {
    id: 'b2',
    importCode: 'IHD261202-002',
    fileName: 'hoa_don_misa_thang_11.xlsx',
    totalRows: 3,
    successRows: 2,
    errorRows: 1,
    rescueOrderRows: 2,
    packageRows: 1,
    status: 'partial',
    createdAt: '02/12/2026 15:12',
    createdBy: 'lytd2',
  },
  {
    id: 'b1',
    importCode: 'IHD261128-001',
    fileName: 'hoa_don_goi_doanh_nghiep.xlsx',
    totalRows: 1,
    successRows: 1,
    errorRows: 0,
    rescueOrderRows: 0,
    packageRows: 1,
    status: 'success',
    createdAt: '28/11/2026 09:30',
    createdBy: 'lytd2',
  },
];

const v = (partial: Partial<InvoiceImportValues>): InvoiceImportValues => ({ ...emptyValues(), ...partial });

export const MOCK_INVOICE_IMPORT_LINES: InvoiceImportLine[] = [
  {
    id: 'l1',
    importCode: 'IHD261128-001',
    excelRow: 2,
    result: 'success',
    invoiceId: 211100,
    action: 'INSERT',
    errors: {},
    values: v({
      objectType: 'PACKAGE_PURCHASE', objectCode: 'RS32606200000077', invoiceKind: 'NEW', serial: '1C26TAA',
      invoiceCode: '00004700', invoiceDate: '27/11/2026', secureId: 'LK2HF9QW0ZT1',
      invoiceLink: 'https://www.meinvoice.vn/tra-cuu/?sc=LK2HF9QW0ZT1', buyerType: 'CORPORATE',
      customerName: 'Trần Văn Bình', orgName: 'Công ty TNHH Logistics An Khang', amount: '2768519', tax: '221481',
      totalAmount: '2990000', paymentMethod: 'Chuyển khoản', issuedBy: 'lytd2',
    }),
  },
  {
    id: 'l2',
    importCode: 'IHD261202-002',
    excelRow: 2,
    result: 'success',
    invoiceId: 211101,
    action: 'INSERT',
    errors: {},
    values: v({
      objectType: 'RESCUE_ORDER', objectCode: 'RS12608300060', invoiceKind: 'NEW', serial: '1C26TAA',
      invoiceCode: '00004701', invoiceDate: '01/12/2026', secureId: 'EPF5HRAP9LEJ',
      invoiceLink: 'https://www.meinvoice.vn/tra-cuu/?sc=EPF5HRAP9LEJ', buyerType: 'INDIVIDUAL',
      customerName: 'Trần Thị Mai', orgName: 'Trần Thị Mai', amount: '1157407', tax: '92593',
      totalAmount: '1250000', paymentMethod: 'Chuyển khoản/Tiền mặt', issuedBy: 'lytd2',
    }),
  },
  {
    id: 'l3',
    importCode: 'IHD261202-002',
    excelRow: 3,
    result: 'success',
    invoiceId: 211102,
    action: 'INSERT',
    errors: {},
    values: v({
      objectType: 'PACKAGE_PURCHASE', objectCode: 'RS32606260000080', invoiceKind: 'NEW', serial: '1C26TAA',
      invoiceCode: '00004702', invoiceDate: '01/12/2026', secureId: '3VFKH1G690AR',
      invoiceLink: 'https://www.meinvoice.vn/tra-cuu/?sc=3VFKH1G690AR', buyerType: 'INDIVIDUAL',
      customerName: 'Ngô Tiến Sơn', orgName: 'Ngô Tiến Sơn', amount: '276852', tax: '22148',
      totalAmount: '299000', paymentMethod: 'Chuyển khoản', issuedBy: 'lytd2',
    }),
  },
  {
    id: 'l4',
    importCode: 'IHD261202-002',
    excelRow: 4,
    result: 'failed',
    errors: { objectCode: 'Đơn đang Đang xử lý, chỉ nhận đơn Hoàn thành' },
    values: v({
      objectType: 'RESCUE_ORDER', objectCode: 'RS12608220046', invoiceKind: 'NEW', serial: '1C26TAA',
      invoiceCode: '00004703', invoiceDate: '01/12/2026', secureId: 'Q_FXHE2PLXME', buyerType: 'INDIVIDUAL',
      customerName: 'Phạm Quốc Huy', amount: '555556', tax: '44444', totalAmount: '600000',
    }),
  },
];

/** Hóa đơn sinh ra từ các lượt import mẫu — để tab "Hóa đơn" có dữ liệu. */
export const buildRecordFromValues = (
  values: InvoiceImportValues,
  target: InvoiceTargetObject,
  opts: { invoiceId: number; sequence: number; importCode: string; createdAt: string; createdBy: string },
): InvoiceRecord => ({
  invoiceId: opts.invoiceId,
  objectType: target.type,
  objectId: target.id,
  objectCode: target.code,
  invoiceKind: values.invoiceKind as InvoiceKind,
  invoiceStatus: 'SIGNED',
  serial: values.serial,
  invoiceCode: values.invoiceCode,
  invoiceDate: values.invoiceDate,
  secureId: values.secureId,
  invoiceLink: values.invoiceLink || `https://www.meinvoice.vn/tra-cuu/?sc=${values.secureId}`,
  buyerType: values.buyerType as InvoiceBuyerType,
  customerName: values.customerName,
  orgName: values.orgName || values.customerName,
  amount: parseMoney(values.amount) ?? 0,
  tax: parseMoney(values.tax) ?? 0,
  totalAmount: parseMoney(values.totalAmount) ?? 0,
  paymentMethod: values.paymentMethod,
  issuedBy: values.issuedBy || opts.createdBy,
  sequence: opts.sequence,
  sourceTransId: `${target.code}C${String(opts.sequence).padStart(2, '0')}`,
  source: 'IMPORT',
  importCode: opts.importCode,
  createdAt: opts.createdAt,
  createdBy: opts.createdBy,
});

export const MOCK_IMPORTED_INVOICES: InvoiceRecord[] = MOCK_INVOICE_IMPORT_LINES.filter((l) => l.result === 'success').map(
  (l) => {
    const target = MOCK_INVOICE_TARGETS.find((t) => t.code === l.values.objectCode)!;
    const batch = MOCK_INVOICE_IMPORT_BATCHES.find((b) => b.importCode === l.importCode)!;
    return buildRecordFromValues(l.values, target, {
      invoiceId: l.invoiceId!,
      sequence: 1,
      importCode: l.importCode,
      createdAt: batch.createdAt,
      createdBy: batch.createdBy,
    });
  },
);

/** Dòng mẫu dùng cho file template (trùng với example ở INVOICE_IMPORT_COLUMNS + 2 dòng minh họa khác). */
export const TEMPLATE_SAMPLE_ROWS: InvoiceImportValues[] = [
  v(Object.fromEntries(INVOICE_IMPORT_COLUMNS.map((c) => [c.field, c.example])) as Partial<InvoiceImportValues>),
  v({
    objectType: 'Gói cứu hộ', objectCode: 'RS32606200000077', invoiceKind: 'Gốc', serial: '1C26TAA', invoiceCode: '4564',
    invoiceDate: '21/08/2026', secureId: 'EPF5HRAP9LEJ', buyerType: 'Doanh nghiệp', customerName: 'Trần Văn Bình',
    orgName: 'Công ty TNHH Logistics An Khang', amount: '2768519', tax: '221481', totalAmount: '2990000',
    paymentMethod: 'Chuyển khoản',
  }),
  v({
    objectType: 'Đơn cứu hộ', objectCode: 'RS12608100015', invoiceKind: 'Điều chỉnh', originalInvoiceCode: '00004501',
    serial: '1C26TAA', invoiceCode: '4565', invoiceDate: '22/08/2026', secureId: '3VFKH1G690AR', buyerType: 'Cá nhân',
    customerName: 'Lê Hoàng Long', amount: '-92593', tax: '-7407', totalAmount: '-100000', paymentMethod: 'Chuyển khoản',
  }),
];
