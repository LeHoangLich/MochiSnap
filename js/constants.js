/**
 * MochiSnap — Hằng số bố cục chuẩn STRIP_LAYOUT, danh sách filter, nền, lớp phủ và thông báo lỗi
 */

export const LAYOUTS = Object.freeze({
  'strip-1x4': Object.freeze({
    id: 'strip-1x4',
    name: 'Dải 1×4',
    shortLabel: '1×4',
    shotCount: 4,
    width: 800,
    height: 2434,
    padX: 44,
    padTop: 44,
    slotW: 712,
    slotH: 534,
    gap: 28,
    footerH: 170,
    radius: 20,
    previewMaxWidth: 225,
    slots: Object.freeze([
      Object.freeze({ x: 44, y: 44 }),
      Object.freeze({ x: 44, y: 606 }),
      Object.freeze({ x: 44, y: 1168 }),
      Object.freeze({ x: 44, y: 1730 }),
    ]),
    slotY: Object.freeze([44, 606, 1168, 1730]),
  }),
  'grid-2x2': Object.freeze({
    id: 'grid-2x2',
    name: 'Lưới 2×2',
    shortLabel: '2×2',
    shotCount: 4,
    width: 1540,
    height: 1310,
    padX: 44,
    padTop: 44,
    slotW: 712,
    slotH: 534,
    gap: 28,
    footerH: 170,
    radius: 20,
    previewMaxWidth: 340,
    slots: Object.freeze([
      Object.freeze({ x: 44, y: 44 }),
      Object.freeze({ x: 784, y: 44 }),
      Object.freeze({ x: 44, y: 606 }),
      Object.freeze({ x: 784, y: 606 }),
    ]),
  }),
  'strip-1x3': Object.freeze({
    id: 'strip-1x3',
    name: 'Dải 1×3',
    shortLabel: '1×3',
    shotCount: 3,
    width: 800,
    height: 1872,
    padX: 44,
    padTop: 44,
    slotW: 712,
    slotH: 534,
    gap: 28,
    footerH: 170,
    radius: 20,
    previewMaxWidth: 235,
    slots: Object.freeze([
      Object.freeze({ x: 44, y: 44 }),
      Object.freeze({ x: 44, y: 606 }),
      Object.freeze({ x: 44, y: 1168 }),
    ]),
  }),
  'single-1x1': Object.freeze({
    id: 'single-1x1',
    name: 'Ảnh đơn 1×1',
    shortLabel: '1×1',
    shotCount: 1,
    width: 800,
    height: 748,
    padX: 44,
    padTop: 44,
    slotW: 712,
    slotH: 534,
    gap: 28,
    footerH: 170,
    radius: 20,
    previewMaxWidth: 310,
    slots: Object.freeze([
      Object.freeze({ x: 44, y: 44 }),
    ]),
  }),
});

export const LAYOUT_ORDER = Object.freeze(['strip-1x4', 'grid-2x2', 'strip-1x3', 'single-1x1']);

export const STRIP_LAYOUT = LAYOUTS['strip-1x4'];

export const FILTERS = Object.freeze([
  {
    id: 'original',
    name: 'Gốc',
    css: 'none',
    swatch: 'linear-gradient(135deg, #ffd1dc, #c8e7ff)',
  },
  {
    id: 'mochi-soft',
    name: 'Mochi Mịn',
    css: 'brightness(1.07) contrast(0.95) saturate(1.06)',
    swatch: 'linear-gradient(135deg, #fff0f5, #ffe5d9)',
  },
  {
    id: 'peach-milk',
    name: 'Đào Sữa',
    css: 'brightness(1.05) contrast(0.96) saturate(1.12) sepia(0.14)',
    swatch: 'linear-gradient(135deg, #ffb7b2, #ffdac1)',
  },
  {
    id: 'fuji-film',
    name: 'Phim Fuji',
    css: 'contrast(1.08) saturate(1.12) hue-rotate(-6deg)',
    swatch: 'linear-gradient(135deg, #a8e6cf, #dcedc1)',
  },
  {
    id: 'warm-retro',
    name: 'Retro Ấm',
    css: 'contrast(1.05) saturate(0.92) sepia(0.28) brightness(1.02)',
    swatch: 'linear-gradient(135deg, #f3c69f, #d99b66)',
  },
  {
    id: 'dreamy-cool',
    name: 'Hàn Trong',
    css: 'brightness(1.06) contrast(0.98) saturate(1.04) hue-rotate(8deg)',
    swatch: 'linear-gradient(135deg, #cfe8ff, #e2d9ff)',
  },
  {
    id: 'classic-bw',
    name: 'Đen Trắng',
    css: 'grayscale(1) contrast(1.15) brightness(1.02)',
    swatch: 'linear-gradient(135deg, #333333, #d9d9d9)',
  },
]);

