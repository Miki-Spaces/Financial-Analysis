from ocr_slip import OCRProcessor
from ex_text_regex import TextExtractor
from date_convert import ThaiDateConverter
# from fastapi import FastAPI

# image_path = "../image1.jpg"
ocr = OCRProcessor()

extract = TextExtractor()

date_convert = ThaiDateConverter()


# app = FastAPI()

# @app.get("/read")
# def use():  
#     row_text = ocr.extract_text_from_image(image_path)
#     ex_date = extract.extract_date(row_text)
#     date_con = date_convert.thai_date_to_date(ex_date)
#     ex_time = extract.extract_time(row_text)
#     ex_amount = extract.extract_amount(row_text)
#     data={
#         "date": date_con,
#         "time": ex_time,
#         "amount": ex_amount
#     }
#     return data

# #Open Server =>  uvicorn app:app --reload --port 8000


# main.py
from fastapi import FastAPI, UploadFile, File, HTTPException
import uvicorn
import time
import shutil
import os

app = FastAPI()

@app.post("/process-image")
async def process_image(file: UploadFile = File(...)):
    try:
        # 1. (Optional) Save ไฟล์ชั่วคราวเพื่อประมวลผล
        # หรือถ้า Library รองรับ bytes ก็อ่าน file.file.read() ได้เลย
        temp_filename = f"temp_{file.filename}"
        with open(temp_filename, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # 2. จำลองการประมวลผล (AI/Logic) - 10 วินาที
        # print("Start processing...")
        # time.sleep(10) 

        # เริ่มประมวลผล OCR
        row_text = ocr.extract_text_from_image(temp_filename)

        # Extract ข้อมูล
        ex_date = extract.extract_date(row_text)
        date_con = date_convert.thai_date_to_date(ex_date)
        ex_time = extract.extract_time(row_text)
        ex_amount = extract.extract_amount(row_text)
        
        # --- ใส่ Logic Python ของคุณตรงนี้ ---
        # result = my_model.predict(temp_filename)
        
        # 3. ลบไฟล์ทิ้งหลังใช้เสร็จ
        os.remove(temp_filename)

        # 4. ส่งผลลัพธ์กลับ
        return {
            "status": "success",
            "date": date_con,
            "time": ex_time,
            "amount": ex_amount
        }

    except Exception as e:
        print(f"Error: {e}") # Print log ดูใน Server ด้วย
        raise HTTPException(status_code=500, detail=str(e))
        
    finally:
        # 4. ลบไฟล์เสมอ ไม่ว่าจะสำเร็จหรือ error
        if os.path.exists(temp_filename):
            os.remove(temp_filename)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)