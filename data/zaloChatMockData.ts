import { DEMO_ORDERS, ORDER_EMPTY_VALUE, type DemoOrderRow } from './orderListDemoData';

/* ------------------------------------------------------------------ */
/* Tài khoản Zalo                                                      */
/* ------------------------------------------------------------------ */

export type ZaloAccountStatus = 'CONNECTED' | 'DISCONNECTED' | 'LOCKED' | 'NOT_CONFIGURED';

export const ZALO_ACCOUNT_STATUS_LABEL: Record<ZaloAccountStatus, string> = {
  CONNECTED: 'Đã kết nối',
  DISCONNECTED: 'Mất kết nối',
  LOCKED: 'Bị khóa',
  NOT_CONFIGURED: 'Chưa cấu hình',
};

export type ZaloStaff = {
  username: string;
  fullName: string;
  team: string;
};

export const ZALO_STAFF: ZaloStaff[] = [
  { username: 'rsa_test1', fullName: 'Nguyễn Thu Hà', team: 'CSKH miền Bắc' },
  { username: 'hieund2', fullName: 'Nguyễn Đức Hiếu', team: 'CSKH miền Bắc' },
  { username: 'lantt', fullName: 'Trần Thị Lan', team: 'CSKH miền Nam' },
  { username: 'minhpq', fullName: 'Phạm Quang Minh', team: 'CSKH miền Nam' },
  { username: 'osa_hn01', fullName: 'Lê Văn Tùng', team: 'OSA Hà Nội' },
];

export type ZaloAccount = {
  id: string;
  displayName: string;
  phone: string;
  zaloUid: string;
  avatarColor: string;
  status: ZaloAccountStatus;
  lastConnectedAt: string;
  lastCredentialUpdateAt: string;
  lastCredentialUpdateBy: string;
  disconnectReason?: string;
  /** Thời điểm Zalo khóa tài khoản (status LOCKED) */
  lockedAt?: string;
  /** Số phiên cứu hộ đã tự chuyển sang tài khoản khác khi bị khóa */
  movedSessions?: number;
  assignedStaff: string[];
  /** Nhóm nhân viên ưu tiên khi phân bổ tự động (theo khu vực khách của tài khoản) */
  preferredTeams?: string[];
  /** false = tắt Chat Bot AI riêng tài khoản này. Bỏ trống = bật */
  aiEnabled?: boolean;
  /** Lần bật/tắt AI gần nhất của tài khoản */
  aiChangedAt?: string;
  aiChangedBy?: string;
  note: string;
};

export const INITIAL_ZALO_ACCOUNTS: ZaloAccount[] = [
  {
    id: 'za-1',
    displayName: 'VETC Cứu hộ - Miền Bắc',
    phone: '0901000111',
    zaloUid: '7203948811223344556',
    avatarColor: 'bg-blue-500',
    status: 'CONNECTED',
    lastConnectedAt: '08/12/2026 07:58',
    lastCredentialUpdateAt: '01/12/2026 09:12',
    lastCredentialUpdateBy: 'admin_rsa',
    assignedStaff: ['rsa_test1', 'hieund2', 'osa_hn01'],
    preferredTeams: ['CSKH miền Bắc', 'OSA Hà Nội'],
    note: 'Số hotline Zalo cho khách khu vực phía Bắc',
  },
  {
    id: 'za-2',
    displayName: 'VETC Cứu hộ - Miền Nam',
    phone: '0901000222',
    zaloUid: '7203948899887766554',
    avatarColor: 'bg-emerald-500',
    status: 'DISCONNECTED',
    lastConnectedAt: '07/12/2026 22:41',
    lastCredentialUpdateAt: '20/11/2026 14:30',
    lastCredentialUpdateBy: 'admin_rsa',
    disconnectReason: 'Phiên đăng nhập bị đăng xuất (cookie hết hiệu lực)',
    assignedStaff: ['lantt', 'minhpq', 'rsa_test1'],
    preferredTeams: ['CSKH miền Nam'],
    note: 'Số hotline Zalo cho khách khu vực phía Nam',
  },
  {
    id: 'za-3',
    displayName: 'VETC Cứu hộ - Doanh nghiệp',
    phone: '0901000333',
    zaloUid: '',
    avatarColor: 'bg-amber-500',
    status: 'NOT_CONFIGURED',
    lastConnectedAt: '',
    lastCredentialUpdateAt: '',
    lastCredentialUpdateBy: '',
    assignedStaff: [],
    note: 'Dự kiến dùng cho khách doanh nghiệp',
  },
  {
    id: 'za-4',
    displayName: 'VETC Cứu hộ - Miền Bắc 2',
    phone: '0901000444',
    zaloUid: '7203948855667788990',
    avatarColor: 'bg-sky-500',
    status: 'CONNECTED',
    lastConnectedAt: '08/12/2026 07:59',
    lastCredentialUpdateAt: '05/12/2026 10:05',
    lastCredentialUpdateBy: 'admin_rsa',
    assignedStaff: ['rsa_test1', 'hieund2', 'osa_hn01'],
    preferredTeams: ['CSKH miền Bắc', 'OSA Hà Nội'],
    note: 'Tài khoản dự phòng miền Bắc (nhận hội thoại khi tài khoản chính bị khóa)',
  },
];

/* ------------------------------------------------------------------ */
/* Hội thoại & tin nhắn                                                */
/* ------------------------------------------------------------------ */

export type ZaloThreadType = 'USER' | 'GROUP';

export type ZaloAttachment = {
  kind: 'image' | 'video' | 'file';
  name: string;
  size?: string;
  /** Màu nền giả lập cho ảnh demo */
  previewColor?: string;
  /** Đường dẫn ảnh (ảnh vừa chọn: object URL; thật: URL từ Gateway) */
  url?: string;
  /** Thời lượng video (mm:ss) */
  duration?: string;
};

/** Kết quả AI kiểm tra ảnh khách gửi (chỉ nhân viên thấy, khách không thấy) */
export type ZaloPhotoCheck = {
  status: 'checking' | 'pass' | 'retake' | 'staff';
  label?: string;
  detail?: string;
};

