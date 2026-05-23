# 泡泡尾巴宠物洗护店

这是一个静态官网页面，并已接入 TypeScript 后端接口，用于把预约表单保存到 Supabase PostgreSQL。

## 数据库

先在 Supabase SQL Editor 或 MCP migration 中执行：

```sql
database/001_create_booking_appointments.sql
```

会创建预约表：

```text
public.booking_appointments
```

## 本地运行

安装依赖：

```powershell
npm.cmd install
```

复制环境变量示例：

```powershell
Copy-Item .env.example .env
```

在 `.env` 中填写 Supabase PostgreSQL 连接串：

```env
DATABASE_URL=postgresql://postgres.xxxxxx:your-password@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?sslmode=require&uselibpqcompat=true
```

启动服务：

```powershell
npm.cmd run dev
```

浏览器打开：

```text
http://localhost:3000
```

预约表单会提交到：

```text
POST /api/bookings
```

后端通过 `pg.Pool` 连接池写入 Supabase PostgreSQL，前端不会直接连接数据库。
