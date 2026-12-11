# TritCore — CVNSS4.0 Multi-Precision Research Core

**Long Ngo** phát triển · Academic research only · Không sử dụng thương mại

Một lõi biểu diễn tiếng Việt khả nghịch và phép chiếu tham chiếu trực tiếp từ
Base27/Trit đến vùng tính toán. Năm profile: TRIT, INT4, INT8, FP16, FP32.
Phiên bản 1.0.0 — Research Edition; C++ scalar native, chưa có BitNet native backend.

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

## v1.0 Research Edition

- TCB1: định dạng nhị phân TABI, hash profile và payload, metadata thưa.
- TCW1: gói trọng số năm profile, kiểm tra định dạng và toàn vẹn.
- C++17 C ABI, phép chiếu trực tiếp trên packed Base27; đối chiếu JS/native.
- SDK: require('./src/sdk.cjs'); CLI: node cli.cjs version.
- Native: npm run native (CMake + C++17 compiler).
- CLI encode/restore: node cli.cjs encode|restore converter.cjs sha256 input output.
- BitNet baseline: node cli.cjs bitnet-baseline /local/BitNet /local/model.gguf "Tôi yêu tiếng Việt". Cần BitNet cài sẵn và quyền dùng model; cầu nối chạy Unicode gốc, không phải native TABI integration.
- [ABI v1](docs/ABI-V1.md) · [Release gates](docs/RELEASE-GATES.md).

## LLS research SDK

TCM1 signed encrypted model package, Python ctypes C ABI, deterministic five-profile word-classification experiment and explicit dataset rights gate. See [LLS research](docs/LLS-RESEARCH.md). No generative checkpoint included.

### Release scope
Research v1.0 is the tested scalar reference SDK, not a production LLM or BitNet native integration. See [evidence](docs/EVIDENCE.md). Python reference rows now match native projection width directly.
