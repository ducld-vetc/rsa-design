import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ZaloComposer, { type ZaloComposerHandle } from './ZaloComposer';
import ZaloMediaPanel, { type ZaloMediaTab } from './ZaloMediaPanel';
import {
  UserPlus,
  ChevronDown,
  FlaskConical,
  MoreHorizontal,
  MailOpen,
  Mail,
  AlertTriangle,
  Check,
  CheckCheck,
  ClipboardList,
  Copy,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Link2Off,
  Loader2,
  MessageCircle,
  MessageSquarePlus,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Phone,
  Pin,
  Plus,
  Quote,
  Reply,
  Search,
  Send,
  SlidersHorizontal,
  Undo2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  DEMO_ORDERS,
  QUICK_REPLIES,
  findOrderById,
  type DemoOrderRow,
  type ZaloConversation,
  type ZaloMessage,
} from '../../data/zaloChatMockData';
import { orderRowToNavState } from '../../data/orderListDemoData';
import type { ZaloOrderSession } from '../../data/zaloChatMockData';
import {
  addConversation,
  addMessage,
  nowTime,
  updateConversation,
  activeSessionOf,
  activeOrdersOf,
  endConversationSession,
  messageOrderIds,
  conversationOrderIds,
  endOrderSession,
  findOrCreateConversation,
  isOrderTerminal,
  sessionsOfConversation,
  setViewingConversation,
  tryStartOrderSession,
  updateMessage,
  useZaloState,
  lockAccount,
  setMarkedUnread,
  permissionIn,
  canSeeConversationId,
  requestOpenWidget,
  canTakeSession,
  sessionOwnerOf,
  canManageMembers,
} from '../../data/zaloChatStore';
import { inputClass, outlineBtnClass, primaryBtnClass } from '../rescue-partner-admin/adminUi';

import {
  Avatar,
  AccountLockedNotice,
  MovedFromBar,
  LockAlertToast,
  TypingIndicator,
  TypingDots,
  CURRENT_STAFF,
  MessageBubble,
  jumpToMessage,
  StrangerBlockedNotice,
  BackToNewest,
  isRunEnd,
  failedGroupAt,
  useChatScroll,
  SessionDivider,
  TODAY,
  messagePreview,
  pinnedPreview,
  orderStatusText,
  sendSelfMessage,
  type ListTab,
  SessionMembersModal,
  SessionMembersStack,
  ViewOnlyNotice,
} from './zaloChatShared';

import { acceptOrderByOsa, createDemoAppOrder } from '../../data/zaloAiStore';
import { ChatDemoMenu, AI_LOCK_PLACEHOLDER, AiAlertBar, AiInfoPanel, AiRowBadge, AiStatusBar, useAiReplying } from './zaloAiShared';

