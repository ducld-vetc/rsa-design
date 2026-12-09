import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  SlidersHorizontal,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Info,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CombinedSearchBar,
  SectionHeader,
  dataTableClass,
  dataTdClass,
  dataThClass,
  dataTheadRowClass,
  dataTbodyRowClass,
  filterLabelClass,
  inputClass,
  labelClass,
  outlineBtnClass,
  primaryBtnClass,
  selectClass,
} from '../rescue-partner-admin/adminUi';
import {
  ZALO_ACCOUNT_STATUS_LABEL,
  ZALO_STAFF,
  type ZaloAccount,
  type ZaloAccountStatus,
} from '../../data/zaloChatMockData';
import { addAccount, lockAccount, nowDateTime, updateAccount, useZaloState } from '../../data/zaloChatStore';

export const ZaloStatusBadge: React.FC<{ status: ZaloAccountStatus }> = ({ status }) => {
  const style =
    status === 'CONNECTED'
      ? 'bg-green-50 text-green-700 border-green-200'
      : status === 'DISCONNECTED'
      ? 'bg-red-50 text-red-600 border-red-200'
      : status === 'LOCKED'
      ? 'bg-red-600 text-white border-red-600'
      : 'bg-gray-50 text-gray-500 border-gray-200';
  const dot =
    status === 'CONNECTED' ? 'bg-green-500' : status === 'DISCONNECTED' ? 'bg-red-500' : status === 'LOCKED' ? 'bg-white' : 'bg-gray-400';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] font-bold whitespace-nowrap ${style}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dot}`} />
      {ZALO_ACCOUNT_STATUS_LABEL[status]}
    </span>
  );
};

const staffName = (username: string) => ZALO_STAFF.find((s) => s.username === username)?.fullName ?? username;

/* ------------------------------------------------------------------ */
/* Dialog khung chung (rộng hơn AdminDialog)                           */
/* ------------------------------------------------------------------ */
const Dialog: React.FC<{
  open: boolean;
  title: string;
  width?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer: React.ReactNode;
}> = ({ open, title, width = 'max-w-2xl', onClose, children, footer }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div
        className={`w-full ${width} max-h-[90vh] flex flex-col overflow-hidden rounded-lg border bg-white shadow-lg`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-vetc-green text-white px-4 py-2 flex items-center justify-between font-bold text-sm uppercase tracking-wide">
          <span>{title}</span>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/20" aria-label="Đóng">
            <X size={16} />
          </button>
        </div>
        <div className="p-5 overflow-y-auto custom-scrollbar">{children}</div>
        <div className="flex justify-end gap-2 border-t px-4 py-3 bg-gray-50">{footer}</div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Dialog cập nhật thông tin đăng nhập (thủ công)                      */
/* ------------------------------------------------------------------ */
const CredentialDialog: React.FC<{
  account: ZaloAccount | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}> = ({ account, onClose, onSaved }) => {
  const [cookie, setCookie] = useState('');
  const [imei, setImei] = useState('');
  const [userAgent, setUserAgent] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setCookie('');
    setImei('');
    setUserAgent('');
    setErrors({});
    setSubmitting(false);
    setShowGuide(account?.status === 'NOT_CONFIGURED');
  }, [account]);

  if (!account) return null;

  const validate = () => {
    const next: Record<string, string> = {};
    if (!cookie.trim()) next.cookie = 'Nhập cookie đã xuất từ trình duyệt';
    else {
      try {
        const parsed = JSON.parse(cookie);
        if (!Array.isArray(parsed) && typeof parsed !== 'object') next.cookie = 'Cookie phải là JSON';
      } catch {
        next.cookie = 'Cookie không đúng định dạng JSON';
      }
    }
    if (!imei.trim()) next.imei = 'Nhập imei (giá trị z_uuid)';
    if (!userAgent.trim()) next.userAgent = 'Nhập userAgent của trình duyệt';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setSubmitting(true);
    window.setTimeout(() => {
      updateAccount(account.id, {
        status: 'CONNECTED',
        disconnectReason: undefined,
        lastConnectedAt: nowDateTime(),
        lastCredentialUpdateAt: nowDateTime(),
        lastCredentialUpdateBy: 'rsa_test1',
        zaloUid: account.zaloUid || `72039${Math.floor(1e13 + Math.random() * 9e13)}`,
      });
      onSaved(`Đã cập nhật thông tin đăng nhập và kết nối thành công tài khoản "${account.displayName}"`);
      onClose();
    }, 1200);
  };

  const errorText = (key: string) =>
    errors[key] ? <p className="mt-1 text-[12px] text-red-500">{errors[key]}</p> : null;

  return (
    <Dialog
      open
      title="Cập nhật thông tin đăng nhập Zalo"
      onClose={submitting ? () => undefined : onClose}
      footer={
        <>
          <button type="button" onClick={onClose} disabled={submitting} className={`${outlineBtnClass} disabled:opacity-50`}>
            <span>Hủy</span>
          </button>
          <button type="button" onClick={handleSubmit} disabled={submitting} className={`${primaryBtnClass} disabled:opacity-60`}>
            {submitting ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
            <span>{submitting ? 'Đang kiểm tra kết nối...' : 'Lưu và kết nối'}</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 p-3 rounded border bg-gray-50">
          <div className={`w-10 h-10 rounded-full ${account.avatarColor} text-white flex items-center justify-center font-bold`}>
            {account.displayName.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-bold text-sm text-gray-800">{account.displayName}</div>
            <div className="text-xs text-gray-500">{account.phone}</div>
          </div>
          <ZaloStatusBadge status={account.status} />
        </div>

        <div className="flex gap-2 p-3 rounded border border-amber-200 bg-amber-50 text-[12px] text-amber-800">
          <ShieldAlert size={16} className="shrink-0 mt-0.5" />
          <div>
            Cookie, imei, userAgent có giá trị như mật khẩu. Sau khi lưu, hệ thống mã hoá và <b>không hiển thị lại</b>.
            Không gửi các giá trị này qua chat hay email.
          </div>
        </div>

        <div className="border rounded">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
          >
            <span className="flex items-center gap-2">
              <Info size={15} /> Hướng dẫn lấy thông tin đăng nhập
            </span>
            <ChevronDown size={14} className={`transition-transform ${showGuide ? 'rotate-180' : ''}`} />
          </button>
          {showGuide && (
            <ol className="px-5 pb-3 pt-1 space-y-1.5 text-[12px] text-gray-700 list-decimal">
              <li>Dùng một profile Chrome riêng, mở <b>chat.zalo.me</b> và quét QR bằng điện thoại giữ tài khoản {account.phone}.</li>
              <li>
                Mở DevTools (F12) → Console, chạy{' '}
                <code className="px-1 bg-gray-100 rounded">localStorage.getItem('z_uuid')</code> để lấy <b>imei</b>.
              </li>
              <li>
                Trong Console, chạy <code className="px-1 bg-gray-100 rounded">navigator.userAgent</code> để lấy <b>userAgent</b>.
              </li>
              <li>Dùng extension J2TEAM Cookies / Cookie-Editor, xuất cookie của chat.zalo.me dạng <b>JSON</b>.</li>
              <li>
                Dán 3 giá trị vào form bên dưới. Đóng tab Zalo Web, <b className="text-red-600">không bấm Đăng xuất</b>.
              </li>
            </ol>
          )}
        </div>

        <div>
          <label className={labelClass}>
            Cookie (JSON) <span className="text-red-500">*</span>
          </label>
          <textarea
            value={cookie}
            onChange={(e) => {
              setCookie(e.target.value);
              setErrors((p) => ({ ...p, cookie: '' }));
            }}
            rows={5}
            placeholder='[{"domain":".zalo.me","name":"zpw_sek","value":"..."}]'
            className={`w-full border rounded px-3 py-2 text-xs font-mono outline-none focus:border-vetc-green ${errors.cookie ? 'border-red-400' : ''}`}
          />
          {errorText('cookie')}
        </div>
        <div>
          <label className={labelClass}>
            imei <span className="text-red-500">*</span>
          </label>
          <input
            value={imei}
            onChange={(e) => {
              setImei(e.target.value);
              setErrors((p) => ({ ...p, imei: '' }));
            }}
            placeholder="vd: 3f9c2a1b-7d4e-4c55-9a7e-1e2f3a4b5c6d-..."
            className={`${inputClass} font-mono ${errors.imei ? 'border-red-400' : ''}`}
          />
          {errorText('imei')}
        </div>
        <div>
          <label className={labelClass}>
            userAgent <span className="text-red-500">*</span>
          </label>
          <input
            value={userAgent}
            onChange={(e) => {
              setUserAgent(e.target.value);
              setErrors((p) => ({ ...p, userAgent: '' }));
            }}
            placeholder="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ..."
            className={`${inputClass} font-mono ${errors.userAgent ? 'border-red-400' : ''}`}
          />
          {errorText('userAgent')}
        </div>
      </div>
    </Dialog>
  );
};

/* ------------------------------------------------------------------ */
/* Dialog phân bổ nhân viên                                            */
/* ------------------------------------------------------------------ */
const AssignDialog: React.FC<{
  account: ZaloAccount | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}> = ({ account, onClose, onSaved }) => {
  const [selected, setSelected] = useState<string[]>([]);
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    setSelected(account?.assignedStaff ?? []);
    setKeyword('');
  }, [account]);

  if (!account) return null;

  const teams = Array.from(new Set(ZALO_STAFF.map((s) => s.team)));
  const match = (s: (typeof ZALO_STAFF)[number]) =>
    !keyword.trim() ||
    `${s.fullName} ${s.username}`.toLowerCase().includes(keyword.trim().toLowerCase());

  const toggle = (username: string) =>
    setSelected((prev) => (prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]));

  return (
    <Dialog
      open
      width="max-w-lg"
      title="Phân bổ nhân viên"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={outlineBtnClass}>
            <span>Hủy</span>
          </button>
          <button
            type="button"
            onClick={() => {
              updateAccount(account.id, { assignedStaff: selected });
              onSaved(`Đã phân bổ ${selected.length} nhân viên cho "${account.displayName}"`);
              onClose();
            }}
            className={primaryBtnClass}
          >
            <UserPlus size={16} />
            <span>Lưu phân bổ</span>
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <p className="text-[12px] text-gray-500">
          Nhân viên được phân bổ sẽ xem và trả lời được các hội thoại của tài khoản <b>{account.displayName}</b>.
        </p>
        <div className="relative">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm nhân viên theo tên / username"
            className={`${inputClass} pl-8`}
          />
        </div>
        {teams.map((team) => {
          const members = ZALO_STAFF.filter((s) => s.team === team && match(s));
          if (!members.length) return null;
          return (
            <div key={team}>
              <div className="text-[11px] font-bold uppercase text-gray-400 mb-1">{team}</div>
              <div className="border rounded divide-y">
                {members.map((s) => (
                  <label key={s.username} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={selected.includes(s.username)}
                      onChange={() => toggle(s.username)}
                      className="accent-[#00A859] w-4 h-4"
                    />
                    <div className="min-w-0">
                      <div className="text-sm text-gray-800">{s.fullName}</div>
                      <div className="text-[11px] text-gray-400">{s.username}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
        <div className="text-[12px] text-gray-500">Đã chọn: {selected.length} nhân viên</div>
      </div>
    </Dialog>
  );
};

/* ------------------------------------------------------------------ */
/* Dialog thêm tài khoản                                               */
/* ------------------------------------------------------------------ */
const CreateAccountDialog: React.FC<{ open: boolean; onClose: () => void; onSaved: (message: string) => void }> = ({
  open,
  onClose,
  onSaved,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setPhone('');
      setNote('');
      setError('');
    }
  }, [open]);

  const submit = () => {
    if (!name.trim() || !/^0\d{9}$/.test(phone.trim())) {
      setError('Nhập tên hiển thị và số điện thoại hợp lệ (10 số, bắt đầu bằng 0)');
      return;
    }
    addAccount({
      id: `za-${Date.now()}`,
      displayName: name.trim(),
      phone: phone.trim(),
      zaloUid: '',
      avatarColor: 'bg-indigo-500',
      status: 'NOT_CONFIGURED',
      lastConnectedAt: '',
      lastCredentialUpdateAt: '',
      lastCredentialUpdateBy: '',
      assignedStaff: [],
      note: note.trim(),
    });
    onSaved(`Đã thêm tài khoản "${name.trim()}". Cập nhật thông tin đăng nhập để kết nối.`);
    onClose();
  };

  return (
    <Dialog
      open={open}
      width="max-w-lg"
      title="Thêm tài khoản Zalo"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={outlineBtnClass}>
            <span>Hủy</span>
          </button>
          <button type="button" onClick={submit} className={primaryBtnClass}>
            <Plus size={16} />
            <span>Thêm mới</span>
          </button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className={labelClass}>
            Tên hiển thị <span className="text-red-500">*</span>
          </label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="vd: VETC Cứu hộ - Miền Trung"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>
            Số điện thoại đăng ký Zalo <span className="text-red-500">*</span>
          </label>
          <input
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setError('');
            }}
            placeholder="0901000444"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Ghi chú</label>
          <input value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
        </div>
        {error && <p className="text-[12px] text-red-500">{error}</p>}
        <p className="text-[12px] text-gray-500">
          Nên dùng số Zalo do công ty sở hữu (SIM công ty), không dùng Zalo cá nhân của nhân viên.
        </p>
      </div>
    </Dialog>
  );
};

/* ------------------------------------------------------------------ */
/* Trang chính                                                         */
/* ------------------------------------------------------------------ */
type QuickField = 'name' | 'phone' | 'staff';
const QUICK_SEARCH_OPTIONS: { value: QuickField; label: string }[] = [
  { value: 'name', label: 'Tên tài khoản' },
  { value: 'phone', label: 'Số điện thoại' },
  { value: 'staff', label: 'Nhân viên' },
];
const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const buildPageItems = (currentPage: number, totalPages: number): Array<number | 'ellipsis'> => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, 'ellipsis', totalPages];
  if (currentPage >= totalPages - 3) return [1, 'ellipsis', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, 'ellipsis', currentPage - 1, currentPage, currentPage + 1, 'ellipsis', totalPages];
};

const compactPrimary =
  'inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded bg-vetc-green px-3 text-xs font-bold text-white hover:bg-green-700';
const compactOutline =
  'inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded border border-gray-200 bg-white px-3 text-xs font-bold text-gray-600 hover:border-vetc-green hover:text-vetc-green disabled:cursor-not-allowed disabled:opacity-40';
const footerBtn =
  'flex items-center gap-1.5 bg-white border px-3 py-1.5 rounded text-xs font-bold text-gray-700 hover:border-vetc-green hover:text-vetc-green disabled:opacity-40 disabled:cursor-not-allowed';

const exportCsv = (rows: ZaloAccount[]) => {
  const header = ['STT', 'Tài khoản Zalo', 'Số điện thoại', 'Zalo UID', 'Trạng thái', 'Nhân viên phân bổ', 'Kết nối gần nhất', 'Cập nhật đăng nhập', 'Người cập nhật'];
  const lines = rows.map((a, i) => [
    i + 1,
    a.displayName,
    a.phone,
    a.zaloUid,
    ZALO_ACCOUNT_STATUS_LABEL[a.status],
    a.assignedStaff.map(staffName).join('; '),
    a.lastConnectedAt,
    a.lastCredentialUpdateAt,
    a.lastCredentialUpdateBy,
  ]);
  const csv = [header, ...lines].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'tai-khoan-zalo.csv';
  link.click();
  URL.revokeObjectURL(url);
};

const ZaloAccountManagement: React.FC = () => {
  const { accounts } = useZaloState();
  /* Tìm nhanh: chọn trường + nhập giá trị, bấm Tìm kiếm / Enter mới áp dụng */
  const [draftField, setDraftField] = useState<QuickField>('name');
  const [draftValue, setDraftValue] = useState('');
  const [search, setSearch] = useState<{ field: QuickField; value: string }>({ field: 'name', value: '' });
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'' | ZaloAccountStatus>('');
  const [staffFilter, setStaffFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [credentialTarget, setCredentialTarget] = useState<ZaloAccount | null>(null);
  const [assignTarget, setAssignTarget] = useState<ZaloAccount | null>(null);
  const [creating, setCreating] = useState(false);
  const [checkingIds, setCheckingIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [notice]);

  const disconnected = accounts.filter((a) => a.status === 'DISCONNECTED');
  const locked = accounts.filter((a) => a.status === 'LOCKED');

  const rows = useMemo(
    () =>
      accounts.filter((a) => {
        if (statusFilter && a.status !== statusFilter) return false;
        if (staffFilter && !a.assignedStaff.includes(staffFilter)) return false;
        const k = search.value.trim().toLowerCase();
        if (!k) return true;
        if (search.field === 'name') return a.displayName.toLowerCase().includes(k);
        if (search.field === 'phone') return a.phone.includes(k);
        return a.assignedStaff.some((u) => `${u} ${staffName(u)}`.toLowerCase().includes(k));
      }),
    [accounts, search, statusFilter, staffFilter],
  );

  useEffect(() => setCurrentPage(1), [search, statusFilter, staffFilter, pageSize]);

  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const rangeStart = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalItems);
  const pageItems = buildPageItems(currentPage, totalPages);
  const allPageSelected = paginated.length > 0 && paginated.every((a) => selectedIds.includes(a.id));
  const advancedCount = [statusFilter, staffFilter].filter(Boolean).length;
  const hasActiveFilters = Boolean(search.value.trim() || advancedCount);

  const applySearch = () => setSearch({ field: draftField, value: draftValue });
  const clearFilters = () => {
    setDraftValue('');
    setSearch({ field: draftField, value: '' });
    setStatusFilter('');
    setStaffFilter('');
  };
  const togglePage = () =>
    setSelectedIds((cur) =>
      allPageSelected ? cur.filter((id) => !paginated.some((a) => a.id === id)) : Array.from(new Set([...cur, ...paginated.map((a) => a.id)])),
    );
  const toggleRow = (id: string) => setSelectedIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const checkConnections = (list: ZaloAccount[]) => {
    const targets = list.filter((a) => a.status !== 'NOT_CONFIGURED');
    if (targets.length === 0) {
      setNotice({ type: 'error', text: 'Chọn tài khoản đã cấu hình đăng nhập để kiểm tra kết nối.' });
      return;
    }
    setCheckingIds(targets.map((a) => a.id));
    window.setTimeout(() => {
      setCheckingIds([]);
      targets.filter((a) => a.status === 'CONNECTED').forEach((a) => updateAccount(a.id, { lastConnectedAt: nowDateTime() }));
      const failed = targets.filter((a) => a.status !== 'CONNECTED');
      setNotice(
        failed.length
          ? { type: 'error', text: `Không kết nối được: ${failed.map((a) => a.displayName).join(', ')}. Cần cập nhật lại thông tin đăng nhập.` }
          : { type: 'success', text: `${targets.length} tài khoản đang kết nối bình thường.` },
      );
    }, 900);
  };

  return (
    <div className="space-y-3 animate-in fade-in duration-500 w-full min-w-0 max-w-full">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-black text-gray-800 uppercase tracking-tight">Quản lý tài khoản Zalo</h1>
      </div>

      {notice && (
        <div
          className={`rounded border px-3 py-1.5 text-sm font-medium ${
            notice.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {disconnected.length > 0 && (
        <div className="flex items-center gap-2 rounded border border-red-200 bg-red-50 px-3 py-1.5 text-sm text-red-700">
          <AlertTriangle size={15} className="shrink-0" />
          <span className="flex-1">
            <b>{disconnected.map((a) => a.displayName).join(', ')}</b> đang mất kết nối — tin nhắn khách gửi đến sẽ không vào hệ
            thống cho đến khi cập nhật lại đăng nhập.
          </span>
          {disconnected.length === 1 && (
            <button type="button" onClick={() => setCredentialTarget(disconnected[0])} className="shrink-0 text-xs font-bold underline hover:no-underline">
              Cập nhật đăng nhập
            </button>
          )}
        </div>
      )}

      {locked.length > 0 && (
        <div className="flex items-center gap-2 rounded border border-red-300 bg-red-50 px-3 py-1.5 text-sm text-red-700">
          <ShieldAlert size={15} className="shrink-0" />
          <span className="flex-1">
            <b>{locked.map((a) => a.displayName).join(', ')}</b> bị Zalo khóa — đã loại khỏi phân bổ, hội thoại cứu hộ đang mở được tự chuyển sang
            tài khoản khác.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <CombinedSearchBar
          field={draftField}
          value={draftValue}
          options={QUICK_SEARCH_OPTIONS}
          onFieldChange={(next) => {
            setDraftField(next);
            setDraftValue('');
          }}
          onValueChange={setDraftValue}
          onSubmit={applySearch}
        />
        <button type="button" onClick={() => setAdvancedOpen(true)} className={compactOutline}>
          <SlidersHorizontal size={14} />
          <span>Nâng cao</span>
          {advancedCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-vetc-green px-1 text-[10px] text-white">
              {advancedCount}
            </span>
          )}
        </button>
        <button type="button" onClick={applySearch} className={compactPrimary}>
          <Search size={14} />
          <span>Tìm kiếm</span>
        </button>
        <button type="button" onClick={clearFilters} disabled={!hasActiveFilters} className={compactOutline}>
          <Trash2 size={14} />
          <span>Xóa lọc</span>
        </button>
        <button type="button" onClick={() => exportCsv(rows)} className={compactPrimary}>
          <FileSpreadsheet size={14} />
          <span>Xuất Excel</span>
        </button>
        <button type="button" onClick={() => setCreating(true)} className={compactOutline}>
          <Plus size={14} />
          <span>Thêm tài khoản</span>
        </button>
      </div>

      <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
        <div className="bg-vetc-green text-white px-4 py-2 font-bold text-sm uppercase tracking-wide">Danh sách tài khoản Zalo</div>
        <div className="w-full overflow-x-auto overscroll-x-contain custom-scrollbar">
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[1100px]">
            <thead>
              <tr className="bg-gray-50 border-b text-gray-600">
                <th className="px-3 py-2 text-center w-10 font-bold border-r">
                  <input type="checkbox" checked={allPageSelected} onChange={togglePage} aria-label="Chọn tất cả" />
                </th>
                <th className="px-3 py-2 text-center w-12 font-bold border-r">STT</th>
                <th className="px-3 py-2 text-center w-28 font-bold border-r">Thao tác</th>
                <th className="px-3 py-2 text-left font-bold border-r min-w-[220px]">Tài khoản Zalo</th>
                <th className="px-3 py-2 text-center font-bold border-r w-32">Trạng thái</th>
                <th className="px-3 py-2 text-left font-bold border-r min-w-[200px]">Lý do mất kết nối</th>
                <th className="px-3 py-2 text-left font-bold border-r min-w-[220px]">Nhân viên được phân bổ</th>
                <th className="px-3 py-2 text-left font-bold border-r w-32">Kết nối gần nhất</th>
                <th className="px-3 py-2 text-left font-bold border-r w-32">Cập nhật đăng nhập</th>
                <th className="px-3 py-2 text-left font-bold w-28">Người cập nhật</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginated.map((a, index) => {
                const checking = checkingIds.includes(a.id);
                return (
                  <tr key={a.id} className="align-top hover:bg-gray-50">
                    <td className="px-3 py-2 text-center border-r">
                      <input type="checkbox" checked={selectedIds.includes(a.id)} onChange={() => toggleRow(a.id)} aria-label={`Chọn ${a.displayName}`} />
                    </td>
                    <td className="px-3 py-2 text-center border-r text-gray-600">{(currentPage - 1) * pageSize + index + 1}</td>
                    <td className="px-3 py-2 border-r">
                      <div className="flex items-center justify-center gap-2 text-blue-500">
                        <button type="button" title="Cập nhật thông tin đăng nhập" className="hover:text-blue-700" onClick={() => setCredentialTarget(a)}>
                          <KeyRound size={15} />
                        </button>
                        <button type="button" title="Phân bổ nhân viên" className="hover:text-blue-700" onClick={() => setAssignTarget(a)}>
                          <UserPlus size={15} />
                        </button>
                        <button
                          type="button"
                          title="Kiểm tra kết nối"
                          className="hover:text-green-700 disabled:opacity-30 disabled:cursor-not-allowed"
                          disabled={a.status === 'NOT_CONFIGURED' || checking}
                          onClick={() => checkConnections([a])}
                        >
                          <RefreshCw size={15} className={checking ? 'animate-spin' : ''} />
                        </button>
                        {a.status === 'CONNECTED' && (
                          <button
                            type="button"
                            title="Demo: giả lập Zalo khóa tài khoản"
                            className="text-gray-300 hover:text-red-600"
                            onClick={() => {
                              lockAccount(a.id);
                              setNotice({ type: 'error', text: `Demo: "${a.displayName}" bị Zalo khóa. Hội thoại cứu hộ đang mở đã tự chuyển sang tài khoản khác.` });
                            }}
                          >
                            <ShieldAlert size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 border-r">
                      <div className="font-bold text-blue-600">{a.displayName}</div>
                      <div className="text-gray-500 mt-0.5">Số điện thoại: {a.phone}</div>
                      {a.zaloUid && <div className="text-gray-400 font-mono mt-0.5">UID {a.zaloUid}</div>}
                    </td>
                    <td className="px-3 py-2 border-r text-center">
                      <ZaloStatusBadge status={a.status} />
                    </td>
                    <td className="px-3 py-2 border-r text-gray-600">
                      {a.status === 'LOCKED' ? (
                        <>
                          <div className="text-red-600 font-medium">{a.disconnectReason}</div>
                          <div className="text-gray-500 mt-0.5">
                            Khóa lúc {a.lockedAt} · đã chuyển {a.movedSessions ?? 0} phiên cứu hộ
                          </div>
                        </>
                      ) : a.status === 'DISCONNECTED' ? (
                        a.disconnectReason || '—'
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2 border-r text-gray-700">
                      {a.assignedStaff.length ? (
                        a.assignedStaff.map((u) => (
                          <div key={u}>
                            {staffName(u)} <span className="text-gray-400">({u})</span>
                          </div>
                        ))
                      ) : (
                        <button type="button" onClick={() => setAssignTarget(a)} className="text-gray-400 hover:text-blue-600 hover:underline">
                          Chưa phân bổ
                        </button>
                      )}
                    </td>
                    <td className="px-3 py-2 border-r text-gray-700">
                      {a.lastConnectedAt ? (
                        <>
                          <div>{a.lastConnectedAt.slice(0, 10)}</div>
                          <div>{a.lastConnectedAt.slice(11)}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2 border-r text-gray-700">
                      {a.lastCredentialUpdateAt ? (
                        <>
                          <div>{a.lastCredentialUpdateAt.slice(0, 10)}</div>
                          <div>{a.lastCredentialUpdateAt.slice(11)}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2 text-gray-700">{a.lastCredentialUpdateBy || '—'}</td>
                  </tr>
                );
              })}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-gray-400">
                    Không có tài khoản phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col lg:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-gray-50/50">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                selectedIds.length
                  ? checkConnections(accounts.filter((a) => selectedIds.includes(a.id)))
                  : setNotice({ type: 'error', text: 'Chọn ít nhất 1 tài khoản.' })
              }
              disabled={checkingIds.length > 0}
              className={footerBtn}
            >
              <RefreshCw size={14} />
              Kiểm tra kết nối
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <span className="text-xs text-gray-500 mr-2">
              Đang xem {rangeStart} đến {rangeEnd} trong {totalItems} mục
            </span>
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded border bg-white disabled:opacity-40 hover:border-vetc-green"
            >
              <ChevronLeft size={16} />
            </button>
            {pageItems.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`e-${idx}`} className="px-1 text-gray-400">
                  ...
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCurrentPage(item)}
                  className={`w-8 h-8 rounded-full text-xs font-bold ${
                    currentPage === item ? 'bg-vetc-green text-white' : 'bg-white border text-gray-600 hover:border-vetc-green'
                  }`}
                >
                  {item}
                </button>
              ),
            )}
            <button
              type="button"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded border bg-white disabled:opacity-40 hover:border-vetc-green"
            >
              <ChevronRight size={16} />
            </button>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="border rounded px-2 py-1 text-xs bg-white outline-none focus:border-vetc-green"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {advancedOpen && (
        <div className="fixed inset-0 z-[70] flex justify-end bg-black/30" onClick={() => setAdvancedOpen(false)}>
          <aside className="flex h-full w-full max-w-sm flex-col bg-white shadow-xl" onClick={(e) => e.stopPropagation()} aria-label="Lọc nâng cao">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <p className="text-sm font-black text-gray-900">Lọc nâng cao</p>
              <button type="button" onClick={() => setAdvancedOpen(false)} className="rounded p-1 text-gray-500 hover:bg-gray-100" aria-label="Đóng">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div>
                <label className={labelClass}>Trạng thái kết nối</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as '' | ZaloAccountStatus)} className={selectClass}>
                  <option value="">Tất cả</option>
                  {(Object.keys(ZALO_ACCOUNT_STATUS_LABEL) as ZaloAccountStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {ZALO_ACCOUNT_STATUS_LABEL[st]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Nhân viên được phân bổ</label>
                <select value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className={selectClass}>
                  <option value="">Tất cả</option>
                  {ZALO_STAFF.map((st) => (
                    <option key={st.username} value={st.username}>
                      {st.fullName} ({st.username})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2 border-t px-4 py-3">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('');
                  setStaffFilter('');
                }}
                className={`${compactOutline} flex-1 justify-center`}
              >
                Xóa lọc
              </button>
              <button type="button" onClick={() => setAdvancedOpen(false)} className={`${compactPrimary} flex-1 justify-center`}>
                Áp dụng
              </button>
            </div>
          </aside>
        </div>
      )}

      <CredentialDialog
        account={credentialTarget}
        onClose={() => setCredentialTarget(null)}
        onSaved={(text) => setNotice({ type: 'success', text })}
      />
      <AssignDialog
        account={assignTarget}
        onClose={() => setAssignTarget(null)}
        onSaved={(text) => setNotice({ type: 'success', text })}
      />
      <CreateAccountDialog
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={(text) => setNotice({ type: 'success', text })}
      />
    </div>
  );
};

export default ZaloAccountManagement;
