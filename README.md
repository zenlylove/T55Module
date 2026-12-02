# T55Module

Trang chọn module, kế hoạch và theo dõi tiến độ cho đề tài **N1-01A: Pre-label cuboid bằng model 3D pretrained** (đội A-055).

- Trang tĩnh (HTML/CSS/JS thuần), không cần build và không cần server.
- Lựa chọn và tiến độ lưu dưới dạng **GitHub Issue** trong repo đội [`AI20K-Build-Phase-Cohort-5/A-055`](https://github.com/AI20K-Build-Phase-Cohort-5/A-055).
  - `[Chọn module] …`: phiếu chọn của từng người. Trang đọc phần JSON ẩn trong phiếu.
  - `[M2.1] …`: task. Tiến độ tính theo số ô DoD đã tick và issue đã đóng.
- Muốn sửa nội dung (module, task, hạn, thành viên) thì chỉ cần sửa `data.js`.

## Chạy thử trên máy
```bash
python3 -m http.server 8000   # mở http://localhost:8000
```

## Deploy lên Vercel (miễn phí)
1. Push repo này lên GitHub (`T55Module`).
2. Vào https://vercel.com/new, chọn **Import** repo `T55Module`.
3. Framework Preset: **Other**. Để trống Build Command và Output Directory, rồi bấm **Deploy**.
4. Từ đó mỗi lần `git push` lên `main`, Vercel tự deploy lại.
