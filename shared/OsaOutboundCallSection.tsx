import React, { useMemo, useRef, useState } from 'react';
import {
  OutboundCallResult,
  OutboundCallTarget,
  buildOsaOutboundCalls,
} from '../data/osaOutboundCallMock';

export const CALL_TARGET_LABEL: Record<OutboundCallTarget, string> = {
  customer: 'Khách hàng',
  driver: 'Tài xế',
};

export const CALL_RESULT: Record<OutboundCallResult, { label: string; pill: string }> = {
  ANSWERED: { label: 'Đã nghe máy', pill: 'border-green-200 bg-green-50 text-green-700' },
  NO_ANSWER: { label: 'Không nghe máy', pill: 'border-amber-200 bg-amber-50 text-amber-700' },
  BUSY: { label: 'Máy bận', pill: 'border-red-200 bg-red-50 text-red-700' },
  REJECTED: { label: 'Từ chối', pill: 'border-orange-200 bg-orange-50 text-orange-700' },
  FAILED: { label: 'Lỗi cuộc gọi', pill: 'border-rose-300 bg-rose-100 text-rose-800' },
  UNKNOWN: { label: 'Không xác định', pill: 'border-gray-200 bg-gray-50 text-gray-600' },
};

const FILTERS: { id: 'all' | OutboundCallTarget; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'customer', label: CALL_TARGET_LABEL.customer },
  { id: 'driver', label: CALL_TARGET_LABEL.driver },
];

export const formatCallDuration = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

const OsaOutboundCallSection: React.FC<{
  orderId?: string;
  statusId: string;
  customerName: string;
  customerPhone: string;
  driverName: string;
  driverPhone: string;
}> = ({ orderId, statusId, customerName, customerPhone, driverName, driverPhone }) => {
  const [target, setTarget] = useState<'all' | OutboundCallTarget>('all');
  const playingRef = useRef<HTMLAudioElement | null>(null);

  const calls = useMemo(
    () => buildOsaOutboundCalls(statusId, { orderId, customerName, customerPhone, driverName, driverPhone }),
    [orderId, statusId, customerName, customerPhone, driverName, driverPhone]
  );
  const visible = target === 'all' ? calls : calls.filter((call) => call.target === target);

  // Chỉ phát một bản ghi âm tại một thời điểm
  const handlePlay = (audio: HTMLAudioElement) => {
    if (playingRef.current && playingRef.current !== audio) playingRef.current.pause();
    playingRef.current = audio;
  };

  if (calls.length === 0) {
    return <div className="px-4 py-8 text-center text-[13px] text-gray-500">OSA chưa gọi ra cuộc nào cho đơn này</div>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-1 px-3 py-2.5">
        {FILTERS.map((item) => {
          const count = item.id === 'all' ? calls.length : calls.filter((call) => call.target === item.id).length;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={target === item.id}
              onClick={() => setTarget(item.id)}
              className={`rounded-full px-3 py-1 text-[13px] font-medium transition-colors ${
                target === item.id ? 'bg-[#00A859] text-white' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {item.label} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="border-t border-gray-200 px-4 py-8 text-center text-[13px] text-gray-500">
          Không có cuộc gọi khớp bộ lọc
        </div>
      ) : (
        <ul className="divide-y divide-gray-200 border-t border-gray-200 text-[13px] text-gray-700">
          {visible.map((call) => {
            const connected = call.result === 'ANSWERED';
            return (
              <li key={call.id} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                  <span className="w-36 shrink-0 tabular-nums text-gray-500">{call.startedAt}</span>
                  <div className="min-w-[200px] flex-1">
                    <div className="font-semibold text-gray-900">
                      {call.calleeName} <span className="font-normal text-gray-500">({CALL_TARGET_LABEL[call.target]})</span>
                    </div>
                    <div className="tabular-nums text-gray-600">{call.calleePhone}</div>
                  </div>
                  <div className="w-40">
                    <div>{call.agent}</div>
                    <div className="text-gray-500">Máy lẻ {call.extension}</div>
                  </div>
                  <span className="w-32">
                    <span className={`inline-flex rounded-md border px-1.5 py-1 text-[11px] font-medium leading-none ${CALL_RESULT[call.result].pill}`}>
                      {CALL_RESULT[call.result].label}
                    </span>
                  </span>
                  <span className="w-12 tabular-nums">{connected ? formatCallDuration(call.durationSec) : '—'}</span>
                  <div className="w-72 max-w-full">
                    {connected &&
                      (call.recordingUrl ? (
                        <audio
                          controls
                          preload="none"
                          src={call.recordingUrl}
                          aria-label={`Ghi âm cuộc gọi tới ${call.calleeName} lúc ${call.startedAt}`}
                          onPlay={(e) => handlePlay(e.currentTarget)}
                          className="h-9 w-full"
                        />
                      ) : (
                        <span className="text-gray-500">Không có bản ghi âm</span>
                      ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default OsaOutboundCallSection;
