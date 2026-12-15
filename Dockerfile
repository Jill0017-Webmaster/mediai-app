FROM python:3.12-slim

# Install Tesseract OCR for scanned/image PDF support
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    libtesseract-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code, model artifacts, and sample PDF
COPY main.py generate_sample_report.py readmission_model.pkl scaler.pkl sample_patient_lab_report.pdf ./

EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
