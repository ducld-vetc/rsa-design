import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronRight, FileText, Image as ImageIcon, Link2, Play, Search } from 'lucide-react';
import type { ZaloMessage } from '../../data/zaloChatMockData';

type Tab = 'media' | 'file' | 'link';

const TAB_LABEL: Record<Tab, string> = { media: 'Ảnh/Video', file: 'File', link: 'Link' };

const ofTab = (m: ZaloMessage, tab: Tab) => {
  if (m.recalled || m.system) return false;
  if (tab === 'media') return m.attachment?.kind === 'image' || m.attachment?.kind === 'video';
  if (tab === 'file') return m.attachment?.kind === 'file';
  return Boolean(m.link);
};

const searchText = (m: ZaloMessage) =>
  [m.attachment?.name, m.link?.title, m.link?.url, m.senderName, m.sentByStaff, m.orderId].filter(Boolean).join(' ').toLowerCase();

const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

/* ---------------- Ô thu nhỏ ---------------- */
const MediaThumb: React.FC<{ m: ZaloMessage; onClick: () => void }> = ({ m, onClick }) => {
  const a = m.attachment!;
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${a.name} · ${m.senderName} · ${m.date} ${m.time}`}
      className="relative aspect-square rounded overflow-hidden bg-gray-100 hover:opacity-90"
    >
      {a.kind === 'image' && a.url ? (
        <img src={a.url} alt={a.name} className="w-full h-full object-cover" />
      ) : a.kind === 'video' && a.url ? (
        <video src={a.url} muted className="w-full h-full object-cover bg-black" />
      ) : (
        <span className={`w-full h-full flex items-center justify-center ${a.previewColor ?? 'bg-gray-200'} ${a.kind === 'video' ? 'text-white' : 'text-gray-500'}`}>
          {a.kind === 'image' && <ImageIcon size={18} />}
        </span>
      )}
      {a.kind === 'video' && (
        <>
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="w-7 h-7 rounded-full bg-white/85 text-gray-800 flex items-center justify-center">
              <Play size={13} className="ml-0.5" fill="currentColor" />
            </span>
          </span>
          {a.duration && <span className="absolute bottom-0.5 right-1 text-[10px] text-white font-medium drop-shadow">{a.duration}</span>}
        </>
      )}
    </button>
  );
};

const FileRow: React.FC<{ m: ZaloMessage; onClick: () => void }> = ({ m, onClick }) => (
  <button type="button" onClick={onClick} className="w-full flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-gray-50 text-left">
    <span className="w-9 h-9 shrink-0 rounded bg-[#0068FF] text-white flex items-center justify-center">
      <FileText size={17} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block text-[13px] font-medium text-gray-800 truncate">{m.attachment?.name}</span>
      <span className="block text-[11px] text-gray-400 truncate">
        {m.attachment?.size ? `${m.attachment.size} · ` : ''}
        {m.date.slice(0, 5)} {m.time}
      </span>
    </span>
  </button>
);

const LinkRow: React.FC<{ m: ZaloMessage; onClick: () => void }> = ({ m, onClick }) => (
  <div className="flex items-center gap-2.5 px-1.5 py-1.5 rounded hover:bg-gray-50">
    <span className="w-9 h-9 shrink-0 rounded bg-gray-100 text-gray-500 flex items-center justify-center">
      <Link2 size={16} />
    </span>
    <button type="button" onClick={onClick} className="min-w-0 flex-1 text-left" title="Xem trong hội thoại">
      <span className="block text-[13px] font-medium text-gray-800 truncate">{m.link?.title}</span>
      <span className="block text-[11px] text-[#0068FF] truncate">{domainOf(m.link?.url ?? '')}</span>
    </button>
    <a
      href={m.link?.url}
      target="_blank"
      rel="noreferrer"
      className="shrink-0 text-[11px] text-gray-400 hover:text-gray-700 hover:underline"
      title={m.link?.url}
    >
      Mở
    </a>
  </div>
);

/**
 * Kho lưu trữ của hội thoại (giống Zalo): Ảnh/Video · File · Link.
 * - Xem nhanh vài mục mới nhất ở cột thông tin
 * - "Xem tất cả" → tra cứu theo tên file, tiêu đề/đường link, người gửi, mã đơn; nhóm theo ngày
 * - Bấm một mục → cuộn tới tin đó trong khung chat
 */
const ZaloMediaPanel: React.FC<{
  messages: ZaloMessage[];
  onJump: (msgId: string) => void;
  /** Đang mở kho lưu trữ đầy đủ (thay cho nội dung cột) */
  browsing: Tab | null;
  onBrowse: (tab: Tab | null) => void;
}> = ({ messages, onJump, browsing, onBrowse }) => {
  const [open, setOpen] = useState<Record<Tab, boolean>>({ media: true, file: true, link: true });
  const [keyword, setKeyword] = useState('');

  const byTab = useMemo(() => {
    const newest = [...messages].reverse();
    return {
      media: newest.filter((m) => ofTab(m, 'media')),
      file: newest.filter((m) => ofTab(m, 'file')),
      link: newest.filter((m) => ofTab(m, 'link')),
    } as Record<Tab, ZaloMessage[]>;
  }, [messages]);

  /* ---------------- Kho lưu trữ đầy đủ + tra cứu ---------------- */
  if (browsing) {
    const q = keyword.trim().toLowerCase();
    const items = byTab[browsing].filter((m) => !q || searchText(m).includes(q));
    const groups: { date: string; items: ZaloMessage[] }[] = [];
    items.forEach((m) => {
      const g = groups[groups.length - 1];
      if (g && g.date === m.date) g.items.push(m);
      else groups.push({ date: m.date, items: [m] });
    });
    return (
      <div className="flex flex-col min-h-0 h-full">
        <div className="shrink-0 flex items-center gap-1 px-2 h-11 border-b">
          <button type="button" onClick={() => onBrowse(null)} className="p-1.5 rounded hover:bg-gray-100 text-gray-600" title="Quay lại">
            <ArrowLeft size={16} />
          </button>
          <span className="text-sm font-semibold text-gray-800">Kho lưu trữ</span>
        </div>
        <div className="shrink-0 flex border-b">
          {(Object.keys(TAB_LABEL) as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onBrowse(t)}
              className={`flex-1 py-2 text-[12px] font-semibold border-b-2 ${
                browsing === t ? 'border-[#0068FF] text-[#0068FF]' : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {TAB_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="shrink-0 p-2.5">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={browsing === 'link' ? 'Tìm tiêu đề, đường link, người gửi' : 'Tìm tên file, người gửi, mã đơn'}
              className="w-full h-8 pl-8 pr-2 rounded border text-[12px] outline-none focus:border-[#0068FF]"
            />
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar px-2.5 pb-3 space-y-3">
          {groups.map((g) => (
            <div key={g.date}>
              <div className="text-[11px] font-semibold text-gray-500 mb-1.5">Ngày {g.date}</div>
              {browsing === 'media' ? (
                <div className="grid grid-cols-3 gap-1">
                  {g.items.map((m) => (
                    <MediaThumb key={m.msgId} m={m} onClick={() => onJump(m.msgId)} />
                  ))}
                </div>
              ) : (
                <div>
                  {g.items.map((m) =>
                    browsing === 'file' ? (
                      <FileRow key={m.msgId} m={m} onClick={() => onJump(m.msgId)} />
                    ) : (
                      <LinkRow key={m.msgId} m={m} onClick={() => onJump(m.msgId)} />
                    ),
                  )}
                </div>
              )}
            </div>
          ))}
          {items.length === 0 && (
            <div className="py-8 text-center text-[12px] text-gray-400">
              {q ? 'Không tìm thấy kết quả phù hợp' : `Chưa có ${TAB_LABEL[browsing].toLowerCase()} nào`}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ---------------- Xem nhanh ---------------- */
  const section = (tab: Tab, body: React.ReactNode) => {
    const list = byTab[tab];
    return (
      <div className="border-t">
        <button
          type="button"
          onClick={() => setOpen((o) => ({ ...o, [tab]: !o[tab] }))}
          className="w-full flex items-center justify-between px-3 py-2.5 text-[13px] font-semibold text-gray-800 hover:bg-gray-50"
        >
          <span>
            {TAB_LABEL[tab]}
            {list.length > 0 && <span className="ml-1 font-normal text-gray-400">{list.length}</span>}
          </span>
          {open[tab] ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
        </button>
        {open[tab] && (
          <div className="px-3 pb-3">
            {list.length === 0 ? (
              <div className="text-[12px] text-gray-400">Chưa có {TAB_LABEL[tab].toLowerCase()} được chia sẻ</div>
            ) : (
              <>
                {body}
                <button
                  type="button"
                  onClick={() => {
                    setKeyword('');
                    onBrowse(tab);
                  }}
                  className="mt-2 w-full h-8 rounded bg-gray-100 text-[12px] font-semibold text-gray-700 hover:bg-gray-200"
                >
                  Xem tất cả
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      {section(
        'media',
        <div className="grid grid-cols-4 gap-1">
          {byTab.media.slice(0, 8).map((m) => (
            <MediaThumb key={m.msgId} m={m} onClick={() => onJump(m.msgId)} />
          ))}
        </div>,
      )}
      {section(
        'file',
        <div>
          {byTab.file.slice(0, 3).map((m) => (
            <FileRow key={m.msgId} m={m} onClick={() => onJump(m.msgId)} />
          ))}
        </div>,
      )}
      {section(
        'link',
        <div>
          {byTab.link.slice(0, 3).map((m) => (
            <LinkRow key={m.msgId} m={m} onClick={() => onJump(m.msgId)} />
          ))}
        </div>,
      )}
    </div>
  );
};

export type { Tab as ZaloMediaTab };
export default ZaloMediaPanel;
