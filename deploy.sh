#!/usr/bin/env bash
# ============================================================================
# SCRIPT TRIỂN KHAI TỰ ĐỘNG HỆ THỐNG LUYỆN THI TIN HỌC - THPT PHONG ĐIỀN
# Hỗ trợ: Ubuntu 22.04 / 24.04 LTS trên cả hai kiến trúc x86_64 và ARM64 (Ampere)
# Chạy bằng lệnh: sudo bash deploy.sh
# ============================================================================
set -euo pipefail

APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_NAME="phongdien-oj"
RUNNER_USER="judge_runner"

echo "============================================================"
echo "🚀 BẮT ĐẦU CÀI ĐẶT THPT PHONG ĐIỀN ONLINE JUDGE"
echo "📂 Thư mục ứng dụng: ${APP_DIR}"
echo "🖥️ Kiến trúc CPU: $(uname -m)"
echo "============================================================"

if [ "$(id -u)" -ne 0 ]; then
  echo "⚠️ Vui lòng chạy script với quyền root: sudo bash deploy.sh"
  exit 1
fi

# 1. Tự động tạo Swap 2GB (giúp VPS 1GB RAM biên dịch g++ -O2 mượt mà không bị OOM)
if [ "$(swapon --show | wc -l)" -eq 0 ] && [ ! -f /swapfile ]; then
  echo "🔧 [1/7] Đang tạo Swap 2GB cho máy RAM thấp..."
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
  sysctl vm.swappiness=20 || true
  echo "✅ Đã kích hoạt Swap 2GB thành công."
else
  echo "✅ [1/7] Máy chủ đã có sẵn Swap."
fi

# 2. Cài đặt g++ (C++17), Python 3, Free Pascal (fpc), util-linux (prlimit/unshare) & build tools
echo "🔧 [2/7] Cài đặt trình biên dịch g++, python3, fp-compiler và gói hệ thống..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg build-essential g++ python3 fp-compiler git pkg-config libcap-dev util-linux unzip

# 3. Cài đặt Node.js 22 LTS (có sẵn module native node:sqlite cực nhẹ, không tốn RAM)
NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | cut -d. -f1 | tr -d 'v')"
  if [ "${NODE_MAJOR}" -ge 22 ]; then
    NEED_NODE=0
  fi
fi

if [ "${NEED_NODE}" -eq 1 ]; then
  echo "🔧 [3/7] Cài đặt Node.js 22 LTS..."
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
else
  echo "✅ [3/7] Đã có sẵn Node.js $(node -v)."
fi

# 4. Ưu tiên cài đặt IOI Isolate Sandbox (nếu biên dịch được trên kernel hiện tại, nếu không tự fallback prlimit + user riêng)
echo "🔧 [4/7] Thiết lập môi trường Sandbox chấm bài (IOI isolate + user ${RUNNER_USER})..."
if ! id -u "${RUNNER_USER}" >/dev/null 2>&1; then
  useradd -r -M -s /usr/sbin/nologin "${RUNNER_USER}"
fi

if ! command -v isolate >/dev/null 2>&1; then
  if apt-get install -y isolate 2>/dev/null; then
    echo "✅ Đã cài isolate từ kho apt."
  else
    echo "ℹ️ Đang biên dịch IOI isolate từ mã nguồn (x86/ARM)..."
    TMP_ISO="$(mktemp -d)"
    if git clone --depth 1 https://github.com/ioi/isolate.git "${TMP_ISO}" && make -C "${TMP_ISO}" isolate && make -C "${TMP_ISO}" install; then
      echo "✅ Đã biên dịch và cài đặt IOI isolate thành công."
    else
      echo "ℹ️ Kernel hiện tại không hỗ trợ cgroup v1 của isolate -> Hệ thống tự động dùng Sandbox Linux prlimit + unshare + user không quyền (${RUNNER_USER})."
    fi
    rm -rf "${TMP_ISO}"
  fi
fi

# 5. Chuẩn bị file .env nếu chưa tồn tại
echo "🔧 [5/7] Kiểm tra file cấu hình .env & cài đặt thư viện..."
cd "${APP_DIR}"
if [ ! -f "${APP_DIR}/.env" ]; then
  cp "${APP_DIR}/.env.example" "${APP_DIR}/.env"
  RAND_SECRET="$(head -c 32 /dev/urandom | base64 | tr -dc 'a-zA-Z0-9' | head -c 40)"
  sed -i "s|JWT_SECRET=.*|JWT_SECRET=${RAND_SECRET}|g" "${APP_DIR}/.env"
  echo "⚠️ Đã tạo file .env từ .env.example. Hãy điền ZALO_BOT_TOKEN và TEACHER_ZALO_CHAT_ID vào ${APP_DIR}/.env sau khi cài xong!"
fi

npm install --omit=dev --no-audit --no-fund

# Nếu thư mục dist/ chưa có sẵn thì mới build frontend (mặc định web-thi-tin.zip đã build sẵn dist/ để không ngốn RAM!)
if [ ! -f "${APP_DIR}/dist/index.html" ]; then
  echo "🔨 Đang build giao diện tĩnh dist/..."
  npm --prefix frontend install --no-audit --no-fund
  npm --prefix frontend run build
fi

# 6. Khởi tạo Database SQLite, tài khoản Admin & Seed 136 đề + 1630 test
echo "🔧 [6/7] Khởi tạo SQLite, tài khoản Admin & nạp Kho đề 16 dạng..."
mkdir -p "${APP_DIR}/data" "${APP_DIR}/backups" "${APP_DIR}/uploads" "${APP_DIR}/tmp_judge"
chmod 755 "${APP_DIR}/tmp_judge"
timedatectl set-timezone Asia/Ho_Chi_Minh || true
node "${APP_DIR}/backend/seed/seed.js"

# 7. Đăng ký dịch vụ systemd tự động chạy nền & tự bật lại khi reboot
echo "🔧 [7/7] Cài đặt dịch vụ systemd (${SERVICE_NAME}.service)..."
cat >/etc/systemd/system/${SERVICE_NAME}.service <<EOF
[Unit]
Description=THPT Phong Dien Online Judge & Luyen Thi Tin Hoc
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=TZ=Asia/Ho_Chi_Minh
ExecStart=$(command -v node) ${APP_DIR}/backend/server.js
Restart=always
RestartSec=3
LimitNOFILE=65535

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable ${SERVICE_NAME}
systemctl restart ${SERVICE_NAME}

sleep 2
systemctl --no-pager --full status ${SERVICE_NAME} | head -n 15 || true

echo ""
echo "============================================================"
echo "🎉 CÀI ĐẶT HOÀN TẤT!"
echo "🌐 Web đang chạy tại: http://$(hostname -I | awk '{print $1}'):3000"
echo "🔑 Tài khoản Admin mặc định đọc từ file: ${APP_DIR}/.env"
echo "📌 Lệnh xem log trực tiếp: sudo journalctl -u ${SERVICE_NAME} -f"
echo "📌 Đưa ra Internet HTTPS miễn phí bằng Cloudflare Tunnel: xem hướng dẫn trong README.md"
echo "============================================================"
