# 👾 RETRO ARCADE

Website chơi game retro phong cách synthwave/neon — thuần HTML + CSS + JavaScript, không cần cài đặt gì.

## 🎮 Game

| Game | Mô tả | Điều khiển |
|---|---|---|
| 🐍 **Snake** | Rắn săn mồi, tốc độ tăng dần | `← ↑ ↓ →` di chuyển |
| 🧱 **Tetris** | Xếp gạch có ghost piece, NEXT, level | `← →` dịch · `↑` xoay · `↓` rơi nhanh · `SPACE` thả rơi |
| 🏓 **Breakout** | Phá gạch, nhiều màn, 3 mạng | `← →` di chuyển vợt |
| 🎾 **Pong** | Đấu với máy, ai đạt 7 điểm thắng | `↑ ↓` di chuyển vợt |

Hỗ trợ cả **WASD**, `SPACE` tạm dừng/bắt đầu, `ESC` thoát về sảnh. Trên điện thoại có nút cảm ứng và vuốt trên màn hình.

## ✨ Hiệu ứng

- Nền synthwave: sao bay, lưới neon cuộn vô tận, mặt trời retro
- Lớp phủ CRT: scanline, flicker, vignette (bật/tắt được)
- Chữ neon phát sáng, hiệu ứng glitch, typewriter
- Hạt nổ (particle) + rung màn hình khi va chạm
- Âm thanh 8-bit tổng hợp bằng WebAudio (không cần file nhạc)
- Điểm cao lưu bằng `localStorage`

## 🚀 Chạy

Mở thẳng `index.html` bằng trình duyệt, hoặc:

```bash
python3 -m http.server 8000
# rồi mở http://localhost:8000
```

## 📁 Cấu trúc

```
index.html      # trang chính (sảnh + màn chơi)
css/style.css   # toàn bộ giao diện & hiệu ứng
js/fx.js        # nền sao, particle, screen shake
js/sound.js     # âm thanh 8-bit (WebAudio)
js/games.js     # logic 4 game
js/main.js      # vòng lặp, input, điểm cao
```
