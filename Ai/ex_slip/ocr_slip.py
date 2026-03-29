import easyocr
import cv2

class OCRProcessor:
    def __init__(self, languages=['th'], gpu=True, max_width=1600):
        # สร้าง reader ครั้งเดียว ใช้ซ้ำได้
        self.reader = easyocr.Reader(languages, gpu=gpu)
        self.max_width = max_width

    def resize_limit(self, img, max_width=None):
        if max_width is None:
            max_width = self.max_width

        h, w = img.shape[:2]
        if w > max_width:
            scale = max_width / w
            img = cv2.resize(
                img,
                None,
                fx=scale,
                fy=scale,
                interpolation=cv2.INTER_AREA
            )
        return img

    def preprocess_image(self, image_path):
        img = cv2.imread(image_path)
        if img is None:
            raise ValueError(f"Cannot read image: {image_path}")

        # 1. แปลงเป็น grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # 2. จำกัดขนาดภาพ
        gray = self.resize_limit(gray)

        # 3. ขยายถ้าภาพเล็ก
        h, w = gray.shape
        if w < 600:
            gray = cv2.resize(
                gray,
                None,
                fx=1.7,
                fy=1.7,
                interpolation=cv2.INTER_CUBIC
            )

        # 4. ลด noise
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)

        # 5. threshold แยกตัวหนังสือออกจากพื้นหลัง
        _, thresh = cv2.threshold(
            blurred,
            0,
            255,
            cv2.THRESH_BINARY + cv2.THRESH_OTSU
        )

        return thresh

    def extract_text_from_image(self, image_path):
        img = self.preprocess_image(image_path)
        text_list = self.reader.readtext(img, detail=0)
        return ' '.join(text_list)
