import React, { useId, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Building2, MapPin, Pencil, Save, User, X } from 'lucide-react';
import {
  ADMIN_PROVINCES,
  MOCK_RESCUE_PROVIDERS,
  getWardsByProvince,
  providerDisplayName,
  type PartnerStatus,
} from '../../data/rescuePartnerAdminMockData';
import {
  CORPORATE_GROUP_LABEL,
  CORPORATE_TIERING_LABEL,
  CORPORATE_TYPE_LABEL,
  buildFullAddress,
  createPartnerCorporate,
  getPartnerCorporateById,
  updatePartnerCorporate,
  validatePartnerCorporate,
  type PartnerCorporateErrors,
  type PartnerCorporatePayload,
} from '../../data/partnerCorporateMockData';
import AppSelect from '../../shared/AppSelect';
import { ClearableSelect, RequiredMark, SectionHeader, inputClass, labelClass, outlineBtnClass, primaryBtnClass } from './adminUi';

const BASE_PATH = '/admin/partner-corporates';

type FormMode = 'view' | 'edit' | 'create';

const EMPTY_FORM: PartnerCorporatePayload = {
  partnerId: '',
  name: '',
  taxCode: '',
  province: '',
  precinct: '',
  address: '',
  status: 'active',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  corporateGroup: '',
  corporateType: '',
  tiering: '',
  corporateCode: '',
};

const TITLE: Record<FormMode, string> = {
  create: 'Thêm mới doanh nghiệp',
  edit: 'Chỉnh sửa doanh nghiệp',
  view: 'Xem chi tiết doanh nghiệp',
};

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

const Field: React.FC<{
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: (id: string) => React.ReactNode;
}> = ({ label, required, error, hint, className = '', children }) => {
  const id = useId();
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={labelClass}>
        {label} {required && <RequiredMark />}
      </label>
      {children(id)}
      {error ? (
        <p className="mt-1 text-[11px] text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] text-gray-500">{hint}</p>
      ) : null}
    </div>
  );
};

const Card: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <div className="border rounded-lg shadow-sm overflow-hidden bg-white w-full min-w-0">
    <SectionHeader title={title} icon={icon} />
    <div className="p-4">{children}</div>
  </div>
);

const gridClass = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4';

interface FormProps {
  mode: FormMode;
  /** Có giá trị: user của đối tác này, chỉ thấy doanh nghiệp của mình. Không có: admin VETC */
  partnerId?: string;
}

