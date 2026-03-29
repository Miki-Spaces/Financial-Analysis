import { Pool, PoolClient, Result } from 'pg';
import { Category, Transaction, TransactionDict } from '../Models/Entities';

export class TransactionRepository {
    private conn: Pool | PoolClient;

    constructor(conn: Pool | PoolClient) {
        this.conn = conn;
    }

    async getCategoryIdByName(categoryName: string): Promise<number | null> {
        const sql = `
            SELECT category_id FROM transactions_data.categories 
            WHERE LOWER(name) = LOWER($1)
        `;
        const result = await this.conn.query(sql, [categoryName]);
        return result.rowCount && result.rowCount > 0 ? result.rows[0].category_id : null;
    }

    async UploadSlipData(data: Transaction): Promise<void> {
        const sql = `
            INSERT INTO transactions_data.transactions
                (USER_ID, CATEGORY_ID, AMOUNT, TRANSACTION_DATE, TRANSACTION_TIME) 
            VALUES 
                ($1, $2, $3, $4, $5)
            `;
        await this.conn.query(sql, [
            data.user_id,
            data.category_id,
            data.amount,
            data.transaction_date,
            data.transaction_time
        ]);
    }

    async getTransactionData(user_id: number): Promise<TransactionDict[]> {
        const sql = `
            SELECT 
                t.transaction_date,   
                t.transaction_time,   
                t.amount,         
                c.name
            FROM transactions_data.transactions t
            JOIN transactions_data.categories c ON t.category_id = c.category_id
            WHERE t.user_id = $1
            ORDER BY t.transaction_date ASC
            `;
        const result = await this.conn.query(sql, [ user_id ]);
        return result.rows;
    }

    async getAnalyzeDataByMonth(user_id: number, Month: string): Promise<TransactionDict[]> {
        const sql = `
            SELECT 
                TO_CHAR(t.transaction_date, 'YYYY-MM-DD') as transaction_date,   
                t.transaction_time,   
                t.amount,         
                c.name as category
            FROM transactions_data.transactions t
            JOIN transactions_data.categories c ON t.category_id = c.category_id
            WHERE t.user_id = $1
                AND t.transaction_date >= (TO_DATE($2, 'YYYY-MM') - INTERVAL '1 month')
                AND t.transaction_date < (TO_DATE($2, 'YYYY-MM') + INTERVAL '1 month')
            ORDER BY t.transaction_date ASC
        `;
        const result = await this.conn.query(sql, [user_id, Month]);
        return result.rows;
    }

    async getAnalyzeDataByWeek(user_id: number, Date: string): Promise<TransactionDict[]> {
        const sql = `
            SELECT 
                TO_CHAR(t.transaction_date, 'YYYY-MM-DD') as transaction_date,   
                t.transaction_time,   
                t.amount,         
                c.name as category
            FROM transactions_data.transactions t
            JOIN transactions_data.categories c ON t.category_id = c.category_id
            WHERE t.user_id = $1
                AND t.transaction_date >= (CAST($2 AS DATE) - INTERVAL '14 days')
                AND t.transaction_date <= (CAST($2 AS DATE) + INTERVAL '7 days')
            ORDER BY t.transaction_date ASC
        `;
        const result = await this.conn.query(sql, [user_id, Date]);
        return result.rows;
    }

    async getDataByMonth(user_id: number, targetMonth: string): Promise<TransactionDict[]> {
        const query = `
            SELECT 
                transaction_date, 
                transaction_time, 
                amount, 
                category 
            FROM transactions 
            WHERE user_id = $1 
            AND TO_CHAR(transaction_date, 'YYYY-MM') = $2
            ORDER BY transaction_date ASC, transaction_time ASC
        `;
        const result = await this.conn.query(query, [user_id, targetMonth]);
        return result.rows;
    }

    async getAllCategory(): Promise<Category[]> {
        const sql = `
            SELECT category_id, name
            FROM transactions_data.categories
            ORDER BY category_id ASC
        `;
        const result = await this.conn.query(sql);
        return result.rows;
    }

    async InsertCategort(categoryName: string): Promise<void> {
        const sql = `
            INSERT INTO transactions_data.categories
                (name)
            VALUES 
                ($1)
            `;
        await this.conn.query(sql, [ categoryName ]);
    }

    async deleteCategory(CategoryId: number): Promise<void> {
        const sql = `
            DELETE 
            FROM transactions_data.categories
            WHERE category_id = $1
        `;
        await this.conn.query(sql, [CategoryId]);
    }
}
