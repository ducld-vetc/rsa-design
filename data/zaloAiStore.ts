import { useSyncExternalStore } from 'react';
import { DEMO_ORDERS, ORDER_EMPTY_VALUE as EMPTY, statusToDisplay, type DemoOrderRow } from './orderListDemoData';
import { computeAiQuote, isTowService, type AiQuote } from './zaloAiQuote';
import { OSA_GROUP_ID, osaAssignText } from './zaloChatMockData';
import type { ZaloMessage, ZaloPhotoCheck } from './zaloChatMockData';
import {
  CURRENT_STAFF,
  activeSessionOf,
  activeSessionOfPhone,
  addConversation,
  addMessage,
  defaultAccountIdForStaff,
  findOrCreateConversation,
  getZaloState,
  isViewingConversation,
  nowDateTime,
  nowTime,
  sessionKeyOf,
  takeSession,
  setTyping,
  setZaloState,
  startOrderSession,
  tryStartOrderSession,
  updateAccount,
  updateConversation,
  updateMessage,
  requestOpenWidget,
} from './zaloChatStore';
import { DEMO_PHOTOS } from './zaloAiDemoPhotos';

/**
 * AI trong Chat Zalo (demo, chốt 28/12/2026):
 * - Phải có đơn cứu hộ trước. Tạo đơn xong → từ đơn đó hệ thống tìm khách trên Zalo, mở phiên và AI nhắn khách.
 *   Không có đơn thì AI không nhắn.
 * - AI hỏi theo kịch bản: an toàn → vị trí → ảnh hiện trường; tự ghi thông tin vào đơn.
 * - Thu thập xong thì tách theo loại đơn:
 *   + Đơn lẻ: báo giá theo bảng giá → khách trả lời → OSA tiếp nhận.
 *   + Đơn gói, kéo xe vượt quyền lợi: báo phần vượt cần thanh toán theo bảng giá → khách trả lời → OSA tiếp nhận.
 *   + Đơn gói, trong quyền lợi: không nhắc chi phí → chuyển thẳng sang Điều phối.
 *   + Khách không đồng ý hoặc không trả lời báo giá → chuyển OSA luôn, AI không mặc cả.
 * - Ngoại lệ (để đơn không kẹt ở bước AI), tất cả đều chuyển OSA kèm danh sách còn thiếu:
 *   + Hỏi 1 thông tin đủ MAX_ASK lần mà không lấy được → chuyển OSA ngay.
 *   + Khách nói không cung cấp được (VD: hết pin) → không hỏi thêm.
 *   + Khách im lặng quá SILENCE_MINUTES phút.
 *   + Nhân viên bấm Chuyển OSA bất cứ lúc nào.
 * - Khách mô tả vị trí bằng chữ → hệ thống tự tìm địa chỉ và hỏi lại khách để xác nhận.
 * - Nhân viên nhắn tin → AI dừng.
 * - Tin gửi khách xưng "em / bên em" của VETC Cứu hộ, không nhắc tới AI. Khách hỏi thẳng có phải máy trả lời không
 *   → không nhận là người thật, chuyển nhân viên trả lời.
 * - Bật/tắt AI ở trang Quản lý tài khoản Zalo: công tắc chung và công tắc từng tài khoản. Tắt thì đơn mới vẫn mở phiên chat
 *   nhưng AI không nhắn, chuyển thẳng OSA.
 * Khách ở đây được giả lập bằng kịch bản có sẵn; thật: Chat API gọi AI nội bộ khi có tin mới.
 */
/** WAITING_OSA: đã báo giá xong, chờ OSA tiếp nhận · DISPATCHED: đã chuyển sang Điều phối */
export type AiStatus = 'RUNNING' | 'PAUSED' | 'HANDED_OVER' | 'WAITING_OSA' | 'DISPATCHED' | 'DONE';

/** Hỏi tối đa mấy lần cho 1 thông tin */
export const MAX_ASK = 3;
/** Khách im lặng quá số phút này → chuyển OSA (tình huống demo rút ngắn còn vài giây) */
export const SILENCE_MINUTES = 5;

export type AiFieldKey = 'safety' | 'location' | 'towTo' | 'photoOverview' | 'photoDamage' | 'plate' | 'description';

export const AI_FIELD_LABEL: Record<AiFieldKey, string> = {
  safety: 'Tình trạng an toàn',
  location: 'Vị trí sự cố',
  towTo: 'Điểm kéo xe về',
  photoOverview: 'Ảnh toàn cảnh',
  photoDamage: 'Ảnh vị trí hỏng',
  plate: 'Biển số',
  description: 'Mô tả sự cố',
};

const AI_FIELD_ORDER: AiFieldKey[] = ['safety', 'location', 'towTo', 'photoOverview', 'photoDamage', 'plate', 'description'];

/** Điểm kéo về chỉ hỏi khi dịch vụ là kéo xe */
export const aiFieldsOf = (c: { isTow: boolean }) => AI_FIELD_ORDER.filter((k) => k !== 'towTo' || c.isTow);

export type AiField = {
  /** asking: đang hỏi khách · done: đã có · conflict: khác dữ liệu nhân viên đã nhập · skipped: bỏ qua · missing: hỏi nhưng không lấy được */
  state: 'asking' | 'done' | 'conflict' | 'skipped' | 'missing';
  value?: string;
  /** Đang hỏi lần thứ mấy (từ lần 2) */
  tries?: number;
  /** Tin nhắn gốc của khách */
  sourceMsgId?: string;
};

/** 1 lần AI ghi vào đơn */
export type AiOrderChange = {
  id: string;
  field: AiFieldKey;
  oldValue: string;
  newValue: string;
  at: string;
  sourceMsgId?: string;
  /** Tọa độ trước / sau khi ghi (vị trí sự cố) */
  oldCoords?: string;
  newCoords?: string;
  /** Ảnh hiện trường khách gửi */
  imageUrl?: string;
  undoneBy?: string;
};

export type AiConversation = {
  conversationId: string;
  orderId: string;
  status: AiStatus;
  /** Lý do dừng / chuyển nhân viên */
  reason?: string;
  /** Khách đang gặp nguy hiểm → cần nhân viên gọi ngay */
  urgent?: string;
  /** Việc AI đang làm (vd: Đang tìm địa chỉ) */
  doing?: string;
  fields: Partial<Record<AiFieldKey, AiField>>;
  changes: AiOrderChange[];
  /** SINGLE: đơn lẻ · PACKAGE: đơn gói */
  flow: 'SINGLE' | 'PACKAGE';
  isTow: boolean;
  /** Kết quả tính tiền sau khi thu thập xong */
  quote?: AiQuote;
  /** Đã gửi báo giá cho khách, khách đã đồng ý hay chưa */
  quoteReply?: 'waiting' | 'accepted' | 'rejected' | 'noReply';
  /** Chuyển OSA theo luồng ngoại lệ (không đi hết kịch bản) */
  exception?: boolean;
  /** Đủ thông tin nhưng còn biển số cần nhân viên chọn → chọn xong mới chuyển Điều phối */
  dispatchAfterConflict?: boolean;
  /** Đơn tạo lúc AI đang tắt → AI không nhắn khách tin nào */
  aiOff?: boolean;
  /** Đơn đã qua bước Chờ xác nhận → AI không ghi vào đơn nữa */
  locked?: boolean;
};

let ai: Record<string, AiConversation> = {};
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useZaloAi = () => useSyncExternalStore(subscribe, () => ai);

/* ------------------------------------------------------------------ */
/* Bật / tắt Chat Bot AI                                               */
/* ------------------------------------------------------------------ */
export type AiSwitch = { enabled: boolean; changedAt?: string; changedBy?: string };
/** Công tắc chung. AI chỉ chạy khi cả công tắc chung và công tắc của tài khoản đều bật. */
let aiSwitch: AiSwitch = { enabled: true };
export const useAiSwitch = () => useSyncExternalStore(subscribe, () => aiSwitch);

const accountOf = (conversationId: string) => {
  const st = getZaloState();
  const accountId = st.conversations.find((c) => c.id === conversationId)?.accountId;
  return st.accounts.find((a) => a.id === accountId);
};
export const isAiOn = (conversationId: string) => aiSwitch.enabled && accountOf(conversationId)?.aiEnabled !== false;

