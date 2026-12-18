// Cấu hình kết nối CSDL (không hardcode thông tin nhạy cảm; đọc từ biến môi trường)
// Hỗ trợ cấu hình chuẩn cho MySQL (mysql2/promise) hoặc PostgreSQL (pg)

export interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
  sslEnabled: boolean;
}

export function layCauHinhDB(): DbConfig {
  return {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'QuanLyChiTieu',
    connectionLimit: Number(process.env.DB_POOL_LIMIT ?? 10),
    sslEnabled: process.env.DB_SSL === 'true',
  };
}

// Khung thực thi truy vấn tham số hóa (Prepared Statement) để chống SQL Injection (NFR-05, Mục 2.5.3)
export interface SqlExecutor {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: ReadonlyArray<string | number | boolean | null>
  ): Promise<T[]>;
}
