import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Edit3, Eye, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
import { MOCK_RESCUE_PROVIDERS, getProviderById } from '../../data/rescuePartnerAdminMockData';
import {
  CORPORATE_TIERING_LABEL,
  deactivatePartnerCorporate,
  deletePartnerCorporate,
  listPartnerCorporates,
  type PartnerCorporateRecord,
} from '../../data/partnerCorporateMockData';
import AppSelect from '../../shared/AppSelect';
import {
  AdminDialog,
  ClearableSelect,
  CombinedSearchBar,
  PAGE_SIZE_OPTIONS,
  PaginationBar,
  SectionHeader,
  StatusBadge,
  compactOutlineBtnClass,
  compactPrimaryBtnClass,
  dataTableClass,
  dataTbodyRowClass,
  dataTdClass,
  dataThClass,
  dataTheadRowClass,
  labelClass,
  outlineBtnClass,
  primaryBtnClass,
} from './adminUi';

const BASE_PATH = '/admin/partner-corporates';

type SearchField = 'name' | 'tax' | 'code' | 'contact';

const SEARCH_FIELD_OPTIONS: { value: SearchField; label: string }[] = [
  { value: 'name', label: 'Tên DN' },
  { value: 'tax', label: 'MST' },
  { value: 'code', label: 'Mã DN' },
  { value: 'contact', label: 'Liên hệ' },
];

interface Filters {
  field: SearchField;
  keyword: string;
  partnerId: string;
  status: string;
}

const EMPTY_FILTERS: Filters = { field: 'name', keyword: '', partnerId: '', status: '' };

const searchText = (r: PartnerCorporateRecord, field: SearchField): string => {
  if (field === 'name') return r.name;
  if (field === 'tax') return r.taxCode;
  if (field === 'code') return r.code;
  return [r.contactName, r.contactPhone, r.contactEmail].join(' ');
};

