# Hackathon Web Starter trên Microsoft Azure

Next.js + TypeScript + Tailwind CSS. Trên Azure, **App Service** chạy Next.js, **Microsoft Entra ID** xử lý đăng nhập, **Azure Database for PostgreSQL** lưu công việc và **Azure Blob Storage** lưu file riêng tư. Next.js kiểm tra danh tính và quyền sở hữu trước khi đọc hoặc ghi dữ liệu.

| Thư mục | Dùng để làm gì |
| --- | --- |
| `app/` | Trang, layout, CSS, API `session`, `tasks`, `files` và `python` |
| `features/`, `components/` | Giao diện theo chức năng và thành phần dùng chung |
| `server/` | Xác thực, kết nối PostgreSQL/Blob và proxy Python |
| `azure/schema.sql` | Tạo bảng và chỉ mục trên PostgreSQL |
| `public/`, `types/` | Tài nguyên tĩnh và kiểu dữ liệu |

## Chạy thử trên máy

Cần Node.js 22 trở lên. Mở PowerShell ở thư mục repo, rồi chạy:

```powershell
cd hackathon/templates/web
npm.cmd ci
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm.cmd run dev
```

Nếu repo bắt đầu từ thư mục `templates/`, dùng `cd web`. Nếu bạn có `.env.local` từ bản Supabase, giữ file cũ để đối chiếu rồi thêm các biến theo `.env.example`. Mở http://localhost:3000. `AUTH_MODE=local` cho một tài khoản thử và chỉ hoạt động với `next dev` ngoài Azure.

Để thử công việc và upload file, cài Docker có Compose. Trong thư mục `web`, chạy:

```powershell
docker compose up -d
docker compose exec -T db pg_isready -U hackathon -d hackathon
Get-Content -Raw azure/schema.sql | docker compose exec -T db psql -v ON_ERROR_STOP=1 -U hackathon -d hackathon
```

Đợi PostgreSQL báo nhận kết nối rồi mới chạy lệnh nạp SQL. Tạo container `uploads` trên Azurite bằng lệnh sau sau khi emulator đã khởi động:

```powershell
node -e "require('@azure/storage-blob').BlobServiceClient.fromConnectionString('UseDevelopmentStorage=true').getContainerClient('uploads').createIfNotExists().catch(error => { console.error(error.message); process.exitCode = 1 })"
```

Compose mở PostgreSQL và Azurite chỉ trên loopback. Sau khi bổ sung env, khởi động lại Next.js. Thử thêm, hoàn thành và xóa công việc, rồi tải lên và tải xuống một file dưới 5 MB.

Trang `/ai` cần backend Python trong [`../ai-data`](../ai-data/README.md). Chạy Python ở terminal riêng. Thử `sample.csv` trước vì không cần OpenAI API key. Nếu triển khai Python lên Azure, cấu hình backend sao cho chỉ web app truy cập được, ví dụ kết nối mạng riêng hoặc App Service Access Restrictions giới hạn theo đường kết nối của web app. Đặt `AI_API_URL` trên web app và `OPENAI_API_KEY` trong môi trường Python. Phần AI là tùy chọn, chưa có giới hạn tần suất; nếu thiếu `AI_API_URL` trên Azure, proxy trả 503.

```powershell
npm.cmd run typecheck
npm.cmd run build
```

## Làm việc chung trên Azure

### 1. Một subscription và một resource group cho đội

Trưởng nhóm chọn subscription của cuộc thi hoặc của đội, tạo resource group, ví dụ `rg-hackathon-dev`. Chọn vùng khả dụng chung cho các tài nguyên. Mỗi thành viên dùng tài khoản riêng. Nếu họ ở tenant khác, mời họ làm guest trong Microsoft Entra ID rồi yêu cầu chấp nhận lời mời và chuyển đúng directory trong Azure Portal.

