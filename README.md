<div align="center">
  
# 🌌 Nexus Real-time Protocol

**A High-Performance, Premium Real-Time Communication Platform**

[![Node.js](https://img.shields.io/badge/Node.js-18.x-green.svg)](https://nodejs.org/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.7-black.svg)](https://socket.io/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38B2AC.svg)](https://tailwindcss.com/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-11-f08.svg)](https://www.framer.com/motion/)

</div>

---

## 📌 Overview

**Nexus Real-time Protocol** là một nền tảng trò chuyện thời gian thực (Real-time Chat Platform) được thiết kế theo tiêu chuẩn thẩm mỹ cực cao (Premium UI). Giao diện lấy cảm hứng từ cấu trúc "Cockpit" (Buồng lái viễn tưởng) kết hợp với **Bento Grid Architecture**, đem lại trải nghiệm tương tác mượt mà thông qua các hiệu ứng vật lý vĩnh cửu (Perpetual Micro-Physics).

Dự án không chỉ là một ứng dụng chat thông thường mà còn là minh chứng cho việc kết hợp hoàn hảo giữa **Hiệu suất (WebSockets)** và **Nghệ thuật Thiết kế (Liquid Glass, Spring Animations)**.

---

## 🏗️ System Architecture (Kiến trúc Hệ thống)

Hệ thống được thiết kế theo mô hình Client-Server phân tách rõ ràng, giao tiếp liên tục thông qua kết nối WebSockets với độ trễ gần như bằng không (Zero-latency).

### 1. Backend (Core Engine)
- **Runtime:** Node.js
- **Web Framework:** Express.js
- **Real-time Engine:** Socket.io (Hỗ trợ Namespaces & Rooms để chia phiên chat).
- **Storage/File System:** Multer (Quản lý luồng tải lên và lưu trữ cục bộ tại `/public/uploads`).
- **Memory Management:** Quản lý trạng thái User-Socket Map ngay trên RAM để truy xuất nhanh cho các tin nhắn bảo mật (Whisper/DM).

### 2. Frontend (Cockpit UI)
- **Framework:** React.js (khởi tạo bằng Vite cho tốc độ build siêu tốc).
- **Styling:** Tailwind CSS v4.
- **Motion Engine:** Framer Motion (Độc quyền sử dụng hiệu ứng `Spring Physics` với `stiffness: 100`, loại bỏ hoàn toàn linear animation để tạo cảm giác tự nhiên, có trọng lượng).
- **Typography:** Satoshi Font cho văn bản chính & Monospace cho dữ liệu Telemetry.

---

## ✨ Advanced Features (Tính năng Nâng cao)

Hệ thống cung cấp trải nghiệm chuyên nghiệp với bộ tính năng All-in-One:

| Tính năng | Mô tả chi tiết |
| :--- | :--- |
| **🤖 AI NexusBot** | Tích hợp sẵn bot phân tích ngôn ngữ. Gõ `@NexusBot [câu hỏi]` để gọi trợ lý ảo ngay trong phòng chat. |
| **🔒 Cảnh khuyển (Whisper DM)** | Nhắn tin mật 1-1 không cho ai trong phòng thấy. Có thể bấm vào tên người dùng hoặc gõ `/whisper [user] [msg]`. |
| **📎 File Transmission** | Kéo thả trực tiếp (Drag & Drop) tệp tin hoặc hình ảnh vào màn hình chat. Giao diện Dropzone hiển thị cực ngầu. |
| **⌨️ Slash Commands** | Hỗ trợ thao tác nhanh qua dòng lệnh: `/clear` (dọn dẹp UI), `/ping` (test độ trễ). |
| **❤️ Live Reactions** | Hover vào tin nhắn để thả các emoji tương tác thời gian thực. Tích hợp bộ đếm badge thông minh. |
| **📡 Trạng thái truyền tải** | Hiển thị *"User_X is transmitting..."* (Typing indicators) với hiệu ứng sóng radio. |

---

## 🎨 Design Philosophy (Triết lý Thiết kế)

- **Liquid Glass Refraction:** Loại bỏ hoàn toàn nền đặc cứng. Các Box tin nhắn và bảng điều khiển đều sử dụng hiệu ứng Kính mờ (Backdrop Blur) đa lớp với viền sáng bên trong (Inner Shadow/Border).
- **Magnetic Components:** Nút bấm tương tác từ tính (hút về phía con trỏ chuột) và hiệu ứng nhấn đàn hồi.
- **Data Stream Perpetual:** Luồng dữ liệu chạy vĩnh cửu (Infinite Carousel) ở đáy màn hình, mang lại cảm giác hệ thống luôn luôn "sống".
- **Color Calibration:** Nền đen tối màu (`Zinc-950`) và màu nhấn `Emerald` sáng rực rỡ, hoàn toàn không dùng màu dạ quang chói mắt.

---

## 📂 Project Structure (Cấu trúc Thư mục)

```text
chat-realtime/
├── start.sh              # Bash script khởi động cả 2 server (1-click run)
├── server.js             # Core Backend Logic (Websockets, Express, Multer)
├── public/
│   └── uploads/          # Nơi lưu trữ file/ảnh được người dùng tải lên
├── client/               # Thư mục Frontend React (Vite)
│   ├── index.html        # Khai báo cấu trúc DOM và Font Satoshi
│   ├── vite.config.js    # Cấu hình Vite & Proxy
│   ├── package.json
│   └── src/
│       ├── main.jsx      # Entry point
│       ├── App.jsx       # Toàn bộ logic giao diện Cockpit, Socket Events, Animations
│       └── index.css     # Định nghĩa Tailwind & Custom CSS (Liquid Glass utilities)
└── package.json          # Quản lý dependencies của Backend
```

---

## 🚀 Installation & Running (Hướng dẫn Cài đặt)

### Yêu cầu Hệ thống
- Node.js `v18.x` trở lên.
- NPM hoặc Yarn.

### Chạy hệ thống bằng 1-Click (Linux/macOS)
Dự án cung cấp sẵn script bash để chạy đồng thời cả Backend và Frontend:

```bash
# Trỏ vào thư mục dự án
cd chat-realtime

# Chạy script khởi động
./start.sh
```
> Script sẽ tự động chạy Backend tại `cổng 4000` và Frontend tại `cổng 3000-3004`. Bạn chỉ việc click vào link `http://localhost:xxxx` hiện ra trên màn hình.

### Chạy Thủ công (Manual Start)

Nếu bạn muốn chạy riêng rẽ từng phần để dễ debug:

**1. Khởi động Backend:**
```bash
# Tại thư mục gốc (chat-realtime/)
npm install
export PORT=4000
node server.js
```

**2. Khởi động Frontend:**
```bash
# Tại thư mục client/
cd client
npm install
npm run dev
```

---


