import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ThumbsUp,
  MoreHorizontal,
  Trash2,
  ShieldAlert,
  ArrowRight,
  History,
  X,
  Play,
  ArrowDown,
  AlertCircle,
  Phone,
  RotateCw,
  ShieldOff,
  UserPlus,
  Check,
  CheckCheck,
  Copy,
  FileText,
  Image as ImageIcon,
  Link2,
  Loader2,
  Reply,
  Undo2,
  Users,
  Eye,
  Crown,
} from 'lucide-react';
import { ZALO_STAFF, type DemoOrderRow, type ZaloAccount, type ZaloConversation, type ZaloMessage } from '../../data/zaloChatMockData';
import { addSessionMembers, canManageMembers, removeSessionMember, sessionMembersOf, setSessionMemberPermission, type SessionPermission } from '../../data/zaloChatStore';
import { addMessage, toggleReaction, deleteMessageForMe, recallMessage, simulateCustomerReply, dismissLockAlert, switchConversationAccount, messageOrderIds, useZaloState, isViewingConversation, nowTime, updateConversation, updateMessage, getZaloState } from '../../data/zaloChatStore';

import { pauseAi } from '../../data/zaloAiStore';
import { LocationCard, PhotoCheckNote } from './zaloAiShared';

export { CURRENT_STAFF } from '../../data/zaloChatStore';
import { CURRENT_STAFF } from '../../data/zaloChatStore';
export const TODAY = (() => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
})();

export type ListTab = 'all' | 'unread' | 'unlinked';

export const Avatar: React.FC<{ name: string; color?: string; src?: string; group?: boolean; size?: string }> = ({
  name,
  src,
  group,
  size = 'w-10 h-10',
}) => {
  const [broken, setBroken] = useState(false);
  if (src && !broken && !group) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setBroken(true)}
        className={`${size} shrink-0 rounded-full object-cover bg-gray-100`}
      />
    );
  }
  return (
    <div className={`${size} shrink-0 rounded-full bg-gray-100 text-gray-500 flex items-center justify-center font-semibold text-sm`}>
      {group ? <Users size={16} /> : name.charAt(0)}
    </div>
  );
};

/** Dòng xem trước của nhóm ghim: hiện biển số / mã đơn vừa báo */
export const pinnedPreview = (m?: ZaloMessage) => {
  const order = m?.text?.match(/Mã đơn: (.+)/)?.[1];
  return order ? `Đơn chờ nhận: ${order}` : messagePreview(m);
};

export const messagePreview = (m?: ZaloMessage) => {
  if (!m) return '';
  if (m.system) {
    if (m.system.kind === 'notice') return m.system.reason ?? '';
    return m.system.kind === 'session_start'
      ? `Bắt đầu xử lý đơn ${m.system.orderId}`
      : `Kết thúc phiên đơn ${m.system.orderId}`;
  }
  if (m.recalled) return 'Tin nhắn đã được thu hồi';
  const prefix = m.sentByAi ? 'AI: ' : m.isSelf ? 'Bạn: ' : '';
  if (m.text) return prefix + m.text;
  if (m.location) return prefix + '[Vị trí]';
  if (m.attachment)
    return (
      prefix +
      (m.attachment.kind === 'image' ? '[Hình ảnh]' : m.attachment.kind === 'video' ? '[Video]' : `[File] ${m.attachment.name}`)
    );
  if (m.sticker) return prefix + '[Sticker]';
  if (m.link) return prefix + '[Link] ' + m.link.title;
  return '';
};

export const orderStatusText = (o: DemoOrderRow) =>
  o.orderStatus.secondary ? `${o.orderStatus.primary} · ${o.orderStatus.secondary}` : o.orderStatus.primary;


/* ------------------------------------------------------------------ */
/* Bong bóng tin nhắn                                                  */
/* ------------------------------------------------------------------ */
/** Bộ cảm xúc nhanh (giống Zalo) – code là giá trị enum Reactions của zca-js */
export const QUICK_REACTIONS: { code: string; emoji: string; label: string }[] = [
  { code: '/-strong', emoji: '👍', label: 'Thích' },
  { code: '/-heart', emoji: '❤️', label: 'Yêu thích' },
  { code: ':>', emoji: '😆', label: 'Haha' },
  { code: ':o', emoji: '😮', label: 'Ngạc nhiên' },
  { code: ':-((', emoji: '😭', label: 'Buồn' },
  { code: ':-h', emoji: '😡', label: 'Phẫn nộ' },
];
const reactionEmoji = (code: string) => QUICK_REACTIONS.find((r) => r.code === code)?.emoji ?? '👍';

