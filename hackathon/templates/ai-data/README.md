# AI / Data starter

Python 3.11+; khuyến nghị 3.12 hoặc mới hơn. CSV chạy độc lập, không cần API key. AI cần tài khoản API có hạn mức và quyền truy cập model đã chọn.

## Chạy local

Trong thư mục `ai-data`, dùng PowerShell:

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Điền OPENAI_API_KEY; đổi OPENAI_MODEL theo model tài khoản được phép dùng.
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

macOS/Linux dùng `python3 -m venv .venv`, thay `.venv\Scripts\python.exe` bằng `.venv/bin/python` và dùng `cp .env.example .env`.

Mở http://127.0.0.1:8000/docs để thử trực tiếp:

- `GET /health`: kiểm tra backend.
- `POST /analyze`: upload `sample.csv` ở trường multipart `file`; trả số dòng, cột, giá trị thiếu và thống kê cột số. File UTF-8, dấu phẩy phân cách, tối đa 2 MB.
- `POST /generate`: JSON `{"prompt":"Gợi ý 3 ý tưởng hackathon giáo dục"}`; trả `{"text":"..."}`. Thiếu key trả 503; lỗi nhà cung cấp trả 502.

CSV được xử lý bằng pandas trong bộ nhớ, không gửi sang AI và không lưu lâu dài. API AI gửi nội dung prompt đến nhà cung cấp. Tài liệu SDK: https://developers.openai.com/api/reference/python

## Kết nối web

Chạy template `../web` bằng `npm.cmd run dev` ở terminal khác, đặt `AUTH_MODE=local` và `AI_API_URL=http://127.0.0.1:8000` trong `web/.env.local`, rồi mở http://localhost:3000/ai. Browser gọi Next.js, Next.js chuyển tiếp đến Python nên không cần bật CORS. Khi web deploy trên Render hoặc Vercel, API proxy yêu cầu đăng nhập Microsoft Entra. Xem [hướng dẫn triển khai template web](../web/README.md).

## Kiểm thử

```powershell
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Tests mock nhà cung cấp AI, không gọi API trả phí.

## Deploy

Chạy trên host hỗ trợ Python, cài `requirements.txt`, cấu hình biến môi trường rồi dùng `uvicorn app.main:app --host 0.0.0.0 --port <PORT>` với port của host. Thay `AI_API_URL` ở web bằng URL backend và redeploy web. Không dùng `--reload` khi deploy.

Đây là demo local: `/generate` và proxy web chưa có xác thực/rate limit. Trước khi mở public với key trả phí, thêm kiểm tra phiên người dùng, giới hạn tần suất/chi phí ở cả proxy và backend; backend phải từ chối truy cập trực tiếp không được phép.