const PartnerCorporateForm: React.FC<FormProps> = ({ mode, partnerId }) => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [existing] = useState(() => (id ? getPartnerCorporateById(id, partnerId) : undefined));
  const readOnly = mode === 'view';

  const [form, setForm] = useState<PartnerCorporatePayload>(() => {
    if (!existing) return { ...EMPTY_FORM, partnerId: partnerId ?? '' };
    const { id: _id, code, fullAddress, orderCount, createdAt, createdBy, updatedAt, updatedBy, ...rest } = existing;
    return rest;
  });
  const [errors, setErrors] = useState<PartnerCorporateErrors>({});

  const update = <K extends keyof PartnerCorporatePayload>(field: K, value: PartnerCorporatePayload[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    // Lỗi trùng MST phụ thuộc cả đối tác nên đổi đối tác thì bỏ luôn lỗi ở ô MST
    setErrors((prev) => ({ ...prev, [field]: undefined, ...(field === 'partnerId' ? { taxCode: undefined } : {}) }));
  };

  if (mode !== 'create' && !existing) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-500">Không tìm thấy doanh nghiệp.</p>
        <button type="button" onClick={() => navigate(BASE_PATH)} className="text-vetc-green font-bold text-sm hover:underline">
          Quay lại danh sách
        </button>
      </div>
    );
  }

  // Đã có đơn thì không đổi đối tác, vì đơn cũ thuộc đối tác hiện tại
  const partnerLocked = readOnly || (existing?.orderCount ?? 0) > 0;
  const partnerOptions = MOCK_RESCUE_PROVIDERS.filter((p) => p.status === 'active' || p.id === existing?.partnerId).map((p) => ({
    value: p.id,
    label: `${providerDisplayName(p)}${p.status === 'inactive' ? ' - Không hoạt động' : ''}`,
  }));

  const handleSave = () => {
    const nextErrors = validatePartnerCorporate(form, existing?.id);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    let notice: string;
    if (existing) {
      updatePartnerCorporate(existing.id, form);
      notice = `Đã cập nhật doanh nghiệp ${form.name.trim()}.`;
    } else {
      const record = createPartnerCorporate(form);
      notice = `Đã thêm doanh nghiệp ${record.name}, mã ${record.code}.`;
    }
    navigate(BASE_PATH, { state: { notice } });
  };

  const textField = (
    field: 'name' | 'taxCode' | 'address' | 'contactName' | 'contactPhone' | 'contactEmail' | 'corporateCode',
    label: string,
    options: { required?: boolean; placeholder?: string; className?: string } = {},
  ) => (
    <Field label={label} required={options.required} error={errors[field]} className={options.className}>
      {(inputId) => (
        <input
          id={inputId}
          className={`${inputClass} ${errors[field] ? 'border-red-400' : ''}`}
          value={form[field]}
          disabled={readOnly}
          aria-invalid={Boolean(errors[field])}
          placeholder={readOnly ? '' : options.placeholder}
          onChange={(e) => update(field, e.target.value)}
        />
      )}
    </Field>
  );

  const selectField = (field: 'corporateGroup' | 'corporateType' | 'tiering', label: string, labels: Record<string, string>) => (
    <Field label={label}>
      {(inputId) => (
        <ClearableSelect
          id={inputId}
          value={form[field]}
          options={toOptions(labels)}
          emptyLabel={readOnly ? '—' : 'Chọn'}
          disabled={readOnly}
          onChange={(value) => update(field, value as never)}
        />
      )}
    </Field>
  );

  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <div className="space-y-4 animate-in fade-in duration-500 w-full min-w-0 max-w-full">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-lg font-black text-gray-800 uppercase tracking-tight min-w-0">{TITLE[mode]}</h1>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={() => navigate(BASE_PATH)} className={outlineBtnClass}>
            <X size={16} />
            <span>Đóng</span>
          </button>
          {readOnly ? (
            <button type="button" onClick={() => navigate(`${BASE_PATH}/${existing?.id}/edit`)} className={primaryBtnClass}>
              <Pencil size={16} />
              <span>Chỉnh sửa</span>
            </button>
          ) : (
            <button type="button" onClick={handleSave} className={primaryBtnClass}>
              <Save size={16} />
              <span>{mode === 'edit' ? 'Lưu thay đổi' : 'Tạo mới'}</span>
            </button>
          )}
        </div>
      </div>

      {hasErrors && (
        <p role="alert" className="text-sm text-red-600 bg-red-50 border border-red-100 rounded px-3 py-2">
          Vui lòng kiểm tra lại các ô được báo lỗi bên dưới.
        </p>
      )}

      <Card title="Thông tin doanh nghiệp" icon={<Building2 size={16} />}>
        <div className={gridClass}>
          {!partnerId && (
            <Field
              label="Đối tác cứu hộ"
              required
              error={errors.partnerId}
              hint={!readOnly && partnerLocked ? 'Doanh nghiệp đã có đơn nên không đổi được đối tác' : undefined}
              className="sm:col-span-2 lg:col-span-4"
            >
              {(inputId) => (
                <AppSelect
                  id={inputId}
                  searchable
                  value={form.partnerId}
                  options={partnerOptions}
                  placeholder="Chọn đối tác cứu hộ"
                  searchPlaceholder="Tìm theo tên hoặc mã đối tác..."
                  disabled={partnerLocked}
                  onChange={(value) => update('partnerId', value)}
                />
              )}
            </Field>
          )}
          {textField('taxCode', 'Mã số thuế', { placeholder: 'Nhập mã số thuế' })}
          {textField('name', 'Tên doanh nghiệp', { required: true, placeholder: 'Nhập tên doanh nghiệp', className: 'sm:col-span-2' })}
          <Field label="Mã doanh nghiệp">
            {(inputId) => <input id={inputId} className={inputClass} value={existing?.code ?? ''} disabled placeholder="Tự sinh khi lưu" />}
          </Field>
          {selectField('corporateGroup', 'Nhóm doanh nghiệp', CORPORATE_GROUP_LABEL)}
          {selectField('corporateType', 'Loại doanh nghiệp', CORPORATE_TYPE_LABEL)}
          {selectField('tiering', 'Hạng khách hàng', CORPORATE_TIERING_LABEL)}
          <Field label="Trạng thái" required>
            {(inputId) => (
              <AppSelect
                id={inputId}
                value={form.status}
                options={[
                  { value: 'active', label: 'Hoạt động' },
                  { value: 'inactive', label: 'Không hoạt động' },
                ]}
                disabled={readOnly}
                onChange={(value) => value && update('status', value as PartnerStatus)}
              />
            )}
          </Field>
          {textField('corporateCode', 'Mã KHDN (corporate_code)', { placeholder: 'Nhập mã KHDN' })}
        </div>
      </Card>

      <Card title="Địa chỉ" icon={<MapPin size={16} />}>
        <div className={gridClass}>
          <Field label="Tỉnh/TP">
            {(inputId) => (
              <AppSelect
                id={inputId}
                searchable
                value={form.province}
                options={ADMIN_PROVINCES.map((p) => ({ value: p, label: p }))}
                placeholder={readOnly ? '—' : 'Chọn Tỉnh/TP'}
                searchPlaceholder="Tìm Tỉnh/TP..."
                disabled={readOnly}
                onChange={(province) => setForm((prev) => ({ ...prev, province, precinct: '' }))}
              />
            )}
          </Field>
          <Field label="Xã/Phường">
            {(inputId) => (
              <AppSelect
                id={inputId}
                searchable
                value={form.precinct}
                options={getWardsByProvince(form.province).map((w) => ({ value: w, label: w }))}
                placeholder={readOnly ? '—' : 'Chọn Xã/Phường'}
                searchPlaceholder="Tìm Xã/Phường..."
                disabled={readOnly || !form.province}
                onChange={(value) => update('precinct', value)}
              />
            )}
          </Field>
          {textField('address', 'Địa chỉ cụ thể', { placeholder: 'Số nhà, tên đường', className: 'sm:col-span-2' })}
          <Field label="Địa chỉ đầy đủ" className="sm:col-span-2 lg:col-span-4">
            {(inputId) => <input id={inputId} className={inputClass} value={buildFullAddress(form)} disabled placeholder="Tự ghép từ các ô trên" />}
          </Field>
        </div>
      </Card>

      <Card title="Người liên hệ" icon={<User size={16} />}>
        <div className={gridClass}>
          {textField('contactName', 'Họ tên', { placeholder: 'Nhập họ tên' })}
          {textField('contactPhone', 'Số điện thoại', { placeholder: 'Nhập số điện thoại' })}
          {textField('contactEmail', 'Email', { placeholder: 'Nhập email', className: 'sm:col-span-2' })}
        </div>
      </Card>

      {existing && (
        <p className="text-xs text-gray-500">
          Tạo lúc {existing.createdAt} bởi {existing.createdBy} · Cập nhật lúc {existing.updatedAt} bởi {existing.updatedBy}
        </p>
      )}
    </div>
  );
};

/** key theo id để nạp lại dữ liệu khi chuyển thẳng từ doanh nghiệp này sang doanh nghiệp khác */
const KeyedForm: React.FC<FormProps> = (props) => {
  const { id } = useParams<{ id: string }>();
  return <PartnerCorporateForm key={id ?? 'new'} {...props} />;
};

export const PartnerCorporateCreate: React.FC<{ partnerId?: string }> = (props) => <KeyedForm mode="create" {...props} />;
export const PartnerCorporateEdit: React.FC<{ partnerId?: string }> = (props) => <KeyedForm mode="edit" {...props} />;
export const PartnerCorporateView: React.FC<{ partnerId?: string }> = (props) => <KeyedForm mode="view" {...props} />;
