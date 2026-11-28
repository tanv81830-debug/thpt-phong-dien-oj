# Hệ Thống Luyện Thi Tin Học & Online Judge — Đội Tuyển THPT Phong Điền

Nền tảng luyện thi lập trình thi đấu gọn nhẹ, chạy mượt trên **VPS 1 CPU / 1GB RAM** (x86_64 & ARM64), được thiết kế chuyên biệt cho đội tuyển **HSG Tin học, Tin học trẻ & ICPC** trường **THPT Phong Điền** (1 Giáo viên Admin + 3 Học sinh).

---

## ✨ Tính năng nổi bật

1. **Một tiến trình duy nhất – Siêu nhẹ (~45MB RAM)**:
   - Backend **Node.js 22+ (Express + Native SQLite WAL)** phục vụ trực tiếp bản build tĩnh **React + Vite + TailwindCSS + Monaco Editor + KaTeX** trong `dist/`.
2. **Hệ thống chấm tự động chuẩn thi thật**:
   - Trả về chi tiết từng test: **AC / WA / TLE / MLE / RE / CE** kèm thời gian chạy (`ms`) và bộ nhớ (`MB`).
   - Hỗ trợ **C++17 (`g++ -O2`)**, **Python 3** và **Free Pascal (`fpc`)**.
   - Hỗ trợ đồng thời đọc/ghi chuẩn (`stdin/stdout`) và **đọc/ghi file `.INP / .OUT`** chuẩn đề thi HSG Việt Nam.
   - Hỗ trợ **chấm điểm từng phần theo Subtask** và **Custom Checker** (số thực sai số $10^{-6}$ hoặc trình chấm Python tùy chỉnh).
   - **Hàng đợi tuần tự 1 bài/lần** bảo vệ tuyệt đối RAM máy chủ; ưu tiên dùng **IOI `isolate`**, tự động fallback sang **`prlimit` + `unshare` chặn mạng + user không quyền (`judge_runner`)**.
3. **Kho đề 16 chuyên đề đầy đủ (136 bài · 1.630 test ẩn)**:
   - Phủ đủ 16 chuyên đề từ Nhập xuất, Số học, Xâu (KMP/Z/Manacher), Mảng, Chặt nhị phân, Hai con trỏ, Prefix Sum 2D, Quay lui (8 Hậu, Sudoku, Meet-in-the-middle), Tham lam, STL, Quy hoạch động (AtCoder DP, LIS, Đoạn, Bitmask, Chữ số), Đồ thị (BFS, Topo, Dijkstra, Floyd, DSU, MST), Cây (LCA, Rerooting), Segment Tree/BIT Lazy, Hình học & Tổ hợp, đến **Đề thi tổng hợp HSG Tỉnh / VOI / Tin học trẻ / ICPC**.
   - Chia 5 mức độ khó ⭐ → ⭐⭐⭐⭐⭐ (cần AC ≥ 70% mức trước để mở khóa mức sau; Admin bật/tắt được).
   - Đính kèm **16 trang Lý thuyết** + **Lời giải tham khảo C++17 & Python 3** + **Nguồn gốc rõ ràng**.
4. **Lộ trình 8 Tuần & Chế độ Thi (Contest ICPC & OI)**:
   - Timeline 8 tuần (bài bắt buộc + bài nâng cao + đề kiểm tra cuối tuần / thi thử giữa kỳ & cuối kỳ 180 phút).
   - Bảng xếp hạng Realtime chuẩn **ICPC** (số bài + penalty 20 phút) và **OI** (tổng điểm test), đóng băng 60 phút cuối.
5. **Chỉ tiêu 5 bài AC/ngày & Báo cáo tự động qua Zalo Bot**:
   - Chỉ đếm bài **mới AC lần đầu trong ngày**; nhắc trên web lúc `20:00` và tự động gửi 1 tin tổng hợp qua **Zalo Bot Platform** (`Bot Tin Học Thpt phong điền`) lúc `22:00` + Báo cáo tuần tối Chủ nhật.
   - **Giáo viên bồi dưỡng tự đăng ký không cần Admin thao tác**:
     - Đăng ký cá nhân (chat riêng với bot): `/dangky <mã> <họ tên>` (ngừng nhận: `/huy`).
     - Đăng ký cả nhóm Zalo giáo viên: thêm bot vào nhóm rồi nhắn `/dangkynhom <mã>` (ngừng nhận: `/huynhom`; trong nhóm bot tự bỏ qua tin chat thường không bắt đầu bằng `/`).
   - **Đầy đủ lệnh tra cứu**: `/help`, `/homnay`, `/homqua`, `/tuan`, `/hs <tên>` (không dấu, không phân biệt hoa thường), `/ds` (danh sách + streak 🔥).
   - **Bảo mật nhiều lớp**: Whitelist `chat_id` đang active, so sánh mã `TEACHER_JOIN_CODE` constant-time, sai mã 5 lần tự khóa 24 giờ, giới hạn 10 lệnh/phút và người lạ tối đa 1 phản hồi/giờ, chống xử lý trùng `message_id`.
