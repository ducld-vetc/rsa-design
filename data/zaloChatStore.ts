import { useSyncExternalStore } from 'react';
import {
  INITIAL_CONVERSATIONS,
  INITIAL_MESSAGES,
  INITIAL_SESSIONS,
  INITIAL_ZALO_ACCOUNTS,
  TERMINAL_ORDER_STATUSES,
  type ZaloAccount,
  type ZaloConversation,
  type ZaloMessage,
  type ZaloOrderSession,
} from './zaloChatMockData';

/** Nhân viên đang đăng nhập (demo) */
export const CURRENT_STAFF = 'rsa_test1';

/**
 * Store demo dùng chung giữa màn "Tài khoản Zalo" và "Chat Zalo".
 * Khi có rsa-be, thay bằng gọi API + WebSocket.
 */
export type ZaloOrderContext = { orderId: string; phone: string; name: string; status?: string };

type ZaloState = {
  /** Đơn cứu hộ đang mở trên màn hình (để widget gợi ý hội thoại của khách) */
  orderContext: ZaloOrderContext | null;
  accounts: ZaloAccount[];
  conversations: ZaloConversation[];
  messages: ZaloMessage[];
  sessions: ZaloOrderSession[];
  /** Yêu cầu mở widget tới 1 hội thoại (vd: bấm Chat Zalo ở chi tiết đơn) */
  widgetRequest: { conversationId: string; nonce: number } | null;
  /** Cảnh báo tài khoản vừa bị Zalo khóa (hiện thông báo nổi 1 lần ở trang chat / widget) */
  lockAlert: { accountName: string; targetName?: string; movedIds: string[]; nonce: number } | null;
};

let state: ZaloState = {
  orderContext: null,
  accounts: INITIAL_ZALO_ACCOUNTS,
  conversations: INITIAL_CONVERSATIONS,
  messages: INITIAL_MESSAGES,
  sessions: INITIAL_SESSIONS,
  widgetRequest: null,
  lockAlert: null,
};

