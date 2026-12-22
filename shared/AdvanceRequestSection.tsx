import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Eye, Upload, X } from 'lucide-react';
import AppSelect from './AppSelect';
import {
  ADVANCE_STATUS_LABEL,
  ADVANCE_USERS,
  cancelAdvanceRequest,
  confirmedAmount,
  createAdvanceRequest,
  getAdvanceRequestVersion,
  getAdvanceRequests,
  isAdvanceLocked,
  seedOrderAdvances,
  subscribeAdvanceRequests,
  isAdvanceEditable,
  updateAdvanceRequest,
  type AdvanceRequest,
} from '../data/advanceRequestStore';

type PhotoFile = { name: string; url: string };

type FieldErrors = Partial<Record<'advancer' | 'holder' | 'amount', string>>;

const formatMoney = (value: number) => value.toLocaleString('en-US');

const parseMoney = (value: string) => Number(value.replace(/[^\d]/g, '')) || 0;

const statusClass: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-green-50 text-green-700 border-green-200',
  rejected: 'bg-red-50 text-red-600 border-red-200',
  cancelled: 'bg-gray-100 text-gray-500 border-gray-200',
};

interface AdvanceRequestSectionProps {
  orderId: string;
  refundAmount: number;
  supplierCost: number;
}

const AdvanceRequestSection: React.FC<AdvanceRequestSectionProps> = ({
  orderId,
  refundAmount,
  supplierCost,
}) => {
  useSyncExternalStore(subscribeAdvanceRequests, getAdvanceRequestVersion);
  const [listOpen, setListOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<AdvanceRequest['status']>('pending');
  const [proof, setProof] = useState<PhotoFile | null>(null);
  const [formError, setFormError] = useState('');
  const formRef = useRef<HTMLDivElement>(null);
  const [advancerName, setAdvancerName] = useState(ADVANCE_USERS[0].name);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [accountHolder, setAccountHolder] = useState('');
  const [attachment, setAttachment] = useState<PhotoFile | null>(null);
  const [cccdFront, setCccdFront] = useState<PhotoFile | null>(null);
  const [cccdBack, setCccdBack] = useState<PhotoFile | null>(null);
  const [preview, setPreview] = useState<PhotoFile | null>(null);

  useEffect(() => {
    seedOrderAdvances(orderId, refundAmount, supplierCost);
  }, [orderId, refundAmount, supplierCost]);

  const rows = getAdvanceRequests(orderId).filter((row) => row.status !== 'cancelled');
  const locked = isAdvanceLocked(orderId);
  const requestedTotal = rows
    .filter((row) => row.status === 'pending')
    .reduce((sum, row) => sum + row.requestedAmount, 0);
  const advancedTotal =
    confirmedAmount(orderId, 'refund_customer') + confirmedAmount(orderId, 'pay_supplier');

  const editing = editingId ? rows.find((row) => row.id === editingId) ?? null : null;

  const resetForm = () => {
    setEditingId(null);
    setFormError('');
    setAdvancerName(ADVANCE_USERS[0].name);
    setFieldErrors({});
    setAmount('');
    setNote('');
    setAccountHolder('');
    setAttachment(null);
    setCccdFront(null);
    setCccdBack(null);
    setProof(null);
  };

  const clearFieldError = (key: keyof FieldErrors) => {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const closeForm = () => {
    resetForm();
    setFormOpen(false);
  };

  const toggleCreateForm = () => {
    if (editingId) {
      resetForm();
      setFormOpen(true);
      return;
    }
    setFormOpen((current) => !current);
  };

  const startEdit = (row: AdvanceRequest) => {
    setFieldErrors({});
    setFormError('');
    setEditingId(row.id);
    setEditingStatus(row.status);
    setProof(toPhoto(row.proofLabel || 'Ủy nhiệm chi', row.proofUrl));
    setAdvancerName(row.advancerName);
    setAccountHolder(row.accountHolder);
    setAmount(formatMoney(row.requestedAmount));
    setNote(row.note);
    setAttachment(toPhoto('QR chuyển khoản', row.qrUrl));
    setCccdFront(toPhoto('CCCD mặt trước', row.cccdFrontUrl));
    setCccdBack(toPhoto('CCCD mặt sau', row.cccdBackUrl));
    setFormOpen(true);
    window.requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    );
  };

  const formValues = {
    accountHolder: accountHolder.trim(),
    requestedAmount: parseMoney(amount),
    note: note.trim(),
    qrUrl: attachment?.url ?? '',
    cccdFrontUrl: cccdFront?.url ?? '',
    cccdBackUrl: cccdBack?.url ?? '',
    proofLabel: proof?.name ?? '',
    proofUrl: proof?.url ?? '',
  };
  const editingConfirmed = editingId !== null && editingStatus === 'confirmed';
  const unchanged =
    editing !== null &&
    (Object.keys(formValues) as (keyof typeof formValues)[]).every(
      (key) => editing[key] === formValues[key]
    );

  const handleSubmit = () => {
    const requested = parseMoney(amount);
    const nextErrors: FieldErrors = {};
    if (!advancerName) nextErrors.advancer = 'Chọn người tạm ứng.';
    if (!accountHolder.trim()) nextErrors.holder = 'Nhập tên chủ tài khoản.';
    if (requested <= 0) nextErrors.amount = 'Nhập số tiền lớn hơn 0.';
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (editingId) {
      if (!updateAdvanceRequest(editingId, editingStatus, formValues)) {
        setFormError('Yêu cầu vừa được cập nhật hoặc đơn đã khóa. Vui lòng tải lại và kiểm tra.');
        return;
      }
      closeForm();
      setListOpen(true);
      return;
    }
    createAdvanceRequest({
      ...formValues,
      orderId,
      advancerName,
      purpose: 'refund_customer',
      reimburseBy: 'accountant',
      reasonId: '',
      bankName: '',
      accountNumber: '',
    });
    closeForm();
    setListOpen(true);
  };

  const pendingCount = rows.filter((row) => row.status === 'pending').length;

  return (
    <div className="pt-4 border-t border-gray-100">
      <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-4 flex items-center">
        <span className="w-1 h-3 bg-vetc-green mr-2 rounded-full" />
        Tạm ứng
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
        <MoneyField
          label="Yêu cầu ứng tiền"
          value={requestedTotal}
          valueClass="text-gray-800"
          action={
            <button
              type="button"
              title="Tạo yêu cầu ứng tiền"
              disabled={locked}
              aria-expanded={formOpen}
              onClick={toggleCreateForm}
              className={`shrink-0 px-2.5 py-1.5 rounded text-[10px] font-bold shadow-sm whitespace-nowrap transition-all active:scale-95 ${formOpen ? 'border border-green-600 bg-white text-green-700 hover:bg-green-50' : 'bg-green-600 text-white hover:bg-green-700'} ${locked ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Yêu cầu
            </button>
          }
          hint={
            locked
              ? 'Đã tạo đề nghị thanh toán'
              : pendingCount > 0
                ? `${pendingCount} yêu cầu đang chờ`
                : undefined
          }
        />
        <MoneyField
          label="Đã ứng tiền"
          value={advancedTotal}
          valueClass="text-blue-600"
          action={
            <button
              type="button"
              title="Danh sách đã ứng tiền"
              aria-expanded={listOpen}
              onClick={() => setListOpen((current) => !current)}
              className={`shrink-0 border px-2.5 py-1.5 rounded text-[10px] font-bold shadow-sm whitespace-nowrap transition-all active:scale-95 ${listOpen ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700' : 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'}`}
            >
              Danh sách
            </button>
          }
        />
      </div>

      {!locked && formOpen && (
        <div ref={formRef} className="mt-4 rounded-lg border border-gray-200 bg-gray-50/60 p-4">
          <p className="mb-3 text-xs font-bold text-gray-700">
            {editingId ? 'Chỉnh sửa yêu cầu tạm ứng' : 'Tạo yêu cầu tạm ứng'}
          </p>
          {editingConfirmed && (
            <p className="-mt-2 mb-3 text-[10px] font-medium text-amber-600">
              Yêu cầu đã tạm ứng: Số thực chi sẽ đổi theo Số tiền mới. Kiểm tra Số tiền khớp với ủy nhiệm chi.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 items-start">
            <Field label="Người tạm ứng" required error={fieldErrors.advancer}>
              <AppSelect
                disabled={Boolean(editingId)}
                value={advancerName}
                onChange={(value) => {
                  setAdvancerName(value);
                  clearFieldError('advancer');
                }}
                options={ADVANCE_USERS.map((user) => ({
                  value: user.name,
                  label: `${user.name} · Số dư ${formatMoney(user.balance)}`,
                }))}
                placeholder="Chọn người tạm ứng"
                searchable
                searchPlaceholder="Tìm người tạm ứng"
                className={selectClass(Boolean(fieldErrors.advancer))}
              />
            </Field>
            <Field label="Tên chủ tài khoản" required error={fieldErrors.holder}>
              <input
                value={accountHolder}
                onChange={(event) => {
                  setAccountHolder(event.target.value);
                  clearFieldError('holder');
                }}
                placeholder="Nhập tên chủ tài khoản"
                className={inputClass(Boolean(fieldErrors.holder))}
              />
            </Field>
            <Field label="Số tiền" required error={fieldErrors.amount}>
              <input
                value={amount}
                onChange={(event) => {
                  setAmount(formatMoney(parseMoney(event.target.value)));
                  clearFieldError('amount');
                }}
                inputMode="numeric"
                placeholder="0"
                className={`${inputClass(Boolean(fieldErrors.amount))} text-right font-bold`}
              />
            </Field>
            <Field label="Ghi chú">
              <input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Nhập ghi chú"
                className={fieldInput}
              />
            </Field>
            <Field label="QR chuyển khoản">
              <PhotoSlot value={attachment} onChange={setAttachment} onPreview={setPreview} />
            </Field>
            <Field label="CCCD mặt trước">
              <PhotoSlot value={cccdFront} onChange={setCccdFront} onPreview={setPreview} />
            </Field>
            <Field label="CCCD mặt sau">
              <PhotoSlot value={cccdBack} onChange={setCccdBack} onPreview={setPreview} />
            </Field>
            {editingConfirmed && (
              <Field label="Ủy nhiệm chi" required>
                <PhotoSlot value={proof} onChange={setProof} onPreview={setPreview} removable={false} />
              </Field>
            )}
            <div className={`flex justify-end gap-2 sm:pt-[18px] ${editingConfirmed ? 'sm:col-span-full' : ''}`}>
              {editingId && (
                <button
                  type="button"
                  onClick={closeForm}
                  className="shrink-0 border border-gray-300 bg-white text-gray-600 px-4 py-2 rounded text-xs font-bold whitespace-nowrap transition-all hover:bg-gray-50 active:scale-95"
                >
                  Đóng
                </button>
              )}
              <button
                type="button"
                title={editingId ? 'Lưu thay đổi yêu cầu ứng tiền' : 'Tạo yêu cầu ứng tiền'}
                disabled={unchanged}
                onClick={handleSubmit}
                className="shrink-0 bg-green-600 text-white px-4 py-2 rounded text-xs font-bold shadow-sm whitespace-nowrap transition-all hover:bg-green-700 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingId ? 'Lưu thay đổi' : 'Tạo mới'}
              </button>
            </div>
          </div>
          {formError && <p className="mt-3 text-[10px] font-medium text-red-500">{formError}</p>}
        </div>
      )}

      {listOpen && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-[11px]">
            <thead>
              <tr className="border-b text-[10px] font-bold uppercase text-gray-400">
                <th className="py-2 pr-3">Người tạm ứng</th>
                <th className="py-2 pr-3 text-right">Số yêu cầu</th>
                <th className="py-2 pr-3 text-right">Số thực chi</th>
                <th className="py-2 pr-3">Trạng thái</th>
                <th className="py-2 pr-3 whitespace-nowrap">Thời gian yêu cầu</th>
                <th className="py-2 pr-3 whitespace-nowrap">Thời gian cập nhật</th>
                <th className="py-2 pr-3">File đính kèm</th>
                <th className="py-2 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-4 text-center text-gray-400">Chưa có tạm ứng</td>
                </tr>
              )}
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-gray-100">
                  <td className="py-2 pr-3 font-bold text-gray-800">{row.advancerName}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{formatMoney(row.requestedAmount)}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">
                    {row.actualAmount == null ? '—' : formatMoney(row.actualAmount)}
                  </td>
                  <td className="py-2 pr-3">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusClass[row.status]}`}>
                      {ADVANCE_STATUS_LABEL[row.status]}
                    </span>
                    {row.rejectReason && <p className="mt-1 text-[10px] text-red-500">{row.rejectReason}</p>}
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap text-gray-600">{row.createdAt || '—'}</td>
                  <td className="py-2 pr-3 whitespace-nowrap text-gray-600">{row.updatedAt || row.createdAt || '—'}</td>
                  <td className="py-2 pr-3">
                    {row.proofUrl || row.proofLabel ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPreview({
                            name: row.proofLabel || 'File đính kèm',
                            url: row.proofUrl || 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&h=600&fit=crop',
                          })
                        }
                        className="inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                      >
                        <Eye size={12} />
                        Xem
                      </button>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="py-2 text-right">
                    {isAdvanceEditable(row) && (
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          className="text-[10px] font-bold text-blue-600 hover:underline"
                        >
                          Sửa
                        </button>
                        {row.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              cancelAdvanceRequest(row.id);
                              if (row.id === editingId) closeForm();
                            }}
                            className="text-[10px] font-bold text-red-500 hover:underline"
                          >
                            Hủy
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {preview && (
        <div
          className="fixed inset-0 z-[220] flex items-center justify-center bg-black/70 p-6"
          onClick={() => setPreview(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b px-4 py-2">
              <span className="truncate text-xs font-bold text-gray-700">{preview.name}</span>
              <button type="button" onClick={() => setPreview(null)} className="rounded p-1 text-gray-500 hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>
            <div className="flex items-center justify-center overflow-auto p-3">
              <img src={preview.url} alt={preview.name} className="max-h-[70vh] max-w-full object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const MoneyField: React.FC<{
  label: string;
  value: number;
  valueClass?: string;
  action?: React.ReactNode;
  hint?: string;
}> = ({ label, value, valueClass = 'text-gray-800', action, hint }) => (
  <div className="min-w-0">
    <label className="text-[11px] font-bold text-gray-600 uppercase mb-1 flex items-center">{label}</label>
    <div className={action ? 'flex gap-2' : undefined}>
      <input
        readOnly
        value={formatMoney(value)}
        className={`w-full border rounded px-3 py-1.5 text-xs text-right font-bold outline-none bg-gray-50 border-gray-100 ${action ? 'flex-1 min-w-0' : ''} ${valueClass}`}
      />
      {action}
    </div>
    {hint && <p className="text-[9px] text-amber-600 font-medium mt-1">{hint}</p>}
  </div>
);

const toPhoto = (name: string, url: string): PhotoFile | null => (url ? { name, url } : null);

const fieldInput =
  'w-full border rounded px-3 py-1.5 text-xs outline-none focus:border-vetc-green transition-all bg-white placeholder:text-gray-400';

const selectClass = (invalid: boolean) =>
  `h-[34px] px-3 text-xs ${invalid ? 'border-red-500 focus:border-red-500' : ''}`;

const inputClass = (invalid: boolean) =>
  `${fieldInput} ${invalid ? 'border-red-500 focus:border-red-500' : ''}`;

const PhotoSlot: React.FC<{
  label?: string;
  value: PhotoFile | null;
  onChange: (file: PhotoFile | null) => void;
  onPreview: (file: PhotoFile) => void;
  removable?: boolean;
}> = ({ label, value, onChange, onPreview, removable = true }) => (
  <div className="min-w-0">
    {label && <p className="mb-1 text-[10px] font-bold uppercase text-gray-400">{label}</p>}
    <label className="inline-flex h-[34px] cursor-pointer items-center gap-2 rounded border border-dashed border-gray-300 px-3 text-xs font-bold text-gray-600 hover:border-vetc-green hover:text-vetc-green">
      <Upload size={14} />
      {value ? 'Đổi ảnh' : 'Tải ảnh'}
      <input
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          onChange({ name: file.name, url: URL.createObjectURL(file) });
          event.target.value = '';
        }}
      />
    </label>
    {value && (
      <button
        type="button"
        onClick={() => onPreview(value)}
        className="mt-2 block overflow-hidden rounded border border-gray-200 bg-gray-50"
      >
        <img src={value.url} alt={value.name} className="h-16 w-full max-w-[120px] object-cover" />
      </button>
    )}
    {value && removable && (
      <button
        type="button"
        onClick={() => onChange(null)}
        className="mt-1 text-[10px] font-bold text-red-500 hover:underline"
      >
        Xóa ảnh
      </button>
    )}
  </div>
);

const Field: React.FC<{
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}> = ({ label, required, error, className, children }) => (
  <div className={`min-w-0 shrink-0 ${className ?? ''}`}>
    <label className={`text-[11px] font-bold uppercase mb-1 flex items-center ${error ? 'text-red-500' : 'text-gray-600'}`}>
      {label}
      {required && <span className="text-red-500 ml-0.5">*</span>}
    </label>
    {children}
    {error && <p className="mt-1 text-[10px] font-medium text-red-500">{error}</p>}
  </div>
);

export default AdvanceRequestSection;
