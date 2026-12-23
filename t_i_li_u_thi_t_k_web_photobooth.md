# Tài liệu Thiết kế Hệ thống: Web Photobooth (Client-Side)

## 1. Tổng quan sản phẩm
**Mục tiêu:** Xây dựng ứng dụng web chụp ảnh photobooth trực tiếp bằng camera của thiết bị truy cập, chạy hoàn toàn phía trình duyệt (client-side), không yêu cầu cài đặt app và không tải ảnh gốc lên máy chủ nhằm đảm bảo tốc độ và quyền riêng tư.

* **Định vị thương hiệu (Gợi ý tên):** Ngắn gọn, 1–2 âm tiết, dễ gõ URL và phù hợp tệp khách hàng trẻ (ví dụ: *MochiCam*, *MochiSnap*, *HaruSnap*, *Tách Tách*).
* **Phong cách giao diện (UI/UX):** Mềm mại, bo tròn (pastel/Y2K tùy biến), ưu tiên thao tác một chạm trên di động (mobile-first).
* **Nền tảng mục tiêu:** Trình duyệt di động (Safari iOS, Chrome Android, in-app browser như Zalo/Messenger) và trình duyệt máy tính.

---

## 2. Kiến trúc hệ thống & Công nghệ
Hệ thống hoạt động theo mô hình **Static Web App (Zero-Backend)** cho phiên bản cốt lõi (MVP):

| Thành phần | Công nghệ / Web API | Vai trò |
| :--- | :--- | :--- |
| **Giao diện & Bố cục** | HTML5, CSS3 (Grid/Flexbox, CSS Variables) | Hiển thị responsive, hỗ trợ live preview và panel tùy chỉnh |
| **Truy cập Camera** | `navigator.mediaDevices.getUserMedia()` | Xin quyền và nhận luồng `MediaStream` trực tiếp |
| **Xử lý & Ghép ảnh** | HTML5 `<canvas>` 2D API | Cắt khung (`cover`), lật gương, vẽ lớp phủ, ghép dải ảnh |
| **Bộ lọc màu (Filter)** | CSS `filter` (Preview) + `getImageData()`/`putImageData()` (Xuất ảnh) | Đảm bảo hiển thị mượt khi soi gương và chuẩn màu trên Safari/iOS |
| **Âm thanh** | Web Audio API | Tổng hợp tiếng đếm ngược và tiếng màn trập không cần file MP3 |
| **Xuất & Chia sẻ file** | `canvas.toBlob()`, `URL.createObjectURL()`, Web Share API | Tạo ảnh PNG/JPEG chất lượng cao, hỗ trợ tải về và chia sẻ |

> **Yêu cầu bắt buộc về môi trường chạy:** Trang web phải chạy trong **Secure Context** (`https://` hoặc `http://localhost` / `127.0.0.1`) thì trình duyệt mới kích hoạt `navigator.mediaDevices`.

---

## 3. Luồng xử lý cốt lõi (Pipeline)

### Bước 1: Khởi tạo & Xin quyền Camera
1. Kiểm tra `window.isSecureContext` và sự tồn tại của `getUserMedia`.
2. Gọi `getUserMedia` theo chuỗi ràng buộc giảm dần (`ideal 1280×960` $\rightarrow$ `facingMode` $\rightarrow$ `video: true`) để tránh lỗi `OverconstrainedError` trên thiết bị cũ.
3. Gắn luồng vào thẻ `<video playsinline webkit-playsinline muted autoplay>`.
4. Bắt và hiển thị thông báo tiếng Việt thân thiện cho các mã lỗi: `NotAllowedError`, `NotFoundError`, `NotReadableError`, `SecurityError`.

### Bước 2: Hiển thị trực tiếp & Lật gương
* Dùng CSS `object-fit: cover` để khung xem trước luôn giữ tỷ lệ `4:3` mà không làm méo hình trên điện thoại quay dọc.
* Camera trước (`facingMode: "user"`) mặc định bật lật gương (`transform: scaleX(-1)`). Camera sau (`"environment"`) mặc định tắt lật gương.

### Bước 3: Đếm ngược & Bắt khung hình
* Hỗ trợ tùy chọn thời gian đếm ngược: `0s`, `1s`, `3s`, `5s`.
* Kết hợp hiệu ứng chớp sáng (Flash overlay CSS animation) và âm thanh tổng hợp từ Web Audio API.
* Khi chụp, tính toán vùng cắt giữa (`drawCover`) và chủ động lật hệ tọa độ Canvas (`ctx.translate` + `ctx.scale(-1, 1)`) đồng bộ với trạng thái preview.
* Lưu 4 khung hình **gốc chưa áp bộ lọc** vào bộ nhớ (`state.rawShots[0..3]`) để người dùng đổi filter/khung tức thì mà không phải chụp lại.

### Bước 4: Áp bộ lọc màu & Ghép lớp (Layering)
Thứ tự xếp lớp (từ dưới lên trên) trên Canvas kích thước chuẩn `800 × 2434 px`:
1. **Lớp nền (Background):** Màu đặc, họa tiết (carô, chấm bi, ô vở, sọc kẹo, giấy kraft) hoặc gradient (mây trời, Y2K).
2. **Lớp ảnh chụp (4 Slots):** Mỗi ảnh được lọc pixel riêng trên canvas tạm (`tempShotCanvas`), sau đó clip theo hình chữ nhật bo góc (`radius: 20px`) và vẽ vào đúng tọa độ trong `STRIP_LAYOUT`.
3. **Lớp phủ trang trí (Built-in Overlay):** Các họa tiết vẽ bằng Canvas 2D như *Băng dính & tim*, *Viền cuộn film*, *Polaroid trắng*, *Viền ren & nơ*, *Sổ lò xo*, *Tem bưu chính*, *Cuống vé*, *Viewfinder Y2K*.
4. **Lớp khung PNG tùy chỉnh (Custom PNG Frame):** Ảnh PNG nền trong suốt do người dùng hoặc quản trị viên nạp vào (vẽ đè toàn dải).
5. **Lớp văn bản (Footer):** Tiêu đề tùy chỉnh và ngày chụp (tự động ẩn khi bật tùy chọn ẩn chữ trên khung PNG riêng).

