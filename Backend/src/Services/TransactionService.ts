import { getPool } from '../Config/db';
import { Transaction, TransactionDict, Category } from '../Models/Entities';
import { TransactionRepository } from '../Repositories/TransactionRepository';
import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

export class TransactionService {

    async UploadSlipData(data: any, userId: number | undefined): Promise<any> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);

            // 1. เริ่ม Transaction ของ Database
            await conn.query('BEGIN');

            const categoryName = String(data.category_name ?? data.category ?? '').trim();
            const transactionDate = String(data.transaction_date ?? data.date ?? '').trim();
            const transactionTime = String(data.transaction_time ?? data.time ?? '').trim();
            const amount = Number(data.amount);

            if (!userId) {
                throw new Error('Invalid token payload');
            }

            if (!categoryName || !transactionDate || !transactionTime || !Number.isFinite(amount)) {
                throw new Error('Invalid upload payload: required fields are date, time, amount, category');
            }

            const categoryId = await repo.getCategoryIdByName(categoryName);

            const finalData: Transaction ={
                user_id: userId,
                amount,
                transaction_date: new Date(transactionDate),
                transaction_time: transactionTime,
                category_id: categoryId as number
            };

            // 4. บันทึกลง Database ผ่าน Repository ที่ใช้ connection เดียวกัน
            const result = await repo.UploadSlipData(finalData);

            // 5. ถ้าทุกอย่างผ่านหมด ให้ Commit
            await conn.query('COMMIT');

            return { message: "Save Successfully" };

        } catch (err: any) {
            // หากเกิด Error ไม่ว่าจาก Axios หรือ DB ให้ Rollback ทั้งหมด
            if (conn) await conn.query('ROLLBACK');
            throw err;
        } finally {
            // ปล่อย Connection กลับคืน Pool
            if (conn) conn.release();
        }
    }

    async GetOcrData(filePath: string): Promise<any> {
        try {
            const formData = new FormData();
            formData.append('file', fs.createReadStream(filePath));

            const response = await axios.post('http://localhost:8000/process-image', formData, {
                headers: { ...formData.getHeaders() },
                timeout: 60000
            });

            if (response.data.status !== "success") {
                throw new Error("AI could not process the slip");
            }

            return {
                date: response.data.date,
                time: response.data.time,
                amount: parseFloat(response.data.amount.replace(/,/g, ''))
            };

        } finally {
            // ลบรูปทิ้งทันทีหลังจาก AI ทำงานเสร็จ (ไม่ว่าจะสำเร็จหรือ Error)
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }
    }

    async getTransactionData(user_id: number): Promise<TransactionDict[]> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);

            await conn.query('BEGIN'); // เริ่ม Transaction
      
            const rows: TransactionDict[] = await repo.getAnalyzeDataByWeek(user_id, '2025-10-01');
            const formatData: TransactionDict[] = rows.map((row: any) => ({
                date: row.transaction_date,
                time: row.transaction_time ? row.transaction_time.substring(0, 5) : '',
                amount: Number(row.amount),
                category: row.category
            }));

            await conn.query('COMMIT'); // ยืนยันการทำงาน
            return formatData;
        } catch (err: any) {
            // หากเกิด Error ไม่ว่าจาก Axios หรือ DB ให้ Rollback ทั้งหมด
            if (conn) await conn.query('ROLLBACK');
            console.log(err.message);
            throw new Error("Failed to get transaction data");
        } finally {
            // ปล่อย Connection กลับคืน Pool
            if (conn) conn.release();
        }
    }

    async AnalyzeData(user_id: number | undefined, data: any): Promise<string> {
        const targetDate = String(data?.date ?? data?.Date ?? '').trim();
        const selector = String(data?.selector ?? '').trim().toUpperCase();
        let conn;
        try {
            if (!targetDate || !selector) {
                throw new Error("Invalid analyze payload: required fields are date and selector");
            }
            if (!user_id) {
                throw new Error('Invalid token payload');
            }

            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);
            
            let rows: TransactionDict[];
            if (selector == 'M') {
                rows = await repo.getAnalyzeDataByMonth(user_id, targetDate);
            }
            else if (selector == 'W') {
                rows = await repo.getAnalyzeDataByWeek(user_id, targetDate);
            }
            else {
                throw new Error("Selector invalid");
            }

            const formatData: TransactionDict[] = rows.map((row: any) => ({
                date: row.transaction_date,
                time: row.transaction_time ? row.transaction_time.substring(0, 5) : '',
                amount: Number(row.amount),
                category: row.category
            }));

            const response = await axios.post('http://localhost:8000/analyze', {
                    transactions: formatData,
                    target: targetDate,
                    period: selector
                }, {
                    timeout: 90000 // เพิ่ม timeout เพราะ LLM ใช้เวลาคิดนาน
            });
            if (response.data.status !== "success") {
                throw new Error("AI could not process the data");
            }

            return response.data.analysis;
        } catch (err: any) {
            // หากเกิด Error ไม่ว่าจาก Axios หรือ DB ให้ Rollback ทั้งหมด
            throw new Error(err.message || "Failed to analyze transaction data");
        } finally {
            // ปล่อย Connection กลับคืน Pool
            if (conn) conn.release();
        }
    }

    async getAllCategoryAdmin(): Promise<Category[]> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);

            const categories = await repo.getAllCategory();

            const formattedCategories = categories.map((categories: any) => ({
                id: categories.category_id,
                name: categories.name
            }));

            return formattedCategories;
        } catch (err) {
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }

    async getAllCategory(): Promise<Category[]> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);

            const categories = await repo.getAllCategory();

            const formattedCategories = categories.map((categories: any) => ({
                name: categories.name
            }));

            return formattedCategories;
        } catch (err) {
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }

    async InsertCategory(data: Category): Promise<{ message: string }> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);
    
            await conn.query('BEGIN');
    
            const categoryExists = await repo.getCategoryIdByName(data.name);
    
            if (categoryExists != null) {
                throw new Error("This category is already");
            }
                
            await repo.InsertCategort(data.name);
            await conn.query('COMMIT');
        
            return { message: "Insert Category Success" };
        } catch (err) {
            if (conn) await conn.query('ROLLBACK');
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }

    async DeleteCategory(data: Category): Promise<{ message: string }> {
        const { category_id } = data ; 
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new TransactionRepository(conn);

            if (category_id == null) {
                throw new Error("Category ID is required for deletion");
            }
    
            await conn.query('BEGIN');
                
            await repo.deleteCategory(category_id);
            await conn.query('COMMIT');
        
            return { message: "Delete Category Success" };
        } catch (err) {
            if (conn) await conn.query('ROLLBACK');
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }
    
}