6. **Sao lưu tự động**:
   - Tự động backup file SQLite mỗi ngày lúc `02:00` sáng (giữ 14 bản gần nhất) + Import/Export toàn bộ kho đề ra `.zip`.

---

## 📁 Cấu trúc thư mục dự án

```text
web-thi-tin/
├── backend/
│   ├── config.js               # Đọc cấu hình môi trường (.env)
│   ├── db.js                   # Khởi tạo SQLite WAL & Schema
│   ├── server.js               # Tiến trình chính (API + Static dist/ + Bot + Cron)
│   ├── judge/engine.js         # Hàng đợi chấm bài tuần tự (isolate / prlimit / file I/O)
│   ├── middleware/auth.js      # Bảo vệ JWT 7 ngày & phân quyền 401/403
│   ├── routes/                 # auth.js, oj.js, admin.js
│   ├── services/               # notifier.js (Zalo Bot), scheduler.js (Cron & Backup)
│   └── seed/                   # 16 chuyên đề lý thuyết + 136 bài tập + generator sinh test
├── frontend/                   # Mã nguồn React + Vite + TailwindCSS + Monaco Editor
├── dist/                       # Bản build giao diện tĩnh sẵn sàng chạy ngay
├── data/                       # Chứa file phongdien_oj.db và 1.630 file test .in/.out
├── backups/                    # Chứa 14 bản sao lưu SQLite tự động hàng ngày
├── deploy.sh                   # Script tự cài đặt từ A–Z trên Ubuntu (Swap 2GB + systemd)
├── Dockerfile & docker-compose.yml
├── Caddyfile                   # Cấu hình HTTPS tự động với Caddy
└── .env.example                # Mẫu cấu hình biến môi trường
```

---

## 🚀 Cách 1: Chạy trực tiếp trên máy tính cá nhân (Windows / macOS / Linux)

Yêu cầu: **Node.js ≥ 22.5**, **Python 3**, và **`g++` (MinGW/GCC)** để chấm C++17.

```bash
# 1. Tạo file .env từ mẫu (nếu chưa có)
cp .env.example .env
# Mở file .env điền ZALO_BOT_TOKEN và TEACHER_ZALO_CHAT_ID

# 2. Cài thư viện backend & nạp dữ liệu kho đề
npm install
npm run seed

# 3. Khởi động server (giao diện đã build sẵn trong dist/)
npm start
```

Mở trình duyệt tại: **http://localhost:3000**
- **Tài khoản Giáo viên Admin mặc định**: đọc từ `ADMIN_USERNAME` / `ADMIN_PASSWORD` trong `.env` (mặc định `admin` / `PhongDien@2026`, hệ thống sẽ yêu cầu đổi mật khẩu ngay lần đăng nhập đầu).
- **3 Tài khoản Học sinh đội tuyển tạo sẵn** (hoặc Admin tạo mới / đổi mật khẩu trong mục *Quản lý Học sinh*):
  - `hs_minh` / `PhongDien1` (Nguyễn Hoàng Minh)
  - `hs_linh` / `PhongDien2` (Trần Khánh Linh)
  - `hs_nam` / `PhongDien3` (Lê Văn Nam)

*(Nếu muốn sửa đổi giao diện React, chạy `npm run build` để cập nhật lại thư mục `dist/`).*

---

## ☁️ Cách 2: Đẩy `web-thi-tin.zip` lên Server Miễn Phí (Oracle Cloud / Google Cloud)

### 2.1. Tạo máy ảo Ubuntu miễn phí trọn đời
1. **Oracle Cloud Always Free (Khuyến nghị số 1)**:
   - Chọn hệ điều hành **Ubuntu 22.04 hoặc 24.04 LTS**.
   - Cấu hình **VM.Standard.E2.1.Micro** (AMD x86, 1 OCPU, 1GB RAM) **hoặc** **VM.Standard.A1.Flex** (ARM Ampere, lên tới 4 OCPU / 24GB RAM miễn phí). Code và `deploy.sh` tương thích 100% cả **x86_64** và **ARM64**!
