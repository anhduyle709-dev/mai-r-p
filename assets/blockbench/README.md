# Blockbench → VoxelCraft Auto Sync

## Cách dùng lần đầu

1. Clone repository `anhduyle709-dev/mai-r-p` về máy tính bằng GitHub Desktop.
2. Mở thư mục repository đã clone. Đảm bảo nhánh đang dùng là `main` và GitHub Desktop đã đăng nhập.
3. Cài Node.js phiên bản 20 trở lên: https://nodejs.org/
4. Mở terminal trong thư mục repository và chạy:

   ```bash
   node tools/blockbench-sync.mjs
   ```

5. Giữ cửa sổ terminal chạy trong lúc làm model.
6. Trong Blockbench, mở hoặc tạo model, sau đó chọn **File → Export → Export glTF Model (.glb)**.
7. Lưu file GLB vào thư mục:
   `assets/blockbench/inbox/`
8. Bộ đồng bộ sẽ kiểm tra file, chép vào `assets/models/`, cập nhật `assets/models/manifest.json`, rồi tự commit và push lên GitHub.

## Quy tắc

- Dùng tên file dễ hiểu, chỉ gồm chữ Latin, số, dấu gạch ngang hoặc gạch dưới.
- Mỗi lần sửa model, export lại đúng tên file cũ để thay thế phiên bản.
- Giữ nguyên cửa sổ đồng bộ đang chạy. Nếu tắt, chạy lại lệnh ở bước 4.
- Không đưa API key hoặc mật khẩu vào model hay repository.
- File GLB được game hiện tại tải từ manifest và đặt thành model trưng bày trong thế giới. Việc thay thế trực tiếp mob/animation trong gameplay là bước tích hợp riêng, không tự suy ra từ tên file.

## Xác thực GitHub

Git phải push được từ terminal. Cách dễ nhất trên Windows là cài GitHub Desktop, đăng nhập tài khoản, rồi clone repository bằng GitHub Desktop. Nếu Git báo lỗi xác thực, đăng nhập lại GitHub Desktop/Git Credential Manager.
