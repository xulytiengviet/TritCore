# TritCore — CVNSS4.0 Multi-Precision Research Core

**Long Ngo** phát triển · Academic research only · Không sử dụng thương mại

Một lõi biểu diễn tiếng Việt khả nghịch và phép chiếu tham chiếu trực tiếp từ
Base27/Trit đến vùng tính toán. Năm profile: TRIT, INT4, INT8, FP16, FP32.
Phiên bản 0.1.0 — research reference, không phải BitNet native backend.

## Chạy

Node.js 22+, không dependency runtime.

    npm test
    npm run benchmark
    npm run integration -- /path/to/authorized/converter.cjs <sha256>

Converter audit-safe 5.0.0 do người có quyền cung cấp cục bộ; không nhúng,
không tự tải. Dùng SHA-256 đã xác minh từ nguồn tin cậy. Test core dùng fixture
tổng hợp, không phải kết quả đo trên corpus tiếng Việt.

## Kiến trúc

    CQN -> authorized CVNSS4.0 adapter -> Base27 + sparse recovery
        -> TABI-R1 feature projection -> packed weights
        -> TRIT / INT4 / INT8 / FP16 / FP32 reference dot
        -> future BitNet / TriNet / Student adapters

- Base27 tương thích quy ước a-z + space, 5 ký hiệu/3 byte big-endian của B27 RC3.
- Mã nhập nhằng lưu chỉ số ứng viên theo thứ tự UTF-16 ổn định; văn bản không
  hỗ trợ lưu raw nguyên vẹn. Không dự đoán âm tiết. Raw không được đưa vào projection.
- Phép chiếu đọc trit từ packed code, không dựng lại văn bản gốc; bản tham chiếu
  vẫn dùng một chuỗi mã ASCII ngắn để tra ứng viên. Không phải kernel SIMD.
- Tất cả profile dùng tích lũy số JavaScript; precision là định dạng trọng số,
  không phải tuyên bố toàn mạng thực thi ở độ chính xác tương ứng.
- Bảo vệ artifact bằng AES-256-GCM + Ed25519; không ngăn sao chép khi khóa/trọng số
  nằm trên máy người dùng, không chứng minh quyền sử dụng hay sáng chế.

Xem [TABI](docs/TABI.md), [upstream](THIRD_PARTY.md), [license](LICENSE).
CVNSS4.0 gốc: Kiều Trường Lâm và Trần Tư Bình. Long Ngo phát triển TritCore.
Không có tuyên bố bằng độc quyền đã cấp hoặc bắt buộc LLM dùng TritCore.
