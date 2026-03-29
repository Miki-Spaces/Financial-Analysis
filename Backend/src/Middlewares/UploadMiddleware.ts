import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import path from 'path';

// ขยาย Interface ของ Request เพื่อรองรับข้อมูลที่อาจต้องใช้ใน Controller ต่อไป
export interface UploadRequest extends Request {
    file?: Express.Multer.File;
    fileError?: string;
    processingStartTime?: number;
}

export const validateFileType = (req: UploadRequest, res: Response, next: NextFunction): void => {
    try {
        // 1. ตรวจสอบว่ามีไฟล์ถูกส่งมาหรือไม่ (ใช้ร่วมกับ multer)
        if (!req.file) {
            res.status(400).json({ message: "No file uploaded" });
            return;
        }

        // 2. กำหนดนามสกุลที่อนุญาต
        const allowedExtensions = ['.jpg', '.jpeg', '.png'];
        const fileExt = path.extname(req.file.originalname).toLowerCase();

        // 3. ตรวจสอบเงื่อนไข
        if (!allowedExtensions.includes(fileExt)) {
            res.status(400).json({ 
                message: `Invalid file type. Allowed: ${allowedExtensions.join(', ')}` 
            });
            return;
        }

        // 4. ผ่านด่าน!
        next();
    } catch (error) {
        console.error("FileType Validation Error:", error);
        res.status(500).json({ message: "Internal Server Error during file validation" });
    }
};

export const verifyOCRTimeout = (req: UploadRequest, res: Response, next: NextFunction): void => {
    try {
        const SECONDS = 10;
        
        res.setTimeout(SECONDS * 1000, () => {
            if (!res.headersSent) {
                res.status(504).json({ 
                    status: "error",
                    message: "การอ่านสลิปใช้เวลานานเกินกำหนด" 
                });
            }
        });

        next();
    } catch (error) {
        console.error("OCR Timeout Middleware Error:", error);
        res.status(500).json({ message: "Internal Server Error during timeout setup" });
    }
};

export const verifyAnalyzeTimeout = (req: UploadRequest, res: Response, next: NextFunction): void => {
    try {
        const SECONDS = 100;

        res.setTimeout(SECONDS * 1000, () => {
            if (!res.headersSent) {
                res.status(504).json({ 
                    status: "error",
                    message: "การวิเคราะห์ข้อมูลใช้เวลานานเกินกำหนด" 
                });
            }
        });

        next();
    } catch (error) {
        console.error("Analyze Timeout Middleware Error:", error);
        res.status(500).json({ message: "Internal Server Error during timeout setup" });
    }
};