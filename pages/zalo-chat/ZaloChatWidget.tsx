import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ZaloComposer, { type ZaloComposerHandle } from './ZaloComposer';
import {
  UserPlus,
  Mail,
  MailOpen,
  MoreHorizontal,
  AlertTriangle,
  ArrowLeft,
  ClipboardList,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  MessageCircle,
  MessageSquarePlus,
  Minus,
  Paperclip,
  Phone,
  Pin,
  Plus,
  Quote,
  Search,
  Send,
  X,
  Zap,
} from 'lucide-react';
import { orderRowToNavState } from '../../data/orderListDemoData';
import { DEMO_ORDERS, QUICK_REPLIES, type ZaloMessage } from '../../data/zaloChatMockData';
import {
  activateChatForOrder,
  activeSessionOf,
  activeOrdersOf,
  endConversationSession,
  messageOrderIds,
  conversationOrderIds,
  endOrderSession,
  findOrCreateConversation,
  getZaloState,
  isOrderTerminal,
  setViewingConversation,
  tryStartOrderSession,
  updateConversation,
  updateMessage,
  useZaloState,
  setMarkedUnread,
  permissionIn,
  canTakeSession,
  canManageMembers,
} from '../../data/zaloChatStore';
import {
  Avatar,
  AccountLockedNotice,
  MovedFromBar,
  LockAlertToast,
  TypingIndicator,
  TypingDots,
  CURRENT_STAFF,
  MessageBubble,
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
  titleCaseName,
  SessionMembersModal,
  SessionMembersStack,
  ViewOnlyNotice,
} from './zaloChatShared';

import { AI_LOCK_PLACEHOLDER, AiAlertBar, AiRowBadge, AiStatusBar, useAiReplying } from './zaloAiShared';

type View = 'list' | 'chat' | 'new';

const inputSm =
  'w-full h-8 border rounded px-2.5 text-[13px] outline-none focus:border-vetc-green placeholder:text-gray-400 bg-white';

/**
 * Khung Chat Zalo ghim góc phải, có mặt ở mọi màn hình.
 * - Danh sách hội thoại của các tài khoản Zalo được phân bổ cho nhân viên
 * - Đang xem chi tiết đơn → ưu tiên hiện hội thoại của khách thuộc đơn đó
 * - Tạo hội thoại mới theo SĐT
 */
