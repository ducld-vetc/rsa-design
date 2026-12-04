import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import AppSelect from '../shared/AppSelect';
import { CombinedSearchBar } from './rescue-partner-admin/adminUi';
import {
  BUYER_TYPE_OPTIONS,
  MOCK_INVOICE_TARGETS,
  OBJECT_TYPE_OPTIONS,
  formatMoney,
  labelOf,
  parseMoney,
  type InvoiceRecord,
} from '../data/invoiceImportMockData';
import {
  BULK_BATCH_STATUS,
  BULK_FIELDS,
  BULK_FIELD_TO_HEADER,
  BULK_HOLD_MS,
  BULK_ISSUE_COLUMNS,
  BULK_LINE_STATUS,
  BULK_VAT_RATE,
  batchStatus,
  buildIssuedInvoice,
  buildReservations,
  bulkHasError,
  bulkHasWarning,
  effectiveLineStatus,
  emptyBulkValues,
  formatRemain,
  normalizeBulkValues,
  randomSecureId,
  splitVat,
  stampOf,
  validateBulkAll,
  validateBulkRow,
  valuesFromTarget,
  type BulkField,
  type BulkIssueBatch,
  type BulkIssueLine,
  type BulkValues,
} from '../data/invoiceBulkIssueMockData';

const TEMPLATE_URL = '/templates/mau_xuat_hoa_don_hang_loat.xlsx';
const DEMO_URL = '/templates/demo_xuat_hoa_don_hang_loat.xlsx';
const MAX_ROWS = 1000;
const ISSUE_DELAY_MS = 1200;

const STEPS = ['Import dữ liệu', 'Xem dữ liệu', 'Kiểm tra', 'Xuất hóa đơn'];

const SELECT_FIELDS: Partial<Record<BulkField, Array<{ value: string; label: string }>>> = {
  objectType: OBJECT_TYPE_OPTIONS,
  buyerType: BUYER_TYPE_OPTIONS,
};

const colWidth = (f: BulkField) => {
  if (f === 'orgName' || f === 'address' || f === 'email') return 'min-w-[220px]';
  if (f === 'customerName' || f === 'objectCode' || f === 'paymentMethod') return 'min-w-[170px]';
  return 'min-w-[130px]';
};

