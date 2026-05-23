import "dotenv/config";
import fs from "node:fs/promises";
import { pool } from "./db.js";

const sql = await fs.readFile("database/001_create_booking_appointments.sql", "utf8");

try {
  await pool.query(sql);
  console.log("预约表迁移已执行。");
} finally {
  await pool.end();
}
