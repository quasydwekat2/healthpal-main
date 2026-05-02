import "./env";
import mysql from "mysql2/promise";

const { DB_HOST, DB_USER, DB_PASS, DB_NAME } = process.env;

if (!DB_HOST || !DB_USER || !DB_NAME) {
  throw new Error("Missing required DB environment variables");
}

export const db = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASS ?? "",
  database: DB_NAME,
});

// optional quick test:
(async () => {
  try {
    await db.getConnection();
    console.log("MySQL connected successfully!");
  } catch (err) {
    console.error("MySQL connection failed:", err);
  }
})();
