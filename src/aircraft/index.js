// Danh sách máy bay chọn được. Đường dẫn import() phải viết cố định để bản web dò ra và nạp trước.
import { P as ng } from './ng/profile.js';
export const CRAFT = [{ id: 'ng', ten: ng.name, nap: () => import('./ng/view.js') }];