export type ZaloMessage = {
  msgId: string;
  conversationId: string;
  /** true = do tài khoản Zalo của RSA gửi */
  isSelf: boolean;
  senderName: string;
  /** Nhân viên RSA đã gửi tin (audit), chỉ có khi isSelf */
  sentByStaff?: string;
  /** AI tự gửi theo kịch bản (khác với tin gửi ngoài CMS: không có sentByStaff) */
  sentByAi?: boolean;
  text?: string;
  /** Tin Vị trí: khách gửi Vị trí hiện tại, hoặc AI gửi địa điểm để khách xác nhận */
  location?: { lat: number; lng: number; address: string };
  photoCheck?: ZaloPhotoCheck;
  attachment?: ZaloAttachment;
  sticker?: string;
  link?: { url: string; title: string };
  quote?: { senderName: string; text: string };
  recalled?: boolean;
  /** Đã xóa ở phía tôi (zca-js deleteMessage onlyMe = true) → ẩn khỏi khung chat */
  deleted?: boolean;
  time: string;
  /** dd/MM/yyyy, dùng để chia nhóm ngày */
  date: string;
  status?: 'sending' | 'sent' | 'seen' | 'failed';
  /** Lý do gửi lỗi (vd: khách chặn tin nhắn từ người lạ) */
  error?: string;
  /**
   * Cảm xúc thả vào tin. code = giá trị enum Reactions của zca-js (vd "/-heart").
   * Nhân viên thả → rsa-be → Gateway api.addReaction(icon, { data: { msgId, cliMsgId }, threadId, type }).
   * Khách thả → listener "reaction" (content.rIcon, uidFrom, dName) → rsa-be → FE.
   */
  reactions?: { code: string; by: string; isSelf: boolean }[];
  /** Đơn cứu hộ của phiên đang mở tại thời điểm nhận/gửi tin (backend gắn) — đơn đầu tiên */
  orderId?: string;
  /** Mọi đơn trong phiên tại thời điểm nhận/gửi tin (1 phiên có thể chứa nhiều đơn) */
  orderIds?: string[];
  /** Tin hệ thống: mốc bắt đầu / kết thúc phiên xử lý đơn */
  /** Tin hệ thống: mốc phiên đơn, hoặc thông báo (notice: nội dung nằm ở reason) */
  system?: { kind: 'session_start' | 'session_end' | 'notice'; orderId: string; by: string; reason?: string };
};

export type ZaloSessionStatus = 'ACTIVE' | 'CLOSED';

/**
 * Một đơn trong phiên chat (chốt 09/12/2026):
 * - Mỗi SĐT tại một thời điểm chỉ có 1 phiên đang mở, tính trên mọi tài khoản Zalo.
 * - 1 phiên có thể chứa nhiều đơn cứu hộ; mỗi bản ghi ở đây là 1 đơn trong phiên, gom theo sessionId.
 * - Đơn Hoàn thành / Hủy → đơn rời phiên; phiên đóng khi không còn đơn nào, hoặc nhân viên kết thúc phiên.
 * - Tin nhắn nhận/gửi trong lúc phiên mở được gắn mọi đơn đang trong phiên.
 */
export type ZaloOrderSession = {
  id: string;
  /** Phiên chứa đơn này (nhiều đơn cùng sessionId = cùng 1 phiên) */
  sessionId?: string;
  conversationId: string;
  orderId: string;
  status: ZaloSessionStatus;
  startedAt: string;
  startedBy: string;
  endedAt?: string;
  endedBy?: string;
  endReason?: string;
};

export type ZaloConversation = {
  id: string;
  accountId: string;
  threadId: string;
  type: ZaloThreadType;
  name: string;
  phone?: string;
  avatarColor: string;
  /** Ảnh đại diện Zalo của khách (getUserInfo → avatar) */
  avatarUrl?: string;
  unread: number;
  lastMessageAt: string;
  memberCount?: number;
  /**
   * Khách bật "Chặn tin nhắn từ người lạ" và chưa kết bạn với tài khoản Zalo của VETC
   * → sendMessage bị Zalo từ chối. Gateway trả lỗi, rsa-be đánh dấu cờ này.
   */
  strangerBlocked?: boolean;
  /** Đã gửi lời mời kết bạn (sendFriendRequest), chờ khách chấp nhận */
  friendRequestAt?: string;
  /** Khách đang soạn tin (listener "typing") */
  typing?: boolean;
  /** Ghim đầu danh sách ở mọi tab, mọi nhân viên đều thấy */
  pinned?: boolean;
  /** AI đã chuyển OSA, chưa ai tiếp nhận → mọi nhân viên được phân bổ tài khoản đều thấy phiên */
  waitingOsa?: boolean;
  /** Đánh dấu chưa đọc theo tài khoản Zalo (đồng bộ Zalo: addUnreadMark / removeUnreadMark / getUnreadMark) */
  markedUnread?: boolean;
  /** Tài khoản bị khóa → hội thoại đã chuyển sang tài khoản khác */
  movedTo?: { conversationId: string; accountName: string; at: string };
  /** Hội thoại tiếp nhận từ tài khoản bị khóa */
  movedFrom?: { conversationId: string; accountName: string };
};

/** Nhóm Zalo chung của mọi OSA, nhận tin báo đơn chờ tiếp nhận */
export const OSA_GROUP_ID = 'cv-osa-group';

/** Tin báo đơn cho nhóm Điều phối cứu hộ. Dòng chưa có thông tin để "—". */
export const osaAssignText = (o: DemoOrderRow) => {
  const v = (x?: string) => (x && x !== ORDER_EMPTY_VALUE ? x : '—');
  const plate = o.vehicle.plate === ORDER_EMPTY_VALUE ? '' : o.vehicle.plate.replace(/[^0-9A-Za-zĐđ]/g, '');
  return [
    `- Biển số xe/Mã đơn: ${plate || '—'} / ${o.orderId}`,
    `- Loại đơn: ${o.packageUsage ? 'Đơn gói' : 'Đơn lẻ'}`,
    `- Loại sự cố: ${v(o.mainService.replace(/ \(.*\)$/, ''))}`,
    `- Vị trí KH: ${v(o.address)}`,
    `- Loại vị trí: ${v(o.locationType)}`,
    `- Vị trí kéo đến: ${v(o.towTo)}`,
    `- Khoảng cách: ${o.towKm ? `${o.towKm} km` : '—'}`,
  ].join('\n');
};

const orderByPhone = (phone: string): DemoOrderRow | undefined =>
  DEMO_ORDERS.find((o) => o.customer.phone === phone);

const firstOrderId = (phone: string) => orderByPhone(phone)?.orderId;

const ORDER_A = firstOrderId('0909888777') ?? 'RS126020301';
const ORDER_C = firstOrderId('0903456789') ?? 'RS126020303';
const ORDER_D = firstOrderId('0944556677') ?? 'RS126020304';

