import api from "./api";
import type { ChartDatum } from "../components/dashboard/ChartRenderer";
import axios from "axios";

export type DailySpendDetail = {
  date: string;
  time: string;
  category: string;
  description?: string;
  amount: number;
};

export type DashboardStatsResponse = {
  totalSlips: number;
  approved: number;
  pending: number;
  chartData: ChartDatum[];
  weeklyCategoryData?: ChartDatum[];
  monthlyCategoryData?: ChartDatum[];
  weekRange?: {
    start: string;
    end: string;
  };
  monthRange?: {
    start: string;
    end: string;
  };
  dailySpendByDate?: Record<string, number>;
  dailySpend?: Array<{
    date: string;
    amount: number;
  }>;
  dailyDetailsByDate?: Record<string, DailySpendDetail[]>;
  dailyDetails?: DailySpendDetail[];
};

export type SummarySelector = "M" | "W";

export type SummaryAnalyzePayload = {
  token: string;
  date: string;
  selector: SummarySelector;
};

export const getUserStats = (month?: string) => {
  // แก้ไข: ใส่ <{ data: DashboardStatsResponse }> เพื่อบอก axios ว่า 
  // response.data จะมีก้อน { data: result } อยู่ข้างใน
  return api
    .get<{ data: DashboardStatsResponse }>("/getdashboardstat", {
      params: month ? { month } : undefined,
    }) 
    .then(res => res.data) // เพิ่มบรรทัดนี้: เพื่อส่งเฉพาะ { data: result } ไปให้ Dashboard.tsx
    .catch((err: unknown) => {
      // โค้ดเดิมของคุณ
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        return api.get<{ data: DashboardStatsResponse }>("/getdashboardstat", {
          params: month ? { month } : undefined,
        }).then(res => res.data);
      }
      throw err;
    });
};

export const getAdminStats = () => {
  return api
    .get<{ data: DashboardStatsResponse }>("/getdashboardstat")
    .then(res => res.data) // เพิ่มบรรทัดนี้เช่นกัน
    .catch((err: unknown) => {
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        return api.get<{ data: DashboardStatsResponse }>("/getdashboardstat").then(res => res.data);
      }
      throw err;
    });
};

export const analyzeSummary = (payload: SummaryAnalyzePayload) => {
  return api.post("/analyze", payload);
};
