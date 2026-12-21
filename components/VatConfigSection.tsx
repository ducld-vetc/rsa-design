import React from 'react';
import { Info, Lock, Percent, Plus, Trash2 } from 'lucide-react';
import { SectionHeader, inputClass, outlineBtnClass } from '../pages/rescue-partner-admin/adminUi';
import { emptyDraft, formatVatDateTime, sortDrafts, type VatPeriodDraft } from '../data/vatMockData';

type Mode = 'view' | 'edit' | 'create';

const statusOf = (from: string, to: string | null, now: string) => {
  if (!from) return { label: 'Chưa nhập', cls: 'text-gray-400' };
  if (to && to <= now) return { label: 'Hết hiệu lực', cls: 'text-gray-500' };
  if (from <= now) return { label: 'Đang áp dụng', cls: 'text-vetc-green' };
  return { label: 'Sắp áp dụng', cls: 'text-amber-600' };
};

const thCls = 'px-3 py-2 text-left font-semibold whitespace-nowrap';
const tdCls = 'px-3 py-2 align-middle';

/**
 * Khối "Cấu hình VAT" trên màn Gói cứu hộ / Dịch vụ cứu hộ.
 * - Tạo mới: Nhập ít nhất 1 giai đoạn, phải có giai đoạn hiệu lực tại thời điểm tạo.
 * - Chỉnh sửa: Giai đoạn đã bắt đầu bị khóa; chỉ thêm / sửa / xóa giai đoạn từ thời điểm hiện tại trở đi.
 * - Hiệu lực đến tự lấy theo Hiệu lực từ của giai đoạn sau → Các giai đoạn luôn liên tục.
 */
const VatConfigSection: React.FC<{
  mode: Mode;
  periods: VatPeriodDraft[];
  onChange: (next: VatPeriodDraft[]) => void;
  now: string;
}> = ({ mode, periods, onChange, now }) => {
  const readOnly = mode === 'view';
  const rows = sortDrafts(periods);

  const patch = (key: string, value: Partial<VatPeriodDraft>) =>
    onChange(periods.map((p) => (p.key === key ? { ...p, ...value } : p)));
  const remove = (key: string) => onChange(periods.filter((p) => p.key !== key));
  const add = () => onChange([...periods, emptyDraft()]);

  return (
    <div className="border rounded-lg shadow-sm overflow-hidden bg-white w-full min-w-0">
      <SectionHeader title="Cấu hình VAT" icon={<Percent size={16} />} />
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-2 text-[12px] text-gray-500 leading-relaxed">
          <Info size={14} className="shrink-0 mt-0.5 text-gray-400" />
          <div className="space-y-0.5">
            <p>Thuế suất chốt theo thời điểm xuất hóa đơn: Hóa đơn xuất trong giai đoạn nào dùng thuế suất của giai đoạn đó.</p>
            <p>Hiệu lực đến = Hiệu lực từ của giai đoạn sau. Giai đoạn cuối không thời hạn.</p>
            {mode === 'create' && <p>Bắt buộc có giai đoạn hiệu lực tại thời điểm tạo.</p>}
            {mode === 'edit' && (
              <p>Giai đoạn đã bắt đầu không được sửa / xóa. Chỉ thêm hoặc sửa giai đoạn có Hiệu lực từ sau thời điểm hiện tại.</p>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded border">
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="bg-green-50/50 text-gray-600 border-b">
                <th className={`${thCls} w-10 text-center`}>STT</th>
                <th className={`${thCls} w-28`}>Thuế suất (%)</th>
                <th className={`${thCls} w-48`}>Hiệu lực từ</th>
                <th className={`${thCls} w-36`}>Hiệu lực đến</th>
                <th className={`${thCls} w-28`}>Tình trạng</th>
                <th className={`${thCls} min-w-[160px]`}>Ghi chú</th>
                {!readOnly && <th className={`${thCls} w-16 text-center`}>Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={readOnly ? 6 : 7} className="px-3 py-4 text-center text-gray-400">
                    Chưa có giai đoạn VAT.
                  </td>
                </tr>
              )}
              {rows.map((row, i) => {
                const to = rows[i + 1]?.effectiveFrom || null;
                const status = statusOf(row.effectiveFrom, to, now);
                const editable = !readOnly && !row.locked;
                return (
                  <tr key={row.key} className="border-b last:border-b-0">
                    <td className={`${tdCls} text-center text-gray-500`}>{i + 1}</td>
                    <td className={tdCls}>
                      {editable ? (
                        <input
                          className={inputClass}
                          value={row.vatRate}
                          inputMode="decimal"
                          placeholder="10"
                          onChange={(e) => patch(row.key, { vatRate: e.target.value.replace(/[^\d.]/g, '') })}
                        />
                      ) : (
                        <span className="font-semibold text-gray-800">{row.vatRate}%</span>
                      )}
                    </td>
                    <td className={tdCls}>
                      {editable ? (
                        <input
                          type="datetime-local"
                          className={inputClass}
                          value={row.effectiveFrom}
                          onChange={(e) => patch(row.key, { effectiveFrom: e.target.value })}
                        />
                      ) : (
                        <span className="inline-flex items-center gap-1 text-gray-700">
                          {row.locked && !readOnly && <Lock size={12} className="text-gray-400" />}
                          {formatVatDateTime(row.effectiveFrom)}
                        </span>
                      )}
                    </td>
                    <td className={`${tdCls} text-gray-700 whitespace-nowrap`}>
                      {to ? formatVatDateTime(to) : <span className="text-gray-400">Không thời hạn</span>}
                    </td>
                    <td className={`${tdCls} font-bold whitespace-nowrap ${status.cls}`}>{status.label}</td>
                    <td className={tdCls}>
                      {editable ? (
                        <input
                          className={inputClass}
                          value={row.note}
                          placeholder="Căn cứ pháp lý, lý do…"
                          onChange={(e) => patch(row.key, { note: e.target.value })}
                        />
                      ) : (
                        <span className="text-gray-600">{row.note}</span>
                      )}
                    </td>
                    {!readOnly && (
                      <td className={`${tdCls} text-center`}>
                        {editable && rows.length > 1 && (
                          <button
                            type="button"
                            onClick={() => remove(row.key)}
                            className="p-1 text-red-500 hover:bg-red-50 rounded"
                            title="Xóa giai đoạn"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!readOnly && (
          <button type="button" onClick={add} className={outlineBtnClass}>
            <Plus size={16} />
            <span>Thêm giai đoạn</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default VatConfigSection;
