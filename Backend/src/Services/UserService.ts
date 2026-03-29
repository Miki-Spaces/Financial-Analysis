import { getPool } from '../Config/db';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { UserRepository } from '../Repositories/UserRepository';
import { User } from '../Models/Entities';
import 'dotenv/config';

export class UserService {
    async Register(data: User): Promise<{ message: string }> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new UserRepository(conn);

            await conn.query('BEGIN');
    
            const usernameExists = await repo.checkUserName(data.user_name);
            const emailExists = await repo.checkUserEmail(data.email);

            if (usernameExists != null) {
                throw new Error("This username is already");
            }
            if (emailExists) {
                throw new Error("This email is already");
            }

            data.password = await bcrypt.hash(data.password, Number(process.env.saltRounds));
            
            await repo.Register(data);
            await conn.query('COMMIT');
    
            return { message: "Register Success" };
        } catch (err) {
            if (conn) await conn.query('ROLLBACK');
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }

    async LogIn(data: User) {
        const pool = getPool();
        let conn = await pool.connect();
        try {
            const repo = new UserRepository(conn);

            const user = await repo.checkUserName(data.user_name);
        
            if (user == null) {
                throw new Error("Username or Password invalid");
            }

            const isPasswordMatch = await bcrypt.compare(data.password as string, user.password as string);
        
            if (!isPasswordMatch) {
                throw new Error("Username or Password invalid");
            }

            const payload = {
                userId: user.user_id,
                role: user.role,
                email: user.email
            };

            const token = jwt.sign(
                payload,
                process.env.SECRET_KEY as string,
                { expiresIn: '2h' }
            );

            // คืนค่าข้อมูล User กลับไปเพื่อให้ Frontend ใช้งานต่อได้
            return { 
                message: "Login Successful",
                token: token, // ถ้ายังไม่มีระบบ JWT ให้ใส่ค่าหลอกไว้ก่อน
                user: {
                    user_name: user.user_name,
                    role: user.role 
                }
            };
        } catch (err) {
            throw err;
        } finally {
            if (conn) conn.release(); // คืน Connection เสมอ
        }
    }

    async sendEmail(emailInput: string) {
        const email = String(emailInput ?? '').trim();
        if (!email) {
            throw new Error("Email invalid");
        }

        const pool = getPool();
        let conn = await pool.connect();
        const repo = new UserRepository(conn);
        const emailExists = await repo.checkUserEmail(email);

        if (!emailExists) {
            throw new Error("Email invalid");
        }

        const resetToken = jwt.sign(
                { email: email }, 
                process.env.SECRET_KEY as string, 
                { expiresIn: '15m' } 
            );

        // 1. ตั้งค่าการเชื่อมต่อกับ Email Server
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.Gmail,
                pass: process.env.Gmail_AppPass // รหัส App Password จาก Google
            }
        });

        // 4. สร้าง URL จริง
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

        // 5. กำหนดเนื้อหาอีเมล
        const mailOptions = {
            from: `"Support Team" <${process.env.Gmail}>`,
            to: email,
            subject: 'รีเซ็ตรหัสผ่านสำหรับบัญชีของคุณ',
            html: `
                <div style="...">
                    <h2>สวัสดีครับ</h2>
                    <p>คลิกปุ่มด้านล่างเพื่อรีเซ็ตรหัสผ่าน (ลิงก์มีอายุ 15 นาที):</p>
                    <a href="${resetUrl}" style="...">ตั้งรหัสผ่านใหม่</a>
                </div>
            `
        };

        // 4. ส่งอีเมล
        try {
            await transporter.sendMail(mailOptions);
            return { success: true };
        } catch (err) {
            throw new Error("Failed to send email");
        } finally {
            if (conn) conn.release();
        }
    }

    async ResetPassword(emailToken: string | undefined, body: any): Promise<{ message: string }> {
        let { new_password } = body;
        if (!new_password || new_password.trim() === '') {
             throw new Error("Password is required");
        }
        if (new_password.length < 8) {
            throw new Error("Password must be at least 8 characters long");
        }

        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new UserRepository(conn);

            await conn.query('BEGIN');

            new_password = await bcrypt.hash(new_password, Number(process.env.saltRounds));
            await repo.ResetPassword(emailToken as string, new_password);

            await conn.query('COMMIT');
    
            return { message: "Reset Password Success" };
        } catch (err) {
            if (conn) await conn.query('ROLLBACK');
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }

    async getAllUser(): Promise<any> {
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new UserRepository(conn);

            const users = await repo.getAllUser();

            const formattedUsers = users.map((user: any) => ({
                id: user.user_id,
                username: user.user_name,
                full_name: user.full_name,
                email: user.email,
                role: user.role,
                created_at: new Date(user.create_at).toLocaleDateString('th-TH'),
            }));

            return formattedUsers;
        } catch (err) {
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }

    // UserService.ts
    async saveUserChanges(payload: { updates: any[], deleteIds: number[] }): Promise<void> {
        const { updates, deleteIds } = payload;
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            await conn.query('BEGIN'); // เริ่ม Transaction

            const repo = new UserRepository(conn);

            // 1. จัดการการอัปเดต Role
            for (const update of payload.updates) {
                await repo.updateRole(update.id, update.role);
            }

            // 2. จัดการการลบ User
            for (const id of payload.deleteIds) {
                await repo.deleteUser(id);
            }
            await conn.query('COMMIT'); // บันทึกสำเร็จทั้งหมด
        } catch (err) {
            if (conn) await conn.query('ROLLBACK'); // ยกเลิกถ้ามีอันใดอันหนึ่งพัง
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }
}
