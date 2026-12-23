/**
 * MochiSnap — Linh vật Mochi (Inline SVG có biểu cảm theo trạng thái)
 */

const MOCHI_SPEECH = {
  idle: 'Chào bạn! Bật camera để chụp 4 tấm siêu xinh nhé ✨',
  ready: 'Xinh quá trời! Chọn bộ lọc rồi bấm "Chụp 4 tấm" nha 📸',
  countdown: 'Chuẩn bị tạo dáng nào... cười thật tươi nhé! 🌸',
  flash: 'Tách! Một khoảnh khắc ngọt lịm nữa ra lò 🍡',
  happy: 'Xong 4 tấm rồi nè! Đổi nền, lớp phủ rồi lưu ảnh thôi 💖',
  error: 'Hic, camera hơi ngại chút. Bạn có thể tải ảnh từ máy lên nha 🥺',
};

function getFaceMarkup(mood) {
  switch (mood) {
    case 'countdown':
      // Mắt tròn hào hứng, miệng chữ o
      return `
        <circle cx="24" cy="34" r="2.7" fill="#4A383A" />
        <circle cx="40" cy="34" r="2.7" fill="#4A383A" />
        <circle cx="25" cy="33" r="0.9" fill="#FFFFFF" />
        <circle cx="41" cy="33" r="0.9" fill="#FFFFFF" />
        <ellipse cx="32" cy="39.5" rx="2.6" ry="3.2" fill="#FF7AA2" stroke="#4A383A" stroke-width="1.5" />
      `;
    case 'flash':
      // Nháy mắt tinh nghịch
      return `
        <path d="M21 34 Q24 30.5 27 34" stroke="#4A383A" stroke-width="2.1" stroke-linecap="round" fill="none" />
        <circle cx="40" cy="34" r="2.5" fill="#4A383A" />
        <circle cx="41" cy="33" r="0.8" fill="#FFFFFF" />
        <path d="M29 38.5 Q32 42 35 38.5" stroke="#4A383A" stroke-width="2" stroke-linecap="round" fill="none" />
      `;
    case 'happy':
      // Cười tít mắt ^^
      return `
        <path d="M20.5 34.5 Q24 30 27.5 34.5" stroke="#4A383A" stroke-width="2.2" stroke-linecap="round" fill="none" />
        <path d="M36.5 34.5 Q40 30 43.5 34.5" stroke="#4A383A" stroke-width="2.2" stroke-linecap="round" fill="none" />
        <path d="M28.5 38.5 Q32 43 35.5 38.5" stroke="#4A383A" stroke-width="2.1" stroke-linecap="round" fill="none" />
        <path d="M51 16 L53 19 L56 20 L53 21 L51 24 L49 21 L46 20 L49 19 Z" fill="#FFD166" />
      `;
    case 'error':
      // Mắt hơi buồn dễ thương
      return `
        <circle cx="24" cy="35" r="2.3" fill="#4A383A" />
        <circle cx="40" cy="35" r="2.3" fill="#4A383A" />
        <path d="M29 40.5 Q32 37.5 35 40.5" stroke="#4A383A" stroke-width="2" stroke-linecap="round" fill="none" />
      `;
    case 'ready':
    case 'idle':
    default:
      // Mắt long lanh, miệng mèo :3
      return `
        <circle cx="24" cy="34" r="2.6" fill="#4A383A" />
        <circle cx="40" cy="34" r="2.6" fill="#4A383A" />
        <circle cx="25" cy="33" r="0.9" fill="#FFFFFF" />
        <circle cx="41" cy="33" r="0.9" fill="#FFFFFF" />
        <path d="M28.5 38.2 Q30.3 40.4 32 38.5 Q33.7 40.4 35.5 38.2" stroke="#4A383A" stroke-width="1.9" stroke-linecap="round" fill="none" />
      `;
  }
}

export function renderMochiSVG(mood = 'idle') {
  const bodyTint = mood === 'happy' ? '#FFF5F8' : '#FFFFFF';
  return `
    <svg viewBox="0 0 64 64" width="100%" height="100%" fill="none" aria-hidden="true">
      <!-- Bóng mềm dưới thân -->
      <ellipse cx="32" cy="54" rx="20" ry="4.5" fill="#F4CFD9" opacity="0.65" />
      <!-- Thân bánh Mochi -->
      <path d="M10 38 C10 23 18 16 32 16 C46 16 54 23 54 38 C54 48 45 52 32 52 C19 52 10 48 10 38 Z"
            fill="${bodyTint}" stroke="#4A383A" stroke-width="2.2" />
      <!-- Chiếc lá matcha trên đầu -->
      <path d="M32 16 C32 9 39 6 43 9.5 C40.5 14 36 16.2 32 16 Z"
            fill="#95D5B2" stroke="#4A383A" stroke-width="1.9" stroke-linejoin="round" />
      <path d="M32 16 C30.5 11.5 27 10 24.5 11.5 C26.5 14.5 29.2 16 32 16 Z"
            fill="#B7E4C7" stroke="#4A383A" stroke-width="1.7" stroke-linejoin="round" />
      <!-- Má hồng -->
      <ellipse cx="18.5" cy="38" rx="3.8" ry="2.2" fill="#FFB3C6" opacity="0.85" />
      <ellipse cx="45.5" cy="38" rx="3.8" ry="2.2" fill="#FFB3C6" opacity="0.85" />
      <!-- Biểu cảm khuôn mặt -->
      ${getFaceMarkup(mood)}
    </svg>
  `;
}

export function getMochiSpeech(mood = 'idle') {
  return MOCHI_SPEECH[mood] || MOCHI_SPEECH.idle;
}
