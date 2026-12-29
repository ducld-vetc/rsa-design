/** Ảnh minh họa cho demo AI (vẽ bằng SVG, không dùng ảnh thật của khách) */
const svg = (body: string, extra = '') =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="360" viewBox="0 0 520 360">${extra}${body}</svg>`,
  )}`;

const street = `<rect width="520" height="210" fill="#c9d8e6"/><rect y="60" width="110" height="150" fill="#9fb0c0"/><rect x="120" y="95" width="90" height="115" fill="#b1bfcc"/><rect x="390" y="40" width="130" height="170" fill="#a7b6c4"/><rect y="205" width="520" height="30" fill="#b9b4a8"/><rect y="235" width="520" height="125" fill="#5c6067"/><path d="M0 330H90M150 330H240M300 330H390M450 330H520" stroke="#e8e8e8" stroke-width="6"/>`;

const carRear = (color: string, plate: string, flat: boolean) =>
  `<ellipse cx="260" cy="300" rx="150" ry="12" fill="#33363b"/><rect x="146" y="262" width="34" height="${flat ? 30 : 38}" rx="7" fill="#1d1f22"/><rect x="340" y="262" width="34" height="38" rx="7" fill="#1d1f22"/><path d="M178 172Q186 118 214 114H306Q334 118 342 172Z" fill="${color}"/><path d="M194 168Q200 130 220 127H300Q320 130 326 168Z" fill="#2f3b46"/><rect x="138" y="168" width="244" height="104" rx="20" fill="${color}"/><rect x="146" y="186" width="44" height="22" rx="6" fill="#d23b33"/><rect x="330" y="186" width="44" height="22" rx="6" fill="#d23b33"/><rect x="204" y="206" width="112" height="34" rx="4" fill="#fff" stroke="#222" stroke-width="2"/><text x="260" y="230" font-family="Arial" font-size="19" font-weight="700" text-anchor="middle" fill="#111">${plate}</text><rect x="150" y="246" width="220" height="16" rx="6" fill="#2b2e33"/>`;

const wheel = `<rect width="520" height="360" fill="#6a6e75"/><path d="M0 0H520V120Q430 130 410 190Q380 60 260 60Q140 60 110 190Q90 130 0 120Z" fill="#9c2f2f"/><ellipse cx="260" cy="318" rx="190" ry="22" fill="#3b3e43"/><path d="M120 210A140 140 0 1 1 400 210Q400 270 372 306Q330 326 260 324Q190 326 148 306Q120 270 120 210Z" fill="#1b1d20"/><circle cx="260" cy="205" r="82" fill="#c3c8cd"/><circle cx="260" cy="205" r="20" fill="#7b8188"/><g stroke="#8d939a" stroke-width="14"><path d="M260 185V128M279 199L333 181M272 221L305 268M248 221L215 268M241 199L187 181"/></g><path d="M330 296L352 268L344 300L372 284L350 316Z" fill="#6a6e75"/><path d="M318 306L360 262" stroke="#e7e2d6" stroke-width="4"/>`;

export const DEMO_PHOTOS = {
  overviewA: { name: 'toan-canh.jpg', url: svg(street + carRear('#9c2f2f', '30H-268.19', true)) },
  overviewB: { name: 'xe-royal-city.jpg', url: svg(street + carRear('#e9ebee', '30G-886.12', false)) },
  overviewC: { name: 'toan-canh-xe.jpg', url: svg(street + carRear('#3f6ea8', '30K-512.36', false)) },
  overviewD: { name: 'xe-tren-duong.jpg', url: svg(street + carRear('#7d848c', '17A-336.80', false)) },
  overviewE: { name: 'xe-accent.jpg', url: svg(street + carRear('#d9dde2', '30F-771.25', false)) },
  overviewF: { name: 'xe-xpander.jpg', url: svg(street + carRear('#54606b', '29D-905.47', false)) },
  damageBlurry: {
    name: 'lop-xe-1.jpg',
    url: svg(`<g filter="url(#b)">${wheel}</g>`, '<defs><filter id="b" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="16"/></filter></defs>'),
  },
  damageClear: { name: 'lop-xe-2.jpg', url: svg(wheel) },
  dashboard: {
    name: 'taplo.jpg',
    url: svg(
      `<rect width="520" height="360" fill="#17191d"/><path d="M20 330Q40 70 260 60Q480 70 500 330Z" fill="#24272d"/><g fill="none" stroke="#5b626c" stroke-width="8"><path d="M80 260A85 85 0 1 1 230 260"/><path d="M290 260A85 85 0 1 1 440 260"/></g><path d="M155 225L100 262M365 225L310 262" stroke="#e2574c" stroke-width="5"/><g transform="translate(218 262)"><rect width="84" height="50" rx="6" fill="none" stroke="#f0443a" stroke-width="6"/><path d="M14 0V-10H30V0M54 0V-10H70V0" stroke="#f0443a" stroke-width="6" fill="none"/><path d="M14 26H32M52 26H70M61 17V35" stroke="#f0443a" stroke-width="5"/></g>`,
    ),
  },
};
