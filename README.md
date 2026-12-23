# 🍡 MochiSnap — Web Photobooth Pastel

Ứng dụng web chụp ảnh photobooth trực tiếp bằng camera thiết bị (PC & Mobile: iOS Safari, Chrome Android, Zalo/Messenger WebView), hỗ trợ đa bố cục, thư viện khung PNG, sticker kéo thả, chia sẻ QR 24 giờ và trang quản trị CMS khung sự kiện.

## Tính năng nổi bật
- **Camera tương thích đa nền tảng:** Chụp `1×4`, `2×2`, `1×3`, `1×1`; đếm ngược `0s/1s/3s/5s`, lật gương, đổi cam trước/sau, âm thanh Web Audio API, ưu tiên chụp siêu nét `ImageCapture.takePhoto()` (tự dự phòng `drawImage()`), và tải ảnh từ máy khi không có camera.
- **Tùy chỉnh trực tiếp (Client-side):** 7 bộ lọc màu xử lý pixel an toàn cho Safari/iOS, 11 nền/họa tiết, 8 lớp phủ Canvas 2D, 6 bộ khung PNG thiết kế sẵn (24 file PNG trong suốt), 16 sticker SVG kéo thả trực tiếp, upload khung PNG riêng & tải mẫu khung.
- **Chia sẻ QR Code (TTL 24h):** Tạo mã QR SVG nội bộ, trang nhận ảnh `/share/:id` thân thiện iPhone/Zalo, tự động xóa sau 24 giờ hoặc xóa ngay khi chủ ảnh muốn.
- **CMS Khung sự kiện & Thống kê ẩn danh (`/admin.html`):** Tải lên & bật/tắt khung theo mùa/chiến dịch, theo dõi lượt chụp/tải/QR và top bộ lọc/khung phổ biến (bảo vệ bằng `ADMIN_PASSWORD` + cookie `HttpOnly`).
- **Hỗ trợ PWA:** Có thể chọn *"Thêm vào màn hình chính"* trên điện thoại để mở như app.

---

## Chạy trên máy cá nhân (Local)

Yêu cầu **Node.js 18+** (không cần `npm install`):

```bash
npm start
```

- Trang Photobooth (PC): `http://127.0.0.1:8766/`
- Trang Quản trị CMS & Thống kê: `http://127.0.0.1:8766/admin.html` (mật khẩu mặc định local: `mochi2026`)

> **Lưu ý:** Để mở camera trên điện thoại, trang web **bắt buộc phải chạy qua HTTPS** (deploy lên Render/Railway bên dưới).

---

## Deploy cho PC & Mobile dùng (HTTPS tự động)

### Cách 1: Deploy 1 click trên Render.com (Khuyên dùng)
1. Truy cập [render.com](https://render.com) → Đăng nhập bằng GitHub.
2. Chọn **New +** → **Blueprint** (hoặc **Web Service**) → chọn repo **`LeHoangLich/MochiSnap`**.
3. Render sẽ tự đọc file `render.yaml`, tự cấp **HTTPS** và tự sinh mật khẩu `ADMIN_PASSWORD` (bạn có thể xem/đổi trong mục **Environment** của dịch vụ trên Render).
4. Mở link `https://<ten-app>.onrender.com` trên cả **PC và điện thoại** để chụp ngay!

### Cách 2: Deploy trên Railway
1. Truy cập [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → chọn **`LeHoangLich/MochiSnap`**.
2. Railway tự nhận `Dockerfile` hoặc `package.json` (`npm start`).
3. Thêm biến môi trường `ADMIN_PASSWORD` (và nếu gắn Volume ở `/var/data`, thêm `DATA_DIR=/var/data` để giữ bền vững khung CMS & thống kê).
4. Bấm **Generate Domain** trong mục Networking để nhận link `https://...up.railway.app`.

### Cách 3: Chạy bằng Docker trên VPS
```bash
docker build -t mochisnap .
docker run -d -p 8766:8766 \
  -e ADMIN_PASSWORD="mat-khau-manh-cua-ban" \
  -e DATA_DIR="/app/data" \
  -v mochisnap_data:/app/data \
  --name mochisnap mochisnap
```