const ZaloChatWidget: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { accounts, conversations, messages, orderContext, sessions, widgetRequest, members } = useZaloState();
  const [membersOpen, setMembersOpen] = useState(false);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('list');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [keyword, setKeyword] = useState('');
  const [onlyUnread, setOnlyUnread] = useState(false);
  /** Cứu hộ: hội thoại đang có phiên đơn mở · Khác: còn lại */
  const [group, setGroup] = useState<'rescue' | 'other'>('rescue');
  const [quoteMsg, setQuoteMsg] = useState<ZaloMessage | null>(null);

  const [newPhone, setNewPhone] = useState('');
  const [newAccountId, setNewAccountId] = useState('');
  const [newOrderId, setNewOrderId] = useState('');
  const [newError, setNewError] = useState('');
  const [newLoading, setNewLoading] = useState(false);
  const [rowMenu, setRowMenu] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<ZaloComposerHandle>(null);

  const myAccounts = useMemo(() => accounts.filter((a) => a.assignedStaff.includes(CURRENT_STAFF)), [accounts]);
  const myAccountIds = myAccounts.map((a) => a.id);
  const connectedAccounts = myAccounts.filter((a) => a.status === 'CONNECTED');
  /* Có phiên → theo thành viên phiên; không có phiên → theo phân bổ tài khoản */
  const permState = { sessions, members, conversations, accounts };
  const myConversations = conversations.filter(
    (c) => permissionIn(c.id, CURRENT_STAFF, permState) && (c.pinned || activeSessionOf(c.id, sessions) || myAccountIds.includes(c.accountId)),
  );
  const unreadTotal = myConversations.reduce((s, c) => s + c.unread, 0);

  const active = activeId ? conversations.find((c) => c.id === activeId) : undefined;
  const activeAccount = active ? accounts.find((a) => a.id === active.accountId) : undefined;
  const myPerm = active ? permissionIn(active.id, CURRENT_STAFF, permState) : null;
  const aiReplying = useAiReplying(activeId);
  const canTake = active ? canTakeSession(active.id, CURRENT_STAFF, permState) : false;
  /* OSA khác đã tiếp nhận → mình không còn thấy phiên, quay về danh sách */
  useEffect(() => {
    if (view === 'chat' && active && !myPerm) setView('list');
  }, [view, active?.id, myPerm]); // eslint-disable-line react-hooks/exhaustive-deps
  const canSend = activeAccount?.status === 'CONNECTED' && myPerm === 'CHAT' && !aiReplying;
  const activeMessages = useMemo(() => messages.filter((m) => m.conversationId === activeId && !m.deleted), [messages, activeId]);
  const lastSelfId = [...activeMessages].reverse().find((m) => m.isSelf && !m.system)?.msgId;


  const lastMessageOf = (cid: string) => {
    const list = messages.filter((m) => m.conversationId === cid && !m.deleted);
    return list[list.length - 1];
  };

  const isRescue = (c: { id: string }) => Boolean(activeSessionOf(c.id, sessions));

  const listConversations = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    return myConversations.filter((c) => {
      /* Đang tìm kiếm → tìm trên cả 2 nhóm */
      /* Nhóm ghim hiện ở cả 2 tab */
      if (!k && c.pinned) return true;
      if (!k && (group === 'rescue') !== Boolean(activeSessionOf(c.id, sessions))) return false;
      if (onlyUnread && c.unread === 0 && !c.markedUnread) return false;
      if (k && !`${c.name} ${c.phone ?? ''} ${conversationOrderIds(c.id, sessions).join(' ')}`.toLowerCase().includes(k))
        return false;
      return true;
    }).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [myConversations, keyword, onlyUnread, sessions, group]);

  const activeSession = activeId ? activeSessionOf(activeId, sessions) : undefined;
  const activeOrders = activeId ? activeOrdersOf(activeId, sessions) : [];

  /* Yêu cầu mở widget từ nơi khác (nút Chat Zalo ở chi tiết đơn) */
  useEffect(() => {
    if (!widgetRequest) return;
    setOpen(true);
    setActiveId(widgetRequest.conversationId);
    setView('chat');
    setQuoteMsg(null);
  }, [widgetRequest?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Đang xem hội thoại trong widget → không tăng chưa đọc, đánh dấu đã xem */
  useEffect(() => {
    const viewingId = open && view === 'chat' ? activeId : null;
    setViewingConversation('widget', viewingId);
    if (viewingId && active && (active.unread > 0 || active.markedUnread)) updateConversation(viewingId, { unread: 0, markedUnread: false });
    return () => setViewingConversation('widget', null);
  }, [open, view, activeId, active?.unread, active?.markedUnread]); // eslint-disable-line react-hooks/exhaustive-deps

  const chatScroll = useChatScroll(
    scrollRef,
    `${open}|${view}|${activeId}`,
    activeMessages.length,
    Boolean(activeMessages[activeMessages.length - 1]?.isSelf),
  );

  /* Trang Chat Zalo đầy đủ đã có sẵn → ẩn widget */
  if (location.pathname.startsWith('/zalo-chat')) return null;

  const openChat = (id: string) => {
    setActiveId(id);
    setView('chat');
    setQuoteMsg(null);
  };

  const openOrder = (orderId: string) => {
    const o = DEMO_ORDERS.find((x) => x.orderId === orderId);
    if (!o) return;
    navigate('/details', { state: orderRowToNavState(o) });
    /* Chuyển sang chat của khách để bấm Tiếp nhận ngay; không có chat xem được → thu gọn cho khỏi che đơn */
    const ss = sessions.find((x) => x.orderId === orderId && x.status === 'ACTIVE');
    if (ss && permissionIn(ss.conversationId, CURRENT_STAFF, permState)) openChat(ss.conversationId);
    else setOpen(false);
  };

  const startNew = (prefill?: { phone: string; orderId?: string }) => {
    setNewPhone(prefill?.phone ?? '');
    setNewOrderId(prefill?.orderId ?? '');
    setNewAccountId(connectedAccounts[0]?.id ?? '');
    setNewError('');
    setNewLoading(false);
    setView('new');
  };

  const submitNew = () => {
    const phone = newPhone.trim();
    if (!/^0\d{9}$/.test(phone)) {
      setNewError('Số điện thoại không hợp lệ');
      return;
    }
    /* Tài khoản Zalo do hệ thống phân bổ: ưu tiên tài khoản đã có hội thoại với khách, sau đó tài khoản đang kết nối được phân cho nhân viên */
    const existed = getZaloState().conversations.find(
      (c) => c.phone === phone && myAccounts.some((a) => a.id === c.accountId && a.status === 'CONNECTED'),
    );
    const accountId = existed?.accountId ?? newAccountId;
    if (!accountId) {
      setNewError('Bạn chưa được phân bổ tài khoản Zalo đang kết nối. Liên hệ quản trị.');
      return;
    }
    setNewLoading(true);
    setNewError('');
    window.setTimeout(() => {
      setNewLoading(false);
      if (phone.endsWith('000')) {
        setNewError('Không tìm thấy tài khoản Zalo của số điện thoại này');
        return;
      }
      const order = DEMO_ORDERS.find((o) => o.customer.phone === phone);
      const name =
        orderContext?.phone === phone
          ? titleCaseName(orderContext.name)
          : order
          ? titleCaseName(order.customer.name)
          : `Khách ${phone}`;
      const id = findOrCreateConversation({ accountId, phone, name });
      if (newOrderId) {
        const r = tryStartOrderSession(id, newOrderId, CURRENT_STAFF);
        if (r.result === 'denied') {
          setNewError(r.error ?? '');
          return;
        }
        openChat(r.conversationId);
        return;
      }
      if (!permissionIn(id)) {
        setNewError('SĐT đang trong phiên của nhân viên khác. Liên hệ chủ phiên để được thêm vào phiên.');
        return;
      }
      openChat(id);
    }, 800);
  };

  const send = (partial: Partial<ZaloMessage>) => {
    if (!active || !activeAccount || !canSend) return;
    sendSelfMessage(active, activeAccount, partial, quoteMsg);
    setQuoteMsg(null);
  };

  /* ---------------- Nút mở (thu gọn) ---------------- */
  if (!open) {
    return (
      <>
      <LockAlertToast
        onOpen={(id) => {
          setOpen(true);
          openChat(id);
        }}
      />
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-[100] w-14 h-14 rounded-full bg-vetc-green text-white shadow-lg hover:bg-green-700 hover:scale-105 transition-all flex items-center justify-center"
        title="Chat Zalo"
        aria-label="Mở Chat Zalo"
      >
        <MessageCircle size={26} />
        {unreadTotal > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[22px] h-[22px] px-1 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-white">
            {unreadTotal > 99 ? '99+' : unreadTotal}
          </span>
        )}
      </button>
      </>
    );
  }

  /* ---------------- Một dòng hội thoại ---------------- */
  const row = (c: (typeof conversations)[number], highlight = false) => {
    const last = lastMessageOf(c.id);
    const isUnread = c.unread > 0 || Boolean(c.markedUnread);
    return (
      <div key={c.id} className="relative group/row">
      <button
        type="button"
        onClick={() => openChat(c.id)}
        className={`w-full text-left flex gap-2.5 px-3 py-2 transition-colors ${'hover:bg-gray-50'}`}
      >
        <Avatar name={c.name} src={c.avatarUrl} group={c.type === 'GROUP'} size="w-9 h-9" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className={`truncate text-[13px] ${isUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-800'}`}>{c.pinned && <Pin size={11} className="inline mr-1 -mt-0.5 text-gray-400" aria-label="Đã ghim" />}{c.name}</span>
            <span className="shrink-0 text-[10px] text-gray-400 group-hover/row:invisible">{c.lastMessageAt}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            {c.typing ? (
              <span className="truncate text-[12px] text-[#0068FF] flex items-center gap-1.5">
                <TypingDots /> Đang soạn tin...
              </span>
            ) : (
              <span className={`truncate text-[12px] ${isUnread ? 'text-gray-800 font-semibold' : 'text-gray-500'}`}>
                {(c.pinned ? pinnedPreview(last) : messagePreview(last)) || 'Chưa có tin nhắn'}
              </span>
            )}
            {c.unread > 0 ? (
              <span className="shrink-0 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                {c.unread > 9 ? '9+' : c.unread}
              </span>
            ) : (
              c.markedUnread && <span className="shrink-0 w-2 h-2 rounded-full bg-red-500" title="Đã đánh dấu chưa đọc" />
            )}
          </div>
          {(() => {
            const act = activeSessionOf(c.id, sessions);
                        const actIds = activeOrdersOf(c.id, sessions).map((x) => x.orderId).join(', ');
            if (c.movedTo) return <div className="mt-0.5 text-[11px] text-red-500">TK bị khóa · đã chuyển sang {c.movedTo.accountName}</div>;
            if (c.strangerBlocked)
              return (
                <div className="mt-0.5 flex gap-1 text-[11px] text-amber-600">
                  <span>Chặn tin người lạ{act ? ` · ${actIds}` : ''}</span>
                  <AiRowBadge conversationId={c.id} />
                </div>
              );
            if (act)
              return (
                <div className="flex gap-1 mt-0.5">
                  <span className="text-[11px] text-gray-500">
                    <span className="inline-block w-1.5 h-1.5 rounded-full bg-vetc-green mr-1 align-middle" />
                    {actIds}
                  </span>
                  <AiRowBadge conversationId={c.id} />
                </div>
              );
            return null;
          })()}
        </div>
      </button>
      <button
        type="button"
        onClick={() => setRowMenu(rowMenu === c.id ? null : c.id)}
        className={`absolute right-2 top-1.5 p-1 rounded hover:bg-gray-200 text-gray-500 ${rowMenu === c.id ? 'block bg-gray-200' : 'hidden group-hover/row:block'}`}
        title="Thêm"
      >
        <MoreHorizontal size={13} />
      </button>
      {rowMenu === c.id && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setRowMenu(null)} />
          <div className="absolute z-30 right-2 top-7 w-44 py-1 rounded-lg bg-white border border-gray-200 shadow-lg text-[12px] text-gray-700">
            <button
              type="button"
              onClick={() => {
                setMarkedUnread(c.id, !isUnread);
                setRowMenu(null);
              }}
              className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-gray-100 text-left"
            >
              {isUnread ? <MailOpen size={13} className="text-gray-400" /> : <Mail size={13} className="text-gray-400" />}
              {isUnread ? 'Đánh dấu đã đọc' : 'Đánh dấu chưa đọc'}
            </button>
          </div>
        </>
      )}
      </div>
    );
  };

  const ctxOrdersOfPhone = orderContext ? DEMO_ORDERS.filter((o) => o.customer.phone === orderContext.phone) : [];

  return (
    <div className="zalo-scroll fixed bottom-6 right-6 z-[100] w-[380px] h-[min(600px,calc(100vh-100px))] flex flex-col rounded-xl border bg-white shadow-2xl overflow-hidden">
      <LockAlertToast compact onOpen={openChat} />
      {/* Header */}
      <div className="shrink-0 h-12 px-3 border-b bg-white text-gray-800 flex items-center gap-2">
        {view !== 'list' && (
          <button type="button" onClick={() => setView('list')} className="p-1 rounded hover:bg-gray-100 text-gray-500" aria-label="Quay lại">
            <ArrowLeft size={18} />
          </button>
        )}
        {view === 'chat' && active ? (
          <div className="min-w-0 flex-1">
            <div className="font-bold text-sm truncate">{active.name}</div>
            <div className="text-[10px] text-gray-400 truncate">
              {active.phone ? `${active.phone} · ` : ''}
              {activeAccount?.displayName}
            </div>
          </div>
        ) : (
          <div className="flex-1 font-bold text-sm flex items-center gap-2">
            <MessageCircle size={18} />
            {view === 'new' ? 'Nhắn tin khách mới' : 'Chat Zalo'}
          </div>
        )}
        {view === 'list' && (
          <button type="button" onClick={() => startNew()} className="p-1.5 rounded hover:bg-gray-100 text-gray-500" title="Nhắn tin khách mới">
            <UserPlus size={18} strokeWidth={1.75} />
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            navigate('/zalo-chat');
          }}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          title="Mở trang Chat Zalo đầy đủ"
        >
          <Maximize2 size={16} />
        </button>
        <button type="button" onClick={() => setOpen(false)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500" title="Thu gọn">
          <Minus size={18} />
        </button>
      </div>

      {/* ---------------- Danh sách ---------------- */}
      {view === 'list' && (
        <>
          <div className="shrink-0 px-3 pt-2.5 pb-1 flex gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm kiếm"
                className="w-full h-8 rounded-md bg-[#EAEDF0] pl-8 pr-2 text-[13px] outline-none border border-transparent focus:border-[#0068FF] focus:bg-white placeholder:text-gray-500"
              />
            </div>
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
            <button
              type="button"
              onClick={() => setOnlyUnread((v) => !v)}
              className={`ml-auto h-9 text-[12px] ${onlyUnread ? 'text-[#0068FF] font-semibold' : 'text-gray-500 hover:text-gray-700'}`}
            >
              {onlyUnread ? '✓ Chưa đọc' : 'Chưa đọc'}
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
            {listConversations.map((c) => row(c))}
            {listConversations.every((c) => c.pinned && !keyword.trim()) && (
              <div className="p-8 text-center text-[13px] text-gray-400">
                {keyword.trim() || onlyUnread
                  ? 'Không có hội thoại phù hợp'
                  : group === 'rescue'
                  ? 'Không có hội thoại nào đang trong quá trình cứu hộ'
                  : 'Không có hội thoại khác'}
              </div>
            )}
          </div>
        </>
      )}

      {/* ---------------- Khung chat ---------------- */}
      {view === 'chat' && active && (
        <>
          <MovedFromBar compact conversation={active} onOpen={openChat} />
          <SessionMembersModal conversationId={membersOpen ? active.id : null} onClose={() => setMembersOpen(false)} />
          {active.type === 'USER' && activeAccount?.status !== 'LOCKED' && (activeSession || (orderContext && !isOrderTerminal(orderContext.status))) && (
          <div className="shrink-0 px-3 py-1.5 border-b flex items-center gap-1.5 min-h-[34px] text-[11px] bg-white text-gray-500">
            {activeSession && (
              <>
                <ClipboardList size={12} className="shrink-0" />
                <span className="truncate">
                  Đang xử lý <b className="text-gray-800">{activeOrders.map((x) => x.orderId).join(', ')}</b> · từ {activeSession.startedAt.slice(11)}
                </span>
              </>
            )}
            {activeSession && <SessionMembersStack conversationId={active.id} onClick={() => setMembersOpen(true)} />}
            {activeSession && myPerm === 'VIEW' && <span className="shrink-0 text-[10px] font-medium bg-gray-100 text-gray-600 rounded px-1">Chỉ xem</span>}
            {myPerm === 'CHAT' && orderContext && !isOrderTerminal(orderContext.status) && !activeOrders.some((x) => x.orderId === orderContext.orderId) && (
              <button
                type="button"
                onClick={() => openChat(tryStartOrderSession(active.id, orderContext.orderId, CURRENT_STAFF).conversationId)}
                className="shrink-0 font-medium text-vetc-green hover:underline"
              >
                {activeSession ? `+ Thêm ${orderContext.orderId} vào phiên` : `+ Gắn đơn ${orderContext.orderId}`}
              </button>
            )}
            {activeSession && (myPerm === 'CHAT' || canManageMembers(active.id)) && (
              <button
                type="button"
                onClick={() => endConversationSession(active.id, CURRENT_STAFF)}
                className="ml-auto shrink-0 text-gray-500 hover:text-gray-800 hover:underline"
              >
                Kết thúc phiên
              </button>
            )}
          </div>
          )}
          <AiAlertBar compact conversationId={active.id} phone={active.phone} readOnly={myPerm === 'VIEW'} />

          <div className="relative flex-1 min-h-0 flex flex-col">
          <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto no-scrollbar py-2 space-y-1 bg-[#E2E9F1] [&_.max-w-\[70\%\]]:max-w-[85%]">
            {activeMessages.map((m, i) => {
              const prev = activeMessages[i - 1];
              const newDay = !prev || prev.date !== m.date;
              return (
                <React.Fragment key={m.msgId}>
                  {newDay && (
                    <div className="flex justify-center pt-4 pb-1" data-day>
                      <span className="text-[10px] text-white bg-[#ABB4BC] rounded-full px-2.5 py-0.5">
                        {m.date === TODAY ? 'Hôm nay' : m.date}
                      </span>
                    </div>
                  )}
                  {m.system ? (
                    <SessionDivider m={m} afterEvent={Boolean(prev?.system) && !newDay} beforeEvent={Boolean(activeMessages[i + 1]?.system) && activeMessages[i + 1]?.date === m.date} />
                  ) : (
                    <MessageBubble
                      m={m}
                      group={active.type === 'GROUP'}
                        showSender={active.type === 'GROUP' && !m.isSelf && (!prev || Boolean(prev.system) || prev.isSelf || prev.senderName !== m.senderName || newDay)}
                      isLastSelf={m.msgId === lastSelfId}
                        failedGroup={failedGroupAt(activeMessages, i)}
                      showMeta={isRunEnd(activeMessages, i)}
                        runStart={i > 0 && !newDay && isRunEnd(activeMessages, i - 1)}
                      onReply={() => {
                        setQuoteMsg(m);
                        textRef.current?.focus();
                      }}
                      peer={active.type === 'USER' ? { name: active.name, src: active.avatarUrl } : undefined}
                      readOnly={myPerm !== 'CHAT' || aiReplying}
                      onOrderClick={active.pinned ? openOrder : undefined}
                    />
                  )}
                </React.Fragment>
              );
            })}
            {active.typing && <TypingIndicator compact name={active.name} src={active.avatarUrl} />}
            {activeMessages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-gray-400 text-[13px] gap-2">
                <MessageCircle size={28} />
                Gửi tin đầu tiên cho khách
              </div>
            )}
          </div>
          <BackToNewest compact show={chatScroll.away} newCount={chatScroll.newCount} onClick={() => chatScroll.toBottom(true)} />
          </div>

          <ZaloComposer
            key={active.id}
            compact
            ref={textRef}
            recipientName={active.name}
            disabled={!canSend}
            disabledPlaceholder={canTake && myPerm !== 'CHAT' ? (aiReplying ? 'AI đang trả lời' : 'Tiếp nhận phiên để nhập tin') : aiReplying ? AI_LOCK_PLACEHOLDER : undefined}
            disabledReason={activeAccount?.status === 'LOCKED' || activeAccount?.status === 'CONNECTED' || myPerm !== 'CHAT' ? '' : 'Tài khoản Zalo mất kết nối, không thể gửi tin.'}
            quoteMsg={quoteMsg}
            onCancelQuote={() => setQuoteMsg(null)}
            onSend={send}
            notice={
              <>
                {myPerm !== 'CHAT' && !canTake && activeAccount?.status !== 'LOCKED' && <ViewOnlyNotice compact />}
                <AccountLockedNotice compact conversation={active} account={activeAccount} onOpen={openChat} />
                {activeAccount?.status !== 'LOCKED' && <StrangerBlockedNotice conversation={active} accountName={activeAccount?.displayName} compact />}
                <AiStatusBar compact conversationId={active.id} readOnly={myPerm === 'VIEW'} />
              </>
            }
          />
        </>
      )}

      {/* ---------------- Nhắn khách mới ---------------- */}
      {view === 'new' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Số điện thoại khách <span className="text-red-500">*</span>
            </label>
            <input
              autoFocus
              value={newPhone}
              onChange={(e) => {
                setNewPhone(e.target.value);
                setNewError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && submitNew()}
              placeholder="vd: 0967419411"
              className={inputSm}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">Gắn với đơn cứu hộ (tuỳ chọn)</label>
            <select value={newOrderId} onChange={(e) => setNewOrderId(e.target.value)} className={inputSm}>
              <option value="">Không gắn</option>
              {orderContext && orderContext.phone === newPhone.trim() && !ctxOrdersOfPhone.some((o) => o.orderId === orderContext.orderId) && (
                <option value={orderContext.orderId}>{orderContext.orderId} — đơn đang mở</option>
              )}
              {DEMO_ORDERS.filter((o) => o.customer.phone === newPhone.trim()).map((o) => (
                <option key={o.id} value={o.orderId}>
                  {o.orderId} — {orderStatusText(o)}
                </option>
              ))}
            </select>
          </div>
          {newError && <p className="text-[12px] text-red-500">{newError}</p>}
          <button
            type="button"
            onClick={submitNew}
            disabled={newLoading}
            className="w-full h-9 rounded bg-vetc-green text-white text-[13px] font-bold flex items-center justify-center gap-1.5 hover:bg-green-700 disabled:opacity-60"
          >
            {newLoading ? <Loader2 size={15} className="animate-spin" /> : <MessageSquarePlus size={15} />}
            {newLoading ? 'Đang tìm tài khoản Zalo...' : 'Mở hội thoại'}
          </button>
          <p className="text-[11px] text-gray-400">Tài khoản Zalo gửi tin được hệ thống tự phân bổ theo nhân viên và lịch sử chat với khách.</p>
        </div>
      )}
    </div>
  );
};

export default ZaloChatWidget;
