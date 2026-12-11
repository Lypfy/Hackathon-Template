# Hackathon Web Starter

Next.js, TypeScript và Tailwind CSS. Deploy Next.js như một ứng dụng Node.js trên **Render Web Service** hoặc **Vercel**, lưu công việc trong **SQL Server / Azure SQL Database**, đăng nhập Microsoft qua **NextAuth và Entra ID**, lưu file riêng trong **Azure Blob Storage**.

| Thư mục | Công dụng |
| --- | --- |
| `app/api/` | API đăng nhập, phiên, công việc, file và proxy Python |
| `features/`, `components/` | Giao diện và thành phần dùng chung |
| `server/` | Xác thực, kết nối SQL Server, Blob Storage và Python |
| `azure/schema.sql` | Schema T-SQL dùng được trên SQL Server và Azure SQL Database |

## Chạy local với SQL Server của nhóm

Cần Node.js 22+ và quyền truy cập SQL Server qua TCP bằng tài khoản **SQL Server Authentication**. Kết nối bằng SSMS, chọn đúng database của dự án và chạy [`azure/schema.sql`](azure/schema.sql) một lần. Script sẽ giữ bảng `dbo.tasks` nếu bảng đã tồn tại. Nếu dùng SQL Server Express, kiểm tra TCP/IP đã bật trong SQL Server Configuration Manager và dùng cổng TCP của instance trong `DB_PORT`. `DB_SERVER` là hostname/IP, còn cổng đặt riêng.

Trong PowerShell ở thư mục `hackathon/templates/web`:

```powershell
npm.cmd ci
if (-not (Test-Path .env) -and -not (Test-Path .env.local)) {
  Copy-Item .env.example .env.local
}
npm.cmd run dev
```