const BASE_CONVERSATIONS: ZaloConversation[] = [
  {
    id: 'cv-blocked',
    accountId: 'za-1',
    threadId: '5501928370001',
    type: 'USER',
    name: 'Ngô Thị Hạnh',
    phone: '0975123456',
    avatarColor: 'bg-gray-400',
    avatarUrl: 'https://randomuser.me/api/portraits/women/90.jpg',
    unread: 0,
    lastMessageAt: '09:35',
    strangerBlocked: true,
  },
  {
    id: 'cv-1',
    accountId: 'za-1',
    threadId: '5501928374655',
    type: 'USER',
    name: 'Nguyễn Văn A',
    phone: '0909888777',
    avatarColor: 'bg-sky-500',
    avatarUrl: 'https://randomuser.me/api/portraits/men/32.jpg',
    unread: 2,
    lastMessageAt: '08:42',
  },
  {
    id: 'cv-2',
    accountId: 'za-1',
    threadId: '5501928374666',
    type: 'USER',
    name: 'Trần Thị B',
    phone: '0967419411',
    avatarColor: 'bg-pink-500',
    avatarUrl: 'https://randomuser.me/api/portraits/women/44.jpg',
    unread: 0,
    lastMessageAt: '08:15',
  },
  {
    id: 'cv-3',
    accountId: 'za-1',
    threadId: '5501928374677',
    type: 'USER',
    name: 'Lê Văn C',
    phone: '0903456789',
    avatarColor: 'bg-violet-500',
    avatarUrl: 'https://randomuser.me/api/portraits/men/75.jpg',
    unread: 1,
    lastMessageAt: 'Hôm qua',
  },
  {
    /* Nhóm chung của mọi OSA: hệ thống báo đơn chờ tiếp nhận vào đây */
    id: OSA_GROUP_ID,
    pinned: true,
    accountId: 'za-1',
    threadId: '9001122330001',
    type: 'GROUP',
    name: 'Điều phối cứu hộ',
    avatarColor: 'bg-green-600',
    unread: 0,
    lastMessageAt: '09:29',
    memberCount: 24,
  },
  {
    id: 'cv-4',
    accountId: 'za-1',
    threadId: '9001122334455',
    type: 'GROUP',
    name: 'Điều phối cứu hộ HN - CARPLA',
    avatarColor: 'bg-orange-500',
    unread: 5,
    lastMessageAt: '07:58',
    memberCount: 12,
  },
  {
    id: 'cv-5',
    accountId: 'za-2',
    threadId: '5501928374688',
    type: 'USER',
    name: 'Phạm Văn D',
    phone: '0944556677',
    avatarColor: 'bg-teal-500',
    avatarUrl: 'https://randomuser.me/api/portraits/men/52.jpg',
    unread: 0,
    lastMessageAt: '07/12',
  },
  {
    id: 'cv-6',
    accountId: 'za-2',
    threadId: '5501928374699',
    type: 'USER',
    name: 'Hoàng Thị E',
    phone: '0922334455',
    avatarColor: 'bg-rose-500',
    avatarUrl: 'https://randomuser.me/api/portraits/women/68.jpg',
    unread: 3,
    lastMessageAt: '07/12',
  },
];

const TODAY = '08/12/2026';
const YESTERDAY = '07/12/2026';