/** Các hội thoại AI đang trả lời (của 1 tài khoản hoặc tất cả) */
export const runningAiOf = (all: Record<string, AiConversation>, accountId?: string) =>
  Object.values(all)
    .filter((c) => c.status === 'RUNNING' && (!accountId || accountOf(c.conversationId)?.id === accountId))
    .map((c) => c.conversationId);

/**
 * Bật/tắt AI chung hoặc theo tài khoản. Có hiệu lực với đơn tạo sau đó.
 * stopRunning: hội thoại AI đang trả lời dở cũng chuyển OSA ngay; không thì AI làm nốt.
 */
export const setAiEnabled = (enabled: boolean, accountId?: string, stopRunning = false) => {
  const log = { changedAt: nowDateTime(), changedBy: CURRENT_STAFF };
  if (accountId) updateAccount(accountId, { aiEnabled: enabled, aiChangedAt: log.changedAt, aiChangedBy: log.changedBy });
  else aiSwitch = { enabled, ...log };
  emit();
  if (!enabled && stopRunning) runningAiOf(ai, accountId).forEach((id) => escalateToOsa(id, `${CURRENT_STAFF} tắt AI`));
};

const patchAi = (id: string, patch: Partial<AiConversation>) => {
  if (!ai[id]) return;
  const toOsa = patch.status === 'WAITING_OSA' && ai[id].status !== 'WAITING_OSA';
  ai = { ...ai, [id]: { ...ai[id], ...patch } };
  if (toOsa) notifyOsaGroup(id);
  if (patch.status) updateConversation(id, { waitingOsa: patch.status === 'WAITING_OSA' });
  emit();
};
const setField = (id: string, key: AiFieldKey, field: AiField) => {
  if (ai[id]) patchAi(id, { fields: { ...ai[id].fields, [key]: field } });
};

let seq = 0;
const uid = (p: string) => `${p}-ai-${Date.now()}-${++seq}`;
const orderOf = (orderId: string) => DEMO_ORDERS.find((o) => o.orderId === orderId);

/* ------------------------------------------------------------------ */
/* Ghi vào đơn                                                         */
/* ------------------------------------------------------------------ */
const writeOrder = (orderId: string, field: AiFieldKey, value: string, coords?: string, km?: number) => {
  const o = orderOf(orderId);
  if (!o) return;
  if (field === 'location') {
    o.address = value;
    o.coords = coords;
  }
  if (field === 'towTo') {
    o.towTo = value === EMPTY ? undefined : value;
    o.towCoords = coords;
    o.towKm = km;
  }
  if (field === 'plate') o.vehicle = { ...o.vehicle, plate: value };
  if (field === 'description') o.description = value === EMPTY ? '' : value;
  o.updatedAt = nowDateTime();
  o.updatedBy = 'AI - Zalo';
};

const readOrder = (orderId: string, field: AiFieldKey) => {
  const o = orderOf(orderId);
  if (field === 'location') return o?.address ?? EMPTY;
  if (field === 'towTo') return o?.towTo ?? EMPTY;
  if (field === 'plate') return o?.vehicle.plate ?? EMPTY;
  if (field === 'description') return o?.description || EMPTY;
  return EMPTY;
};

const applyToOrder = (
  id: string,
  field: AiFieldKey,
  value: string,
  sourceMsgId?: string,
  extra?: { loc?: { lat: number; lng: number }; imageUrl?: string; km?: number; byStaff?: boolean },
) => {
  const c = ai[id];
  if (!c || (c.locked && !extra?.byStaff)) return;
  const oldValue = readOrder(c.orderId, field);
  const before = orderOf(c.orderId);
  const oldCoords = field === 'towTo' ? before?.towCoords : before?.coords;
  const newCoords = extra?.loc && `${extra.loc.lat}, ${extra.loc.lng}`;
  /* Mô tả nhân viên đã nhập thì giữ nguyên, AI chỉ ghi thêm bên dưới */
  const newValue = field === 'description' && oldValue !== EMPTY ? `${oldValue}\nKhách nhắn Zalo: ${value}` : value;
  writeOrder(c.orderId, field, newValue, newCoords, extra?.km);
  const change: AiOrderChange = {
    id: uid('chg'),
    field,
    oldValue,
    newValue,
    at: nowTime(),
    sourceMsgId,
    oldCoords,
    newCoords,
    imageUrl: extra?.imageUrl,
  };
  patchAi(id, {
    changes: [...c.changes, change],
    fields: { ...c.fields, [field]: { state: 'done', value, sourceMsgId } },
  });
};

/** Nhân viên hoàn tác 1 lần AI ghi vào đơn */
export const undoAiChange = (id: string, changeId: string) => {
  const c = ai[id];
  const ch = c?.changes.find((x) => x.id === changeId);
  if (!c || !ch || ch.undoneBy) return;
  writeOrder(c.orderId, ch.field, ch.oldValue, ch.oldCoords);
  const o = orderOf(c.orderId);
  if (o) o.updatedBy = CURRENT_STAFF;
  const fields = { ...c.fields };
  if (ch.oldValue === EMPTY) delete fields[ch.field];
  else fields[ch.field] = { state: 'done', value: ch.oldValue };
  patchAi(id, { fields, changes: c.changes.map((x) => (x.id === changeId ? { ...x, undoneBy: CURRENT_STAFF } : x)) });
};

/** Biển số AI đọc được khác biển số nhân viên đã nhập → nhân viên chọn */
export const resolveAiConflict = (id: string, field: AiFieldKey, useNew: boolean) => {
  const c = ai[id];
  const f = c?.fields[field];
  if (!c || f?.state !== 'conflict' || !f.value) return;
  if (useNew) applyToOrder(id, field, f.value, f.sourceMsgId, { byStaff: true });
  else setField(id, field, { state: 'done', value: readOrder(c.orderId, field) });
  if (ai[id].dispatchAfterConflict) dispatchOrder(id);
};

/* ------------------------------------------------------------------ */
/* Chuyển trạng thái đơn                                               */
/* ------------------------------------------------------------------ */
const setOrderStatus = (orderId: string, statusId: string, label: string, by: string) => {
  const o = orderOf(orderId);
  if (!o) return;
  o.portalStatusId = statusId;
  o.orderStatus = statusToDisplay(statusId, label);
  o.updatedAt = nowDateTime();
  o.updatedBy = by;
};

/** Đơn gói trong quyền lợi → chuyển thẳng sang Điều phối */
const dispatchOrder = (id: string) => {
  const c = ai[id];
  if (!c || c.locked) return;
  if (Object.values<AiField | undefined>(c.fields).some((f) => f?.state === 'conflict')) {
    patchAi(id, { status: 'HANDED_OVER', reason: 'Chọn đúng biển số để chuyển đơn sang Điều phối', dispatchAfterConflict: true });
    return;
  }
  setOrderStatus(c.orderId, 'WAITING_PROVIDER_ACCEPT', 'Điều phối (chờ NCC)', 'hệ thống');
  patchAi(id, { status: 'DISPATCHED', reason: undefined, doing: undefined, dispatchAfterConflict: undefined, locked: true });
};

/** OSA tiếp nhận: ai bấm trước thì nhận, thành chủ phiên */
export const acceptOrderByOsa = (id: string, staff = CURRENT_STAFF) => {
  const c = ai[id];
  if (!c || c.locked || (c.status !== 'WAITING_OSA' && c.status !== 'HANDED_OVER')) return;
  if (!takeSession(id, staff)) return;
  setOrderStatus(c.orderId, 'CONFIRMED', 'Đã xác nhận', staff);
  const order = orderOf(c.orderId);
  if (order) order.supporter = { ...order.supporter, name: staff };
  patchAi(id, { status: 'DONE', reason: `${staff} đã tiếp nhận đơn`, locked: true });
};

/* ------------------------------------------------------------------ */
/* Chạy kịch bản                                                       */
/* ------------------------------------------------------------------ */
type Step = { wait: number; who: 'ai' | 'customer' | 'system'; run: (id: string) => void };
type Runner = { steps: Step[]; index: number; timers: number[] };
const runners: Record<string, Runner> = {};