Nếu đã có `.env` với `DB_SERVER`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD`, `DB_PORT`, Next.js tự đọc file đó. Giá trị trùng tên trong `.env.local` được ưu tiên. Mở http://localhost:3000. Mặc định `next dev` dùng tài khoản thử local. Nếu SQL Server nội bộ bạn tin cậy dùng chứng chỉ tự ký, có thể đặt `DB_TRUST_SERVER_CERTIFICATE=true` **chỉ trên máy phát triển**. Khi deploy, kết nối luôn xác minh chứng chỉ qua TLS.

**Upload local** có thể dùng Azurite đã cài sẵn, hoặc chạy `docker compose up -d` để bật **chỉ Azurite**. Đặt `AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true` trong `.env.local`, khởi động lại Next.js và tạo container `uploads` khi emulator đang chạy:

```powershell
node -e "require('@azure/storage-blob').BlobServiceClient.fromConnectionString('UseDevelopmentStorage=true').getContainerClient('uploads').createIfNotExists().catch(error => { console.error(error.message); process.exitCode = 1 })"
```

Thử tạo, hoàn thành, tải lại và xóa công việc. Upload một file dưới 4 MB, sau đó bấm link tải xuống. Nếu chỉ thử công việc bằng SQL Server đã cài, bạn không cần Docker.

Trang `/ai` dùng [backend Python](../ai-data/README.md). Dùng `sample.csv` để thử phân tích mà không cần OpenAI key. Khi deploy, đặt `AI_API_URL` nếu nhóm triển khai backend riêng và giới hạn truy cập backend trước khi mở chức năng AI trên Internet.

## Thiết lập tài nguyên Azure cho nhóm

1. **Resource group và quyền.** Trưởng nhóm tạo resource group, phân quyền Reader cho người cần xem và Contributor ở phạm vi resource group cho người cấu hình tài nguyên. Người ngoài tenant cần được mời làm guest. Mỗi thành viên dùng tài khoản riêng. [Azure RBAC](https://learn.microsoft.com/en-us/azure/role-based-access-control/role-assignments-portal)
2. **Azure SQL Database.** Tạo SQL Database, chạy `azure/schema.sql` trong database đó, rồi tạo người dùng riêng cho ứng dụng với quyền CRUD trên `dbo.tasks`. Ví dụ dưới dùng SQL user chứa trong database; chạy bằng tài khoản quản trị và thay mật khẩu mẫu. Trong **Networking** của logical server, nếu dùng public endpoint, chỉ cho phép các IP đi ra của host và IP quản trị cần thiết. [Azure SQL firewall](https://learn.microsoft.com/en-us/azure/azure-sql/database/firewall-configure)
3. **Microsoft Entra để đăng nhập.** Tạo App Registration **single tenant** (tài khoản trong directory của đội). Thêm redirect URI loại **Web** là `https://TEN-MIEN-THAT/api/auth/callback/azure-ad`. Thêm `http://localhost:3000/api/auth/callback/azure-ad` nếu muốn thử Entra local. Tạo client secret, lấy **giá trị** secret, Client ID và Tenant ID. Nếu chỉ cho đội hoặc giám khảo được chỉ định đăng nhập, bật **Assignment required** trong Enterprise Applications rồi gán người dùng phù hợp. [Cấu hình NextAuth Entra](https://next-auth.js.org/providers/azure-ad)
4. **Blob Storage.** Tạo Storage Account và container riêng tư `uploads`. Tạo một App Registration/service principal riêng cho backend lưu file, tạo client secret và gán **Storage Blob Data Contributor** tại phạm vi container. Đưa thông tin service principal vào các biến `AZURE_STORAGE_*` bên dưới. [Cấp quyền Blob cho service principal](https://learn.microsoft.com/en-us/azure/storage/blobs/authorize-access-azure-active-directory)

```sql
CREATE USER hackathon_app WITH PASSWORD = '<mat-khau-manh-cua-app>';
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.tasks TO hackathon_app;
```

## Deploy lên Render hoặc Vercel

- **Render:** Tạo **Web Service** từ repo, đặt Root Directory thành `hackathon/templates/web` nếu repo có cấu trúc như workspace này. Build command `npm ci && npm run build`, start command `npm start`. Chọn Node.js 22+ và dùng domain HTTPS của service cho Entra callback. Lấy dải Outbound IP của service để cấu hình firewall Azure SQL. [Render outbound IPs](https://render.com/docs/outbound-ip-addresses)
- **Vercel:** Import repo, chọn framework **Next.js**, chọn cùng Root Directory và dùng một domain ổn định cho đăng nhập. Nếu firewall Azure SQL cần IP cố định, đặt Vercel Static IPs trên gói hỗ trợ rồi thêm các IP đó vào Azure SQL firewall. Ưu tiên một vùng chạy Functions gần Azure SQL Database. Nếu chưa có đường outbound phù hợp với firewall, chọn Render. Upload qua API được giới hạn ở 4 MB để nằm trong giới hạn request tiêu chuẩn của Vercel. [Static IPs](https://vercel.com/i/egress-filtering), [giới hạn Functions](https://vercel.com/docs/functions/limitations)

Trong bảng biến môi trường của host, khai báo:

| Biến | Giá trị deploy |
| --- | --- |
| `DB_SERVER`, `DB_PORT` | `<server>.database.windows.net`, `1433` |
| `DB_DATABASE`, `DB_USER`, `DB_PASSWORD` | Database và SQL user riêng của ứng dụng |
| `AUTH_MODE` | `entra` |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | URL HTTPS thật của app và secret ngẫu nhiên riêng, tạo bằng lệnh bên dưới |
| `ENTRA_TENANT_ID`, `ENTRA_CLIENT_ID`, `ENTRA_CLIENT_SECRET` | App Registration dùng cho đăng nhập Microsoft |
| `AZURE_STORAGE_ACCOUNT`, `AZURE_STORAGE_CONTAINER` | Tên Storage Account và `uploads` |
| `AZURE_STORAGE_TENANT_ID`, `AZURE_STORAGE_CLIENT_ID`, `AZURE_STORAGE_CLIENT_SECRET` | Thông tin service principal có quyền trên Blob |
| `AI_API_URL` | URL backend Python nếu dùng AI/CSV |

```powershell
node -p "require('node:crypto').randomBytes(32).toString('base64url')"
```

Commit `.env.example`, giữ `.env` và `.env.local` trên máy. Đưa secret production vào phần cấu hình môi trường của host. Thành viên làm trên branch riêng, mở pull request vào `main` và chạy `npm run typecheck`, `npm run build` trước khi merge. Khi chuẩn bị demo, thử hai tài khoản để xác nhận mỗi tài khoản chỉ thấy công việc và tải được file của mình.
