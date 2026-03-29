import { Request, Response, NextFunction } from 'express';
import jwt, { JwtPayload } from 'jsonwebtoken';
import 'dotenv/config';

type AuthUser = {
    userId: number;
    role?: string;
    email?: string;
};

export interface AuthRequest extends Request {
    user?: AuthUser;
    resetEmail?: string;
    role?: string;
}

export const verifyToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : undefined;

    if (!token) {
        res.status(401).json({ message: "Access Denied: No Token Provided" });
        return;
    }

    try {
        const secret = process.env.SECRET_KEY as string;
        const decoded = jwt.verify(token, secret) as JwtPayload & {
            userId?: number;
            role?: string;
            email?: string;
        };

        const userId = Number(decoded.userId);
        if (!Number.isInteger(userId) || userId <= 0) {
            res.status(401).json({ message: "Invalid Token Payload" });
            return;
        }

        req.user = {
            userId,
            role: decoded.role,
            email: decoded.email,
        };
        next();
    } catch {
        res.status(403).json({ message: "Invalid Token" });
    }
};

export const verifyResetToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
    const { token } = req.body; // รับจาก Body ที่ Frontend ส่งมา

    if (!token) {
        res.status(400).json({ message: "Reset token is required" });
        return;
    }

    try {
        const secret = process.env.SECRET_KEY as string;
        const decoded = jwt.verify(token, secret) as { email: string };
        
        req.resetEmail = decoded.email; // เก็บ email ที่ได้จาก token ไว้ใช้ใน controller
        next();
    } catch (error) {
        res.status(401).json({ message: "Invalid or expired reset link" });
    }
};

export const verifyAdmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
    try {
        // 1. ตรวจสอบว่ามีข้อมูล user จากด่าน verifyToken หรือไม่
        if (!req.user) {
            res.status(401).json({ message: "Unauthorized: No user information found" });
            return;
        }

        // 2. ตรวจสอบ Role
        if (req.user.role === 'admin') {
            next(); // ผ่านด่านไปที่ Controller
        } else {
            // ใช้ 403 เพราะรู้ตัวตนแล้วแต่ไม่มีสิทธิ์
            res.status(403).json({ message: "Access Denied" });
        }
    } catch (error) {
        // 3. ดักจับ Error ที่ไม่คาดคิด
        console.error("verifyAdmin Error:", error);
        res.status(500).json({ message: "Internal Server Error during authorization" });
    }
};
