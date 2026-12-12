# Minecraft Mini – GitHub Pages (bản không phụ thuộc thư mục assets)

Bản này nhúng trực tiếp cả 4 texture vào `index.html` và `game.js`, vì vậy không cần thư mục `assets` và sẽ không phát sinh 404 cho các ảnh texture.

## Cách cập nhật GitHub
1. Giải nén ZIP này.
2. Mở repository GitHub của bạn.
3. Xóa hoặc ghi đè `index.html`, `game.js`, `style.css`, `README.md` cũ bằng các file cùng tên trong ZIP.
4. Đặt 4 file này ngay ở thư mục gốc repository (cùng cấp, không đặt trong thư mục con).
5. Commit changes và chờ GitHub Pages deploy.
6. Mở lại trang và nhấn `Ctrl + F5`.

## Điều khiển
- WASD: di chuyển; Space: nhảy; chuột: nhìn.
- Chuột trái: phá khối; chuột phải: đặt khối.
- Phím 1/2/3: chọn cỏ/đất/đá; Esc: thả chuột.

Three.js được tải từ jsDelivr CDN nên cần Internet.
