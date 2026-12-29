import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  SlidersHorizontal,
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Info,
  QrCode,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  Wand2,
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
import {
  CURRENT_STAFF,
  activeSessionOf,
  addAccount,
  lockAccount,
  nowDateTime,
  updateAccount,
  useZaloState,
} from '../../data/zaloChatStore';
import { runningAiOf, setAiEnabled, useAiSwitch, useZaloAi } from '../../data/zaloAiStore';
import { DEFAULT_AUTO_ASSIGN, planAutoAssign, type AutoAssignMode, type AutoAssignOptions } from '../../data/zaloAutoAssign';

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

/** Tải mỗi tài khoản = số hội thoại đang có phiên mở */
const useAccountLoads = () => {
  const { accounts, conversations, sessions } = useZaloState();
  return useMemo(
    () =>
      accounts.map((a) => ({
        accountId: a.id,
        activeConversations: conversations.filter((c) => c.accountId === a.id && activeSessionOf(c.id, sessions)).length,
      })),
    [accounts, conversations, sessions],
  );
};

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
/* Dialog đăng nhập bằng QR (zca-js loginQR)                           */
/* Mock các sự kiện: QRCodeGenerated → QRCodeScanned → GotLoginInfo,   */
/* QRCodeExpired (100 giây), QRCodeDeclined                            */
/* ------------------------------------------------------------------ */
const QR_TTL = 100;
type QrState = 'GENERATING' | 'GENERATED' | 'SCANNED' | 'EXPIRED' | 'DECLINED' | 'SUCCESS' | 'FAILED';

/* Mã QR giả lập (prototype không có Zalo thật) */
const FakeQr: React.FC<{ seed: number; dim?: boolean }> = ({ seed, dim }) => {
  const n = 29;
  const cells: React.ReactNode[] = [];
  let x = seed * 9301 + 49297;
  const rnd = () => {
    x = (x * 9301 + 49297) % 233280;
    return x / 233280;
  };
  const inFinder = (r: number, c: number) =>
    (r < 8 && c < 8) || (r < 8 && c >= n - 8) || (r >= n - 8 && c < 8);
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      if (inFinder(r, c)) continue;
      if (rnd() > 0.52) cells.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} />);
    }
  const finder = (r: number, c: number) => (
    <g key={`f${r}${c}`}>
      <rect x={c} y={r} width={7} height={7} />
      <rect x={c + 1} y={r + 1} width={5} height={5} fill="#fff" />
      <rect x={c + 2} y={r + 2} width={3} height={3} />
    </g>
  );
  return (
    <svg viewBox={`-2 -2 ${n + 4} ${n + 4}`} className={`w-52 h-52 transition ${dim ? 'opacity-10' : ''}`} shapeRendering="crispEdges">
      <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#fff" />
      <g fill="#111827">
        {cells}
        {finder(0, 0)}
        {finder(0, n - 7)}
        {finder(n - 7, 0)}
      </g>
    </svg>
  );
};

