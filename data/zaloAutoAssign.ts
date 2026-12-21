import { ZALO_STAFF, type ZaloAccount, type ZaloStaff } from './zaloChatMockData';

/* ------------------------------------------------------------------ */
/* Phân bổ tự động nhân viên ↔ tài khoản Zalo                          */
/*                                                                    */
/* 1. Tải của tài khoản = số hội thoại đang có phiên mở.               */
/* 2. Số nhân viên cần = max(tối thiểu/tài khoản, ⌈tải / hội thoại mỗi  */
/*    nhân viên⌉).                                                     */
/* 3. Lấp tài khoản tải cao trước. Ứng viên xếp theo: cùng nhóm →      */
/*    ít tài khoản đang phụ trách → tải hiện tại thấp → username.      */
/*    Một nhân viên phụ trách tối đa N tài khoản.                      */
/* 4. Nhân viên chưa có tài khoản nào → đưa vào tài khoản cùng nhóm có */
/*    tải / nhân viên cao nhất.                                        */
/* Tài khoản Bị khóa: gỡ hết. Chưa cấu hình: giữ nguyên.               */
/* ------------------------------------------------------------------ */

export type AutoAssignMode = 'FILL' | 'REBALANCE';

export type AutoAssignOptions = {
  /** FILL: giữ phân bổ hiện tại, chỉ bổ sung. REBALANCE: phân bổ lại từ đầu */
  mode: AutoAssignMode;
  minPerAccount: number;
  maxAccountsPerStaff: number;
  convPerStaff: number;
};

export const DEFAULT_AUTO_ASSIGN: AutoAssignOptions = {
  mode: 'FILL',
  minPerAccount: 2,
  maxAccountsPerStaff: 2,
  convPerStaff: 5,
};

export type AutoAssignRow = {
  accountId: string;
  load: number;
  target: number;
  before: string[];
  after: string[];
  added: string[];
  removed: string[];
  /** Lý do chọn từng nhân viên được thêm */
  reasons: Record<string, string>;
  /** Số nhân viên còn thiếu so với nhu cầu */
  shortage: number;
  /** Tài khoản không tham gia phân bổ */
  skipped?: string;
};

type LoadInput = { accountId: string; activeConversations: number }[];

const isEligible = (a: ZaloAccount) => a.status === 'CONNECTED' || a.status === 'DISCONNECTED';

export const planAutoAssign = (
  accounts: ZaloAccount[],
  loads: LoadInput,
  options: AutoAssignOptions = DEFAULT_AUTO_ASSIGN,
  staff: ZaloStaff[] = ZALO_STAFF,
  /** Chỉ gợi ý cho 1 tài khoản (nút trong dialog phân bổ), các tài khoản khác giữ nguyên */
  only?: { accountId: string; selected: string[] },
): AutoAssignRow[] => {
  const { mode, minPerAccount, maxAccountsPerStaff, convPerStaff } = options;
  const validStaff = new Set(staff.map((s) => s.username));
  const loadOf = (id: string) => loads.find((l) => l.accountId === id)?.activeConversations ?? 0;
  const teamOf = (u: string) => staff.find((s) => s.username === u)?.team ?? '';

  const inScope = (a: ZaloAccount) => (only ? a.status !== 'LOCKED' : isEligible(a));
  const plan = new Map<string, string[]>();
  accounts.forEach((a) => {
    const current = (only?.accountId === a.id ? only.selected : a.assignedStaff).filter((u) => validStaff.has(u));
    if (only && only.accountId !== a.id) plan.set(a.id, isEligible(a) ? current : []);
    else if (a.status === 'LOCKED') plan.set(a.id, []);
    else if (!inScope(a)) plan.set(a.id, current);
    else plan.set(a.id, mode === 'REBALANCE' && !only ? [] : current);
  });

  const scoped = accounts.filter(inScope);
  const counted = accounts.filter((a) => isEligible(a) || only?.accountId === a.id);
  const target = (a: ZaloAccount) =>
    Math.min(staff.length, Math.max(minPerAccount, Math.ceil(loadOf(a.id) / Math.max(1, convPerStaff))));
  const accountsOf = (u: string) => counted.filter((a) => plan.get(a.id)!.includes(u));
  const staffLoad = (u: string) =>
    accountsOf(u).reduce((sum, a) => sum + loadOf(a.id) / Math.max(1, plan.get(a.id)!.length), 0);
  const teamMatch = (a: ZaloAccount, u: string) => (a.preferredTeams ?? []).includes(teamOf(u));
  const reasons = new Map<string, Record<string, string>>();
  const note = (accountId: string, u: string, text: string) =>
    reasons.set(accountId, { ...(reasons.get(accountId) ?? {}), [u]: text });

  // Bước 1: lấp đủ số nhân viên cần, tài khoản tải cao trước
  const order = [...scoped]
    .filter((a) => !only || a.id === only.accountId)
    .sort((x, y) => loadOf(y.id) - loadOf(x.id) || x.id.localeCompare(y.id));
  const shortage = new Map<string, number>();
  order.forEach((a) => {
    const need = target(a);
    while (plan.get(a.id)!.length < need) {
      const candidates = staff
        .map((s) => s.username)
        .filter((u) => !plan.get(a.id)!.includes(u) && accountsOf(u).length < maxAccountsPerStaff)
        .sort(
          (u, v) =>
            Number(!teamMatch(a, u)) - Number(!teamMatch(a, v)) ||
            accountsOf(u).length - accountsOf(v).length ||
            staffLoad(u) - staffLoad(v) ||
            u.localeCompare(v),
        );
      const pick = candidates[0];
      if (!pick) {
        shortage.set(a.id, need - plan.get(a.id)!.length);
        break;
      }
      const n = accountsOf(pick).length;
      note(
        a.id,
        pick,
        `${teamMatch(a, pick) ? `Cùng nhóm ${teamOf(pick)}` : `Hỗ trợ từ ${teamOf(pick)}`} · đang phụ trách ${n} tài khoản`,
      );
      plan.set(a.id, [...plan.get(a.id)!, pick]);
    }
  });

  // Bước 2: không để nhân viên nào không có tài khoản
  if (!only && scoped.length) {
    staff.forEach((s) => {
      if (accountsOf(s.username).length > 0) return;
      const best = [...scoped].sort(
        (x, y) =>
          Number(!teamMatch(x, s.username)) - Number(!teamMatch(y, s.username)) ||
          loadOf(y.id) / Math.max(1, plan.get(y.id)!.length) - loadOf(x.id) / Math.max(1, plan.get(x.id)!.length) ||
          x.id.localeCompare(y.id),
      )[0];
      note(best.id, s.username, 'Chưa phụ trách tài khoản nào · vào tài khoản tải cao nhất');
      plan.set(best.id, [...plan.get(best.id)!, s.username]);
    });
  }

  return accounts
    .filter((a) => !only || a.id === only.accountId)
    .map((a) => {
      const before = a.assignedStaff;
      const after = plan.get(a.id)!;
      return {
        accountId: a.id,
        load: loadOf(a.id),
        target: inScope(a) ? target(a) : 0,
        before,
        after,
        added: after.filter((u) => !before.includes(u)),
        removed: before.filter((u) => !after.includes(u)),
        reasons: reasons.get(a.id) ?? {},
        shortage: shortage.get(a.id) ?? 0,
        skipped: a.status === 'LOCKED' ? 'Bị khóa — gỡ toàn bộ nhân viên' : !inScope(a) ? 'Chưa cấu hình — giữ nguyên' : undefined,
      };
    });
};
