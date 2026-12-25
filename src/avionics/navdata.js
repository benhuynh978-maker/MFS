// Dữ liệu từ AIP Việt Nam AIRAC 18/4/2024 (VVTS AD 2, VVDL AD 2, ENR 3.1). Không dùng để bay thật.
// alt: [kiểu, mét]: '+' từ trở lên, '-' từ trở xuống, '@' đúng. spd km/h tối đa.
import { dms, toXY, dist, brg } from '../flight/geo.js';
const P = (id, n, e, o = {}) => { const lat = dms(n), lon = dms(e); return { id, lat, lon, ...toXY(lat, lon), ...o }; };
export const FIX = Object.fromEntries([
  P('TS612', '104715.699', '1063426.946'), P('TS614', '104726.829', '1063422.644'), P('TS626', '103809.532', '1063757.938'), P('TS628', '104003.476', '1064259.655'), P('TS632', '104255.314', '1065035.195'),
  P('TS814', '105343.978', '1070421.443'), P('TS816', '110142.451', '1070915.652'), P('ANTRI', '110941.4', '1071410.5'), P('DL620', '112932.0', '1075437.0'), P('DILIN', '113613.0', '1080819.0'),
  P('DL902', '113931.5', '1080955.9'), P('DL900', '114432.4', '1080939.3'), P('DL901', '114933.3', '1080922.7'), P('DL501', '112922.5', '1082213.8'), P('LKH', '114514.9', '1082118.6', { vor: 112.3, dme: true }), P('TSH', '104905.9', '1063902.0', { vor: 116.8, dme: true }),
  P('MIKAB', '114448.8', '1081445.8'), P('KADUM', '112126.0', '1070334.0'), P('VETOM', '111359.0', '1073627.0'), P('TANOS', '104254.6', '1071925.0'), P('KANAM', '114953.0', '1083754.0'), P('HONGA', '120048.0', '1081722.0'), P('ROZAN', '115518.8', '1080909.2'), P('CRA', '115940.0', '1091312.0'), P('BMT', '123959.0', '1080723.0'),
  P('GN', '104936.7', '1064040.4', { ndb: 343 }), P('DLT', '114452.3', '1081554.7', { ndb: 330 }),
].map(p => [p.id, p]));
const RW = (id, thr, end, elev, endElev, o) => { const t = P(id, ...thr), e = P('', ...end); return { id, ...t, elev, end: { x: e.x, y: e.y, lat: e.lat, lon: e.lon, elev: endElev }, trueBrg: brg(t, e), length: dist(t, e), width: 45, ...o }; };
const A = ['104854.07', '1063813.65'], B = ['104929.48', '1063947.43'], C = ['104840.93', '1063812.58'], Cd = ['104849.86', '1063836.22'], D = ['104925.37', '1064010.31'], E = ['114508.15', '1082049.03'], F = ['114513.84', '1082236.20'];
export const AIRPORTS = {
  VVTS: { id: 'VVTS', name: 'TÂN SƠN NHẤT', elev: 10, magVar: -1, transAlt: 18045, transLevel: 190, freq: { ATIS: 128.0, DEL: 121.8, GND1: 121.9, GND2: 121.6, TWR: 118.7, APP: 125.5, ARR: 126.35 }, runways: {
    '07L': RW('07L', A, B, 6.2, 10, { als: 'SALS', tora: 3050, lda: 3050 }), '25R': RW('25R', B, A, 10, 6.2, { als: 'PALS', tora: 3050, lda: 3050, ils: { id: 'HCM', freq: 110.5, crs: 250, gp: 3 } }),
    '07R': RW('07R', C, D, 5.4, 9.8, { als: 'SALS', tora: 3828, lda: 3059, displaced: P('', ...Cd), dispElev: 7.2, ils: { id: 'ITS', freq: 111.7, crs: 70, gp: 3 } }), '25L': RW('25L', D, C, 9.8, 5.4, { als: 'PALS', tora: 3828, lda: 3828, ils: { id: 'SGN', freq: 108.3, crs: 250, gp: 3 } }) } },
  VVDL: { id: 'VVDL', name: 'LIÊN KHƯƠNG', elev: 962, magVar: 0, transLevel: 110, freq: { TWR: 118.4 }, runways: {
    '09': RW('09', E, F, 929.9, 962.2, { als: 'CAT I', tora: 3250, lda: 3250, ils: { id: 'ILK', freq: 110.9, crs: 87, gp: 3 } }), '27': RW('27', F, E, 962.2, 929.9, { als: 'SALS', tora: 3250, lda: 3250 }) } },
};
// Điểm FAF nằm trên trục kéo dài, DME 6,1 NM (11,3 km) trước đầu băng 09
{ const r = AIRPORTS.VVDL.runways['09'], b = r.trueBrg * Math.PI / 180, d = (1520 - 946) / Math.tan(3 * Math.PI / 180); const x = r.x - Math.sin(b) * d, y = r.y - Math.cos(b) * d; FIX.FAF09 = { id: 'FAF09', x, y }; FIX.RW09 = { id: 'RW09', x: r.x, y: r.y }; }
export const ACC = { name: 'Ho Chi Minh Control', freq: 120.1 };
const L = (id, o = {}) => ({ id, ...o });
const D2 = [L('TS626', { alt: ['+', 1200] }), L('TS628', { alt: ['-', 2750] }), L('TS632', { alt: ['+', 3050] }), L('TS814'), L('TS816'), L('ANTRI')], B2 = [L('TS814'), L('TS816'), L('ANTRI')];
FIX.TS812 = P('TS812', '105149.862', '1064557.602');
export const SID = { 'ANTRI2D': { rwy: { '25L': [L('TS612', { flyover: true, spd: 445 })], '25R': [L('TS614', { flyover: true, spd: 445 })] }, legs: D2 }, 'ANTRI2B': { rwy: { '07L': [L('TS812')], '07R': [L('TS812')] }, legs: B2 } };
export const STAR = { 'DILIN2E': { trans: { ANTRI: [L('ANTRI'), L('DL620')] }, legs: [L('DILIN', { alt: ['+', 2450] }), L('DL902', { alt: ['+', 2150] })] } };
export const APPR = { 'ILSX09': { rwy: '09', legs: [L('DL902', { alt: ['+', 2150] }), L('DL900', { alt: ['@', 1810] }), L('FAF09', { alt: ['@', 1520], faf: true }), L('RW09', { alt: ['@', 946], thr: true })], missed: { alt: 1280, then: 'DL501', hold: 1850 }, da: 1089, daVis: 1600 } };
export const setFix = (id, lat, lon) => { FIX[id] = { id, lat, lon, ...toXY(lat, lon) }; };
