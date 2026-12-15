import { VEHICLE_MASTER_ROWS } from '../data/vehicleMasterData';

export interface VehicleFields {
  brand: string;
  line: string;
  /** Tấn */
  payload: string;
  seats: string;
  vehicleType: string;
}

/** So khớp không phân biệt hoa thường, khoảng trắng, gạch nối: "CX5" = "CX-5". */
export const vehicleKey = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

const linesByBrand = new Map<string, { brand: string; lines: typeof VEHICLE_MASTER_ROWS[number][] }>();
VEHICLE_MASTER_ROWS.forEach((row) => {
  const key = vehicleKey(row[0]);
  const entry = linesByBrand.get(key) ?? { brand: row[0], lines: [] };
  entry.lines.push(row);
  linesByBrand.set(key, entry);
});

/** Giữ thứ tự của file nguồn: hãng / dòng nhiều xe nhất đứng trước. */
export const VEHICLE_BRANDS = [...linesByBrand.values()].map((entry) => entry.brand);

export const getVehicleLines = (brand: string) =>
  linesByBrand.get(vehicleKey(brand))?.lines.map((row) => row[1]) ?? [];

const findLine = (brand: string, line: string) =>
  linesByBrand.get(vehicleKey(brand))?.lines.find((row) => vehicleKey(row[1]) === vehicleKey(line));

/** Đổi hãng: bỏ dòng xe và thông số của hãng cũ. */
export const changeVehicleBrand = (current: VehicleFields, brand: string): VehicleFields =>
  vehicleKey(brand) === vehicleKey(current.brand)
    ? { ...current, brand }
    : { ...current, brand, line: '', payload: '', seats: '' };

/** Đổi dòng: có trong master data thì tự điền, không có thì để trống cho nhập tay. */
export const changeVehicleLine = (current: VehicleFields, line: string): VehicleFields => {
  const row = findLine(current.brand, line);
  if (!row) return { ...current, line, payload: '', seats: '' };
  const [, name, seats, weightKg, isCargo] = row;
  return {
    ...current,
    line: name,
    payload: String(Math.round(weightKg / 10) / 100),
    seats: String(seats),
    vehicleType: isCargo ? 'Xe chở hàng' : 'Xe chở người',
  };
};
