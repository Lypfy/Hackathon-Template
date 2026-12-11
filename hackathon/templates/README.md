# Hackathon starters

Hai template có thể chạy riêng hoặc kết hợp:

| Thư mục | Stack | Demo có sẵn |
| --- | --- | --- |
| `web` | Next.js trên Render/Vercel, TypeScript, Tailwind CSS, Microsoft Entra ID, SQL Server/Azure SQL Database, Azure Blob Storage | Đăng nhập Microsoft, CRUD công việc, upload và tải file riêng tư |
| `ai-data` | Python, FastAPI, pandas, OpenAI SDK | Thống kê CSV, gọi AI API, kiểm thử API |

Bắt đầu theo README trong từng thư mục. Trang `/ai` của template web gọi backend Python qua Next.js; khóa AI chỉ nằm ở backend.

Để tái sử dụng, copy thư mục template vào dự án mới. Nếu chỉ copy một template, copy cả `.gitignore` ở đây. Không commit `.env`, `.env.local`, `.venv` hoặc `node_modules`.
