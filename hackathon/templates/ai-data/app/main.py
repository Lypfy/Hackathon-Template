import io
import json
import logging
import os

import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from openai import APIError, AsyncOpenAI
from pydantic import BaseModel, Field

load_dotenv()
app = FastAPI(title="Hackathon AI / Data", version="0.1.0")
logger = logging.getLogger(__name__)
MAX_CSV_BYTES = 2 * 1024 * 1024


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=1, max_length=4000)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/generate")
async def generate(payload: GenerateRequest):
    prompt = payload.prompt.strip()
    if not prompt:
        raise HTTPException(422, "Prompt không được để trống.")
    key = os.getenv("OPENAI_API_KEY")
    if not key:
        raise HTTPException(503, "Chưa cấu hình OPENAI_API_KEY trong backend .env.")
    try:
        async with AsyncOpenAI(api_key=key, timeout=45, max_retries=0) as client:
            response = await client.responses.create(
                model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini"),
                instructions="Bạn là trợ lý hackathon. Trả lời ngắn gọn bằng tiếng Việt.",
                input=prompt,
                max_output_tokens=700,
            )
        return {"text": response.output_text}
    except APIError:
        logger.exception("AI provider request failed")
        raise HTTPException(502, "AI API gặp lỗi. Kiểm tra model, hạn mức và log backend.") from None


@app.post("/analyze")
def analyze(file: UploadFile = File(...)):
    try:
        content = file.file.read(MAX_CSV_BYTES + 1)
        if len(content) > MAX_CSV_BYTES:
            raise HTTPException(413, "CSV vượt quá 2 MB.")
        frame = pd.read_csv(io.BytesIO(content), encoding="utf-8-sig")
        if frame.empty:
            raise HTTPException(422, "CSV cần ít nhất một dòng dữ liệu.")
        numeric = frame.select_dtypes(include="number")
        # pandas serialization converts NaN / infinity to JSON null.
        stats = json.loads(numeric.describe().to_json()) if len(numeric.columns) else {}
        return {
            "rows": len(frame),
            "columns": list(frame.columns),
            "missing": {name: int(count) for name, count in frame.isna().sum().items()},
            "numeric_summary": stats,
        }
    except (UnicodeDecodeError, pd.errors.ParserError, pd.errors.EmptyDataError, ValueError):
        raise HTTPException(422, "Không đọc được CSV. Dùng UTF-8 và dấu phẩy phân tách cột.") from None
    finally:
        file.file.close()