const QrLoginDialog: React.FC<{
  account: ZaloAccount | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}> = ({ account, onClose, onSaved }) => {
  const { accounts } = useZaloState();
  const [state, setState] = useState<QrState>('GENERATING');
  const [seed, setSeed] = useState(1);
  const [left, setLeft] = useState(QR_TTL);
  const [error, setError] = useState('');
  const [scanner, setScanner] = useState<{ name: string; color: string } | null>(null);

  const generate = () => {
    setState('GENERATING');
    setError('');
    setScanner(null);
    window.setTimeout(() => {
      setSeed((s) => s + 1);
      setLeft(QR_TTL);
      setState('GENERATED');
    }, 700);
  };

  useEffect(() => {
    if (account) generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.id]);

  // Đếm ngược mã QR; hết giờ → QRCodeExpired
  useEffect(() => {
    if (state !== 'GENERATED') return;
    if (left <= 0) {
      setState('EXPIRED');
      return;
    }
    const t = window.setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [state, left]);

  // Thành công → tự đóng sau 2 giây
  useEffect(() => {
    if (state !== 'SUCCESS' || !account) return;
    const t = window.setTimeout(() => {
      onSaved(`Đã đăng nhập bằng QR và kết nối thành công tài khoản "${account.displayName}"`);
      onClose();
    }, 2000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (!account) return null;

  /* ---- Giả lập thao tác trên điện thoại ---- */
  const simulateScan = () => {
    setScanner({ name: account.displayName, color: account.avatarColor });
    setState('SCANNED');
  };
  const simulateWrongScan = () => {
    const other = accounts.find((a) => a.id !== account.id && a.zaloUid);
    setScanner({ name: other?.displayName ?? 'Zalo khác', color: other?.avatarColor ?? 'bg-gray-500' });
    setError(
      account.zaloUid
        ? `Sai tài khoản Zalo. Hãy quét bằng tài khoản "${account.displayName}" (${account.phone}).`
        : `Tài khoản Zalo này đã được thêm (${other?.displayName ?? 'tài khoản khác'}).`,
    );
    setState('FAILED');
  };
  const simulateConfirm = () => {
    updateAccount(account.id, {
      status: 'CONNECTED',
      disconnectReason: undefined,
      lastConnectedAt: nowDateTime(),
      lastCredentialUpdateAt: nowDateTime(),
      lastCredentialUpdateBy: CURRENT_STAFF,
      zaloUid: account.zaloUid || `72039${Math.floor(1e13 + Math.random() * 9e13)}`,
    });
    setState('SUCCESS');
  };

  const mm = String(Math.floor(left / 60)).padStart(1, '0');
  const ss = String(left % 60).padStart(2, '0');
  const canRetry = state === 'EXPIRED' || state === 'DECLINED' || state === 'FAILED';
  const demoBtn = 'px-2 py-1 rounded border border-dashed border-gray-300 text-[11px] text-gray-500 hover:border-gray-500 hover:text-gray-700';

  return (
    <Dialog
      open
      width="max-w-xl"
      title="Đăng nhập Zalo bằng mã QR"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={outlineBtnClass}>
            <span>{state === 'SUCCESS' ? 'Đóng' : 'Hủy'}</span>
          </button>
          {canRetry && (
            <button type="button" onClick={generate} className={primaryBtnClass}>
              <RefreshCw size={16} />
              <span>Tạo mã mới</span>
            </button>
          )}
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
          <ZaloStatusBadge status={accounts.find((x) => x.id === account.id)?.status ?? account.status} />
        </div>

        <div className="flex gap-5 items-start">
          {/* Mã QR */}
          <div className="shrink-0 flex flex-col items-center">
            <div className="relative w-56 h-56 rounded-lg border-2 border-gray-200 flex items-center justify-center bg-white">
              {state === 'GENERATING' ? (
                <div className="flex flex-col items-center gap-2 text-gray-400 text-xs">
                  <Loader2 size={28} className="animate-spin" />
                  Đang tạo mã QR...
                </div>
              ) : (
                <FakeQr seed={seed} dim={state !== 'GENERATED'} />
              )}
              {(state === 'SCANNED' || state === 'SUCCESS' || (state === 'FAILED' && scanner)) && scanner && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                  <div className={`w-14 h-14 rounded-full ${scanner.color} text-white flex items-center justify-center text-xl font-bold ring-4 ring-white`}>
                    {scanner.name.charAt(0)}
                  </div>
                  {state === 'SUCCESS' && <CheckCircle2 size={26} className="text-green-600" />}
                </div>
              )}
              {(state === 'EXPIRED' || state === 'DECLINED') && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-gray-600">
                  <CircleSlash size={28} />
                  <button type="button" onClick={generate} className="text-xs font-bold text-blue-600 hover:underline">
                    Tạo mã mới
                  </button>
                </div>
              )}
            </div>
            <div className="mt-2 h-4 text-[12px] text-gray-500">
              {state === 'GENERATED' && (
                <>
                  Mã hết hạn sau <b className={left <= 15 ? 'text-red-600' : 'text-gray-700'}>{mm}:{ss}</b>
                </>
              )}
            </div>
          </div>

          {/* Hướng dẫn + trạng thái */}
          <div className="min-w-0 flex-1 space-y-3">
            <ol className="space-y-1.5 text-[13px] text-gray-700 list-decimal pl-4">
              <li>
                Mở app <b>Zalo</b> trên điện thoại giữ tài khoản <b>{account.phone}</b>
              </li>
              <li>
                Bấm biểu tượng <b>quét QR</b> và quét mã bên cạnh
              </li>
              <li>
                Bấm <b>Đăng nhập</b> trên điện thoại để xác nhận
              </li>
            </ol>

            {state === 'SCANNED' && scanner && (
              <div className="flex gap-2 p-2.5 rounded border border-blue-200 bg-blue-50 text-[12px] text-blue-800">
                <Smartphone size={16} className="shrink-0 mt-0.5" />
                <div>
                  Đã quét bởi <b>{scanner.name}</b>. Xác nhận đăng nhập trên điện thoại.
                </div>
              </div>
            )}
            {state === 'EXPIRED' && (
              <div className="p-2.5 rounded border border-gray-200 bg-gray-50 text-[12px] text-gray-700">Mã đã hết hạn. Tạo mã mới để quét lại.</div>
            )}
            {state === 'DECLINED' && (
              <div className="p-2.5 rounded border border-amber-200 bg-amber-50 text-[12px] text-amber-800">
                Đăng nhập đã bị từ chối trên điện thoại.
              </div>
            )}
            {state === 'FAILED' && (
              <div className="flex gap-2 p-2.5 rounded border border-red-200 bg-red-50 text-[12px] text-red-700">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                <div>{error || 'Không đăng nhập được, thử lại.'}</div>
              </div>
            )}
            {state === 'SUCCESS' && (
              <div className="flex gap-2 p-2.5 rounded border border-green-200 bg-green-50 text-[12px] text-green-800">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <div>
                  <b>Kết nối thành công.</b> Hệ thống lưu phiên đăng nhập và tự kết nối lại, chỉ cần quét lại khi phiên hết hạn.
                </div>
              </div>
            )}

            <div className="flex gap-2 p-2.5 rounded border border-amber-200 bg-amber-50 text-[12px] text-amber-800">
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <div>
                Không mở Zalo Web của tài khoản này trên trình duyệt khác (sẽ làm mất kết nối). App Zalo trên điện thoại vẫn dùng bình thường.
              </div>
            </div>
          </div>
        </div>

        {/* Prototype: giả lập thao tác trên điện thoại */}
        {(state === 'GENERATED' || state === 'SCANNED') && (
          <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-dashed">
            <span className="text-[11px] font-bold uppercase text-gray-400 mr-1">Demo điện thoại:</span>
            {state === 'GENERATED' ? (
              <>
                <button type="button" className={demoBtn} onClick={simulateScan}>Quét mã</button>
                <button type="button" className={demoBtn} onClick={simulateWrongScan}>Quét bằng Zalo khác</button>
                <button type="button" className={demoBtn} onClick={() => setState('EXPIRED')}>Hết hạn ngay</button>
              </>
            ) : (
              <>
                <button type="button" className={demoBtn} onClick={simulateConfirm}>Bấm Đăng nhập</button>
                <button type="button" className={demoBtn} onClick={() => setState('DECLINED')}>Từ chối</button>
              </>
            )}
          </div>
        )}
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
  const [auto, setAuto] = useState<{ load: number; target: number; shortage: number; reasons: Record<string, string> } | null>(null);
  const { accounts } = useZaloState();
  const loads = useAccountLoads();

  useEffect(() => {
    setSelected(account?.assignedStaff ?? []);
    setKeyword('');
    setAuto(null);
  }, [account]);

  if (!account) return null;

  const teams = Array.from(new Set(ZALO_STAFF.map((s) => s.team)));
  const match = (s: (typeof ZALO_STAFF)[number]) =>
    !keyword.trim() ||
    `${s.fullName} ${s.username}`.toLowerCase().includes(keyword.trim().toLowerCase());

  const toggle = (username: string) =>
    setSelected((prev) => (prev.includes(username) ? prev.filter((u) => u !== username) : [...prev, username]));

  const autoPick = () => {
    const [row] = planAutoAssign(accounts, loads, DEFAULT_AUTO_ASSIGN, ZALO_STAFF, { accountId: account.id, selected });
    setSelected(row.after);
    setAuto({ load: row.load, target: row.target, shortage: row.shortage, reasons: row.reasons });
  };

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
        <div className="flex items-start gap-3 rounded border border-blue-100 bg-blue-50/60 px-3 py-2">
          <div className="flex-1 text-[12px] text-gray-600">
            {auto ? (
              <>
                Tải hiện tại <b>{auto.load}</b> hội thoại đang mở → cần <b>{auto.target}</b> nhân viên.{' '}
                {Object.keys(auto.reasons).length
                  ? `Đã tự chọn thêm ${Object.keys(auto.reasons).length} người, bạn vẫn có thể chỉnh trước khi lưu.`
                  : 'Đã đủ nhân viên, không cần bổ sung.'}
                {auto.shortage > 0 && (
                  <span className="block text-red-600 mt-0.5">
                    Thiếu {auto.shortage} nhân viên: mọi nhân viên còn lại đã phụ trách tối đa {DEFAULT_AUTO_ASSIGN.maxAccountsPerStaff} tài khoản.
                  </span>
                )}
              </>
            ) : (
              <>Không muốn tự chọn? Hệ thống sẽ chọn theo tải hội thoại, nhóm phụ trách và số tài khoản mỗi người đang giữ.</>
            )}
          </div>
          <button type="button" onClick={autoPick} className={`${compactOutline} !h-[30px]`}>
            <Wand2 size={14} />
            <span>Phân bổ tự động</span>
          </button>
        </div>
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
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-gray-800">{s.fullName}</div>
                      <div className="text-[11px] text-gray-400">{s.username}</div>
                    </div>
                    {auto?.reasons[s.username] && selected.includes(s.username) && (
                      <span className="shrink-0 max-w-[55%] rounded bg-green-50 border border-green-200 px-1.5 py-0.5 text-[10px] text-green-700">
                        Tự động · {auto.reasons[s.username]}
                      </span>
                    )}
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
const CreateAccountDialog: React.FC<{ open: boolean; onClose: () => void; onCreated: (account: ZaloAccount) => void }> = ({
  open,
  onClose,
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const { accounts } = useZaloState();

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
    if (accounts.some((a) => a.phone === phone.trim())) {
      setError('Số điện thoại đã có trong danh sách tài khoản Zalo');
      return;
    }
    const account: ZaloAccount = {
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
    };
    addAccount(account);
    onClose();
    onCreated(account);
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
            <span>Tiếp tục: Quét QR đăng nhập</span>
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
/* Bật / tắt Chat Bot AI                                               */
/* ------------------------------------------------------------------ */
const Switch: React.FC<{ checked: boolean; onChange: () => void; label: string; disabled?: boolean; title?: string }> = ({
  checked,
  onChange,
  label,
  disabled,
  title,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    title={title}
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-vetc-green disabled:cursor-not-allowed disabled:opacity-40 ${
      checked ? 'bg-vetc-green' : 'bg-gray-300'
    }`}
  >
    <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[18px]' : 'translate-x-0.5'}`} />
  </button>
);

/** target: null = đóng · 'ALL' = tắt chung · tài khoản = tắt riêng */
const TurnOffAiDialog: React.FC<{ target: 'ALL' | ZaloAccount | null; onClose: () => void; onSaved: (message: string) => void }> = ({
  target,
  onClose,
  onSaved,
}) => {
  const all = useZaloAi();
  const [stopNow, setStopNow] = useState(false);
  useEffect(() => setStopNow(false), [target]);
  if (!target) return null;
  const account = target === 'ALL' ? undefined : target;
  const running = runningAiOf(all, account?.id).length;
  const option = (value: boolean, title: string, desc: string) => (
    <label className={`block cursor-pointer rounded border px-3 py-2 ${stopNow === value ? 'border-vetc-green bg-green-50/60' : 'border-gray-200'}`}>
      <span className="flex items-center gap-2 text-sm font-bold text-gray-800">
        <input type="radio" name="ai-running" checked={stopNow === value} onChange={() => setStopNow(value)} className="accent-[#00A859]" />
        {title}
      </span>
      <span className="block text-xs text-gray-500 mt-0.5 pl-5">{desc}</span>
    </label>
  );
  return (
    <Dialog
      open
      width="max-w-lg"
      title="Tắt Chat Bot AI"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={outlineBtnClass}>
            <span>Hủy</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAiEnabled(false, account?.id, stopNow);
              onSaved(
                `Đã tắt Chat Bot AI ${account ? `của ${account.displayName}` : 'trên mọi tài khoản'}.${
                  stopNow && running ? ` ${running} hội thoại đã chuyển OSA.` : ''
                }`,
              );
              onClose();
            }}
            className={primaryBtnClass}
          >
            <span>Tắt AI</span>
          </button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-gray-700">
        <p>
          Áp dụng cho <b>{account ? account.displayName : 'mọi tài khoản Zalo'}</b>. Đơn mới sẽ chuyển thẳng cho OSA và báo vào nhóm Điều phối cứu
          hộ, AI không nhắn khách.
        </p>
        {running > 0 && (
          <div className="space-y-2">
            <div className="font-bold text-gray-800">AI đang trả lời {running} hội thoại</div>
            {option(false, 'Để AI làm nốt', 'AI hỏi xong các hội thoại này rồi mới nghỉ.')}
            {option(true, 'Chuyển OSA ngay', 'AI dừng luôn, báo khách sẽ có người gọi lại.')}
          </div>
        )}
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

/* ------------------------------------------------------------------ */
/* Dialog phân bổ tự động cho toàn bộ tài khoản                        */
/* ------------------------------------------------------------------ */
const AutoAssignDialog: React.FC<{ open: boolean; onClose: () => void; onSaved: (message: string) => void }> = ({
  open,
  onClose,
  onSaved,
}) => {
  const { accounts } = useZaloState();
  const loads = useAccountLoads();
  const [opts, setOpts] = useState<AutoAssignOptions>(DEFAULT_AUTO_ASSIGN);

  useEffect(() => {
    if (open) setOpts(DEFAULT_AUTO_ASSIGN);
  }, [open]);

  const rows = useMemo(() => planAutoAssign(accounts, loads, opts), [accounts, loads, opts]);
  if (!open) return null;

  const changed = rows.filter((r) => r.added.length || r.removed.length);
  const num = (key: 'minPerAccount' | 'maxAccountsPerStaff' | 'convPerStaff', label: string, hint: string) => (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        type="number"
        min={1}
        max={20}
        value={opts[key]}
        onChange={(e) => setOpts((o) => ({ ...o, [key]: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }))}
        className={inputClass}
      />
      <span className="text-[11px] text-gray-400">{hint}</span>
    </label>
  );
  const modeOption = (mode: AutoAssignMode, title: string, desc: string) => (
    <label
      className={`flex-1 cursor-pointer rounded border px-3 py-2 ${opts.mode === mode ? 'border-vetc-green bg-green-50/60' : 'border-gray-200'}`}
    >
      <div className="flex items-center gap-2 text-sm font-bold text-gray-800">
        <input type="radio" checked={opts.mode === mode} onChange={() => setOpts((o) => ({ ...o, mode }))} className="accent-[#00A859]" />
        {title}
      </div>
      <div className="text-[11px] text-gray-500 mt-0.5 pl-5">{desc}</div>
    </label>
  );
  const person = (u: string, cls: string) => (
    <span key={u} className={`inline-block rounded px-1.5 py-0.5 mr-1 mb-1 text-[11px] ${cls}`}>
      {staffName(u)}
    </span>
  );

  return (
    <Dialog
      open
      width="max-w-4xl"
      title="Phân bổ tự động"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={outlineBtnClass}>
            <span>Hủy</span>
          </button>
          <button
            type="button"
            disabled={!changed.length}
            onClick={() => {
              changed.forEach((r) => updateAccount(r.accountId, { assignedStaff: r.after }));
              const added = changed.reduce((n, r) => n + r.added.length, 0);
              const removed = changed.reduce((n, r) => n + r.removed.length, 0);
              onSaved(`Đã phân bổ tự động ${changed.length} tài khoản: thêm ${added}, gỡ ${removed} lượt nhân viên`);
              onClose();
            }}
            className={`${primaryBtnClass} disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Wand2 size={16} />
            <span>Áp dụng</span>
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-3">
          {modeOption('FILL', 'Bổ sung', 'Giữ nhân viên đang phân bổ, chỉ thêm người cho tài khoản còn thiếu.')}
          {modeOption('REBALANCE', 'Phân bổ lại từ đầu', 'Xóa phân bổ cũ và chia lại cân bằng. Phiên đang mở không bị ảnh hưởng.')}
        </div>
        <div className="grid grid-cols-3 gap-3">
          {num('minPerAccount', 'Tối thiểu NV / tài khoản', 'Để luôn có người trực khi 1 người vắng')}
          {num('convPerStaff', 'Hội thoại mở / NV', 'Tài khoản đông hơn sẽ được thêm người')}
          {num('maxAccountsPerStaff', 'Tối đa tài khoản / NV', 'Tránh 1 người ôm quá nhiều tài khoản')}
        </div>
        <div className="border rounded overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-gray-50 text-gray-600 border-b">
                <th className="px-3 py-2 text-left font-bold">Tài khoản Zalo</th>
                <th className="px-3 py-2 text-center font-bold w-24">Hội thoại mở</th>
                <th className="px-3 py-2 text-center font-bold w-20">Cần NV</th>
                <th className="px-3 py-2 text-left font-bold">Hiện tại</th>
                <th className="px-3 py-2 text-left font-bold">Sau phân bổ</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => {
                const a = accounts.find((x) => x.id === r.accountId)!;
                return (
                  <tr key={r.accountId} className="align-top">
                    <td className="px-3 py-2">
                      <div className="font-bold text-blue-600">{a.displayName}</div>
                      <div className="mt-0.5">
                        <ZaloStatusBadge status={a.status} />
                      </div>
                    </td>
                    <td className="px-3 py-2 text-center">{r.skipped ? '—' : r.load}</td>
                    <td className="px-3 py-2 text-center">{r.skipped ? '—' : r.target}</td>
                    <td className="px-3 py-2">
                      {r.before.length ? r.before.map((u) => person(u, r.removed.includes(u) ? 'bg-red-50 text-red-600 line-through' : 'bg-gray-100 text-gray-700')) : <span className="text-gray-400">Chưa phân bổ</span>}
                    </td>
                    <td className="px-3 py-2">
                      {r.skipped ? (
                        <span className="text-gray-400 italic">{r.skipped}</span>
                      ) : (
                        <>
                          {r.after.map((u) =>
                            r.added.includes(u) ? (
                              <span key={u} title={r.reasons[u]} className="inline-block rounded px-1.5 py-0.5 mr-1 mb-1 text-[11px] bg-green-50 text-green-700 border border-green-200">
                                + {staffName(u)}
                              </span>
                            ) : (
                              person(u, 'bg-gray-100 text-gray-700')
                            ),
                          )}
                          {r.added.map((u) => (
                            <div key={u} className="text-[10px] text-gray-400">
                              {staffName(u)}: {r.reasons[u]}
                            </div>
                          ))}
                          {r.shortage > 0 && <div className="text-[11px] text-red-600 mt-0.5">Thiếu {r.shortage} nhân viên</div>}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="text-[12px] text-gray-500">
          {changed.length ? `${changed.length} tài khoản sẽ thay đổi. Kiểm tra rồi bấm Áp dụng.` : 'Phân bổ hiện tại đã đạt yêu cầu, không có thay đổi.'}
        </div>
      </div>
    </Dialog>
  );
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
  const [autoOpen, setAutoOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const aiSwitch = useAiSwitch();
  const aiAll = useZaloAi();
  const aiRunning = runningAiOf(aiAll).length;
  const [aiOffTarget, setAiOffTarget] = useState<'ALL' | ZaloAccount | null>(null);
  const [checkingIds, setCheckingIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(t);
  }, [notice]);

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

      {locked.length > 0 && (
        <div className="flex items-center gap-2 rounded border border-red-300 bg-red-50 px-3 py-1.5 text-sm text-red-700">
          <ShieldAlert size={15} className="shrink-0" />
          <span className="flex-1">
            <b>{locked.map((a) => a.displayName).join(', ')}</b> bị Zalo khóa — đã loại khỏi phân bổ, hội thoại cứu hộ đang mở được tự chuyển sang
            tài khoản khác.
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 rounded border border-gray-200 bg-white px-3 py-2.5">
        <Bot size={18} className={`shrink-0 ${aiSwitch.enabled ? 'text-vetc-green' : 'text-gray-400'}`} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-gray-800">Chat Bot AI: {aiSwitch.enabled ? 'Đang bật' : 'Đang tắt'}</div>
          <div className="text-xs text-gray-500">
            {aiSwitch.enabled
              ? 'Có đơn mới, AI tự nhắn khách để lấy thông tin. Tắt riêng từng tài khoản ở cột Chat Bot AI.'
              : 'Đơn mới chuyển thẳng cho OSA, AI không nhắn khách.'}
            {aiRunning > 0 && ` AI đang ${aiSwitch.enabled ? 'trả lời' : 'làm nốt'} ${aiRunning} hội thoại.`}
            {aiSwitch.changedAt && ` ${aiSwitch.enabled ? 'Bật' : 'Tắt'} bởi ${aiSwitch.changedBy} lúc ${aiSwitch.changedAt}.`}
          </div>
        </div>
        <Switch
          checked={aiSwitch.enabled}
          label="Chat Bot AI cho mọi tài khoản"
          onChange={() => {
            if (aiSwitch.enabled) return setAiOffTarget('ALL');
            setAiEnabled(true);
            setNotice({ type: 'success', text: 'Đã bật Chat Bot AI. Áp dụng cho đơn tạo từ bây giờ.' });
          }}
        />
      </div>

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
        <button type="button" onClick={() => setAutoOpen(true)} className={compactOutline}>
          <Wand2 size={14} />
          <span>Phân bổ tự động</span>
        </button>
      </div>

      <div className="border rounded-lg shadow-sm bg-white w-full min-w-0 overflow-hidden">
        <div className="bg-vetc-green text-white px-4 py-2 font-bold text-sm uppercase tracking-wide">Danh sách tài khoản Zalo</div>
        <div className="w-full overflow-x-auto overscroll-x-contain custom-scrollbar">
          <table className="w-full text-xs border-separate border-spacing-0 min-w-[1200px]">
            <thead>
              <tr className="bg-gray-50 border-b text-gray-600">
                <th className="px-3 py-2 text-center w-10 font-bold border-r">
                  <input type="checkbox" checked={allPageSelected} onChange={togglePage} aria-label="Chọn tất cả" />
                </th>
                <th className="px-3 py-2 text-center w-12 font-bold border-r">STT</th>
                <th className="px-3 py-2 text-center w-28 font-bold border-r">Thao tác</th>
                <th className="px-3 py-2 text-left font-bold border-r min-w-[220px]">Tài khoản Zalo</th>
                <th className="px-3 py-2 text-center font-bold border-r w-32">Trạng thái</th>
                <th className="px-3 py-2 text-center font-bold border-r w-28">Chat Bot AI</th>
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
                        <button type="button" title="Đăng nhập lại bằng QR" className="hover:text-blue-700" onClick={() => setCredentialTarget(a)}>
                          <QrCode size={15} />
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
                    <td className="px-3 py-2 border-r text-center">
                      <Switch
                        checked={a.aiEnabled !== false}
                        disabled={!aiSwitch.enabled}
                        label={`Chat Bot AI của ${a.displayName}`}
                        title={
                          !aiSwitch.enabled
                            ? 'Chat Bot AI đang tắt chung'
                            : a.aiChangedAt && `${a.aiEnabled === false ? 'Tắt' : 'Bật'} bởi ${a.aiChangedBy} lúc ${a.aiChangedAt}`
                        }
                        onChange={() => {
                          if (a.aiEnabled !== false) return setAiOffTarget(a);
                          setAiEnabled(true, a.id);
                          setNotice({ type: 'success', text: `Đã bật Chat Bot AI của ${a.displayName}.` });
                        }}
                      />
                      <div className="mt-0.5 text-[11px] text-gray-500">
                        {!aiSwitch.enabled ? 'Tắt chung' : a.aiEnabled === false ? 'Tắt' : 'Bật'}
                      </div>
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
                  <td colSpan={11} className="px-4 py-8 text-center text-gray-400">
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

      <QrLoginDialog
        account={credentialTarget}
        onClose={() => setCredentialTarget(null)}
        onSaved={(text) => setNotice({ type: 'success', text })}
      />
      <AssignDialog
        account={assignTarget}
        onClose={() => setAssignTarget(null)}
        onSaved={(text) => setNotice({ type: 'success', text })}
      />
      <TurnOffAiDialog target={aiOffTarget} onClose={() => setAiOffTarget(null)} onSaved={(text) => setNotice({ type: 'success', text })} />
      <AutoAssignDialog open={autoOpen} onClose={() => setAutoOpen(false)} onSaved={(text) => setNotice({ type: 'success', text })} />
      <CreateAccountDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(account) => setCredentialTarget(account)}
      />
    </div>
  );
};

export default ZaloAccountManagement;
