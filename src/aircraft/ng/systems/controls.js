// Danh mục nút buồng lái phần hệ thống. Mã phải khớp systems.md (có kiểm thử).
// pos: các vị trí; spring: vị trí tự nhả về; guard: có nắp; def: vị trí lúc máy bay nguội.
const S = (pos, def, o = {}) => ({ type: 'switch', pos, def, ...o });
const OO = (def = 'OFF', o) => S(['OFF', 'ON'], def, o);
const BTN = (o = {}) => ({ type: 'button', pos: ['OUT', 'IN'], def: 'OUT', spring: 'OUT', ...o });
const AX = (min, max, def, o = {}) => ({ type: 'axis', min, max, def, ...o });
export const CONTROLS = {
  // Điện
  bat: OO('OFF', { guard: true }), stbyPwr: S(['BAT', 'OFF', 'AUTO'], 'AUTO', { guard: true }),
  cabUtil: OO('ON'), ifeSeat: OO('ON'),
  grdPwr: S(['OFF', 'NEUTRAL', 'ON'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  busTrans: S(['OFF', 'AUTO'], 'AUTO', { guard: true }),
  gen1: S(['OFF', 'NEUTRAL', 'ON'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  gen2: S(['OFF', 'NEUTRAL', 'ON'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  apuGenL: S(['OFF', 'NEUTRAL', 'ON'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  apuGenR: S(['OFF', 'NEUTRAL', 'ON'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  drive1: S(['NORMAL', 'DISCONNECT'], 'NORMAL', { guard: true, spring: 'NORMAL' }),
  drive2: S(['NORMAL', 'DISCONNECT'], 'NORMAL', { guard: true, spring: 'NORMAL' }),
  dcMeter: S(['STBY', 'BATBUS', 'BAT', 'TR1', 'TR2', 'TR3', 'TEST'], 'BAT'),
  acMeter: S(['STBY', 'GRD', 'GEN1', 'APU', 'GEN2', 'INV', 'TEST'], 'GRD'),
  // APU
  apu: S(['OFF', 'ON', 'START'], 'OFF', { spring: 'ON', springFrom: 'START' }),
  // Nhiên liệu
  fuelL1Aft: OO(), fuelL1Fwd: OO(), fuelR2Aft: OO(), fuelR2Fwd: OO(), fuelCtrL: OO(), fuelCtrR: OO(),
  crossfeed: S(['CLOSED', 'OPEN'], 'CLOSED'),
  // Khí nén
  bleed1: OO('ON'), bleed2: OO('ON'), apuBleed: OO(),
  isoValve: S(['CLOSE', 'AUTO', 'OPEN'], 'AUTO'),
  packL: S(['OFF', 'AUTO', 'HIGH'], 'OFF'), packR: S(['OFF', 'AUTO', 'HIGH'], 'OFF'),
  tripReset: BTN(), ovhtTest: BTN(),
  recircL: S(['OFF', 'AUTO'], 'AUTO'), recircR: S(['OFF', 'AUTO'], 'AUTO'), trimAir: OO('ON'),
  tempCont: AX(0, 1, 0.5), tempFwd: AX(0, 1, 0.5), tempAft: AX(0, 1, 0.5),
  airTemp: S(['CONT', 'FWD', 'AFT', 'PACKL', 'PACKR'], 'FWD'),
  // Tăng áp
  fltAlt: AX(-1000, 42000, 0, { step: 500 }), landAlt: AX(-1000, 14000, 0, { step: 50 }),
  pressMode: S(['AUTO', 'ALTN', 'MAN'], 'AUTO'),
  outflow: S(['CLOSE', 'NEUTRAL', 'OPEN'], 'NEUTRAL', { spring: 'NEUTRAL' }), altHornCut: BTN(),
  // Thuỷ lực
  hydEng1: OO('ON'), hydElec2: OO(), hydElec1: OO(), hydEng2: OO('ON'),
  // Cánh lái
  fltCtlA: S(['STBY', 'OFF', 'ON'], 'ON', { guard: true }), fltCtlB: S(['STBY', 'OFF', 'ON'], 'ON', { guard: true }),
  spoilerA: OO('ON', { guard: true }), spoilerB: OO('ON', { guard: true }), yawDamper: OO(),
  altFlapsArm: S(['OFF', 'ARM'], 'OFF', { guard: true }), altFlapsPos: S(['UP', 'OFF', 'DOWN'], 'OFF'),
  flapLever: S(['0', '1', '2', '5', '10', '15', '25', '30', '40'], '0'),
  speedbrake: AX(0, 1, 0), stabTrim: AX(0.2, 16.9, 4),
  stabTrimMain: S(['NORMAL', 'CUTOUT'], 'NORMAL'), stabTrimAp: S(['NORMAL', 'CUTOUT'], 'NORMAL'),
  ailTrim: AX(-1, 1, 0), rudTrim: AX(-1, 1, 0),
  // Càng, phanh
  gearLever: S(['UP', 'OFF', 'DN'], 'DN'), manualGear: S(['CLOSED', 'PULLED'], 'CLOSED', { guard: true }),
  autobrake: S(['RTO', 'OFF', '1', '2', '3', 'MAX'], 'OFF'), parkBrake: OO('ON'),
  nwSteer: S(['ALT', 'NORM'], 'NORM', { guard: true }), tiller: AX(-1, 1, 0),
  // Động cơ
  start1: S(['GRD', 'OFF', 'CONT', 'FLT'], 'OFF'), start2: S(['GRD', 'OFF', 'CONT', 'FLT'], 'OFF'),
  ignSel: S(['L', 'BOTH', 'R'], 'R'),
  startLever1: S(['CUTOFF', 'IDLE'], 'CUTOFF'), startLever2: S(['CUTOFF', 'IDLE'], 'CUTOFF'),
  throttle1: AX(0, 1, 0), throttle2: AX(0, 1, 0), reverse1: AX(0, 1, 0), reverse2: AX(0, 1, 0),
  eec1: S(['ON', 'ALTN'], 'ON', { guard: true }), eec2: S(['ON', 'ALTN'], 'ON', { guard: true }),
  // Chống băng
  wHeatLS: OO(), wHeatLF: OO(), wHeatRF: OO(), wHeatRS: OO(),
  wHeatTest: S(['OVHT', 'NEUTRAL', 'PWR'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  probeA: S(['AUTO', 'ON'], 'AUTO'), probeB: S(['AUTO', 'ON'], 'AUTO'),
  wingAI: OO(), engAI1: OO(), engAI2: OO(),
  wiperL: S(['PARK', 'INT', 'LOW', 'HIGH'], 'PARK'), wiperR: S(['PARK', 'INT', 'LOW', 'HIGH'], 'PARK'),
  // Đèn, tín hiệu
  ldgRetL: S(['RETRACT', 'EXTEND', 'ON'], 'RETRACT'), ldgRetR: S(['RETRACT', 'EXTEND', 'ON'], 'RETRACT'),
  ldgFixL: OO(), ldgFixR: OO(), rwyTurnL: OO(), rwyTurnR: OO(), taxiLt: OO(), logoLt: OO(),
  posLt: S(['STROBE', 'OFF', 'STEADY'], 'OFF'), antiCol: OO(), wingLt: OO(), wheelWell: OO(),
  emerLights: S(['OFF', 'ARMED', 'ON'], 'OFF', { guard: true }),
  noSmoking: S(['OFF', 'AUTO', 'ON'], 'OFF'), seatBelts: S(['OFF', 'AUTO', 'ON'], 'OFF'),
  attend: BTN(), grdCall: BTN(), domeLt: S(['DIM', 'OFF', 'BRIGHT'], 'OFF'),
  panelLt: AX(0, 1, 0.7), floodLt: AX(0, 1, 0.17), ovhdLt: AX(0, 1, 0.7),
  lightsTest: S(['TEST', 'BRT', 'DIM'], 'BRT'),
  // IRS, bảng sau
  irsL: S(['OFF', 'ALIGN', 'NAV', 'ATT'], 'OFF'), irsR: S(['OFF', 'ALIGN', 'NAV', 'ATT'], 'OFF'),
  irsDisp: S(['TEST', 'TKGS', 'PPOS', 'WIND', 'HDG'], 'PPOS'), irsSys: S(['L', 'R'], 'L'),
  eqSupply: S(['NORM', 'ALTN'], 'NORM'), eqExhaust: S(['NORM', 'ALTN'], 'NORM'),
  passOxy: S(['NORMAL', 'ON'], 'NORMAL', { guard: true }),
  fltRec: S(['TEST', 'NORMAL'], 'NORMAL', { guard: true }),
  machTest1: BTN(), machTest2: BTN(), stallTest1: BTN(), stallTest2: BTN(), cvrTest: BTN(),
  // Chữa cháy
  fireTest: S(['FAULT', 'NEUTRAL', 'OVHT'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  extTest: S(['1', 'NEUTRAL', '2'], 'NEUTRAL', { spring: 'NEUTRAL' }),
  ovhtDet1: S(['A', 'NORMAL', 'B'], 'NORMAL'), ovhtDet2: S(['A', 'NORMAL', 'B'], 'NORMAL'),
  fireHandle1: S(['IN', 'OUT', 'DISCH_L', 'DISCH_R'], 'IN'), fireHandle2: S(['IN', 'OUT', 'DISCH_L', 'DISCH_R'], 'IN'),
  fireHandleApu: S(['IN', 'OUT', 'DISCH_L', 'DISCH_R'], 'IN'), bellCut: BTN(),
  cargoArmF: S(['OFF', 'ARMED'], 'OFF'), cargoArmA: S(['OFF', 'ARMED'], 'OFF'), cargoDisch: BTN({ guard: true }), cargoTest: BTN(),
};
