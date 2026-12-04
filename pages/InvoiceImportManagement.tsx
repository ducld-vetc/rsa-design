import React, { useCallback, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Receipt,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import AppSelect from '../shared/AppSelect';
import { CombinedSearchBar } from './rescue-partner-admin/adminUi';
import InvoiceBulkIssue from './InvoiceBulkIssue';
import { MOCK_BULK_BATCHES, MOCK_BULK_INVOICES, type BulkIssueBatch } from '../data/invoiceBulkIssueMockData';
import {
  BUYER_TYPE_OPTIONS,
  INVOICE_FIELD_TO_HEADER,
  INVOICE_IMPORT_COLUMNS,
  INVOICE_IMPORT_FIELDS,
  INVOICE_KIND_OPTIONS,
  MOCK_EXISTING_INVOICES,
  MOCK_IMPORTED_INVOICES,
  MOCK_INVOICE_IMPORT_BATCHES,
  MOCK_INVOICE_IMPORT_LINES,
  MOCK_INVOICE_TARGETS,
  OBJECT_TYPE_OPTIONS,
  buildRecordFromValues,
  emptyValues,
  formatMoney,
  formatVnDate,
  labelOf,
  normalizeValues,
  rowHasError,
  rowHasWarning,
  validateAll,
  type InvoiceImportBatch,
  type InvoiceImportField,
  type InvoiceImportLine,
  type InvoiceImportPreviewRow,
  type InvoiceImportValues,
  type InvoiceRecord,
} from '../data/invoiceImportMockData';

type ScreenTab = 'batches' | 'bulk' | 'invoices';
type PageView = 'main' | 'upload' | 'batch-detail';
type DetailTab = 'failed' | 'success';

const CURRENT_USER = 'lytd2';
const TEMPLATE_URL = '/templates/mau_import_hoa_don.xlsx';
const MAX_ROWS = 2000;

const SELECT_FIELDS: Partial<Record<InvoiceImportField, Array<{ value: string; label: string }>>> = {
  objectType: OBJECT_TYPE_OPTIONS,
  invoiceKind: INVOICE_KIND_OPTIONS,
  buyerType: BUYER_TYPE_OPTIONS,
};

const MONEY_FIELDS: InvoiceImportField[] = ['amount', 'tax', 'totalAmount'];

const colWidth = (field: InvoiceImportField) => {
  if (field === 'invoiceLink' || field === 'orgName') return 'min-w-[220px]';
  if (field === 'customerName' || field === 'objectCode' || field === 'paymentMethod') return 'min-w-[170px]';
  return 'min-w-[130px]';
};

const BATCH_STATUS: Record<InvoiceImportBatch['status'], { label: string; className: string }> = {
  success: { label: 'Thành công', className: 'bg-green-50 text-green-700 border-green-200' },
  partial: { label: 'Một phần', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  failed: { label: 'Thất bại', className: 'bg-red-50 text-red-700 border-red-200' },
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

const cellToString = (cell: unknown): string => {
  if (cell === null || cell === undefined) return '';
  if (cell instanceof Date) return formatVnDate(cell);
  return String(cell).trim();
};

const nowStamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

const makeImportCode = (count: number) => {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `IHD${y}${m}${day}-${String(count + 1).padStart(3, '0')}`;
};

const displayValue = (field: InvoiceImportField, value: string) => {
  if (!value) return '—';
  const options = SELECT_FIELDS[field];
  if (options) return labelOf(options, value);
  return value;
};

const ScreenTabs = <T extends string>({
  items,
  value,
  onChange,
}: {
  items: Array<{ id: T; label: string }>;
  value: T;
  onChange: (id: T) => void;
}) => (
  <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5">
    {items.map((item) => (
      <button
        key={item.id}
        type="button"
        onClick={() => onChange(item.id)}
        className={`inline-flex whitespace-nowrap items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
          value === item.id ? 'bg-slate-700 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50'
        }`}
      >
        {item.label}
      </button>
    ))}
  </div>
);

const SectionHeader = ({ title, icon }: { title: string; icon?: React.ReactNode }) => (
  <div className="bg-vetc-green text-white px-4 py-2 flex items-center space-x-2 font-bold text-sm uppercase tracking-wide">
    {icon}
    <span>{title}</span>
  </div>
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
const ListHeader = ({ title }: { title: string }) => (
  <div className="bg-vetc-green text-white px-4 py-2 font-bold text-sm uppercase tracking-wide">{title}</div>
);

const InvoiceImportManagement: React.FC = () => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<ScreenTab>('batches');
  const [pageView, setPageView] = useState<PageView>('main');
  const [detailTab, setDetailTab] = useState<DetailTab>('failed');

  const [systemInvoices, setSystemInvoices] = useState<InvoiceRecord[]>([
    ...MOCK_EXISTING_INVOICES,
    ...MOCK_IMPORTED_INVOICES,
    ...MOCK_BULK_INVOICES,
  ]);
  const [bulkBatches, setBulkBatches] = useState<BulkIssueBatch[]>(MOCK_BULK_BATCHES);
  const [bulkWizard, setBulkWizard] = useState(false);
  const onBulkWizardChange = useCallback((active: boolean) => setBulkWizard(active), []);
  const [batches, setBatches] = useState<InvoiceImportBatch[]>(MOCK_INVOICE_IMPORT_BATCHES);
  const [lines, setLines] = useState<InvoiceImportLine[]>(MOCK_INVOICE_IMPORT_LINES);
  const [selectedBatch, setSelectedBatch] = useState<InvoiceImportBatch | null>(null);

  const [importFile, setImportFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<InvoiceImportPreviewRow[]>([]);
  const [fileError, setFileError] = useState('');
  const [notice, setNotice] = useState('');
  const [onlyProblems, setOnlyProblems] = useState(false);

  // Bộ lọc lượt import
  const [fImportCode, setFImportCode] = useState('');
  const [fFileName, setFFileName] = useState('');
  const [fBatchStatus, setFBatchStatus] = useState('');
  // Bộ lọc hóa đơn
  const [fObjectCode, setFObjectCode] = useState('');
  const [fInvoiceNo, setFInvoiceNo] = useState('');
  const [fObjectType, setFObjectType] = useState('');
  const [fSource, setFSource] = useState('');
  // Ô tìm kiếm nhanh (giống Duyệt đề nghị thanh toán): chọn trường + nhập giá trị, ấn Tìm kiếm / Enter mới áp dụng
  const [bField, setBField] = useState<'importCode' | 'fileName'>('importCode');
  const [bDraft, setBDraft] = useState('');
  const [iField, setIField] = useState<'objectCode' | 'invoiceNo'>('objectCode');
  const [iDraft, setIDraft] = useState('');
  const applyBatchSearch = () => {
    setFImportCode(bField === 'importCode' ? bDraft : '');
    setFFileName(bField === 'fileName' ? bDraft : '');
  };
  const clearBatchSearch = () => {
    setBDraft('');
    setFImportCode('');
    setFFileName('');
    setFBatchStatus('');
  };
  const applyInvoiceSearch = () => {
    setFObjectCode(iField === 'objectCode' ? iDraft : '');
    setFInvoiceNo(iField === 'invoiceNo' ? iDraft : '');
  };
  const clearInvoiceSearch = () => {
    setIDraft('');
    setFObjectCode('');
    setFInvoiceNo('');
    setFObjectType('');
    setFSource('');
  };

  const ctx = useMemo(() => ({ targets: MOCK_INVOICE_TARGETS, existing: systemInvoices }), [systemInvoices]);

  const validCount = previewRows.filter((r) => !rowHasError(r)).length;
  const errorCount = previewRows.length - validCount;
  const warningCount = previewRows.filter((r) => !rowHasError(r) && rowHasWarning(r)).length;
  const updateCount = previewRows.filter((r) => !rowHasError(r) && r.action === 'UPDATE').length;

  const flash = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 5000);
  };

  const revalidate = (rows: Array<Pick<InvoiceImportPreviewRow, 'id' | 'excelRow' | 'values'>>) =>
    setPreviewRows(validateAll(rows, ctx));

  // ------------------------------------------------------------------ đọc file
  const onPickFile = async (file: File | null) => {
    if (fileRef.current) fileRef.current.value = '';
    if (!file) return;
    setFileError('');
    if (!/\.xlsx?$/i.test(file.name)) {
      setFileError('Chỉ hỗ trợ file .xlsx hoặc .xls');
      return;
    }
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
      const sheetName = wb.SheetNames.find((n) => stripHeader(n) === 'hoadon') ?? wb.SheetNames[0];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[sheetName], {
        header: 1,
        raw: true,
        defval: '',
        blankrows: false,
      });
      if (matrix.length < 2) {
        setFileError(`Sheet "${sheetName}" không có dòng dữ liệu nào.`);
        return;
      }
      const header = (matrix[0] as unknown[]).map((h) => stripHeader(String(h)));
      const missing = INVOICE_IMPORT_COLUMNS.filter((c) => !header.includes(stripHeader(c.header)));
      if (missing.length) {
        setFileError(
          `File không đúng mẫu — thiếu cột: ${missing.map((c) => c.header).join(', ')}. Vui lòng tải file mẫu mới nhất.`,
        );
        return;
      }
      const index = Object.fromEntries(
        INVOICE_IMPORT_COLUMNS.map((c) => [c.field, header.indexOf(stripHeader(c.header))]),
      ) as Record<InvoiceImportField, number>;

      const rows = matrix
        .slice(1)
        .map((cells, i) => {
          const raw = emptyValues();
          INVOICE_IMPORT_FIELDS.forEach((f) => {
            raw[f] = cellToString((cells as unknown[])[index[f]]);
          });
          return { id: `r${i}-${Date.now()}`, excelRow: i + 2, values: normalizeValues(raw) };
        })
        .filter((r) => INVOICE_IMPORT_FIELDS.some((f) => r.values[f]));

      if (rows.length === 0) {
        setFileError('File không có dòng dữ liệu nào.');
        return;
      }
      if (rows.length > MAX_ROWS) {
        setFileError(`File có ${rows.length} dòng, vượt giới hạn ${MAX_ROWS} dòng mỗi lần import.`);
        return;
      }
      setImportFile(file);
      setOnlyProblems(false);
      revalidate(rows);
    } catch {
      setFileError('Không đọc được file. Kiểm tra file có bị khóa mật khẩu hoặc hỏng không.');
    }
  };

  const patchRow = (id: string, field: InvoiceImportField, value: string) => {
    revalidate(
      previewRows.map((r) => (r.id === id ? { ...r, values: { ...r.values, [field]: value } } : r)),
    );
  };

  const deleteRow = (id: string) => revalidate(previewRows.filter((r) => r.id !== id));

  // ------------------------------------------------------------------ ghi
  const confirmImport = () => {
    const valid = previewRows.filter((r) => !rowHasError(r));
    if (!valid.length) return;
    const stamp = nowStamp();
    const importCode = makeImportCode(batches.length);
    let nextId = Math.max(...systemInvoices.map((i) => i.invoiceId)) + 1;
    let nextInvoices = [...systemInvoices];
    const createdIds = new Map<string, number>();

    valid.forEach((rawRow) => {
      const row = { ...rawRow, values: normalizeValues(rawRow.values) };
      const target = row.target!;
      const ofTarget = nextInvoices.filter((i) => i.objectType === target.type && i.objectId === target.id);
      if (row.action === 'UPDATE' && row.updateInvoiceId) {
        const old = nextInvoices.find((i) => i.invoiceId === row.updateInvoiceId)!;
        const rec = buildRecordFromValues(row.values, target, {
          invoiceId: old.invoiceId,
          sequence: old.sequence,
          importCode,
          createdAt: stamp,
          createdBy: CURRENT_USER,
        });
        nextInvoices = nextInvoices.map((i) => (i.invoiceId === old.invoiceId ? rec : i));
        createdIds.set(row.id, old.invoiceId);
      } else {
        const rec = buildRecordFromValues(row.values, target, {
          invoiceId: nextId,
          sequence: ofTarget.length + 1,
          importCode,
          createdAt: stamp,
          createdBy: CURRENT_USER,
        });
        nextInvoices = [...nextInvoices, rec];
        createdIds.set(row.id, nextId);
        nextId += 1;
      }
    });

    const newLines: InvoiceImportLine[] = previewRows.map((r) => ({
      id: `${importCode}-${r.id}`,
      importCode,
      excelRow: r.excelRow,
      values: normalizeValues(r.values),
      errors: r.errors,
      result: rowHasError(r) ? 'failed' : 'success',
      invoiceId: createdIds.get(r.id),
      action: rowHasError(r) ? undefined : r.action,
    }));

    const batch: InvoiceImportBatch = {
      id: importCode,
      importCode,
      fileName: importFile?.name ?? 'import.xlsx',
      totalRows: previewRows.length,
      successRows: valid.length,
      errorRows: previewRows.length - valid.length,
      rescueOrderRows: valid.filter((r) => r.target?.type === 'RESCUE_ORDER').length,
      packageRows: valid.filter((r) => r.target?.type === 'PACKAGE_PURCHASE').length,
      status: valid.length === previewRows.length ? 'success' : 'partial',
      createdAt: stamp,
      createdBy: CURRENT_USER,
    };

    setSystemInvoices(nextInvoices);
    setLines((prev) => [...newLines, ...prev]);
    setBatches((prev) => [batch, ...prev]);
    setPreviewRows([]);
    setImportFile(null);
    setPageView('main');
    setTab('batches');
    flash(
      `Đã import ${valid.length}/${previewRows.length} hóa đơn (${importCode})` +
        (batch.errorRows ? ` — ${batch.errorRows} dòng lỗi không được ghi.` : '.'),
    );
  };

  // ------------------------------------------------------------------ điều hướng
  const openUpload = () => {
    setPageView('upload');
    setPreviewRows([]);
    setImportFile(null);
    setFileError('');
  };
  const backToMain = () => {
    setPageView('main');
    setSelectedBatch(null);
    setPreviewRows([]);
    setFileError('');
  };
  const viewBatch = (batch: InvoiceImportBatch) => {
    setSelectedBatch(batch);
    setDetailTab(batch.errorRows > 0 ? 'failed' : 'success');
    setPageView('batch-detail');
  };
  const reimportFailed = (batch: InvoiceImportBatch) => {
    const failed = lines.filter((l) => l.importCode === batch.importCode && l.result === 'failed');
    if (!failed.length) return;
    setImportFile(new File([], `${batch.fileName.replace(/\.[^.]+$/, '')}_import_lai.xlsx`));
    setFileError('');
    setOnlyProblems(false);
    setPageView('upload');
    revalidate(failed.map((l) => ({ id: `${l.id}-re`, excelRow: l.excelRow, values: l.values })));
  };

  // ------------------------------------------------------------------ dữ liệu bảng
  const filteredBatches = useMemo(
    () =>
      batches.filter(
        (b) =>
          (!fImportCode || b.importCode.toLowerCase().includes(fImportCode.trim().toLowerCase())) &&
          (!fFileName || b.fileName.toLowerCase().includes(fFileName.trim().toLowerCase())) &&
          (!fBatchStatus || b.status === fBatchStatus),
      ),
    [batches, fImportCode, fFileName, fBatchStatus],
  );

  const filteredInvoices = useMemo(
    () =>
      systemInvoices
        .filter((i) => i.invoiceStatus === 'SIGNED' || i.invoiceStatus === 'ADJUSTED')
        .filter(
          (i) =>
            (!fObjectCode || i.objectCode.toLowerCase().includes(fObjectCode.trim().toLowerCase())) &&
            (!fInvoiceNo || i.invoiceCode.includes(fInvoiceNo.trim())) &&
            (!fObjectType || i.objectType === fObjectType) &&
            (!fSource || i.source === fSource),
        )
        .sort((a, b) => b.invoiceId - a.invoiceId),
    [systemInvoices, fObjectCode, fInvoiceNo, fObjectType, fSource],
  );

  const batchLines = useMemo(
    () => (selectedBatch ? lines.filter((l) => l.importCode === selectedBatch.importCode) : []),
    [lines, selectedBatch],
  );
  const failedLines = batchLines.filter((l) => l.result === 'failed');
  const successLines = batchLines.filter((l) => l.result === 'success');

  const visiblePreview = onlyProblems
    ? previewRows.filter((r) => rowHasError(r) || rowHasWarning(r))
    : previewRows;

  const exportInvoices = () => {
    const rows = filteredInvoices.map((i) => ({
      'Loại đối tượng': labelOf(OBJECT_TYPE_OPTIONS, i.objectType),
      'Mã đơn / Mã mua gói': i.objectCode,
      'Loại hóa đơn': labelOf(INVOICE_KIND_OPTIONS, i.invoiceKind),
      'Ký hiệu hóa đơn': i.serial,
      'Số hóa đơn': i.invoiceCode,
      'Ngày hóa đơn': i.invoiceDate,
      'Mã tra cứu': i.secureId,
      'Link tra cứu': i.invoiceLink,
      'Đối tượng mua': labelOf(BUYER_TYPE_OPTIONS, i.buyerType),
      'Tên người mua': i.customerName,
      'Tên đơn vị': i.orgName,
      'Tiền trước thuế': i.amount,
      'Tiền thuế GTGT': i.tax,
      'Tổng tiền thanh toán': i.totalAmount,
      'Nguồn': i.source === 'IMPORT' ? `Import (${i.importCode})` : i.source === 'BULK' ? `Xuất hàng loạt (${i.importCode})` : 'Tự động',
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'HoaDon');
    XLSX.writeFile(wb, 'danh-sach-hoa-don.xlsx');
  };

  // ------------------------------------------------------------------ render ô
  const renderEditCell = (row: InvoiceImportPreviewRow, field: InvoiceImportField) => {
    const err = row.errors[field];
    const warn = !err ? row.warnings[field] : undefined;
    const tone = err
      ? 'border-red-400 bg-red-50 focus:border-red-500'
      : warn
        ? 'border-amber-400 bg-amber-50 focus:border-amber-500'
        : '';
    const options = SELECT_FIELDS[field];
    return (
      <>
        {options ? (
          <AppSelect
            options={options}
            value={row.values[field]}
            onChange={(next) => patchRow(row.id, field, next)}
            placeholder="Chọn"
            title={err || warn || INVOICE_FIELD_TO_HEADER[field]}
            className={tone}
          />
        ) : (
          <input
            className={`${inputClass} ${tone} ${MONEY_FIELDS.includes(field) ? 'text-right' : ''}`}
            value={row.values[field]}
            placeholder={field === 'invoiceDate' ? 'dd/MM/yyyy' : ''}
            title={err || warn || INVOICE_FIELD_TO_HEADER[field]}
            onChange={(e) => patchRow(row.id, field, e.target.value)}
          />
        )}
        {err && <div className="text-[10px] text-red-600 font-semibold mt-0.5">{err}</div>}
        {warn && <div className="text-[10px] text-amber-600 font-semibold mt-0.5">{warn}</div>}
      </>
    );
  };

  const title =
    pageView === 'batch-detail'
      ? `Chi tiết lượt import ${selectedBatch?.importCode ?? ''}`
      : pageView === 'upload'
        ? previewRows.length > 0
          ? 'Kiểm tra dữ liệu hóa đơn'
          : 'Tải file hóa đơn'
        : 'Import & xuất hóa đơn';

  const hideHeader = pageView === 'main' && tab === 'bulk' && bulkWizard;

  return (
    <div className="space-y-3 animate-in fade-in duration-500 w-full min-w-0 max-w-full">
      {!hideHeader && (
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          {pageView !== 'main' && (
            <button
              type="button"
              onClick={backToMain}
              className="mb-2 flex items-center gap-2 text-vetc-green font-bold text-sm hover:underline"
            >
              <ArrowLeft size={16} />
              Quay lại danh sách
            </button>
          )}
          <h1 className="text-lg font-black text-gray-800 uppercase tracking-tight">{title}</h1>
          {pageView === 'upload' && importFile && previewRows.length > 0 && (
            <p className="text-xs text-gray-500 mt-0.5">{importFile.name}</p>
          )}
        </div>
        {pageView === 'main' && (
          <ScreenTabs
            value={tab}
            onChange={setTab}
            items={[
              { id: 'batches', label: 'Import' },
              { id: 'bulk', label: 'Xuất hàng loạt' },
              { id: 'invoices', label: 'Hóa đơn' },
            ]}
          />
        )}
        {pageView === 'batch-detail' && selectedBatch && (
          <ScreenTabs
            value={detailTab}
            onChange={setDetailTab}
            items={[
              { id: 'failed', label: `Thất bại (${failedLines.length})` },
              { id: 'success', label: `Thành công (${successLines.length})` },
            ]}
          />
        )}
        {pageView === 'upload' && previewRows.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <a href={TEMPLATE_URL} download className={outlineBtnClass}>
              <Download size={16} />
              <span>Tải file mẫu</span>
            </a>
            <button type="button" onClick={() => fileRef.current?.click()} className={outlineBtnClass}>
              <Upload size={16} />
              <span>Chọn file khác</span>
            </button>
          </div>
        )}
      </div>
      )}

      {notice && !hideHeader && (
        <div className="rounded border border-green-200 bg-green-50 px-3 py-1.5 text-sm font-medium text-green-800">
          {notice}
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={(e) => void onPickFile(e.target.files?.[0] ?? null)}
      />

      {/* ============================== LƯỢT IMPORT ============================== */}
      {pageView === 'main' && tab === 'batches' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <CombinedSearchBar
              field={bField}
              value={bDraft}
              options={[
                { value: 'importCode', label: 'Mã import' },
                { value: 'fileName', label: 'Tên file' },
              ]}
              onFieldChange={(next) => {
                setBField(next);
                setBDraft('');
              }}
              onValueChange={setBDraft}
              onSubmit={applyBatchSearch}
            />
            <div className="w-40 shrink-0">
              <AppSelect
                options={[
                  { value: '', label: 'Tất cả trạng thái' },
                  ...Object.entries(BATCH_STATUS).map(([value, c]) => ({ value, label: c.label })),
                ]}
                value={fBatchStatus}
                onChange={setFBatchStatus}
                placeholder="Tất cả trạng thái"
              />
            </div>
            <button type="button" onClick={applyBatchSearch} className={compactPrimary}>
              <Search size={14} />
              <span>Tìm kiếm</span>
            </button>
            <button type="button" onClick={clearBatchSearch} disabled={!bDraft && !fImportCode && !fFileName && !fBatchStatus} className={compactOutline}>
              <Trash2 size={14} />
              <span>Xóa lọc</span>
            </button>
            <button type="button" onClick={openUpload} className={compactPrimary}>
              <Upload size={14} />
              <span>Import hóa đơn</span>
            </button>
            <a href={TEMPLATE_URL} download className={compactOutline}>
              <Download size={14} />
              <span>Tải file mẫu</span>
            </a>
          </div>

          <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
            <ListHeader title="Danh sách lượt import" />
            <div className="w-full overflow-x-auto custom-scrollbar">
              <table className="w-full text-xs border-separate border-spacing-0 min-w-[1080px]">
                <thead>
                  <tr className="bg-gray-50 text-gray-600">
                    <th className="px-3 py-2 text-center w-10 font-bold border-r">STT</th>
                    <th className="px-3 py-2 text-center w-20 font-bold border-r">Thao tác</th>
                    <th className={thClass}>Mã import</th>
                    <th className={`${thClass} min-w-[220px]`}>Tên file</th>
                    <th className="px-3 py-2 text-center font-bold border-r">Tổng dòng</th>
                    <th className="px-3 py-2 text-center font-bold border-r">Thành công</th>
                    <th className="px-3 py-2 text-center font-bold border-r">Lỗi</th>
                    <th className="px-3 py-2 text-center font-bold border-r">Đơn cứu hộ</th>
                    <th className="px-3 py-2 text-center font-bold border-r">Gói cứu hộ</th>
                    <th className="px-3 py-2 text-center font-bold border-r">Trạng thái</th>
                    <th className="px-3 py-2 text-left font-bold">Ngày tạo</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBatches.map((b, i) => {
                    const st = BATCH_STATUS[b.status];
                    return (
                      <tr key={b.id} className={`align-top hover:bg-gray-100 ${i % 2 ? 'bg-gray-50' : 'bg-white'}`}>
                        <td className="px-3 py-2 text-center border-r border-t text-gray-600">{i + 1}</td>
                        <td className="px-3 py-2 border-r border-t">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => viewBatch(b)}
                              className="text-blue-500 hover:text-blue-700"
                              title="Xem chi tiết"
                            >
                              <Eye size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => reimportFailed(b)}
                              disabled={b.errorRows === 0}
                              className="text-blue-500 hover:text-blue-700 disabled:text-gray-300 disabled:cursor-not-allowed"
                              title={b.errorRows ? 'Mở các dòng lỗi để sửa và import lại' : 'Không có dòng lỗi'}
                            >
                              <Upload size={15} />
                            </button>
                          </div>
                        </td>
                        <td className="px-3 py-2 border-r border-t">
                          <button
                            type="button"
                            onClick={() => viewBatch(b)}
                            className="font-bold text-blue-600 hover:underline"
                          >
                            {b.importCode}
                          </button>
                        </td>
                        <td className="px-3 py-2 border-r border-t font-medium text-gray-800">{b.fileName}</td>
                        <td className="px-3 py-2 border-r border-t text-center">{b.totalRows}</td>
                        <td className="px-3 py-2 border-r border-t text-center font-bold text-vetc-green">
                          {b.successRows}
                        </td>
                        <td className="px-3 py-2 border-r border-t text-center font-bold text-red-600">{b.errorRows}</td>
                        <td className="px-3 py-2 border-r border-t text-center">{b.rescueOrderRows}</td>
                        <td className="px-3 py-2 border-r border-t text-center">{b.packageRows}</td>
                        <td className="px-3 py-2 border-r border-t text-center">
                          <span
                            className={`inline-flex px-2.5 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap ${st.className}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-3 py-2 border-t">
                          <div>{b.createdAt}</div>
                          <div className="text-gray-500 mt-0.5">{b.createdBy}</div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredBatches.length === 0 && (
                    <tr>
                      <td colSpan={11} className="px-3 py-8 text-center text-gray-400 border-t">
                        Không tìm thấy dữ liệu phù hợp
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============================== XUẤT HÀNG LOẠT ============================== */}
      {pageView === 'main' && tab === 'bulk' && (
        <InvoiceBulkIssue
          currentUser={CURRENT_USER}
          invoices={systemInvoices}
          setInvoices={setSystemInvoices}
          batches={bulkBatches}
          setBatches={setBulkBatches}
          onWizardChange={onBulkWizardChange}
        />
      )}

      {/* ============================== HÓA ĐƠN ============================== */}
      {pageView === 'main' && tab === 'invoices' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <CombinedSearchBar
              field={iField}
              value={iDraft}
              options={[
                { value: 'objectCode', label: 'Mã đơn / gói' },
                { value: 'invoiceNo', label: 'Số hóa đơn' },
              ]}
              onFieldChange={(next) => {
                setIField(next);
                setIDraft('');
              }}
              onValueChange={setIDraft}
              onSubmit={applyInvoiceSearch}
            />
            <div className="w-40 shrink-0">
              <AppSelect
                options={[{ value: '', label: 'Tất cả đối tượng' }, ...OBJECT_TYPE_OPTIONS]}
                value={fObjectType}
                onChange={setFObjectType}
                placeholder="Tất cả đối tượng"
              />
            </div>
            <div className="w-40 shrink-0">
              <AppSelect
                options={[
                  { value: '', label: 'Tất cả nguồn' },
                  { value: 'AUTO', label: 'Tự động' },
                  { value: 'IMPORT', label: 'Import' },
                  { value: 'BULK', label: 'Xuất hàng loạt' },
                ]}
                value={fSource}
                onChange={setFSource}
                placeholder="Tất cả nguồn"
              />
            </div>
            <button type="button" onClick={applyInvoiceSearch} className={compactPrimary}>
              <Search size={14} />
              <span>Tìm kiếm</span>
            </button>
            <button
              type="button"
              onClick={clearInvoiceSearch}
              disabled={!iDraft && !fObjectCode && !fInvoiceNo && !fObjectType && !fSource}
              className={compactOutline}
            >
              <Trash2 size={14} />
              <span>Xóa lọc</span>
            </button>
            <button type="button" onClick={exportInvoices} className={compactPrimary}>
              <FileSpreadsheet size={14} />
              <span>Xuất Excel</span>
            </button>
          </div>

          <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
            <ListHeader title={`Danh sách hóa đơn (${filteredInvoices.length})`} />
            <div className="w-full overflow-x-auto custom-scrollbar">
              <table className="w-full text-xs border-separate border-spacing-0 min-w-[1280px]">
                <thead>
                  <tr className="bg-gray-50 text-gray-600">
                    <th className="px-3 py-2 text-center w-10 font-bold border-r">STT</th>
                    <th className={thClass}>Đối tượng</th>
                    <th className={thClass}>Hóa đơn</th>
                    <th className={thClass}>Ngày HĐ</th>
                    <th className={thClass}>Người mua</th>
                    <th className="px-3 py-2 text-right font-bold border-r">Trước thuế</th>
                    <th className="px-3 py-2 text-right font-bold border-r">Thuế</th>
                    <th className="px-3 py-2 text-right font-bold border-r">Tổng tiền</th>
                    <th className={thClass}>Mã giao dịch nguồn</th>
                    <th className={thClass}>Nguồn</th>
                    <th className="px-3 py-2 text-left font-bold">Tạo bởi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv, i) => (
                    <tr key={inv.invoiceId} className={`align-top hover:bg-gray-100 ${i % 2 ? 'bg-gray-50' : 'bg-white'}`}>
                      <td className="px-3 py-2 text-center border-r border-t text-gray-600">{i + 1}</td>
                      <td className="px-3 py-2 border-r border-t">
                        <div className="font-bold text-gray-800">{inv.objectCode}</div>
                        <div className="text-gray-500 mt-0.5">{labelOf(OBJECT_TYPE_OPTIONS, inv.objectType)}</div>
                      </td>
                      <td className="px-3 py-2 border-r border-t">
                        <div className="flex items-center gap-1 font-bold text-gray-800">
                          {inv.serial} · {inv.invoiceCode}
                          {inv.invoiceLink && (
                            <a
                              href={inv.invoiceLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-500 hover:text-blue-700"
                              title="Tra cứu hóa đơn"
                            >
                              <ExternalLink size={12} />
                            </a>
                          )}
                        </div>
                        <div className="text-gray-500 mt-0.5">
                          {labelOf(INVOICE_KIND_OPTIONS, inv.invoiceKind)} · Mã TC {inv.secureId}
                        </div>
                      </td>
                      <td className="px-3 py-2 border-r border-t whitespace-nowrap">{inv.invoiceDate}</td>
                      <td className="px-3 py-2 border-r border-t">
                        <div className="font-medium text-gray-800">{inv.customerName}</div>
                        {inv.buyerType === 'CORPORATE' && <div className="text-gray-500 mt-0.5">{inv.orgName}</div>}
                      </td>
                      <td className="px-3 py-2 border-r border-t text-right">{formatMoney(inv.amount)}</td>
                      <td className="px-3 py-2 border-r border-t text-right">{formatMoney(inv.tax)}</td>
                      <td className="px-3 py-2 border-r border-t text-right font-bold">{formatMoney(inv.totalAmount)}</td>
                      <td className="px-3 py-2 border-r border-t font-mono text-[11px]">{inv.sourceTransId}</td>
                      <td className="px-3 py-2 border-r border-t">
                        {inv.source === 'IMPORT' ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-blue-50 text-blue-700 border-blue-200">
                            Import · {inv.importCode}
                          </span>
                        ) : inv.source === 'BULK' ? (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-purple-50 text-purple-700 border-purple-200 whitespace-nowrap">
                            Xuất hàng loạt · {inv.importCode}
                          </span>
                        ) : (
                          <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-gray-50 text-gray-600 border-gray-200">
                            Tự động
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 border-t">
                        <div>{inv.createdAt}</div>
                        <div className="text-gray-500 mt-0.5">{inv.createdBy}</div>
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={11} className="px-3 py-8 text-center text-gray-400 border-t">
                        Không tìm thấy dữ liệu phù hợp
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ============================== UPLOAD / PREVIEW ============================== */}
      {pageView === 'upload' && previewRows.length === 0 && (
        <div className="border rounded-lg shadow-sm overflow-hidden bg-white">
          <SectionHeader title="Tải file Excel" icon={<Upload size={16} />} />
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
              <p className="mt-3 text-sm font-semibold text-gray-700">Chọn hoặc kéo thả file Excel hóa đơn</p>
              <p className="mt-1 text-xs text-gray-500">
                .xlsx, .xls · tối đa {MAX_ROWS} dòng · đọc sheet "HoaDon" (nếu không có thì sheet đầu tiên)
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <a href={TEMPLATE_URL} download className={outlineBtnClass}>
                  <Download size={16} />
                  <span>Tải file mẫu</span>
                </a>
                <button type="button" onClick={() => fileRef.current?.click()} className={primaryBtnClass}>
                  <Upload size={16} />
                  <span>Chọn file</span>
                </button>
              </div>
            </div>
            {fileError && (
              <p className="rounded border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{fileError}</p>
            )}
            <div className="rounded border border-gray-100 bg-white">
              <p className="px-3 py-2 text-xs font-bold text-gray-700 border-b">Quy tắc kiểm tra chính</p>
              <ul className="px-5 py-2 text-xs text-gray-600 list-disc space-y-1">
                <li>Đơn cứu hộ phải ở trạng thái Hoàn thành; Gói cứu hộ phải đã thanh toán.</li>
                <li>
                  Mỗi đơn/gói chỉ có 1 hóa đơn Gốc đã ký. Nếu hóa đơn tự động đang lỗi/chưa ký, dòng import sẽ ghi đè
                  hóa đơn đó.
                </li>
                <li>Ký hiệu + Số hóa đơn không được trùng trong file và trên hệ thống.</li>
                <li>Tổng tiền = Tiền trước thuế + Thuế (lệch tối đa 1 đ). Lệch với số tiền phải thu chỉ cảnh báo.</li>
                <li>Điều chỉnh/Thay thế phải ghi Số hóa đơn gốc đã ký của cùng đơn/gói.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {pageView === 'upload' && previewRows.length > 0 && (
        <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
          {fileError && (
            <p className="mx-4 mt-4 rounded border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-600">{fileError}</p>
          )}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1 font-bold text-vetc-green">
                <CheckCircle2 size={14} /> {validCount} dòng hợp lệ
              </span>
              {errorCount > 0 && <span className="font-bold text-red-600">{errorCount} dòng lỗi</span>}
              {warningCount > 0 && (
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <AlertTriangle size={14} /> {warningCount} dòng cảnh báo
                </span>
              )}
              {updateCount > 0 && <span className="text-gray-500">({updateCount} dòng ghi đè hóa đơn lỗi)</span>}
              <label className="inline-flex items-center gap-1 cursor-pointer select-none">
                <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
                Chỉ xem dòng lỗi/cảnh báo
              </label>
            </div>
            <button type="button" onClick={confirmImport} disabled={validCount === 0} className={primaryBtnClass}>
              <Receipt size={16} />
              <span>Ghi {validCount} hóa đơn</span>
            </button>
          </div>
          {errorCount > 0 && (
            <p className="px-4 py-2 text-[11px] text-gray-500 border-b border-gray-100">
              Dòng lỗi sẽ không được ghi và được lưu lại ở chi tiết lượt import để sửa và import lại. Có thể sửa trực tiếp
              trên bảng dưới đây.
            </p>
          )}
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border-separate border-spacing-0 min-w-[2900px]">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="px-3 py-2 text-center w-14 font-bold border-r sticky left-0 z-30 bg-gray-50">Dòng</th>
                  <th className="px-3 py-2 text-center w-24 font-bold border-r sticky left-14 z-30 bg-gray-50">Kết quả</th>
                  <th className="px-3 py-2 text-center w-14 font-bold border-r sticky left-[152px] z-30 bg-gray-50 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)]">
                    Xóa
                  </th>
                  {INVOICE_IMPORT_COLUMNS.map((c) => (
                    <th key={c.field} className={`${thClass} ${colWidth(c.field)}`} title={c.note}>
                      {c.header}
                      {c.required === 'Có' && <span className="text-red-500">*</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visiblePreview.map((row) => {
                  const invalid = rowHasError(row);
                  const warn = !invalid && rowHasWarning(row);
                  const bg = invalid ? 'bg-red-50' : warn ? 'bg-amber-50' : 'bg-white';
                  return (
                    <tr key={row.id} className={`align-top ${bg}`}>
                      <td className={`px-3 py-2 text-center border-r border-t text-gray-600 sticky left-0 z-20 ${bg}`}>
                        {row.excelRow}
                      </td>
                      <td
                        className={`px-3 py-2 border-r border-t text-center font-bold sticky left-14 z-20 ${bg} ${
                          invalid ? 'text-red-600' : warn ? 'text-amber-600' : 'text-vetc-green'
                        }`}
                      >
                        {invalid ? 'Lỗi' : warn ? 'Cảnh báo' : 'Hợp lệ'}
                        {!invalid && (
                          <div className="text-[10px] font-semibold text-gray-500 mt-0.5">
                            {row.action === 'UPDATE' ? 'Ghi đè' : 'Thêm mới'}
                          </div>
                        )}
                      </td>
                      <td
                        className={`px-3 py-2 border-r border-t text-center sticky left-[152px] z-20 shadow-[4px_0_8px_-2px_rgba(0,0,0,0.08)] ${bg}`}
                      >
                        <button
                          type="button"
                          onClick={() => deleteRow(row.id)}
                          className="text-red-500 hover:text-red-700"
                          title="Xóa dòng"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                      {INVOICE_IMPORT_FIELDS.map((f) => (
                        <td key={f} className={`px-3 py-2 border-r border-t ${colWidth(f)}`}>
                          {renderEditCell(row, f)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
                {visiblePreview.length === 0 && (
                  <tr>
                    <td colSpan={INVOICE_IMPORT_FIELDS.length + 3} className="px-3 py-8 text-center text-gray-400 border-t">
                      Không có dòng lỗi/cảnh báo
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ============================== CHI TIẾT LƯỢT ============================== */}
      {pageView === 'batch-detail' && selectedBatch && (
        <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
          <SectionHeader title={detailTab === 'failed' ? 'Dòng thất bại' : 'Dòng thành công'} />
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-b border-gray-100">
            <p className="text-xs text-gray-600">
              File <span className="font-bold">{selectedBatch.fileName}</span> · {selectedBatch.createdAt} ·{' '}
              {selectedBatch.createdBy}
            </p>
            {detailTab === 'failed' && (
              <button
                type="button"
                onClick={() => reimportFailed(selectedBatch)}
                disabled={failedLines.length === 0}
                className={outlineBtnClass}
              >
                <Upload size={16} />
                <span>Sửa và import lại</span>
              </button>
            )}
          </div>
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border-separate border-spacing-0 min-w-[2600px]">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="px-3 py-2 text-center w-14 font-bold border-r sticky left-0 z-20 bg-gray-50">Dòng</th>
                  {detailTab === 'success' && <th className={thClass}>ID hóa đơn</th>}
                  {INVOICE_IMPORT_COLUMNS.map((c) => (
                    <th key={c.field} className={`${thClass} ${colWidth(c.field)}`}>
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(detailTab === 'failed' ? failedLines : successLines).map((line) => {
                  const bg = line.result === 'failed' ? 'bg-red-50' : 'bg-white';
                  return (
                    <tr key={line.id} className={`align-top ${bg}`}>
                      <td className={`px-3 py-2 text-center border-r border-t text-gray-600 sticky left-0 z-10 ${bg}`}>
                        {line.excelRow}
                      </td>
                      {detailTab === 'success' && (
                        <td className="px-3 py-2 border-r border-t">
                          <div className="font-bold">#{line.invoiceId}</div>
                          <div className="text-gray-500 mt-0.5">{line.action === 'UPDATE' ? 'Ghi đè' : 'Thêm mới'}</div>
                        </td>
                      )}
                      {INVOICE_IMPORT_FIELDS.map((f) => {
                        const err = line.errors[f];
                        return (
                          <td key={f} className={`px-3 py-2 border-r border-t ${colWidth(f)}`}>
                            <div className={err ? 'text-red-700 font-semibold' : 'text-gray-800'}>
                              {displayValue(f, line.values[f])}
                            </div>
                            {err && <div className="text-[10px] text-red-600 font-semibold mt-0.5">{err}</div>}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                {(detailTab === 'failed' ? failedLines : successLines).length === 0 && (
                  <tr>
                    <td colSpan={INVOICE_IMPORT_FIELDS.length + 2} className="px-3 py-8 text-center text-gray-400 border-t">
                      Không có dòng nào
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceImportManagement;