const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export const setZaloState = (updater: (prev: ZaloState) => ZaloState) => {
  state = updater(state);
  emit();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useZaloState = () => useSyncExternalStore(subscribe, () => state);

export const updateAccount = (id: string, patch: Partial<ZaloAccount>) =>
  setZaloState((prev) => ({
    ...prev,
    accounts: prev.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
  }));

export const addAccount = (account: ZaloAccount) =>
  setZaloState((prev) => ({ ...prev, accounts: [...prev.accounts, account] }));

export const updateConversation = (id: string, patch: Partial<ZaloConversation>) =>
  setZaloState((prev) => ({
    ...prev,
    conversations: prev.conversations.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  }));

export const addConversation = (conversation: ZaloConversation) =>
  setZaloState((prev) => ({ ...prev, conversations: [conversation, ...prev.conversations] }));

/** Thêm tin; nếu hội thoại đang có phiên mở thì gắn mọi đơn trong phiên (backend sẽ làm việc này) */
export const addMessage = (message: ZaloMessage) =>
  setZaloState((prev) => {
    const active = prev.sessions.filter((x) => x.conversationId === message.conversationId && x.status === 'ACTIVE');
    const stamped =
      message.system || message.orderId || !active.length
        ? message
        : { ...message, orderId: active[0].orderId, orderIds: active.map((x) => x.orderId) };
    return { ...prev, messages: [...prev.messages, stamped] };
  });

export const updateMessage = (msgId: string, patch: Partial<ZaloMessage>) =>
  setZaloState((prev) => ({
    ...prev,
    messages: prev.messages.map((m) => (m.msgId === msgId ? { ...m, ...patch } : m)),
  }));

export const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const nowDateTime = () => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${nowTime()}`;
};

export const getZaloState = () => state;

/* Hội thoại đang được mở ở các khung xem (trang Chat Zalo, widget ghim) */
const viewing: Record<string, string | null> = {};
export const setViewingConversation = (viewer: string, conversationId: string | null) => {
  viewing[viewer] = conversationId;
};
export const isViewingConversation = (conversationId: string) =>
  Object.values(viewing).includes(conversationId);

const nowDate = () => nowDateTime().slice(0, 10);

const isTerminal = (status?: string) => Boolean(status && TERMINAL_ORDER_STATUSES.includes(status));

export const activeSessionOf = (conversationId: string, sessions = state.sessions) =>
  sessions.find((x) => x.conversationId === conversationId && x.status === 'ACTIVE');

/** Mọi đơn đang trong phiên mở của hội thoại */
export const activeOrdersOf = (conversationId: string, sessions = state.sessions) =>
  sessions.filter((x) => x.conversationId === conversationId && x.status === 'ACTIVE');

/** Đơn của tin nhắn (mọi đơn trong phiên lúc gửi/nhận) */
export const messageOrderIds = (m: { orderId?: string; orderIds?: string[] }) =>
  m.orderIds ?? (m.orderId ? [m.orderId] : []);

export const sessionsOfConversation = (conversationId: string, sessions = state.sessions) =>
  sessions.filter((x) => x.conversationId === conversationId);

export const conversationOrderIds = (conversationId: string, sessions = state.sessions) =>
  Array.from(new Set(sessionsOfConversation(conversationId, sessions).map((x) => x.orderId)));

/** Kết thúc phiên: thêm mốc "kết thúc" vào hội thoại */
export const endOrderSession = (sessionId: string, by: string, reason: string) => {
  const ss = state.sessions.find((x) => x.id === sessionId);
  if (!ss || ss.status !== 'ACTIVE') return;
  const at = nowDateTime();
  setZaloState((prev) => ({
    ...prev,
    sessions: prev.sessions.map((x) =>
      x.id === sessionId ? { ...x, status: 'CLOSED', endedAt: at, endedBy: by, endReason: reason } : x,
    ),
  }));
  addMessage({
    msgId: `sys-${Date.now()}-e`,
    conversationId: ss.conversationId,
    isSelf: true,
    senderName: 'Hệ thống',
    system: { kind: 'session_end', orderId: ss.orderId, by, reason },
    time: nowTime(),
    date: nowDate(),
  });
};

/**
 * Thêm đơn vào phiên của hội thoại (chưa có phiên → mở phiên mới). Từ lúc này tin nhận/gửi được gắn với đơn.
 * Phiên đang có đơn khác → giữ nguyên, đơn mới cùng nằm trong phiên.
 */
export const startOrderSession = (conversationId: string, orderId: string, by: string) => {
  const current = activeOrdersOf(conversationId);
  const existed = current.find((x) => x.orderId === orderId);
  if (existed) return existed;
  const session: ZaloOrderSession = {
    id: `ss-${Date.now()}-${Math.floor(Math.random() * 1e4)}`,
    sessionId: current[0]?.sessionId ?? current[0]?.id ?? `ph-${Date.now()}`,
    conversationId,
    orderId,
    status: 'ACTIVE',
    startedAt: nowDateTime(),
    startedBy: by,
  };
  setZaloState((prev) => ({ ...prev, sessions: [...prev.sessions, session] }));
  addMessage({
    msgId: `sys-${Date.now()}-s`,
    conversationId,
    isSelf: true,
    senderName: 'Hệ thống',
    system: { kind: 'session_start', orderId, by },
    time: nowTime(),
    date: nowDate(),
  });
  return session;
};

/** Phiên đang mở của 1 SĐT (tính trên mọi tài khoản Zalo) */
export const activeSessionOfPhone = (phone: string) => {
  const convIds = new Set(state.conversations.filter((c) => c.phone === phone).map((c) => c.id));
  return state.sessions.find((x) => x.status === 'ACTIVE' && convIds.has(x.conversationId));
};

/**
 * Thêm đơn vào phiên, giữ "1 SĐT = 1 phiên": SĐT đang có phiên ở hội thoại khác (vd tài khoản Zalo khác)
 * → thêm đơn vào phiên đó. Trả về hội thoại chứa phiên.
 */
export const tryStartOrderSession = (
  conversationId: string,
  orderId: string,
  by: string,
): { result: 'started' | 'added' | 'existing'; conversationId: string } => {
  const conv = state.conversations.find((c) => c.id === conversationId);
  const phoneActive = conv?.phone ? activeSessionOfPhone(conv.phone) : undefined;
  const target = phoneActive?.conversationId ?? conversationId;
  const current = activeOrdersOf(target);
  if (current.some((x) => x.orderId === orderId)) return { result: 'existing', conversationId: target };
  startOrderSession(target, orderId, by);
  return { result: current.length ? 'added' : 'started', conversationId: target };
};

/** Nhân viên kết thúc phiên: mọi đơn trong phiên rời phiên */
export const endConversationSession = (conversationId: string, by: string, reason = 'Nhân viên kết thúc phiên') =>
  activeOrdersOf(conversationId).forEach((x) => endOrderSession(x.id, by, reason));

/** Đơn chuyển sang Hoàn thành / Hủy → tự đóng mọi phiên đang mở của đơn */
export const closeSessionsForOrder = (orderId: string, reason: string) => {
  state.sessions
    .filter((x) => x.orderId === orderId && x.status === 'ACTIVE')
    .forEach((x) => endOrderSession(x.id, 'hệ thống', reason));
};

export const setOrderContext = (ctx: ZaloOrderContext | null) => {
  const prevCtx = state.orderContext;
  if (
    prevCtx?.orderId !== ctx?.orderId ||
    prevCtx?.phone !== ctx?.phone ||
    prevCtx?.status !== ctx?.status ||
    prevCtx?.name !== ctx?.name
  ) {
    setZaloState((prev) => ({ ...prev, orderContext: ctx }));
  }
  if (ctx && isTerminal(ctx.status)) {
    closeSessionsForOrder(
      ctx.orderId,
      ctx.status === 'FINISH-CANCELLED' ? 'Đơn đã hủy' : 'Đơn đã hoàn thành',
    );
  }
};

export const isOrderTerminal = isTerminal;

export const requestOpenWidget = (conversationId: string) =>
  setZaloState((prev) => ({ ...prev, widgetRequest: { conversationId, nonce: Date.now() } }));

/** Tìm hội thoại của khách theo SĐT (ưu tiên đúng tài khoản Zalo), chưa có thì tạo mới (findUser). */
export const findOrCreateConversation = (input: { accountId: string; phone: string; name: string }): string => {
  const { conversations } = state;
  const existed =
    conversations.find((c) => c.phone === input.phone && c.accountId === input.accountId) ??
    conversations.find((c) => c.phone === input.phone);
  if (existed) return existed.id;
  const id = `cv-${Date.now()}`;
  addConversation({
    id,
    accountId: input.accountId,
    threadId: `55019${Math.floor(1e7 + Math.random() * 9e7)}`,
    type: 'USER',
    name: input.name,
    phone: input.phone,
    avatarColor: 'bg-cyan-600',
    unread: 0,
    lastMessageAt: nowTime(),
  });
  return id;
};

/** Tài khoản Zalo đang kết nối đầu tiên được phân bổ cho nhân viên hiện tại */
export const defaultAccountIdForStaff = () =>
  state.accounts.find((a) => a.status === 'CONNECTED' && a.assignedStaff.includes(CURRENT_STAFF))?.id;

/**
 * Kích hoạt chat từ màn Chi tiết đơn:
 * - Đơn còn xử lý → tìm/tạo hội thoại với khách, bắt đầu phiên của đơn, mở widget
 * - Đơn đã kết thúc → chỉ mở hội thoại để xem lại, không mở phiên mới
 */
export const activateChatForOrder = (input: {
  orderId: string;
  phone: string;
  name: string;
  status?: string;
}): { ok: true; conversationId: string; startedSession: boolean } | { ok: false; error: string } => {
  const byOrder = state.sessions.filter((x) => x.orderId === input.orderId);
  const terminal = isTerminal(input.status);
  if (terminal) {
    const last = byOrder[byOrder.length - 1];
    const conv = last
      ? state.conversations.find((c) => c.id === last.conversationId)
      : state.conversations.find((c) => c.phone === input.phone);
    if (!conv) return { ok: false, error: 'Đơn đã kết thúc và chưa có hội thoại Zalo nào với khách.' };
    requestOpenWidget(conv.id);
    return { ok: true, conversationId: conv.id, startedSession: false };
  }
  const existedActive = byOrder.find((x) => x.status === 'ACTIVE');
  if (existedActive) {
    requestOpenWidget(existedActive.conversationId);
    return { ok: true, conversationId: existedActive.conversationId, startedSession: false };
  }
  const accountId = defaultAccountIdForStaff();
  if (!accountId) return { ok: false, error: 'Bạn chưa được phân bổ tài khoản Zalo nào đang kết nối.' };
  if (input.phone.endsWith('000')) return { ok: false, error: 'Không tìm thấy tài khoản Zalo của SĐT khách.' };
  const phoneActive = activeSessionOfPhone(input.phone);
  const conversationId = phoneActive
    ? phoneActive.conversationId
    : findOrCreateConversation({ accountId, phone: input.phone, name: input.name });
  const r = tryStartOrderSession(conversationId, input.orderId, CURRENT_STAFF);
  requestOpenWidget(r.conversationId);
  return { ok: true, conversationId: r.conversationId, startedSession: r.result !== 'existing' };
};

/**
 * Nhân viên thả / bỏ cảm xúc (mỗi tài khoản 1 cảm xúc / tin, thả lại cùng loại = bỏ).
 * Thật: rsa-be → Gateway api.addReaction(Reactions.X, dest). Bỏ cảm xúc dự kiến gửi Reactions.NONE ("")
 * — tài liệu zca-js chưa ghi rõ, cần Gateway xác nhận.
 */
export const toggleReaction = (msgId: string, code: string, by: string) =>
  setZaloState((prev) => ({
    ...prev,
    messages: prev.messages.map((m) => {
      if (m.msgId !== msgId) return m;
      const others = (m.reactions ?? []).filter((r) => !r.isSelf);
      const mine = (m.reactions ?? []).find((r) => r.isSelf);
      const next = mine?.code === code ? others : [...others, { code, by, isSelf: true }];
      return { ...m, reactions: next };
    }),
  }));

let seq = 0;
const uid = (p: string) => `${p}-${Date.now()}-${++seq}`;

const notice = (conversationId: string, reason: string, by = 'hệ thống') =>
  addMessage({
    msgId: uid('sys'),
    conversationId,
    isSelf: true,
    senderName: 'Hệ thống',
    system: { kind: 'notice', orderId: '', by, reason },
    time: nowTime(),
    date: nowDate(),
  });

/* ------------------------------------------------------------------ */
/* Thao tác trên tin / hội thoại                                       */
/* ------------------------------------------------------------------ */

/** Thu hồi (cả 2 phía) – Gateway api.undo({ msgId, cliMsgId }) */
export const recallMessage = (msgId: string) => updateMessage(msgId, { recalled: true });

/** Xóa ở phía tôi – Gateway api.deleteMessage({ data, threadId, type }, onlyMe = true) */
export const deleteMessageForMe = (msgId: string) => updateMessage(msgId, { deleted: true });

/**
 * Đánh dấu chưa đọc / đã đọc – theo TÀI KHOẢN ZALO (mọi nhân viên dùng chung tài khoản đều thấy).
 * Thật: rsa-be → Gateway api.addUnreadMark(threadId, type) / api.removeUnreadMark(threadId, type);
 * mở hội thoại → removeUnreadMark; khởi động / định kỳ: api.getUnreadMark() để đồng bộ dấu đặt từ app Zalo.
 */
export const setMarkedUnread = (conversationId: string, value: boolean) =>
  updateConversation(conversationId, value ? { markedUnread: true } : { markedUnread: false, unread: 0 });

/** Khách đang soạn tin (listener "typing") */
export const setTyping = (conversationId: string, typing: boolean) => updateConversation(conversationId, { typing });

/** Giả lập khách: đang soạn tin → gửi tin (demo) */
export const simulateCustomerReply = (conversationId: string, text: string, delay = 1500, typingFor = 2000) => {
  window.setTimeout(() => setTyping(conversationId, true), delay);
  window.setTimeout(() => {
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (!conv) return;
    setTyping(conversationId, false);
    state.messages
      .filter((m) => m.conversationId === conversationId && m.isSelf && m.status === 'sent')
      .forEach((m) => updateMessage(m.msgId, { status: 'seen' }));
    addMessage({ msgId: uid('m'), conversationId, isSelf: false, senderName: conv.name, text, time: nowTime(), date: nowDate() });
    updateConversation(conversationId, {
      lastMessageAt: nowTime(),
      unread: isViewingConversation(conversationId) ? 0 : conv.unread + 1,
    });
  }, delay + typingFor);
};

/* ------------------------------------------------------------------ */
/* Tài khoản bị Zalo khóa → chuyển hội thoại sang tài khoản khác      */
/* ------------------------------------------------------------------ */

/** Chọn tài khoản thay thế: của nhân viên đang xử lý → tài khoản đang kết nối ít hội thoại nhất */
const pickBackupAccount = (lockedId: string, staff: string) => {
  const ok = state.accounts.filter((a) => a.id !== lockedId && a.status === 'CONNECTED');
  const load = (id: string) => state.conversations.filter((c) => c.accountId === id).length;
  return ok.find((a) => a.assignedStaff.includes(staff)) ?? [...ok].sort((a, b) => load(a.id) - load(b.id))[0];
};

/**
 * Chuyển 1 hội thoại sang tài khoản khác (tài khoản hiện tại bị khóa).
 * Trên Zalo đây là hội thoại MỚI: khách thấy tài khoản lạ, không có lịch sử cũ.
 * Trả về id hội thoại mới, hoặc null nếu không có tài khoản thay thế.
 */
export const switchConversationAccount = (conversationId: string, by: string): string | null => {
  const conv = state.conversations.find((c) => c.id === conversationId);
  const from = conv && state.accounts.find((a) => a.id === conv.accountId);
  if (!conv || !from) return null;
  if (conv.movedTo) return conv.movedTo.conversationId;
  const orders = activeOrdersOf(conversationId);
  const session = orders[0];
  const orderText = orders.map((x) => x.orderId).join(', ');
  const target = pickBackupAccount(from.id, session?.startedBy ?? by);
  if (!target) {
    notice(conversationId, `Không có tài khoản Zalo thay thế đang kết nối. Vui lòng gọi điện cho khách${conv.phone ? ` (${conv.phone})` : ''}.`);
    return null;
  }

  orders.forEach((x) => endOrderSession(x.id, 'hệ thống', `Tài khoản ${from.displayName} bị Zalo khóa`));

  /* Khách đã từng chat với tài khoản thay thế → dùng lại hội thoại cũ; chưa có → findUser (tốn 1 lượt tìm) */
  let newId = state.conversations.find((c) => c.phone && c.phone === conv.phone && c.accountId === target.id)?.id;
  if (!newId) {
    newId = uid('cv');
    addConversation({
      id: newId,
      accountId: target.id,
      threadId: conv.threadId,
      type: conv.type,
      name: conv.name,
      phone: conv.phone,
      avatarColor: conv.avatarColor,
      avatarUrl: conv.avatarUrl,
      unread: 0,
      lastMessageAt: nowTime(),
    });
  }
  const at = nowDateTime();
  updateConversation(conversationId, { movedTo: { conversationId: newId, accountName: target.displayName, at } });
  updateConversation(newId, { movedFrom: { conversationId, accountName: from.displayName }, lastMessageAt: nowTime() });

  notice(conversationId, `Tài khoản ${from.displayName} bị Zalo khóa. Hội thoại đã chuyển sang tài khoản ${target.displayName}.`);
  notice(newId, `Tiếp nhận từ tài khoản ${from.displayName} (bị Zalo khóa)`);
  orders.forEach((x) => startOrderSession(newId!, x.orderId, 'hệ thống'));

  /* Tin giới thiệu + lời mời kết bạn để khách biết nhắn ở đâu (tin gửi vào tài khoản cũ sẽ mất) */
  const introId = uid('m');
  addMessage({
    msgId: introId,
    conversationId: newId,
    isSelf: true,
    senderName: target.displayName,
    sentByStaff: 'hệ thống',
    text: `VETC Cứu hộ xin tiếp tục hỗ trợ anh/chị${session ? ` đơn ${orderText}` : ''} qua tài khoản Zalo này do tài khoản trước đang tạm gián đoạn. Anh/chị vui lòng nhắn tin tại đây ạ.`,
    time: nowTime(),
    date: nowDate(),
    status: 'sent',
  });
  notice(newId, `Đã gửi lời mời kết bạn tới ${conv.name}`);

  /* Tin chưa gửi được trên tài khoản cũ → chuyển sang để nhân viên gửi lại */
  state.messages
    .filter((m) => m.conversationId === conversationId && m.isSelf && !m.system && !m.recalled && !m.deleted && (m.status === 'failed' || m.status === 'sending'))
    .forEach((m) => {
      updateMessage(m.msgId, { status: 'failed', error: 'Tài khoản bị Zalo khóa' });
      addMessage({ ...m, msgId: uid('m'), conversationId: newId!, senderName: target.displayName, status: 'failed', error: 'Chưa gửi – chuyển từ tài khoản bị khóa', time: nowTime(), date: nowDate(), orderId: undefined });
    });

  if (conv.type === 'USER') simulateCustomerReply(newId, 'Ok em, mình nhắn ở đây nhé. Xe cứu hộ sắp tới chưa em?', 2500, 2500);
  return newId;
};

/**
 * Demo: Zalo khóa tài khoản (thật: Gateway xác nhận lỗi ACCOUNT_LOCKED khi đăng nhập lại / gửi tin).
 * Hội thoại đang cứu hộ → tự chuyển ngay. Hội thoại khác → chuyển khi nhân viên cần nhắn.
 */
export const lockAccount = (accountId: string) => {
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc || acc.status === 'LOCKED') return;
  const at = nowDateTime();
  updateAccount(accountId, { status: 'LOCKED', lockedAt: at, disconnectReason: 'Zalo khóa tài khoản (đăng nhập lại thất bại)' });
  state.messages
    .filter((m) => m.isSelf && m.status === 'sending' && state.conversations.find((c) => c.id === m.conversationId)?.accountId === accountId)
    .forEach((m) => updateMessage(m.msgId, { status: 'failed', error: 'Tài khoản bị Zalo khóa' }));
  const rescue = state.conversations.filter((c) => c.accountId === accountId && !c.movedTo && activeSessionOf(c.id));
  const movedIds = rescue.map((c) => switchConversationAccount(c.id, 'hệ thống')).filter((x): x is string => Boolean(x));
  updateAccount(accountId, { movedSessions: movedIds.length });
  const target = movedIds[0] && state.conversations.find((c) => c.id === movedIds[0]);
  setZaloState((prev) => ({
    ...prev,
    lockAlert: {
      accountName: acc.displayName,
      targetName: target ? state.accounts.find((a) => a.id === target.accountId)?.displayName : undefined,
      movedIds,
      nonce: Date.now(),
    },
  }));
};

export const dismissLockAlert = () => setZaloState((prev) => ({ ...prev, lockAlert: null }));