Tại **Resource group → Access control (IAM) → Add role assignment**, người có quyền phân vai cấp **Reader** cho người cần xem tài nguyên và **Contributor** trong chính resource group cho người cần cấu hình, triển khai. Chỉ người quản trị được giao mới cấp quyền cho người khác. Contributor không tự cấp role và có thể đổi cấu hình tài nguyên, nên chỉ dùng khi cần. Quyền quản lý tài nguyên Azure, quyền vào ứng dụng Entra và quyền đọc/ghi dữ liệu Blob là ba lớp riêng. [Azure RBAC](https://learn.microsoft.com/en-us/azure/role-based-access-control/role-assignments-portal)

### 2. Tạo tài nguyên và cấu hình app

1. Tạo **Linux Web App** chạy Node.js 22, **Azure Database for PostgreSQL Flexible Server**, và **Storage Account** với blob container riêng tư `uploads`.
2. Tạo database `hackathon`, dùng tài khoản quản trị chạy [`azure/schema.sql`](azure/schema.sql) qua `psql` hoặc công cụ SQL có kết nối được. Tạo login riêng `hackathon_app` với mật khẩu riêng và cấp quyền bằng các lệnh dưới. Với demo dùng public networking, chỉ mở firewall cho IP người chạy SQL và các outbound IP của App Service. Nếu đội đã có VNet, có thể dùng kết nối riêng. Kết nối Azure yêu cầu TLS xác minh chứng chỉ. [Azure PostgreSQL TLS](https://learn.microsoft.com/en-us/azure/postgresql/security/security-tls)
3. Trong **Web App → Identity → System assigned**, bật identity. Tại **container uploads → Access Control (IAM)**, cấp **Storage Blob Data Contributor** cho identity của Web App. Việc cấp quyền có thể mất vài phút mới hiệu lực. [Phân quyền Blob](https://learn.microsoft.com/en-us/azure/storage/blobs/assign-azure-role-data-access)
4. Trong **Web App → Authentication → Add identity provider**, chọn **Microsoft**, giới hạn app vào tenant của đội. Chọn **Allow unauthenticated access** để hiện trang chủ và nút đăng nhập. API có dữ liệu tự từ chối yêu cầu chưa đăng nhập. Nếu app chỉ dành cho đội, bật **Assignment required** trong Enterprise Application và gán đúng tài khoản/nhóm được phép. [App Service và Microsoft Entra](https://learn.microsoft.com/en-us/azure/app-service/configure-authentication-provider-aad)
5. Trong **Web App → Environment variables**, nhập các giá trị bên dưới. Khởi động lại app sau khi thay đổi. Dùng HTTPS trên App Service.

```sql
-- Chạy trong database hackathon bằng tài khoản quản trị.
CREATE ROLE hackathon_app LOGIN;
-- Trong psql, đặt mật khẩu tương tác bằng: \password hackathon_app
GRANT CONNECT ON DATABASE hackathon TO hackathon_app;
GRANT USAGE ON SCHEMA public TO hackathon_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO hackathon_app;
```

| Biến | Giá trị trên Azure |
| --- | --- |
| `AUTH_MODE` | `entra` |
| `DATABASE_URL` | `postgresql://hackathon_app:<password>@<server>.postgres.database.azure.com:5432/hackathon`. Mã hóa ký tự đặc biệt trong mật khẩu theo URL. Bỏ tham số `sslmode`; app bật TLS trên Azure. |
| `AZURE_STORAGE_ACCOUNT` | Tên Storage Account |
| `AZURE_STORAGE_CONTAINER` | `uploads` |
| `AI_API_URL` | Bỏ trống hoặc URL backend Python mà Web App truy cập được |
| `SCM_DO_BUILD_DURING_DEPLOYMENT` | `true` nếu dùng ZIP nguồn theo phần sau |

Lưu mật khẩu DB trong App Service hoặc tham chiếu Azure Key Vault, không đưa vào repo, chat hay biến `NEXT_PUBLIC_*`. Quản lý ngân sách và cảnh báo chi phí ở subscription nếu được cấp quyền.

### 3. Repo chung và deploy

- Dùng một repo GitHub riêng tư (hoặc Azure Repos nếu đội đã dùng Azure DevOps). Mỗi tính năng có branch riêng, mở pull request vào `main`. Phân công thành viên phụ trách giao diện, backend và triển khai. Chạy typecheck/build trước khi merge; commit cả `package-lock.json` và các thay đổi SQL. Khi schema đã dùng chung, thêm file migration mới và giao một người chạy.
- Một người deploy bản đầu. Tại **Web App → Configuration → General settings**, đặt startup command `npm start`. Bật `SCM_DO_BUILD_DURING_DEPLOYMENT=true`. Từ thư mục `web`, sau khi đăng nhập `az login` và chọn đúng subscription (`az account set --subscription "<subscription>"`), chạy ví dụ:

```powershell
$zip = Join-Path ([IO.Path]::GetTempPath()) ("web-" + [guid]::NewGuid() + ".zip")
$source = @("app", "components", "features", "server", "types", "public", "package.json", "package-lock.json", "postcss.config.mjs", "tsconfig.json")
Compress-Archive -Path $source -DestinationPath $zip
az webapp deploy --resource-group rg-hackathon-dev --name <ten-web-app> --src-path $zip --type zip
```

  Thay `<ten-web-app>` bằng tên thật trước khi chạy. ZIP có `package.json` ở gốc và không gồm `.env.local`, `node_modules`, `.next`. Nếu deploy lỗi, xem **Deployment Center → Logs** và **Log stream**. [ZIP deployment](https://learn.microsoft.com/en-us/azure/app-service/deploy-zip)
- Khi chuyển sang CI/CD, kết nối repo và nhánh `main` qua **Deployment Center → GitHub Actions**, dùng **OpenID Connect (OIDC)**. Nếu repo chứa nhiều template, chỉnh workflow để cài và build trong thư mục `hackathon/templates/web` (hoặc `web` nếu đó là đường dẫn từ gốc repo), rồi chỉ deploy gói của web app. Với cách ZIP nguồn và build trên Azure ở trên, workflow có thể chạy typecheck/build để kiểm tra, sau đó đóng ZIP nguồn theo cùng danh sách và triển khai. [GitHub Actions cho App Service](https://learn.microsoft.com/en-us/azure/app-service/deploy-github-actions)

Mở URL App Service bằng hai tài khoản được phép. Mỗi tài khoản tạo một công việc và tải một file. Xác nhận tài khoản thứ hai không thấy công việc của tài khoản thứ nhất và không tải được từ URL file của tài khoản đó. Dữ liệu Supabase cũ chưa được chuyển sang Azure; schema này dành cho database mới.
