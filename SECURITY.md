# Chính sách Bảo mật & An toàn Thông tin (Security Policy)

## 1. Kiến trúc Không Backend — Không Thu thập Dữ liệu
- **ChemSafetyLab** là ứng dụng web tĩnh (Static PWA) chạy 100% trên trình duyệt của người dùng.
- Dự án **không sử dụng API key bí mật**, không có cơ sở dữ liệu người dùng và không gửi dữ liệu thao tác về bất kỳ máy chủ bên thứ ba nào (chỉ lưu tùy chọn ngôn ngữ và giao diện sáng/tối trong `localStorage` cục bộ).

## 2. Quy tắc Bảo vệ Kho Mã nguồn
- Tuyệt đối không commit các file môi trường chứa khóa bí mật (`.env`, `.env.*`, `*.pem`, `*.key`, `credentials.*`) — toàn bộ các định dạng này đã được chặn sẵn trong `.gitignore`.
- GitHub Actions workflow (`.github/workflows/deploy.yml`) sử dụng quyền tối thiểu (`contents: read`, `pages: write`, `id-token: write`) thông qua OIDC chính thức của GitHub Pages, không lưu Personal Access Token tĩnh.

## 3. Báo cáo Lỗ hổng Bảo mật hoặc Rủi ro Nội dung An toàn Hóa chất
- Nếu phát hiện lỗ hổng bảo mật mã nguồn hoặc sai lệch nghiêm trọng về thông tin an toàn hóa chất, vui lòng mở Issue với nhãn `safety` hoặc sử dụng tính năng **Report a vulnerability** trong tab **Security** của kho GitHub này.