const clearTimers = (r: Runner) => {
  r.timers.forEach((t) => window.clearTimeout(t));
  r.timers = [];
};

const next = (id: string) => {
  const r = runners[id];
  if (!r) return;
  clearTimers(r);
  const step = r.steps[r.index];
  if (ai[id]?.status !== 'RUNNING') return;
  if (!step) {
    /* Hết bước mà vẫn đang chờ khách → quá hạn thì chuyển OSA, không để đơn treo */
    r.timers.push(window.setTimeout(() => handToOsa(id, NO_REPLY), SILENCE_MINUTES * 60_000));
    return;
  }
  if (step.who === 'customer') r.timers.push(window.setTimeout(() => setTyping(id, true), Math.max(0, step.wait - 1600)));
  r.timers.push(
    window.setTimeout(() => {
      if (ai[id]?.status !== 'RUNNING') return;
      if (!activeSessionOf(id)) {
        setTyping(id, false);
        patchAi(id, { status: 'PAUSED', doing: undefined, reason: 'Phiên đã kết thúc' });
        return;
      }
      if (step.who === 'customer') setTyping(id, false);
      r.index += 1;
      step.run(id);
      next(id);
    }, step.wait),
  );
};

const NO_REPLY = `Khách không trả lời sau ${SILENCE_MINUTES} phút`;

/** Thông tin còn thiếu của đơn */
export const aiMissingOf = (c: AiConversation) =>
  aiFieldsOf(c).filter((k) => !['done', 'conflict', 'skipped'].includes(c.fields[k]?.state ?? ''));

/** Cửa thoát của mọi ngoại lệ: dừng AI, giữ thông tin đã có, đánh dấu phần thiếu, chờ OSA tiếp nhận */
const handToOsa = (id: string, reason: string, patch: Partial<AiConversation> = {}) => {
  const c = ai[id];
  if (!c || c.locked) return;
  const r = runners[id];
  if (r) {
    clearTimers(r);
    r.index = r.steps.length;
  }
  setTyping(id, false);
  const fields = { ...c.fields };
  aiMissingOf(c).forEach((k) => {
    fields[k] = { ...fields[k], state: 'missing' };
  });
  patchAi(id, { status: 'WAITING_OSA', exception: true, reason, doing: undefined, dispatchAfterConflict: undefined, fields, ...patch });
};

/** Chuyển OSA được ở mọi bước, cho tới khi OSA đã nhận hoặc đơn đã sang Điều phối */
export const canEscalate = (c: AiConversation) => !c.locked && ['RUNNING', 'PAUSED', 'HANDED_OVER'].includes(c.status);

/** Nhân viên bấm Chuyển OSA */
export const escalateToOsa = (id: string, reason = `${CURRENT_STAFF} chuyển OSA`) => {
  const c = ai[id];
  if (!c || !canEscalate(c)) return;
  /* AI đang nói chuyện thì báo khách 1 câu; nhân viên đang tự chat thì không chen vào */
  const tell = c.status === 'RUNNING' && Boolean(activeSessionOf(id));
  handToOsa(id, reason);
  if (tell) say(id, { text: CALL_BACK });
};

/** Đơn chuyển OSA → báo 1 tin vào nhóm Điều phối cứu hộ */
const notifyOsaGroup = (id: string) => {
  const o = orderOf(ai[id].orderId);
  const group = getZaloState().conversations.find((c) => c.id === OSA_GROUP_ID);
  if (!o || !group) return;
  const text = osaAssignText(o);
  const acc = getZaloState().accounts.find((a) => a.id === group.accountId);
  const msgId = uid('m');
  const base = { time: nowTime(), date: nowDateTime().slice(0, 10) };
  addMessage({ ...base, msgId, conversationId: OSA_GROUP_ID, isSelf: true, senderName: acc?.displayName ?? 'VETC Cứu hộ', text, status: 'sending' });
  /* Có tin mới → nhóm lên đầu danh sách */
  const unread = isViewingConversation(OSA_GROUP_ID) ? 0 : group.unread + 1;
  setZaloState((prev) => ({
    ...prev,
    conversations: [{ ...group, lastMessageAt: nowTime(), unread }, ...prev.conversations.filter((c) => c.id !== OSA_GROUP_ID)],
  }));
  window.setTimeout(() => updateMessage(msgId, { status: 'sent' }), 500);
  /* Ghi lại trong chat của khách để nhân viên biết đã báo nhóm */
  addMessage({
    ...base,
    msgId: uid('sys'),
    conversationId: id,
    isSelf: true,
    senderName: 'Hệ thống',
    system: { kind: 'notice', orderId: o.orderId, by: 'hệ thống', reason: `Đã báo đơn vào nhóm ${group.name}` },
  });
};

/** Dừng AI (nhân viên bấm Dừng hoặc nhân viên tự nhắn cho khách) */
export const pauseAi = (id: string, reason: string) => {
  if (ai[id]?.status !== 'RUNNING') return;
  const r = runners[id];
  if (r) clearTimers(r);
  setTyping(id, false);
  patchAi(id, { status: 'PAUSED', reason, doing: undefined });
};

export const resumeAi = (id: string) => {
  if (ai[id]?.locked || ai[id]?.status !== 'PAUSED' || !activeSessionOf(id) || !isAiOn(id)) return;
  patchAi(id, { status: 'RUNNING', reason: undefined });
  next(id);
};

/** Nhân viên đã xác nhận / đổi trạng thái đơn → AI dừng hẳn, không ghi vào đơn nữa */
export const lockAiForOrder = (orderId: string) => {
  const c = Object.values<AiConversation>(ai).find((x) => x.orderId === orderId);
  if (!c || c.locked) return;
  pauseAi(c.conversationId, 'Đơn đã qua bước Chờ xác nhận');
  patchAi(c.conversationId, { locked: true });
};

const say = (id: string, partial: Partial<ZaloMessage>) => {
  const conv = getZaloState().conversations.find((c) => c.id === id);
  const acc = getZaloState().accounts.find((a) => a.id === conv?.accountId);
  const msgId = uid('m');
  addMessage({
    msgId,
    conversationId: id,
    isSelf: true,
    senderName: acc?.displayName ?? 'VETC Cứu hộ',
    sentByAi: true,
    time: nowTime(),
    date: nowDateTime().slice(0, 10),
    status: 'sending',
    ...partial,
  });
  updateConversation(id, { lastMessageAt: nowTime() });
  if (conv?.strangerBlocked) {
    window.setTimeout(() => updateMessage(msgId, { status: 'failed', error: 'Khách chặn tin nhắn từ người lạ' }), 700);
    return msgId;
  }
  window.setTimeout(() => updateMessage(msgId, { status: 'sent' }), 500);
  window.setTimeout(() => updateMessage(msgId, { status: 'seen' }), 1300);
  return msgId;
};

const hear = (id: string, partial: Partial<ZaloMessage>) => {
  const conv = getZaloState().conversations.find((c) => c.id === id);
  const msgId = uid('m');
  addMessage({
    msgId,
    conversationId: id,
    isSelf: false,
    senderName: conv?.name ?? '',
    time: nowTime(),
    date: nowDateTime().slice(0, 10),
    ...partial,
  });
  updateConversation(id, { lastMessageAt: nowTime(), unread: isViewingConversation(id) ? 0 : (conv?.unread ?? 0) + 1 });
  return msgId;
};

/** Khách gửi ảnh → AI kiểm tra → trả kết quả sau 1,8 giây */
const hearPhoto = (id: string, photo: { name: string; url: string }, result: ZaloPhotoCheck, onChecked?: (msgId: string) => void) => {
  const msgId = hear(id, { attachment: { kind: 'image', ...photo }, photoCheck: { status: 'checking' } });
  window.setTimeout(() => {
    /* Tình huống đã chạy lại từ đầu → bỏ kết quả của lần chạy cũ */
    if (!getZaloState().messages.some((m) => m.msgId === msgId)) return;
    updateMessage(msgId, { photoCheck: result });
    onChecked?.(msgId);
  }, 1800);
  return msgId;
};