/* ------------------------------------------------------------------ */
/* Modal tìm & gắn đơn                                                 */
/* ------------------------------------------------------------------ */
const LinkOrderModal: React.FC<{
  open: boolean;
  excludeIds: string[];
  defaultKeyword: string;
  onClose: () => void;
  onPick: (order: DemoOrderRow) => void;
}> = ({ open, excludeIds, defaultKeyword, onClose, onPick }) => {
  const [keyword, setKeyword] = useState(defaultKeyword);
  useEffect(() => {
    if (open) setKeyword(defaultKeyword);
  }, [open, defaultKeyword]);
  if (!open) return null;
  const k = keyword.trim().toLowerCase().replace(/[\s.\-]/g, '');
  const results = DEMO_ORDERS.filter((o) => {
    if (!k) return true;
    const hay = `${o.orderId} ${o.customer.phone} ${o.customer.name} ${o.vehicle.plate}`.toLowerCase().replace(/[\s.\-]/g, '');
    return hay.includes(k);
  }).slice(0, 30);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="w-full max-w-2xl max-h-[80vh] flex flex-col rounded-lg border bg-white shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-vetc-green text-white px-4 py-2 flex items-center justify-between font-bold text-sm uppercase tracking-wide">
          <span>Bắt đầu phiên xử lý đơn</span>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/20" aria-label="Đóng">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 border-b">
          <div className="relative">
            <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              autoFocus
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm theo mã đơn, SĐT, tên khách, biển số"
              className={`${inputClass} pl-8`}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar divide-y">
          {results.map((o) => {
            const linked = excludeIds.includes(o.orderId);
            const finished = isOrderTerminal(o.portalStatusId);
            return (
              <div key={o.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-800">{o.orderId}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded border border-gray-200 text-gray-500 bg-white">
                      {orderStatusText(o)}
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 mt-0.5">
                    {o.customer.name} · {o.customer.phone} · {o.vehicle.plate}
                  </div>
                  <div className="text-[11px] text-gray-400 truncate">{o.mainService} — {o.address}</div>
                </div>
                <button
                  type="button"
                  disabled={linked || finished}
                  onClick={() => onPick(o)}
                  className="shrink-0 px-3 py-1.5 rounded text-xs font-bold border border-vetc-green text-vetc-green hover:bg-green-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {linked ? 'Đang xử lý' : finished ? 'Đơn đã kết thúc' : 'Bắt đầu phiên'}
                </button>
              </div>
            );
          })}
          {results.length === 0 && <div className="p-8 text-center text-sm text-gray-400">Không tìm thấy đơn phù hợp</div>}
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Modal nhắn khách mới (findUser theo SĐT)                            */
/* ------------------------------------------------------------------ */
const NewChatModal: React.FC<{
  open: boolean;
  accountOptions: { id: string; label: string; disabled: boolean }[];
  onClose: () => void;
  onCreated: (conversationId: string) => void;
}> = ({ open, accountOptions, onClose, onCreated }) => {
  const { conversations } = useZaloState();
  const [phone, setPhone] = useState('');
  const [accountId, setAccountId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setPhone('');
      setOrderId('');
      setError('');
      setLoading(false);
      setAccountId(accountOptions.find((a) => !a.disabled)?.id ?? '');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;
  const ordersOfPhone = DEMO_ORDERS.filter((o) => o.customer.phone === phone.trim());

  const submit = () => {
    if (!/^0\d{9}$/.test(phone.trim())) {
      setError('Số điện thoại không hợp lệ');
      return;
    }
    /* Tài khoản Zalo do hệ thống phân bổ: ưu tiên tài khoản đã có hội thoại với khách */
    const existed = conversations.find(
      (c) => c.phone === phone.trim() && accountOptions.some((a) => a.id === c.accountId && !a.disabled),
    );
    if (!accountId && !existed) {
      setError('Bạn chưa được phân bổ tài khoản Zalo đang kết nối. Liên hệ quản trị.');
      return;
    }
    if (existed) {
      if (orderId) {
        const r = tryStartOrderSession(existed.id, orderId, CURRENT_STAFF);
        if (r.result === 'denied') {
          setError(r.error ?? '');
          return;
        }
        onCreated(r.conversationId);
        return;
      }
      if (!canSeeConversationId(existed.id)) {
        setError('SĐT đang trong phiên của nhân viên khác. Liên hệ chủ phiên để được thêm vào phiên.');
        return;
      }
      onCreated(existed.id);
      return;
    }
    setLoading(true);
    setError('');
    window.setTimeout(() => {
      setLoading(false);
      if (phone.trim().endsWith('000')) {
        setError('Không tìm thấy tài khoản Zalo của số điện thoại này (findUser không có kết quả)');
        return;
      }
      const order = DEMO_ORDERS.find((o) => o.customer.phone === phone.trim());
      const id = findOrCreateConversation({
        accountId,
        phone: phone.trim(),
        name: order ? order.customer.name.toLowerCase().replace(/(^|\s)\S/g, (s) => s.toUpperCase()) : `Khách ${phone.trim()}`,
      });
      if (orderId) tryStartOrderSession(id, orderId, CURRENT_STAFF);
      onCreated(id);
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="w-full max-w-md rounded-lg border bg-white shadow-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="bg-vetc-green text-white px-4 py-2 flex items-center justify-between font-bold text-sm uppercase tracking-wide">
          <span>Nhắn tin khách mới</span>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/20" aria-label="Đóng">
            <X size={16} />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Số điện thoại khách <span className="text-red-500">*</span>
            </label>
            <input
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError('');
                setOrderId('');
              }}
              placeholder="vd: 0967419411"
              className={inputClass}
            />
          </div>
          {ordersOfPhone.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Bắt đầu phiên cho đơn (tuỳ chọn)</label>
              <select value={orderId} onChange={(e) => setOrderId(e.target.value)} className={`${inputClass} bg-white`}>
                <option value="">Không gắn</option>
                {ordersOfPhone.map((o) => (
                  <option key={o.id} value={o.orderId}>
                    {o.orderId} — {orderStatusText(o)}
                  </option>
                ))}
              </select>
            </div>
          )}
          {error && <p className="text-[12px] text-red-500">{error}</p>}
          <p className="text-[11px] text-gray-400">Tài khoản Zalo gửi tin được hệ thống tự phân bổ theo nhân viên và lịch sử chat với khách.</p>
        </div>
        <div className="flex justify-end gap-2 border-t px-4 py-3 bg-gray-50">
          <button type="button" onClick={onClose} className={outlineBtnClass}>
            <span>Hủy</span>
          </button>
          <button type="button" onClick={submit} disabled={loading} className={`${primaryBtnClass} disabled:opacity-60`}>
            {loading ? <Loader2 size={16} className="animate-spin" /> : <MessageSquarePlus size={16} />}
            <span>{loading ? 'Đang tìm...' : 'Mở hội thoại'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Trang chính                                                         */
/* ------------------------------------------------------------------ */
const ZaloChat: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { accounts, conversations, messages, sessions, members } = useZaloState();

  /* Tài khoản mà nhân viên hiện tại được phân bổ */
  const myAccounts = useMemo(
    () => accounts.filter((a) => a.assignedStaff.includes(CURRENT_STAFF)),
    [accounts],
  );
  const accountById = (id: string) => accounts.find((a) => a.id === id);

  const [accountFilter, setAccountFilter] = useState('');
  const [tab, setTab] = useState<ListTab>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  /** Cứu hộ: hội thoại đang có phiên đơn mở · Khác: còn lại */
  const [group, setGroup] = useState<'rescue' | 'other'>('rescue');
  const [browsing, setBrowsing] = useState<ZaloMediaTab | null>(null);
  const [keyword, setKeyword] = useState('');
  const [activeId, setActiveId] = useState<string>('cv-1');
  useEffect(() => {
    setViewingConversation('page', activeId);
    return () => setViewingConversation('page', null);
  }, [activeId]);
  const [quoteMsg, setQuoteMsg] = useState<ZaloMessage | null>(null);
  const [showInfo, setShowInfo] = useState(true);
  const [linkModal, setLinkModal] = useState(false);
  const [newChat, setNewChat] = useState(false);
  const [toast, setToast] = useState('');
  const [sessionFilter, setSessionFilter] = useState<string | null>(null);
  const [membersOpen, setMembersOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<ZaloComposerHandle>(null);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* Mở từ đơn cứu hộ: /zalo-chat?orderId=... */
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const orderId = params.get('orderId');
    if (!orderId) return;
    const order = findOrderById(orderId);
    const phone = order?.customer.phone ?? params.get('phone') ?? '';
    const rawName = order?.customer.name ?? params.get('name') ?? `Khách ${phone}`;
    if (phone) {
      const accountId = myAccounts.find((a) => a.status === 'CONNECTED')?.id ?? 'za-1';
      const id = findOrCreateConversation({
        accountId,
        phone,
        name: rawName.toLowerCase().replace(/(^|\s)\S/g, (s) => s.toUpperCase()),
      });
      if (!isOrderTerminal(order?.portalStatusId)) {
        const r = tryStartOrderSession(id, orderId, CURRENT_STAFF);
        if (r.result === 'denied') {
          setToast(r.error ?? '');
          navigate(location.pathname, { replace: true });
          return;
        }
        if (r.result !== 'existing') setToast(r.result === 'added' ? `Đã thêm đơn ${orderId} vào phiên đang mở` : `Đã bắt đầu phiên chat cho đơn ${orderId}`);
        setActiveId(r.conversationId);
      } else setActiveId(id);
    }
    navigate(location.pathname, { replace: true });
  }, [location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  const lastMessageOf = (cid: string) => {
    const list = messages.filter((m) => m.conversationId === cid && !m.deleted);
    return list[list.length - 1];
  };

  /** Mở 1 hội thoại (vd: từ cảnh báo tài khoản bị khóa) và chuyển đúng tab */
  const openConversation = (id: string) => {
    setActiveId(id);
    setQuoteMsg(null);
    setKeyword('');
    setGroup(activeSessionOf(id) ? 'rescue' : 'other');
  };
  const [rowMenu, setRowMenu] = useState<string | null>(null);

  const visibleConversations = useMemo(() => {
    const myIds = myAccounts.map((a) => a.id);
    const k = keyword.trim().toLowerCase();
    const st = { sessions, members, conversations, accounts };
    return conversations.filter((c) => {
      /* Có phiên → theo thành viên phiên; không có phiên → theo phân bổ tài khoản */
      if (!permissionIn(c.id, CURRENT_STAFF, st)) return false;
      /* Nhóm ghim hiện ở cả 2 tab và mọi bộ lọc */
      if (!k && c.pinned) return true;
      if (!c.pinned && !activeSessionOf(c.id, sessions) && !myIds.includes(c.accountId)) return false;
      if (accountFilter && c.accountId !== accountFilter) return false;
      if (tab === 'unread' && c.unread === 0 && !c.markedUnread) return false;
      /* Đang tìm kiếm → tìm trên cả 2 nhóm */
      if (!k && (group === 'rescue') !== Boolean(activeSessionOf(c.id, sessions))) return false;
      if (k) {
        const hay = `${c.name} ${c.phone ?? ''} ${conversationOrderIds(c.id, sessions).join(' ')}`.toLowerCase();
        if (!hay.includes(k)) return false;
      }
      return true;
    }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [conversations, myAccounts, accountFilter, tab, keyword, sessions, group, members, accounts]);

  const active = conversations.find((c) => c.id === activeId);
  const activeAccount = active ? accountById(active.accountId) : undefined;
  const myPerm = active ? permissionIn(active.id, CURRENT_STAFF, { sessions, members, conversations, accounts }) : null;
  const viewOnly = myPerm === 'VIEW';
  const aiReplying = useAiReplying(active?.id);
  const canTake = active ? canTakeSession(active.id, CURRENT_STAFF, { sessions, members, conversations, accounts }) : false;
  /* OSA khác đã tiếp nhận → mình không còn thấy phiên */
  useEffect(() => {
    if (!active || myPerm || !activeSessionOf(active.id)) return;
    setToast(`${sessionOwnerOf(active.id) ?? 'Nhân viên khác'} đã tiếp nhận phiên của ${active.name}`);
    setActiveId('');
  }, [active?.id, myPerm]); // eslint-disable-line react-hooks/exhaustive-deps
  const canSend = activeAccount?.status === 'CONNECTED' && myPerm === 'CHAT' && !aiReplying;
  const activeMessages = useMemo(() => messages.filter((m) => m.conversationId === activeId && !m.deleted), [messages, activeId]);
  const convSessions: ZaloOrderSession[] = active ? [...sessionsOfConversation(active.id, sessions)].reverse() : [];
  const activeSession = active ? activeSessionOf(active.id, sessions) : undefined;
  const activeOrders = active ? activeOrdersOf(active.id, sessions) : [];
  const sessionOrderIds = convSessions.map((x) => x.orderId);
  const suggestedOrders = active?.phone
    ? DEMO_ORDERS.filter(
        (o) => o.customer.phone === active.phone && !sessionOrderIds.includes(o.orderId) && !isOrderTerminal(o.portalStatusId),
      )
    : [];
  const displayedMessages = sessionFilter
    ? activeMessages.filter((m) => messageOrderIds(m).includes(sessionFilter) || m.system?.orderId === sessionFilter)
    : activeMessages;
  const countMessages = (orderId: string) => activeMessages.filter((m) => !m.system && messageOrderIds(m).includes(orderId)).length;

  useEffect(() => setSessionFilter(null), [activeId]);

  /* Đánh dấu đã xem khi mở hội thoại (sendSeenEvent) */
  useEffect(() => {
    if (active && (active.unread > 0 || active.markedUnread)) updateConversation(active.id, { unread: 0, markedUnread: false });
  }, [activeId, active?.unread, active?.markedUnread]); // eslint-disable-line react-hooks/exhaustive-deps

  const chatScroll = useChatScroll(
    scrollRef,
    `${activeId}|${sessionFilter ?? ''}`,
    activeMessages.length,
    Boolean(activeMessages[activeMessages.length - 1]?.isSelf),
  );

  const unreadTotal = conversations
    .filter((c) => permissionIn(c.id, CURRENT_STAFF, { sessions, members, conversations, accounts }))
    .reduce((s, c) => s + c.unread, 0);

  const pushSelfMessage = (partial: Partial<ZaloMessage>) => {
    if (!active || !activeAccount || !canSend) return;
    sendSelfMessage(active, activeAccount, partial, quoteMsg);
    setQuoteMsg(null);
  };

  const openOrder = (orderId: string) => {
    const o = DEMO_ORDERS.find((x) => x.orderId === orderId);
    if (!o) return;
    navigate('/details', { state: orderRowToNavState(o) });
    const ss = sessions.find((x) => x.orderId === orderId && x.status === 'ACTIVE');
    if (ss && canSeeConversationId(ss.conversationId)) requestOpenWidget(ss.conversationId);
  };

  const startSession = (orderId: string) => {
    if (!active) return;
    const r = tryStartOrderSession(active.id, orderId, CURRENT_STAFF);
    if (r.result === 'denied') {
      setToast(r.error ?? '');
      return;
    }
    if (r.conversationId !== active.id) setActiveId(r.conversationId);
    if (r.result === 'started') setToast(`Đã bắt đầu phiên xử lý đơn ${orderId}. Tin nhắn từ giờ sẽ gắn với đơn này.`);
    if (r.result === 'added') setToast(`Đã thêm đơn ${orderId} vào phiên. Tin nhắn từ giờ gắn với mọi đơn trong phiên.`);
  };

  const endSession = () => {
    if (!active) return;
    endConversationSession(active.id, CURRENT_STAFF);
    setToast(`Đã kết thúc phiên (${activeOrders.map((x) => x.orderId).join(', ')})`);
  };

  useEffect(() => setBrowsing(null), [activeId]);

  /** Bấm ảnh/file/link ở kho lưu trữ → cuộn tới tin trong khung chat (bỏ lọc đơn nếu tin đang bị ẩn) */
  const jumpTo = (msgId: string) => {
    if (jumpToMessage(scrollRef.current, msgId)) return;
    setSessionFilter(null);
    window.setTimeout(() => jumpToMessage(scrollRef.current, msgId), 150);
  };

  const lastSelfId = [...activeMessages].reverse().find((m) => m.isSelf && !m.system)?.msgId;


  const disconnectedMine = myAccounts.filter((a) => a.status === 'DISCONNECTED');

  return (
    <div className="zalo-scroll flex flex-col w-full min-w-0 flex-1 min-h-0">
      {toast && (
        <span className="fixed right-6 top-20 z-[110] text-sm text-gray-700 bg-white border rounded px-3 py-1.5 shadow-lg">{toast}</span>
      )}
      <LockAlertToast onOpen={openConversation} />
      <SessionMembersModal conversationId={membersOpen && active ? active.id : null} onClose={() => setMembersOpen(false)} onToast={setToast} />


      <div className="flex flex-1 min-h-0 overflow-hidden bg-white">
        {/* ---------------- Danh sách hội thoại ---------------- */}
        <aside className="w-[320px] shrink-0 border-r flex flex-col min-h-0">
          <div className="px-3 pt-3 pb-1 space-y-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Tìm kiếm"
                  title="Tìm theo tên, số điện thoại, mã đơn"
                  className="w-full h-8 rounded-md bg-[#EAEDF0] pl-8 pr-2 text-sm outline-none border border-transparent focus:border-[#0068FF] focus:bg-white placeholder:text-gray-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setNewChat(true)}
                className="shrink-0 w-8 h-8 rounded-md text-gray-700 flex items-center justify-center hover:bg-gray-100"
                title="Nhắn tin khách mới"
              >
                <UserPlus size={19} strokeWidth={1.75} />
              </button>
            </div>
            {(tab !== 'all' || accountFilter) && (
              <div className="flex items-center gap-1.5 text-[12px] text-gray-500">
                <span className="truncate">
                  Đang lọc:{' '}
                  {[
                    tab === 'unread' ? 'Chưa đọc' : '',
                    myAccounts.find((a) => a.id === accountFilter)?.displayName ?? '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTab('all');
                    setAccountFilter('');
                  }}
                  className="ml-auto shrink-0 p-0.5 rounded hover:bg-gray-100 text-gray-400"
                  title="Xóa bộ lọc"
                >
                  <X size={12} />
                </button>
              </div>
            )}
          </div>
          <div className="shrink-0 flex items-center gap-5 px-3 border-b">
            {([
              ['rescue', 'Cứu hộ'],
              ['other', 'Khác'],
            ] as const).map(([g, label]) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className={`h-9 -mb-px text-[13px] font-semibold border-b-2 ${
                  group === g ? 'border-[#0068FF] text-[#0068FF]' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {label}
              </button>
            ))}
            <div className="ml-auto">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setFilterOpen((v) => !v)}
                  className={`h-9 flex items-center gap-1 text-[13px] hover:text-gray-900 ${
                    tab !== 'all' || accountFilter ? 'text-[#0068FF] font-semibold' : 'text-gray-600'
                  }`}
                  title="Bộ lọc"
                >
                  {tab !== 'all' || accountFilter ? 'Đang lọc' : 'Phân loại'}
                  <ChevronDown size={14} />
                </button>
                {filterOpen && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setFilterOpen(false)} />
                    <div className="absolute right-0 top-full mt-1 z-30 w-64 rounded-lg border bg-white shadow-lg py-2 text-[13px]">
                      <div className="px-3 pb-1 text-[11px] font-semibold uppercase text-gray-400">Hội thoại</div>
                      {([
                        ['all', 'Tất cả', 0],
                        ['unread', 'Chưa đọc', unreadTotal],
                      ] as [ListTab, string, number][]).map(([value, label, count]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setTab(value)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left"
                        >
                          <span className="w-4 shrink-0 text-vetc-green">{tab === value && <Check size={14} />}</span>
                          <span className="flex-1 text-gray-700">{label}</span>
                          {count > 0 && <span className="text-[11px] text-gray-400">{count}</span>}
                        </button>
                      ))}
                      <div className="my-1.5 border-t" />
                      <div className="px-3 pb-1 text-[11px] font-semibold uppercase text-gray-400">Tài khoản Zalo</div>
                      {[{ id: '', displayName: 'Tất cả tài khoản', status: 'CONNECTED' }, ...myAccounts].map((a) => (
                        <button
                          key={a.id || 'all'}
                          type="button"
                          onClick={() => setAccountFilter(a.id)}
                          className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left"
                        >
                          <span className="w-4 shrink-0 text-vetc-green">{accountFilter === a.id && <Check size={14} />}</span>
                          <span className="flex-1 truncate text-gray-700">{a.displayName}</span>
                          {a.status !== 'CONNECTED' && <span className="text-[11px] text-red-500">Mất kết nối</span>}
                        </button>
                      ))}
                      {(tab !== 'all' || accountFilter) && (
                        <>
                          <div className="my-1.5 border-t" />
                          <button
                            type="button"
                            onClick={() => {
                              setTab('all');
                              setAccountFilter('');
                              setFilterOpen(false);
                            }}
                            className="w-full px-3 py-1.5 text-left text-gray-500 hover:bg-gray-50"
                          >
                            Xóa bộ lọc
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {visibleConversations.map((c) => {
              const last = lastMessageOf(c.id);
              const isActive = c.id === activeId;
              const isUnread = c.unread > 0 || Boolean(c.markedUnread);
              return (
                <div key={c.id} className="relative group/row">
                <button
                  type="button"
                  onClick={() => {
                    setActiveId(c.id);
                    setQuoteMsg(null);
                  }}
                  className={`w-full text-left flex gap-3 px-3 py-2.5 border-b border-gray-50 transition-colors ${
                    isActive ? 'bg-gray-100' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="relative">
                    <Avatar name={c.name} src={c.avatarUrl} group={c.type === 'GROUP'} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`truncate text-sm ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-800'}`}>
                        {c.pinned && <Pin size={11} className="inline mr-1 -mt-0.5 text-gray-400" aria-label="Đã ghim" />}
                        {c.name}
                      </span>
                      <span className="shrink-0 text-[10px] text-gray-400 group-hover/row:invisible">{c.lastMessageAt}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      {c.typing ? (
                        <span className="truncate text-xs text-[#0068FF] flex items-center gap-1.5">
                          <TypingDots /> Đang soạn tin...
                        </span>
                      ) : (
                        <span className={`truncate text-xs ${isUnread ? 'text-gray-800 font-semibold' : 'text-gray-500'}`}>
                          {(c.pinned ? pinnedPreview(last) : messagePreview(last)) || 'Chưa có tin nhắn'}
                        </span>
                      )}
                      {c.unread > 0 ? (
                        <span className="shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                          {c.unread > 9 ? '9+' : c.unread}
                        </span>
                      ) : (
                        c.markedUnread && <span className="shrink-0 w-2.5 h-2.5 rounded-full bg-red-500" title="Đã đánh dấu chưa đọc" />
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-1">
                      {c.type === 'GROUP' ? (
                        <span className="text-[11px] text-gray-400">
                          Nhóm · {c.memberCount} thành viên
                        </span>
                      ) : (() => {
                        const act = activeSessionOf(c.id, sessions);
                        const actIds = activeOrdersOf(c.id, sessions).map((x) => x.orderId).join(', ');
                        if (c.movedTo)
                          return <span className="text-[11px] text-red-500">TK bị khóa · đã chuyển sang {c.movedTo.accountName}</span>;
                        if (c.strangerBlocked)
                          return (
                            <span className="text-[11px] text-amber-600">
                              Chặn tin người lạ{act ? ` · ${actIds}` : ''}
                            </span>
                          );
                        if (act)
                          return (
                            <span className="text-[11px] text-gray-600">
                              <span className="inline-block w-1.5 h-1.5 rounded-full bg-vetc-green mr-1 align-middle" />
                              {actIds}
                            </span>
                          );
                        const done = conversationOrderIds(c.id, sessions);
                        return (
                          <span className="text-[11px] text-gray-400">
                            {done.length ? `${done.length} đơn trước` : 'Chưa gắn đơn'}
                          </span>
                        );
                      })()}
                      <AiRowBadge conversationId={c.id} />
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRowMenu(rowMenu === c.id ? null : c.id)}
                  className={`absolute right-2 top-2 p-1 rounded hover:bg-gray-200 text-gray-500 ${rowMenu === c.id ? 'block bg-gray-200' : 'hidden group-hover/row:block'}`}
                  title="Thêm"
                >
                  <MoreHorizontal size={14} />
                </button>
                {rowMenu === c.id && (
                  <>
                    <div className="fixed inset-0 z-20" onClick={() => setRowMenu(null)} />
                    <div className="absolute z-30 right-2 top-8 w-48 py-1 rounded-lg bg-white border border-gray-200 shadow-lg text-[13px] text-gray-700">
                      <button
                        type="button"
                        onClick={() => {
                          setMarkedUnread(c.id, !isUnread);
                          if (!isUnread && c.id === activeId) setActiveId('');
                          setRowMenu(null);
                          setToast(isUnread ? 'Đã đánh dấu đã đọc' : 'Đã đánh dấu chưa đọc');
                        }}
                        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-gray-100 text-left"
                      >
                        {isUnread ? <MailOpen size={14} className="text-gray-400" /> : <Mail size={14} className="text-gray-400" />}
                        {isUnread ? 'Đánh dấu đã đọc' : 'Đánh dấu chưa đọc'}
                      </button>
                    </div>
                  </>
                )}
                </div>
              );
            })}
            {visibleConversations.every((c) => c.pinned && !keyword.trim()) && (
              <div className="p-8 text-center text-sm text-gray-400">
                {keyword.trim() || tab !== 'all' || accountFilter
                  ? 'Không có hội thoại phù hợp'
                  : group === 'rescue'
                  ? 'Không có hội thoại nào đang trong quá trình cứu hộ'
                  : 'Không có hội thoại khác'}
              </div>
            )}
          </div>
        </aside>

        {/* ---------------- Khung chat ---------------- */}
        <section className="flex-1 min-w-0 flex flex-col min-h-0 bg-[#E2E9F1]">
          {active && activeAccount ? (
            <>
              <header className="shrink-0 h-14 px-4 border-b bg-white flex items-center gap-3">
                <Avatar name={active.name} src={active.avatarUrl} group={active.type === 'GROUP'} size="w-9 h-9" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm text-gray-800 truncate">{active.name}</div>
                  <div className="text-[11px] text-gray-500 flex items-center gap-2">
                    {active.type === 'GROUP' ? (
                      <span>{active.memberCount} thành viên</span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Phone size={11} /> {active.phone}
                      </span>
                    )}
                    <span>·</span>
                    <span className="truncate">qua {activeAccount.displayName}</span>
                  </div>
                </div>
                <ChatDemoMenu
                  onAppOrder={() => openConversation(createDemoAppOrder())}
                  onOtherAccept={active.waitingOsa ? () => acceptOrderByOsa(active.id, 'osa_hn01') : undefined}
                  onLockAccount={activeAccount.status === 'CONNECTED' ? () => lockAccount(activeAccount.id) : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowInfo((v) => !v)}
                  className="p-2 rounded hover:bg-gray-100 text-gray-500"
                  title={showInfo ? 'Ẩn thông tin' : 'Hiện thông tin'}
                >
                  {showInfo ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
                </button>
              </header>

              <MovedFromBar conversation={active} onOpen={openConversation} />
              {active.type === 'USER' && activeSession && (
                <div className="shrink-0 px-4 py-1.5 border-b flex items-center gap-2 text-[12px] bg-white text-gray-500">
                  <ClipboardList size={14} className="shrink-0" />
                  <span className="truncate">
                    Đang xử lý {activeOrders.length > 1 ? `${activeOrders.length} đơn` : 'đơn'}{' '}
                    <b className="text-gray-800">{activeOrders.map((x) => x.orderId).join(', ')}</b> · từ {activeSession.startedAt}
                  </span>
                  <span className="ml-auto" />
                  <SessionMembersStack conversationId={active.id} onClick={() => setMembersOpen(true)} />
                  {viewOnly && <span className="shrink-0 text-[11px] font-medium bg-gray-100 text-gray-600 rounded px-1.5 py-0.5">Chỉ xem</span>}
                  {(myPerm === 'CHAT' || canManageMembers(active.id)) && (
                    <button
                      type="button"
                      onClick={endSession}
                      className="shrink-0 text-gray-500 hover:text-gray-800 hover:underline"
                    >
                      Kết thúc phiên
                    </button>
                  )}
                </div>
              )}
              <AiAlertBar conversationId={active.id} phone={active.phone} readOnly={viewOnly} />
              {sessionFilter && (
                <div className="shrink-0 px-4 py-1.5 border-b bg-gray-50 text-gray-600 text-[12px] flex items-center gap-2">
                  <span>
                    Đang lọc tin nhắn của đơn <b>{sessionFilter}</b> ({countMessages(sessionFilter)} tin)
                  </span>
                  <button type="button" onClick={() => setSessionFilter(null)} className="ml-auto font-bold hover:underline">
                    Bỏ lọc
                  </button>
                </div>
              )}

              <div className="relative flex-1 min-h-0 flex flex-col">
              <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto no-scrollbar py-3 space-y-1">
                {displayedMessages.map((m, i) => {
                  const prev = displayedMessages[i - 1];
                  const newDay = !prev || prev.date !== m.date;
                  return (
                    <React.Fragment key={m.msgId}>
                      {newDay && (
                        <div className="flex justify-center pt-5 pb-1">
                          <span className="text-[11px] text-white bg-[#ABB4BC] rounded-full px-3 py-0.5">
                            {m.date === TODAY ? 'Hôm nay' : m.date}
                          </span>
                        </div>
                      )}
                      {m.system ? (
                        <SessionDivider m={m} onOrderClick={(id) => setSessionFilter(id)} afterEvent={Boolean(prev?.system) && !newDay} beforeEvent={Boolean(displayedMessages[i + 1]?.system) && displayedMessages[i + 1]?.date === m.date} />
                      ) : (
                      <MessageBubble
                        m={m}
                        group={active.type === 'GROUP'}
                        showSender={active.type === 'GROUP' && !m.isSelf && (!prev || Boolean(prev.system) || prev.isSelf || prev.senderName !== m.senderName || newDay)}
                        isLastSelf={m.msgId === lastSelfId}
                        failedGroup={failedGroupAt(displayedMessages, i)}
                        showMeta={isRunEnd(displayedMessages, i)}
                        runStart={i > 0 && !newDay && isRunEnd(displayedMessages, i - 1)}
                        onReply={() => {
                          setQuoteMsg(m);
                          textRef.current?.focus();
                        }}
                        onAction={setToast}
                        peer={active.type === 'USER' ? { name: active.name, src: active.avatarUrl } : undefined}
                        readOnly={myPerm !== 'CHAT' || aiReplying}
                        onOrderClick={active.pinned ? openOrder : undefined}
                      />
                      )}
                    </React.Fragment>
                  );
                })}
                {active.typing && <TypingIndicator name={active.name} src={active.avatarUrl} />}
                {activeMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-gray-400 text-sm gap-2">
                    <MessageCircle size={32} />
                    Chưa có tin nhắn. Gửi tin đầu tiên cho khách.
                  </div>
                )}
              </div>
              <BackToNewest show={chatScroll.away} newCount={chatScroll.newCount} onClick={() => chatScroll.toBottom(true)} />
              </div>

              <ZaloComposer
                key={active.id}
                ref={textRef}
                recipientName={active.name}
                disabled={!canSend}
                disabledPlaceholder={canTake && myPerm !== 'CHAT' ? (aiReplying ? 'AI đang trả lời' : 'Tiếp nhận phiên để nhập tin') : aiReplying ? AI_LOCK_PLACEHOLDER : undefined}
                disabledReason={
                  activeAccount.status === 'LOCKED' || activeAccount.status === 'CONNECTED' || myPerm !== 'CHAT'
                    ? ''
                    : `Tài khoản ${activeAccount.displayName} mất kết nối, không thể gửi tin.`
                }
                quoteMsg={quoteMsg}
                onCancelQuote={() => setQuoteMsg(null)}
                onSend={pushSelfMessage}
                notice={
                  <>
                    {myPerm !== 'CHAT' && !canTake && activeAccount.status !== 'LOCKED' && <ViewOnlyNotice />}
                    <AccountLockedNotice conversation={active} account={activeAccount} onOpen={openConversation} />
                    {activeAccount?.status !== 'LOCKED' && <StrangerBlockedNotice conversation={active} accountName={activeAccount?.displayName} compact={false} />}
                    <AiStatusBar conversationId={active.id} readOnly={viewOnly} />
                  </>
                }
              />
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-2">
              <MessageCircle size={40} />
              <span className="text-sm">Chọn một hội thoại để bắt đầu</span>
            </div>
          )}
        </section>

        {/* ---------------- Thông tin & đơn cứu hộ ---------------- */}
        {active && showInfo && (
          <aside className="w-[300px] shrink-0 border-l flex flex-col min-h-0 bg-white">
            {browsing ? (
              <ZaloMediaPanel messages={activeMessages} onJump={jumpTo} browsing={browsing} onBrowse={setBrowsing} />
            ) : (
            <>
            <div className="p-4 border-b flex flex-col items-center text-center">
              <Avatar name={active.name} src={active.avatarUrl} group={active.type === 'GROUP'} size="w-14 h-14" />
              <div className="mt-2 font-bold text-gray-800">{active.name}</div>
              {active.phone && <div className="text-xs text-gray-500">{active.phone}</div>}
              <div className="text-[10px] text-gray-400 font-mono mt-0.5">Thread ID: {active.threadId}</div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="p-3 space-y-4">
              {active.type === 'GROUP' ? (
                <div className="text-[12px] text-gray-500 bg-gray-50 rounded p-3">
                  Hội thoại nhóm dùng để trao đổi điều phối, không gắn với đơn cứu hộ.
                </div>
              ) : (
                <>
                  <div>
                    <div className="space-y-2">
                      {convSessions.map((ss) => {
                        const o = findOrderById(ss.orderId);
                        const isActive = ss.status === 'ACTIVE';
                        return (
                          <div
                            key={ss.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setSessionFilter((cur) => (cur === ss.orderId ? null : ss.orderId))}
                            title={sessionFilter === ss.orderId ? 'Bỏ lọc tin nhắn' : 'Lọc tin nhắn của đơn này'}
                            className={`rounded border px-2.5 py-2 cursor-pointer hover:bg-gray-50 ${
                              sessionFilter === ss.orderId ? 'border-gray-400 bg-gray-50' : 'border-gray-200'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {isActive && <span className="w-1.5 h-1.5 shrink-0 rounded-full bg-vetc-green" title="Phiên đang mở" />}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (o) navigate('/details', { state: orderRowToNavState(o) });
                                  else navigate('/details');
                                }}
                                className="font-semibold text-[13px] text-gray-800 hover:text-vetc-green hover:underline"
                                title="Xem đơn"
                              >
                                {ss.orderId}
                              </button>
                              <span className="ml-auto text-[11px] text-gray-500 truncate">
                                {o ? o.orderStatus.primary : isActive ? 'Đang xử lý' : 'Đã kết thúc'}
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-400 mt-0.5 truncate">
                              Người xử lý: <span className="text-gray-600">{o?.supporter.name ?? ss.startedBy}</span>
                            </div>
                          </div>
                        );
                      })}
                      {myPerm === 'CHAT' && <button
                        type="button"
                        onClick={() => setLinkModal(true)}
                        className="w-full h-8 rounded border border-dashed border-gray-300 text-[12px] text-gray-500 hover:text-vetc-green hover:border-vetc-green flex items-center justify-center gap-1"
                      >
                        <Plus size={13} /> {activeOrders.length ? 'Thêm đơn vào phiên' : 'Gắn đơn cứu hộ'}
                      </button>}
                    </div>
                  </div>

                  <AiInfoPanel conversationId={active.id} onJump={jumpTo} readOnly={viewOnly} />

                  {suggestedOrders.length > 0 && myPerm === 'CHAT' && (
                    <div>
                      <div className="text-[11px] font-bold uppercase text-gray-500 mb-2">Đơn đang xử lý của khách (chưa trong phiên)</div>
                      <div className="space-y-1.5">
                        {suggestedOrders.map((o) => (
                          <div key={o.id} className="flex items-center gap-2 rounded border border-gray-200 p-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-gray-700">{o.orderId}</div>
                              <div className="text-[10px] text-gray-500 truncate">{orderStatusText(o)}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => startSession(o.orderId)}
                              className="shrink-0 text-[11px] font-medium px-2 py-1 rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                            >
                              Bắt đầu
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              </div>
              <ZaloMediaPanel messages={activeMessages} onJump={jumpTo} browsing={null} onBrowse={setBrowsing} />
            </div>
            </>
            )}
          </aside>
        )}
      </div>

      <LinkOrderModal
        open={linkModal}
        excludeIds={activeOrders.map((x) => x.orderId)}
        defaultKeyword={active?.phone ?? ''}
        onClose={() => setLinkModal(false)}
        onPick={(o) => {
          startSession(o.orderId);
          setLinkModal(false);
        }}
      />
      <NewChatModal
        open={newChat}
        accountOptions={myAccounts.map((a) => ({ id: a.id, label: a.displayName, disabled: a.status !== 'CONNECTED' }))}
        onClose={() => setNewChat(false)}
        onCreated={(id) => {
          setNewChat(false);
          setActiveId(id);
          setGroup(activeSessionOf(id) ? 'rescue' : 'other');
          setTab('all');
          setAccountFilter('');
        }}
      />
    </div>
  );
};

export default ZaloChat;
