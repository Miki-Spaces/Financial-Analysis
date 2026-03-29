import { type Request, type Response } from 'express';
import { TransactionService } from '../Services/TransactionService';
import { AuthRequest } from '../Middlewares/AuthMiddleware';

const service = new TransactionService();

export class TransactionController {
    static async GetOCRData(req: Request, res: Response) {
        try {
            if (!req.file) {
                return res.status(400).json({ error: "No file uploaded" });
            }
            const result = await service.GetOcrData(req.file.path);
            res.status(201).json(result);
        } catch (err: any) {
            const status = err.message === 'AI could not process the slip' ? 400 : 500;
            res.status(status).json({ error: err.message });
        }
    }

    static async UploadSlipData(req: AuthRequest, res: Response) {
        try {
            const result = await service.UploadSlipData(req.body, req.user?.userId);
            res.status(201).json(result);
        } catch (err: any) {
            const message = String(err?.message ?? 'Upload failed');
            const status =
                message.includes('Invalid upload payload') ||
                message.includes('Category not found')
                    ? 400
                    : 500;
            res.status(status).json({ error: message });
        }
    }

    static async AnalyzeData(req: AuthRequest, res: Response) {
        try {
            const result = await service.AnalyzeData(req.user?.userId, req.body);
            // ส่งคำตอบกลับเป็นข้อความ String ที่ได้จาก AI
            res.status(200).json({ analysis: result });

        } catch (err: any) {
            const status = err.message === 'Failed to analyze transaction data' ? 400 : 500;
            res.status(status).json({ error: err.message });
        }
    }

    static async getAllCategoryAdmin(req: Request, res: Response) {
        try {
            const result = await service.getAllCategoryAdmin();
            res.status(200).json({
                status: 'success', 
                data: result     
            });
        } catch (err: any) {
            const status = err.message ? 400 : 500;
            console.log(err);
            res.status(status).json({ error: err.message });
        }
    }

    static async getAllCategory(req: Request, res: Response) {
        try {
            const result = await service.getAllCategory();
            res.status(200).json({
                status: 'success',
                data: result
            });
        } catch (err: any) {
            const status = err.message ? 400 : 500;
            console.log(err);
            res.status(status).json({ error: err.message });
        }
    }

    static async InsertCategory(req: Request, res: Response) {
        try {
            const result = await service.InsertCategory(req.body);
            res.status(200).json(result);
        } catch (err: any) {
            const status = err.message === 'This category is already' ? 400 : 500;
            res.status(status).json({ error: err.message });
        }
    }

     static async DeleteCategory(req: Request, res: Response) {
        try {
            const result = await service.DeleteCategory(req.body);
            res.status(200).json(result);
        } catch (err: any) {
            const status = err.message === 'This category is already' ? 400 : 500;
            res.status(status).json({ error: err.message });
        }
    }

}