### Bước 5: Xuất file & Giải phóng tài nguyên
* Xuất dữ liệu nhị phân bằng `canvas.toBlob("image/png")`.
* Hiển thị ảnh thành phẩm dạng thẻ `<img>` thật (từ `Blob URL`) để người dùng trên iPhone / Zalo WebView có thể **nhấn giữ lưu trực tiếp**.
* Hoãn `URL.revokeObjectURL()` vài giây sau khi kích hoạt `<a download>` để Safari kịp đọc file.
* Luôn duyệt `stream.getTracks().forEach(t => t.stop())` khi đóng camera hoặc rời trang (`pagehide`).

---

## 4. Đặc tả bố cục chuẩn (`STRIP_LAYOUT`)

Toàn bộ chức năng vẽ dải ảnh, tạo viền và xuất mẫu khung PNG đều dùng chung một cấu hình tọa độ:

* **Kích thước tổng thể:** $800 \times 2434\text{ px}$
* **Lề ngang (`padX`):** $44\text{ px}$
* **Lề trên (`padTop`):** $44\text{ px}$
* **Kích thước mỗi ô ảnh (`slotW × slotH`):** $712 \times 534\text{ px}$ (tỷ lệ $4:3$)
* **Khoảng cách giữa các ô (`gap`):** $28\text{ px}$
* **Chiều cao chân trang (`footerH`):** $170\text{ px}$
* **Bán kính bo góc (`radius`):** $20\text{ px}$

Tọa độ $Y$ của 4 ô ảnh:
* Ô 1: `y = 44`
* Ô 2: `y = 606`
* Ô 3: `y = 1168`
* Ô 4: `y = 1730`

---

## 5. Ma trận xử lý lỗi tương thích đa nền tảng

| Nền tảng / Triệu chứng | Nguyên nhân | Giải pháp thiết kế |
| :--- | :--- | :--- |
| **iOS Safari:** Màn hình camera đen | Thiếu `playsinline` hoặc bị chặn autoplay | Gắn đủ `playsinline`, `webkit-playsinline`, `muted`, `autoplay` và gọi `video.play()` sau click |
| **iOS Safari:** Ảnh lưu mất filter | `ctx.filter` chưa được hỗ trợ ổn định trên WebKit | Xử lý màu trực tiếp trên mảng pixel bằng `getImageData()`/`putImageData()` |
| **Mobile (dọc):** Ảnh bị méo/kéo giãn | Tỷ lệ luồng camera khác tỷ lệ khung hình | Dùng thuật toán cắt giữa `drawCover()` đồng bộ giữa preview và canvas |
| **Android:** Đổi camera trước/sau bị lỗi | Thiết bị khóa cảm biến cũ khi chưa dừng stream | Gọi `track.stop()` cho luồng cũ trước khi gọi `getUserMedia` cho camera mới |
| **Zalo / Messenger WebView:** Nút tải không hoạt động | In-app browser hạn chế `<a download>` | Hiển thị ảnh `<img>` thật + nút Web Share API để lưu qua hệ điều hành |

---

## 6. Lộ trình mở rộng (Roadmap)

### Giai đoạn 1 — MVP (Đã có bản chạy thử)
* Chụp 4 tấm tự động hoặc chụp lại từng ô lẻ.
* Tải ảnh có sẵn từ thiết bị (fallback khi không có camera).
* 7 bộ lọc màu an toàn cho Safari, 11 nền/họa tiết, 8 lớp phủ Canvas.
* Tải mẫu khung PNG `800×2434 px` và upload khung PNG riêng.

### Giai đoạn 2 — Nâng cấp trải nghiệm (Client-side)
* **Đa bố cục:** Hỗ trợ chuyển đổi giữa dải `1×4`, lưới `2×2`, dải `1×3` và ảnh đơn `1×1`.
* **Thư viện khung PNG thiết kế sẵn:** Nạp danh sách template PNG trong suốt có thumbnail xem trước.
* **Sticker kéo thả:** Cho phép gắn sticker lên từng ô ảnh trước khi xuất file.
* **Tối ưu độ nét:** Bổ sung `ImageCapture.takePhoto()` làm tùy chọn ưu tiên trên trình duyệt hỗ trợ, giữ `drawImage()` làm phương án dự phòng.

### Giai đoạn 3 — Tính năng mở rộng (Cần Backend)
* **Chia sẻ qua QR Code:** Tải ảnh tạm lên Object Storage (có TTL tự xóa sau 24 giờ) và tạo mã QR quét lấy ảnh bằng điện thoại.
* **Hệ thống khung sự kiện:** Trang quản trị (CMS) để tải lên và bật/tắt các bộ khung theo mùa, lễ hội hoặc chiến dịch.
* **Thống kê ẩn danh:** Đếm lượt chụp và độ phổ biến của từng khung/bộ lọc để tối ưu thiết kế.