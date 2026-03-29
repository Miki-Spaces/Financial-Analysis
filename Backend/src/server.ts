import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import { initDbPool } from './Config/db';
import 'dotenv/config';
import { UserController } from './Controllers/UserController';
import { TransactionController } from './Controllers/TransactionController';
import { DashboardController } from './Controllers/DashboardController';
import { verifyToken, verifyResetToken, verifyAdmin } from './Middlewares/AuthMiddleware';
import { validateFileType, verifyOCRTimeout, verifyAnalyzeTimeout } from './Middlewares/UploadMiddleware';

const app = express();
const PORT = process.env.PORT;
const upload = multer({dest: path.join(__dirname, 'slips/')});

app.use(morgan('dev'));
app.use(express.json());
app.use(cors({
    origin: 'http://localhost:5173', // หรือใส่ '*' ถ้าอยากให้เข้าได้ทุกที่
    methods: ['POST', 'GET'],
    credentials: true
}));

app.post('/register', UserController.Register);
app.post('/login', UserController.LogIn);
app.post('/sendemail', UserController.sendEmail);
app.post('/ocr', verifyToken, upload.single('slip'), validateFileType, verifyOCRTimeout, TransactionController.GetOCRData);
app.post('/upload', verifyToken, TransactionController.UploadSlipData);
app.post('/resetpassword', verifyResetToken, UserController.ResetPassword);
app.post('/analyze', verifyToken, verifyAnalyzeTimeout, TransactionController.AnalyzeData);
app.get('/getcategories', verifyToken, TransactionController.getAllCategory);
app.get('/getdashboardstat', verifyToken, DashboardController.getDashboardStats)

app.post('/admin/insertcategory', verifyToken, verifyAdmin, TransactionController.InsertCategory);
app.post('/admin/deletecategory', verifyToken, verifyAdmin, TransactionController.DeleteCategory);
app.get('/admin/getusers', verifyToken, verifyAdmin, UserController.getAllUser);
app.post('/admin/savechanges',verifyToken, verifyAdmin, UserController.saveUserChanges);
app.get('/admin/getcategories', verifyToken, verifyAdmin, TransactionController.getAllCategoryAdmin)


async function startServer() {
    await initDbPool();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`)
    })
}

startServer();
