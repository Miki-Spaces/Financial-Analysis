# coding: utf-8
import re


class TextExtractor:
    def __init__(self):
        # รวม pattern ไว้เป็น attribute (แก้ทีเดียวจบ)
        self.eng_name_pattern = r"\b(?:Mr|Ms|Mrs|Dr)\.?\s+[A-Z][a-z]+(?: [A-Z][a-z]+)?"
        self.thai_name_pattern = r"(?:นาย|นาง|นางสาว|น.ส.)\s?[ก-๙]+(?:\s[ก-๙])?"
        self.date_pattern = r"\d{1,2}\s*.\..\.\s*\d{2,4}"
        self.time_pattern = r"\d{1,2}:\d{1,2}"
        self.amount_pattern = r"\d+(?:,\d{3})*\.\d{2}"

    def extract_eng_name(self, text: str):
        return re.findall(self.eng_name_pattern, text)

    def extract_thai_name(self, text: str):
        return re.findall(self.thai_name_pattern, text)

    def extract_date(self, text: str):
        match = re.search(self.date_pattern, text)
        if match:
            data = re.sub(" ", "-", match.group())
            return data
        else:
            return "Not Found"

    def extract_time(self, text: str):
        match = re.search(self.time_pattern, text)
        if match:
            return match.group()
        else:
            return "Not Found"

    def extract_amount(self, text: str):
        match = re.search(self.amount_pattern, text)
        if match:
            return match.group()
        else:
            return "Not Found"
