import requests
import pandas as pd

def get_data_from_api():
    # URL ของ API ที่คุณรัน Node.js ไว้ (เช่น localhost:3000)
    url = "http://localhost:3000/gettransactiondata" 
    
    try:
        response = requests.get(url)
        response.raise_for_status() # ตรวจสอบว่า request สำเร็จ (200 OK)
        
        # รับข้อมูล JSON
        data = response.json()
        
        # แปลงเป็น DataFrame (เพื่อให้จัดการข้อมูลง่ายเหมือน Excel)
        df = pd.DataFrame(data)
        
        # ตัวอย่าง: แปลงคอลัมน์ date เป็น datetime object
        df['date'] = pd.to_datetime(df['date'])
        
        return df

    except requests.exceptions.RequestException as e:
        print(f"Error fetching data: {e}")
        return None

# เรียกใช้งาน
df = get_data_from_api()

if df is not None:
    print("--- ข้อมูล 5 แถวแรก ---")
    # print(df)
    
    # # ลองคำนวณยอดรวมแยกตาม Category
    # summary = df.groupby('category')['amount'].sum()
    # print("\n--- สรุปยอดใช้จ่ายตามหมวดหมู่ ---")
    # print(summary)