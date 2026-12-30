/**
 * Toàn bộ cuộc gọi ra qua tổng đài nội bộ, theo bảng sip_call_log.
 * Cuộc gọi gắn đơn dùng chung dữ liệu với section "Cuộc gọi ra của OSA" ở Chi tiết đơn cứu hộ.
 */
import { DEMO_ORDERS, type DemoOrderRow } from './orderListDemoData';
import { DEMO_CALL_AUDIO, buildOsaOutboundCalls, type OutboundCall } from './osaOutboundCallMock';

export interface CallRecord extends Omit<OutboundCall, 'target' | 'minStage'> {
  agentRole: 'ADMIN' | 'OSA' | 'CSKH';
  /** Trống khi người gọi tự bấm số, không gọi từ đơn */
  target?: OutboundCall['target'];
  order?: DemoOrderRow;
}

const orderCalls: CallRecord[] = DEMO_ORDERS.flatMap((order) =>
  buildOsaOutboundCalls(order.portalStatusId, {
    orderId: order.orderId,
    customerName: order.customer.name,
    customerPhone: order.customer.phone,
    driverName: 'Nguyễn Văn Tài',
    driverPhone: '0911222333',
  }).map(({ minStage: _minStage, ...call }) => ({
    ...call,
    id: `${order.orderId}-${call.id}`,
    agentRole: 'OSA' as const,
    order,
  })),
);

/** Cuộc gọi tự bấm số: không có đơn, không có loại và tên người nghe */
const dialedCalls: CallRecord[] = [
  { id: 'dial-1', startedAt: '02/02/2026 09:12', agent: 'cskh_demo1', extension: '1031', agentRole: 'CSKH', calleeName: '', calleePhone: '0900000101', result: 'ANSWERED', durationSec: 95, recordingUrl: DEMO_CALL_AUDIO },
  { id: 'dial-2', startedAt: '01/02/2026 16:40', agent: 'cskh_demo1', extension: '1031', agentRole: 'CSKH', calleeName: '', calleePhone: '0900000102', result: 'NO_ANSWER', durationSec: 0 },
  { id: 'dial-3', startedAt: '01/02/2026 10:05', agent: 'admin_demo', extension: '1001', agentRole: 'ADMIN', calleeName: '', calleePhone: '0900000103', result: 'ANSWERED', durationSec: 27 },
  { id: 'dial-4', startedAt: '31/01/2026 20:18', agent: 'osa_demo1', extension: '1023', agentRole: 'OSA', calleeName: '', calleePhone: '0900000104', result: 'BUSY', durationSec: 0 },
];

/** dd/MM/yyyy HH:mm -> yyyy-MM-dd HH:mm, để so sánh và sắp xếp dạng chuỗi */
export const callSortKey = (stamp: string): string => {
  const [date, time] = stamp.split(' ');
  return `${date.split('/').reverse().join('-')} ${time}`;
};

/** Mới nhất trước */
export const CALL_RECORDS: CallRecord[] = [...orderCalls, ...dialedCalls].sort((a, b) =>
  callSortKey(b.startedAt).localeCompare(callSortKey(a.startedAt)),
);
