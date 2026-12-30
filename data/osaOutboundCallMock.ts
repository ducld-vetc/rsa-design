import { actionLogStage } from './rescueOrderActionLogMock';

/** Đối tượng được OSA gọi tới */
export type OutboundCallTarget = 'customer' | 'driver';

/** Trạng thái cuộc gọi theo mã tổng đài trả về */
export type OutboundCallResult = 'ANSWERED' | 'NO_ANSWER' | 'BUSY' | 'REJECTED' | 'FAILED' | 'UNKNOWN';

export type OutboundCall = {
  id: string;
  startedAt: string;
  /** Tài khoản OSA thực hiện cuộc gọi */
  agent: string;
  extension: string;
  target: OutboundCallTarget;
  calleeName: string;
  calleePhone: string;
  result: OutboundCallResult;
  /** Thời lượng đàm thoại (giây), 0 khi không kết nối */
  durationSec: number;
  recordingUrl?: string;
  /** Giai đoạn đơn (actionLogStage) mà từ đó cuộc gọi đã phát sinh */
  minStage: number;
};

type CallContext = {
  orderId?: string;
  customerName: string;
  customerPhone: string;
  driverName: string;
  driverPhone: string;
};

// Bản ghi âm mẫu, dùng chung với màn Giám sát cứu hộ
export const DEMO_CALL_AUDIO = 'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';

const DEMO_AGENTS = [
  { agent: 'rsa_test1', extension: '1021' },
  { agent: 'hieund2', extension: '1022' },
  { agent: 'osa_demo1', extension: '1023' },
  { agent: 'osa_demo2', extension: '1024' },
  { agent: 'osa_demo3', extension: '1025' },
];

/** Đơn mẫu trên danh sách lệch nhau vài phút và khác OSA, để một OSA không gọi hai cuộc cùng lúc */
const demoOrderNo = (orderId = '') => Number(/^RS1260203(\d{2})$/.exec(orderId)?.[1] ?? 0);

const shiftMinutes = (stamp: string, minutes: number) => {
  const [date, time] = stamp.split(' ');
  const [h, m] = time.split(':').map(Number);
  const total = h * 60 + m + minutes;
  return `${date} ${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

/** Mock cuộc gọi ra của OSA theo đơn, mới nhất trước. Thay bằng dữ liệu tổng đài khi có API. */
export function buildOsaOutboundCalls(statusId: string, ctx: CallContext): OutboundCall[] {
  const { stage } = actionLogStage(statusId);
  const orderNo = demoOrderNo(ctx.orderId);
  const agent = DEMO_AGENTS[orderNo % DEMO_AGENTS.length];
  const customer = { target: 'customer' as const, calleeName: ctx.customerName, calleePhone: ctx.customerPhone };
  const driver = { target: 'driver' as const, calleeName: ctx.driverName, calleePhone: ctx.driverPhone };

  const calls: OutboundCall[] = [
    {
      id: 'call-6', startedAt: '02/02/2026 15:58', ...agent, ...customer,
      result: 'ANSWERED', durationSec: 34, recordingUrl: DEMO_CALL_AUDIO, minStage: 8,
    },
    {
      id: 'call-5', startedAt: '02/02/2026 14:27', ...agent, ...driver,
      result: 'ANSWERED', durationSec: 41, recordingUrl: DEMO_CALL_AUDIO, minStage: 5,
    },
    {
      id: 'call-4', startedAt: '02/02/2026 14:25', ...agent, ...driver,
      result: 'BUSY', durationSec: 0, minStage: 5,
    },
    {
      id: 'call-8', startedAt: '02/02/2026 14:21', ...agent, ...driver,
      result: 'REJECTED', durationSec: 0, minStage: 5,
    },
    {
      id: 'call-7', startedAt: '02/02/2026 14:19', ...agent, ...driver,
      result: 'FAILED', durationSec: 0, minStage: 5,
    },
    {
      id: 'call-3', startedAt: '02/02/2026 14:18', ...agent, ...driver,
      result: 'UNKNOWN', durationSec: 0, minStage: 5,
    },
    {
      id: 'call-2', startedAt: '02/02/2026 13:46', ...agent, ...customer,
      result: 'ANSWERED', durationSec: 68, recordingUrl: DEMO_CALL_AUDIO, minStage: 2,
    },
    {
      id: 'call-1', startedAt: '02/02/2026 13:43', ...agent, ...customer,
      result: 'NO_ANSWER', durationSec: 0, minStage: 2,
    },
  ];

  return calls
    .filter((call) => call.minStage <= stage)
    .map((call) => ({ ...call, startedAt: shiftMinutes(call.startedAt, orderNo) }));
}