/** Nút thả cảm xúc (hiện khi rê chuột vào tin) + chip cảm xúc đã thả */
const ReactionBar: React.FC<{ m: ZaloMessage; readOnly?: boolean }> = ({ m, readOnly }) => {
  const [picker, setPicker] = useState(false);
  /* Rời chuột → đóng sau một nhịp, để kịp di chuột từ nút sang bảng cảm xúc (vào lại thì huỷ đóng) */
  const closeTimer = useRef<number | null>(null);
  const openPicker = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setPicker(true);
  };
  const closePickerSoon = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setPicker(false), 300);
  };
  useEffect(() => () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
  }, []);
  const list = m.reactions ?? [];
  const mine = list.find((r) => r.isSelf);
  const grouped = QUICK_REACTIONS.filter((q) => list.some((r) => r.code === q.code));
  const who = list.map((r) => `${reactionEmoji(r.code)} ${r.isSelf ? `Bạn (${r.by})` : r.by}`).join('\n');
  return (
    <div
      className={`absolute -bottom-3 ${m.isSelf ? 'left-2' : 'right-2'} ${picker ? 'z-30' : 'z-[1]'} flex items-center gap-1`}
      onMouseEnter={() => picker && openPicker()}
      onMouseLeave={closePickerSoon}
    >
      {list.length > 0 && (
        <button
          type="button"
          title={who}
          onClick={() => !readOnly && mine && toggleReaction(m.msgId, mine.code, mine.by)}
          className="h-5 px-1.5 rounded-full bg-white border border-gray-200 shadow-sm flex items-center gap-0.5 text-[11px] leading-none"
        >
          {grouped.map((g) => (
            <span key={g.code}>{g.emoji}</span>
          ))}
          {list.length > 1 && <span className="ml-0.5 text-gray-500">{list.length}</span>}
        </button>
      )}
      {!readOnly && <div className="relative">
        <button
          type="button"
          onMouseEnter={openPicker}
          onClick={() => toggleReaction(m.msgId, mine?.code ?? '/-strong', CURRENT_STAFF)}
          title={mine ? 'Bỏ cảm xúc' : 'Thích'}
          className={`w-5 h-5 rounded-full bg-white border border-gray-200 shadow-sm items-center justify-center text-[11px] leading-none ${
            picker ? 'flex' : 'hidden group-hover:flex'
          }`}
        >
          {mine ? reactionEmoji(mine.code) : <ThumbsUp size={11} className="text-gray-400" />}
        </button>
        {picker && (
          /* pb-2 làm cầu nối trong suốt giữa nút và bảng → di chuột lên không bị rời vùng hover */
          <div
            className={`absolute bottom-full pb-2 ${m.isSelf ? 'left-0' : 'right-0'}`}
            onMouseEnter={openPicker}
            onMouseLeave={closePickerSoon}
          >
          <div className="flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-white border border-gray-200 shadow-lg">
            {QUICK_REACTIONS.map((r) => (
              <button
                key={r.code}
                type="button"
                title={r.label}
                onClick={() => {
                  toggleReaction(m.msgId, r.code, CURRENT_STAFF);
                  setPicker(false);
                }}
                className={`w-8 h-8 rounded-full text-xl leading-none flex items-center justify-center transition-transform hover:scale-125 ${
                  mine?.code === r.code ? 'bg-[#E5EFFF]' : ''
                }`}
              >
                {r.emoji}
              </button>
            ))}
          </div>
          </div>
        )}
      </div>}
    </div>
  );
};

/** Ảnh đại diện mẫu cho thành viên nhóm (demo; thật sẽ lấy từ getUserInfo của Gateway) */
const SENDER_PHOTOS = ['men/41', 'men/22', 'women/31', 'men/64', 'women/12', 'men/86', 'women/57'];
export const senderAvatarUrl = (name: string) => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `https://randomuser.me/api/portraits/${SENDER_PHOTOS[h % SENDER_PHOTOS.length]}.jpg`;
};

/** Mã đơn trong tin → bấm để mở chi tiết đơn (nhóm Điều phối cứu hộ) */
const textWithOrderLinks = (text: string, onOrderClick: (orderId: string) => void) =>
  text.split(/(\bRS\d{6,}\b)/).map((part, i) =>
    i % 2 ? (
      <button key={i} type="button" onClick={() => onOrderClick(part)} title="Mở chi tiết đơn" className="font-semibold text-[#0068FF] hover:underline">
        {part}
      </button>
    ) : (
      part
    ),
  );

