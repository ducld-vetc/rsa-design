/**
 * Khách hàng doanh nghiệp của đối tác cứu hộ, theo bảng partner_corporate. Một doanh nghiệp gắn nhiều đối tác.
 * Khác với data/businessMockData.ts (corporate_customer: khách doanh nghiệp của VETC).
 */
import {
  ADMIN_PROVINCES,
  adminNowStamp,
  getProviderById,
  getWardsByProvince,
  type PartnerStatus,
  type RescueProviderRecord,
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

export interface PartnerCorporateRecord {
  id: string;
  /** Các đối tác được dùng doanh nghiệp này, bắt buộc ít nhất 1 */
  partnerIds: string[];
  /** Duy nhất trong toàn hệ thống: một doanh nghiệp chỉ khai báo 1 lần rồi gắn nhiều đối tác */
  code: string;
  name: string;
  taxCode: string;
  province: string;
  precinct: string;
  address: string;
  fullAddress: string;
  status: PartnerStatus;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  corporateGroup: CorporateGroup | '';
  corporateType: CorporateType | '';
  rescueCorporateTiering: CorporateTiering | '';
  corporateCode: string;
  /** Số đơn cứu hộ đang gắn doanh nghiệp này (rescue_order_v2.partner_corporate_id) */
  orderCount: number;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

export type PartnerCorporatePayload = Omit<
  PartnerCorporateRecord,
  'id' | 'fullAddress' | 'orderCount' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'
>;

export const buildFullAddress = (p: { address: string; precinct: string; province: string }): string =>
  [p.address, p.precinct, p.province].map((s) => s.trim()).filter(Boolean).join(', ');

const seed = (
  id: string,
  partnerIds: string[],
  name: string,
  taxCode: string,
  extra: Partial<PartnerCorporateRecord> = {},
): PartnerCorporateRecord => {
  const record: PartnerCorporateRecord = {
    id,
    partnerIds,
    code: taxCode,
    name,
    taxCode,
    province: '',
    precinct: '',
    address: '',
    fullAddress: '',
    status: 'active',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    corporateGroup: '',
    corporateType: '',
    rescueCorporateTiering: '',
    corporateCode: '',
    orderCount: 0,
    createdAt: '12/11/2026 - 09:15:20',
    createdBy: 'admin_portal',
    updatedAt: '12/11/2026 - 09:15:20',
    updatedBy: 'admin_portal',
    ...extra,
  };
  return { ...record, fullAddress: buildFullAddress(record) };
};

type MoreSeed = [string, string[], CorporateGroup, CorporateType, CorporateTiering | '', number];

/** [tên, đối tác, nhóm, loại, hạng, số đơn] */
const MORE_SEEDS: MoreSeed[] = [
  ['Công ty TNHH Logistics Demo Bắc Hà', ['pv-1', 'pv-2', 'pv-3', 'pv-4', 'pv-6'], 'OTHERS', 'B2B', 'CONTRACT', 38],
  ['Công ty CP Xe khách Demo Tuyến Bắc', ['pv-2', 'pv-3'], 'OTHERS', 'B2B', 'STANDARD', 9],
  ['Tổng Công ty Bảo hiểm Demo An Tâm', ['pv-2', 'pv-3', 'pv-4', 'pv-6'], 'INSURANCE', 'STRATEGY', 'VIP', 56],
  ['Công ty CP Bảo hiểm Demo Toàn Cầu', ['pv-4', 'pv-6'], 'INSURANCE', 'STRATEGY', 'VIP', 21],
  ['Ngân hàng TMCP Demo - Chi nhánh Hà Nội', ['pv-4'], 'FINANCIAL', 'STRATEGY', 'VIP', 3],
  ['Công ty TNHH Ô tô Demo Hải Phòng', ['pv-3'], 'OEM', 'DISTRIBUTOR', 'CONTRACT', 14],
  ['Công ty CP Ô tô Demo Miền Trung', ['pv-6'], 'OEM', 'DISTRIBUTOR', 'STANDARD', 0],
  ['Công ty TNHH Thực phẩm Demo Xanh', ['pv-1'], 'OTHERS', 'B2B', 'STANDARD', 1],
  ['Công ty CP Xây dựng Demo Số 5', ['pv-3', 'pv-4'], 'OTHERS', 'B2B', 'STANDARD', 6],
  ['Công ty TNHH Cho thuê xe Demo Phú Quý', ['pv-2', 'pv-4', 'pv-6'], 'OTHERS', 'B2B', 'CONTRACT', 27],
  ['Công ty CP Chuyển phát Demo Express', ['pv-1', 'pv-3', 'pv-4', 'pv-6'], 'OTHERS', 'STRATEGY', 'VIP', 44],
  ['Trường Tiểu học Demo Hoa Mai', ['pv-1'], 'OTHERS', 'B2B', '', 0],
  ['Công ty TNHH Dược phẩm Demo Việt', ['pv-4'], 'OTHERS', 'B2B', 'STANDARD', 2],
  ['Công ty CP Du lịch Demo Bốn Mùa', ['pv-2', 'pv-6'], 'OTHERS', 'B2B', 'STANDARD', 11],
  ['Công ty Tài chính TNHH MTV Demo Credit', ['pv-3', 'pv-6'], 'FINANCIAL', 'B2B', 'CONTRACT', 8],
  ['Công ty CP Vật liệu Demo Hồng Hà', ['pv-3'], 'OTHERS', 'B2B', '', 0],
  ['Công ty TNHH Xe tải Demo Thăng Tiến', ['pv-2', 'pv-3', 'pv-4'], 'OEM', 'DISTRIBUTOR', 'CONTRACT', 19],
  ['Hợp tác xã Vận tải Demo Đoàn Kết', ['pv-1', 'pv-2'], 'OTHERS', 'B2B', 'STANDARD', 5],
  ['Công ty CP Điện máy Demo Ánh Dương', ['pv-4', 'pv-6'], 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty TNHH Bảo hiểm Demo Phương Nam', ['pv-6'], 'INSURANCE', 'B2B', 'CONTRACT', 16],
  ['Công ty CP Đồ uống Demo Sông Hồng', ['pv-1', 'pv-4'], 'OTHERS', 'B2B', 'STANDARD', 4],
  ['Công ty TNHH Thép Demo Đông Á', ['pv-3'], 'OTHERS', 'B2B', '', 0],
  ['Công ty CP Công nghệ Demo Số Việt', ['pv-4'], 'OTHERS', 'STRATEGY', 'VIP', 7],
  ['Công ty TNHH Nông sản Demo Cao Nguyên', ['pv-6'], 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty CP Taxi điện Demo Xanh', ['pv-1', 'pv-2', 'pv-3', 'pv-4', 'pv-6'], 'OTHERS', 'STRATEGY', 'VIP', 73],
  ['Công ty TNHH May mặc Demo Thành Công', ['pv-2'], 'OTHERS', 'B2B', 'STANDARD', 0],
  ['Công ty CP Cho thuê tài chính Demo Lộc Phát', ['pv-3', 'pv-4'], 'FINANCIAL', 'B2B', 'CONTRACT', 10],
  ['Công ty TNHH Dịch vụ Kho vận Demo Biển Xanh', ['pv-6'], 'OTHERS', 'B2B', 'STANDARD', 13],
];

const DEMO_CONTACTS = ['Nguyễn Văn Demo', 'Trần Thị Mẫu', 'Lê Minh Demo', 'Phạm Thu Mẫu', 'Hoàng Đức Demo', 'Vũ Lan Mẫu'];

/** Thông tin còn lại sinh theo thứ tự nên mỗi lần tải trang đều giống nhau */
const buildMoreSeeds = (): PartnerCorporateRecord[] =>
  MORE_SEEDS.map(([name, partnerIds, corporateGroup, corporateType, rescueCorporateTiering, orderCount], i) => {
    const no = i + 7;
    const province = ADMIN_PROVINCES[i % ADMIN_PROVINCES.length];
    const wards = getWardsByProvince(province);
    const stamp = `${String((i % 28) + 1).padStart(2, '0')}/12/2026 - ${String(8 + (i % 9)).padStart(2, '0')}:${String((i * 7) % 60).padStart(2, '0')}:00`;
    return seed(`pc-${no}`, partnerIds, name, `01099999${String(no).padStart(2, '0')}`, {
      province,
      precinct: wards[i % wards.length],
      address: `Số ${no * 3} Đường Demo`,
      status: i % 9 === 6 ? 'inactive' : 'active',
      contactName: DEMO_CONTACTS[i % DEMO_CONTACTS.length],
      contactPhone: `09000000${String(no).padStart(2, '0')}`,
      contactEmail: `lienhe${no}@demo.vn`,
      corporateGroup,
      corporateType,
      rescueCorporateTiering,
      orderCount,
      createdAt: stamp,
      updatedAt: stamp,
    });
  });

/** Tên, MST, liên hệ đều là dữ liệu giả để demo */
let records: PartnerCorporateRecord[] = [
  seed('pc-1', ['pv-2', 'pv-6'], 'Công ty TNHH Vận tải Demo Vĩnh Phúc', '0109999901', {
    province: 'Tỉnh Vĩnh Phúc',
    precinct: 'Phường Định Trung',
    address: 'Số 1 Đường Demo',
    contactName: 'Nguyễn Văn A',
    contactPhone: '0900000001',
    contactEmail: 'lienhe@vantai-demo.vn',
    corporateGroup: 'OTHERS',
    corporateType: 'B2B',
    rescueCorporateTiering: 'CONTRACT',
    orderCount: 12,
  }),
  seed('pc-2', ['pv-2', 'pv-3', 'pv-4'], 'Công ty CP Bảo hiểm Demo - Chi nhánh Vĩnh Yên', '0109999902-001', {
    province: 'Tỉnh Vĩnh Phúc',
    precinct: 'Phường Hội Hợp',
    address: 'Số 25 Đường Demo',
    contactName: 'Trần Thị B',
    contactPhone: '0900000002',
    contactEmail: 'boithuong@baohiem-demo.vn',
    corporateGroup: 'INSURANCE',
    corporateType: 'STRATEGY',
    rescueCorporateTiering: 'VIP',
    orderCount: 4,
  }),
  seed('pc-3', ['pv-2'], 'Công ty TNHH Taxi Demo', '0109999903', {
    contactName: 'Lê Văn C',
    contactPhone: '0900000003',
    corporateGroup: 'OTHERS',
    corporateType: 'B2B',
    rescueCorporateTiering: 'STANDARD',
  }),
  seed('pc-4', ['pv-3', 'pv-4'], 'Công ty CP Giao hàng Demo', '0109999904', {
    province: 'Hà Nội',
    precinct: 'Phường Việt Hưng',
    address: 'Số 8 Đường Demo',
    contactName: 'Phạm Thị D',
    contactPhone: '0900000004',
    contactEmail: 'doixe@giaohang-demo.vn',
    corporateGroup: 'OTHERS',
    corporateType: 'B2B',
    rescueCorporateTiering: 'STANDARD',
    orderCount: 7,
  }),
  seed('pc-5', ['pv-3'], 'Công ty TNHH Cho thuê tài chính Demo', '0109999905', {
    province: 'Hà Nội',
    precinct: 'Phường Bồ Đề',
    address: 'Số 40 Đường Demo',
    status: 'inactive',
    corporateGroup: 'FINANCIAL',
    corporateType: 'B2B',
    orderCount: 2,
  }),
  seed('pc-6', ['pv-4'], 'Công ty TNHH Phân phối Ô tô Demo', '0109999906', {
    province: 'Hà Nội',
    precinct: 'Phường Nhân Chính',
    address: 'Số 12 Đường Demo',
    contactName: 'Hoàng Văn E',
    contactPhone: '0900000006',
    corporateGroup: 'OEM',
    corporateType: 'DISTRIBUTOR',
    rescueCorporateTiering: 'VIP',
  }),
  ...buildMoreSeeds(),
];

export const listPartnerCorporates = (): PartnerCorporateRecord[] => records;

export const getPartnerCorporateById = (id: string): PartnerCorporateRecord | undefined =>
  records.find((r) => r.id === id);

export const partnersOfCorporate = (r: Pick<PartnerCorporateRecord, 'partnerIds'>): RescueProviderRecord[] =>
  r.partnerIds.map(getProviderById).filter((p): p is RescueProviderRecord => Boolean(p));

export type PartnerCorporateErrors = Partial<Record<keyof PartnerCorporatePayload, string>>;

export const validatePartnerCorporate = (p: PartnerCorporatePayload, currentId?: string): PartnerCorporateErrors => {
  const errors: PartnerCorporateErrors = {};
  const code = p.code.trim() || p.taxCode.trim();
  if (p.partnerIds.length === 0) errors.partnerIds = 'Vui lòng chọn ít nhất 1 đối tác cứu hộ';
  if (!p.name.trim()) errors.name = 'Vui lòng nhập tên doanh nghiệp';
  if (p.taxCode.trim() && !/^(\d{10}|\d{12}|\d{10}-\d{3})$/.test(p.taxCode.trim())) {
    errors.taxCode = 'MST gồm 10 số, 12 số hoặc dạng 0123456789-001';
  }
  if (p.contactPhone.trim() && !/^0\d{9,10}$/.test(p.contactPhone.replace(/[\s.]/g, ''))) {
    errors.contactPhone = 'Số điện thoại không hợp lệ';
  }
  if (p.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.contactEmail.trim())) {
    errors.contactEmail = 'Email không hợp lệ';
  }
  const duplicated =
    code &&
    records.some((r) => r.id !== currentId && r.code.toLowerCase() === code.toLowerCase());
  if (duplicated) {
    errors[p.code.trim() ? 'code' : 'taxCode'] = `Mã "${code}" đã tồn tại. Hãy mở doanh nghiệp đó để gắn thêm đối tác`;
  }
  return errors;
};

const normalize = (p: PartnerCorporatePayload): PartnerCorporatePayload => ({
  ...p,
  code: p.code.trim() || p.taxCode.trim(),
  name: p.name.trim(),
  taxCode: p.taxCode.trim(),
  address: p.address.trim(),
  contactName: p.contactName.trim(),
  contactPhone: p.contactPhone.replace(/[\s.]/g, ''),
  contactEmail: p.contactEmail.trim(),
  corporateCode: p.corporateCode.trim(),
});

export const createPartnerCorporate = (payload: PartnerCorporatePayload): PartnerCorporateRecord => {
  const data = normalize(payload);
  const stamp = adminNowStamp();
  const record: PartnerCorporateRecord = {
    ...data,
    id: `pc-${Date.now()}`,
    fullAddress: buildFullAddress(data),
    orderCount: 0,
    createdAt: stamp,
    createdBy: 'admin_portal',
    updatedAt: stamp,
    updatedBy: 'admin_portal',
  };
  records = [record, ...records];
  return record;
};

export const updatePartnerCorporate = (id: string, payload: PartnerCorporatePayload): void => {
  const data = normalize(payload);
  records = records.map((r) =>
    r.id === id
      ? { ...r, ...data, fullAddress: buildFullAddress(data), updatedAt: adminNowStamp(), updatedBy: 'admin_portal' }
      : r,
  );
};

export const deactivatePartnerCorporate = (id: string): void => {
  records = records.map((r) =>
    r.id === id ? { ...r, status: 'inactive', updatedAt: adminNowStamp(), updatedBy: 'admin_portal' } : r,
  );
};

/** Chỉ xóa được khi chưa có đơn nào gắn doanh nghiệp */
export const deletePartnerCorporate = (id: string): boolean => {
  const target = getPartnerCorporateById(id);
  if (!target || target.orderCount > 0) return false;
  records = records.filter((r) => r.id !== id);
  return true;
};