2. **Google Cloud Free Tier**:
   - Tạo máy **e2-micro** (1GB RAM, vùng `us-west1` / `us-central1` / `us-east1`), ổ cứng Standard Persistent Disk 30GB, Ubuntu 24.04 LTS.
3. **Hoặc tận dụng Laptop / Mini-PC cũ ở nhà cài Ubuntu / Windows** kết hợp Cloudflare Tunnel (không cần IP tĩnh, không cần mở port modem).

### 2.2. Upload `web-thi-tin.zip` và chạy 1 lệnh `deploy.sh`

Từ máy tính của bạn, đẩy file `web-thi-tin.zip` lên server:
```bash
scp web-thi-tin.zip ubuntu@<IP_SERVER>:/home/ubuntu/
```

SSH vào server và chạy:
```bash
sudo apt update && sudo apt install -y unzip
mkdir -p /opt/web-thi-tin
sudo unzip ~/web-thi-tin.zip -d /opt/web-thi-tin
cd /opt/web-thi-tin

# Mở file .env điền ZALO_BOT_TOKEN, TEACHER_ZALO_CHAT_ID và mật khẩu ADMIN_PASSWORD:
sudo cp .env.example .env
sudo nano .env

# Chạy script tự động cài Swap 2GB + g++/python3/fpc/isolate + Seed 136 bài + Systemd:
sudo bash deploy.sh
```
Sau khi chạy xong, dịch vụ `phongdien-oj` sẽ tự động chạy nền và **tự khởi động lại mỗi khi máy chủ reboot**.

---

## 🌐 Hai cách đưa Web ra Internet có HTTPS miễn phí

### Phương án A (Khuyến nghị): Cloudflare Tunnel — Miễn phí, không cần mở Port, có sẵn HTTPS
Phù hợp cho cả **Oracle Cloud, Google Cloud và máy tính đặt ở nhà/trường học** sau NAT nhà mạng:

