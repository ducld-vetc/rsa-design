/**
 * Khách hàng doanh nghiệp của đối tác cứu hộ, theo bảng partner_corporate.
 * Mỗi doanh nghiệp thuộc đúng 1 đối tác. Mã tự sinh và duy nhất; MST không được trùng trong cùng một đối tác.
 * Khác với data/businessMockData.ts (corporate_customer: khách doanh nghiệp của VETC).
 */
import {
  ADMIN_PROVINCES,
  adminNowStamp,
  getWardsByProvince,
  type PartnerStatus,
} from './rescuePartnerAdminMockData';

export type CorporateGroup = 'OEM' | 'FINANCIAL' | 'INSURANCE' | 'OTHERS';
export type CorporateType = 'B2B' | 'DISTRIBUTOR' | 'STRATEGY';
export type CorporateTiering = 'STANDARD' | 'VIP' | 'CONTRACT';

export const CORPORATE_GROUP_LABEL: Record<CorporateGroup, string> = {
  OEM: 'OEM',
  FINANCIAL: 'Tài chính',
  INSURANCE: 'Bảo hiểm',
  OTHERS: 'Khác',
};

export const CORPORATE_TYPE_LABEL: Record<CorporateType, string> = {
  B2B: 'B2B',
  DISTRIBUTOR: 'Phân phối',
  STRATEGY: 'Chiến lược',
};

export const CORPORATE_TIERING_LABEL: Record<CorporateTiering, string> = {
  STANDARD: 'Tiêu chuẩn',
  VIP: 'VIP',
  CONTRACT: 'Hợp đồng',
};

export interface PartnerCorporatePayload {
  partnerId: string;
  name: string;
  taxCode: string;
  province: string;
  precinct: string;
  address: string;
  status: PartnerStatus;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  corporateGroup: CorporateGroup | '';
  corporateType: CorporateType | '';
  tiering: CorporateTiering | '';
  corporateCode: string;
}

