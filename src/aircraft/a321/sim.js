// Lõi mô phỏng với Hạc 220, cho kiểm thử và công cụ chạy trong Node.
import { Sim as S } from '../../flight/sim.js'; import { P } from './profile.js';
export class Sim extends S { constructor(o = {}) { super({ P, ...o }); } }
