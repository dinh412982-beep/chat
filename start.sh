#!/bin/bash

# Khởi động Backend (Cổng 4000)
export PORT=4000
echo "Đang khởi động Backend Server (Node.js) trên cổng 4000..."
node server.js &
BACKEND_PID=$!

# Đợi 2 giây để Backend khởi động xong
sleep 2

# Khởi động Frontend (Cổng 3000/3001/3002 tuỳ thuộc Vite)
echo "Đang khởi động Frontend Server (Vite React)..."
cd client && npm run dev &
FRONTEND_PID=$!

echo "==========================================================="
echo "Hệ thống đang chạy! Bạn có thể truy cập bằng trình duyệt."
echo "Để tắt toàn bộ hệ thống, hãy nhấn Ctrl+C."
echo "==========================================================="

# Bắt sự kiện Ctrl+C (SIGINT) để tắt cả 2 server cùng lúc
trap "echo ' Đang tắt hệ thống...'; kill $BACKEND_PID $FRONTEND_PID; exit" SIGINT SIGTERM

# Chờ tiến trình hoàn thành (giữ terminal chạy)
wait $BACKEND_PID $FRONTEND_PID