export const BACKGROUNDS = Object.freeze([
  // 3 màu đặc
  { id: 'solid-cream', name: 'Kem Sữa', kind: 'solid', color: '#FFF8F0', textColor: '#5A4244', swatch: '#FFF8F0' },
  { id: 'solid-pink', name: 'Hồng Mochi', kind: 'solid', color: '#FFDDE6', textColor: '#6D3B47', swatch: '#FFDDE6' },
  { id: 'solid-charcoal', name: 'Đen Than', kind: 'solid', color: '#242124', textColor: '#F9F3F5', swatch: '#242124' },

  // 5 họa tiết vẽ Canvas 2D
  {
    id: 'pattern-gingham',
    name: 'Carô Pastel',
    kind: 'pattern',
    textColor: '#6D3B47',
    swatch: 'repeating-conic-gradient(#ffe3ec 0% 25%, #fff8fa 0% 50%) 50% / 14px 14px',
  },
  {
    id: 'pattern-polka',
    name: 'Chấm Bi Dâu',
    kind: 'pattern',
    textColor: '#7A3E4D',
    swatch: 'radial-gradient(#ff9ebb 25%, #fff5f8 26%) 0 0 / 12px 12px',
  },
  {
    id: 'pattern-grid',
    name: 'Ô Vở Học Trò',
    kind: 'pattern',
    textColor: '#48596E',
    swatch: 'linear-gradient(#dbe8f6 1px, transparent 1px) 0 0 / 10px 10px, linear-gradient(90deg, #dbe8f6 1px, #ffffff 1px) 0 0 / 10px 10px',
  },
  {
    id: 'pattern-candy',
    name: 'Sọc Kẹo Ngọt',
    kind: 'pattern',
    textColor: '#6E3F4B',
    swatch: 'repeating-linear-gradient(45deg, #ffe2eb 0 8px, #fff9f2 8px 16px)',
  },
  {
    id: 'pattern-kraft',
    name: 'Giấy Kraft',
    kind: 'pattern',
    textColor: '#4E3A28',
    swatch: 'linear-gradient(135deg, #dcc3a1, #cfa97e)',
  },

  // 3 gradient
  {
    id: 'grad-sky',
    name: 'Mây Trời',
    kind: 'gradient',
    stops: ['#D9F0FF', '#FFF3FA', '#FFE3EC'],
    textColor: '#4B5B73',
    swatch: 'linear-gradient(180deg, #D9F0FF, #FFF3FA, #FFE3EC)',
  },
  {
    id: 'grad-y2k',
    name: 'Y2K Holo',
    kind: 'gradient',
    stops: ['#F9C6E7', '#D6D4FF', '#C4F3EE'],
    textColor: '#4A3F6B',
    swatch: 'linear-gradient(135deg, #F9C6E7, #D6D4FF, #C4F3EE)',
  },
  {
    id: 'grad-matcha',
    name: 'Matcha Đào',
    kind: 'gradient',
    stops: ['#DDF3E4', '#FFF6DC', '#FFDCE5'],
    textColor: '#475D4B',
    swatch: 'linear-gradient(180deg, #DDF3E4, #FFF6DC, #FFDCE5)',
  },
]);

