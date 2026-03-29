import pandas as pd

class ThaiDateConverter:
    def __init__(self):
        # Dictionary สำหรับแปลงชื่อเดือนภาษาไทยเป็นตัวเลข
        self.thai_months = {
            "ม.ค.": 1, "ก.พ.": 2, "มี.ค.": 3, "เม.ย.": 4, "พ.ค.": 5, "มิ.ย.": 6,
            "ก.ค.": 7, "ส.ค.": 8, "ก.ย.": 9, "ต.ค.": 10, "พ.ย.": 11, "ธ.ค.": 12
        }

    def thai_date_to_date(self, date_str: str):
        """
        แปลงวันที่รูปแบบ '26-ม.ค.-68' -> datetime.date
        ถ้าแปลงไม่ได้ จะคืนค่า pd.NaT
        """
        try:
            # 1. แยกส่วนประกอบ
            day, month_name, year_short = date_str.split("-")

            # 2. แปลงเดือนเป็นตัวเลข
            month = self.thai_months[month_name]

            # 3. แปลงปี พ.ศ. (2 หลัก) -> ค.ศ.
            year_full = int(year_short) + 2500   # เช่น 68 -> 2568
            year_ce = year_full - 543            # 2568 -> 2025

            # 4. สร้างเป็น pandas Timestamp แล้วดึง date ออกมา
            return pd.Timestamp(year=year_ce, month=month, day=int(day)).date()

        except Exception:
            return pd.NaT
