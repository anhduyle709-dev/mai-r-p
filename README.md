# Minecraft Mini (GitHub Pages)

Game Minecraft mini chạy trực tiếp trên trình duyệt bằng Three.js. Dự án dùng 4 texture do bạn cung cấp.

## Chạy thử trên máy

Vì game dùng JavaScript module, hãy chạy bằng một web server (không mở `index.html` trực tiếp bằng `file://`). Ví dụ với VS Code, cài extension **Live Server**, sau đó nhấn chuột phải `index.html` → **Open with Live Server**.

## Đưa game lên GitHub Pages

1. Tạo repository mới trên GitHub.
2. Giải nén ZIP. Mở thư mục `minecraft-github`, sau đó upload **các file bên trong thư mục này** lên ngay thư mục gốc (root) của repository. Không upload nguyên thư mục `minecraft-github` thành một thư mục con.
3. Kiểm tra repository có `index.html`, `game.js`, `style.css` và thư mục `assets` nằm cùng cấp. Trong `assets` phải có đủ `grass_top.webp`, `grass_side.jpg`, `dirt.webp`, `stone.webp`.
4. Vào **Settings → Pages**.
5. Trong **Build and deployment**, chọn **Deploy from a branch**.
6. Chọn branch `main`, thư mục `/(root)`, rồi nhấn **Save**.
7. Đợi GitHub Pages xuất bản trang và mở đường dẫn được hiển thị trong phần Pages.

## Điều khiển

- `W A S D`: di chuyển
- `Space`: nhảy
- Di chuyển chuột: xoay camera
- Chuột trái: phá khối đang ngắm
- Chuột phải: đặt khối cạnh khối đang ngắm
- `1`, `2`, `3`: chọn cỏ, đất, đá
- `Esc`: thả chuột

## Texture

- `assets/grass_side.jpg`: mặt bên khối cỏ
- `assets/grass_top.webp`: mặt trên khối cỏ
- `assets/stone.webp`: khối đá
- `assets/dirt.webp`: khối đất

Three.js được tải từ jsDelivr CDN, nên cần kết nối Internet khi mở game.
