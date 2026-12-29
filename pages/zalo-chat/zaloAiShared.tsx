import React, { useState } from 'react';
import { AlertTriangle, Bot, Check, FlaskConical, Loader2, MapPin, Minus, Phone, RefreshCw, Undo2, UserRound } from 'lucide-react';
import type { ZaloMessage, ZaloPhotoCheck } from '../../data/zaloChatMockData';
import { canTakeSession } from '../../data/zaloChatStore';
import {
  AI_FIELD_LABEL,
  AI_SCENARIO_GROUPS,
  MAX_ASK,
  acceptOrderByOsa,
  aiFieldsOf,
  aiMissingOf,
  canEscalate,
  escalateToOsa,
  AI_SCENARIOS,
  pauseAi,
  resolveAiConflict,
  resumeAi,
  undoAiChange,
  useAiOfOrder,
  useAiOrderNotice,
  isAiOn,
  useAiSwitch,
  useZaloAi,
  type AiScenario,
  type AiConversation,
} from '../../data/zaloAiStore';

/* ------------------------------------------------------------------ */
/* Trong khung tin                                                     */
/* ------------------------------------------------------------------ */

/** Tin Vị trí (bản đồ minh họa; thật: ảnh bản đồ từ Location Service) */
export const LocationCard: React.FC<{ location: NonNullable<ZaloMessage['location']>; self?: boolean }> = ({ location, self }) => (
  <a
    href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
    target="_blank"
    rel="noreferrer"
    title="Mở bản đồ"
    className="block w-64 rounded-lg border border-gray-200 bg-white overflow-hidden hover:bg-gray-50 shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
  >
    <div className="relative h-28 bg-[#E9EEF0] overflow-hidden">
      <svg viewBox="0 0 256 112" className="absolute inset-0 w-full h-full" aria-hidden>
        <rect x="8" y="6" width="62" height="34" fill="#D5E8D0" />
        <rect x="168" y="70" width="76" height="36" fill="#DDE3E8" />
        <path d="M-10 92L266 30" stroke="#fff" strokeWidth="13" />
        <path d="M92 -10L142 122" stroke="#fff" strokeWidth="10" />
        <path d="M196 -10L214 122M-10 50L110 22" stroke="#fff" strokeWidth="5" />
      </svg>
      <MapPin size={30} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full text-red-600" fill="#fff" />
    </div>
    <div className="p-2">
      <div className="text-[12px] text-gray-500">{self ? 'Địa điểm tìm được' : 'Vị trí hiện tại'}</div>
      <div className="text-sm font-semibold text-[#081C36] line-clamp-2">{location.address}</div>
    </div>
  </a>
);

const CHECK_STYLE: Record<ZaloPhotoCheck['status'], { text: string; cls: string }> = {
  checking: { text: 'AI đang kiểm tra ảnh', cls: 'text-gray-600' },
  pass: { text: 'Ảnh đạt', cls: 'text-green-700' },
  retake: { text: 'Cần chụp lại', cls: 'text-amber-700' },
  staff: { text: 'Cần nhân viên xem', cls: 'text-red-600' },
};

