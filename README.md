# Lịch Gia Đình

Web app (PWA) xếp lịch sinh hoạt hằng ngày cho **Bố – Mẹ – Bé**: nhắc việc, đánh dấu hoàn thành, theo dõi uống nước và "ngày bình tĩnh", ngày đặc biệt theo âm/dương lịch, hành trình gia đình. Sửa lịch trực tiếp trên web, đồng bộ cho cả nhà qua một repo GitHub **riêng tư**.

## Cách bảo vệ dữ liệu

| Repo | Chế độ | Nội dung |
|---|---|---|
| `lich-gia-dinh` (repo này) | Công khai | Chỉ mã nguồn app + lịch mẫu chung chung |
| `lich-gia-dinh-data` | **Riêng tư** | `data.json`: lịch thật, ngày đặc biệt, dấu ✓ của cả nhà |

Ai mở link app mà không có chìa khoá thì chỉ thấy lịch mẫu, không thấy dữ liệu của gia đình.

## Kết nối đồng bộ (làm 1 lần)

1. Tạo chìa khoá: https://github.com/settings/personal-access-tokens/new
   - Token name: `lich-gia-dinh`, Expiration: chọn dài nhất
   - Repository access: **Only select repositories** → chọn `lich-gia-dinh-data`
   - Permissions → Repository permissions → **Contents: Read and write**
   - Generate → copy chuỗi `github_pat_...`
2. Trên điện thoại của bố: mở app → ⚙️ Cài đặt → **Đồng bộ gia đình** → dán chìa khoá → Kết nối.
3. Bấm **Copy link cài cho vợ / iPad của bé** → gửi riêng qua Zalo. Người nhà chỉ cần bấm link đó, chọn hồ sơ của mình (Mẹ / Bé).

Biểu tượng trên đầu trang: ☁️ đã đồng bộ · ⬆️ chờ đẩy lên · ⏳ đang đồng bộ · ⚠️ lỗi (xem trong Cài đặt).
Mất mạng vẫn dùng bình thường, có mạng lại thì app tự đồng bộ. Hai người sửa cùng lúc thì app gộp thay đổi của cả hai.

> Chìa khoá chỉ có quyền với đúng repo dữ liệu. Nếu lỡ lộ link cài đặt: vào trang token trên GitHub → Revoke, tạo chìa khoá mới.

## Cài lên màn hình điện thoại

- **iPhone/iPad (Safari):** Chia sẻ → *Thêm vào MH chính*. Mở app từ màn hình chính → Cài đặt → *Bật thông báo*.
- **Android (Chrome):** menu ⋮ → *Cài đặt ứng dụng*.

Web chỉ nhắc được khi app đang mở hoặc chạy nền. Muốn được nhắc chắc chắn: Cài đặt → **Tải file .ics** → nhập vào Google Calendar.

## Chạy thử trên máy tính

```
npx serve .
```

## Cấu trúc

| File | Nội dung |
|---|---|
| `data.js` | Nhóm việc, loại ngày đặc biệt, lịch mẫu |
| `app.js` | Giao diện, nhắc việc, xuất .ics, sao lưu |
| `sync.js` | Đồng bộ với repo riêng tư (gộp 3 chiều khi cùng sửa) |
| `events.js` | Tab Kỷ niệm: sinh nhật, ngày cưới, giỗ, lễ Tết, hành trình gia đình |
| `lunar.js` | Chuyển đổi âm lịch ↔ dương lịch (múi giờ Việt Nam) |
| `review.js` | Tab Tổng kết tuần/tháng/năm, phần thưởng |
| `kid.js` | Chế độ hình ảnh cho bé: thẻ hình, sao, đổi quà |
| `kitchen.js` | Thực đơn tuần, món ăn của nhà mình, danh sách đi chợ |
| `extras.js` | Nhật ký đau lưng, quỹ du lịch, album kỷ niệm |
| `tips.js` | Tab Mẹo |
| `style.css` | Giao diện sáng/tối |
| `sw.js`, `manifest.webmanifest` | Chạy offline, cài như app |