const aiSay = (wait: number, text: string, extra?: (id: string) => void, partial?: Partial<ZaloMessage>): Step => ({
  wait,
  who: 'ai',
  run: (id) => {
    patchAi(id, { doing: undefined });
    say(id, { text, ...partial });
    extra?.(id);
  },
});
const custSay = (wait: number, partial: Partial<ZaloMessage>, extra?: (id: string, msgId: string) => void): Step => ({
  wait,
  who: 'customer',
  run: (id) => {
    const msgId = hear(id, partial);
    extra?.(id, msgId);
  },
});
const sys = (wait: number, run: (id: string) => void): Step => ({ wait, who: 'system', run });
const asking = (...keys: AiFieldKey[]) => (id: string) => {
  if (ai[id]) patchAi(id, { fields: { ...ai[id].fields, ...Object.fromEntries(keys.map((k) => [k, { state: 'asking' }])) } });
};

/** Khách trả lời nhưng chưa dùng được → hỏi lại; đủ MAX_ASK lần → chuyển OSA */
const askFailed = (key: AiFieldKey) => (id: string) => {
  const c = ai[id];
  if (!c) return;
  const tries = c.fields[key]?.tries ?? 1;
  if (tries < MAX_ASK) {
    setField(id, key, { state: 'asking', tries: tries + 1 });
    return;
  }
  setField(id, key, { state: 'missing', value: `Đã hỏi ${MAX_ASK} lần` });
  runners[id]?.steps.push(
    aiSay(1500, CALL_BACK, (cid) => handToOsa(cid, `Đã hỏi ${AI_FIELD_LABEL[key].toLowerCase()} ${MAX_ASK} lần không được`)),
  );
};

const CALL_BACK = 'Em ghi nhận rồi ạ. Bên em sẽ gọi cho anh/chị để hỗ trợ tiếp, anh/chị để ý điện thoại giúp em nhé.';

const ASK_LOCATION =
  'Anh/chị gửi giúp em vị trí hiện tại nhé: trong khung chat này, chọn thêm tiện ích (dấu ⋯ hoặc +) → Vị trí → gửi Vị trí hiện tại.\nAnh/chị gửi khi đang đứng gần xe giúp em ạ.';
const ASK_PHOTOS =
  'Anh/chị chụp giúp em 2 ảnh hiện trường:\n1. Toàn cảnh xe và xung quanh, thấy rõ biển số\n2. Cận cảnh chỗ bị hỏng\nChỉ chụp khi thấy an toàn, không đứng dưới lòng đường ạ.';

/* ------------------------------------------------------------------ */
/* Tình huống demo                                                     */
/* ------------------------------------------------------------------ */
export type AiScenarioKey = 'single' | 'pkgOnsite' | 'pkgTowIn' | 'pkgTowOver' | 'quoteReject' | 'quoteSilent' | 'retry3' | 'missingInfo' | 'noReply' | 'danger' | 'blocked';

export const AI_SCENARIO_GROUPS = ['AI làm từ đầu đến cuối', 'Chuyển OSA'] as const;

export type AiScenario = {
  key: AiScenarioKey;
  group: (typeof AI_SCENARIO_GROUPS)[number];
  title: string;
  hint: string;
  customer: { name: string; phone: string; avatarUrl: string };
  vehicle: { plate: string; model: string; brand: string; line: string; vin: string; payload: string; seats: string };
  /** Gói cứu hộ đang có của khách */
  packageName: string;
  service: string;
  /** Mô tả nhân viên ghi khi nghe khách gọi tới */
  description: string;
  strangerBlocked?: boolean;
  /** Khách trả lời báo giá thế nào (mặc định: đồng ý) */
  onQuote?: 'accept' | 'reject' | 'silent';
  steps: Step[];
};

const greet = (service: string): Step[] => [
  sys(1200, (id) => patchAi(id, { doing: 'Đã tìm thấy khách trên Zalo, đang gửi lời chào' })),
  {
    wait: 900,
    who: 'ai',
    run: (id) => {
      patchAi(id, { doing: undefined });
      say(id, {
        text: `VETC Cứu hộ xin chào anh/chị. Em đã nhận được yêu cầu cứu hộ ${ai[id].orderId} (${service.replace(/ \(.*\)$/, '')}) của mình rồi ạ.\nEm xin hỏi vài thông tin để xe cứu hộ đến đúng chỗ. Anh/chị cần trao đổi qua điện thoại thì nhắn "gọi lại" giúp em ạ.`,
      });
    },
  },
  aiSay(1500, 'Trước hết, mọi người trên xe có an toàn không ạ? Xe đang ở đường thường, cao tốc hay chỗ ngập nước?', asking('safety')),
];

const SAFE_TIPS =
  'Trong lúc chờ, anh/chị giúp em:\n- Bật đèn cảnh báo nguy hiểm\n- Đặt tam giác phản quang phía sau xe nếu có\n- Đứng trong lề đường, không đứng trước hoặc sau xe';

/** Khách im lặng (demo rút ngắn SILENCE_MINUTES phút còn 8 giây) */
const silent = (then: (id: string) => void): Step => sys(8000, then);

/** Khách nói không cung cấp được → không hỏi thêm thông tin này */
const giveUp = (id: string, value: string, ...keys: AiFieldKey[]) => keys.forEach((k) => setField(id, k, { state: 'missing', value }));

/** Thu thập xong → tách luồng theo loại đơn. Các bước sau được nối vào kịch bản đang chạy. */
const settle: Step = {
  wait: 1200,
  who: 'system',
  run: (id) => {
    const c = ai[id];
    const order = c && orderOf(c.orderId);
    const r = runners[id];
    if (!c || !order || !r) return;
    /* Thiếu thông tin → không báo giá, không tự điều phối */
    if (aiMissingOf(c).length) {
      say(id, { text: CALL_BACK });
      handToOsa(id, 'Khách không cung cấp đủ thông tin');
      return;
    }
    const quote = computeAiQuote(order);
    patchAi(id, { quote, doing: quote.kind === 'COVERED' ? 'Đang chuyển Điều phối' : 'Đang tính chi phí theo bảng giá' });

    if (quote.kind === 'COVERED') {
      r.steps.push(
        aiSay(1500, 'Em đã nhận đủ thông tin rồi ạ. Bên em đang điều xe cứu hộ đến chỗ anh/chị ạ.'),
        sys(900, dispatchOrder),
      );
      return;
    }
    if (quote.kind === 'NO_PRICE') {
      r.steps.push(
        aiSay(1500, 'Em đã nhận đủ thông tin rồi ạ. Bên em sẽ liên hệ báo chi phí cho anh/chị ngay.', (cid) =>
          patchAi(cid, { status: 'WAITING_OSA', reason: quote.note }),
        ),
      );
      return;
    }
    const money = `${quote.amount.toLocaleString('en-US')} đ`;
    const text =
      quote.kind === 'SINGLE'
        ? `Em đã nhận đủ thông tin. Em gửi anh/chị báo giá theo bảng giá của VETC:\n- ${quote.service}${quote.km ? ` ${quote.km} km` : ''}: ${money}\nAnh/chị đồng ý thì nhắn lại giúp em nhé.`
        : `Em đã nhận đủ thông tin. Gói cứu hộ của anh/chị hỗ trợ kéo xe tối đa ${quote.coverageKm} km, lần này kéo ${quote.km} km nên vượt ${quote.overKm} km.\n- Phần vượt cần thanh toán: ${money}, theo bảng giá của VETC\nAnh/chị đồng ý thì nhắn lại giúp em nhé.`;
    r.steps.push(aiSay(2000, text, (cid) => patchAi(cid, { quoteReply: 'waiting' })));
    const onQuote = AI_SCENARIOS.find((x) => `cv-ai-${x.key}` === id)?.onQuote ?? 'accept';
    if (onQuote === 'reject') {
      r.steps.push(
        custSay(3800, { text: 'Giá này hơi cao, anh chưa đồng ý đâu' }),
        aiSay(1500, 'Em ghi nhận ạ. Bên em sẽ gọi lại trao đổi thêm với anh/chị ngay.', (cid) =>
          handToOsa(cid, `Khách không đồng ý mức ${money}`, { quoteReply: 'rejected' }),
        ),
      );
      return;
    }
    if (onQuote === 'silent') {
      r.steps.push(silent((cid) => handToOsa(cid, `Khách không trả lời mức ${money}`, { quoteReply: 'noReply' })));
      return;
    }
    r.steps.push(
      custSay(3800, { text: 'Ok em, làm giúp nhé' }, (cid) => patchAi(cid, { quoteReply: 'accepted' })),
      aiSay(1500, 'Em cảm ơn anh/chị. Bên em sẽ tiếp nhận đơn và liên hệ lại ngay ạ.', (cid) => patchAi(cid, { status: 'WAITING_OSA', reason: undefined })),
    );
  },
};

