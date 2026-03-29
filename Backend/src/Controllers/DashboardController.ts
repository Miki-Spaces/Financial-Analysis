import { type Request, type Response } from 'express';
import { DashboardService } from '../Services/DashboardService';
import { AuthRequest } from '../Middlewares/AuthMiddleware';

const service = new DashboardService();

export class DashboardController {
    static async getDashboardStats(req: AuthRequest, res: Response) {
        try {
            const month = typeof req.query.month === 'string' ? req.query.month : undefined;
            const result = await service.getDashboardStats(req.user, month);
            res.status(200).json({ data: result });
        } catch (err: any) {
            res.status(500).json({ error: err.message });
        }
    }
}
