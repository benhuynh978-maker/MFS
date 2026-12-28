// Danh sách máy bay chọn được. Đường dẫn import() phải viết cố định để bản web dò ra và nạp trước.
import { P as a321 } from './a321/profile.js';
export const CRAFT = [{ id: 'a321', ten: a321.name, nap: () => import('./a321/view.js') }];
