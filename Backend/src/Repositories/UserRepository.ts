import { Pool, PoolClient } from 'pg';
import { User } from '../Models/Entities';

export class UserRepository {
    private conn: Pool | PoolClient;

    constructor(conn: Pool | PoolClient) {
        this.conn = conn;
    }

    async checkUserName(u_name: string): Promise<User | null> {
        // ใช้ $1, $2 เพื่อป้องกัน SQL Injection และรองรับ Library 'pg'
        const sql = `
            SELECT * FROM users_data.users 
            WHERE USER_NAME = $1 
        `;
        // ใช้ .query() แทน .execute() เพราะเราใช้ Library 'pg'
        const result = await this.conn.query(sql, [u_name]);
        // เช็คว่ามีข้อมูลไหม (ใช้ ?? 0 เพื่อกันกรณี rowCount เป็น null)
        return result.rowCount && result.rowCount > 0 ? result.rows[0] : null;
    }

    async checkUserEmail(email: string): Promise<boolean> {
        // ใช้ $1, $2 เพื่อป้องกัน SQL Injection และรองรับ Library 'pg'
        const sql = `
            SELECT * FROM users_data.users 
            WHERE EMAIL = $1 
            `;
        // ใช้ .query() แทน .execute() เพราะเราใช้ Library 'pg'
        const result = await this.conn.query(sql, [email]);
        // เช็คว่ามีข้อมูลไหม (ใช้ ?? 0 เพื่อกันกรณี rowCount เป็น null)
        return (result.rowCount ?? 0) > 0;
    }

    async Register(data: User): Promise<void> {
        const sql = `
            INSERT INTO users_data.users 
                (USER_NAME, FULL_NAME, EMAIL, PASSWORD) 
            VALUES 
                ($1, $2, $3, $4)
            `;
        await this.conn.query(sql, [
            data.user_name,
            data.full_name,
            data.email,
            data.password
        ]);
    }

    async ResetPassword(email: string, password: string): Promise<void> {
        const sql = `
            UPDATE users_data.users 
            SET password = $1
            WHERE email = $2
        `;
        await this.conn.query(sql, [
            password,
            email
        ]);
    }

    async getAllUser(): Promise<User[]> {
        const sql = `
            SELECT user_id, role, user_name, full_name, email, create_at 
            FROM users_data.users
            ORDER BY user_id ASC
        `;
        const result = await this.conn.query(sql);
        return result.rows;
    }

    async updateRole(userId: number, role: string): Promise<void> {
        const sql = `
            UPDATE users_data.users
            SET role = $1 
            WHERE user_id = $2
        `;
        await this.conn.query(sql, [role, userId]);
    }

    async deleteUser(userId: number): Promise<void> {
        const sql = `
            DELETE 
            FROM users_data.users
            WHERE user_id = $1
        `;
        await this.conn.query(sql, [userId]);
    }
}