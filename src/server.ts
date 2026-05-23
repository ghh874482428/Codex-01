import "dotenv/config";
import cors from "cors";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "./db.js";

type BookingRequest = {
  name?: string;
  phone?: string;
  email?: string;
  pet?: string;
  service?: string;
  date?: string;
  time?: string;
  note?: string;
};

const app = express();
const port = Number(process.env.PORT || 3000);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "..");
const runtimeLog = path.resolve(publicDir, "server-runtime.log");

function logError(message: string, error: unknown) {
  const detail = error instanceof Error ? `${error.stack || error.message}` : JSON.stringify(error);
  fs.appendFileSync(runtimeLog, `[${new Date().toISOString()}] ${message}\n${detail}\n\n`, "utf8");
}

process.on("uncaughtException", (error) => {
  logError("未捕获异常", error);
});

process.on("unhandledRejection", (reason) => {
  logError("未处理 Promise 拒绝", reason);
});

app.use(cors());
app.use(express.json({ limit: "32kb" }));
app.use(express.static(publicDir, {
  extensions: ["html"],
  index: "index.html"
}));

app.get("/api/health", async (_req, res) => {
  try {
    const result = await pool.query("select 1 as ok");
    res.json({ ok: result.rows[0]?.ok === 1 });
  } catch (error) {
    logError("数据库健康检查失败", error);
    res.status(500).json({ ok: false, message: getDatabaseErrorMessage(error) });
  }
});

app.post("/api/bookings", async (req, res) => {
  try {
    const body = req.body as BookingRequest;
    const validationError = validateBooking(body);

    if (validationError) {
      res.status(400).json({ message: validationError });
      return;
    }

    const result = await pool.query(
      `insert into public.booking_appointments
        (customer_name, phone, email, pet_type, service_name, expected_date, expected_time_slot, note)
       values
        ($1, $2, nullif($3, ''), $4, $5, $6, $7, nullif($8, ''))
       returning id, status, created_at`,
      [
        body.name?.trim(),
        body.phone?.trim(),
        body.email?.trim() || "",
        body.pet?.trim(),
        body.service?.trim(),
        body.date,
        body.time?.trim(),
        body.note?.trim() || ""
      ]
    );

    res.status(201).json({
      message: "预约已提交，我们会尽快回电确认。",
      booking: result.rows[0]
    });
  } catch (error) {
    logError("创建预约失败", error);
    res.status(500).json({ message: getDatabaseErrorMessage(error) });
  }
});

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logError("接口处理失败", err);
  res.status(500).json({ message: "服务暂时不可用，请稍后再试。" });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

function validateBooking(body: BookingRequest): string | null {
  if (!body.name?.trim()) return "请填写主人姓名。";
  if (!body.phone?.trim()) return "请填写联系电话。";
  if (!/^1[3-9]\d{9}$/.test(body.phone.trim())) return "请输入有效的手机号。";
  if (body.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
    return "请输入有效的邮箱。";
  }
  if (!body.pet?.trim()) return "请选择宠物类型。";
  if (!body.service?.trim()) return "请选择预约项目。";
  if (!body.date?.trim()) return "请选择期望日期。";
  if (Number.isNaN(Date.parse(body.date))) return "期望日期格式不正确。";
  if (!body.time?.trim()) return "请选择期望时段。";

  return null;
}

function getDatabaseErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.includes("Connection terminated unexpectedly")) {
    return "数据库连接被中断，请检查 Supabase PostgreSQL 连接串或改用 Session Pooler。";
  }

  if (error instanceof Error && error.message.includes("timeout")) {
    return "数据库连接超时，请检查网络是否能访问 Supabase PostgreSQL。";
  }

  return "预约保存失败，请稍后再试。";
}