type Place = { lat: number; lng: number; address: string };

/** Kịch bản thu thập chung cho cả 2 loại đơn: an toàn → vị trí → (điểm kéo về) → ảnh hiện trường */
const collect = (o: {
  service: string;
  safetyReply: string;
  incident: string;
  location: Place;
  tow?: Place & { km: number; reply: string };
  overview: { name: string; url: string };
  overviewDetail: string;
  damage: { name: string; url: string };
  damageDetail: string;
  blurry?: { name: string; url: string };
}): Step[] => [
  ...greet(o.service),
  custSay(3600, { text: o.safetyReply }, (id, msgId) => {
    setField(id, 'safety', { state: 'done', value: 'An toàn, đường thường', sourceMsgId: msgId });
    applyToOrder(id, 'description', o.incident, msgId);
  }),
  aiSay(1600, SAFE_TIPS),
  aiSay(1500, ASK_LOCATION, asking('location')),
  custSay(4000, { location: o.location }, (id, msgId) => applyToOrder(id, 'location', o.location.address, msgId, { loc: o.location })),
  aiSay(1700, `Em đã ghi nhận xe đang ở ${o.location.address}. Nếu chưa đúng, anh/chị nhắn lại giúp em ạ.`),
  ...(o.tow
    ? [
        aiSay(1400, 'Anh/chị muốn kéo xe về đâu ạ? Anh/chị nhắn tên xưởng hoặc địa chỉ giúp em.', asking('towTo')),
        custSay(3600, { text: o.tow.reply }, (id) => patchAi(id, { doing: 'Đang tìm điểm kéo về' })),
        aiSay(2400, 'Em tìm được địa điểm này. Đúng chỗ anh/chị muốn kéo xe về chưa ạ?', undefined, { location: o.tow }),
        custSay(3000, { text: 'Đúng rồi em' }, (id, msgId) => applyToOrder(id, 'towTo', o.tow!.address, msgId, { loc: o.tow, km: o.tow!.km })),
      ]
    : []),
  aiSay(1600, ASK_PHOTOS, asking('photoOverview', 'photoDamage')),
  {
    wait: 4200,
    who: 'customer',
    run: (id) =>
      void hearPhoto(id, o.overview, { status: 'pass', label: 'Toàn cảnh', detail: o.overviewDetail }, (msgId) =>
        applyToOrder(id, 'photoOverview', '1 ảnh', msgId, { imageUrl: o.overview.url }),
      ),
  },
  ...(o.blurry
    ? [
        {
          wait: 2600,
          who: 'customer',
          run: (id) => void hearPhoto(id, o.blurry!, { status: 'retake', label: 'Vị trí hỏng', detail: 'Ảnh mờ, không thấy rõ chỗ hỏng' }),
        } as Step,
        aiSay(3000, 'Em nhận được ảnh rồi ạ. Ảnh chỗ hỏng hơi mờ, anh/chị giữ chắc máy và chụp lại giúp em 1 ảnh nữa nhé.'),
      ]
    : []),
  {
    wait: o.blurry ? 4000 : 2600,
    who: 'customer',
    run: (id) =>
      void hearPhoto(id, o.damage, { status: 'pass', label: 'Tình trạng sự cố', detail: o.damageDetail }, (msgId) =>
        applyToOrder(id, 'photoDamage', '1 ảnh', msgId, { imageUrl: o.damage.url }),
      ),
  },
  sys(1800, () => undefined),
  settle,
];

const LOC_A = { lat: 21.0287, lng: 105.7781, address: '68 Phạm Hùng, Mỹ Đình, Nam Từ Liêm, Hà Nội' };
const TOW_IN = { lat: 21.0416, lng: 105.8973, address: 'Carpla Service Long Biên, Nguyễn Văn Linh, Long Biên, Hà Nội' };
const TOW_OVER = { lat: 20.45, lng: 106.34, address: 'Carpla Service Thái Bình, Lý Bôn, TP. Thái Bình' };
const LOC_B1 = { lat: 21.0009, lng: 105.8164, address: 'Cây xăng Nguyễn Trãi, Thượng Đình, Thanh Xuân, Hà Nội' };
const LOC_B2 = { lat: 21.0031, lng: 105.8157, address: 'Cổng Royal City, 72A Nguyễn Trãi, Thanh Xuân, Hà Nội' };
const LOC_C = { lat: 20.8952, lng: 105.8637, address: 'Cao tốc Pháp Vân - Cầu Giẽ, chiều đi Ninh Bình, Thường Tín, Hà Nội' };

