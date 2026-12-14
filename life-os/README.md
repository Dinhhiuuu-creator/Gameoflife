# Life OS — Hệ điều hành cuộc đời

Hệ sinh thái web RPG cá nhân gồm **1 Lõi luật chơi trung tâm (Core Engine)** và **3 phân hệ đường dẫn chuyên biệt** kết nối chung một cơ sở dữ liệu (`localStorage` + Xuất/Nhập JSON).

## Cấu trúc đường dẫn (Routes)

1. **`/` (`index.html`) — Dashboard Tổng quan ("Bảng trạng thái nhân vật")**:
   - **Character Arc (Seasons)**: Chia cuộc đời thành các giai đoạn (Sinh viên năm cuối, Kỹ sư trẻ, Khởi nghiệp...) với bộ chỉ số mục tiêu & danh hiệu riêng.
   - **Hệ quy chiếu "Bản thân ngày hôm qua"**: Đối chiếu thời gian tập trung, sức khỏe, kết nối và số nhiệm vụ hôm nay so với hôm qua.
   - **Nhật ký Phản hồi Tức thì (Instant Feedback)** & **Xuất/Nhập JSON**.
2. **`/quest-hub` (`quest-hub/index.html`) — Quest Hub (Trò chơi Ngắn & Dài hạn)**:
   - **Daily/Weekly Quests**: Bắt buộc đủ 3 thông số (*Thời lượng giới hạn*, *Mục tiêu cụ thể*, *Mục đích*) kèm **bộ đếm ngược thời gian thực**.
   - **Main Campaigns**: Mục tiêu dài hạn (6 tháng – vài năm) nhận % tiến độ từ mỗi Quest ngắn hạn.
   - **Mô phỏng Lựa chọn & Hậu quả (Decision-Consequence Engine)**.
   - **Cửa hàng Phần thưởng (Guilt-Free Reward Store)** với luật bất di bất dịch: *Không gây hại cho bản thân và người khác*.
3. **`/bio-tracker` (`bio-tracker/index.html`) — Web Đo lường Sức khỏe (3D Bio Tracker)**:
   - **Mô hình cơ thể người 3D (Three.js)** hỗ trợ xoay, zoom và **raycasting** bấm trực tiếp từng vùng cơ thể.
   - **Cảnh báo trực quan**: Tự động đổi màu **Cam** hoặc **Đỏ** kèm ghi chú tình trạng ốm đau & cách phục hồi.
   - **Cân nặng, Chiều cao, BMI, Biểu đồ theo dõi** & **Thanh đo mức độ căng thẳng tâm trí**.
4. **`/social-graph` (`social-graph/index.html`) — Web Sơ đồ Mối quan hệ (Social Graph)**:
   - **Cấu trúc mạng lưới**: Bạn ở trung tâm, 4 cụm (*Gia đình, Bạn bè, Người yêu, Người lạ/Xã giao*).
   - **Đường kết nối 3 màu**: Xanh (tin cậy), Vàng (xã giao), Đỏ (độc hại, cần giữ ranh giới).
   - **Thẻ thông tin chi tiết**: Tính cách, lưu ý giao tiếp, lịch sử tương tác.

## Cách đưa lên GitHub & chạy miễn phí với GitHub Pages

1. Tạo một repository mới trên GitHub (ví dụ `life-os`).
2. Chạy các lệnh sau trong thư mục dự án:
   ```bash
   git add .
   git commit -m "Initial Life OS web app"
   git branch -M main
   git remote add origin https://github.com/<USERNAME>/<REPO>.git
   git push -u origin main
   ```
3. Vào **Settings → Pages** trên GitHub, chọn **Deploy from a branch** → `main` → `/ (root)` → **Save**.
4. Mở ngay trang web tại `https://<USERNAME>.github.io/<REPO>/`.