export const OVERLAYS = Object.freeze([
  { id: 'none', name: 'Không', icon: '✨' },
  { id: 'tape-hearts', name: 'Băng dính & tim', icon: '🩹' },
  { id: 'film-strip', name: 'Cuộn film', icon: '🎞️' },
  { id: 'polaroid', name: 'Polaroid trắng', icon: '🤍' },
  { id: 'lace-bows', name: 'Viền ren & nơ', icon: '🎀' },
  { id: 'spiral-notebook', name: 'Sổ lò xo', icon: '📓' },
  { id: 'postage-stamp', name: 'Tem bưu chính', icon: '📮' },
  { id: 'ticket-stub', name: 'Cuống vé', icon: '🎟️' },
  { id: 'y2k-viewfinder', name: 'Viewfinder Y2K', icon: '📼' },
]);

export const FOOTER_FONTS = Object.freeze([
  { id: 'quicksand', name: 'Mochi Tròn', family: '"Quicksand", "Nunito", sans-serif' },
  { id: 'pacifico', name: 'Cổ Điển', family: '"Pacifico", cursive' },
  { id: 'dancing', name: 'Chữ Ký', family: '"Dancing Script", cursive' },
  { id: 'patrick', name: 'Viết Tay', family: '"Patrick Hand", cursive' },
]);

export const DOODLE_COLORS = Object.freeze([
  { id: 'pink', name: 'Hồng Mochi', hex: '#FF7AA2' },
  { id: 'white', name: 'Trắng Kem', hex: '#FFFFFF' },
  { id: 'cocoa', name: 'Nâu Cacao', hex: '#4A383A' },
  { id: 'butter', name: 'Vàng Bơ', hex: '#FFD166' },
  { id: 'matcha', name: 'Xanh Matcha', hex: '#74C69D' },
  { id: 'sky', name: 'Xanh Mây', hex: '#74C0FC' },
  { id: 'lavender', name: 'Tím Lavender', hex: '#B197FC' },
  { id: 'coral', name: 'Đỏ Dâu', hex: '#FF5D8F' },
]);

export const CAMERA_ERROR_MESSAGES = Object.freeze({
  InsecureContext: {
    title: 'Cần chạy trên kết nối an toàn (HTTPS)',
    message: 'Trình duyệt chỉ cho phép mở camera trên HTTPS hoặc localhost. Bạn vẫn có thể chọn ảnh có sẵn từ máy để ghép dải ảnh!',
  },
  Unsupported: {
    title: 'Trình duyệt chưa hỗ trợ camera',
    message: 'Hãy mở bằng Safari, Chrome mới nhất hoặc bấm "Dùng ảnh từ máy" để tạo dải ảnh photobooth nhé.',
  },
  NotAllowedError: {
    title: 'Bạn chưa cấp quyền Camera',
    message: 'Hãy cho phép trình duyệt truy cập camera trong thanh địa chỉ hoặc Cài đặt, rồi bấm "Thử bật lại".',
  },
  NotFoundError: {
    title: 'Không tìm thấy camera',
    message: 'Thiết bị hiện không có camera khả dụng. Bạn có thể chọn ảnh có sẵn từ máy để ghép ngay!',
  },
  NotReadableError: {
    title: 'Camera đang bận ở ứng dụng khác',
    message: 'Có thể Zoom, Meet hoặc app camera khác đang giữ camera. Hãy đóng app đó rồi bấm "Thử bật lại".',
  },
  SecurityError: {
    title: 'Bị chặn bởi chính sách bảo mật',
    message: 'Trang web cần chạy trong ngữ cảnh bảo mật (HTTPS) và không bị chặn quyền camera bởi trình duyệt.',
  },
  OverconstrainedError: {
    title: 'Camera không hỗ trợ độ phân giải yêu cầu',
    message: 'MochiSnap đã thử cấu hình dự phòng nhưng vẫn không mở được. Bạn thử bấm lại hoặc dùng ảnh từ máy nhé.',
  },
  Default: {
    title: 'Không thể khởi động camera',
    message: 'Đã xảy ra sự cố nhỏ khi mở camera. Bạn có thể thử bật lại hoặc tải ảnh có sẵn từ thiết bị.',
  },
});
