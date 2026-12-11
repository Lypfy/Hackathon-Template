import "server-only";
import sql from "mssql";

let poolPromise: Promise<sql.ConnectionPool> | undefined;

export function database() {
  if (poolPromise) return poolPromise;
  const { DB_SERVER, DB_DATABASE, DB_USER, DB_PASSWORD } = process.env;
  const port = Number(process.env.DB_PORT ?? 1433);
  if (!DB_SERVER || !DB_DATABASE || !DB_USER || !DB_PASSWORD) throw new Error("Missing SQL Server settings");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid DB_PORT");
  const pool = new sql.ConnectionPool({
    server: DB_SERVER,
    database: DB_DATABASE,
    user: DB_USER,
    password: DB_PASSWORD,
    port,
    connectionTimeout: 5000,
    requestTimeout: 10000,
    pool: { min: 0, max: 4, idleTimeoutMillis: 15000 },
    options: {
      encrypt: true,
      trustServerCertificate: process.env.NODE_ENV === "development" && process.env.DB_TRUST_SERVER_CERTIFICATE === "true",
    },
  });
  pool.on("error", error => console.error("SQL Server pool error", error.code));
  poolPromise = pool.connect().catch(error => {
    poolPromise = undefined;
    throw error;
  });
  return poolPromise;
}
