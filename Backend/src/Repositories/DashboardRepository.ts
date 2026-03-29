import { Pool, PoolClient } from 'pg';
import { DailySummaryRow, DailyDetailRow, CategoryStatRow } from '../Models/Entities';

export class DashboardRepository {
    private conn: Pool | PoolClient;

    constructor(conn: Pool | PoolClient) {
        this.conn = conn;
    }

    // ดึงยอดรวมรายวันสำหรับปฏิทิน
  async getDailySummary(userId: number, startDate: string, endDate: string): Promise<DailySummaryRow[]> {
    const sql = `
        SELECT 
            transaction_date, 
            SUM(amount)::numeric as total_amount
        FROM transactions_data.transactions
        WHERE user_id = $1 AND transaction_date BETWEEN $2 AND $3
        GROUP BY transaction_date
        ORDER BY transaction_date ASC
    `;
    const res = await this.conn.query(sql, [userId, startDate, endDate]);
    return res.rows;
  }

  // ดึงรายละเอียดรายวันสำหรับ Popup
  async getDailyDetails(userId: number, startDate: string, endDate: string): Promise<DailyDetailRow[]> {
    const sql = `
        SELECT 
            t.transaction_date,
            t.transaction_time,
            c.name as category_name,
            t.amount::numeric
        FROM transactions_data.transactions t
        LEFT JOIN transactions_data.categories c ON t.category_id = c.category_id
        WHERE t.user_id = $1 AND t.transaction_date BETWEEN $2 AND $3
        ORDER BY t.transaction_date ASC, t.transaction_time ASC
    `;
    const res = await this.conn.query(sql, [userId, startDate, endDate]);
    return res.rows;
  }

  // ดึงสถิติแยกตามหมวดหมู่สำหรับกราฟ
  async getCategoryStats(userId: number, startDate: string, endDate: string): Promise<CategoryStatRow[]> {
    const sql = `
        SELECT 
            c.name as name, 
            SUM(t.amount)::numeric as value
        FROM transactions_data.transactions t
        JOIN transactions_data.categories c ON t.category_id = c.category_id
        WHERE t.user_id = $1 AND t.transaction_date BETWEEN $2 AND $3
        GROUP BY c.name
        ORDER BY value DESC
    `;
    const res = await this.conn.query(sql, [userId, startDate, endDate]);
    return res.rows;
  }
}