1. Đăng ký tài khoản miễn phí tại [dash.cloudflare.com](https://dash.cloudflare.com) và thêm 1 tên miền (hoặc dùng tên miền giá rẻ `.id.vn` / `.edu.vn`).
2. Vào **Zero Trust** → **Networks** → **Tunnels** → bấm **Create a tunnel** → chọn **Cloudflared** → đặt tên `phongdien-oj`.
3. Chọn hệ điều hành **Debian/Ubuntu** (64-bit x86 hoặc ARM64 tùy máy) rồi copy dòng lệnh `sudo cloudflared service install <TOKEN>` chạy trên server.
4. Ở bước **Public Hostname**:
   - **Subdomain**: `oj` (ví dụ `oj.tenmiencuaban.id.vn`)
   - **Service Type**: `HTTP`
   - **URL**: `localhost:3000`
5. Lưu lại và cập nhật `PUBLIC_URL=https://oj.tenmiencuaban.id.vn` trong `/opt/web-thi-tin/.env` rồi chạy `sudo systemctl restart phongdien-oj`.

*(Mẹo thử nhanh không cần tên miền riêng: cài `cloudflared` rồi chạy `cloudflared tunnel --url http://localhost:3000` sẽ nhận ngay một link HTTPS `https://xxxx.trycloudflare.com` chạy tức thì!)*

### Phương án B: Dùng Caddy tự cấp chứng chỉ SSL HTTPS (khi có IP Public + Tên miền)
1. Mở port `80` và `443` trên Firewall / Security List của VPS và trỏ bản ghi DNS `A` của tên miền về IP Public của VPS.
2. Cài đặt Caddy trên Ubuntu:
   ```bash
   sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
   sudo apt update && sudo apt install -y caddy
   ```
3. Sửa tên miền trong file `Caddyfile` đính kèm rồi chép vào `/etc/caddy/Caddyfile`:
   ```bash
   sudo cp /opt/web-thi-tin/Caddyfile /etc/caddy/Caddyfile
   sudo systemctl reload caddy
   ```
   Caddy sẽ tự động xin chứng chỉ Let's Encrypt HTTPS và gia hạn trọn đời.

---

## 🤖 Hướng dẫn Giáo viên tự đăng ký Bot Zalo & Thêm Bot vào Nhóm

1. **Thiết lập mã bí mật `TEACHER_JOIN_CODE`**:
   - Khai báo `TEACHER_JOIN_CODE=...` (tối thiểu 6 ký tự) trong `.env`, hoặc đăng nhập trang **Quản trị Giáo viên** → mục **Zalo / Người nhận báo cáo** để xem và đổi mã trực tiếp trên web (giá trị lưu trong Database được ưu tiên hơn `.env`; đổi mã mới không ảnh hưởng những thầy/cô đã đăng ký trước đó).
2. **Cách 1 — Giáo viên tự đăng ký cá nhân (Chat riêng)**:
   - Mở Zalo tìm bot **"Bot Tin Học Thpt phong điền"** và nhắn:
     ```text
     /dangky <mã_bí_mật> <Họ và tên>
     ```
   - Bot xác nhận ngay và đồng thời báo cho Admin biết có giáo viên mới đăng ký. Khi muốn tạm ngừng nhận báo cáo, nhắn `/huy`.
3. **Cách 2 — Đăng ký cả Nhóm Zalo Giáo viên (`can_join_groups = true`)**:
   - Tạo hoặc mở nhóm Zalo giáo viên bồi dưỡng → bấm **Thêm thành viên** → thêm **"Bot Tin Học Thpt phong điền"** vào nhóm.
   - Một thầy/cô trong nhóm nhắn:
     ```text
     /dangkynhom <mã_bí_mật>
     ```
   - Bot trả lời `✅ Nhóm đã được đăng ký nhận báo cáo`. Từ đó báo cáo `22:00` hằng ngày và Chủ nhật hằng tuần sẽ gửi thẳng vào nhóm, mọi thành viên trong nhóm đều gọi được `/homnay`, `/homqua`, `/tuan`, `/hs <tên>`, `/ds`, `/help`. Các tin trò chuyện bình thường không bắt đầu bằng `/` sẽ được bot tự động bỏ qua. Muốn ngừng gửi vào nhóm, nhắn `/huynhom`.

---

## 🔄 Cập nhật phiên bản mới trên Server đang chạy (KHÔNG mất dữ liệu cũ)

Khi đã có server đang chạy ở `/opt/web-thi-tin` và muốn nâng cấp bản `web-thi-tin.zip` mới mà giữ nguyên toàn bộ tài khoản học sinh, lịch sử nộp bài, đề bài và cấu hình `.env`:

```bash
# 1. Đẩy file web-thi-tin.zip mới lên server:
scp web-thi-tin.zip ubuntu@<IP_SERVER>:/home/ubuntu/

# 2. SSH vào server, sao lưu SQLite an toàn trước khi cập nhật:
sudo mkdir -p /opt/web-thi-tin/backups
sudo cp /opt/web-thi-tin/data/phongdien_oj.db "/opt/web-thi-tin/backups/pre_update_$(date +%F_%H%M%S).db"

# 3. Giải nén đè code & giao diện mới (file .env và thư mục data/ không nằm trong zip nên được giữ nguyên 100%):
sudo unzip -o ~/web-thi-tin.zip -d /opt/web-thi-tin

# 4. (Tùy chọn) Thêm dòng TEACHER_JOIN_CODE vào .env nếu chưa có:
grep -q "^TEACHER_JOIN_CODE=" /opt/web-thi-tin/.env || echo "TEACHER_JOIN_CODE=PHONGDIEN2026" | sudo tee -a /opt/web-thi-tin/.env

# 5. Chạy migration cập nhật bảng SQLite và khởi động lại service:
cd /opt/web-thi-tin
sudo npm install --omit=dev --no-audit --no-fund
sudo npm run migrate
sudo systemctl restart phongdien-oj
```

---

## 📦 Định dạng chuẩn khi Import Đề bằng file `.zip` trên trang Quản trị

Giáo viên có thể nén 1 hoặc nhiều thư mục bài tập vào 1 file `.zip` theo cấu trúc:
```text
de-bo-sung.zip
├── BAI_01/
│   ├── config.json
│   ├── problem.md
│   ├── solution.cpp
│   └── tests/
│       ├── 1.in
│       ├── 1.out
│       ├── 2.in
│       └── 2.out
└── BAI_02/
    └── ...
```
Mẫu `config.json`:
```json
{
  "code": "HSGHUE26_1",
  "title": "Số nguyên tố đối xứng",
  "topic_slug": "so-hoc",
  "difficulty": 3,
  "time_limit_ms": 1000,
  "memory_limit_mb": 256,
  "io_mode": "file",
  "input_file": "NTDS.INP",
  "output_file": "NTDS.OUT",
  "source_name": "Đề HSG Tỉnh Thừa Thiên Huế 2026",
  "source_url": "",
  "week": 2,
  "is_required": true
}
```
