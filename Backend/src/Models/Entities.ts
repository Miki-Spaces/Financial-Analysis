export interface User {
    user_id?: number;
    role: string;
    user_name: string;
    full_name: string;
    email: string;
    password: string;
    create_at?: Date;
}

export interface Category {
    category_id?: number;
    name: string;
}

export interface Transaction {
    transaction_id?: number;
    user_id: number;
    category_id: number;
    amount: number;
    transaction_date: Date;
    transaction_time: string;
    create_at?: Date;
}

export interface Transaction_demo {
    transaction_id?: number;
    amount: number;
    transaction_date: Date;
    transaction_time: string;
    create_at?: Date;
}

export interface TransactionDict {
    date: string;
    time: string;
    amount: number;
    category: string;
}

export interface DailySummaryRow {
    transaction_date: Date | string; 
    total_amount: number | string; 
}

export interface DailyDetailRow {
    transaction_date: Date | string;
    transaction_time: string;  
    category_name: string;      
    amount: number | string;
}

export interface CategoryStatRow {
    name: string;              
    value: number | string;        
}

export interface DashboardStatsResponse {
  dailySpendByDate: Record<string, number>;
  dailyDetailsByDate: Record<string, DailyDetailRow[]>;
  weeklyCategoryData: { name: string; value: number }[];
  monthlyCategoryData: { name: string; value: number }[];
  weekRange: { start: string; end: string };
  monthRange: { start: string; end: string };
}