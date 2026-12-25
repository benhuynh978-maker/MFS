// Vách cabin của máy bay cũ quanh cửa sổ khách.
import { cabinWall } from '../../../exterior/cabin.js';
export const SEAT = { x: -1.515, y: .98, z: 6.62 };
export const cabin = () => cabinWall({ seat: SEAT, winy: .98, pitch: .508, wx: y => -1.735 + ((y - .35) ** 2) * .115 });
