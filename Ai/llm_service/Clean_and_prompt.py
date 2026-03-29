import math

def clean_comparison(comparison_list):
    cleaned = []
    for item in comparison_list:
        percent = item["percent_change"]

        if percent is None or (isinstance(percent, float) and math.isnan(percent)):
            percent_text = "ไม่มีข้อมูลเดือนก่อนหน้า"
        else:
            percent_text = f"{percent:.2f}%"

        cleaned.append({
            "category": item["category"],
            "current": item["current"],
            "previous": item["previous"],
            "percent_text": percent_text
        })

    return cleaned

def build_financial_prompt(data):

    comparison_clean = clean_comparison(data["comparison"])

    # หมวดสรุป
    category_lines = ""
    for c in data["category_summary"]:
        category_lines += f"- {c['category']}: {c['amount']:.2f} บาท\n"

    # เปรียบเทียบ
    comparison_lines = ""
    for c in comparison_clean:
        comparison_lines += (
            f"- {c['category']}: เดือนนี้ {c['current']:.2f} บาท "
            f"(เดือนก่อน {c['previous']:.2f} บาท) "
            f"เปลี่ยนแปลง {c['percent_text']}\n"
        )

    prompt = f"""
คุณคือ AI Financial Analyst มืออาชีพ
หน้าที่ของคุณคือวิเคราะห์ข้อมูลรายจ่ายรายเดือนและให้ insight เชิงพฤติกรรมอย่างแม่นยำ

ข้อมูลรายเดือน:
เดือน: {data['month']}
ยอดใช้จ่ายรวม: {data['total_spent']:.2f} บาท
ค่าเฉลี่ยต่อวัน: {data['daily_average']:.2f} บาท
หมวดใช้จ่ายสูงสุด: {data['top_category']}

สรุปยอดรายหมวด:
{category_lines}

เปรียบเทียบกับเดือนก่อน:
{comparison_lines}

ข้อกำหนด:
- ห้ามสร้างตัวเลขใหม่
- วิเคราะห์จากข้อมูลนี้เท่านั้น
- ระบุแนวโน้มที่เพิ่มขึ้นหรือลดลงอย่างมีนัยสำคัญ
- ประเมินระดับความเสี่ยง (ต่ำ/ปานกลาง/สูง)
- เสนอคำแนะนำที่ปฏิบัติได้จริง
- เขียนเป็นภาษาไทยมืออาชีพ 6-10 ประโยค

ก่อนเขียนรายงาน ให้คิดวิเคราะห์ข้อมูลอย่างเป็นขั้นตอนในใจ
แต่แสดงผลลัพธ์เฉพาะรายงานสุดท้าย

"""

    return prompt

# - ห้ามสร้างตัวเลขใหม่
# - วิเคราะห์แนวโน้มเชิงพฤติกรรม
# - ระบุความเสี่ยงการใช้จ่าย (ต่ำ/ปานกลาง/สูง)
# - ให้คำแนะนำที่ปฏิบัติได้จริง
# - เขียน 6-10 ประโยค

# จัดรูปแบบคำตอบเป็น:
# 1. Executive Summary
# 2. Trend Analysis
# 3. Risk Assessment
# 4. Recommendation

# ข้อกำหนด:
# - ห้ามสร้างตัวเลขใหม่
# - วิเคราะห์จากข้อมูลนี้เท่านั้น
# - ระบุแนวโน้มที่เพิ่มขึ้นหรือลดลงอย่างมีนัยสำคัญ
# - ประเมินระดับความเสี่ยง (ต่ำ/ปานกลาง/สูง)
# - เสนอคำแนะนำที่ปฏิบัติได้จริง
# - เขียนเป็นภาษาไทยมืออาชีพ 6-10 ประโยค

# ก่อนเขียนรายงาน ให้คิดวิเคราะห์ข้อมูลอย่างเป็นขั้นตอนในใจ
# แต่แสดงผลลัพธ์เฉพาะรายงานสุดท้าย