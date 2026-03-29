import { Pool } from 'pg';
import 'dotenv/config';

// ตั้งค่าการเชื่อมต่อ (ให้ตรงกับที่คุณตั้งใน pgAdmin)
const dbConfig = {
  user: process.env.DB_User,
  password: process.env.DB_Password,
  host: process.env.DB_Host,
  database: process.env.DB_DatabaseName, // ชื่อ DB ในรูปที่คุณสร้าง
  port: Number(process.env.DB_Port),
  max: 10, // เทียบเท่า poolMax ในรูปของคุณ
  idleTimeoutMillis: 30000,
};

// สร้าง Pool instance
let pool: Pool | null = null;

export async function initDbPool() {
  try {
    pool = new Pool(dbConfig);
    
    // ทดสอบการเชื่อมต่อจริง (Postgres pool จะไม่ต่อจนกว่าจะมีการ query ครั้งแรก)
    await pool.query('SELECT NOW()'); 
    
    console.log('Database Connected (PostgreSQL)');
  } catch (err) {
    console.error('Database Connection Failed:', err);
    process.exit(1);
  }
}

// ฟังก์ชันสำหรับดึง pool ไปใช้งาน
export const getPool = () => {
  if (!pool) throw new Error('Pool has not been initialized');
  return pool;
};