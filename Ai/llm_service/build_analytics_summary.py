import pandas as pd

def preprocess_data(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["date"] = pd.to_datetime(df["date"])
    df["amount"] = df["amount"].astype(float)
    df["category"] = df["category"].astype(str)
    return df

def compare_two_periods(current_df: pd.DataFrame, prev_df: pd.DataFrame) -> pd.DataFrame:
    """
    Compare category spending between two periods
    Return % change per category
    """
    cur = current_df.groupby("category")["amount"].sum()
    prev = prev_df.groupby("category")["amount"].sum()

    summary = pd.concat([cur, prev], axis=1)
    summary.columns = ["current", "previous"]
    summary = summary.fillna(0)

    # percent change
    summary["percent_change"] = summary.apply(
        lambda row: ((row["current"] - row["previous"]) / row["previous"] * 100)
        if row["previous"] > 0 else None,
        axis=1
    )

    return summary.reset_index()

def build_analytics_summary(df: pd.DataFrame, target_month: str,period: str):
    """
    target_month: '2026-02' format
    """
    df = preprocess_data(df)

    df["period"] = df["date"].dt.to_period(period)
    current_df = df[df["period"] == target_month]

    # หาเดือนก่อนหน้า
    current_period = pd.Period(target_month, freq=period.upper())
    prev_period = (current_period - 1)#.strftime("%Y-%m-%d")
    prev_df = df[df["period"] == prev_period]

    # basic stats
    total_spent = current_df["amount"].sum()
    daily_avg = current_df.groupby(current_df["date"].dt.date)["amount"].sum().mean()

    # category summary
    cat_sum = current_df.groupby("category")["amount"].sum().reset_index()

    # top category
    if len(cat_sum) > 0:
        top_category = cat_sum.sort_values("amount", ascending=False).iloc[0]["category"]
    else:
        top_category = None

    # compare with previous month
    if len(prev_df) > 0:
        compare_df = compare_two_periods(current_df, prev_df)
    else:
        compare_df = None

    # pack result for NLG
    result = {
        "month": current_period,
        "total_spent": float(total_spent),
        "daily_average": float(daily_avg) if pd.notna(daily_avg) else 0,
        "top_category": top_category,
        "category_summary": cat_sum.to_dict(orient="records"),
        "comparison": compare_df.to_dict(orient="records") if compare_df is not None else None
    }

    return result