export const AI_SCENARIOS: AiScenario[] = [
  {
    key: 'single',
    group: 'Chuyển OSA',
    title: 'Đơn lẻ: khách đồng ý báo giá',
    hint: 'Kích bình ắc quy 450,000 đ → OSA tiếp nhận',
    customer: { name: 'Lương Thu Phương', phone: '0918220102', avatarUrl: 'https://randomuser.me/api/portraits/women/44.jpg' },
    vehicle: { plate: '30G-888.12', model: 'Kia Seltos', brand: 'Kia', line: 'Seltos', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    description: 'Khách báo xe không nổ máy',
    service: 'Kích bình ắc quy',
    steps: [
      ...greet('Kích bình ắc quy'),
      custSay(3600, { text: 'Chị vẫn ổn, xe đề không nổ, đang đỗ trên đường thường' }, (id, msgId) => {
        setField(id, 'safety', { state: 'done', value: 'An toàn, đường thường', sourceMsgId: msgId });
        applyToOrder(id, 'description', 'Đề không nổ, nghi hết điện ắc quy', msgId);
      }),
      aiSay(1600, SAFE_TIPS),
      aiSay(1500, ASK_LOCATION, asking('location')),
      custSay(4000, { text: 'Chị ở gần cây xăng Nguyễn Trãi, đối diện Royal City ấy' }, (id) => patchAi(id, { doing: 'Đang tìm địa chỉ khách mô tả' })),
      aiSay(2600, 'Em tìm được địa điểm này. Có đúng chỗ xe đang đỗ không ạ?', undefined, { location: LOC_B1 }),
      custSay(3800, { text: 'Không em, xe chị ở bên này đường, ngay cổng Royal City' }, (id) => patchAi(id, { doing: 'Đang tìm lại địa chỉ' })),
      aiSay(2600, 'Em tìm lại được địa điểm này. Đúng chỗ xe đang đỗ chưa ạ?', undefined, { location: LOC_B2 }),
      custSay(3400, { text: 'Đúng rồi em' }, (id, msgId) => applyToOrder(id, 'location', LOC_B2.address, msgId, { loc: LOC_B2 })),
      aiSay(1600, `Em đã ghi nhận xe đang ở ${LOC_B2.address} ạ.`),
      aiSay(1500, ASK_PHOTOS, asking('photoOverview', 'photoDamage')),
      {
        wait: 4200,
        who: 'customer',
        run: (id) =>
          void hearPhoto(
            id,
            DEMO_PHOTOS.overviewB,
            { status: 'staff', label: 'Toàn cảnh', detail: 'Ảnh rõ. Biển số trong ảnh 30G-886.12 khác biển số trên đơn 30G-888.12' },
            (msgId) => {
              applyToOrder(id, 'photoOverview', '1 ảnh', msgId, { imageUrl: DEMO_PHOTOS.overviewB.url });
              setField(id, 'plate', { state: 'conflict', value: '30G-886.12', sourceMsgId: msgId });
            },
          ),
      },
      {
        wait: 2600,
        who: 'customer',
        run: (id) =>
          void hearPhoto(id, DEMO_PHOTOS.dashboard, { status: 'pass', label: 'Tình trạng sự cố', detail: 'Rõ nét, thấy đèn báo ắc quy' }, (msgId) =>
            applyToOrder(id, 'photoDamage', '1 ảnh', msgId, { imageUrl: DEMO_PHOTOS.dashboard.url }),
          ),
      },
      sys(1800, () => undefined),
      settle,
    ],
  },
  {
    key: 'quoteReject',
    group: 'Chuyển OSA',
    title: 'Khách không đồng ý báo giá',
    hint: 'Chuyển OSA luôn, AI không mặc cả',
    customer: { name: 'Hoàng Đức Thịnh', phone: '0918220107', avatarUrl: 'https://randomuser.me/api/portraits/men/22.jpg' },
    vehicle: { plate: '30F-771.25', model: 'Hyundai Accent', brand: 'Hyundai', line: 'Accent', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    service: 'Kích bình ắc quy',
    description: 'Khách báo xe không nổ máy',
    onQuote: 'reject',
    steps: collect({
      service: 'Kích bình ắc quy',
      safetyReply: 'Anh ổn, xe đề không nổ, đang đỗ sát lề',
      incident: 'Đề không nổ, nghi hết điện ắc quy',
      location: LOC_A,
      overview: DEMO_PHOTOS.overviewE,
      overviewDetail: 'Thấy cả xe, biển số 30F-771.25 khớp với đơn',
      damage: DEMO_PHOTOS.dashboard,
      damageDetail: 'Rõ nét, thấy đèn báo ắc quy',
    }),
  },
  {
    key: 'quoteSilent',
    group: 'Chuyển OSA',
    title: 'Khách không trả lời báo giá',
    hint: 'Quá 5 phút thì chuyển OSA (demo 8 giây)',
    customer: { name: 'Bùi Văn Sơn', phone: '0918220108', avatarUrl: 'https://randomuser.me/api/portraits/men/64.jpg' },
    vehicle: { plate: '29D-905.47', model: 'Mitsubishi Xpander', brand: 'Mitsubishi', line: 'Xpander', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    service: 'Kích bình ắc quy',
    description: 'Khách báo xe không nổ máy',
    onQuote: 'silent',
    steps: collect({
      service: 'Kích bình ắc quy',
      safetyReply: 'Anh ổn, xe đề không nổ, đang đỗ sát lề',
      incident: 'Đề không nổ, nghi hết điện ắc quy',
      location: LOC_A,
      overview: DEMO_PHOTOS.overviewF,
      overviewDetail: 'Thấy cả xe, biển số 29D-905.47 khớp với đơn',
      damage: DEMO_PHOTOS.dashboard,
      damageDetail: 'Rõ nét, thấy đèn báo ắc quy',
    }),
  },
  {
    key: 'pkgOnsite',
    group: 'AI làm từ đầu đến cuối',
    title: 'Đơn gói: thay lốp',
    hint: 'Lấy vị trí và ảnh, trong quyền lợi → tự chuyển Điều phối',
    customer: { name: 'Nguyễn Hoàng Long', phone: '0918220100', avatarUrl: 'https://randomuser.me/api/portraits/men/36.jpg' },
    vehicle: { plate: '30H-268.19', model: 'Mazda CX-5', brand: 'Mazda', line: 'CX-5', vin: 'RN2KF5A7XJM018226', payload: '0.5', seats: '5' },
    packageName: 'Gói cơ bản 10 dịch vụ',
    service: 'Thay lốp dự phòng',
    description: 'Khách gọi tổng đài báo nổ lốp, chưa rõ vị trí xe',
    steps: collect({
      service: 'Thay lốp dự phòng',
      safetyReply: 'Mọi người ổn em ơi. Xe nổ lốp sau, anh tấp vào lề đường rồi',
      incident: 'Nổ lốp sau, xe đỗ sát lề',
      location: LOC_A,
      overview: DEMO_PHOTOS.overviewA,
      overviewDetail: 'Thấy cả xe, biển số 30H-268.19 khớp với đơn',
      blurry: DEMO_PHOTOS.damageBlurry,
      damage: DEMO_PHOTOS.damageClear,
      damageDetail: 'Rõ nét, khớp mô tả nổ lốp',
    }),
  },
  {
    key: 'pkgTowIn',
    group: 'AI làm từ đầu đến cuối',
    title: 'Đơn gói: kéo xe 18 km',
    hint: 'Hỏi thêm điểm kéo về, trong quyền lợi → tự chuyển Điều phối',
    customer: { name: 'Đặng Minh Châu', phone: '0918220105', avatarUrl: 'https://randomuser.me/api/portraits/women/68.jpg' },
    vehicle: { plate: '30K-512.36', model: 'Honda City', brand: 'Honda', line: 'City', vin: 'RLHGM6660NY012345', payload: '0.5', seats: '5' },
    packageName: 'Gói cơ bản 10 dịch vụ',
    service: 'Cứu hộ kéo xe (Towing)',
    description: 'Khách gọi tổng đài báo xe chết máy, cần kéo về xưởng',
    steps: collect({
      service: 'Cứu hộ kéo xe (Towing)',
      safetyReply: 'Chị ổn em ạ, xe chết máy không nổ lại được, đang đỗ sát lề',
      incident: 'Chết máy, không nổ lại được',
      location: LOC_A,
      tow: { ...TOW_IN, km: 18, reply: 'Kéo về Carpla Service Long Biên giúp chị' },
      overview: DEMO_PHOTOS.overviewC,
      overviewDetail: 'Thấy cả xe, biển số 30K-512.36 khớp với đơn',
      damage: DEMO_PHOTOS.dashboard,
      damageDetail: 'Rõ nét, thấy đèn cảnh báo trên táp-lô',
    }),
  },
  {
    key: 'pkgTowOver',
    group: 'Chuyển OSA',
    title: 'Đơn gói: kéo xe 118 km, vượt quyền lợi',
    hint: 'Báo phần vượt cần thanh toán → OSA tiếp nhận',
    customer: { name: 'Phạm Quốc Bảo', phone: '0918220106', avatarUrl: 'https://randomuser.me/api/portraits/men/41.jpg' },
    vehicle: { plate: '17A-336.80', model: 'Toyota Vios', brand: 'Toyota', line: 'Vios', vin: 'RL4BU9HE5P1234567', payload: '0.5', seats: '5' },
    packageName: 'Gói cơ bản 10 dịch vụ',
    service: 'Cứu hộ kéo xe (Towing)',
    description: 'Khách gọi tổng đài báo xe chết máy, muốn kéo về Thái Bình',
    steps: collect({
      service: 'Cứu hộ kéo xe (Towing)',
      safetyReply: 'Anh ổn, xe chết máy không nổ lại được, đang đỗ sát lề',
      incident: 'Chết máy, không nổ lại được',
      location: LOC_A,
      tow: { ...TOW_OVER, km: 118, reply: 'Kéo về Carpla Service Thái Bình giúp anh' },
      overview: DEMO_PHOTOS.overviewD,
      overviewDetail: 'Thấy cả xe, biển số 17A-336.80 khớp với đơn',
      damage: DEMO_PHOTOS.dashboard,
      damageDetail: 'Rõ nét, thấy đèn cảnh báo trên táp-lô',
    }),
  },
  {
    key: 'retry3',
    group: 'Chuyển OSA',
    title: 'Hỏi vị trí 3 lần không được',
    hint: 'Khách có trả lời nhưng không tìm ra vị trí → chuyển OSA',
    customer: { name: 'Lý Văn Tám', phone: '0918220111', avatarUrl: 'https://randomuser.me/api/portraits/men/75.jpg' },
    vehicle: { plate: '89A-204.17', model: 'Ford Ranger', brand: 'Ford', line: 'Ranger', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    service: 'Kích bình ắc quy',
    description: 'Khách báo xe không nổ máy',
    steps: [
      ...greet('Kích bình ắc quy'),
      custSay(3400, { text: 'Chú ổn, xe đề không nổ, đỗ sát lề rồi' }, (id, msgId) => {
        setField(id, 'safety', { state: 'done', value: 'An toàn, đường thường', sourceMsgId: msgId });
        applyToOrder(id, 'description', 'Đề không nổ', msgId);
      }),
      aiSay(1500, SAFE_TIPS),
      aiSay(1500, ASK_LOCATION, asking('location')),
      custSay(3800, { text: 'Chú không biết gửi vị trí. Chú ở gần cây xăng trên quốc lộ 5 ấy' }, askFailed('location')),
      aiSay(2200, 'Trên quốc lộ 5 có nhiều cây xăng nên em chưa tìm được đúng chỗ. Anh/chị cho em xin tên cây xăng, hoặc tên cửa hàng gần đó với ạ.'),
      custSay(3800, { text: 'Cây xăng đi qua rồi, giờ quanh đây toàn đồng, không có cửa hàng nào' }, askFailed('location')),
      aiSay(2200, 'Anh/chị nhìn giúp em cột cây số hoặc biển chỉ đường gần nhất ghi gì ạ? Anh/chị chụp gửi em cũng được.'),
      custSay(3800, { text: 'Tối quá chú không nhìn thấy gì đâu cháu ơi' }, askFailed('location')),
    ],
  },
  {
    key: 'missingInfo',
    group: 'Chuyển OSA',
    title: 'Khách không cung cấp đủ thông tin',
    hint: 'Có vị trí, không chụp được ảnh → chuyển OSA kèm phần còn thiếu',
    customer: { name: 'Đinh Thị Lụa', phone: '0918220109', avatarUrl: 'https://randomuser.me/api/portraits/women/79.jpg' },
    vehicle: { plate: '30E-448.03', model: 'Kia Morning', brand: 'Kia', line: 'Morning', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    service: 'Kích bình ắc quy',
    description: 'Khách báo xe không nổ máy',
    steps: [
      ...greet('Kích bình ắc quy'),
      custSay(3400, { text: 'Cô ổn cháu ạ, xe tự nhiên không nổ máy được' }, (id, msgId) => {
        setField(id, 'safety', { state: 'done', value: 'An toàn', sourceMsgId: msgId });
        applyToOrder(id, 'description', 'Xe không nổ máy', msgId);
      }),
      aiSay(1500, SAFE_TIPS),
      aiSay(1500, ASK_LOCATION, asking('location')),
      custSay(3600, { location: LOC_A }, (id, msgId) => applyToOrder(id, 'location', LOC_A.address, msgId, { loc: LOC_A })),
      aiSay(1700, `Em đã ghi nhận xe đang ở ${LOC_A.address}. Nếu chưa đúng, anh/chị nhắn lại giúp em ạ.`),
      aiSay(1600, ASK_PHOTOS, asking('photoOverview', 'photoDamage')),
      custSay(3600, { text: 'Máy cô sắp hết pin rồi, không chụp được' }, (id) =>
        giveUp(id, 'Điện thoại khách sắp hết pin', 'photoOverview', 'photoDamage'),
      ),
      settle,
    ],
  },
  {
    key: 'noReply',
    group: 'Chuyển OSA',
    title: 'Khách không trả lời tin nào',
    hint: 'Quá 5 phút thì chuyển OSA (demo 8 giây)',
    customer: { name: 'Cao Xuân Phúc', phone: '0918220110', avatarUrl: 'https://randomuser.me/api/portraits/men/83.jpg' },
    vehicle: { plate: '30L-120.58', model: 'Toyota Corolla', brand: 'Toyota', line: 'Corolla', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    service: 'Kích bình ắc quy',
    description: 'Khách báo xe không nổ máy',
    steps: [...greet('Kích bình ắc quy'), silent((id) => handToOsa(id, NO_REPLY))],
  },
  {
    key: 'danger',
    group: 'Chuyển OSA',
    title: 'Khách ở chỗ nguy hiểm',
    hint: 'Dừng trên cao tốc: hướng dẫn an toàn, chuyển OSA gọi ngay',
    customer: { name: 'Vũ Đình Khải', phone: '0918220103', avatarUrl: 'https://randomuser.me/api/portraits/men/75.jpg' },
    vehicle: { plate: EMPTY, model: 'Ford Ranger', brand: 'Ford', line: 'Ranger', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    description: 'Khách báo xe chết máy',
    service: 'Cứu hộ kéo xe (Towing)',
    steps: [
      ...greet('Cứu hộ kéo xe'),
      custSay(3600, { text: 'Xe anh chết máy trên cao tốc Pháp Vân, đang nằm ở làn khẩn cấp, xe tải chạy sát quá' }, (id, msgId) => {
        applyToOrder(id, 'description', 'Chết máy trên cao tốc, dừng ở làn khẩn cấp', msgId);
        const o = orderOf(ai[id].orderId);
        if (o) o.locationType = 'Cao tốc';
        const c = ai[id];
        patchAi(id, {
          urgent: 'Khách đang dừng xe trên cao tốc. Gọi cho khách ngay.',
          fields: {
            ...c.fields,
            description: { state: 'done', value: 'Chết máy trên cao tốc, dừng ở làn khẩn cấp', sourceMsgId: msgId },
            safety: { state: 'done', value: 'Nguy hiểm: cao tốc, làn khẩn cấp', sourceMsgId: msgId },
            photoOverview: { state: 'skipped', value: 'Bỏ qua vì không an toàn' },
            photoDamage: { state: 'skipped', value: 'Bỏ qua vì không an toàn' },
            plate: { state: 'skipped', value: 'Nhân viên hỏi khi gọi' },
          },
        });
      }),
      aiSay(
        1200,
        'Anh/chị ưu tiên an toàn trước ạ:\n- Bật đèn cảnh báo nguy hiểm\n- Mọi người ra khỏi xe ở phía lề, đứng ngoài hộ lan\n- Không đứng trước hoặc sau xe, không tự sửa xe\nBên em sẽ gọi cho anh/chị ngay ạ.',
      ),
      aiSay(1500, 'Khi đã đứng ở chỗ an toàn, anh/chị gửi giúp em Vị trí hiện tại trên Zalo. Anh/chị không cần chụp ảnh ạ.', asking('location')),
      custSay(4200, { location: LOC_C }, (id, msgId) => applyToOrder(id, 'location', LOC_C.address, msgId, { loc: LOC_C })),
      aiSay(1500, 'Em đã nhận được vị trí rồi ạ. Bên em đang gọi cho anh/chị, anh/chị để ý điện thoại giúp em.', (id) =>
        handToOsa(id, 'Khách ở chỗ nguy hiểm'),
      ),
    ],
  },
  {
    key: 'blocked',
    group: 'Chuyển OSA',
    title: 'Không nhắn được cho khách',
    hint: 'Khách chặn tin người lạ → chuyển OSA gọi điện',
    customer: { name: 'Tạ Quỳnh Mai', phone: '0918220104', avatarUrl: 'https://randomuser.me/api/portraits/women/65.jpg' },
    vehicle: { plate: EMPTY, model: 'Toyota Vios', brand: 'Toyota', line: 'Vios', vin: '', payload: '', seats: '5' },
    packageName: 'Không có',
    description: 'Khách để quên chìa khóa trong xe',
    service: 'Mở khóa xe (Locksmith)',
    strangerBlocked: true,
    steps: [
      greet('Mở khóa xe')[0],
      greet('Mở khóa xe')[1],
      sys(1300, (id) => handToOsa(id, 'Không gửi được tin cho khách, cần gọi điện')),
    ],
  },
];

const digits = (v: string) => v.replace(/\W/g, '').toUpperCase();

/** Khách hàng demo theo SĐT hoặc biển số */
export const findDemoCustomer = (query: string) =>
  AI_SCENARIOS.find((x) => digits(x.customer.phone) === digits(query) || (x.vehicle.plate !== EMPTY && digits(x.vehicle.plate) === digits(query)));

/** Đơn AI không nhắn được cho khách → lý do, hiện trên chi tiết đơn */
let orderNotices: Record<string, string> = {};
export const useAiOrderNotice = (orderId: string) => useSyncExternalStore(subscribe, () => orderNotices[orderId]);

/** AI của đơn (nếu có) */
export const useAiOfOrder = (orderId: string) => {
  const all = useZaloAi();
  return Object.values<AiConversation>(all).find((x) => x.orderId === orderId);
};

const runFor = (id: string, order: DemoOrderRow, steps: Step[]) => {
  if (runners[id]) clearTimers(runners[id]);
  ai = {
    ...ai,
    [id]: {
      conversationId: id,
      orderId: order.orderId,
      status: 'RUNNING',
      doing: 'Đang tìm khách trên Zalo',
      flow: order.packageUsage ? 'PACKAGE' : 'SINGLE',
      isTow: isTowService(order.mainService),
      fields: {
        ...(order.vehicle.plate !== EMPTY ? { plate: { state: 'done', value: order.vehicle.plate } as AiField } : {}),
        ...(order.address !== EMPTY ? { location: { state: 'done', value: order.address } as AiField } : {}),
      },
      changes: [],
    },
  };
  emit();
  /* Sao chép vì bước tách luồng nối thêm các bước vào cuối */
  runners[id] = { steps: [...steps], index: 0, timers: [] };
  if (!isAiOn(id)) {
    /* AI đang tắt → không nhắn khách, đơn sang thẳng OSA để không bị treo */
    handToOsa(id, 'AI đang tắt', { aiOff: true, fields: ai[id].fields });
    return;
  }
  next(id);
};

const openSystemSession = (id: string, orderId: string, fromApp = false) => {
  /* Hệ thống mở phiên; người tạo đơn là chủ phiên. Đơn khách tự đặt trên app → chưa có chủ, chờ OSA tiếp nhận */
  const session = startOrderSession(id, orderId, 'hệ thống');
  if (fromApp) return;
  setZaloState((prev) => ({
    ...prev,
    members: [
      ...prev.members,
      { sessionKey: sessionKeyOf(session), staff: CURRENT_STAFF, permission: 'CHAT', isOwner: true, addedBy: 'hệ thống', addedAt: nowDateTime() },
    ],
  }));
};

/** Đơn đã tạo xong → từ đơn tìm khách trên Zalo, mở phiên, AI nhắn khách */
const startAiForOrder = (order: DemoOrderRow, fromApp = false) => {
  const { phone, name } = order.customer;
  const sc = findDemoCustomer(phone);

  if (!sc) {
    /* Khách ngoài kịch bản demo: AI chào, hỏi câu đầu rồi chờ khách */
    const accountId = defaultAccountIdForStaff();
    const error = !phone
      ? 'Đơn chưa có SĐT khách nên AI chưa nhắn Zalo'
      : !accountId
        ? 'Chưa có tài khoản Zalo nào đang kết nối, AI chưa nhắn khách'
        : phone.endsWith('000')
          ? 'Không tìm thấy Zalo của khách. Gọi điện để lấy thông tin.'
          : undefined;
    if (error || !accountId) {
      orderNotices = { ...orderNotices, [order.orderId]: error ?? '' };
      emit();
      return;
    }
    const current = activeSessionOfPhone(phone);
    if (current) {
      const r = tryStartOrderSession(current.conversationId, order.orderId, CURRENT_STAFF);
      if (!r.error) requestOpenWidget(current.conversationId);
      orderNotices = { ...orderNotices, [order.orderId]: r.error ?? 'Khách đang chat với nhân viên nên AI không nhắn. Đơn đã được thêm vào phiên đó.' };
      emit();
      return;
    }
    const id = findOrCreateConversation({ accountId, phone, name });
    openSystemSession(id, order.orderId);
    runFor(id, order, greet(order.mainService));
    requestOpenWidget(id);
    return;
  }

  /* Khách demo: tạo lại từ đầu → xóa lần chạy trước */
  const id = `cv-ai-${sc.key}`;
  if (runners[id]) clearTimers(runners[id]);
  const oldKeys = getZaloState().sessions.filter((x) => x.conversationId === id).map(sessionKeyOf);
  setZaloState((prev) => ({
    ...prev,
    conversations: prev.conversations.filter((c) => c.id !== id),
    messages: prev.messages.filter((m) => m.conversationId !== id),
    sessions: prev.sessions.filter((x) => x.conversationId !== id),
    members: prev.members.filter((m) => !oldKeys.includes(m.sessionKey)),
  }));
  addConversation({
    id,
    accountId: 'za-1',
    threadId: `55019${phone.slice(1)}`,
    type: 'USER',
    name: sc.customer.name,
    phone,
    avatarColor: 'bg-cyan-600',
    avatarUrl: sc.customer.avatarUrl,
    unread: 0,
    lastMessageAt: nowTime(),
    strangerBlocked: sc.strangerBlocked,
  });
  openSystemSession(id, order.orderId, fromApp);
  runFor(id, order, sc.steps);
  /* Tạo đơn xong → mở sẵn box chat để nhân viên theo dõi */
  if (!fromApp) requestOpenWidget(id);
};

let orderNo = 0;

/** Tạo đơn từ màn Tạo đơn cứu hộ, sau đó AI mới nhắn khách từ đơn này */
export const createRescueOrder = (input: {
  name: string;
  phone: string;
  plate: string;
  model: string;
  vehicleInfo: DemoOrderRow['vehicleInfo'];
  packageName: string;
  service: string;
  address: string;
  coords?: string;
  description: string;
  locationType?: string;
  towTo?: string;
  towCoords?: string;
  towKm?: number;
  /** Khách tự đặt trên app, không có nhân viên tạo đơn */
  fromApp?: boolean;
}): DemoOrderRow => {
  orderNo += 1;
  const isPackage = Boolean(input.packageName) && input.packageName !== 'Không có';
  const order: DemoOrderRow = {
    id: `new-${orderNo}`,
    orderId: `RS1${nowDateTime().slice(8, 10)}${nowDateTime().slice(3, 5)}${nowDateTime().slice(0, 2)}${String(orderNo).padStart(4, '0')}`,
    portalStatusId: 'WAITING_CONFIRM',
    tags: [isPackage ? 'Đơn gói' : 'Đơn lẻ', 'DEMO'],
    dispatchType: 'Điều phối: Thủ công',
    mainService: input.service,
    waitingTime: '0 giờ 0 phút',
    orderStatus: { primary: 'Chờ xác nhận', primaryStyle: 'outline-blue' },
    paymentStatus: 'PENDING',
    supporter: { role: 'SUPPORT', name: input.fromApp ? '-' : CURRENT_STAFF, roleClass: 'bg-purple-50 text-purple-600 border-purple-100' },
    invoiceCode: '-',
    customer: { name: input.name.toUpperCase(), phone: input.phone },
    vehicle: { plate: input.plate || EMPTY, model: input.model },
    address: input.address || EMPTY,
    coords: input.coords,
    locationType: input.locationType,
    towTo: input.towTo,
    towCoords: input.towCoords,
    towKm: input.towKm,
    description: input.description,
    vehicleInfo: input.vehicleInfo,
    partner: '-',
    driver: { name: '-', phone: '-' },
    updatedAt: nowDateTime(),
    updatedBy: input.fromApp ? 'Khách hàng (app)' : CURRENT_STAFF,
    packageUsage: isPackage ? { packageName: input.packageName, used: 1, limit: 100 } : undefined,
  };
  DEMO_ORDERS.unshift(order);
  startAiForOrder(order, input.fromApp);
  return order;
};

/** Demo: khách tự đặt đơn trên app → phiên chưa có chủ. Trả về id hội thoại. */
export const createDemoAppOrder = () => {
  const x = AI_SCENARIOS.find((s) => s.key === 'retry3')!;
  createRescueOrder({
    name: x.customer.name,
    phone: x.customer.phone,
    plate: x.vehicle.plate,
    model: x.vehicle.model,
    vehicleInfo: { brand: x.vehicle.brand, line: x.vehicle.line, vin: '', payload: '', seats: x.vehicle.seats },
    packageName: x.packageName,
    service: x.service,
    address: '',
    description: 'Khách đặt trên app',
    fromApp: true,
  });
  return `cv-ai-${x.key}`;
};
