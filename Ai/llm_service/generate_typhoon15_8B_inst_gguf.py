from build_analytics_summary import build_analytics_summary
from Clean_and_prompt import build_financial_prompt
from pydantic import BaseModel
from fastapi import FastAPI
import pandas as pd
from llama_cpp import Llama  # นำเข้าคลาสหลักสำหรับโหลดและรันโมเดล GGUF
import time                 # นำเข้าโมดูลสำหรับจับเวลาการทำงาน
import os
import uvicorn

app = FastAPI()
current_dir = os.path.dirname(os.path.abspath(__file__))
model_name = "llama-3-typhoon-v1.5-8b-instruct.Q4_K_M.gguf"
model_path = os.path.join(current_dir, model_name)

if not os.path.exists(model_path):
    raise FileNotFoundError(f"ไม่พบไฟล์โมเดลที่: {model_path} กรุณาตรวจสอบชื่อไฟล์ในโฟลเดอร์ llm_service")

class AnalysisRequest(BaseModel):
    transactions: list
    target: str
    period: str

@app.post("/analyze")
async def analyze(req: AnalysisRequest):
    try:
        start = time.time()

        df = pd.DataFrame(req.transactions)
        summery = build_analytics_summary(df, target_month=req.target, period=req.period)

        prompt = build_financial_prompt(summery)
        print(prompt)

        # =========================
        # 1) Load Model (4bit for 8GB GPU)
        # =========================
        # --- ขั้นตอนการโหลดโมเดล (Model Initialization) ---
        llm = Llama(
            model_path=model_path, # ระบุที่อยู่ไฟล์โมเดลในเครื่อง
            n_gpu_layers=-1, # ย้าย Layer ทั้งหมดไปที่ GPU (-1 คือทั้งหมด) เพื่อให้ประมวลผลเร็วขึ้นด้วย CUDA
            n_ctx=8192,      # กำหนดขนาดหน่วยความจำสำหรับการคุย (Context Window) รองรับสูงสุด 8192 tokens
            verbose=False    # ปิดการแสดงรายละเอียดการโหลดของระบบ (ทำให้ Output สะอาดตาขึ้น)
        )       

        messages = [# priority -> system -> user 
            {
                "role": "system",
                "content": "You are a professional financial analyst. Output language must be Thai only."
            },
            {
                "role": "user",
                "content": prompt
            }
        ]
        # --- การประมวลผลและสร้างคำตอบ (Inference) ---
        response = llm.create_chat_completion(
            messages=messages,   # ส่งชุดข้อความที่เตรียมไว้เข้าไป
            max_tokens=1024,     # จำกัดความยาวคำตอบสูงสุดไม่เกิน 1024 tokens
            temperature=0.3,     # กำหนดความสร้างสรรค์ (ค่าน้อย = ตอบตรงตัว/เน้นความจริง, ค่ามาก = ตอบแบบสร้างสรรค์)
            stop=["<|eot_id|>"]  # จุดหยุดอ่าน: บอกให้โมเดลหยุดเขียนเมื่อเจอ Token สิ้นสุดประโยค
        )

        analysis_text = response["choices"][0]["message"]["content"]
        latency = time.time() - start

        return {
            "status": "success",
            "analysis": analysis_text,
            "latency": f"{latency:.2f}s"
        }
    
    except Exception as e:
        print(f"Error: {str(e)}")
        return {"status": "error", "message": str(e)}

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
