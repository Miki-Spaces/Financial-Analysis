import { getPool } from '../Config/db';
import { startOfMonth, endOfMonth, startOfWeek, endOfWeek, format } from 'date-fns';
import { DashboardRepository } from '../Repositories/DashboardRepository';
import { DashboardStatsResponse } from '../Models/Entities';

export class DashboardService {
    async getDashboardStats(userPayload: any, month?: string): Promise<DashboardStatsResponse>{
        const normalizeUserPayload = (value: unknown): Record<string, unknown> | null => {
            if (!value) return null;
            if (typeof value === 'object') {
                return value as Record<string, unknown>;
            }
            if (typeof value === 'string') {
                try {
                    const parsed = JSON.parse(value);
                    if (parsed && typeof parsed === 'object') {
                        return parsed as Record<string, unknown>;
                    }
                } catch {
                    return null;
                }
            }
            return null;
        };

        const resolveDateKey = (value: Date | string): string => {
            if (typeof value === 'string') {
                const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
                if (match) return match[1];
            }
            return format(new Date(value), 'yyyy-MM-dd');
        };

        const resolveTargetDate = (inputMonth?: string): Date => {
            if (!inputMonth) return new Date();

            const raw = inputMonth.trim();
            const monthOnly = raw.match(/^(\d{4})-(\d{2})$/);
            if (monthOnly) {
                return new Date(Number(monthOnly[1]), Number(monthOnly[2]) - 1, 1);
            }

            const fullDate = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            if (fullDate) {
                return new Date(Number(fullDate[1]), Number(fullDate[2]) - 1, Number(fullDate[3]));
            }

            throw new Error('Invalid month format. Use YYYY-MM or YYYY-MM-DD');
        };

        const normalizedPayload = normalizeUserPayload(userPayload);
        const rawUserId =
            normalizedPayload?.userId ??
            normalizedPayload?.id ??
            normalizedPayload?.user_id;
        const userId = Number(rawUserId);

        if (!Number.isInteger(userId) || userId <= 0) {
            throw new Error('Invalid user id in token payload');
        }
        let conn;
        try {
            const pool = getPool();
            conn = await pool.connect();
            const repo = new DashboardRepository(conn);

            const targetDate = resolveTargetDate(month);
            const mStart = format(startOfMonth(targetDate), 'yyyy-MM-dd');
            const mEnd = format(endOfMonth(targetDate), 'yyyy-MM-dd');
            const wStart = format(startOfWeek(targetDate, { weekStartsOn: 0 }), 'yyyy-MM-dd');
            const wEnd = format(endOfWeek(targetDate, { weekStartsOn: 0 }), 'yyyy-MM-dd');

            const [dailySum, dailyDet, weeklyCat, monthlyCat] = await Promise.all([
                repo.getDailySummary(userId, mStart, mEnd),
                repo.getDailyDetails(userId, mStart, mEnd),
                repo.getCategoryStats(userId, wStart, wEnd),
                repo.getCategoryStats(userId, mStart, mEnd)
            ]);

            // Map ข้อมูลให้ตรงกับ Frontend (dailySpendByDate: Record<string, number>)
            const dailySpendByDate: Record<string, number> = {};
            dailySum.forEach(row => {
                const dateKey = resolveDateKey(row.transaction_date);
                dailySpendByDate[dateKey] = Number(row.total_amount);
            });

            // Map ข้อมูลสำหรับ Popup (dailyDetailsByDate: Record<string, DailySpendDetail[]>)
            const dailyDetailsByDate: any = {};
            dailyDet.forEach(row => {
                const dateKey = resolveDateKey(row.transaction_date);
                if (!dailyDetailsByDate[dateKey]) dailyDetailsByDate[dateKey] = [];
                dailyDetailsByDate[dateKey].push({
                    date: dateKey,
                    time: row.transaction_time,
                    category: row.category_name,
                    amount: Number(row.amount)
                });
            });

            const formatData: DashboardStatsResponse = {
                dailySpendByDate,
                dailyDetailsByDate,
                weeklyCategoryData: weeklyCat.map((c: any) => ({ 
                    name: c.name, 
                    value: Number(c.value) 
                })),
                monthlyCategoryData: monthlyCat.map((c: any) => ({ 
                        name: c.name, 
                        value: Number(c.value) 
                })),
                weekRange: { start: wStart, end: wEnd },
                monthRange: { start: mStart, end: mEnd }
            };

            return formatData;
        }  catch (err) {
            throw err;
        } finally {
            if (conn) conn.release();
        }
    }
}
