import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { AlertTriangle, FileText, Image as ImageIcon, Maximize2, Minimize2, Paperclip, Smile, Sticker, X, Zap } from 'lucide-react';
import { QUICK_REPLIES, type ZaloAttachment, type ZaloMessage } from '../../data/zaloChatMockData';
import { messagePreview } from './zaloChatShared';

const EMOJIS = ['😀', '😂', '😊', '😍', '🥰', '😘', '😉', '😎', '🤔', '😅', '😢', '😭', '😡', '😱', '🙏', '👍', '👎', '👌', '👏', '💪', '❤️', '🔥', '🎉', '✅', '🚗', '🛻', '🔧', '⛽', '📍', '⏰'];
const STICKERS = ['👍', '🙏', '❤️', '😂', '😮', '😢', '🎉', '🚗', '🛻', '✅', '⏰', '📍'];

export type ZaloComposerHandle = { focus: () => void };

type Props = {
  recipientName: string;
  disabled?: boolean;
  disabledReason?: string;
  /** Chữ trong ô nhập khi bị khóa */
  disabledPlaceholder?: string;
  quoteMsg: ZaloMessage | null;
  onCancelQuote: () => void;
  onSend: (partial: Partial<ZaloMessage>) => void;
  compact?: boolean;
  /** Cảnh báo hiển thị phía trên thanh công cụ (vd: khách chặn người lạ) */
  notice?: React.ReactNode;
};

type PendingFile = ZaloAttachment & { id: string };

const fmtSize = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

/**
 * Ô soạn tin kiểu Zalo:
 * - Thanh công cụ: Sticker · Ảnh · File · Tin nhắn nhanh
 * - Ô nhập không viền, tự giãn chiều cao; Enter gửi, Shift+Enter xuống dòng
 * - Gõ "/" ở đầu để chọn tin nhắn nhanh
 * - Bên phải: Emoji, và 👍 (gửi nhanh) khi ô trống → đổi thành "GỬI" khi đã nhập
 * - Ảnh / file chọn, dán hoặc kéo thả vào → nằm chờ trong ô nhập, bấm GỬI mới gửi
 * - Nút mở rộng: ô nhập cao hơn để soát tin dài (Enter xuống dòng, Ctrl/⌘+Enter gửi)
 */
