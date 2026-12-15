/**
 * Sinh data/vehicleMasterData.ts từ file Excel "Danh sách rút gọn" (Hãng xe, Dòng xe, ..., Số chỗ, Trọng lượng kg).
 * Chạy: node docs/templates/generate-vehicle-master.mjs <file.xlsx>
 *
 * Excel không có cột Loại xe → suy ra theo danh sách CARGO bên dưới, còn lại là "Xe chở người".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const input = process.argv[2];
if (!input) throw new Error('Thiếu đường dẫn file Excel');
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/vehicleMasterData.ts');

const CARGO_BRANDS = new Set(['HINO', 'DOTHANH', 'INTERNATIONAL', 'TERACO', 'FREIGHTLINER', 'VEAM']);
const CARGO = {
  TOYOTA: 'HILUX|TACOMA|TUNDRA',
  HYUNDAI: 'PORTER|MIGHTY|HD\\d+T?|LIBERO|XCIENT|TRAGO|MEGA|CHORUS|PAVISE|GRACE',
  KIA: 'FRONTIER|K3000|K2700|K3600|BONGO|RHINO|TITAN|TRADE|PAMAX|TOWNER|CERES|GRANTO',
  FORD: 'RANGER|TRADER|F-\\d+|ECONOLINE',
  VINFAST: 'EC VAN',
  MAZDA: 'BT-50|B2200|E2000',
  MITSUBISHI: 'TRITON|L200|RAIDER',
  'MITSUBISHI FUSO': 'CANTER|FI|FA|FJ|SUPER GREAT|FIGHTER',
  THACO: 'FRONTIER|OLLIN|TOWNER|FORLAND|AUMAN|AUMARK|LINKER|HD\\d+',
  ISUZU: 'QKR|NQR|D-MAX|NPR|FRR|FVM|NMR|FVR|NKR|NHR|NLR|EXZ|QL|FTR|FVZ|EXR|GVR|FSR|CYZ|CYH|FORWARD',
  SUZUKI: 'CARRY|EECO',
  CHEVROLET: 'COLORADO',
  NISSAN: 'NAVARA|NP300|CWB|UD|CKB|CW SERIES|FRONTIER|TITAN',
  DAEWOO: 'NOVUS|LABO|DAMAS|PRIMA',
  VOLVO: 'VNL|FM|FH',
  'MERCEDES-BENZ': 'ACTROS|AXOR|ATEGO',
  PEUGEOT: 'BOXER',
  VOLKSWAGEN: 'CADDY',
  DONGVANG: 'MIGHTY',
};
// Tên dòng bị gán nhầm khi rút gọn (đối chiếu lại model_code gốc)
const RENAME = { 'MINI|COUNTY': 'COUNTRYMAN', 'SUZUKI|BLIND VAN': 'WINDOW VAN' };

const isCargo = (brand, line) =>
  CARGO_BRANDS.has(brand) || (CARGO[brand] ? new RegExp(`^(${CARGO[brand]})$`).test(line) : false);

const wb = XLSX.read(fs.readFileSync(input));
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true }).slice(1);
const seen = new Set();
const lines = rows.map(([brand, rawLine, , , seats, kg]) => {
  const b = String(brand).trim();
  const l = RENAME[`${b}|${rawLine}`] ?? String(rawLine).trim();
  if (!b || !l || !(seats > 0) || !(kg > 0)) throw new Error(`Dòng lỗi: ${b} ${l}`);
  if (seen.has(`${b}|${l}`)) throw new Error(`Trùng: ${b} ${l}`);
  seen.add(`${b}|${l}`);
  return `  [${JSON.stringify(b)}, ${JSON.stringify(l)}, ${seats}, ${kg}, ${isCargo(b, l) ? 1 : 0}],`;
});

fs.writeFileSync(
  out,
  `/**
 * Master data Hãng xe / Dòng xe. FILE SINH TỰ ĐỘNG, không sửa tay.
 * Nguồn: ${path.basename(input)}
 * Sinh lại: node docs/templates/generate-vehicle-master.mjs <file.xlsx>
 *
 * Mỗi dòng: [hãng, dòng, số chỗ phổ biến, trọng lượng phổ biến (kg), 1 = xe chở hàng / 0 = xe chở người]
 */
export type VehicleMasterRow = readonly [string, string, number, number, 0 | 1];

export const VEHICLE_MASTER_ROWS: readonly VehicleMasterRow[] = [
${lines.join('\n')}
];
`
);
console.log(`${lines.length} dòng xe → ${out}`);
