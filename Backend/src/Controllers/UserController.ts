import { type Request, type Response } from 'express';
import { UserService } from '../Services/UserService';
import { AuthRequest } from '../Middlewares/AuthMiddleware';

const service = new UserService();

export class UserController {
    static async Register(req: Request, res: Response) {
        try {
            const result = await service.Register(req.body);
            res.status(201).json(result);
        } catch (err: any) {
            const status = ["This username is already", "This email is already"]
                            .includes(err.message) ? 409 : 400;
          res.status(status).json({ error: err.message });
        }
    }

    static async LogIn(req: Request, res: Response) {
        try {
            const result = await service.LogIn(req.body);
            res.status(200).json(result);
        } catch (err: any) {
            const status = err.message === 'Username or Password invalid' ? 400 : 500;
            res.status(status).json({ error: err.message });
        }
    }

    static async sendEmail(req: Request, res: Response) {
        try {
            const result = await service.sendEmail(req.body?.email);
            res.status(201).json(result);
        } catch (err: any) {
            const status = err.message === 'Email invalid' ? 400 : 500;
            res.status(status).json({ error: err.message });
        }
    }

    static async ResetPassword(req: AuthRequest, res: Response) {
        try {
            const result = await service.ResetPassword(req.resetEmail, req.body);
            res.status(201).json(result);
        } catch (err: any) {
            const status = ["Password is required", "Password must be at least 8 characters long"]
                            .includes(err.message) ? 409 : 400;
          res.status(status).json({ error: err.message });
        }
    }

    static async getAllUser(req: Request, res: Response) {
        try {
            const result = await service.getAllUser();
            res.status(200).json({
                status: 'success', // หรือ success: true
                data: result     // ข้อมูลที่ formatted แล้วจาก UserService
            });
        } catch (err: any) {
            const status = err.message ? 400 : 500;
            console.log(err);
            res.status(status).json({ error: err.message });
        }
    }

    // UserController.ts
    static async saveUserChanges(req: Request, res: Response) {
        try {
            await service.saveUserChanges(req.body);
            res.status(200).json({
                status: 'success',
                message: 'User changes saved successfully'
            });
        } catch (err: any) {
            console.error(err);
            res.status(500).json({ error: 'Failed to save changes' });
        }
    }
}