export const MessageBubble: React.FC<{
  m: ZaloMessage;
  /** Tin đầu của người gửi trong chuỗi (nhóm) → hiện avatar + tên */
  showSender: boolean;
  isLastSelf: boolean;
  /** Hội thoại nhóm: chừa cột avatar bên trái cho tin của người khác */
  group?: boolean;
  /** Hiện mã đơn + giờ (chỉ ở tin cuối của 1 chuỗi tin liên tiếp) */
  showMeta?: boolean;
  /** Tin đầu của 1 lượt mới (khác người gửi / khác đơn) → cách xa lượt trước hơn */
  runStart?: boolean;
  onReply: () => void;
  /** Sau khi thu hồi / xóa (để hiện thông báo) */
  onAction?: (text: string) => void;
  /** Khách 1-1: hiện avatar nhỏ cạnh "Đã xem" */
  peer?: { name: string; src?: string };
  /**
   * Chuỗi tin lỗi liên tiếp (cùng lý do) kết thúc ở tin này → hiện 1 dòng báo lỗi chung.
   * null = tin lỗi nằm giữa chuỗi → ẩn dòng lỗi. undefined = hiện lỗi riêng như cũ.
   */
  failedGroup?: ZaloMessage[] | null;
  /** Thành viên quyền Xem: không trả lời, thả cảm xúc, thu hồi, gửi lại */
  readOnly?: boolean;
  /** Có → mã đơn trong tin bấm được */
  onOrderClick?: (orderId: string) => void;
}> = ({ m, onOrderClick, showSender, isLastSelf, group = false, showMeta = true, runStart = false, onReply, onAction, peer, failedGroup, readOnly = false }) => {
  const [menu, setMenu] = useState(false);
  const align = m.isSelf ? 'justify-end' : 'justify-start';
  const bubble = m.isSelf ? 'bg-[#E5EFFF] text-[#081C36] border border-[#C7E0FF]' : 'bg-white text-[#081C36] border border-white';
  /** Ảnh / file / link / sticker không kèm chữ → hiển thị trực tiếp, không bọc bong bóng */
  const bare = !m.recalled && !m.text && !m.quote && Boolean(m.attachment || m.link || m.sticker || m.location);
  const showName = showSender && !m.isSelf && group;

  const meta = showMeta && (
    <div className={`text-[10px] text-gray-400 flex items-center gap-1 ${m.isSelf ? 'justify-end' : ''} ${bare ? 'mt-0.5 px-1' : 'mt-1'}`}>
      {m.isSelf && m.sentByAi && <span className="font-semibold text-[#0068FF]">AI ·</span>}
      {m.isSelf && m.sentByStaff && <span>{m.sentByStaff} ·</span>}
      <span>{m.time}</span>
    </div>
  );

  const media = (
    <>
      {m.location && <LocationCard location={m.location} self={m.isSelf} />}
      {m.sticker && <span className="text-5xl leading-none">{m.sticker}</span>}
      {m.attachment?.kind === 'image' && m.attachment.url && (
        <img
          src={m.attachment.url}
          alt={m.attachment.name}
          title={m.attachment.name}
          onClick={() => window.open(m.attachment!.url, '_blank')}
          className="max-w-[260px] max-h-[260px] rounded-lg object-cover bg-gray-100 shadow-[0_1px_1px_rgba(0,0,0,0.08)] cursor-zoom-in"
        />
      )}
      {m.attachment?.kind === 'image' && !m.attachment.url && (
        <div
          className={`w-60 h-40 rounded-lg ${m.attachment.previewColor ?? 'bg-gray-200'} flex flex-col items-center justify-center text-gray-500 shadow-[0_1px_1px_rgba(0,0,0,0.08)] cursor-zoom-in`}
          title={m.attachment.name}
        >
          <ImageIcon size={28} />
          <span className="text-[11px] mt-1">{m.attachment.name}</span>
        </div>
      )}
      {m.attachment?.kind === 'video' && m.attachment.url && (
        <video
          src={m.attachment.url}
          controls
          className="max-w-[280px] max-h-[260px] rounded-lg bg-black shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
        />
      )}
      {m.attachment?.kind === 'video' && !m.attachment.url && (
        <div
          className={`relative w-60 h-40 rounded-lg ${m.attachment.previewColor ?? 'bg-slate-700'} flex items-center justify-center shadow-[0_1px_1px_rgba(0,0,0,0.08)] cursor-pointer`}
          title={m.attachment.name}
        >
          <span className="w-11 h-11 rounded-full bg-white/90 text-gray-800 flex items-center justify-center">
            <Play size={20} className="ml-0.5" fill="currentColor" />
          </span>
          {m.attachment.duration && (
            <span className="absolute bottom-1.5 right-2 text-[11px] text-white/90 font-medium">{m.attachment.duration}</span>
          )}
        </div>
      )}
      {m.attachment?.kind === 'file' && (
        <div className="flex items-center gap-2.5 w-64 p-2.5 rounded-lg bg-white border border-gray-200 shadow-[0_1px_1px_rgba(0,0,0,0.08)] cursor-pointer hover:bg-gray-50">
          <div className="w-10 h-10 shrink-0 rounded bg-[#0068FF] text-white flex items-center justify-center">
            <FileText size={20} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#081C36] truncate">{m.attachment.name}</div>
            <div className="text-[11px] text-gray-400">{m.attachment.size ?? ''}</div>
          </div>
        </div>
      )}
      {m.link && (
        <a
          href={m.link.url}
          target="_blank"
          rel="noreferrer"
          className="block w-64 rounded-lg border border-gray-200 bg-white overflow-hidden hover:bg-gray-50 shadow-[0_1px_1px_rgba(0,0,0,0.08)]"
        >
          <div className="h-24 bg-gray-50 flex items-center justify-center text-gray-400">
            <Link2 size={24} />
          </div>
          <div className="p-2">
            <div className="text-sm font-semibold text-[#081C36] line-clamp-2">{m.link.title}</div>
            <div className="text-[11px] text-gray-400 truncate">{m.link.url}</div>
          </div>
        </a>
      )}
    </>
  );

  const body = bare ? (
    <div className={`flex flex-col ${m.isSelf ? 'items-end' : 'items-start'}`}>
      {showName && <span className="text-[12px] text-gray-500 mb-0.5 px-1">{m.senderName}</span>}
      {media}
      {m.photoCheck && <PhotoCheckNote check={m.photoCheck} />}
      {meta}
    </div>
  ) : (
    <div className={`rounded-lg px-3 py-2 shadow-[0_1px_1px_rgba(0,0,0,0.08)] ${bubble}`}>
      {showName && <div className="text-[12px] text-gray-500 mb-1">{m.senderName}</div>}
      {m.recalled ? (
        <span className="italic text-gray-400 text-sm">Tin nhắn đã được thu hồi</span>
      ) : (
        <>
          {m.quote && (
            <div className="mb-1.5 px-2.5 py-1.5 rounded border-l-[3px] border-[#0068FF] bg-[#EAEDF0] text-[12px]">
              <div className="font-semibold text-[#081C36]">{m.quote.senderName}</div>
              <div className="line-clamp-2 text-gray-500">{m.quote.text}</div>
            </div>
          )}
          {(m.attachment || m.link || m.sticker || m.location) && <div className="mb-1.5">{media}</div>}
          {m.text && <div className="text-sm whitespace-pre-wrap break-words">{onOrderClick ? textWithOrderLinks(m.text, onOrderClick) : m.text}</div>}
        </>
      )}
      {meta}
    </div>
  );

  return (
    <div data-msg-id={m.msgId} className={`group flex ${align} gap-2 px-4 rounded transition-colors duration-700 ${runStart ? 'pt-5' : ''}`}>
      {group && !m.isSelf && (
        <div className="w-8 shrink-0">
          {showSender && <Avatar name={m.senderName} src={senderAvatarUrl(m.senderName)} size="w-8 h-8" />}
        </div>
      )}
      <div className={`flex flex-col max-w-[70%] ${m.isSelf ? 'items-end' : 'items-start'}`}>
        <div className={`flex items-center gap-1 ${m.isSelf ? 'flex-row-reverse' : ''}`}>
          <div className={`relative ${!m.recalled && (m.reactions?.length ?? 0) > 0 ? 'mb-3' : ''}`}>
            {body}
            {!m.recalled && m.status !== 'failed' && <ReactionBar m={m} readOnly={readOnly} />}
          </div>
          {m.status === 'failed' && !m.recalled && (
            <span title={m.error ? `Không gửi được · ${m.error}` : 'Không gửi được'} className="shrink-0 text-red-500">
              <AlertCircle size={15} />
            </span>
          )}
          <div className={`${menu ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity flex items-center gap-0.5`}>
            {!m.recalled && !readOnly && (
              <button type="button" onClick={onReply} className="p-1 rounded hover:bg-gray-200 text-gray-500" title="Trả lời">
                <Reply size={14} />
              </button>
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenu((v) => !v)}
                className={`p-1 rounded hover:bg-gray-200 text-gray-500 ${menu ? 'bg-gray-200' : ''}`}
                title="Thêm"
              >
                <MoreHorizontal size={14} />
              </button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
                  <div
                    className={`absolute z-30 top-full mt-1 ${m.isSelf ? 'right-0' : 'left-0'} w-48 py-1 rounded-lg bg-white border border-gray-200 shadow-lg text-[13px] text-gray-700`}
                  >
                    {m.text && !m.recalled && (
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(m.text ?? '');
                          setMenu(false);
                          onAction?.('Đã sao chép tin nhắn');
                        }}
                        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-gray-100 text-left"
                      >
                        <Copy size={14} className="text-gray-400" /> Sao chép
                      </button>
                    )}
                    {m.isSelf && !m.recalled && m.status !== 'failed' && !readOnly && (
                      <button
                        type="button"
                        onClick={() => {
                          recallMessage(m.msgId);
                          setMenu(false);
                          onAction?.('Đã thu hồi tin nhắn');
                        }}
                        className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-gray-100 text-left"
                      >
                        <Undo2 size={14} className="text-gray-400" /> Thu hồi
                      </button>
                    )}
                    {!readOnly && <button
                      type="button"
                      onClick={() => {
                        deleteMessageForMe(m.msgId);
                        setMenu(false);
                        onAction?.('Đã xóa tin nhắn ở phía bạn');
                      }}
                      className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-red-50 text-red-600 text-left"
                    >
                      <Trash2 size={14} /> Xóa chỉ ở phía tôi
                    </button>}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        {m.status === 'failed' && !m.recalled && failedGroup !== null && (() => {
          const list = failedGroup ?? [m];
          return (
            <span className="text-[11px] text-red-500 mt-0.5 flex items-center gap-1">
              <AlertCircle size={12} /> {list.length > 1 ? `${list.length} tin không gửi được` : 'Không gửi được'}
              {m.error ? ` · ${m.error}` : ''}
              {!readOnly && <button
                type="button"
                onClick={() => list.forEach(retrySelfMessage)}
                className="ml-1 inline-flex items-center gap-0.5 font-semibold text-[#0068FF] hover:underline"
              >
                <RotateCw size={11} /> {list.length > 1 ? 'Gửi lại tất cả' : 'Gửi lại'}
              </button>}
            </span>
          );
        })()}
        {isLastSelf && m.status && m.status !== 'failed' && !m.recalled && (
          <span className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1">
            {m.status === 'sending' && (
              <>
                <Loader2 size={10} className="animate-spin" /> Đang gửi
              </>
            )}
            {m.status === 'sent' && (
              <>
                <Check size={11} /> Đã gửi
              </>
            )}
            {m.status === 'seen' && (
              <>
                {peer ? (
                  <Avatar name={peer.name} src={peer.src} size="w-3.5 h-3.5 text-[8px]" />
                ) : (
                  <CheckCheck size={11} className="text-[#0068FF]" />
                )}{' '}
                Đã xem
              </>
            )}
          </span>
        )}
      </div>
    </div>
  );
};


