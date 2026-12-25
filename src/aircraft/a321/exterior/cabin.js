// Vách cabin Hạc 220 quanh cửa sổ khách, nhìn ra cánh trái.
import { cabinWall } from '../../../exterior/cabin.js'; import { PITCH } from './form.js';
export const WX = y => -1.835 + (y - .47) ** 2 * .125, SEAT = { x: -1.61, y: 1.03, z: 5.55 };
export const cabin = () => cabinWall({ seat: SEAT, winy: 1.03, pitch: PITCH, wx: WX, floor: .06 });
