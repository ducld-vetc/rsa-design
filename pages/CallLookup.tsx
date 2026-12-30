import React, { useMemo, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import * as XLSX from 'xlsx';
import { CALL_RECORDS, callSortKey, type CallRecord } from '../data/callLookupMockData';
import { orderRowToNavState, type OrderDetailsNavState } from '../data/orderListDemoData';
import AppSelect from '../shared/AppSelect';
import { CALL_RESULT, CALL_TARGET_LABEL, formatCallDuration } from '../shared/OsaOutboundCallSection';
import {
  ClearableSelect,
  CombinedSearchBar,
  PAGE_SIZE_OPTIONS,
  PaginationBar,
  SectionHeader,
  compactOutlineBtnClass,
  compactPrimaryBtnClass,
  dataTableClass,
  dataTbodyRowClass,
  dataTdClass,
  dataThClass,
  dataTheadRowClass,
  inputClass,
  labelClass,
} from './rescue-partner-admin/adminUi';

type SearchField = 'phone' | 'order' | 'callee';

const SEARCH_FIELD_OPTIONS: { value: SearchField; label: string }[] = [
  { value: 'phone', label: 'Số điện thoại' },
  { value: 'order', label: 'Mã đơn' },
  { value: 'callee', label: 'Người nghe' },
];

const EMPTY_ADVANCED = { fromDate: '', toDate: '', target: '', result: '', agent: '', recording: '' };
const EMPTY_FILTERS = { field: 'phone' as SearchField, keyword: '', ...EMPTY_ADVANCED };
type Filters = typeof EMPTY_FILTERS;

const toOptions = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const RESULT_OPTIONS = Object.entries(CALL_RESULT).map(([value, { label }]) => ({ value, label }));
const AGENT_OPTIONS = [...new Map(CALL_RECORDS.map((c) => [c.agent, c])).values()]
  .map((c) => ({ value: c.agent, label: `${c.agent} (máy lẻ ${c.extension})` }))
  .sort((a, b) => a.label.localeCompare(b.label));

const matchKeyword = (call: CallRecord, field: SearchField, keyword: string): boolean => {
  if (!keyword) return true;
  if (field === 'phone') return call.calleePhone.includes(keyword.replace(/[\s.]/g, ''));
  const text = field === 'order' ? call.order?.orderId ?? '' : call.calleeName;
  return text.toLocaleLowerCase('vi').includes(keyword.toLocaleLowerCase('vi'));
};

const exportExcel = (calls: CallRecord[]) => {
  const rows = calls.map((c, i) => ({
    STT: i + 1,
    'Thời điểm gọi': c.startedAt,
    'Mã đơn': c.order?.orderId ?? '',
    'Phân loại': c.target ? CALL_TARGET_LABEL[c.target] : '',
    'Người nghe': c.calleeName,
    'Số điện thoại': c.calleePhone,
    'Người gọi': c.agent,
    'Vai trò': c.agentRole,
    'Máy lẻ': c.extension,
    'Trạng thái': CALL_RESULT[c.result].label,
    'Thời lượng': c.result === 'ANSWERED' ? formatCallDuration(c.durationSec) : '',
    'Link ghi âm': c.recordingUrl ?? '',
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'CuocGoi');
  XLSX.writeFile(wb, 'danh_sach_cuoc_goi.xlsx');
};

const CallLookup: React.FC<{ onViewOrder: (nav: OrderDetailsNavState) => void }> = ({ onViewOrder }) => {
  const [draftField, setDraftField] = useState<SearchField>(EMPTY_FILTERS.field);
  const [draftKeyword, setDraftKeyword] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [goToPage, setGoToPage] = useState('');
  const playingRef = useRef<HTMLAudioElement | null>(null);

  const filtered = useMemo(
    () =>
      CALL_RECORDS.filter((call) => {
        const day = callSortKey(call.startedAt).slice(0, 10);
        if (!matchKeyword(call, filters.field, filters.keyword)) return false;
        if (filters.fromDate && day < filters.fromDate) return false;
        if (filters.toDate && day > filters.toDate) return false;
        if (filters.target && call.target !== filters.target) return false;
        if (filters.result && call.result !== filters.result) return false;
        if (filters.agent && call.agent !== filters.agent) return false;
        if (filters.recording && Boolean(call.recordingUrl) !== (filters.recording === 'yes')) return false;
        return true;
      }),
    [filters],
  );

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const page = Math.min(currentPage, totalPages);
  const start = (page - 1) * pageSize;
  const pageRows = filtered.slice(start, start + pageSize);

  const updateFilters = (patch: Partial<Filters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setCurrentPage(1);
  };

  const applySearch = () => updateFilters({ field: draftField, keyword: draftKeyword.trim() });

  const clearFilters = () => {
    setDraftField(EMPTY_FILTERS.field);
    setDraftKeyword('');
    updateFilters(EMPTY_FILTERS);
  };

  const advancedCount = (Object.keys(EMPTY_ADVANCED) as (keyof typeof EMPTY_ADVANCED)[]).filter((key) => filters[key]).length;
  const hasFilters = Boolean(draftKeyword || filters.keyword) || advancedCount > 0;

  const handleGoToPage = () => {
    const next = Number.parseInt(goToPage, 10);
    if (next >= 1 && next <= totalPages) setCurrentPage(next);
    setGoToPage('');
  };

  // Chỉ phát một bản ghi âm tại một thời điểm
  const handlePlay = (audio: HTMLAudioElement) => {
    if (playingRef.current && playingRef.current !== audio) playingRef.current.pause();
    playingRef.current = audio;
  };

  return (
    <div className="space-y-3 animate-in fade-in duration-500 w-full min-w-0 max-w-full">
      <h1 className="text-lg font-black text-gray-800 uppercase tracking-tight">Tra cứu cuộc gọi</h1>

      <div className="flex flex-wrap items-center gap-2">
        <CombinedSearchBar
          field={draftField}
          value={draftKeyword}
          options={SEARCH_FIELD_OPTIONS}
          onFieldChange={(field) => {
            setDraftField(field);
            setDraftKeyword('');
          }}
          onValueChange={setDraftKeyword}
          onSubmit={applySearch}
        />
        <button type="button" onClick={() => setAdvancedOpen(true)} className={compactOutlineBtnClass}>
          <SlidersHorizontal size={14} />
          <span>Nâng cao</span>
          {advancedCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-vetc-green px-1 text-[10px] text-white">
              {advancedCount}
            </span>
          )}
        </button>
        <button type="button" onClick={applySearch} className={compactPrimaryBtnClass}>
          <Search size={14} />
          <span>Tìm kiếm</span>
        </button>
        <button type="button" onClick={clearFilters} disabled={!hasFilters} className={compactOutlineBtnClass}>
          <Trash2 size={14} />
          <span>Xóa lọc</span>
        </button>
        <button
          type="button"
          onClick={() => exportExcel(filtered)}
          disabled={totalItems === 0}
          className={`${compactPrimaryBtnClass} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <FileSpreadsheet size={14} />
          <span>Xuất Excel</span>
        </button>
      </div>

      <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
        <SectionHeader title="Danh sách cuộc gọi" />
        <div className="w-full overflow-x-auto overscroll-x-contain custom-scrollbar">
          <table className={`${dataTableClass} min-w-[900px]`}>
            <thead>
              <tr className={dataTheadRowClass}>
                <th className={`${dataThClass('center')} w-10`}>STT</th>
                <th className={dataThClass()}>Thời điểm gọi</th>
                <th className={dataThClass()}>Mã đơn</th>
                <th className={dataThClass()}>Người nghe</th>
                <th className={dataThClass()}>Phân loại</th>
                <th className={dataThClass()}>Người gọi</th>
                <th className={dataThClass('center')}>Trạng thái</th>
                <th className={dataThClass('center')}>Thời lượng</th>
                <th className={`${dataThClass()} w-[210px]`}>Ghi âm</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((call, index) => {
                const { order, recordingUrl } = call;
                const connected = call.result === 'ANSWERED';
                return (
                  <tr key={call.id} className={dataTbodyRowClass}>
                    <td className={`${dataTdClass('center')} font-medium`}>{start + index + 1}</td>
                    <td className={`${dataTdClass()} whitespace-nowrap tabular-nums`}>{call.startedAt}</td>
                    <td className={`${dataTdClass()} whitespace-nowrap`}>
                      {order ? (
                        <button
                          type="button"
                          onClick={() => onViewOrder(orderRowToNavState(order))}
                          className="font-bold text-blue-600 hover:underline"
                        >
                          {order.orderId}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className={dataTdClass()}>
                      {call.calleeName && <div className="font-semibold text-gray-800">{call.calleeName}</div>}
                      <div className="tabular-nums text-gray-600">{call.calleePhone}</div>
                    </td>
                    <td className={`${dataTdClass()} whitespace-nowrap`}>{call.target ? CALL_TARGET_LABEL[call.target] : '—'}</td>
                    <td className={dataTdClass()}>
                      <div className="font-semibold text-gray-800">{call.agent}</div>
                      <div className="text-[10px] text-gray-500">
                        {call.agentRole} · Máy lẻ {call.extension}
                      </div>
                    </td>
                    <td className={dataTdClass('center')}>
                      <span
                        className={`inline-flex whitespace-nowrap rounded-md border px-1.5 py-1 text-[11px] font-medium leading-none ${CALL_RESULT[call.result].pill}`}
                      >
                        {CALL_RESULT[call.result].label}
                      </span>
                    </td>
                    <td className={`${dataTdClass('center')} tabular-nums`}>{connected ? formatCallDuration(call.durationSec) : '—'}</td>
                    <td className={dataTdClass()}>
                      {recordingUrl ? (
                        <div className="flex items-center gap-1">
                          <audio
                            controls
                            controlsList="nodownload"
                            preload="none"
                            src={recordingUrl}
                            aria-label={`Ghi âm cuộc gọi tới ${call.calleeName || call.calleePhone} lúc ${call.startedAt}`}
                            onPlay={(e) => handlePlay(e.currentTarget)}
                            className="h-8 w-[170px]"
                          />
                          <a
                            href={recordingUrl}
                            download
                            target="_blank"
                            rel="noreferrer"
                            className="shrink-0 rounded p-1 text-blue-500 hover:bg-blue-50"
                            title="Tải ghi âm"
                            aria-label={`Tải ghi âm cuộc gọi tới ${call.calleeName || call.calleePhone} lúc ${call.startedAt}`}
                          >
                            <Download size={15} />
                          </a>
                        </div>
                      ) : (
                        <span className="text-gray-500">{connected ? 'Không có bản ghi âm' : '—'}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {totalItems === 0 && (
                <tr>
                  <td colSpan={9} className={`${dataTdClass('center')} py-8 text-gray-400`}>
                    Không tìm thấy cuộc gọi phù hợp
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          rangeStart={totalItems === 0 ? 0 : start + 1}
          rangeEnd={Math.min(start + pageSize, totalItems)}
          totalItems={totalItems}
          unitLabel="cuộc gọi"
          currentPage={page}
          totalPages={totalPages}
          pageSize={pageSize}
          goToPage={goToPage}
          onGoToPageChange={setGoToPage}
          onGoToPage={handleGoToPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      </div>

      {advancedOpen && (
        <div className="fixed inset-0 z-[70] !mt-0 flex justify-end bg-black/30" onClick={() => setAdvancedOpen(false)}>
          <aside
            className="flex h-full w-full max-w-sm flex-col bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
            aria-label="Lọc nâng cao"
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-sm font-black text-gray-900">Lọc nâng cao</p>
              <button
                type="button"
                onClick={() => setAdvancedOpen(false)}
                className="rounded p-1 text-gray-500 hover:bg-gray-100"
                aria-label="Đóng"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="call-from" className={labelClass}>Từ ngày</label>
                  <input
                    id="call-from"
                    type="date"
                    max={filters.toDate || undefined}
                    value={filters.fromDate}
                    onChange={(e) => updateFilters({ fromDate: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="call-to" className={labelClass}>Đến ngày</label>
                  <input
                    id="call-to"
                    type="date"
                    min={filters.fromDate || undefined}
                    value={filters.toDate}
                    onChange={(e) => updateFilters({ toDate: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
              {filters.fromDate && filters.toDate && filters.fromDate > filters.toDate && (
                <p role="alert" className="text-[11px] text-red-600">Từ ngày phải trước hoặc bằng Đến ngày</p>
              )}
              <div>
                <label htmlFor="call-target" className={labelClass}>Phân loại</label>
                <ClearableSelect
                  id="call-target"
                  value={filters.target}
                  options={toOptions(CALL_TARGET_LABEL)}
                  emptyLabel="Tất cả"
                  onChange={(target) => updateFilters({ target })}
                />
              </div>
              <div>
                <label htmlFor="call-result" className={labelClass}>Trạng thái</label>
                <ClearableSelect
                  id="call-result"
                  value={filters.result}
                  options={RESULT_OPTIONS}
                  emptyLabel="Tất cả"
                  onChange={(result) => updateFilters({ result })}
                />
              </div>
              <div>
                <label htmlFor="call-agent" className={labelClass}>Người gọi</label>
                <AppSelect
                  id="call-agent"
                  searchable
                  value={filters.agent}
                  options={AGENT_OPTIONS}
                  placeholder="Tất cả"
                  searchPlaceholder="Tìm tài khoản, máy lẻ..."
                  onChange={(agent) => updateFilters({ agent })}
                />
              </div>
              <div>
                <label htmlFor="call-recording" className={labelClass}>Ghi âm</label>
                <ClearableSelect
                  id="call-recording"
                  value={filters.recording}
                  options={[
                    { value: 'yes', label: 'Có ghi âm' },
                    { value: 'no', label: 'Không có ghi âm' },
                  ]}
                  emptyLabel="Tất cả"
                  onChange={(recording) => updateFilters({ recording })}
                />
              </div>
            </div>
            <div className="flex gap-2 border-t px-4 py-3">
              <button
                type="button"
                onClick={() => updateFilters(EMPTY_ADVANCED)}
                className={`${compactOutlineBtnClass} flex-1 justify-center`}
              >
                Xóa lọc
              </button>
              <button
                type="button"
                onClick={() => setAdvancedOpen(false)}
                className={`${compactPrimaryBtnClass} flex-1 justify-center`}
              >
                Áp dụng
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default CallLookup;