/** Có partnerId: user của đối tác đó, chỉ thấy doanh nghiệp của mình. Không có: admin VETC */
const PartnerCorporateList: React.FC<{ partnerId?: string }> = ({ partnerId }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [rows, setRows] = useState(() => listPartnerCorporates(partnerId));
  const [notice, setNotice] = useState(() => (location.state as { notice?: string } | null)?.notice ?? '');
  const [draftField, setDraftField] = useState<SearchField>(EMPTY_FILTERS.field);
  const [draftKeyword, setDraftKeyword] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [deleting, setDeleting] = useState<PartnerCorporateRecord | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZE_OPTIONS[0]);
  const [goToPage, setGoToPage] = useState('');

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if ((location.state as { notice?: string } | null)?.notice) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const filtered = useMemo(() => {
    const keyword = filters.keyword.trim().toLocaleLowerCase('vi');
    return rows.filter((r) => {
      if (keyword && !searchText(r, filters.field).toLocaleLowerCase('vi').includes(keyword)) return false;
      if (filters.partnerId && r.partnerId !== filters.partnerId) return false;
      if (filters.status && r.status !== filters.status) return false;
      return true;
    });
  }, [rows, filters]);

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

  const resetAdvanced = () => updateFilters({ partnerId: '', status: '' });

  const clearFilters = () => {
    setDraftField(EMPTY_FILTERS.field);
    setDraftKeyword('');
    updateFilters(EMPTY_FILTERS);
  };

  const advancedCount = [filters.partnerId, filters.status].filter(Boolean).length;
  const hasFilters = Boolean(draftKeyword || filters.keyword) || advancedCount > 0;

  const handleGoToPage = () => {
    const next = Number.parseInt(goToPage, 10);
    if (next >= 1 && next <= totalPages) setCurrentPage(next);
    setGoToPage('');
  };

  const finishDialog = (message: string) => {
    setRows(listPartnerCorporates(partnerId));
    setDeleting(null);
    setNotice(message);
  };

  const confirmDelete = () => {
    if (deleting && deletePartnerCorporate(deleting.id)) finishDialog(`Đã xóa doanh nghiệp ${deleting.name}.`);
  };

  const confirmDeactivate = () => {
    if (!deleting) return;
    deactivatePartnerCorporate(deleting.id);
    finishDialog(`Đã ngừng hoạt động doanh nghiệp ${deleting.name}.`);
  };

  const hasOrders = (deleting?.orderCount ?? 0) > 0;

  return (
    <div className="space-y-3 animate-in fade-in duration-500 w-full min-w-0 max-w-full">
      <h1 className="text-lg font-black text-gray-800 uppercase tracking-tight">{partnerId ? 'Quản lý doanh nghiệp' : 'Quản lý doanh nghiệp (Provider)'}</h1>

      {notice && (
        <p role="status" className="text-sm text-vetc-green bg-green-50 border border-green-100 rounded px-3 py-2">
          {notice}
        </p>
      )}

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
        <button type="button" onClick={() => navigate(`${BASE_PATH}/new`)} className={compactPrimaryBtnClass}>
          <Plus size={14} />
          <span>Thêm mới</span>
        </button>
      </div>

      <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
        <SectionHeader title="Danh sách doanh nghiệp" />
        <div className="w-full overflow-x-auto overscroll-x-contain custom-scrollbar">
          <table className={`${dataTableClass} min-w-[1100px]`}>
            <thead>
              <tr className={dataTheadRowClass}>
                <th className={`${dataThClass('center')} w-10`}>STT</th>
                <th className={`${dataThClass('center')} w-28`}>Thao tác</th>
                <th className={dataThClass()}>Doanh nghiệp</th>
                <th className={dataThClass()}>Mã DN</th>
                <th className={dataThClass()}>MST</th>
                {!partnerId && <th className={dataThClass()}>Đối tác</th>}
                <th className={dataThClass()}>Người liên hệ</th>
                <th className={dataThClass()}>Hạng</th>
                <th className={`${dataThClass('center')} w-16`}>Số đơn</th>
                <th className={`${dataThClass('center')} w-28`}>Trạng thái</th>
                <th className={dataThClass()}>Ngày cập nhật</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r, index) => {
                return (
                  <tr key={r.id} className={dataTbodyRowClass}>
                    <td className={`${dataTdClass('center')} font-medium`}>{start + index + 1}</td>
                    <td className={dataTdClass('center')}>
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => navigate(`${BASE_PATH}/${r.id}`)}
                          className="text-orange-500 hover:bg-orange-50 p-1 rounded transition-colors"
                          title="Xem chi tiết"
                          aria-label={`Xem ${r.name}`}
                        >
                          <Eye size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`${BASE_PATH}/${r.id}/edit`)}
                          className="text-blue-500 hover:bg-blue-50 p-1 rounded transition-colors"
                          title="Chỉnh sửa"
                          aria-label={`Sửa ${r.name}`}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(r)}
                          className="text-red-500 hover:bg-red-50 p-1 rounded transition-colors"
                          title="Xóa"
                          aria-label={`Xóa ${r.name}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                    <td className={dataTdClass()}>
                      <div className="font-bold text-gray-800">{r.name}</div>
                      {r.fullAddress && <div className="text-[10px] text-gray-500">{r.fullAddress}</div>}
                    </td>
                    <td className={`${dataTdClass()} whitespace-nowrap`}>{r.code}</td>
                    <td className={`${dataTdClass()} whitespace-nowrap`}>{r.taxCode || '—'}</td>
                    {!partnerId && <td className={dataTdClass()}>{getProviderById(r.partnerId)?.name ?? '—'}</td>}
                    <td className={dataTdClass()}>
                      <div className="font-semibold text-gray-800">{r.contactName || '—'}</div>
                      {r.contactPhone && <div className="text-[10px] text-gray-500">{r.contactPhone}</div>}
                    </td>
                    <td className={`${dataTdClass()} whitespace-nowrap`}>{r.tiering ? CORPORATE_TIERING_LABEL[r.tiering] : '—'}</td>
                    <td className={dataTdClass('center')}>{r.orderCount}</td>
                    <td className={dataTdClass('center')}>
                      <StatusBadge status={r.status} />
                    </td>
                    <td className={dataTdClass()}>
                      <div className="whitespace-nowrap">{r.updatedAt}</div>
                      <div className="text-[10px] text-gray-500">{r.updatedBy}</div>
                    </td>
                  </tr>
                );
              })}
              {totalItems === 0 && (
                <tr>
                  <td colSpan={partnerId ? 10 : 11} className={`${dataTdClass('center')} py-8 text-gray-400`}>
                    Không tìm thấy dữ liệu phù hợp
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
          unitLabel="doanh nghiệp"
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
              {!partnerId && (
                <div>
                  <label htmlFor="pc-filter-partner" className={labelClass}>Đối tác cứu hộ</label>
                  <AppSelect
                    id="pc-filter-partner"
                    searchable
                    value={filters.partnerId}
                    options={MOCK_RESCUE_PROVIDERS.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder="Tất cả"
                    searchPlaceholder="Tìm đối tác..."
                    onChange={(value) => updateFilters({ partnerId: value })}
                  />
                </div>
              )}
              <div>
                <label htmlFor="pc-filter-status" className={labelClass}>Trạng thái</label>
                <ClearableSelect
                  id="pc-filter-status"
                  value={filters.status}
                  options={[
                    { value: 'active', label: 'Hoạt động' },
                    { value: 'inactive', label: 'Không hoạt động' },
                  ]}
                  emptyLabel="Tất cả"
                  onChange={(status) => updateFilters({ status })}
                />
              </div>
            </div>
            <div className="flex gap-2 border-t px-4 py-3">
              <button type="button" onClick={resetAdvanced} className={`${compactOutlineBtnClass} flex-1 justify-center`}>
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

      <AdminDialog
        open={deleting !== null}
        title={hasOrders ? 'Không thể xóa doanh nghiệp' : 'Xóa doanh nghiệp'}
        onClose={() => setDeleting(null)}
        footer={
          <>
            <button type="button" onClick={() => setDeleting(null)} className={outlineBtnClass}>
              Đóng
            </button>
            {!hasOrders && (
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded bg-red-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-red-700"
              >
                Xóa
              </button>
            )}
            {hasOrders && deleting?.status === 'active' && (
              <button type="button" onClick={confirmDeactivate} className={primaryBtnClass}>
                Ngừng hoạt động
              </button>
            )}
          </>
        }
      >
        {deleting && (
          <div className="space-y-2 text-sm text-gray-700">
            <p className="font-bold text-gray-900">{deleting.name}</p>
            {hasOrders ? (
              <p>
                Doanh nghiệp đang gắn với {deleting.orderCount} đơn cứu hộ nên không xóa được.{' '}
                {deleting.status === 'active'
                  ? 'Bạn có thể ngừng hoạt động: đơn cũ giữ nguyên, đơn mới không chọn được doanh nghiệp này.'
                  : 'Doanh nghiệp này đã ngừng hoạt động.'}
              </p>
            ) : (
              <p>Doanh nghiệp sẽ bị xóa. Thao tác này không hoàn tác được.</p>
            )}
          </div>
        )}
      </AdminDialog>
    </div>
  );
};

export default PartnerCorporateList;
