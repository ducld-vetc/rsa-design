// Chụp ảnh các màn hình Quản lý ứng tiền của app VETC Cứu hộ (dev server :5190)
// Chạy: node capture.mjs  (cần Chrome và dev server rsa-driver-mobile đang chạy)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), 'img');
const BASE = 'http://localhost:5190';
const PORT = 9333;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'cdp-'))}`,
  '--window-size=900,1700', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let wsUrl;
for (let i = 0; i < 50 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener('open', r));
let seq = 0; const waits = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; waits.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expr) => { const m = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails)); return m.result?.result?.value; };
const clickText = (sel, text) => js(`(() => { const el = [...document.querySelectorAll('${sel}')].find((b) => b.textContent.trim().includes(${JSON.stringify(text)})); if (!el) throw new Error('not found ' + ${JSON.stringify(text)}); el.click(); return true; })()`);
const go = async (p) => { await js(`history.pushState({}, '', '${p}'); dispatchEvent(new PopStateEvent('popstate'))`); await sleep(700); };
// ONLY=15,06 node capture.mjs → chỉ chụp lại các ảnh có số tương ứng
const ONLY = (process.env.ONLY ?? '').split(',').filter(Boolean);
const shot = async (name) => {
  if (ONLY.length && !ONLY.includes(name.slice(0, 2))) return;
  await clearBg();
  await sleep(500);
  // Chụp cả khung điện thoại, nền trong suốt; chừa lề để giữ bóng đổ của khung
  const r = await js(`(() => { const r = document.querySelector('.dm-iphone-frame').getBoundingClientRect(); const m = 24; return { x: r.x - m, y: r.y - m, width: r.width + m * 2, height: r.height + m * 2 }; })()`);
  const m = await send('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: 2 } });
  writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(m.result.data, 'base64'));
  console.log('saved', name);
};

await send('Page.enable');
await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
const clearBg = () => js(`(() => { const st = document.getElementById('cap-bg') || Object.assign(document.createElement('style'), { id: 'cap-bg' }); st.textContent = 'html, body, #root, .dm-preview-frame { background: transparent !important; } .dm-preview-frame > *:not(.dm-iphone-frame) { visibility: hidden !important; }'; document.head.appendChild(st); })()`);
await send('Page.navigate', { url: `${BASE}/login` });
await sleep(2500);
await js(`localStorage.setItem('rsa-driver-onboarding-done', '1')`);
await send('Page.reload'); await sleep(2500);
await clickText('button', 'Quản trị'); await sleep(300);
await js(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Tắt').click()`); await sleep(300);
await clickText('button', 'Đăng nhập'); await sleep(1000);
await js(`[...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Đăng nhập').pop().click()`); await sleep(1500);

// Thông báo đẩy + popup khi có yêu cầu mới
await clickText('button', 'Hiện thông báo'); await sleep(600);
await shot('01-thong-bao-popup');
await clickText('button', 'Để sau'); await sleep(300);
await js(`document.querySelector('.drv-push__close')?.click()`);

await go('/settings'); await shot('02-tai-khoan');
await go('/advances'); await shot('03-danh-sach');
await js(`document.querySelector('.manage-smart-filter__btn').click()`); await shot('04-bo-loc');
await js(`(() => { const i = document.querySelector('.dls-sheet input[aria-label="Tìm theo mã đơn"], .dls-sheet input[type="search"], .dls-sheet input:not([type="date"])'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(i, '20001'); i.dispatchEvent(new Event('input', { bubbles: true })); })()`); await sleep(300); await clickText('.dls-sheet button', 'Áp dụng'); await shot('05-danh-sach-da-loc');
await clickText('button', 'Xoá lọc');
await go('/advances/adv-pending'); await shot('06-chi-tiet-cho-ung');
await js(`document.querySelector('.order-detail-sheet__scroll').scrollTop = 99999`); await shot('07-chi-tiet-cho-ung-cuoi');
await clickText('button', 'Từ chối'); await shot('08-tu-choi');
await clickText('.dls-sheet button, .dls-sheet label', 'Lý do khác'); await shot('09-tu-choi-ly-do-khac');
await js(`document.querySelector('.dls-sheet-overlay [aria-label], .dls-sheet button[aria-label]')?.click()`);
await go('/advances/adv-ncc'); await js(`document.querySelector('.order-detail-sheet__scroll').scrollTop = 0`); await shot('15-chi-tiet-da-chinh-sua');
await go('/advances/adv-ncc/proof'); await sleep(1500); await shot('10-chup-unc');
await go('/advances/adv-done'); await shot('11-chi-tiet-thanh-cong');
await js(`document.querySelector('.order-detail-sheet__scroll').scrollTop = 99999`); await shot('12-chi-tiet-thanh-cong-cuoi');
await go('/advances/adv-approved'); await js(`document.querySelector('.order-detail-sheet__scroll').scrollTop = 99999`); await shot('16-chi-tiet-dntt-da-duyet');
await go('/notifications'); await shot('13-muc-thong-bao');
await go('/advances/adv-cancel'); await shot('14-chi-tiet-da-huy');

ws.close(); chrome.kill();
