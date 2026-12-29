import { MOCK_VEHICLE_REGISTRY, normalizeVehicleQuery } from '../shared/VehiclePlateSearchModal';
import type { DemoOrderRow } from './orderListDemoData';
import {
  calculateRescueFees,
  inferServiceType,
  rescueFeeTables,
  type FeeBreakdown,
  type FeeCalculationInput,
} from './rescueFeeMockData';

/**
 * Tính tiền để báo khách qua Zalo. Số tiền luôn lấy từ bảng giá đang cấu hình, AI không tự nghĩ ra giá.
 * - SINGLE: đơn lẻ, báo giá dịch vụ
 * - OVER_BENEFIT: đơn gói, kéo xe vượt số km gói hỗ trợ, báo phần vượt
 * - COVERED: đơn gói, trong quyền lợi, không nhắc chi phí
 * - NO_PRICE: bảng giá chưa có dịch vụ này → OSA báo giá
 */
export type AiQuote = {
  kind: 'SINGLE' | 'OVER_BENEFIT' | 'COVERED' | 'NO_PRICE';
  service: string;
  amount: number;
  km?: number;
  coverageKm?: number;
  overKm?: number;
  breakdown?: FeeBreakdown;
  note?: string;
};

export const isTowService = (service: string) => inferServiceType(service) === 'TOWING';
const shortName = (service: string) => service.replace(/ \(.*\)$/, '');

/** Số km kéo xe gói của khách hỗ trợ */
const coverageKmOf = (order: DemoOrderRow) => {
  const plate = normalizeVehicleQuery(order.vehicle.plate);
  const vehicle =
    MOCK_VEHICLE_REGISTRY.find((v) => normalizeVehicleQuery(v.plate) === plate) ??
    MOCK_VEHICLE_REGISTRY.find((v) => v.owner.phone === order.customer.phone);
  return vehicle?.rescuePackages?.find((p) => p.name === order.packageUsage?.packageName && p.status === 'active')?.coverageKm;
};

export const computeAiQuote = (order: DemoOrderRow): AiQuote => {
  const isPackage = Boolean(order.packageUsage);
  const serviceType = inferServiceType(order.mainService);
  const service = shortName(order.mainService);
  const isTow = serviceType === 'TOWING';
  const km = isTow ? order.towKm : undefined;
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const calc = (distanceKm: number | undefined, benefit?: number) => {
    const input: FeeCalculationInput = {
      customerType: isPackage ? 'PACKAGE' : 'RETAIL',
      partnerType: 'INTERNAL',
      weather: 'NORMAL',
      isNight: now.getHours() >= 22 || now.getHours() < 6,
      requestTime: time,
      packageBenefitAmount: benefit,
      lines: [{ serviceName: order.mainService, serviceType, serviceDetail: isTow ? 'Kéo xe' : service, distanceKm }],
    };
    return calculateRescueFees(input);
  };

  if (isPackage) {
    const coverageKm = coverageKmOf(order);
    if (!isTow || (km != null && coverageKm != null && km <= coverageKm)) {
      const gross = calc(km).customerFee;
      return { kind: 'COVERED', service, amount: 0, km, coverageKm, breakdown: calc(km, gross) };
    }
    if (km == null || coverageKm == null)
      return { kind: 'NO_PRICE', service, amount: 0, km, note: 'Chưa xác định được quãng đường kéo hoặc quyền lợi gói' };
    /* Phần vượt = giá cả quãng đường − giá phần gói đã hỗ trợ */
    const breakdown = calc(km, calc(coverageKm).customerFee);
    return { kind: 'OVER_BENEFIT', service, amount: breakdown.customerFee, km, coverageKm, overKm: km - coverageKm, breakdown };
  }

  const breakdown = calc(km);
  /* Bộ tính phí lấy tạm giá dịch vụ khác khi bảng giá không có đúng dịch vụ → không dùng số đó để báo khách */
  const tableId = breakdown.snapshot.customerTableId;
  const usesPartnerTable = breakdown.snapshot.customerFeeMode === 'RETAIL_MARKUP';
  const table = rescueFeeTables.find((t) => t.id === (usesPartnerTable ? breakdown.snapshot.partnerTableId : tableId));
  const hasPrice = table?.serviceRules.some((x) => x.serviceType === serviceType && (isTow || x.serviceDetail === service));
  if (!hasPrice || !breakdown.customerFee || (isTow && km == null))
    return { kind: 'NO_PRICE', service, amount: 0, km, note: `Bảng giá chưa có giá cho dịch vụ ${service}` };
  return { kind: 'SINGLE', service, amount: breakdown.customerFee, km, breakdown };
};