const stripHeader = (s: string) =>
  String(s ?? '')
    .replace(/\*/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

const displayValue = (f: BulkField, value: string) => {
  if (!value) return '—';
  const options = SELECT_FIELDS[f];
  if (options) return labelOf(options, value);
  if (f === 'totalAmount') {
    const n = parseMoney(value);
    return n === null ? value : formatMoney(n);
  }
  return value;
};

/** Cột bảng bước 4 — mỗi thông tin 1 cột (trải phẳng) */
const STEP4_COLUMNS: Array<{ key: string; label: string; align?: 'right' | 'center'; width: string }> = [
  { key: 'row', label: 'Dòng', align: 'center', width: 'min-w-[56px]' },
  { key: 'status', label: 'Trạng thái', align: 'center', width: 'min-w-[100px]' },
  { key: 'code', label: 'Mã đơn / Mã mua gói', width: 'min-w-[170px]' },
  { key: 'objectType', label: 'Loại đối tượng', width: 'min-w-[110px]' },
  { key: 'action', label: 'Hành động', width: 'min-w-[130px]' },
  { key: 'buyerType', label: 'Đối tượng mua', width: 'min-w-[110px]' },
  { key: 'customerName', label: 'Tên người mua', width: 'min-w-[170px]' },
  { key: 'orgName', label: 'Tên đơn vị', width: 'min-w-[240px]' },
  { key: 'taxCode', label: 'Mã số thuế', width: 'min-w-[120px]' },
  { key: 'address', label: 'Địa chỉ', width: 'min-w-[240px]' },
  { key: 'email', label: 'Email nhận hóa đơn', width: 'min-w-[220px]' },
  { key: 'phone', label: 'Số điện thoại', width: 'min-w-[110px]' },
  { key: 'paymentMethod', label: 'Hình thức thanh toán', width: 'min-w-[150px]' },
  { key: 'amount', label: 'Trước thuế', align: 'right', width: 'min-w-[100px]' },
  { key: 'tax', label: 'Thuế GTGT', align: 'right', width: 'min-w-[90px]' },
  { key: 'total', label: 'Tổng tiền', align: 'right', width: 'min-w-[100px]' },
  { key: 'invoiceNo', label: 'Số hóa đơn', width: 'min-w-[150px]' },
  { key: 'invoiceId', label: 'ID hóa đơn', width: 'min-w-[90px]' },
  { key: 'issuedAt', label: 'Thời gian xuất', width: 'min-w-[130px]' },
  { key: 'issuedBy', label: 'Người xuất', width: 'min-w-[90px]' },
  { key: 'note', label: 'Ghi chú', width: 'min-w-[260px]' },
];

const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/**
 * Mock bản thể hiện hóa đơn (HTML) để mở ở tab mới.
 * Thực tế: Chờ xuất → gọi phần mềm hóa đơn sinh file preview (PDF) rồi mở fileUrl; Đã xuất → mở invoice_link.
 */
const buildPreviewHtml = (l: BulkIssueLine, statusLabel: string) => {
  const total = parseMoney(l.values.totalAmount) ?? 0;
  const { amount, tax } = splitVat(total);
  const corporate = l.values.buyerType === 'CORPORATE';
  const item =
    l.values.objectType === 'PACKAGE_PURCHASE'
      ? `Gói dịch vụ cứu hộ - Mã mua gói ${l.values.objectCode}`
      : `Dịch vụ cứu hộ - Mã đơn ${l.values.objectCode}`;
  const info: Array<[string, string]> = [
    ['Đơn vị bán', 'VETC (theo cấu hình đơn vị bán trên phần mềm hóa đơn)'],
    ['Họ tên người mua', l.values.customerName],
    ...(corporate ? ([['Tên đơn vị', l.values.orgName], ['Mã số thuế', l.values.taxCode]] as Array<[string, string]>) : []),
    ['Địa chỉ', l.values.address || '—'],
    ['Số điện thoại', l.values.phone || '—'],
    ['Email nhận hóa đơn', l.values.email || '—'],
    ['Hình thức thanh toán', l.values.paymentMethod || '—'],
  ];
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Preview hóa đơn ${esc(l.values.objectCode)}</title>
<style>body{font-family:system-ui,sans-serif;background:#f3f4f6;margin:0;padding:32px;color:#374151}
.paper{max-width:760px;margin:auto;background:#fff;border:1px solid #e5e7eb;padding:40px;box-shadow:0 1px 4px rgba(0,0,0,.06)}
.draft{color:#b45309;background:#fffbeb;border:1px solid #fde68a;padding:6px 10px;border-radius:4px;font-size:12px;margin-bottom:16px}
h1{text-align:center;font-size:20px;margin:0}.sub{text-align:center;font-size:12px;color:#6b7280;margin:4px 0}
.grid{display:grid;grid-template-columns:180px 1fr;gap:4px 12px;font-size:13px;margin-top:20px}.grid span:nth-child(odd){color:#6b7280}
table{width:100%;border-collapse:collapse;margin-top:20px;font-size:13px}th,td{border:1px solid #d1d5db;padding:6px 8px}th{background:#f9fafb}
.r{text-align:right}.c{text-align:center}.sum{margin-left:auto;width:300px;font-size:13px;margin-top:12px}.sum div{display:flex;justify-content:space-between;padding:2px 0}
.tot{border-top:1px solid #d1d5db;font-weight:700;margin-top:4px;padding-top:6px!important}</style></head><body><div class="paper">
<div class="draft">Bản xem trước · ${esc(statusLabel)} · Số hóa đơn được cấp khi phần mềm hóa đơn ký</div>
<h1>HÓA ĐƠN GIÁ TRỊ GIA TĂNG</h1><p class="sub">(Bản thể hiện của hóa đơn điện tử)</p><p class="sub">Ký hiệu: <b>1C26TAA</b> · Số: <b>Cấp khi ký</b></p>
<div class="grid">${info.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div>
<table><thead><tr><th>STT</th><th>Tên hàng hóa, dịch vụ</th><th>ĐVT</th><th>SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead>
<tbody><tr><td class="c">1</td><td>${esc(item)}</td><td class="c">Lần</td><td class="c">1</td><td class="r">${formatMoney(amount)}</td><td class="r">${formatMoney(amount)}</td></tr></tbody></table>
<div class="sum"><div><span>Cộng tiền hàng</span><span>${formatMoney(amount)}</span></div><div><span>Thuế GTGT (${Math.round(BULK_VAT_RATE * 100)}%)</span><span>${formatMoney(tax)}</span></div>
<div class="tot"><span>Tổng tiền thanh toán</span><span>${formatMoney(total)} đ</span></div></div></div></body></html>`;
};

const SectionHeader = ({ title, icon }: { title: string; icon?: React.ReactNode }) => (
  <div className="bg-vetc-green text-white px-4 py-2 flex items-center space-x-2 font-bold text-sm uppercase tracking-wide">
    {icon}
    <span>{title}</span>
  </div>
);

const Badge: React.FC<{ label: string; className: string }> = ({ label, className }) => (
  <span className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${className}`}>
    {label}
  </span>
);

const inputClass =
  'w-full border rounded px-3 py-1.5 text-sm outline-none focus:border-vetc-green placeholder:text-gray-400';
const labelClass = 'block text-xs font-semibold text-gray-600 mb-1';
const primaryBtnClass =
  'flex items-center space-x-2 bg-vetc-green text-white px-5 py-2 rounded font-bold text-sm hover:bg-green-700 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed';
const outlineBtnClass =
  'flex items-center space-x-2 bg-white text-gray-600 border border-gray-200 px-4 py-2 rounded font-bold text-sm hover:border-vetc-green hover:text-vetc-green transition-all disabled:opacity-50 disabled:cursor-not-allowed';
const thClass = 'px-3 py-2 text-left font-bold border-r whitespace-nowrap';
const compactPrimary =
  'inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded bg-vetc-green px-3 text-xs font-bold text-white hover:bg-green-700';
const compactOutline =
  'inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded border border-gray-200 bg-white px-3 text-xs font-bold text-gray-600 hover:border-vetc-green hover:text-vetc-green disabled:cursor-not-allowed disabled:opacity-40';

interface Props {
  currentUser: string;
  invoices: InvoiceRecord[];
  setInvoices: React.Dispatch<React.SetStateAction<InvoiceRecord[]>>;
  /** Giữ ở trang cha để không mất khi chuyển tab */
  batches: BulkIssueBatch[];
  setBatches: React.Dispatch<React.SetStateAction<BulkIssueBatch[]>>;
  /** Báo cho trang cha ẩn header/tab khi đang ở trong lượt xuất */
  onWizardChange: (active: boolean) => void;
}

const InvoiceBulkIssue: React.FC<Props> = ({ currentUser, invoices, setInvoices, batches, setBatches, onWizardChange }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [wizard, setWizard] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [fileError, setFileError] = useState('');
  const [notice, setNotice] = useState('');
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);
  const [rowNotice, setRowNotice] = useState<Record<string, string>>({});

  const [fCode, setFCode] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [sField, setSField] = useState<'batchCode' | 'fileName'>('batchCode');
  const [sDraft, setSDraft] = useState('');
  const [fCodeField, setFCodeField] = useState<'batchCode' | 'fileName'>('batchCode');
  const applySearch = () => {
    setFCode(sDraft);
    setFCodeField(sField);
  };

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => onWizardChange(wizard), [wizard, onWizardChange]);

  const batch = batches.find((b) => b.id === activeId) ?? null;

  const flash = (m: string) => {
    setNotice(m);
    window.setTimeout(() => setNotice(''), 6000);
  };

  const patchBatch = (id: string, fn: (b: BulkIssueBatch) => BulkIssueBatch) =>
    setBatches((prev) => prev.map((b) => (b.id === id ? fn(b) : b)));

  const ctxFor = (b: BulkIssueBatch | null, existing = invoices) => ({
    targets: MOCK_INVOICE_TARGETS,
    existing,
    reserved: buildReservations(batches, now, b?.id),
  });

  // Kết quả kiểm tra bước 3: lưu trên từng dòng, chỉ cập nhật khi ấn Kiểm tra (dòng / hàng loạt / tất cả)
  const lines3 = batch && batch.step === 3 ? batch.lines : [];
  const uncheckedRows = lines3.filter((r) => r.dirty);
  const errorRows = lines3.filter((r) => !r.dirty && bulkHasError(r));
  const warnRows = lines3.filter((r) => !r.dirty && !bulkHasError(r) && bulkHasWarning(r));
  const okRows = lines3.filter((r) => !r.dirty && !bulkHasError(r));

  /** Chạy kiểm tra (gồm trùng trong file) và ghi kết quả vào các dòng ids; ids = null → tất cả. */
  const applyCheck = (b: BulkIssueBatch, lines: BulkIssueLine[], ids: Set<string> | null) => {
    const res = validateBulkAll(lines, ctxFor(b));
    return lines.map((l, i) => (ids && !ids.has(l.id) ? l : { ...res[i], status: l.status, dirty: false }));
  };

  // ------------------------------------------------------------------ đọc file
  const readFile = async (file: File): Promise<Array<{ excelRow: number; values: BulkValues }> | null> => {
    setFileError('');
    if (!/\.xlsx?$/i.test(file.name)) {
      setFileError('Chỉ hỗ trợ file .xlsx hoặc .xls');
      return null;
    }
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const sheetName = wb.SheetNames.find((n) => stripHeader(n) === 'xuathoadon') ?? wb.SheetNames[0];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
        header: 1,
        raw: false,
        defval: '',
        blankrows: false,
      });
      const header = ((matrix[0] ?? []) as unknown[]).map((h) => stripHeader(String(h)));
      const missing = BULK_ISSUE_COLUMNS.filter((c) => !header.includes(stripHeader(c.header)));
      if (missing.length) {
        setFileError(`File không đúng mẫu — thiếu cột: ${missing.map((c) => c.header).join(', ')}. Vui lòng tải file mẫu.`);
        return null;
      }
      const index = Object.fromEntries(
        BULK_ISSUE_COLUMNS.map((c) => [c.field, header.indexOf(stripHeader(c.header))]),
      ) as Record<BulkField, number>;
      const rows = matrix
        .slice(1)
        .map((cells, i) => {
          const values = emptyBulkValues();
          BULK_FIELDS.forEach((f) => {
            values[f] = String((cells as unknown[])[index[f]] ?? '').trim();
          });
          return { excelRow: i + 2, values };
        })
        .filter((r) => BULK_FIELDS.some((f) => r.values[f]));
      if (!rows.length) {
        setFileError('File không có dòng dữ liệu nào.');
        return null;
      }
      if (rows.length > MAX_ROWS) {
        setFileError(`File có ${rows.length} dòng, vượt giới hạn ${MAX_ROWS} dòng mỗi lượt.`);
        return null;
      }
      return rows;
    } catch {
      setFileError('Không đọc được file. Kiểm tra file có bị khóa mật khẩu hoặc hỏng không.');
      return null;
    }
  };

  const toLines = (rows: Array<{ excelRow: number; values: BulkValues }>, prefix: string): BulkIssueLine[] =>
    rows.map((r, i) => ({
      id: `${prefix}-${i}-${Date.now()}`,
      excelRow: r.excelRow,
      values: normalizeBulkValues(r.values),
      errors: {},
      warnings: {},
      status: 'PENDING',
    }));

  const onPickFile = async (file: File | null) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    const rows = await readFile(file);
    if (!rows) return;
    if (batch && batch.step < 4) {
      // Tải lại file đã sửa → thay toàn bộ dòng của lượt, quay về bước Xem dữ liệu
      patchBatch(batch.id, (b) => ({ ...b, fileName: file.name, step: 2, lines: toLines(rows, b.id) }));
      setRowNotice({});
      flash(`Đã thay dữ liệu lượt ${batch.batchCode} bằng file ${file.name} (${rows.length} dòng).`);
      return;
    }
    const d = new Date();
    const prefix = `XHD${String(d.getFullYear()).slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    const seq = batches.filter((b) => b.batchCode.startsWith(prefix)).length + 1;
    const id = `xb-${Date.now()}`;
    const created: BulkIssueBatch = {
      id,
      batchCode: `${prefix}-${String(seq).padStart(3, '0')}`,
      fileName: file.name,
      createdAt: stampOf(Date.now()),
      createdBy: currentUser,
      step: 2,
      lines: toLines(rows, id),
    };
    setBatches((prev) => [created, ...prev]);
    setActiveId(id);
  };

  // ------------------------------------------------------------------ bước 3
  const startCheck = () => {
    if (!batch) return;
    patchBatch(batch.id, (b) => ({ ...b, step: 3, lines: applyCheck(b, b.lines, null) }));
    setSelected(new Set());
    setRowNotice({});
  };

  const patchLine = (lineId: string, field: BulkField, value: string) => {
    if (!batch) return;
    patchBatch(batch.id, (b) => ({
      ...b,
      lines: b.lines.map((l) => (l.id === lineId ? { ...l, values: { ...l.values, [field]: value }, dirty: true } : l)),
    }));
  };

  const checkLines = (lineIds: string[]) => {
    if (!batch || !lineIds.length) return;
    const ids = new Set(lineIds);
    const res = applyCheck(batch, batch.lines, ids);
    patchBatch(batch.id, (b) => ({ ...b, lines: res }));
    const err = res.filter((l) => ids.has(l.id) && bulkHasError(l)).length;
    const notes: Record<string, string> = {};
    lineIds.forEach((id) => (notes[id] = ''));
    setRowNotice((prev) => ({ ...prev, ...notes }));
    if (lineIds.length > 1) flash(`Đã kiểm tra ${lineIds.length} dòng: ${lineIds.length - err} hợp lệ, ${err} lỗi.`);
  };

  const deleteLines = (lineIds: string[]) => {
    if (!batch || !lineIds.length) return;
    patchBatch(batch.id, (b) => ({ ...b, lines: b.lines.filter((l) => !lineIds.includes(l.id)) }));
    setSelected((prev) => new Set([...prev].filter((id) => !lineIds.includes(id))));
    if (lineIds.length > 1) flash(`Đã xóa ${lineIds.length} dòng khỏi lượt.`);
  };

  /** Lấy thông tin từ đơn/gói rồi kiểm tra luôn các dòng vừa điền. */
  const fetchInfo = (lineIds: string[]) => {
    if (!batch || !lineIds.length) return;
    const notes: Record<string, string> = {};
    const filledValues = new Map<string, BulkValues>();
    batch.lines
      .filter((l) => lineIds.includes(l.id))
      .forEach((l) => {
        const code = l.values.objectCode.trim().toUpperCase();
        const target = code ? MOCK_INVOICE_TARGETS.find((t) => t.code === code) : undefined;
        if (!code) notes[l.id] = 'Nhập Mã đơn / Mã mua gói trước';
        else if (!target) notes[l.id] = 'Không tìm thấy mã trên hệ thống';
        else {
          filledValues.set(l.id, valuesFromTarget(target));
          notes[l.id] = 'Đã lấy thông tin từ ' + labelOf(OBJECT_TYPE_OPTIONS, target.type).toLowerCase();
        }
      });
    const filled = batch.lines.map((l) => (filledValues.has(l.id) ? { ...l, values: filledValues.get(l.id)! } : l));
    patchBatch(batch.id, (b) => ({ ...b, lines: applyCheck(b, filled, new Set(filledValues.keys())) }));
    setRowNotice((prev) => ({ ...prev, ...notes }));
    if (lineIds.length > 1) flash(`Đã lấy thông tin và kiểm tra ${filledValues.size}/${lineIds.length} dòng.`);
  };

  const downloadErrorFile = () => {
    if (!batch) return;
    const rows = batch.lines.map((r) => {
      const out: Record<string, string> = {};
      BULK_ISSUE_COLUMNS.forEach((c) => {
        const raw = r.values[c.field];
        const opts = SELECT_FIELDS[c.field];
        out[c.header + (c.required === 'Có' ? '*' : '')] = opts && raw ? labelOf(opts, raw) : raw;
      });
      out['Kết quả kiểm tra'] = r.dirty ? 'Chưa kiểm tra' : bulkHasError(r) ? 'Lỗi' : bulkHasWarning(r) ? 'Cảnh báo' : 'Hợp lệ';
      out['Chi tiết lỗi'] = r.dirty
        ? ''
        : [
            ...Object.entries(r.errors).map(([f, m]) => `${BULK_FIELD_TO_HEADER[f as BulkField]}: ${m}`),
            ...Object.entries(r.warnings).map(([f, m]) => `[Cảnh báo] ${BULK_FIELD_TO_HEADER[f as BulkField]}: ${m}`),
          ].join('\n');
      return out;
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [...BULK_ISSUE_COLUMNS.map(() => ({ wch: 20 })), { wch: 14 }, { wch: 60 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'XuatHoaDon');
    XLSX.writeFile(wb, `${batch.fileName.replace(/\.[^.]+$/, '')}_loi.xlsx`);
  };

  const finishCheck = () => {
    if (!batch || !batch.lines.length || errorRows.length || uncheckedRows.length) return;
    // BE kiểm tra lại toàn bộ trước khi giữ chỗ
    const res = applyCheck(batch, batch.lines, null);
    if (res.some((l) => bulkHasError(l))) {
      patchBatch(batch.id, (b) => ({ ...b, lines: res }));
      flash('Dữ liệu vừa thay đổi trên hệ thống, còn dòng lỗi. Vui lòng xem lại.');
      return;
    }
    const at = Date.now();
    patchBatch(batch.id, (b) => ({
      ...b,
      step: 4,
      checkedAt: at,
      expiresAt: at + BULK_HOLD_MS,
      lines: res.map((r) => ({ ...r, status: 'READY' as const })),
    }));
    setSelected(new Set());
    flash(`Kiểm tra xong ${res.length} dòng. Có 24 giờ để xuất, hết hạn lúc ${stampOf(at + BULK_HOLD_MS)}.`);
  };

  // ------------------------------------------------------------------ bước 4: preview (tab mới)
  const openPreview = (l: BulkIssueLine) => {
    if (!batch) return;
    const ls = effectiveLineStatus(l, batch, now);
    const inv = l.invoiceId ? invoices.find((x) => x.invoiceId === l.invoiceId) : undefined;
    if (ls === 'ISSUED' && inv?.invoiceLink) {
      window.open(inv.invoiceLink, '_blank', 'noopener,noreferrer');
      return;
    }
    const url = URL.createObjectURL(new Blob([buildPreviewHtml(l, BULK_LINE_STATUS[ls].label)], { type: 'text/html' }));
    window.open(url, '_blank');
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  // ------------------------------------------------------------------ bước 4: xuất
  const issue = (lineIds: string[]) => {
    if (!batch) return;
    if (batch.expiresAt && Date.now() > batch.expiresAt) {
      flash('Lượt xuất đã hết hạn, không thể xuất.');
      return;
    }
    const ctx = ctxFor(batch);
    let nextId = Math.max(...invoices.map((i) => i.invoiceId)) + 1;
    let nextNo = Math.max(...invoices.map((i) => Number(i.invoiceCode) || 0)) + 1;
    const stamp = stampOf(Date.now());
    const planned = new Map<string, InvoiceRecord>();
    const failed = new Map<string, string>();

    batch.lines
      .filter((l) => lineIds.includes(l.id) && l.status === 'READY')
      .forEach((l) => {
        // Kiểm tra lại với bảng invoice — cùng logic như Import
        const res = validateBulkRow(normalizeBulkValues(l.values), ctx);
        const firstErr = Object.entries(res.errors)[0];
        if (firstErr) {
          failed.set(l.id, `${BULK_FIELD_TO_HEADER[firstErr[0] as BulkField]}: ${firstErr[1]}`);
          return;
        }
        const target = res.target!;
        const old = res.action === 'UPDATE' ? invoices.find((i) => i.invoiceId === res.updateInvoiceId) : undefined;
        const sequence = old?.sequence ?? invoices.filter((i) => i.objectType === target.type && i.objectId === target.id).length + 1;
        const rec = buildIssuedInvoice({ ...l, target }, batch, {
          invoiceId: old?.invoiceId ?? nextId,
          invoiceCode: String(nextNo).padStart(8, '0'),
          sequence,
          secureId: randomSecureId(),
          at: stamp,
          by: currentUser,
        });
        if (!old) nextId += 1;
        nextNo += 1;
        planned.set(l.id, rec);
      });

    patchBatch(batch.id, (b) => ({
      ...b,
      lines: b.lines.map((l) =>
        failed.has(l.id)
          ? { ...l, status: 'FAILED', message: failed.get(l.id) }
          : planned.has(l.id)
            ? { ...l, status: 'ISSUING' }
            : l,
      ),
    }));
    setSelected(new Set());
    setConfirmIds(null);

    if (planned.size) {
      window.setTimeout(() => {
        setInvoices((prev) => {
          const replaced = new Set([...planned.values()].map((r) => r.invoiceId));
          return [...prev.filter((i) => !replaced.has(i.invoiceId)), ...planned.values()];
        });
        patchBatch(batch.id, (b) => ({
          ...b,
          lines: b.lines.map((l) => {
            const rec = planned.get(l.id);
            return rec
              ? { ...l, status: 'ISSUED', invoiceId: rec.invoiceId, invoiceCode: rec.invoiceCode, issuedAt: stamp, issuedBy: currentUser }
              : l;
          }),
        }));
      }, ISSUE_DELAY_MS);
    }
    flash(
      `Đã gửi xuất ${planned.size} hóa đơn` +
        (failed.size ? ` — ${failed.size} dòng không qua kiểm tra lại, chuyển Thất bại.` : '.'),
    );
  };

  // ------------------------------------------------------------------ điều hướng
  const openNew = () => {
    setActiveId(null);
    setFileError('');
    setRowNotice({});
    setWizard(true);
  };
  const openBatch = (b: BulkIssueBatch) => {
    setActiveId(b.id);
    setFileError('');
    setRowNotice({});
    setSelected(new Set());
    setOnlyProblems(false);
    setWizard(true);
  };
  const backToList = () => {
    setWizard(false);
    setActiveId(null);
  };

  const filtered = useMemo(
    () =>
      batches.filter(
        (b) =>
          (!fCode || (fCodeField === 'batchCode' ? b.batchCode : b.fileName).toLowerCase().includes(fCode.trim().toLowerCase())) &&
          (!fStatus || batchStatus(b, now) === fStatus),
      ),
    [batches, fCode, fCodeField, fStatus, now],
  );

  const counts = (b: BulkIssueBatch) => {
    const st = b.lines.map((l) => effectiveLineStatus(l, b, now));
    return {
      issued: st.filter((s) => s === 'ISSUED').length,
      ready: st.filter((s) => s === 'READY' || s === 'ISSUING').length,
      failed: st.filter((s) => s === 'FAILED').length,
      expired: st.filter((s) => s === 'EXPIRED').length,
    };
  };

  // ------------------------------------------------------------------ render
  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept=".xlsx,.xls"
      className="hidden"
      onChange={(e) => void onPickFile(e.target.files?.[0] ?? null)}
    />
  );

  if (!wizard) {
    return (
      <>
        {fileInput}
        {notice && (
          <div className="rounded border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-800">{notice}</div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <CombinedSearchBar
            field={sField}
            value={sDraft}
            options={[
              { value: 'batchCode', label: 'Mã lượt' },
              { value: 'fileName', label: 'Tên file' },
            ]}
            onFieldChange={(next) => {
              setSField(next);
              setSDraft('');
            }}
            onValueChange={setSDraft}
            onSubmit={applySearch}
          />
          <div className="w-40 shrink-0">
            <AppSelect
              options={[
                { value: '', label: 'Tất cả trạng thái' },
                ...Object.entries(BULK_BATCH_STATUS).map(([value, c]) => ({ value, label: c.label })),
              ]}
              value={fStatus}
              onChange={setFStatus}
              placeholder="Tất cả trạng thái"
            />
          </div>
          <button type="button" onClick={applySearch} className={compactPrimary}>
            <Search size={14} />
            <span>Tìm kiếm</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSDraft('');
              setFCode('');
              setFStatus('');
            }}
            disabled={!sDraft && !fCode && !fStatus}
            className={compactOutline}
          >
            <Trash2 size={14} />
            <span>Xóa lọc</span>
          </button>
          <button type="button" onClick={openNew} className={compactPrimary}>
            <Send size={14} />
            <span>Xuất hóa đơn hàng loạt</span>
          </button>
          <a href={TEMPLATE_URL} download className={compactOutline}>
            <Download size={14} />
            <span>Tải file mẫu</span>
          </a>
        </div>

        <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
          <div className="bg-vetc-green text-white px-4 py-2 font-bold text-sm uppercase tracking-wide">Danh sách lượt xuất hàng loạt</div>
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border-separate border-spacing-0 min-w-[1180px]">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="px-3 py-2 text-center w-10 font-bold border-r">STT</th>
                  <th className="px-3 py-2 text-center w-16 font-bold border-r">Thao tác</th>
                  <th className={thClass}>Mã lượt</th>
                  <th className={`${thClass} min-w-[200px]`}>Tên file</th>
                  <th className="px-3 py-2 text-center font-bold border-r">Tổng dòng</th>
                  <th className="px-3 py-2 text-center font-bold border-r">Đã xuất</th>
                  <th className="px-3 py-2 text-center font-bold border-r">Chờ xuất</th>
                  <th className="px-3 py-2 text-center font-bold border-r">Thất bại</th>
                  <th className="px-3 py-2 text-center font-bold border-r">Hết hạn</th>
                  <th className="px-3 py-2 text-center font-bold border-r">Trạng thái</th>
                  <th className={thClass}>Hạn xuất</th>
                  <th className="px-3 py-2 text-left font-bold">Ngày tạo</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((b, i) => {
                  const st = batchStatus(b, now);
                  const c = counts(b);
                  return (
                    <tr key={b.id} className={`align-top hover:bg-gray-100 ${i % 2 ? 'bg-gray-50' : 'bg-white'}`}>
                      <td className="px-3 py-2 text-center border-r border-t text-gray-600">{i + 1}</td>
                      <td className="px-3 py-2 border-r border-t text-center">
                        <button type="button" onClick={() => openBatch(b)} className="text-blue-500 hover:text-blue-700" title="Mở lượt">
                          <Eye size={15} />
                        </button>
                      </td>
                      <td className="px-3 py-2 border-r border-t">
                        <button type="button" onClick={() => openBatch(b)} className="font-bold text-blue-600 hover:underline">
                          {b.batchCode}
                        </button>
                        {st === 'CHECKING' && <div className="text-gray-500 mt-0.5">Bước {b.step}: {STEPS[b.step - 1]}</div>}
                      </td>
                      <td className="px-3 py-2 border-r border-t font-medium text-gray-800">{b.fileName}</td>
                      <td className="px-3 py-2 border-r border-t text-center">{b.lines.length}</td>
                      <td className="px-3 py-2 border-r border-t text-center font-bold text-vetc-green">{c.issued}</td>
                      <td className="px-3 py-2 border-r border-t text-center font-bold text-blue-600">{c.ready}</td>
                      <td className="px-3 py-2 border-r border-t text-center font-bold text-red-600">{c.failed}</td>
                      <td className="px-3 py-2 border-r border-t text-center text-gray-500">{c.expired}</td>
                      <td className="px-3 py-2 border-r border-t text-center">
                        <Badge {...BULK_BATCH_STATUS[st]} />
                      </td>
                      <td className="px-3 py-2 border-r border-t whitespace-nowrap">
                        {b.expiresAt ? (
                          <>
                            <div>{stampOf(b.expiresAt)}</div>
                            {st === 'READY' && (
                              <div className="text-blue-600 font-bold mt-0.5 inline-flex items-center gap-1">
                                <Clock size={11} /> Còn {formatRemain(b.expiresAt - now)}
                              </div>
                            )}
                          </>
                        ) : (
                          <span className="text-gray-400">Chưa kiểm tra xong</span>
                        )}
                      </td>
                      <td className="px-3 py-2 border-t">
                        <div>{b.createdAt}</div>
                        <div className="text-gray-500 mt-0.5">{b.createdBy}</div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={12} className="px-3 py-8 text-center text-gray-400 border-t">
                      Không tìm thấy dữ liệu phù hợp
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  // ============================== WIZARD ==============================
  const step = batch ? batch.step : 1;
  const st = batch ? batchStatus(batch, now) : 'CHECKING';
  const remain = batch?.expiresAt ? batch.expiresAt - now : 0;
  const issuable = batch && st === 'READY' ? batch.lines.filter((l) => effectiveLineStatus(l, batch, now) === 'READY') : [];
  const visibleChecked = onlyProblems
    ? lines3.filter((r) => r.dirty || bulkHasError(r) || bulkHasWarning(r))
    : lines3;
  const selectedIds = visibleChecked.filter((r) => selected.has(r.id)).map((r) => r.id);
  const allVisibleSelected = visibleChecked.length > 0 && selectedIds.length === visibleChecked.length;
  const toggleRow = (id: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(id);
    else next.delete(id);
    setSelected(next);
  };

  const renderEditCell = (row: BulkIssueLine, f: BulkField) => {
    const err = row.dirty ? undefined : row.errors[f];
    const warn = row.dirty || err ? undefined : row.warnings[f];
    const tone = err
      ? 'border-red-400 bg-red-50 focus:border-red-500'
      : warn
        ? 'border-amber-400 bg-amber-50 focus:border-amber-500'
        : '';
    const options = SELECT_FIELDS[f];
    return (
      <>
        {options ? (
          <AppSelect
            options={options}
            value={row.values[f]}
            onChange={(next) => patchLine(row.id, f, next)}
            placeholder="Chọn"
            title={err || warn || BULK_FIELD_TO_HEADER[f]}
            className={tone}
          />
        ) : (
          <input
            className={`${inputClass} ${tone} ${f === 'totalAmount' ? 'text-right' : ''}`}
            value={row.values[f]}
            title={err || warn || BULK_FIELD_TO_HEADER[f]}
            onChange={(e) => patchLine(row.id, f, e.target.value)}
          />
        )}
        {err && <div className="text-[10px] text-red-600 font-semibold mt-0.5">{err}</div>}
        {warn && <div className="text-[10px] text-amber-600 font-semibold mt-0.5">{warn}</div>}
      </>
    );
  };

  return (
    <div className="space-y-4">
      {fileInput}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={backToList}
            className="mb-2 flex items-center gap-2 text-vetc-green font-bold text-sm hover:underline"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách
          </button>
          <h1 className="text-lg font-black text-gray-800 uppercase tracking-tight">
            Xuất hóa đơn hàng loạt {batch ? `· ${batch.batchCode}` : ''}
          </h1>
          {batch && (
            <p className="text-xs text-gray-500 mt-0.5">
              {batch.fileName} · {batch.lines.length} dòng · tạo {batch.createdAt} bởi {batch.createdBy}
            </p>
          )}
          {notice && <p className="text-sm text-vetc-green font-semibold mt-1">{notice}</p>}
        </div>
        <ol className="flex items-center gap-1 text-xs">
          {STEPS.map((label, i) => {
            const n = i + 1;
            const done = n < step;
            const cur = n === step;
            return (
              <li key={label} className="flex items-center gap-1">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold border ${
                    cur
                      ? 'bg-vetc-green text-white border-vetc-green'
                      : done
                        ? 'bg-green-50 text-vetc-green border-green-200'
                        : 'bg-white text-gray-400 border-gray-200'
                  }`}
                >
                  {done ? <CheckCircle2 size={12} /> : <span>{n}</span>}
                  {label}
                </span>
                {n < STEPS.length && <ArrowRight size={12} className="text-gray-300" />}
              </li>
            );
          })}
        </ol>
      </div>

      {/* ---------------- BƯỚC 1 ---------------- */}
      {step === 1 && (
        <div className="border rounded-lg shadow-sm overflow-hidden bg-white">
          <SectionHeader title="Bước 1 · Import danh sách đơn / gói cần xuất" icon={<Upload size={16} />} />
          <div className="p-4 space-y-4">
            <div
              className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center transition-colors hover:border-vetc-green"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void onPickFile(e.dataTransfer.files?.[0] ?? null);
              }}
            >
              <FileSpreadsheet size={28} className="mx-auto text-vetc-green" />
              <p className="mt-3 text-sm font-semibold text-gray-700">Chọn hoặc kéo thả file danh sách Đơn cứu hộ / Gói cứu hộ</p>
              <p className="mt-1 text-xs text-gray-500">
                .xlsx, .xls · tối đa {MAX_ROWS} dòng · đọc sheet "XuatHoaDon" (nếu không có thì sheet đầu tiên)
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <a href={TEMPLATE_URL} download className={outlineBtnClass}>
                  <Download size={16} />
                  <span>Tải file mẫu</span>
                </a>
                <a href={DEMO_URL} download className={outlineBtnClass}>
                  <Download size={16} />
                  <span>File demo 26 dòng</span>
                </a>
                <button type="button" onClick={() => fileRef.current?.click()} className={primaryBtnClass}>
                  <Upload size={16} />
                  <span>Chọn file</span>
                </button>
              </div>
            </div>
            {fileError && <p className="rounded border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{fileError}</p>}
            <div className="rounded border border-gray-100 bg-white">
              <p className="px-3 py-2 text-xs font-bold text-gray-700 border-b">Lưu ý</p>
              <ul className="px-5 py-2 text-xs text-gray-600 list-disc space-y-1">
                <li>Mỗi dòng là 1 đơn/gói cần xuất hóa đơn Gốc. Có thể chỉ nhập Loại đối tượng + Mã, rồi ấn "Lấy thông tin" ở bước Kiểm tra.</li>
                <li>Đơn phải Hoàn thành, gói phải đã thanh toán, chưa có hóa đơn Gốc đã ký và không nằm trong lượt xuất khác còn hạn.</li>
                <li>Tiền trước thuế và thuế GTGT do hệ thống tự tính từ Tổng tiền.</li>
                <li>Kiểm tra xong (sang bước Xuất) thì có 24 giờ để xuất. Dòng chưa xuất sẽ tự chuyển Hết hạn.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- BƯỚC 2 ---------------- */}
      {batch && step === 2 && (
        <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
          <SectionHeader title="Bước 2 · Dữ liệu đã đẩy vào hệ thống" icon={<Eye size={16} />} />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
            <p className="text-xs text-gray-600">
              Đã nhận <b>{batch.lines.length}</b> dòng từ file <b>{batch.fileName}</b>. Xem lại dữ liệu rồi ấn Kiểm tra dữ liệu.
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className={outlineBtnClass}>
                <Upload size={16} />
                <span>Chọn file khác</span>
              </button>
              <button
                type="button"
                onClick={startCheck}
                className={primaryBtnClass}
              >
                <CheckCircle2 size={16} />
                <span>Kiểm tra dữ liệu</span>
              </button>
            </div>
          </div>
          {fileError && <p className="mx-4 mt-3 rounded border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{fileError}</p>}
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border-separate border-spacing-0 min-w-[1900px]">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="px-3 py-2 text-center w-14 font-bold border-r sticky left-0 z-20 bg-gray-50">Dòng</th>
                  {BULK_ISSUE_COLUMNS.map((c) => (
                    <th key={c.field} className={`${thClass} ${colWidth(c.field)}`} title={c.note}>
                      {c.header}
                      {c.required === 'Có' && <span className="text-red-500">*</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {batch.lines.map((l, i) => (
                  <tr key={l.id} className={`align-top ${i % 2 ? 'bg-gray-50' : 'bg-white'}`}>
                    <td className={`px-3 py-2 text-center border-r border-t text-gray-600 sticky left-0 z-10 ${i % 2 ? 'bg-gray-50' : 'bg-white'}`}>
                      {l.excelRow}
                    </td>
                    {BULK_FIELDS.map((f) => (
                      <td key={f} className={`px-3 py-2 border-r border-t ${colWidth(f)} ${f === 'totalAmount' ? 'text-right' : ''} ${l.values[f] ? 'text-gray-800' : 'text-gray-300'}`}>
                        {displayValue(f, l.values[f])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------- BƯỚC 3 ---------------- */}
      {batch && step === 3 && (
        <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
          <SectionHeader title="Bước 3 · Kiểm tra dữ liệu" icon={<CheckCircle2 size={16} />} />
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1 font-bold text-vetc-green">
                <CheckCircle2 size={14} /> {okRows.length} dòng hợp lệ
              </span>
              {errorRows.length > 0 && (
                <button type="button" onClick={() => setSelected(new Set(errorRows.map((r) => r.id)))} className="font-bold text-red-600 hover:underline" title="Chọn các dòng lỗi">
                  {errorRows.length} dòng lỗi
                </button>
              )}
              {warnRows.length > 0 && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <AlertTriangle size={14} /> {warnRows.length} dòng cảnh báo
                </span>
              )}
              {uncheckedRows.length > 0 && (
                <button type="button" onClick={() => setSelected(new Set(uncheckedRows.map((r) => r.id)))} className="font-bold text-gray-500 hover:underline" title="Chọn các dòng chưa kiểm tra">
                  {uncheckedRows.length} dòng chưa kiểm tra
                </button>
              )}
              <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
                Chỉ xem dòng lỗi/cảnh báo/chưa kiểm tra
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={downloadErrorFile} disabled={!errorRows.length} className={outlineBtnClass}>
                <Download size={16} />
                <span>Tải file lỗi</span>
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className={outlineBtnClass}>
                <Upload size={16} />
                <span>Tải lại file đã sửa</span>
              </button>
              <button
                type="button"
                onClick={finishCheck}
                disabled={errorRows.length > 0 || uncheckedRows.length > 0 || !lines3.length}
                className={primaryBtnClass}
              >
                <ArrowRight size={16} />
                <span>Tiếp tục ({lines3.length} dòng)</span>
              </button>
            </div>
          </div>

          {/* Thanh thao tác hàng loạt */}
          <div className={`flex flex-wrap items-center gap-2 px-4 py-2 border-b border-gray-100 ${selectedIds.length ? 'bg-blue-50' : 'bg-gray-50'}`}>
            <span className="text-xs text-gray-600">
              {selectedIds.length ? (
                <>
                  Đã chọn <b>{selectedIds.length}</b> dòng
                </>
              ) : (
                'Tích chọn dòng để thao tác hàng loạt'
              )}
            </span>
            <button type="button" onClick={() => fetchInfo(selectedIds)} disabled={!selectedIds.length} className={`${outlineBtnClass} !py-1 !px-3 !text-xs`}>
              <Wand2 size={14} />
              <span>Lấy thông tin</span>
            </button>
            <button type="button" onClick={() => checkLines(selectedIds)} disabled={!selectedIds.length} className={`${outlineBtnClass} !py-1 !px-3 !text-xs`}>
              <ShieldCheck size={14} />
              <span>Kiểm tra</span>
            </button>
            <button
              type="button"
              onClick={() => deleteLines(selectedIds)}
              disabled={!selectedIds.length}
              className={`${outlineBtnClass} !py-1 !px-3 !text-xs hover:!border-red-400 hover:!text-red-600`}
            >
              <Trash2 size={14} />
              <span>Xóa</span>
            </button>
            {selectedIds.length > 0 && (
              <button type="button" onClick={() => setSelected(new Set())} className="text-xs text-gray-500 hover:underline">
                Bỏ chọn
              </button>
            )}
            <button type="button" onClick={() => checkLines(lines3.map((r) => r.id))} disabled={!lines3.length} className={`${outlineBtnClass} !py-1 !px-3 !text-xs ml-auto`}>
              <ShieldCheck size={14} />
              <span>Kiểm tra tất cả</span>
            </button>
          </div>

          <p className="px-4 py-2 text-[11px] text-gray-500 border-b border-gray-100">
            {errorRows.length > 0 || uncheckedRows.length > 0
              ? 'Còn dòng lỗi hoặc chưa kiểm tra thì chưa sang được bước Xuất. Sửa trực tiếp trên bảng rồi ấn Kiểm tra dòng, ấn Lấy thông tin để điền từ đơn/gói, xóa dòng không xuất, hoặc tải file lỗi về sửa rồi tải lại.'
              : 'Dữ liệu hợp lệ. Ấn Tiếp tục để sang bước Xuất — từ lúc này có 24 giờ để xuất.'}
          </p>
          {fileError && <p className="mx-4 mt-3 rounded border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{fileError}</p>}
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border-separate border-spacing-0 min-w-[2200px]">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="px-3 py-2 text-center w-10 min-w-10 max-w-10 border-r sticky left-0 z-30 bg-gray-50">
                    <input
                      type="checkbox"
                      disabled={!visibleChecked.length}
                      checked={allVisibleSelected}
                      onChange={(e) => setSelected(e.target.checked ? new Set(visibleChecked.map((r) => r.id)) : new Set())}
                      title="Chọn tất cả dòng đang hiển thị"
                    />
                  </th>
                  <th className="px-1 py-2 text-center w-14 min-w-14 max-w-14 font-bold border-r sticky left-10 z-30 bg-gray-50">Dòng</th>
                  <th className="px-2 py-2 text-center w-24 min-w-24 max-w-24 font-bold border-r sticky left-24 z-30 bg-gray-50">Kết quả</th>
                  <th className="px-3 py-2 text-center w-[112px] min-w-[112px] max-w-[112px] font-bold border-r sticky left-48 z-30 bg-gray-50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)]">
                    Thao tác
                  </th>
                  {BULK_ISSUE_COLUMNS.map((c) => (
                    <th key={c.field} className={`${thClass} ${colWidth(c.field)}`} title={c.note}>
                      {c.header}
                      {c.required === 'Có' && <span className="text-red-500">*</span>}
                    </th>
                  ))}
                  <th className="px-3 py-2 text-right font-bold border-r whitespace-nowrap">Trước thuế (tự tính)</th>
                  <th className="px-3 py-2 text-right font-bold whitespace-nowrap">Thuế GTGT (tự tính)</th>
                </tr>
              </thead>
              <tbody>
                {visibleChecked.map((row) => {
                  const unchecked = !!row.dirty;
                  const invalid = !unchecked && bulkHasError(row);
                  const warn = !unchecked && !invalid && bulkHasWarning(row);
                  const isSel = selected.has(row.id);
                  const bg = isSel ? 'bg-blue-50' : unchecked ? 'bg-gray-50' : invalid ? 'bg-red-50' : warn ? 'bg-amber-50' : 'bg-white';
                  const total = parseMoney(row.values.totalAmount);
                  const vat = total && total > 0 ? splitVat(total) : null;
                  return (
                    <tr key={row.id} className={`align-top ${bg}`}>
                      <td className={`px-3 py-2 text-center w-10 min-w-10 max-w-10 border-r border-t sticky left-0 z-20 ${bg}`}>
                        <input type="checkbox" checked={isSel} onChange={(e) => toggleRow(row.id, e.target.checked)} />
                      </td>
                      <td className={`px-1 py-2 text-center w-14 min-w-14 max-w-14 border-r border-t text-gray-600 sticky left-10 z-20 ${bg}`}>{row.excelRow}</td>
                      <td
                        className={`px-2 py-2 w-24 min-w-24 max-w-24 border-r border-t text-center font-bold sticky left-24 z-20 ${bg} ${
                          unchecked ? 'text-gray-500' : invalid ? 'text-red-600' : warn ? 'text-amber-600' : 'text-vetc-green'
                        }`}
                      >
                        {unchecked ? 'Chưa kiểm tra' : invalid ? 'Lỗi' : warn ? 'Cảnh báo' : 'Hợp lệ'}
                        {!unchecked && !invalid && (
                          <div className="text-[10px] font-semibold text-gray-500 mt-0.5">
                            {row.action === 'UPDATE' ? 'Ghi đè' : 'Thêm mới'}
                          </div>
                        )}
                      </td>
                      <td className={`px-2 py-2 w-[112px] min-w-[112px] max-w-[112px] border-r border-t sticky left-48 z-20 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)] ${bg}`}>
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => fetchInfo([row.id])}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border bg-white border-blue-200 text-blue-600 hover:bg-blue-50"
                            title="Lấy thông tin xuất hóa đơn từ đơn/gói"
                          >
                            <Wand2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => checkLines([row.id])}
                            className={`inline-flex h-7 w-7 items-center justify-center rounded border bg-white ${unchecked ? 'border-amber-300 text-amber-600 hover:bg-amber-50' : 'border-green-200 text-vetc-green hover:bg-green-50'}`}
                            title={unchecked ? 'Dòng đã sửa — ấn để kiểm tra lại' : 'Kiểm tra dữ liệu dòng này'}
                          >
                            <ShieldCheck size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLines([row.id])}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border bg-white border-red-200 text-red-500 hover:bg-red-50"
                            title="Xóa dòng"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {rowNotice[row.id] && <div className="mt-1 text-[10px] text-center text-gray-500">{rowNotice[row.id]}</div>}
                      </td>
                      {BULK_FIELDS.map((f) => (
                        <td key={f} className={`px-3 py-2 border-r border-t ${colWidth(f)}`}>
                          {renderEditCell(row, f)}
                        </td>
                      ))}
                      <td className="px-3 py-2 border-r border-t text-right text-gray-600">{vat ? formatMoney(vat.amount) : '—'}</td>
                      <td className="px-3 py-2 border-t text-right text-gray-600">{vat ? formatMoney(vat.tax) : '—'}</td>
                    </tr>
                  );
                })}
                {visibleChecked.length === 0 && (
                  <tr>
                    <td colSpan={BULK_FIELDS.length + 6} className="px-3 py-8 text-center text-gray-400 border-t">
                      {lines3.length ? 'Không có dòng lỗi/cảnh báo/chưa kiểm tra' : 'Lượt không còn dòng nào — tải lại file'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------- BƯỚC 4 ---------------- */}
      {batch && step === 4 && (
        <>
          <div
            className={`rounded-lg border px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-2 ${
              st === 'READY' ? 'border-blue-200 bg-blue-50' : st === 'EXPIRED' ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'
            }`}
          >
            <div className="flex items-center gap-2 text-sm">
              <Clock size={18} className={st === 'READY' ? 'text-blue-600' : st === 'EXPIRED' ? 'text-red-600' : 'text-vetc-green'} />
              {st === 'READY' && (
                <span>
                  Còn <b className="text-blue-700 font-mono">{formatRemain(remain)}</b> để xuất · hết hạn lúc{' '}
                  <b>{stampOf(batch.expiresAt!)}</b>. Quá hạn, các dòng chưa xuất tự chuyển Hết hạn.
                </span>
              )}
              {st === 'EXPIRED' && (
                <span>
                  Lượt đã hết hạn lúc <b>{stampOf(batch.expiresAt!)}</b>. Dòng chưa xuất đã chuyển Hết hạn — import lại để xuất.
                </span>
              )}
              {st === 'DONE' && <span>Lượt đã hoàn tất, không còn dòng chờ xuất.</span>}
            </div>
            <div className="flex items-center gap-2 text-xs">
              {(['READY', 'ISSUING', 'ISSUED', 'FAILED', 'EXPIRED'] as const).map((s) => {
                const n = batch.lines.filter((l) => effectiveLineStatus(l, batch, now) === s).length;
                return n ? <Badge key={s} label={`${BULK_LINE_STATUS[s].label}: ${n}`} className={BULK_LINE_STATUS[s].className} /> : null;
              })}
            </div>
          </div>

          <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
            <SectionHeader title="Bước 4 · Xuất hóa đơn" icon={<Send size={16} />} />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
              <p className="text-xs text-gray-600">
                Chọn từng dòng để xuất hoặc xuất tất cả. Khi ấn Xuất, hệ thống kiểm tra lại với bảng hóa đơn (giống Import) — dòng không đạt chuyển Thất bại.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmIds([...selected])}
                  disabled={!selected.size || st !== 'READY'}
                  className={outlineBtnClass}
                >
                  <Send size={16} />
                  <span>Xuất đã chọn ({selected.size})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmIds(issuable.map((l) => l.id))}
                  disabled={!issuable.length}
                  className={primaryBtnClass}
                >
                  <Send size={16} />
                  <span>Xuất tất cả ({issuable.length})</span>
                </button>
              </div>
            </div>
            <div className="w-full overflow-x-auto custom-scrollbar">
              <table className="w-full text-xs border-separate border-spacing-0 min-w-[2600px]">
                <thead>
                  <tr className="bg-gray-50 text-gray-600">
                    <th className="px-3 py-2 text-center w-10 min-w-10 max-w-10 border-r sticky left-0 z-30 bg-gray-50">
                      <input
                        type="checkbox"
                        disabled={!issuable.length}
                        checked={issuable.length > 0 && issuable.every((l) => selected.has(l.id))}
                        onChange={(e) => setSelected(e.target.checked ? new Set(issuable.map((l) => l.id)) : new Set())}
                        title="Chọn tất cả dòng chờ xuất"
                      />
                    </th>
                    <th className="px-2 py-2 text-center w-20 min-w-20 max-w-20 font-bold border-r sticky left-10 z-30 bg-gray-50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)]">
                      Thao tác
                    </th>
                    {STEP4_COLUMNS.map((c) => (
                      <th key={c.key} className={`px-3 py-2 font-bold border-r whitespace-nowrap ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : 'text-left'} ${c.width}`}>
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {batch.lines.map((l, i) => {
                    const ls = effectiveLineStatus(l, batch, now);
                    const total = parseMoney(l.values.totalAmount) ?? 0;
                    const vat = splitVat(total);
                    const inv = l.invoiceId ? invoices.find((x) => x.invoiceId === l.invoiceId) : undefined;
                    const bg = ls === 'FAILED' ? 'bg-red-50' : i % 2 ? 'bg-gray-50' : 'bg-white';
                    const corporate = l.values.buyerType === 'CORPORATE';
                    const cell: Record<string, React.ReactNode> = {
                      row: l.excelRow,
                      status: <Badge {...BULK_LINE_STATUS[ls]} />,
                      code: <span className="font-bold text-gray-800">{l.values.objectCode}</span>,
                      objectType: labelOf(OBJECT_TYPE_OPTIONS, l.values.objectType),
                      action: l.action === 'UPDATE' ? <span className="text-amber-700">Ghi đè HĐ lỗi #{l.updateInvoiceId}</span> : 'Thêm mới',
                      buyerType: labelOf(BUYER_TYPE_OPTIONS, l.values.buyerType),
                      customerName: <span className="font-medium text-gray-800">{l.values.customerName}</span>,
                      orgName: corporate ? l.values.orgName : '—',
                      taxCode: corporate ? l.values.taxCode : '—',
                      address: l.values.address || '—',
                      email: l.values.email || '—',
                      phone: l.values.phone || '—',
                      paymentMethod: l.values.paymentMethod || '—',
                      amount: formatMoney(vat.amount),
                      tax: formatMoney(vat.tax),
                      total: <span className="font-bold">{formatMoney(total)}</span>,
                      invoiceNo:
                        ls === 'ISSUED' ? (
                          <span className="inline-flex items-center gap-1 font-bold text-gray-800">
                            1C26TAA · {l.invoiceCode}
                            {inv?.invoiceLink && (
                              <a href={inv.invoiceLink} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-700" title="Tra cứu hóa đơn">
                                <ExternalLink size={12} />
                              </a>
                            )}
                          </span>
                        ) : (
                          '—'
                        ),
                      invoiceId: l.invoiceId ? `#${l.invoiceId}` : '—',
                      issuedAt: l.issuedAt || '—',
                      issuedBy: l.issuedBy || '—',
                      note:
                        ls === 'ISSUING' ? (
                          <span className="text-amber-600">Đang chờ phần mềm hóa đơn ký…</span>
                        ) : ls === 'FAILED' ? (
                          <span className="text-red-600 font-semibold">{l.message}</span>
                        ) : ls === 'EXPIRED' ? (
                          <span className="text-gray-500">Quá 24 giờ chưa xuất</span>
                        ) : (
                          '—'
                        ),
                    };
                    return (
                      <tr key={l.id} className={`align-top ${bg}`}>
                        <td className={`px-3 py-2 text-center w-10 min-w-10 max-w-10 border-r border-t sticky left-0 z-20 ${bg}`}>
                          <input
                            type="checkbox"
                            disabled={ls !== 'READY'}
                            checked={selected.has(l.id)}
                            onChange={(e) => {
                              const next = new Set(selected);
                              if (e.target.checked) next.add(l.id);
                              else next.delete(l.id);
                              setSelected(next);
                            }}
                          />
                        </td>
                        <td className={`px-2 py-2 w-20 min-w-20 max-w-20 border-r border-t sticky left-10 z-20 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)] ${bg}`}>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => openPreview(l)}
                              className="inline-flex h-7 w-7 items-center justify-center rounded border bg-white border-blue-200 text-blue-600 hover:bg-blue-50"
                              title={ls === 'ISSUED' ? 'Mở hóa đơn đã xuất (tab mới)' : 'Preview hóa đơn (tab mới)'}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmIds([l.id])}
                              disabled={ls !== 'READY'}
                              className="inline-flex h-7 w-7 items-center justify-center rounded border bg-white border-green-200 text-vetc-green hover:bg-green-50 disabled:opacity-30 disabled:cursor-not-allowed"
                              title={ls === 'READY' ? 'Xuất hóa đơn' : 'Chỉ xuất được dòng Chờ xuất'}
                            >
                              <Send size={14} />
                            </button>
                          </div>
                        </td>
                        {STEP4_COLUMNS.map((c) => (
                          <td
                            key={c.key}
                            className={`px-3 py-2 border-r border-t ${c.align === 'right' ? 'text-right' : c.align === 'center' ? 'text-center' : ''} ${c.width}`}
                          >
                            {cell[c.key]}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ---------------- XÁC NHẬN XUẤT ---------------- */}
      {batch && confirmIds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="font-bold text-gray-800">Xác nhận xuất hóa đơn</p>
              <button type="button" onClick={() => setConfirmIds(null)} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
            {(() => {
              const ls = batch.lines.filter((l) => confirmIds.includes(l.id));
              const sum = ls.reduce((s, l) => s + (parseMoney(l.values.totalAmount) ?? 0), 0);
              const overwrite = ls.filter((l) => l.action === 'UPDATE').length;
              return (
                <div className="px-4 py-4 space-y-2 text-sm text-gray-700">
                  <p>
                    Xuất <b>{ls.length}</b> hóa đơn Gốc, tổng tiền <b>{formatMoney(sum)} đ</b>.
                  </p>
                  {overwrite > 0 && <p className="text-amber-700">{overwrite} dòng sẽ ghi đè hóa đơn tự động đang lỗi.</p>}
                  <p className="text-xs text-gray-500">
                    Hóa đơn được gửi sang phần mềm hóa đơn điện tử để ký và phát hành, không hủy được từ màn hình này. Dòng không qua
                    kiểm tra lại sẽ chuyển Thất bại.
                  </p>
                </div>
              );
            })()}
            <div className="flex justify-end gap-2 border-t px-4 py-3">
              <button type="button" onClick={() => setConfirmIds(null)} className={outlineBtnClass}>
                Hủy
              </button>
              <button type="button" onClick={() => issue(confirmIds)} className={primaryBtnClass}>
                <Send size={16} />
                <span>Xuất hóa đơn</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceBulkIssue;