/** Gửi tin từ tài khoản RSA (demo: giả lập gửi → đã gửi → khách xem & trả lời) */
export const sendSelfMessage = (
  conversation: ZaloConversation,
  account: ZaloAccount,
  partial: Partial<ZaloMessage>,
  quoteMsg: ZaloMessage | null,
) => {
  /* Nhân viên tự nhắn → AI dừng, không trả lời chen vào */
  pauseAi(conversation.id, `${CURRENT_STAFF} đang trả lời khách`);
  const msgId = `m-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  addMessage({
    msgId,
    conversationId: conversation.id,
    isSelf: true,
    senderName: account.displayName,
    sentByStaff: CURRENT_STAFF,
    time: nowTime(),
    date: TODAY,
    status: 'sending',
    quote: quoteMsg
      ? { senderName: quoteMsg.isSelf ? 'Bạn' : quoteMsg.senderName, text: messagePreview(quoteMsg).replace(/^(Bạn|AI): /, '') }
      : undefined,
    ...partial,
  });
  updateConversation(conversation.id, { lastMessageAt: nowTime() });

  /* Khách chặn tin nhắn từ người lạ → Zalo từ chối, tin chuyển trạng thái lỗi */
  if (getZaloState().conversations.find((c) => c.id === conversation.id)?.strangerBlocked) {
    window.setTimeout(() => updateMessage(msgId, { status: 'failed', error: STRANGER_BLOCKED_ERROR }), 700);
    return;
  }
  window.setTimeout(() => updateMessage(msgId, { status: 'sent' }), 600);

  /* Demo: khách xem → đang soạn tin → trả lời (thật: listener "seen_messages", "typing", "message") */
  if (conversation.type === 'USER') {
    window.setTimeout(() => updateMessage(msgId, { status: 'seen' }), 1500);
    simulateCustomerReply(conversation.id, 'Dạ vâng, cảm ơn bạn ạ.', 1900, 2200);
  }
};

export const STRANGER_BLOCKED_ERROR = 'Khách chặn tin nhắn từ người lạ';

/** Gửi lại tin lỗi */
export const retrySelfMessage = (m: ZaloMessage) => {
  updateMessage(m.msgId, { status: 'sending', error: undefined });
  const blocked = getZaloState().conversations.find((c) => c.id === m.conversationId)?.strangerBlocked;
  window.setTimeout(
    () => updateMessage(m.msgId, blocked ? { status: 'failed', error: STRANGER_BLOCKED_ERROR } : { status: 'sent' }),
    700,
  );
};

/** Gửi lời mời kết bạn (zca-js sendFriendRequest). Demo: khách chấp nhận sau 8 giây. */
export const sendFriendRequest = (conversation: ZaloConversation) => {
  const at = nowTime();
  updateConversation(conversation.id, { friendRequestAt: at });
  addMessage({
    msgId: `sys-${Date.now()}-fr`,
    conversationId: conversation.id,
    isSelf: true,
    senderName: 'Hệ thống',
    system: { kind: 'notice', orderId: '', by: CURRENT_STAFF, reason: `${CURRENT_STAFF} đã gửi lời mời kết bạn tới ${conversation.name}` },
    time: at,
    date: TODAY,
  });
  window.setTimeout(() => {
    updateConversation(conversation.id, { strangerBlocked: false, friendRequestAt: undefined });
    addMessage({
      msgId: `sys-${Date.now()}-fa`,
      conversationId: conversation.id,
      isSelf: true,
      senderName: 'Hệ thống',
      system: { kind: 'notice', orderId: '', by: 'hệ thống', reason: `${conversation.name} đã chấp nhận lời mời kết bạn. Bạn có thể nhắn tin và gửi lại tin lỗi.` },
      time: nowTime(),
      date: TODAY,
    });
  }, 8000);
};

/** Cảnh báo phía trên ô nhập khi khách chặn tin nhắn từ người lạ */
export const StrangerBlockedNotice: React.FC<{ conversation: ZaloConversation; accountName?: string; compact?: boolean }> = ({
  conversation,
  accountName,
  compact,
}) => {
  if (!conversation.strangerBlocked) return null;
  const pending = Boolean(conversation.friendRequestAt);
  return (
    <div className={`border-b bg-amber-50 text-amber-900 ${compact ? 'px-3 py-2 text-[11px]' : 'px-4 py-2.5 text-[12px]'}`}>
      <div className="flex items-start gap-2">
        <ShieldOff size={compact ? 13 : 15} className="shrink-0 mt-0.5 text-amber-600" />
        <div className="min-w-0 flex-1">
          <div className="font-semibold">Khách đang chặn tin nhắn từ người lạ</div>
          <div className="text-amber-800/80">
            {pending
              ? `Đã gửi lời mời kết bạn lúc ${conversation.friendRequestAt}, đang chờ khách chấp nhận. Trong lúc chờ, hãy gọi điện cho khách.`
              : `Tin nhắn chỉ gửi được khi khách kết bạn với ${accountName ?? 'tài khoản Zalo của VETC'} hoặc khách chủ động nhắn trước.`}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            {!pending && (
              <button
                type="button"
                onClick={() => sendFriendRequest(conversation)}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-[#0068FF] text-white font-semibold hover:bg-[#0055D4]"
              >
                <UserPlus size={13} /> Gửi lời mời kết bạn
              </button>
            )}
            {conversation.phone && (
              <a
                href={`tel:${conversation.phone}`}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded border border-amber-300 bg-white text-amber-900 font-semibold hover:bg-amber-100"
              >
                <Phone size={13} /> Gọi {conversation.phone}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const titleCaseName = (raw: string) => raw.toLowerCase().replace(/(^|\s)\S/g, (s) => s.toUpperCase());

/** Mốc bắt đầu / kết thúc phiên xử lý đơn trong luồng tin nhắn */
/**
 * Tin sự kiện (mốc phiên đơn, thông báo). Đứng riêng: đệm 12px trên/dưới.
 * Hai sự kiện liền nhau: thu đệm phía giáp nhau còn 4px → cách nhau 12px (4 + 4 khoảng cách danh sách + 4).
 */
export const SessionDivider: React.FC<{
  m: ZaloMessage;
  onOrderClick?: (orderId: string) => void;
  /** Tin liền trước cũng là sự kiện (cùng ngày) */
  afterEvent?: boolean;
  /** Tin liền sau cũng là sự kiện (cùng ngày) */
  beforeEvent?: boolean;
}> = ({ m, onOrderClick, afterEvent, beforeEvent }) => {
  const pad = `${afterEvent ? 'pt-1' : 'pt-3'} ${beforeEvent ? 'pb-1' : 'pb-3'}`;
  if (!m.system) return null;
  if (m.system.kind === 'notice') {
    return (
      <div className={`flex justify-center px-4 ${pad}`}>
        <span className="text-[11px] text-gray-600 text-center bg-white/90 rounded-full px-3 py-1 shadow-[0_1px_1px_rgba(0,0,0,0.06)]">
          {m.system.reason} <span className="text-gray-400">· {m.time}</span>
        </span>
      </div>
    );
  }
  const start = m.system.kind === 'session_start';
  const order = (
    <button
      type="button"
      onClick={() => onOrderClick?.(m.system!.orderId)}
      className={`font-medium text-gray-700 ${onOrderClick ? 'hover:underline' : 'cursor-default'}`}
    >
      {m.system.orderId}
    </button>
  );
  return (
    <div className={`flex justify-center px-4 ${pad}`}>
      <span className="text-[11px] text-gray-600 text-center bg-white/90 rounded-full px-3 py-1 shadow-[0_1px_1px_rgba(0,0,0,0.06)]">
        {start ? <>Bắt đầu xử lý đơn {order}</> : <>Kết thúc đơn {order}</>}
        <span className="text-gray-400">
          {' '}
          · {m.time} · {m.system.by}
          {m.system.reason ? ` · ${m.system.reason}` : ''}
        </span>
      </span>
    </div>
  );
};

/** Tin ở vị trí i là tin cuối của chuỗi tin liên tiếp (cùng người gửi, cùng ngày, cùng đơn) */
export const isRunEnd = (list: ZaloMessage[], i: number) => {
  const m = list[i];
  const next = list[i + 1];
  if (!next || next.system) return true;
  return !(
    next.isSelf === m.isSelf &&
    next.senderName === m.senderName &&
    Boolean(next.sentByAi) === Boolean(m.sentByAi) &&
    next.date === m.date &&
    messageOrderIds(next).join() === messageOrderIds(m).join()
  );
};

/**
 * Cuộn khung tin: vào hội thoại → xuống cuối; có tin mới khi đang ở cuối (hoặc mình gửi) → tự cuộn;
 * đang xem tin cũ → không kéo xuống, đếm số tin mới cho nút "Về tin mới nhất".
 */
export const useChatScroll = (
  ref: React.RefObject<HTMLDivElement | null>,
  convKey: string,
  count: number,
  lastIsSelf: boolean,
) => {
  const [away, setAway] = useState(false);
  const [newCount, setNewCount] = useState(0);
  const awayRef = useRef(false);
  const prevCount = useRef(count);

  const toBottom = useCallback(
    (smooth = false) => {
      const el = ref.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
      setNewCount(0);
    },
    [ref],
  );

  useEffect(() => {
    prevCount.current = count;
    awayRef.current = false;
    setAway(false);
    setNewCount(0);
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight });
    /* Chỉ tính là đang xem tin cũ khi người dùng cuộn lên; đang cuộn dở xuống cuối thì không tính */
    let lastTop = el.scrollTop;
    const onScroll = () => {
      const far = el.scrollHeight - el.scrollTop - el.clientHeight > 150;
      const isAway = far && (awayRef.current || el.scrollTop < lastTop);
      lastTop = el.scrollTop;
      awayRef.current = isAway;
      setAway(isAway);
      if (!isAway) setNewCount(0);
    };
    /* Ảnh tải xong hoặc khung tin đổi chiều cao (hiện thêm cảnh báo) → vẫn giữ ở cuối */
    const keepBottom = () => {
      if (!awayRef.current) el.scrollTo({ top: el.scrollHeight });
    };
    const observer = new ResizeObserver(keepBottom);
    observer.observe(el);
    el.addEventListener('scroll', onScroll);
    el.addEventListener('load', keepBottom, true);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('load', keepBottom, true);
    };
  }, [convKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const added = count - prevCount.current;
    prevCount.current = count;
    if (added <= 0) return;
    if (!awayRef.current || lastIsSelf) toBottom(true);
    else setNewCount((n) => n + added);
  }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  return { away, newCount, toBottom };
};

/** Nút "Về tin mới nhất" nổi ở góc dưới khung tin */
export const BackToNewest: React.FC<{ show: boolean; newCount: number; onClick: () => void; compact?: boolean }> = ({
  show,
  newCount,
  onClick,
  compact,
}) =>
  show ? (
    <button
      type="button"
      onClick={onClick}
      title="Về tin mới nhất"
      className={`absolute z-10 left-1/2 -translate-x-1/2 ${compact ? 'bottom-2 text-[11px] h-7 px-2.5' : 'bottom-3 text-[12px] h-8 px-3'} rounded-full bg-white text-[#0068FF] font-semibold shadow-md border border-[#C7E0FF] flex items-center gap-1.5 hover:bg-[#E5EFFF]`}
    >
      <ArrowDown size={compact ? 12 : 14} />
      {newCount > 0 ? `${newCount} tin mới` : 'Về tin mới nhất'}
    </button>
  ) : null;

/** Cuộn tới 1 tin trong khung chat và nháy nền để dễ nhận ra */
export const jumpToMessage = (container: HTMLElement | null, msgId: string) => {
  const el = container?.querySelector<HTMLElement>(`[data-msg-id="${msgId}"]`);
  if (!el) return false;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.classList.add('bg-yellow-100/70');
  window.setTimeout(() => el.classList.remove('bg-yellow-100/70'), 1600);
  return true;
};


/* ------------------------------------------------------------------ */
/* Đang soạn tin                                                       */
/* ------------------------------------------------------------------ */
export const TypingDots: React.FC = () => (
  <span className="inline-flex items-end gap-0.5 h-2">
    {[0, 150, 300].map((d) => (
      <span key={d} className="w-1 h-1 rounded-full bg-current animate-bounce" style={{ animationDelay: `${d}ms` }} />
    ))}
  </span>
);

/** Dòng "… đang soạn tin" ở cuối khung chat */
export const TypingIndicator: React.FC<{ name: string; src?: string; compact?: boolean }> = ({ name, src, compact }) => (
  <div className={`flex items-center gap-2 ${compact ? 'px-3' : 'px-4'} pt-3`}>
    <Avatar name={name} src={src} size="w-6 h-6" />
    <div className="px-3 py-2 rounded-lg bg-white text-gray-400 shadow-[0_1px_1px_rgba(0,0,0,0.08)] flex items-center gap-2 text-[12px]">
      <TypingDots />
      <span>{name} đang soạn tin</span>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Tài khoản bị Zalo khóa                                              */
/* ------------------------------------------------------------------ */

/** Thanh đỏ thay ô nhập trên hội thoại của tài khoản bị khóa */
export const AccountLockedNotice: React.FC<{
  conversation: ZaloConversation;
  account?: ZaloAccount;
  onOpen: (conversationId: string) => void;
  compact?: boolean;
}> = ({ conversation, account, onOpen, compact }) => {
  if (account?.status !== 'LOCKED') return null;
  const moved = conversation.movedTo;
  return (
    <div className={`${compact ? 'px-3 py-2 text-[12px]' : 'px-4 py-2.5 text-[13px]'} bg-red-50 border-b border-red-100 text-red-700`}>
      <div className="flex items-start gap-2">
        <ShieldAlert size={compact ? 14 : 16} className="shrink-0 mt-0.5" />
        <div className="min-w-0 flex-1">
          <div>
            Tài khoản <b>{account.displayName}</b> bị Zalo khóa{account.lockedAt ? ` lúc ${account.lockedAt.slice(11)}` : ''}.{' '}
            {moved ? (
              <>
                Hội thoại đã chuyển sang <b>{moved.accountName}</b>.
              </>
            ) : (
              'Không thể gửi và nhận tin trên tài khoản này.'
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {moved ? (
              <button
                type="button"
                onClick={() => onOpen(moved.conversationId)}
                className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-[#0068FF] text-white font-semibold hover:bg-blue-700"
              >
                Mở hội thoại trên {moved.accountName} <ArrowRight size={13} />
              </button>
            ) : (
              conversation.type === 'USER' && (
                <button
                  type="button"
                  onClick={() => {
                    const id = switchConversationAccount(conversation.id, CURRENT_STAFF);
                    if (id) onOpen(id);
                  }}
                  className="inline-flex items-center gap-1 h-7 px-2.5 rounded bg-[#0068FF] text-white font-semibold hover:bg-blue-700"
                >
                  Nhắn khách từ tài khoản khác <ArrowRight size={13} />
                </button>
              )
            )}
            {conversation.phone && (
              <a href={`tel:${conversation.phone}`} className="inline-flex items-center gap-1 font-semibold hover:underline">
                <Phone size={12} /> Gọi {conversation.phone}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Thanh trên hội thoại tiếp nhận từ tài khoản bị khóa */
export const MovedFromBar: React.FC<{ conversation: ZaloConversation; onOpen: (id: string) => void; compact?: boolean }> = ({
  conversation,
  onOpen,
  compact,
}) => {
  const from = conversation.movedFrom;
  if (!from) return null;
  return (
    <div className={`shrink-0 ${compact ? 'px-3 text-[11px]' : 'px-4 text-[12px]'} py-1.5 border-b bg-amber-50 text-amber-800 flex items-center gap-2`}>
      <ShieldAlert size={13} className="shrink-0" />
      <span className="truncate">
        Tiếp nhận từ <b>{from.accountName}</b> (bị Zalo khóa)
      </span>
      <button type="button" onClick={() => onOpen(from.conversationId)} className="ml-auto shrink-0 inline-flex items-center gap-1 font-semibold hover:underline">
        <History size={12} /> Xem lịch sử cũ
      </button>
    </div>
  );
};

/** Thông báo nổi 1 lần khi tài khoản vừa bị khóa */
export const LockAlertToast: React.FC<{ onOpen: (id: string) => void; compact?: boolean }> = ({ onOpen, compact }) => {
  const { lockAlert } = useZaloState();
  useEffect(() => {
    if (!lockAlert) return;
    const t = window.setTimeout(dismissLockAlert, 12000);
    return () => window.clearTimeout(t);
  }, [lockAlert?.nonce]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!lockAlert) return null;
  const n = lockAlert.movedIds.length;
  return (
    <div
      className={`${compact ? 'absolute left-2 right-2 top-14' : 'fixed right-6 top-20 w-[380px]'} z-[120] rounded-lg border border-red-200 bg-white shadow-xl p-3 text-[13px] text-gray-700`}
    >
      <div className="flex items-start gap-2">
        <span className="w-7 h-7 shrink-0 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
          <ShieldAlert size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-gray-900">Tài khoản {lockAlert.accountName} bị Zalo khóa</div>
          <div className="mt-0.5 text-gray-500">
            {n > 0
              ? `Đã tự chuyển ${n} hội thoại cứu hộ sang ${lockAlert.targetName}. Khách sẽ nhận tin giới thiệu từ tài khoản mới.`
              : 'Không có hội thoại cứu hộ nào đang mở trên tài khoản này.'}
          </div>
          {n > 0 && (
            <button
              type="button"
              onClick={() => {
                onOpen(lockAlert.movedIds[0]);
                dismissLockAlert();
              }}
              className="mt-2 font-semibold text-[#0068FF] hover:underline"
            >
              Mở hội thoại
            </button>
          )}
        </div>
        <button type="button" onClick={dismissLockAlert} className="p-0.5 rounded text-gray-400 hover:bg-gray-100">
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

/**
 * Gộp báo lỗi: tin lỗi liên tiếp (tin của mình, cùng lý do, không xen tin khác) → chỉ tin cuối hiện 1 dòng lỗi chung.
 * Trả về: undefined nếu tin không lỗi, null nếu nằm giữa chuỗi, mảng tin của chuỗi nếu là tin cuối.
 */
export const failedGroupAt = (list: ZaloMessage[], i: number): ZaloMessage[] | null | undefined => {
  const m = list[i];
  if (m.status !== 'failed' || m.recalled) return undefined;
  const same = (x?: ZaloMessage) => Boolean(x && !x.system && x.isSelf && !x.recalled && x.status === 'failed' && x.error === m.error);
  if (same(list[i + 1])) return null;
  const group = [m];
  for (let j = i - 1; j >= 0 && same(list[j]); j--) group.unshift(list[j]);
  return group;
};

/* ------------------------------------------------------------------ */
/* Thành viên phiên                                                    */
/* ------------------------------------------------------------------ */
export const staffFullName = (u: string) => ZALO_STAFF.find((s) => s.username === u)?.fullName ?? u;

/** Thanh xám thay ô nhập khi nhân viên chỉ có quyền Xem */
export const ViewOnlyNotice: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div className={`${compact ? 'px-3 py-2 text-[12px]' : 'px-4 py-2.5 text-[13px]'} bg-gray-100 border-b border-gray-200 text-gray-600 flex items-center gap-2`}>
    <Eye size={14} className="shrink-0" /> Bạn chỉ có quyền xem phiên này. Liên hệ chủ phiên để được cấp quyền chat.
  </div>
);

/** Avatar chồng nhau của thành viên phiên (tối đa 3 + "+n") → mở popup Thành viên phiên */
export const SessionMembersStack: React.FC<{ conversationId: string; onClick: () => void }> = ({ conversationId, onClick }) => {
  const { sessions, members } = useZaloState();
  const list = sessionMembersOf(conversationId, sessions, members);
  if (!list.length) return null;
  return (
    <button type="button" onClick={onClick} title="Thành viên phiên" className="shrink-0 flex items-center -space-x-1.5 hover:opacity-80">
      {list.slice(0, 3).map((m) => (
        <span key={m.staff} className="rounded-full ring-2 ring-white">
          <Avatar name={staffFullName(m.staff)} src={senderAvatarUrl(staffFullName(m.staff))} size="w-5 h-5" />
        </span>
      ))}
      {list.length > 3 && (
        <span className="w-5 h-5 rounded-full ring-2 ring-white bg-gray-200 text-[9px] font-bold text-gray-600 flex items-center justify-center">+{list.length - 3}</span>
      )}
    </button>
  );
};

/** Popup Thành viên phiên: chủ phiên / RSA_ADMIN thêm, bỏ, đổi quyền; người khác chỉ xem danh sách */
export const SessionMembersModal: React.FC<{ conversationId: string | null; onClose: () => void; onToast?: (t: string) => void }> = ({
  conversationId,
  onClose,
  onToast,
}) => {
  const { sessions, members } = useZaloState();
  const [picked, setPicked] = useState<string[]>([]);
  const [perm, setPerm] = useState<SessionPermission>('VIEW');
  const [kw, setKw] = useState('');
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  useEffect(() => {
    setPicked([]);
    setPerm('VIEW');
    setKw('');
    setConfirmRemove(null);
  }, [conversationId]);
  if (!conversationId) return null;
  const list = sessionMembersOf(conversationId, sessions, members);
  const manage = canManageMembers(conversationId);
  const inList = new Set(list.map((m) => m.staff));
  const k = kw.trim().toLowerCase();
  const candidates = ZALO_STAFF.filter((s) => !inList.has(s.username) && (!k || `${s.username} ${s.fullName}`.toLowerCase().includes(k)));
  return (
    <div className="fixed inset-0 z-[120] bg-black/30 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-white rounded-lg shadow-xl flex flex-col max-h-[80vh]" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b flex items-center">
          <Users size={16} className="text-gray-500 mr-2" />
          <h3 className="font-bold text-gray-800">Thành viên phiên ({list.length})</h3>
          <button type="button" onClick={onClose} className="ml-auto p-1 rounded hover:bg-gray-100 text-gray-500">
            <X size={16} />
          </button>
        </div>
        <div className="overflow-y-auto">
          {!list.length && <div className="p-4 text-sm text-gray-500">Hội thoại không có phiên đang mở.</div>}
          {list.map((m) => (
            <div key={m.staff} className="px-4 py-2.5 flex items-center gap-3 border-b border-gray-100">
              <Avatar name={staffFullName(m.staff)} src={senderAvatarUrl(staffFullName(m.staff))} size="w-8 h-8" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-gray-800 flex items-center gap-1.5">
                  <span className="truncate">{staffFullName(m.staff)}</span>
                  {m.staff === CURRENT_STAFF && <span className="text-[11px] text-gray-400">(bạn)</span>}
                  {m.isOwner && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded px-1">
                      <Crown size={10} /> Chủ phiên
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-400 truncate">
                  {m.staff} · {m.isOwner ? `Chủ phiên từ ${m.addedAt}` : `Thêm bởi ${m.addedBy} · ${m.addedAt}`}
                </div>
              </div>
              {manage && !m.isOwner ? (
                <>
                  <select
                    value={m.permission}
                    onChange={(e) => {
                      setSessionMemberPermission(conversationId, m.staff, e.target.value as SessionPermission);
                      onToast?.(`Đã đổi quyền của ${staffFullName(m.staff)}`);
                    }}
                    className="h-7 text-[12px] border border-gray-300 rounded px-1 bg-white"
                  >
                    <option value="VIEW">Xem</option>
                    <option value="CHAT">Chat</option>
                  </select>
                  {confirmRemove === m.staff ? (
                    <span className="flex items-center gap-1 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          removeSessionMember(conversationId, m.staff);
                          setConfirmRemove(null);
                          onToast?.(`Đã bỏ ${staffFullName(m.staff)} khỏi phiên`);
                        }}
                        className="px-1.5 py-0.5 rounded bg-red-600 text-white font-bold"
                      >
                        Bỏ
                      </button>
                      <button type="button" onClick={() => setConfirmRemove(null)} className="px-1 text-gray-500 hover:underline">
                        Hủy
                      </button>
                    </span>
                  ) : (
                    <button type="button" title="Bỏ khỏi phiên" onClick={() => setConfirmRemove(m.staff)} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600">
                      <Trash2 size={14} />
                    </button>
                  )}
                </>
              ) : (
                <span className={`text-[11px] font-medium rounded px-1.5 py-0.5 ${m.permission === 'CHAT' ? 'bg-blue-50 text-[#0068FF]' : 'bg-gray-100 text-gray-600'}`}>
                  {m.permission === 'CHAT' ? 'Chat' : 'Xem'}
                </span>
              )}
            </div>
          ))}
        </div>
        {manage && list.length > 0 ? (
          <div className="border-t p-4 space-y-2 bg-gray-50 rounded-b-lg">
            <div className="text-[12px] font-bold text-gray-700">Thêm nhân viên</div>
            <input
              value={kw}
              onChange={(e) => setKw(e.target.value)}
              placeholder="Tìm theo tên / username"
              className="w-full h-8 px-2 text-sm border border-gray-300 rounded bg-white outline-none focus:border-vetc-green"
            />
            <div className="max-h-32 overflow-y-auto bg-white border border-gray-200 rounded">
              {candidates.length === 0 && <div className="p-2 text-[12px] text-gray-400">Không còn nhân viên để thêm</div>}
              {candidates.map((s) => (
                <label key={s.username} className="flex items-center gap-2 px-2 py-1.5 text-[13px] hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={picked.includes(s.username)}
                    onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.username] : p.filter((x) => x !== s.username)))}
                  />
                  <span className="text-gray-800">{s.fullName}</span>
                  <span className="text-gray-400 text-[11px]">{s.username} · {s.team}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center gap-3 text-[13px]">
              <span className="text-gray-600">Quyền:</span>
              {(['VIEW', 'CHAT'] as const).map((p) => (
                <label key={p} className="flex items-center gap-1 cursor-pointer">
                  <input type="radio" checked={perm === p} onChange={() => setPerm(p)} /> {p === 'VIEW' ? 'Xem' : 'Chat'}
                </label>
              ))}
              <button
                type="button"
                disabled={!picked.length}
                onClick={() => {
                  addSessionMembers(conversationId, picked, perm);
                  onToast?.(`Đã thêm ${picked.length} nhân viên vào phiên`);
                  setPicked([]);
                }}
                className="ml-auto h-8 px-3 rounded bg-vetc-green text-white font-bold text-[13px] disabled:opacity-40"
              >
                Thêm
              </button>
            </div>
          </div>
        ) : (
          list.length > 0 && <div className="border-t px-4 py-2.5 text-[12px] text-gray-500">Chỉ chủ phiên và RSA_ADMIN được thêm / bỏ thành viên, đổi quyền.</div>
        )}
      </div>
    </div>
  );
};