const ZaloComposer = forwardRef<ZaloComposerHandle, Props>(
  ({ recipientName, disabled, disabledReason, disabledPlaceholder, quoteMsg, onCancelQuote, onSend, compact, notice }, ref) => {
    const [draft, setDraft] = useState('');
    const [panel, setPanel] = useState<null | 'sticker' | 'emoji' | 'quick'>(null);
    const [quickIndex, setQuickIndex] = useState(0);
    const [expanded, setExpanded] = useState(false);
    const [pending, setPending] = useState<PendingFile[]>([]);
    const [dragOver, setDragOver] = useState(false);
    const textRef = useRef<HTMLTextAreaElement>(null);
    const imageInput = useRef<HTMLInputElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);

    useImperativeHandle(ref, () => ({ focus: () => textRef.current?.focus() }));

    /* Tự giãn ô nhập theo nội dung */
    useEffect(() => {
      const el = textRef.current;
      if (!el) return;
      if (expanded) {
        el.style.height = '';
        return;
      }
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, compact ? 96 : 140)}px`;
    }, [draft, compact, expanded]);

    useEffect(() => {
      if (quoteMsg) textRef.current?.focus();
    }, [quoteMsg]);

    const slashQuery = draft.startsWith('/') ? draft.slice(1).toLowerCase() : null;
    const quickItems = useMemo(() => {
      const q = slashQuery ?? '';
      return QUICK_REPLIES.filter((x) => x.toLowerCase().includes(q));
    }, [slashQuery]);
    const showQuick = panel === 'quick' || slashQuery !== null;

    useEffect(() => setQuickIndex(0), [slashQuery]);

    const closePanels = () => setPanel(null);

    /** Gửi lần lượt các ảnh/file đang chờ, sau đó là nội dung chữ */
    const sendAll = () => {
      const text = draft.trim();
      if ((!text && pending.length === 0) || disabled) return;
      /* Chỉ tin đầu tiên mang phần trả lời (quote) */
      const parts: Partial<ZaloMessage>[] = [
        ...pending.map(({ id: _id, ...attachment }) => ({ attachment })),
        ...(text ? [{ text }] : []),
      ];
      parts.forEach((p, i) => onSend(i === 0 ? p : { ...p, quote: undefined }));
      setPending([]);
      setDraft('');
      setExpanded(false);
      textRef.current?.focus();
    };

    const addFiles = (files: File[]) => {
      if (disabled || files.length === 0) return;
      setPending((prev) => [
        ...prev,
        ...files.map((file, i) => {
          const isImage = file.type.startsWith('image/');
          const isVideo = file.type.startsWith('video/');
          return {
            id: `${Date.now()}-${i}-${file.name}`,
            kind: isImage ? ('image' as const) : isVideo ? ('video' as const) : ('file' as const),
            name: file.name || (isImage ? 'anh-dan.png' : 'tep-dan'),
            size: fmtSize(file.size),
            url: isImage || isVideo ? URL.createObjectURL(file) : undefined,
          };
        }),
      ]);
      textRef.current?.focus();
    };

    const removePending = (id: string) =>
      setPending((prev) => {
        const item = prev.find((x) => x.id === id);
        if (item?.url) URL.revokeObjectURL(item.url);
        return prev.filter((x) => x.id !== id);
      });

    const pickQuick = (q: string) => {
      setDraft(q);
      closePanels();
      textRef.current?.focus();
    };

    const insertEmoji = (e: string) => {
      const el = textRef.current;
      const start = el?.selectionStart ?? draft.length;
      const end = el?.selectionEnd ?? draft.length;
      const next = draft.slice(0, start) + e + draft.slice(end);
      setDraft(next);
      requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(start + e.length, start + e.length);
      });
    };

    const onPickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? []) as File[];
      e.target.value = '';
      addFiles(files);
    };

    const onPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
      const files = Array.from(e.clipboardData.files) as File[];
      if (files.length === 0 || disabled) return;
      e.preventDefault();
      addFiles(files);
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (showQuick && quickItems.length) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setQuickIndex((i) => (i + 1) % quickItems.length);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setQuickIndex((i) => (i - 1 + quickItems.length) % quickItems.length);
          return;
        }
        if (e.key === 'Enter' && !e.shiftKey && slashQuery !== null) {
          e.preventDefault();
          pickQuick(quickItems[quickIndex]);
          return;
        }
      }
      if (e.key === 'Escape') {
        if (panel || slashQuery !== null) {
          closePanels();
          if (slashQuery !== null) setDraft('');
        } else if (expanded) setExpanded(false);
        else if (quoteMsg) onCancelQuote();
        return;
      }
      if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
      /* Mở rộng: Enter xuống dòng, Ctrl/⌘+Enter gửi. Thường: Enter gửi, Shift+Enter xuống dòng */
      const wantSend = expanded ? e.ctrlKey || e.metaKey : !e.shiftKey;
      if (wantSend) {
        e.preventDefault();
        sendAll();
      }
    };

    const toolBtn = (key: string, icon: React.ReactNode, title: string, onClick: () => void, active = false) => (
      <button
        key={key}
        type="button"
        disabled={disabled}
        onClick={onClick}
        title={title}
        className={`${compact ? 'w-8 h-8' : 'w-9 h-9'} rounded flex items-center justify-center disabled:opacity-40 ${
          active ? 'bg-[#E5EFFF] text-[#0068FF]' : 'text-[#5A6981] hover:bg-gray-100'
        }`}
      >
        {icon}
      </button>
    );

    const iconSize = compact ? 18 : 20;
    const hasContent = draft.trim().length > 0 || pending.length > 0;

    return (
      <div
        className={`shrink-0 border-t bg-white relative ${dragOver ? 'ring-2 ring-inset ring-[#0068FF]' : ''}`}
        onDragOver={(e) => {
          if (disabled || !e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          if (disabled) return;
          e.preventDefault();
          setDragOver(false);
          addFiles(Array.from(e.dataTransfer.files) as File[]);
        }}
      >
        {(panel === 'sticker' || panel === 'emoji' || panel === 'quick') && (
          <div className="fixed inset-0 z-10" onClick={closePanels} />
        )}

        {disabled && disabledReason !== '' && (
          <div className="px-3 py-1.5 text-[12px] text-red-600 bg-red-50 border-b border-red-100 flex items-center gap-2">
            <AlertTriangle size={13} /> {disabledReason ?? 'Không thể gửi tin'}
          </div>
        )}

        {notice}

        {/* Thanh công cụ */}
        <div className={`flex items-center gap-0.5 border-b ${compact ? 'px-1.5 h-10' : 'px-2 h-11'}`}>
          {toolBtn('sticker', <Sticker size={iconSize} />, 'Gửi sticker', () => setPanel((p) => (p === 'sticker' ? null : 'sticker')), panel === 'sticker')}
          {toolBtn('image', <ImageIcon size={iconSize} />, 'Gửi hình ảnh / video', () => imageInput.current?.click())}
          {toolBtn('file', <Paperclip size={iconSize} />, 'Đính kèm file', () => fileInput.current?.click())}
          {toolBtn('quick', <Zap size={iconSize} />, 'Tin nhắn nhanh (gõ / để chọn)', () => setPanel((p) => (p === 'quick' ? null : 'quick')), showQuick)}
          <input ref={imageInput} type="file" accept="image/*,video/*" multiple hidden onChange={onPickFile} />
          <input ref={fileInput} type="file" multiple hidden onChange={onPickFile} />
          <div className="ml-auto flex items-center gap-2">
            {expanded && !compact && <span className="hidden xl:inline whitespace-nowrap text-[11px] text-gray-400">Enter xuống dòng · Ctrl/⌘+Enter để gửi</span>}
            {toolBtn(
              'expand',
              expanded ? <Minimize2 size={iconSize - 2} /> : <Maximize2 size={iconSize - 2} />,
              expanded ? 'Thu nhỏ ô nhập' : 'Mở rộng ô nhập để soát tin dài',
              () => {
                setExpanded((v) => !v);
                requestAnimationFrame(() => textRef.current?.focus());
              },
              expanded,
            )}
          </div>
        </div>

        {/* Popup sticker */}
        {panel === 'sticker' && (
          <div className="absolute bottom-full left-2 mb-1 z-20 w-72 rounded-lg border bg-white shadow-lg p-2">
            <div className="px-1 pb-1.5 text-[11px] font-semibold text-gray-400">Sticker</div>
            <div className="grid grid-cols-6 gap-1">
              {STICKERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    onSend({ sticker: s });
                    closePanels();
                  }}
                  className="h-11 rounded hover:bg-gray-100 text-3xl leading-none"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Popup tin nhắn nhanh (nút ⚡ hoặc gõ "/") */}
        {showQuick && (
          <div className={`absolute bottom-full left-2 right-2 mb-1 z-20 rounded-lg border bg-white shadow-lg overflow-hidden ${compact ? '' : 'max-w-[480px]'}`}>
            <div className="px-3 py-1.5 text-[11px] font-semibold text-gray-400 border-b flex items-center justify-between">
              <span>Tin nhắn nhanh</span>
              <span className="font-normal">↑↓ chọn · Enter dùng · Esc đóng</span>
            </div>
            {quickItems.map((q, i) => (
              <button
                key={q}
                type="button"
                onMouseEnter={() => setQuickIndex(i)}
                onClick={() => pickQuick(q)}
                className={`w-full text-left px-3 py-2 text-[13px] text-gray-700 border-b last:border-b-0 ${
                  i === quickIndex ? 'bg-[#E5EFFF]' : 'hover:bg-gray-50'
                }`}
              >
                {q}
              </button>
            ))}
            {quickItems.length === 0 && <div className="px-3 py-3 text-[13px] text-gray-400">Không có tin nhắn nhanh phù hợp</div>}
          </div>
        )}

        {/* Trả lời tin */}
        {quoteMsg && (
          <div className="mx-3 mt-2 flex items-start gap-2 px-2.5 py-1.5 rounded bg-[#EAEDF0] border-l-[3px] border-[#0068FF]">
            <div className="min-w-0 flex-1 text-[12px]">
              <div className="font-semibold text-[#081C36]">Trả lời {quoteMsg.isSelf ? 'chính mình' : quoteMsg.senderName}</div>
              <div className="text-gray-500 truncate">{messagePreview(quoteMsg).replace(/^Bạn: /, '')}</div>
            </div>
            <button type="button" onClick={onCancelQuote} className="text-gray-400 hover:text-gray-600" title="Hủy trả lời">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Ảnh / file chờ gửi */}
        {pending.length > 0 && (
          <div className={`flex flex-wrap gap-2 ${compact ? 'px-3 pt-2' : 'px-4 pt-2.5'}`}>
            {pending.map((f) => (
              <div key={f.id} className="relative group/pending">
                {f.kind === 'video' && f.url ? (
                  <video
                    src={f.url}
                    muted
                    title={f.name}
                    className={`${compact ? 'w-14 h-14' : 'w-20 h-20'} rounded-lg object-cover border border-gray-200 bg-black`}
                  />
                ) : f.kind === 'image' && f.url ? (
                  <img
                    src={f.url}
                    alt={f.name}
                    title={f.name}
                    className={`${compact ? 'w-14 h-14' : 'w-20 h-20'} rounded-lg object-cover border border-gray-200`}
                  />
                ) : (
                  <div className={`${compact ? 'h-14 w-40' : 'h-20 w-48'} rounded-lg border border-gray-200 bg-gray-50 flex items-center gap-2 px-2`}>
                    <div className="w-8 h-8 shrink-0 rounded bg-[#0068FF] text-white flex items-center justify-center">
                      <FileText size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[#081C36] truncate">{f.name}</div>
                      <div className="text-[11px] text-gray-400">{f.size}</div>
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removePending(f.id)}
                  title="Bỏ"
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-gray-700 text-white flex items-center justify-center hover:bg-gray-900"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Ô nhập */}
        <div className={`flex items-end gap-1 ${compact ? 'pl-3 pr-1.5 py-1.5' : 'pl-4 pr-2 py-2'}`}>
          <textarea
            ref={textRef}
            value={draft}
            disabled={disabled}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            rows={1}
            placeholder={
              disabled
                ? disabledPlaceholder ?? 'Không thể gửi tin'
                : pending.length
                ? 'Thêm nội dung kèm theo (không bắt buộc)'
                : `Nhập /, tin nhắn tới ${recipientName}`
            }
            className={`flex-1 min-w-0 resize-none border-0 ${expanded ? (compact ? 'h-56 overflow-y-auto' : 'h-[40vh] overflow-y-auto') : ''} outline-none bg-transparent text-[#081C36] placeholder:text-gray-400 disabled:cursor-not-allowed ${
              compact ? 'text-[13px] py-1.5' : 'text-[15px] py-2'
            }`}
          />
          <div className="relative shrink-0">
            {toolBtn('emoji', <Smile size={iconSize + 2} />, 'Biểu tượng cảm xúc', () => setPanel((p) => (p === 'emoji' ? null : 'emoji')), panel === 'emoji')}
            {panel === 'emoji' && (
              <div className="absolute bottom-full right-0 mb-1 z-20 w-64 rounded-lg border bg-white shadow-lg p-2 grid grid-cols-8 gap-0.5">
                {EMOJIS.map((e) => (
                  <button key={e} type="button" onClick={() => insertEmoji(e)} className="h-7 rounded hover:bg-gray-100 text-lg leading-none">
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>
          {hasContent ? (
            <button
              type="button"
              onClick={sendAll}
              disabled={disabled}
              className={`shrink-0 ${compact ? 'h-8 px-2 text-[13px]' : 'h-9 px-3 text-sm'} rounded font-bold text-[#0068FF] hover:bg-[#E5EFFF] disabled:opacity-40`}
            >
              GỬI
            </button>
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSend({ sticker: '👍' })}
              title="Gửi nhanh biểu tượng thích"
              className={`shrink-0 ${compact ? 'w-8 h-8 text-xl' : 'w-9 h-9 text-2xl'} rounded flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 leading-none`}
            >
              👍
            </button>
          )}
        </div>
      </div>
    );
  },
);

ZaloComposer.displayName = 'ZaloComposer';

export default ZaloComposer;
