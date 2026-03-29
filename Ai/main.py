from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
import uvicorn
import pandas as pd
import time
import shutil
import os
from llama_cpp import Llama

# --- Import ส่วนงานของคุณ ---
# ส่วน OCR
from ex_slip.ocr_slip import OCRProcessor
from ex_slip.ex_text_regex import TextExtractor
from ex_slip.date_convert import ThaiDateConverter
# ส่วน AI Analysis
from llm_service.build_analytics_summary import build_analytics_summary
from llm_service.Clean_and_prompt import build_financial_prompt

app = FastAPI()

# --- 1. Model Initialization (โหลดไว้ที่ Global เพื่อให้โหลดครั้งเดียว) ---
current_dir = os.path.dirname(os.path.abspath(__file__))
model_path = os.path.join(current_dir, "llm_service", "llama-3-typhoon-v1.5-8b-instruct.Q4_K_M.gguf")

print("กำลังโหลดโมเดล AI... กรุณารอครู่หนึ่ง")
llm = Llama(
    model_path=model_path,
    n_gpu_layers=-1, # ใช้ GPU ทั้งหมด
    n_ctx=8192,
    verbose=False
)
print("โหลดโมเดลสำเร็จ!")

# เตรียม Class สำหรับ OCR
ocr = OCRProcessor()
extract = TextExtractor()
date_convert = ThaiDateConverter()

# --- 2. Data Structure สำหรับ LLM ---
class AnalysisRequest(BaseModel):
    transactions: list
    target: str
    period: str

# --- 3. Routes ---

# เส้นทางที่ 1: วิเคราะห์ข้อมูลการเงินด้วย AI (เรียกจาก TransactionService.ts)
@app.post("/analyze")
async def analyze_finance(req: AnalysisRequest):
    try:
        start = time.time()
        df = pd.DataFrame(req.transactions)
        
        # เตรียมข้อมูลและ Prompt
        summery = build_analytics_summary(df, target_month=req.target, period=req.period)
        prompt = build_financial_prompt(summery)

        messages = [
            {"role": "system", "content": "You are a professional financial analyst. Output language must be Thai only."},
            {"role": "user", "content": prompt}
        ]

        response = llm.create_chat_completion(
            messages=messages,
            max_tokens=1024,
            temperature=0.3,
            stop=["<|eot_id|>"]
        )

        analysis_text = response["choices"][0]["message"]["content"]
        return {
            "status": "success",
            "analysis": analysis_text,
            "latency": f"{time.time() - start:.2f}s"
        }
    except Exception as e:
        return {"status": "error", "message": str(e)}

# เส้นทางที่ 2: อ่านสลิปด้วย OCR
@app.post("/process-image")
async def process_image(file: UploadFile = File(...)):
    temp_filename = f"temp_{file.filename}"
    try:
        with open(temp_filename, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        # เริ่มประมวลผล OCR
        row_text = ocr.extract_text_from_image(temp_filename)

        # Extract ข้อมูลจากสลิป
        ex_date = extract.extract_date(row_text)
        date_con = date_convert.thai_date_to_date(ex_date)
        ex_time = extract.extract_time(row_text)
        ex_amount = extract.extract_amount(row_text)
        
        return {
            "status": "success",
            "date": date_con,
            "time": ex_time,
            "amount": ex_amount
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_filename):
            os.remove(temp_filename)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)