/** Kết quả AI kiểm tra ảnh, chỉ nhân viên thấy */
export const PhotoCheckNote: React.FC<{ check: ZaloPhotoCheck }> = ({ check }) => {
  const s = CHECK_STYLE[check.status];
  return (
    <div className="mt-1 max-w-[260px] rounded-md bg-white/90 px-2 py-1 text-[11px] leading-snug" title="Khách không thấy phần này">
      <div className={`flex items-center gap-1 font-semibold ${s.cls}`}>
        {check.status === 'checking' && <Loader2 size={11} className="animate-spin" />}
        {check.status === 'pass' && <Check size={12} />}
        {check.status === 'retake' && <RefreshCw size={11} />}
        {check.status === 'staff' && <AlertTriangle size={11} />}
        <span>
          {s.text}
          {check.label ? ` · ${check.label}` : ''}
        </span>
      </div>
      {check.detail && <div className="text-gray-600">{check.detail}</div>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Thanh trạng thái AI phía trên khung tin                             */
/* ------------------------------------------------------------------ */
const runningText = (c: AiConversation) => {
  if (c.doing) return c.doing;
  const wait = aiFieldsOf(c).filter((k) => c.fields[k]?.state === 'asking').map((k) => {
    const tries = c.fields[k]?.tries;
    return `${AI_FIELD_LABEL[k].toLowerCase()}${tries ? ` (lần ${tries}/${MAX_ASK})` : ''}`;
  });
  return wait.length ? `Đang chờ khách: ${wait.join(', ')}` : 'Đang trò chuyện với khách';
};

const QUOTE_REPLY = {
  waiting: 'Đang chờ khách trả lời',
  accepted: 'Khách đã đồng ý',
  rejected: 'Khách không đồng ý',
  noReply: 'Khách không trả lời',
};

const money = (v: number) => `${v.toLocaleString('en-US')} đ`;

/** Kết quả sau khi tách luồng đơn lẻ / đơn gói */
const outcomeText = (c: AiConversation) => {
  const q = c.quote;
  if (c.status === 'DISPATCHED') return 'Trong quyền lợi gói, không thu thêm';
  if (c.status !== 'WAITING_OSA') return undefined;
  if (c.exception) {
    const missing = aiMissingOf(c).map((k) => AI_FIELD_LABEL[k].toLowerCase());
    return missing.length ? `${c.reason}. Còn thiếu: ${missing.join(', ')}` : c.reason;
  }
  if (q?.kind === 'SINGLE') return `Khách đồng ý báo giá ${money(q.amount)}`;
  if (q?.kind === 'OVER_BENEFIT') return `Khách đồng ý trả ${money(q.amount)} cho ${q.overKm} km vượt gói`;
  return `${c.reason ?? 'Chưa có giá'}. OSA báo giá cho khách.`;
};

/** AI đang trả lời → khóa ô nhập, tránh nhân viên gửi nhầm tin xen vào */
export const useAiReplying = (conversationId?: string | null) => {
  const all = useZaloAi();
  return Boolean(conversationId) && all[conversationId!]?.status === 'RUNNING';
};
export const AI_LOCK_PLACEHOLDER = 'AI đang trả lời, bấm Dừng AI để nhập tin';

/** Cảnh báo cần xử lý ngay, ghim đầu khung chat */
export const AiAlertBar: React.FC<{ conversationId: string; phone?: string; readOnly?: boolean; compact?: boolean }> = ({
  conversationId,
  phone,
  readOnly,
  compact,
}) => {
  const c = useZaloAi()[conversationId];
  if (!c) return null;
  const pad = compact ? 'px-3 text-[11px]' : 'px-4 text-[12px]';
  const plate = c.fields.plate;
  const alert = c.urgent ?? (c.status === 'HANDED_OVER' ? c.reason : undefined);
  return (
    <>
      {alert && (
        <div className={`shrink-0 ${pad} py-2 border-b bg-red-50 text-red-700 flex items-center gap-2`} role="alert">
          <AlertTriangle size={14} className="shrink-0" />
          <span className="font-semibold">{alert}</span>
          {phone && c.urgent && (
            <a href={`tel:${phone}`} className="ml-auto shrink-0 inline-flex items-center gap-1 h-7 px-2.5 rounded bg-red-600 text-white font-semibold hover:bg-red-700">
              <Phone size={12} /> Gọi {phone}
            </a>
          )}
        </div>
      )}
      {/* Trang Chat Zalo đã có cảnh báo này ở cột phải */}
      {compact && plate?.state === 'conflict' && (
        <div className={`shrink-0 ${pad} py-2 border-b bg-amber-50 text-amber-800`} role="alert">
          <div className="flex gap-2">
            <AlertTriangle size={14} className="shrink-0 mt-px" />
            <span>
              Biển số trong ảnh là <b>{plate.value}</b>, khác với đơn.
            </span>
          </div>
          {!readOnly && (
            <div className="mt-1.5 ml-[22px] flex gap-1.5">
              <button
                type="button"
                onClick={() => resolveAiConflict(conversationId, 'plate', true)}
                className="h-7 px-2 whitespace-nowrap rounded bg-vetc-green text-white font-semibold hover:bg-green-700"
              >
                Dùng {plate.value}
              </button>
              <button
                type="button"
                onClick={() => resolveAiConflict(conversationId, 'plate', false)}
                className="h-7 px-2 whitespace-nowrap rounded border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              >
                Giữ như đơn
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
};

/** AI đang làm gì + nút Chuyển OSA / Dừng AI, nằm ngay trên ô nhập tin */
export const AiStatusBar: React.FC<{ conversationId: string; readOnly?: boolean; compact?: boolean }> = ({
  conversationId,
  readOnly,
  compact,
}) => {
  const c = useZaloAi()[conversationId];
  /* Phiên chờ tiếp nhận: người được phân bổ tài khoản chưa có quyền chat vẫn chuyển / nhận được */
  const canTake = canTakeSession(conversationId);
  useAiSwitch();
  if (!c) return null;
  const pad = compact ? 'px-3 text-[11px]' : 'px-4 text-[12px]';
  const conflict = aiFieldsOf(c).some((k) => c.fields[k]?.state === 'conflict');
  const btn = 'ml-auto shrink-0 font-semibold text-[#0068FF] hover:underline';
  const btn2 = 'shrink-0 font-semibold text-gray-600 hover:underline';
  return (
      <div className={`shrink-0 ${pad} py-1.5 border-b bg-white text-gray-600 flex items-center gap-2`}>
        <Bot size={14} className={`shrink-0 ${c.status === 'RUNNING' ? 'text-[#0068FF]' : 'text-gray-400'}`} />
        {c.status === 'RUNNING' && (
          <>
            <span className="truncate">
              <b className="text-gray-800">AI đang trả lời</b> · {runningText(c)}
            </span>
            {(!readOnly || canTake) && (
              <button type="button" onClick={() => escalateToOsa(conversationId)} className={btn}>
                Chuyển OSA
              </button>
            )}
            {!readOnly && (
              <button type="button" onClick={() => pauseAi(conversationId, 'Nhân viên đã dừng AI')} className={btn2}>
                Dừng AI
              </button>
            )}
          </>
        )}
        {c.status === 'PAUSED' && (
          <>
            <span className="truncate">
              <b className="text-gray-800">AI đã dừng</b> · {c.reason}
            </span>
            {!readOnly && !c.locked && (
              <button type="button" onClick={() => escalateToOsa(conversationId)} className={btn}>
                Chuyển OSA
              </button>
            )}
            {!readOnly && !c.locked && c.reason !== 'Phiên đã kết thúc' && isAiOn(conversationId) && (
              <button type="button" onClick={() => resumeAi(conversationId)} className={btn2}>
                Cho AI tiếp tục
              </button>
            )}
          </>
        )}
        {c.status === 'HANDED_OVER' && (
          <>
            <span className="truncate">
              <b className="text-gray-800">AI đã chuyển nhân viên</b>
            </span>
            {!readOnly && canEscalate(c) && (
              <button type="button" onClick={() => escalateToOsa(conversationId)} className={btn}>
                Chuyển OSA
              </button>
            )}
          </>
        )}
        {c.status === 'WAITING_OSA' && (
          <>
            <span className="min-w-0">
              <b className="text-gray-800">Chờ OSA tiếp nhận</b> · {outcomeText(c)}
            </span>
            {canTake && (
              <button type="button" onClick={() => acceptOrderByOsa(conversationId)} className={btn}>
                Tiếp nhận
              </button>
            )}
          </>
        )}
        {c.status === 'DISPATCHED' && (
          <span className="truncate">
            <b className="text-gray-800">Đã chuyển Điều phối</b> · {outcomeText(c)}
          </span>
        )}
        {c.status === 'DONE' && (
          <span className="truncate">
            <b className="text-gray-800">{c.aiOff ? 'Đã tiếp nhận' : 'AI đã hỏi xong'}</b> · {conflict ? 'Còn thông tin cần nhân viên chọn' : c.reason}
          </span>
        )}
      </div>
  );
};

/* ------------------------------------------------------------------ */
/* Cột phải: thông tin AI thu thập + lịch sử ghi vào đơn               */
/* ------------------------------------------------------------------ */
export const AiInfoPanel: React.FC<{ conversationId: string; onJump: (msgId: string) => void; readOnly?: boolean }> = ({
  conversationId,
  onJump,
  readOnly,
}) => {
  const c = useZaloAi()[conversationId];
  if (!c) return null;
  return (
    <div className="space-y-4">
      <div>
        <div className="text-[12px] font-bold text-gray-700 mb-1.5">{c.aiOff ? 'Thông tin cần thu thập (AI đang tắt)' : 'Thông tin AI thu thập'}</div>
        <div className="rounded border border-gray-200 divide-y divide-gray-100">
          {aiFieldsOf(c).map((k) => {
            const f = c.fields[k];
            return (
              <div key={k} className="px-2.5 py-2 text-[12px]">
                <div className="flex items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    {f?.state === 'done' && !(k === 'safety' && c.urgent) && <Check size={13} className="text-green-600" />}
                    {f?.state === 'missing' && <AlertTriangle size={13} className="text-amber-600" />}
                    {(f?.state === 'conflict' || (k === 'safety' && c.urgent)) && <AlertTriangle size={13} className="text-red-600" />}
                    {f?.state === 'asking' && <Loader2 size={13} className="text-[#0068FF] animate-spin" />}
                    {(!f || f.state === 'skipped') && <Minus size={13} className="text-gray-300" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-gray-500">{AI_FIELD_LABEL[k]}</div>
                    <div className={f?.state === 'done' ? 'text-gray-800 break-words' : 'text-gray-500'}>
                      {!f && 'Chưa có'}
                      {f?.state === 'asking' && `Đang chờ khách${f.tries ? ` (lần ${f.tries}/${MAX_ASK})` : ''}`}
                      {f?.state === 'missing' && <span className="text-amber-700">Chưa lấy được{f.value ? `: ${f.value}` : ''}</span>}
                      {(f?.state === 'done' || f?.state === 'skipped') && f.value}
                      {f?.state === 'conflict' && <span className="text-red-600">Ảnh khách gửi: {f.value}, khác với đơn</span>}
                    </div>
                    {f?.state === 'conflict' && !readOnly && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => resolveAiConflict(conversationId, k, true)}
                          className="h-7 px-2 whitespace-nowrap rounded bg-vetc-green text-white font-semibold hover:bg-green-700"
                        >
                          Dùng {f.value}
                        </button>
                        <button
                          type="button"
                          onClick={() => resolveAiConflict(conversationId, k, false)}
                          className="h-7 px-2 whitespace-nowrap rounded border border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                          Giữ như đơn
                        </button>
                      </div>
                    )}
                  </div>
                  {f?.sourceMsgId && (
                    <button type="button" onClick={() => onJump(f.sourceMsgId!)} className="shrink-0 text-[11px] text-[#0068FF] hover:underline">
                      Xem tin
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {c.quote && (
        <div>
          <div className="text-[12px] font-bold text-gray-700 mb-1.5">Chi phí · {c.flow === 'PACKAGE' ? 'Đơn gói' : 'Đơn lẻ'}</div>
          <div className="rounded border border-gray-200 px-2.5 py-2 text-[12px] text-gray-600 space-y-1">
            <div className="flex justify-between gap-2">
              <span>{c.quote.service}</span>
              {c.quote.km != null && <span className="text-gray-800">{c.quote.km} km</span>}
            </div>
            {c.quote.kind !== 'SINGLE' && c.quote.km != null && c.quote.coverageKm != null && (
              <div className="flex justify-between gap-2">
                <span>Gói hỗ trợ kéo xe</span>
                <span className="text-gray-800">{c.quote.coverageKm} km</span>
              </div>
            )}
            {c.quote.kind === 'OVER_BENEFIT' && (
              <div className="flex justify-between gap-2">
                <span>Vượt quyền lợi</span>
                <span className="text-gray-800">{c.quote.overKm} km</span>
              </div>
            )}
            <div className="flex justify-between gap-2 border-t border-gray-100 pt-1">
              <span>Khách thanh toán</span>
              <b className="text-gray-900">{c.quote.kind === 'NO_PRICE' ? 'Chưa có giá' : money(c.quote.amount)}</b>
            </div>
            {c.quoteReply && <div>{QUOTE_REPLY[c.quoteReply]}</div>}
          </div>
        </div>
      )}

      {c.changes.length > 0 && (
        <div>
          <div className="text-[12px] font-bold text-gray-700 mb-1.5">AI đã ghi vào đơn {c.orderId}</div>
          <div className="space-y-1.5">
            {[...c.changes].reverse().map((ch) => (
              <div key={ch.id} className="rounded border border-gray-200 px-2.5 py-1.5 text-[12px]">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-800">{AI_FIELD_LABEL[ch.field]}</span>
                  <span className="text-[11px] text-gray-500">{ch.at}</span>
                  {ch.undoneBy ? (
                    <span className="ml-auto text-[11px] text-gray-500">{ch.undoneBy} đã hoàn tác</span>
                  ) : (
                    !readOnly && (
                      <button
                        type="button"
                        onClick={() => undoAiChange(conversationId, ch.id)}
                        className="ml-auto inline-flex items-center gap-1 text-[11px] text-gray-600 hover:text-red-600"
                      >
                        <Undo2 size={11} /> Hoàn tác
                      </button>
                    )
                  )}
                </div>
                <div className={`text-gray-600 break-words whitespace-pre-line ${ch.undoneBy ? 'line-through' : ''}`}>
                  {ch.oldValue} → {ch.newValue}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/** Nhãn nhỏ trên dòng hội thoại */
export const AiRowBadge: React.FC<{ conversationId: string }> = ({ conversationId }) => {
  const c = useZaloAi()[conversationId];
  if (!c) return null;
  if (c.urgent || c.status === 'HANDED_OVER')
    return <span className="ml-auto shrink-0 text-[11px] font-semibold text-red-600">Cần nhân viên</span>;
  if (c.status === 'WAITING_OSA') return <span className="ml-auto shrink-0 text-[11px] font-semibold text-amber-700">Chờ OSA</span>;
  if (c.status === 'RUNNING') return <span className="ml-auto shrink-0 text-[11px] text-[#0068FF]">AI đang trả lời</span>;
  return null;
};

/** Chi tiết đơn: AI đang nhắn khách tới đâu */
export const AiOrderBar: React.FC<{ orderId: string; onOpenChat: () => void; readOnly?: boolean }> = ({ orderId, onOpenChat, readOnly }) => {
  const c = useAiOfOrder(orderId);
  const notice = useAiOrderNotice(orderId);
  if (!c && !notice) return null;
  const box = 'flex items-center gap-2 px-4 py-2 border-t text-[12px]';
  if (!c)
    return (
      <div className={`${box} bg-amber-50 text-amber-800`}>
        <AlertTriangle size={14} className="shrink-0" /> {notice}
      </div>
    );
  const got = aiFieldsOf(c).filter((k) => c.fields[k]?.state === 'done').length;
  /* Biển số không khớp chỉ cảnh báo trong box chat, không đưa ra màn này */
  const alert = c.urgent ?? (c.status === 'HANDED_OVER' && !c.dispatchAfterConflict ? c.reason : undefined);
  const title = {
    RUNNING: 'AI đang nhắn khách qua Zalo',
    PAUSED: 'AI đã dừng',
    HANDED_OVER: 'AI đã chuyển nhân viên',
    WAITING_OSA: 'Chờ OSA tiếp nhận',
    DISPATCHED: 'Đã chuyển Điều phối',
    DONE: c.aiOff ? 'Đã tiếp nhận' : 'AI đã hỏi xong',
  }[c.status];
  const detail = c.dispatchAfterConflict ? undefined : alert ?? (c.status === 'RUNNING' ? runningText(c) : c.status === 'PAUSED' || c.status === 'DONE' ? c.reason : outcomeText(c));
  return (
    <>
      <div className={`${box} ${alert ? 'bg-red-50 text-red-700' : 'bg-white text-gray-600'}`}>
        <Bot size={15} className={`shrink-0 ${alert ? '' : c.status === 'RUNNING' ? 'text-[#0068FF]' : 'text-gray-400'}`} />
        <span className="min-w-0">
          <b className={alert ? '' : 'text-gray-800'}>{c.dispatchAfterConflict ? 'Chờ xử lý trong box chat' : title}</b>
          {detail ? ` · ${detail}` : ''}
        </span>
        <span className="ml-auto shrink-0">
          Đã có {got}/{aiFieldsOf(c).length} thông tin
        </span>
        {canEscalate(c) && !readOnly && (
          <button type="button" onClick={() => escalateToOsa(c.conversationId)} className="shrink-0 font-semibold text-[#0068FF] hover:underline">
            Chuyển OSA
          </button>
        )}
        {c.status === 'WAITING_OSA' && !readOnly && canTakeSession(c.conversationId) && (
          <button
            type="button"
            onClick={() => acceptOrderByOsa(c.conversationId)}
            className="shrink-0 h-7 px-2.5 rounded bg-vetc-green text-white font-semibold hover:bg-green-700"
          >
            Tiếp nhận đơn
          </button>
        )}
        <button type="button" onClick={onOpenChat} className="shrink-0 font-semibold text-[#0068FF] hover:underline">
          Mở chat
        </button>
      </div>
    </>
  );
};

/** Demo: chọn khách hàng để điền sẵn form Tạo đơn. AI chỉ nhắn sau khi bấm Tạo đơn cứu hộ. */
export const DemoCustomerMenu: React.FC<{ onSelect: (scenario: AiScenario) => void }> = ({ onSelect }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="h-8 px-3 rounded border border-dashed border-gray-300 bg-white text-[12px] text-gray-600 hover:border-vetc-green hover:text-vetc-green flex items-center gap-1.5"
      >
        <FlaskConical size={13} /> Demo: Chọn khách hàng
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute z-30 right-0 top-full mt-1 w-80 rounded-lg border bg-white shadow-lg py-1 text-left max-h-[70vh] overflow-y-auto">
            {AI_SCENARIO_GROUPS.map((group) => (
              <div key={group} className="py-1 border-b last:border-b-0">
                <div className="px-3 py-1 text-[11px] font-bold text-gray-500">{group}</div>
                {group === 'Chuyển OSA' && (
                  <div className="px-3 pb-1 text-[11px] text-gray-500">Với khách bất kỳ, bấm nút Chuyển OSA lúc AI đang chat cũng được.</div>
                )}
                {AI_SCENARIOS.filter((x) => x.group === group).map((x) => (
                  <button
                    key={x.key}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelect(x);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-gray-50 flex gap-2"
                  >
                    <UserRound size={14} className="mt-0.5 shrink-0 text-gray-400" />
                    <span className="min-w-0">
                      <span className="block text-[13px] font-semibold text-gray-800">{x.title}</span>
                      <span className="block text-[11px] text-gray-500">{x.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

/** Demo trên trang Chat Zalo: các tình huống nhân viên không tự tạo ra được */
export const ChatDemoMenu: React.FC<{ onAppOrder: () => void; onOtherAccept?: () => void; onLockAccount?: () => void }> = ({
  onAppOrder,
  onOtherAccept,
  onLockAccount,
}) => {
  const [open, setOpen] = useState(false);
  const item = (label: string, hint: string, run?: () => void) => (
    <button
      type="button"
      disabled={!run}
      onClick={() => {
        setOpen(false);
        run?.();
      }}
      className="w-full px-3 py-1.5 text-left hover:bg-gray-50 disabled:opacity-40 disabled:hover:bg-transparent"
    >
      <span className="block text-[13px] font-semibold text-gray-800">{label}</span>
      <span className="block text-[11px] text-gray-500">{hint}</span>
    </button>
  );
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="h-7 px-2 rounded border border-dashed border-gray-300 text-[11px] text-gray-500 hover:border-vetc-green hover:text-vetc-green flex items-center gap-1"
      >
        <FlaskConical size={12} /> Demo
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
          <div className="absolute z-30 right-0 top-full mt-1 w-72 rounded-lg border bg-white shadow-lg py-1">
            {item('Khách đặt đơn trên app', 'Phiên chưa có chủ, AI hỏi 3 lần không được → chờ OSA nhận', onAppOrder)}
            {item('OSA khác nhận trước', 'osa_hn01 bấm Tiếp nhận trước bạn (khi đang Chờ OSA)', onOtherAccept)}
            {item('Zalo khóa tài khoản', 'Tài khoản đang chat bị khóa', onLockAccount)}
          </div>
        </>
      )}
    </div>
  );
};