const BASE_MESSAGES: ZaloMessage[] = [
  /* cv-blocked: khách chặn tin nhắn từ người lạ → tin gửi đi bị từ chối */
  { msgId: 'sys-bl', conversationId: 'cv-blocked', isSelf: true, senderName: 'Hệ thống', system: { kind: 'session_start', orderId: 'RS126020815', by: 'rsa_test1' }, time: '09:30', date: TODAY },
  { orderId: 'RS126020815', msgId: 'm-bl1', conversationId: 'cv-blocked', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'rsa_test1', text: 'Dạ VETC xin chào chị Hạnh, em liên hệ về yêu cầu cứu hộ xe 30H-777.21 của chị ạ.', time: '09:31', date: TODAY, status: 'failed', error: 'Khách chặn tin nhắn từ người lạ' },
  { orderId: 'RS126020815', msgId: 'm-bl2', conversationId: 'cv-blocked', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'rsa_test1', text: 'Chị cho em xin vị trí hiện tại để điều xe ạ.', time: '09:35', date: TODAY, status: 'failed', error: 'Khách chặn tin nhắn từ người lạ' },
  /* cv-1 */
  { msgId: 'm-101', conversationId: 'cv-1', isSelf: false, senderName: 'Nguyễn Văn A', text: 'Chào bạn, xe mình bị chết máy trên đường Phố Xã Đàn, không đề được.', time: '08:20', date: TODAY },
  { msgId: 'm-102', conversationId: 'cv-1', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'rsa_test1', text: 'Dạ VETC xin chào anh. Anh cho em xin biển số xe và vị trí chính xác để em điều xe cứu hộ ạ.', time: '08:22', date: TODAY, status: 'seen' },
  { msgId: 'm-103', conversationId: 'cv-1', isSelf: false, senderName: 'Nguyễn Văn A', text: 'Biển 30A-123.45, mình đang đỗ trước số 210 Xã Đàn.', time: '08:24', date: TODAY },
  { msgId: 'm-104', conversationId: 'cv-1', isSelf: false, senderName: 'Nguyễn Văn A', attachment: { kind: 'image', name: 'IMG_2031.jpg', previewColor: 'bg-slate-300' }, time: '08:25', date: TODAY },
  { msgId: 'sys-1', conversationId: 'cv-1', isSelf: true, senderName: 'Hệ thống', system: { kind: 'session_start', orderId: ORDER_A, by: 'rsa_test1' }, time: '08:28', date: TODAY },
  { orderId: ORDER_A, msgId: 'm-105', conversationId: 'cv-1', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'rsa_test1', reactions: [{ code: '/-strong', by: 'Nguyễn Văn A', isSelf: false }], text: 'Em đã tạo đơn cứu hộ cho anh, xe cứu hộ dự kiến đến trong 25 phút ạ.', quote: { senderName: 'Nguyễn Văn A', text: 'Biển 30A-123.45, mình đang đỗ trước số 210 Xã Đàn.' }, time: '08:30', date: TODAY, status: 'seen' },
  { orderId: ORDER_A, msgId: 'm-106', conversationId: 'cv-1', isSelf: false, senderName: 'Nguyễn Văn A', text: 'Ok cảm ơn bạn. Khi nào xe đến thì báo mình nhé', time: '08:41', date: TODAY },
  { orderId: ORDER_A, msgId: 'm-107', conversationId: 'cv-1', isSelf: false, senderName: 'Nguyễn Văn A', text: 'Xe đến chưa bạn ơi?', time: '08:42', date: TODAY },

  /* cv-2 */
  { msgId: 'm-201', conversationId: 'cv-2', isSelf: false, senderName: 'Trần Thị B', text: 'Cho mình hỏi gói cứu hộ cơ bản có bao gồm kéo xe không ạ?', time: '08:05', date: TODAY },
  { msgId: 'm-202', conversationId: 'cv-2', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'hieund2', reactions: [{ code: '/-heart', by: 'Trần Thị B', isSelf: false }], text: 'Dạ có ạ, gói cơ bản bao gồm kéo xe trong phạm vi 50km. Chị tham khảo thêm tại đây ạ.', time: '08:10', date: TODAY, status: 'seen' },
  { msgId: 'm-203', conversationId: 'cv-2', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'hieund2', link: { url: 'https://vetc.com.vn/cuu-ho', title: 'Gói cứu hộ VETC - Bảng quyền lợi' }, time: '08:10', date: TODAY, status: 'seen' },
  { msgId: 'm-204', conversationId: 'cv-2', isSelf: false, senderName: 'Trần Thị B', sticker: '👍', time: '08:15', date: TODAY },

  /* cv-3 */
  { msgId: 'm-301', conversationId: 'cv-3', isSelf: false, senderName: 'Lê Văn C', text: 'Xe mình bị thủng lốp ở hầm Kim Liên', time: '21:02', date: YESTERDAY },
  { msgId: 'sys-3a', conversationId: 'cv-3', isSelf: true, senderName: 'Hệ thống', system: { kind: 'session_start', orderId: ORDER_C, by: 'osa_hn01' }, time: '21:04', date: YESTERDAY },
  { orderId: ORDER_C, msgId: 'm-302', conversationId: 'cv-3', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'osa_hn01', text: 'Dạ em gửi nhầm, anh bỏ qua tin này giúp em ạ', recalled: true, time: '21:05', date: YESTERDAY, status: 'sent' },
  { orderId: ORDER_C, msgId: 'm-303', conversationId: 'cv-3', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'osa_hn01', text: 'Dạ xe cứu hộ đang trên đường đến, anh bật đèn khẩn cấp giúp em ạ.', time: '21:06', date: YESTERDAY, status: 'seen' },
  { orderId: ORDER_C, msgId: 'm-304', conversationId: 'cv-3', isSelf: false, senderName: 'Lê Văn C', attachment: { kind: 'file', name: 'Bien-ban-nghiem-thu.pdf', size: '284 KB' }, time: '22:30', date: YESTERDAY },
  { msgId: 'sys-3b', conversationId: 'cv-3', isSelf: true, senderName: 'Hệ thống', system: { kind: 'session_end', orderId: ORDER_C, by: 'osa_hn01', reason: 'Nhân viên kết thúc phiên' }, time: '22:45', date: YESTERDAY },

  /* cv-4 group */
  ...['RS126020305', 'RS126020309'].flatMap((orderId, i): ZaloMessage[] => {
    const o = DEMO_ORDERS.find((x) => x.orderId === orderId);
    return o
      ? [{ msgId: `m-osa-${i}`, conversationId: OSA_GROUP_ID, isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', text: osaAssignText({ ...o, locationType: 'Đô thị' }), time: ['09:12', '09:29'][i], date: TODAY, status: 'sent' }]
      : [];
  }),
  { msgId: 'm-401', conversationId: 'cv-4', isSelf: false, senderName: 'Điều phối CARPLA', text: 'Đơn RS126020301 xe đã đến hiện trường', time: '07:40', date: TODAY },
  { msgId: 'm-402', conversationId: 'cv-4', isSelf: true, senderName: 'VETC Cứu hộ - Miền Bắc', sentByStaff: 'rsa_test1', text: 'Nhận thông tin, cảm ơn anh', time: '07:45', date: TODAY, status: 'sent' },
  { msgId: 'm-403', conversationId: 'cv-4', isSelf: false, senderName: 'Lái xe Nguyễn Văn Tài', attachment: { kind: 'image', name: 'hien-truong.jpg', previewColor: 'bg-amber-200' }, time: '07:58', date: TODAY },

  /* cv-5 */
  { msgId: 'sys-5a', conversationId: 'cv-5', isSelf: true, senderName: 'Hệ thống', system: { kind: 'session_start', orderId: ORDER_D, by: 'lantt' }, time: '17:50', date: YESTERDAY },
  { orderId: ORDER_D, msgId: 'm-501', conversationId: 'cv-5', isSelf: false, senderName: 'Phạm Văn D', reactions: [{ code: '/-heart', by: 'VETC Cứu hộ - Miền Nam', isSelf: true }], text: 'Cảm ơn VETC đã hỗ trợ nhanh!', time: '18:20', date: YESTERDAY },
  { orderId: ORDER_D, msgId: 'm-502', conversationId: 'cv-5', isSelf: true, senderName: 'VETC Cứu hộ - Miền Nam', sentByStaff: 'lantt', text: 'Dạ cảm ơn anh đã sử dụng dịch vụ ạ.', time: '18:25', date: YESTERDAY, status: 'seen' },
  { msgId: 'sys-5b', conversationId: 'cv-5', isSelf: true, senderName: 'Hệ thống', system: { kind: 'session_end', orderId: ORDER_D, by: 'hệ thống', reason: 'Đơn đã hoàn thành' }, time: '18:30', date: YESTERDAY },

  /* cv-6 */
  { msgId: 'm-601', conversationId: 'cv-6', isSelf: false, senderName: 'Hoàng Thị E', text: 'Mình cần cứu hộ gấp, xe ngập nước ở Võ Chí Công', time: '23:10', date: YESTERDAY },
  { msgId: 'm-602', conversationId: 'cv-6', isSelf: false, senderName: 'Hoàng Thị E', text: 'Có ai không ạ??', time: '23:15', date: YESTERDAY },
  { msgId: 'm-603', conversationId: 'cv-6', isSelf: false, senderName: 'Hoàng Thị E', attachment: { kind: 'image', name: 'xe-ngap.jpg', previewColor: 'bg-cyan-200' }, time: '23:16', date: YESTERDAY },
];

const BASE_SESSIONS: ZaloOrderSession[] = [
  { id: 'ss-bl', conversationId: 'cv-blocked', orderId: 'RS126020815', status: 'ACTIVE', startedAt: `${TODAY} 09:30`, startedBy: 'rsa_test1' },
  { id: 'ss-1', conversationId: 'cv-1', orderId: ORDER_A, status: 'ACTIVE', startedAt: `${TODAY} 08:28`, startedBy: 'rsa_test1' },
  {
    id: 'ss-3',
    conversationId: 'cv-3',
    orderId: ORDER_C,
    status: 'CLOSED',
    startedAt: `${YESTERDAY} 21:04`,
    startedBy: 'osa_hn01',
    endedAt: `${YESTERDAY} 22:45`,
    endedBy: 'osa_hn01',
    endReason: 'Nhân viên kết thúc phiên',
  },
  {
    id: 'ss-5',
    conversationId: 'cv-5',
    orderId: ORDER_D,
    status: 'CLOSED',
    startedAt: `${YESTERDAY} 17:50`,
    startedBy: 'lantt',
    endedAt: `${YESTERDAY} 18:30`,
    endedBy: 'hệ thống',
    endReason: 'Đơn đã hoàn thành',
  },
];

/* ------------------------------------------------------------------ */
/* Dữ liệu demo bổ sung: nhiều hội thoại & lịch sử dài để xem thử      */
/* ------------------------------------------------------------------ */

type Line =
  | [who: 'c' | 's' | string, text: string]
  | [who: 'c' | 's' | string, kind: 'img' | 'video' | 'file' | 'sticker' | 'link', value: string, extra?: string];

type Scenario = {
  id: string;
  name: string;
  phone?: string;
  photo?: string;
  accountId: 'za-1' | 'za-2';
  staff: string;
  date: string;
  start: string;
  step?: number;
  unread?: number;
  group?: { members: number };
  /** Phiên đơn: mở sau dòng thứ `at`, đóng sau dòng `endAt` (nếu có) */
  session?: { orderId: string; at: number; endAt?: number; endReason?: string };
  lines: Line[];
};

const ACC_NAME = { 'za-1': 'VETC Cứu hộ - Miền Bắc', 'za-2': 'VETC Cứu hộ - Miền Nam' } as const;
const IMG_COLORS = ['bg-slate-300', 'bg-stone-300', 'bg-sky-200', 'bg-zinc-300', 'bg-neutral-300'];

const addMinutes = (hhmm: string, m: number) => {
  const [h, mi] = hhmm.split(':').map(Number);
  const t = (h * 60 + mi + m) % (24 * 60);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

const SCENARIOS: Scenario[] = [
  {
    id: 'cv-7', name: 'Đỗ Minh Quân', phone: '0912345601', photo: 'men/11', accountId: 'za-1', staff: 'rsa_test1',
    date: TODAY, start: '09:02', step: 2, unread: 2,
    session: { orderId: 'RS126020811', at: 3 },
    lines: [
      ['c', 'Em ơi xe anh bị hết điện ắc quy ở hầm B2 Vincom Bà Triệu'],
      ['c', 'Xe Mazda CX5 biển 29H-456.78'],
      ['s', 'Dạ VETC xin chào anh Quân. Anh cho em xin vị trí chính xác cột số trong hầm để thợ tìm nhanh ạ.'],
      ['c', 'Cột C12 nhé, gần thang máy'],
      ['c', 'img', 'ham-b2-c12.jpg'],
      ['s', 'Dạ em đã tạo đơn RS126020811, thợ kích bình đang di chuyển, dự kiến 20 phút ạ.'],
      ['s', 'Anh để ý điện thoại giúp em, thợ sẽ gọi khi đến hầm ạ.'],
      ['c', 'Ok em'],
      ['c', 'Thợ tên gì em?'],
      ['c', 'Có cần mang theo giấy tờ gì không'],
    ],
  },
  {
    id: 'cv-8', name: 'Bùi Thị Hồng Nhung', phone: '0987654302', photo: 'women/21', accountId: 'za-1', staff: 'hieund2',
    date: TODAY, start: '08:50', step: 3,
    session: { orderId: 'RS126020812', at: 2 },
    lines: [
      ['c', 'Chào bạn, xe mình bị kẹt ở đoạn ngập Nguyễn Khuyến, nước gần tới cửa'],
      ['s', 'Dạ chị đừng cố nổ máy để tránh thủy kích ạ. Chị cho em xin biển số và ảnh hiện trường.'],
      ['c', 'img', 'ngap-nguyen-khuyen-1.jpg'],
      ['c', 'img', 'ngap-nguyen-khuyen-2.jpg'],
      ['c', 'video', 'nuoc-dang-len.mp4', '00:24'],
      ['c', '30G-888.12 nhé'],
      ['s', 'Dạ em đã tạo đơn RS126020812, xe cẩu sàn đang đến. Chị ở trong xe bật đèn khẩn cấp giúp em ạ.'],
      ['c', 'Có mất phí không bạn'],
      ['s', 'Dạ gói của chị có hỗ trợ kéo xe miễn phí 50km đầu ạ. Em gửi chị bảng quyền lợi.'],
      ['s', 'link', 'https://vetc.com.vn/cuu-ho', 'Gói cứu hộ VETC - Bảng quyền lợi'],
      ['c', 'sticker', '🙏'],
    ],
  },
  {
    id: 'cv-9', name: 'Nhóm Cứu hộ Hà Nội - Ca sáng', accountId: 'za-1', staff: 'rsa_test1', date: TODAY, start: '06:30', step: 4, unread: 7,
    group: { members: 24 },
    lines: [
      ['Điều phối Phạm Hưng', 'Chào cả nhà, ca sáng nay có 3 xe cẩu sàn, 2 xe kích bình trực khu nội thành'],
      ['Điều phối Phạm Hưng', 'Ae báo vị trí đầu ca giúp mình nhé'],
      ['Lái xe Trần Văn Hùng', 'Xe 29C-112.33 đang ở bãi Mỹ Đình'],
      ['Lái xe Đặng Quốc Bảo', 'Xe kích bình 01 ở Cầu Giấy'],
      ['Lái xe Nguyễn Văn Tài', 'Xe 29C-556.77 ở Linh Đàm'],
      ['s', 'Nhận đơn RS126020811 hầm B2 Vincom Bà Triệu, ai gần nhận giúp ạ'],
      ['Lái xe Đặng Quốc Bảo', 'Bảo nhận nhé, 15p tới'],
      ['s', 'Cảm ơn anh Bảo, em đã gán đơn trên hệ thống'],
      ['Điều phối Phạm Hưng', 'Lưu ý đường Nguyễn Khuyến đang ngập sâu, ae tránh đi qua'],
      ['Lái xe Trần Văn Hùng', 'img', 'ngap-nguyen-khuyen.jpg'],
      ['Lái xe Trần Văn Hùng', 'video', 'duong-ngap-van-mieu.mp4', '00:41'],
      ['Lái xe Trần Văn Hùng', 'Nước tầm 40cm rồi'],
      ['Điều phối Phạm Hưng', 'link', 'https://giaothong.hanoi.gov.vn/diem-ngap', 'Bản đồ điểm ngập Hà Nội - cập nhật theo giờ'],
      ['s', 'Đơn RS126020812 xe ngập ở Nguyễn Khuyến cần xe cẩu sàn, anh Hùng nhận được không ạ?'],
      ['Lái xe Trần Văn Hùng', 'Ok Hùng nhận, đi đường Văn Miếu vào'],
      ['Lái xe Nguyễn Văn Tài', 'Linh Đàm có khách báo thủng lốp, mình qua luôn'],
      ['Điều phối Phạm Hưng', 'file', 'Lich-truc-tuan-50.xlsx', '42 KB'],
      ['Điều phối Phạm Hưng', 'Lịch trực tuần sau ae xem và phản hồi trước 17h nhé'],
      ['Lái xe Đặng Quốc Bảo', 'Đã đến hầm, đang kích bình cho khách'],
      ['Lái xe Đặng Quốc Bảo', 'img', 'kich-binh-xong.jpg'],
      ['Lái xe Đặng Quốc Bảo', 'img', 'bien-ban-ky.jpg'],
      ['Lái xe Đặng Quốc Bảo', 'video', 'xe-no-may.mp4', '00:12'],
      ['Lái xe Đặng Quốc Bảo', 'Xong rồi, khách ký biên bản'],
      ['s', 'sticker', '👍'],
      ['Lái xe Trần Văn Hùng', 'Đã cẩu xe 30G-888.12 lên sàn, đang về gara Thành Công'],
      ['Điều phối Phạm Hưng', 'Ae nhớ chụp ảnh biên bản gửi vào nhóm nhé'],
      ['Điều phối Phạm Hưng', 'file', 'Quy-trinh-cuu-ho-xe-ngap.pdf', '1.2 MB'],
      ['Điều phối Phạm Hưng', 'link', 'https://vetc.com.vn/cuu-ho/huong-dan-lai-xe', 'Hướng dẫn nghiệp vụ cho lái xe cứu hộ'],
    ],
  },
  {
    id: 'cv-10', name: 'Võ Thanh Tùng', phone: '0933112203', photo: 'men/36', accountId: 'za-1', staff: 'osa_hn01',
    date: TODAY, start: '07:15', step: 6,
    session: { orderId: 'RS126020805', at: 1, endAt: 7, endReason: 'Đơn đã hoàn thành' },
    lines: [
      ['c', 'Xe mình thủng lốp trên cao tốc Pháp Vân km 12 chiều về Hà Nội'],
      ['s', 'Dạ anh tấp vào làn khẩn cấp, đặt biển cảnh báo phía sau 50m giúp em ạ. Em đã tạo đơn RS126020805.'],
      ['c', 'Ok, mình đứng sau dải phân cách rồi'],
      ['s', 'Dạ xe đang đến, dự kiến 30 phút do cao tốc đang đông ạ.'],
      ['c', 'Thợ đến rồi nhé'],
      ['c', 'img', 'thay-lop.jpg'],
      ['s', 'Dạ em cảm ơn anh. Anh đánh giá dịch vụ giúp em qua tin nhắn SMS nhé ạ.'],
      ['c', 'sticker', '👍'],
    ],
  },
  {
    id: 'cv-11', name: 'Lý Thu Trang', phone: '0978001104', photo: 'women/33', accountId: 'za-1', staff: 'rsa_test1',
    date: TODAY, start: '10:05', step: 1, unread: 3,
    lines: [
      ['c', 'Cho mình hỏi gói cứu hộ năm nay giá bao nhiêu ạ'],
      ['c', 'Xe mình là Vios 2019'],
      ['c', 'Mua online được không bạn'],
    ],
  },
  {
    id: 'cv-12', name: 'Hà Văn Phúc', phone: '0904556605', photo: 'men/58', accountId: 'za-1', staff: 'hieund2',
    date: YESTERDAY, start: '16:40', step: 4,
    session: { orderId: 'RS126020722', at: 2, endAt: 12, endReason: 'Đơn đã hoàn thành' },
    lines: [
      ['c', 'Xe mình không nổ được máy, đèn báo lỗi động cơ sáng'],
      ['c', 'img', 'den-bao-loi.jpg'],
      ['s', 'Dạ anh cho em xin biển số và địa chỉ ạ.'],
      ['c', '30E-221.09, ngõ 168 Hào Nam'],
      ['s', 'Dạ em đã tạo đơn RS126020722, thợ sẽ kiểm tra tại chỗ trước, nếu không khắc phục được sẽ kéo về gara ạ.'],
      ['c', 'Ok, gara gần nhất là đâu em'],
      ['s', 'Dạ gara Carpla Thái Hà cách anh 2km ạ.'],
      ['c', 'Được, kéo về đó giúp mình'],
      ['s', 'Dạ thợ báo phải kéo xe do hỏng bơm xăng ạ.'],
      ['c', 'Ừ kéo đi em'],
      ['s', 'file', 'Bien-ban-ban-giao-xe.pdf', '312 KB'],
      ['s', 'Dạ xe đã đến gara, em gửi anh biên bản bàn giao ạ.'],
      ['c', 'Cảm ơn em nhiều'],
    ],
  },
  {
    id: 'cv-13', name: 'Trịnh Ngọc Ánh', phone: '0966778806', photo: 'women/45', accountId: 'za-1', staff: 'rsa_test1',
    date: YESTERDAY, start: '20:10', step: 3,
    lines: [
      ['c', 'Hôm trước bên mình cứu hộ xe cho em, em muốn xin hóa đơn VAT'],
      ['s', 'Dạ chị cho em xin mã đơn hoặc biển số xe và thông tin xuất hóa đơn ạ.'],
      ['c', 'file', 'Thong-tin-xuat-hoa-don.docx', '18 KB'],
      ['c', 'Biển 30K-559.88 nhé'],
      ['s', 'Dạ em đã chuyển bộ phận kế toán, hóa đơn sẽ gửi qua email trong 3 ngày làm việc ạ.'],
      ['c', 'Ok em'],
    ],
  },
  {
    id: 'cv-14', name: 'Đặng Hoàng Long', phone: '0915667707', photo: 'men/71', accountId: 'za-1', staff: 'osa_hn01',
    date: '06/12/2026', start: '13:20', step: 5,
    session: { orderId: 'RS126020611', at: 2, endAt: 7, endReason: 'Đơn đã hủy' },
    lines: [
      ['c', 'Xe mình bị khóa bánh ở bãi gửi xe, cần mở khóa'],
      ['s', 'Dạ khóa bánh do bãi xe khóa hay khóa của xe ạ?'],
      ['c', 'Khóa vô lăng bị kẹt không vặn chìa được'],
      ['s', 'Dạ em đã tạo đơn RS126020611 và điều thợ ạ.'],
      ['c', 'À thôi mình lắc vô lăng mở được rồi'],
      ['c', 'Hủy giúp mình nhé, cảm ơn'],
      ['s', 'Dạ em hủy đơn cho anh rồi ạ. Chúc anh thượng lộ bình an.'],
      ['c', 'sticker', '😂'],
    ],
  },
  {
    id: 'cv-15', name: 'Phan Thị Mai', phone: '0981223308', photo: 'women/62', accountId: 'za-1', staff: 'rsa_test1',
    date: '05/12/2026', start: '09:00', step: 7,
    lines: [
      ['c', 'Bên mình có hỗ trợ cứu hộ xe máy không ạ'],
      ['s', 'Dạ hiện VETC chỉ hỗ trợ ô tô dưới 9 chỗ ạ.'],
      ['c', 'Vâng cảm ơn bạn'],
    ],
  },
  {
    id: 'cv-16', name: 'Cao Văn Dũng', phone: '0909443309', photo: 'men/90', accountId: 'za-2', staff: 'lantt',
    date: YESTERDAY, start: '14:00', step: 5, unread: 1,
    session: { orderId: 'RS126020731', at: 2 },
    lines: [
      ['c', 'Xe tải nhẹ của công ty bị chết máy ở Quốc lộ 1A, Bình Chánh'],
      ['s', 'Dạ anh cho em xin biển số và tải trọng xe ạ.'],
      ['c', '51D-123.45, xe 1.9 tấn'],
      ['s', 'Dạ em đã tạo đơn RS126020731, xe cẩu đang đến ạ.'],
      ['c', 'Bao lâu tới vậy em'],
      ['c', 'Hàng đang cần giao gấp'],
    ],
  },
  {
    id: 'cv-17', name: 'Nguyễn Thị Kim Oanh', phone: '0938556610', photo: 'women/75', accountId: 'za-2', staff: 'minhpq',
    date: '06/12/2026', start: '19:30', step: 4,
    session: { orderId: 'RS126020622', at: 1, endAt: 8, endReason: 'Đơn đã hoàn thành' },
    lines: [
      ['c', 'Xe em bị bể kính chắn gió do đá văng trên cao tốc Long Thành'],
      ['s', 'Dạ chị an toàn không ạ? Em tạo đơn RS126020622 để hỗ trợ chị.'],
      ['c', 'Em ổn, chỉ là không nhìn rõ đường'],
      ['c', 'img', 'kinh-vo.jpg'],
      ['s', 'Dạ chị dừng ở trạm dừng chân km 25, xe kéo sẽ đến đó ạ.'],
      ['c', 'Dạ'],
      ['s', 'Xe kéo đã đến, chị kiểm tra giúp em biển số 51C-998.77 ạ.'],
      ['c', 'Đúng rồi ạ'],
      ['s', 'Dạ xe đã về gara Toyota Đông Sài Gòn ạ.'],
      ['c', 'Cảm ơn bạn nhiều nha'],
    ],
  },
  {
    id: 'cv-18', name: 'Tạ Quang Huy', phone: '0947889911', photo: 'men/17', accountId: 'za-1', staff: 'rsa_test1',
    date: '01/12/2026', start: '11:10', step: 3,
    lines: [
      ['c', 'Mình muốn gia hạn gói cứu hộ'],
      ['s', 'Dạ anh gia hạn trực tiếp trên app VETC mục Dịch vụ > Cứu hộ ạ.'],
      ['s', 'link', 'https://vetc.com.vn/app', 'Tải ứng dụng VETC'],
      ['c', 'Ok mình làm được rồi'],
    ],
  },
];

/* Lịch sử cũ hơn của khách Nguyễn Văn A (đơn tuần trước) để thử cuộn xem lại */
const CV1_HISTORY: Scenario = {
  id: 'cv-1', name: 'Nguyễn Văn A', accountId: 'za-1', staff: 'hieund2', date: '01/12/2026', start: '18:05', step: 3,
  session: { orderId: 'RS126020101', at: 2, endAt: 14, endReason: 'Đơn đã hoàn thành' },
  lines: [
    ['c', 'Bạn ơi xe mình bị xịt lốp ở Hoàng Quốc Việt'],
    ['c', 'Lốp sau bên phải'],
    ['s', 'Dạ em đã tạo đơn RS126020101 cho anh ạ. Anh có lốp dự phòng không ạ?'],
    ['c', 'Có nhưng mình không biết thay'],
    ['s', 'Dạ thợ sẽ thay giúp anh, dự kiến 20 phút đến ạ.'],
    ['c', 'Ok'],
    ['c', 'img', 'lop-xit.jpg'],
    ['c', 'video', 'tieng-keu-lop.mp4', '00:09'],
    ['s', 'Dạ em nhận được ảnh rồi ạ.'],
    ['c', 'Thợ đến chưa bạn'],
    ['s', 'Dạ thợ còn 5 phút nữa ạ, đang kẹt xe ở Phạm Văn Đồng.'],
    ['c', 'Đến rồi nhé'],
    ['c', 'Thay nhanh quá'],
    ['s', 'file', 'Bien-ban-thay-lop.pdf', '196 KB'],
    ['s', 'link', 'https://vetc.com.vn/danh-gia', 'Đánh giá dịch vụ cứu hộ VETC'],
    ['s', 'Dạ cảm ơn anh. Anh nhớ đi vá lốp chính sớm giúp em nhé ạ.'],
    ['c', 'sticker', '👍'],
    ['c', 'Bên mình làm nhanh lắm, cảm ơn nha'],
  ],
};

const buildScenario = (sc: Scenario, idx: number) => {
  const msgs: ZaloMessage[] = [];
  const sessions: ZaloOrderSession[] = [];
  const accName = ACC_NAME[sc.accountId];
  let time = sc.start;
  let activeOrder: string | undefined;
  const pushSystem = (kind: 'session_start' | 'session_end') => {
    const ss = sc.session!;
    msgs.push({
      msgId: `x${idx}-sys-${kind}`,
      conversationId: sc.id,
      isSelf: true,
      senderName: 'Hệ thống',
      system: { kind, orderId: ss.orderId, by: kind === 'session_end' && ss.endReason !== 'Nhân viên kết thúc phiên' ? 'hệ thống' : sc.staff, reason: kind === 'session_end' ? ss.endReason : undefined },
      time,
      date: sc.date,
    });
  };
  sc.lines.forEach((line, i) => {
    if (sc.session && i === sc.session.at) {
      pushSystem('session_start');
      activeOrder = sc.session.orderId;
      sessions.push({ id: `ss-x${idx}`, conversationId: sc.id, orderId: sc.session.orderId, status: 'ACTIVE', startedAt: `${sc.date} ${time}`, startedBy: sc.staff });
    }
    if (sc.session && sc.session.endAt !== undefined && i === sc.session.endAt) {
      pushSystem('session_end');
      activeOrder = undefined;
      Object.assign(sessions[sessions.length - 1], { status: 'CLOSED', endedAt: `${sc.date} ${time}`, endedBy: 'hệ thống', endReason: sc.session.endReason });
    }
    const [who, a, b, c] = line as [string, string, string?, string?];
    const isSelf = who === 's';
    const base: ZaloMessage = {
      msgId: `x${idx}-${i}`,
      conversationId: sc.id,
      isSelf,
      senderName: isSelf ? accName : who === 'c' ? sc.name : who,
      sentByStaff: isSelf ? sc.staff : undefined,
      time,
      date: sc.date,
      status: isSelf ? (i >= sc.lines.length - 2 && sc.date === TODAY ? 'sent' : 'seen') : undefined,
      orderId: activeOrder,
    };
    if (b === undefined) base.text = a;
    else if (a === 'img') base.attachment = { kind: 'image', name: b, previewColor: IMG_COLORS[i % IMG_COLORS.length] };
    else if (a === 'video') base.attachment = { kind: 'video', name: b, duration: c ?? '00:15', previewColor: 'bg-slate-700' };
    else if (a === 'file') base.attachment = { kind: 'file', name: b, size: c };
    else if (a === 'sticker') base.sticker = b;
    else if (a === 'link') base.link = { url: b, title: c ?? b };
    msgs.push(base);
    time = addMinutes(time, (sc.step ?? 2) + (i % 3));
  });
  return { msgs, sessions, lastTime: msgs[msgs.length - 1]?.time ?? sc.start };
};

const lastLabel = (date: string, time: string) => (date === TODAY ? time : date === YESTERDAY ? 'Hôm qua' : date.slice(0, 5));

const EXTRA_CONVERSATIONS: ZaloConversation[] = [];
const EXTRA_MESSAGES: ZaloMessage[] = [];
const EXTRA_SESSIONS: ZaloOrderSession[] = [];

SCENARIOS.forEach((sc, idx) => {
  const { msgs, sessions, lastTime } = buildScenario(sc, idx);
  EXTRA_MESSAGES.push(...msgs);
  EXTRA_SESSIONS.push(...sessions);
  EXTRA_CONVERSATIONS.push({
    id: sc.id,
    accountId: sc.accountId,
    threadId: `55019${String(30000000 + idx * 7919)}`,
    type: sc.group ? 'GROUP' : 'USER',
    name: sc.name,
    phone: sc.phone,
    avatarColor: 'bg-gray-400',
    avatarUrl: sc.photo ? `https://randomuser.me/api/portraits/${sc.photo}.jpg` : undefined,
    unread: sc.unread ?? 0,
    lastMessageAt: lastLabel(sc.date, lastTime),
    memberCount: sc.group?.members,
  });
});

const cv1Old = buildScenario(CV1_HISTORY, 99);

/** Thứ tự thời gian của tin (dd/MM/yyyy + HH:mm) */
const msgKey = (m: ZaloMessage) => `${m.date.slice(6, 10)}${m.date.slice(3, 5)}${m.date.slice(0, 2)}${m.time}`;

export const INITIAL_MESSAGES: ZaloMessage[] = [...cv1Old.msgs, ...BASE_MESSAGES, ...EXTRA_MESSAGES];

export const INITIAL_SESSIONS: ZaloOrderSession[] = [...cv1Old.sessions, ...BASE_SESSIONS, ...EXTRA_SESSIONS];

/** Hội thoại sắp xếp theo tin mới nhất */
export const INITIAL_CONVERSATIONS: ZaloConversation[] = (() => {
  const last: Record<string, string> = {};
  INITIAL_MESSAGES.forEach((m) => {
    const k = msgKey(m);
    if (!last[m.conversationId] || k > last[m.conversationId]) last[m.conversationId] = k;
  });
  return [...BASE_CONVERSATIONS, ...EXTRA_CONVERSATIONS].sort((a, b) => (last[b.id] ?? '').localeCompare(last[a.id] ?? ''));
})();

/** Trạng thái đơn kết thúc → tự đóng phiên chat */
export const TERMINAL_ORDER_STATUSES = ['FINISH-COMPLETED', 'FINISH-CANCELLED'];

export const QUICK_REPLIES: string[] = [
  'Dạ VETC xin chào, anh/chị cho em xin biển số xe và vị trí hiện tại ạ.',
  'Dạ em đã tiếp nhận yêu cầu, đang điều phối xe cứu hộ ạ.',
  'Dạ xe cứu hộ đang trên đường đến, anh/chị bật đèn khẩn cấp giúp em ạ.',
  'Dạ đơn cứu hộ đã hoàn thành, cảm ơn anh/chị đã sử dụng dịch vụ VETC.',
];

export const findOrderById = (orderId: string) => DEMO_ORDERS.find((o) => o.orderId === orderId);

export { DEMO_ORDERS };
export type { DemoOrderRow };
