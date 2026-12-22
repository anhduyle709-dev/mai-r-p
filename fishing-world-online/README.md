# Fishing World Online

Prototype game câu cá 3D, góc nhìn thứ nhất, chia thành các khu vực riêng.

## Chạy thử
Mở qua local web server, không mở trực tiếp bằng file://. Trong thư mục game chạy: python -m http.server 8000, sau đó vào http://localhost:8000.

## Điều khiển
- WASD: di chuyển
- Chuột: nhìn xung quanh
- E hoặc nút Thả câu: câu cá
- ESC: mở khóa chuột

## Khu vực
- Hồ Bình Minh
- Sông Rừng Xanh
- Biển San Hô

## Bật multiplayer online bằng Supabase
Client có Presence và Broadcast để hiển thị người chơi và thông báo câu cá.
1. Tạo project Supabase.
2. Lấy Project URL và anon/publishable key trong Project Settings > API.
3. Điền hai giá trị vào đầu file game.js (SUPABASE_URL và SUPABASE_ANON_KEY).
4. Đảm bảo Realtime được bật trong Supabase.
5. Không bao giờ đưa service_role key vào trình duyệt.

Bản hiện tại là prototype: cần bổ sung đăng nhập, lưu tiến trình và kiểm tra dữ liệu phía server trước khi mở công khai.

## Deploy GitHub Pages
Repository Settings > Pages > Deploy from a branch > branch fishing-world-online > folder /(root) > Save.