export interface PartnerCorporateRecord extends PartnerCorporatePayload {
  id: string;
  /** Hệ thống tự sinh khi tạo, duy nhất, không sửa được */
  code: string;
  fullAddress: string;
  /** Số đơn cứu hộ đang gắn doanh nghiệp này (rescue_order_v2.partner_corporate_id) */
  orderCount: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export const buildFullAddress = (p: { address: string; precinct: string; province: string }): string =>
  [p.address, p.precinct, p.province].map((s) => s.trim()).filter(Boolean).join(', ');

type Seed = [string, string, CorporateGroup, CorporateType, CorporateTiering | '', number];

/** [tên, đối tác, nhóm, loại, hạng, số đơn]. Tên, MST, liên hệ đều là dữ liệu giả để demo */
const SEEDS: Seed[] = [
  ['Công ty TNHH Vận tải Demo Vĩnh Phúc', 'pv-2', 'OTHERS', 'B2B', 'CONTRACT', 12],
  ['Công ty CP Bảo hiểm Demo - Chi nhánh Vĩnh Yên', 'pv-3', 'INSURANCE', 'STRATEGY', 'VIP', 4],
  ['Công ty TNHH Taxi Demo', 'pv-2', 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty CP Giao hàng Demo', 'pv-3', 'OTHERS', 'B2B', 'STANDARD', 7],
  ['Công ty TNHH Cho thuê tài chính Demo', 'pv-3', 'FINANCIAL', 'B2B', '', 2],
  ['Công ty TNHH Phân phối Ô tô Demo', 'pv-4', 'OEM', 'DISTRIBUTOR', 'VIP', 0],
  ['Công ty TNHH Logistics Demo Bắc Hà', 'pv-2', 'OTHERS', 'B2B', 'CONTRACT', 38],
  ['Công ty CP Xe khách Demo Tuyến Bắc', 'pv-3', 'OTHERS', 'B2B', 'STANDARD', 9],
  ['Tổng Công ty Bảo hiểm Demo An Tâm', 'pv-2', 'INSURANCE', 'STRATEGY', 'VIP', 56],
  ['Công ty CP Bảo hiểm Demo Toàn Cầu', 'pv-6', 'INSURANCE', 'STRATEGY', 'VIP', 21],
  ['Ngân hàng TMCP Demo - Chi nhánh Hà Nội', 'pv-4', 'FINANCIAL', 'STRATEGY', 'VIP', 3],
  ['Công ty TNHH Ô tô Demo Hải Phòng', 'pv-3', 'OEM', 'DISTRIBUTOR', 'CONTRACT', 14],
  ['Công ty CP Ô tô Demo Miền Trung', 'pv-6', 'OEM', 'DISTRIBUTOR', 'STANDARD', 0],
  ['Công ty TNHH Thực phẩm Demo Xanh', 'pv-1', 'OTHERS', 'B2B', 'STANDARD', 1],
  ['Công ty CP Xây dựng Demo Số 5', 'pv-3', 'OTHERS', 'B2B', 'STANDARD', 6],
  ['Công ty TNHH Cho thuê xe Demo Phú Quý', 'pv-2', 'OTHERS', 'B2B', 'CONTRACT', 27],
  ['Công ty CP Chuyển phát Demo Express', 'pv-1', 'OTHERS', 'STRATEGY', 'VIP', 44],
  ['Trường Tiểu học Demo Hoa Mai', 'pv-1', 'OTHERS', 'B2B', '', 0],
  ['Công ty TNHH Dược phẩm Demo Việt', 'pv-4', 'OTHERS', 'B2B', 'STANDARD', 2],
  ['Công ty CP Du lịch Demo Bốn Mùa', 'pv-6', 'OTHERS', 'B2B', 'STANDARD', 11],
  ['Công ty Tài chính TNHH MTV Demo Credit', 'pv-3', 'FINANCIAL', 'B2B', 'CONTRACT', 8],
  ['Công ty CP Vật liệu Demo Hồng Hà', 'pv-3', 'OTHERS', 'B2B', '', 0],
  ['Công ty TNHH Xe tải Demo Thăng Tiến', 'pv-3', 'OEM', 'DISTRIBUTOR', 'CONTRACT', 19],
  ['Hợp tác xã Vận tải Demo Đoàn Kết', 'pv-2', 'OTHERS', 'B2B', 'STANDARD', 5],
  ['Công ty CP Điện máy Demo Ánh Dương', 'pv-4', 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty TNHH Bảo hiểm Demo Phương Nam', 'pv-6', 'INSURANCE', 'B2B', 'CONTRACT', 16],
  ['Công ty CP Đồ uống Demo Sông Hồng', 'pv-1', 'OTHERS', 'B2B', 'STANDARD', 4],
  ['Công ty TNHH Thép Demo Đông Á', 'pv-3', 'OTHERS', 'B2B', '', 0],
  ['Công ty CP Công nghệ Demo Số Việt', 'pv-4', 'OTHERS', 'STRATEGY', 'VIP', 7],
  ['Công ty TNHH Nông sản Demo Cao Nguyên', 'pv-6', 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty CP Taxi điện Demo Xanh', 'pv-1', 'OTHERS', 'STRATEGY', 'VIP', 73],
  ['Công ty TNHH May mặc Demo Thành Công', 'pv-2', 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty CP Cho thuê tài chính Demo Lộc Phát', 'pv-3', 'FINANCIAL', 'B2B', 'CONTRACT', 10],
  ['Công ty TNHH Dịch vụ Kho vận Demo Biển Xanh', 'pv-6', 'OTHERS', 'B2B', 'STANDARD', 13],
  // Cùng MST với Công ty TNHH Taxi Demo: khác đối tác nên không tính là trùng
  ['Taxi Demo - Văn phòng Hải Phòng', 'pv-6', 'OTHERS', 'B2B', 'STANDARD', 3],
];

const DEMO_CONTACTS = ['Nguyễn Văn Demo', 'Trần Thị Mẫu', 'Lê Minh Demo', 'Phạm Thu Mẫu', 'Hoàng Đức Demo', 'Vũ Lan Mẫu'];
const INACTIVE_SEEDS = [5, 13, 22, 31];

/** Thông tin còn lại sinh theo thứ tự nên mỗi lần tải trang đều giống nhau */
const TAX_CODE_OVERRIDES: Record<number, string> = { 2: '0109999902-001', 35: '0109999903' };

const formatCode = (no: number) => `DN${String(no).padStart(6, '0')}`;

const buildSeed = (
  [name, partnerId, corporateGroup, corporateType, tiering, orderCount]: Seed,
  i: number,
): PartnerCorporateRecord => {
  const no = i + 1;
  const pad = (n: number, size = 2) => String(n).padStart(size, '0');
  const province = ADMIN_PROVINCES[i % ADMIN_PROVINCES.length];
  const wards = getWardsByProvince(province);
  const stamp = `${pad((i % 28) + 1)}/12/2026 - ${pad(8 + (i % 9))}:${pad((i * 7) % 60)}:00`;
  const location = { province, precinct: wards[i % wards.length], address: `Số ${no * 3} Đường Demo` };
  return {
    ...location,
    id: `pc-${no}`,
    code: formatCode(no),
    partnerId,
    name,
    taxCode: TAX_CODE_OVERRIDES[no] ?? `01099999${pad(no)}`,
    fullAddress: buildFullAddress(location),
    status: INACTIVE_SEEDS.includes(no) ? 'inactive' : 'active',
    contactName: DEMO_CONTACTS[i % DEMO_CONTACTS.length],
    contactPhone: `0900000${pad(no, 3)}`,
    contactEmail: `lienhe${no}@demo.vn`,
    corporateGroup,
    corporateType,
    tiering,
    corporateCode: '',
    orderCount,
    createdAt: stamp,
    createdBy: 'admin_portal',
    updatedAt: stamp,
    updatedBy: 'admin_portal',
  };
};

let records: PartnerCorporateRecord[] = SEEDS.map(buildSeed);
/** Chỉ tăng, để mã đã cấp không bị dùng lại sau khi xóa doanh nghiệp */
let lastCodeNo = SEEDS.length;

/** Đối tác của user đang đăng nhập khi demo bằng quyền STATION (Garage Thăng Long) */
export const DEMO_LOGIN_PARTNER_ID = 'pv-3';

/** Có partnerId: chỉ trả doanh nghiệp của đối tác đó. Không có: admin, thấy tất cả */
export const listPartnerCorporates = (partnerId?: string): PartnerCorporateRecord[] =>
  partnerId ? records.filter((r) => r.partnerId === partnerId) : records;

export const getPartnerCorporateById = (id: string, partnerId?: string): PartnerCorporateRecord | undefined =>
  listPartnerCorporates(partnerId).find((r) => r.id === id);

export type PartnerCorporateErrors = Partial<Record<keyof PartnerCorporatePayload, string>>;

export const validatePartnerCorporate = (p: PartnerCorporatePayload, currentId?: string): PartnerCorporateErrors => {
  const errors: PartnerCorporateErrors = {};
  const taxCode = p.taxCode.trim();
  if (!p.partnerId) errors.partnerId = 'Vui lòng chọn đối tác cứu hộ';
  if (!p.name.trim()) errors.name = 'Vui lòng nhập tên doanh nghiệp';
  if (taxCode && !/^(\d{10}|\d{12}|\d{10}-\d{3})$/.test(taxCode)) {
    errors.taxCode = 'MST gồm 10 số, 12 số hoặc dạng 0123456789-001';
  } else if (taxCode) {
    // Trùng theo cặp MST và đối tác, MST trống thì không kiểm tra
    const current = records.find((r) => r.id === currentId);
    // Không đổi cặp này thì bỏ qua, để dữ liệu cũ bị trùng vẫn sửa được thông tin khác
    const unchanged = current?.taxCode === taxCode && current.partnerId === p.partnerId;
    const duplicated = records.find((r) => r.id !== currentId && r.taxCode === taxCode && r.partnerId === p.partnerId);
    if (duplicated && !unchanged) {
      errors.taxCode = `MST này đã có ở doanh nghiệp ${duplicated.name} (${duplicated.code}) cùng đối tác`;
    }
  }
  if (p.contactPhone.trim() && !/^0\d{9,10}$/.test(p.contactPhone.replace(/[\s.]/g, ''))) {
    errors.contactPhone = 'Số điện thoại không hợp lệ';
  }
  if (p.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.contactEmail.trim())) {
    errors.contactEmail = 'Email không hợp lệ';
  }
  return errors;
};

const normalize = (p: PartnerCorporatePayload): PartnerCorporatePayload => ({
  ...p,
  name: p.name.trim(),
  taxCode: p.taxCode.trim(),
  address: p.address.trim(),
  contactName: p.contactName.trim(),
  contactPhone: p.contactPhone.replace(/[\s.]/g, ''),
  contactEmail: p.contactEmail.trim(),
  corporateCode: p.corporateCode.trim(),
});

const touch = () => ({ updatedAt: adminNowStamp(), updatedBy: 'admin_portal' });

export const createPartnerCorporate = (payload: PartnerCorporatePayload): PartnerCorporateRecord => {
  const data = normalize(payload);
  const stamp = touch();
  lastCodeNo += 1;
  const record: PartnerCorporateRecord = {
    ...data,
    ...stamp,
    id: `pc-${lastCodeNo}`,
    code: formatCode(lastCodeNo),
    fullAddress: buildFullAddress(data),
    orderCount: 0,
    createdAt: stamp.updatedAt,
    createdBy: stamp.updatedBy,
  };
  records = [record, ...records];
  return record;
};

export const updatePartnerCorporate = (id: string, payload: PartnerCorporatePayload): void => {
  const data = normalize(payload);
  records = records.map((r) => (r.id === id ? { ...r, ...data, fullAddress: buildFullAddress(data), ...touch() } : r));
};

export const deactivatePartnerCorporate = (id: string): void => {
  records = records.map((r) => (r.id === id ? { ...r, status: 'inactive', ...touch() } : r));
};

/** Chỉ xóa được khi chưa có đơn nào gắn doanh nghiệp */
export const deletePartnerCorporate = (id: string): boolean => {
  const target = getPartnerCorporateById(id);
  if (!target || target.orderCount > 0) return false;
  records = records.filter((r) => r.id !== id);
  return true;
};
