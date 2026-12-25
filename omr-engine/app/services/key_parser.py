import csv
import io
import json
import os
import re
from pathlib import Path
from typing import Dict, List
import fitz  # PyMuPDF
import httpx
import openpyxl
from app.schemas import AnswerKeySet, ParseKeyResponse
from app.services.bubble_reader import extract_omr_bubbles
from app.services.omr_aligner import align_omr_sheet, load_image_from_bytes

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"


def _parse_csv_bytes(file_bytes: bytes) -> ParseKeyResponse:
    text = file_bytes.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text))
    sets_map: Dict[str, Dict[str, str]] = {}
    max_q = 0

    for row in reader:
        norm = {k.strip().lower(): (v or "").strip() for k, v in row.items() if k}
        q_str = norm.get("qno") or norm.get("question") or norm.get("q") or norm.get("questionno")
        if not q_str or not q_str.isdigit():
            continue
        q_num = int(q_str)
        max_q = max(max_q, q_num)

        for key, val in norm.items():
            if key in ("qno", "question", "q", "questionno") or not val:
                continue
            set_name = key.replace("set", "").strip().upper() or "A"
            sets_map.setdefault(set_name, {})[str(q_num)] = val.upper()

    sets = [AnswerKeySet(setCode=code, answers=ans) for code, ans in sorted(sets_map.items())]
    return ParseKeyResponse(sets=sets, totalQuestions=max_q, sourceType="CSV")


def _parse_excel_bytes(file_bytes: bytes) -> ParseKeyResponse:
    wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
    ws = wb.active
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return ParseKeyResponse(sets=[], totalQuestions=0, sourceType="EXCEL", warnings=["Empty sheet"])

    headers = [str(h or "").strip() for h in rows[0]]
    sets_map: Dict[str, Dict[str, str]] = {}
    max_q = 0

    for row in rows[1:]:
        if not row or row[0] is None:
            continue
        q_str = str(row[0]).strip()
        if not q_str.isdigit():
            continue
        q_num = int(q_str)
        max_q = max(max_q, q_num)

        for idx in range(1, len(headers)):
            if idx >= len(row) or row[idx] is None:
                continue
            set_name = headers[idx].replace("Set", "").replace("set", "").strip().upper() or f"SET{idx}"
            sets_map.setdefault(set_name, {})[str(q_num)] = str(row[idx]).strip().upper()

    sets = [AnswerKeySet(setCode=code, answers=ans) for code, ans in sorted(sets_map.items())]
    return ParseKeyResponse(sets=sets, totalQuestions=max_q, sourceType="EXCEL")


def _extract_pairs_from_text(text: str) -> Dict[str, str]:
    pairs: Dict[str, str] = {}
    for match in re.finditer(r"\b(\d{1,3})\s*[:.\-)]\s*([A-Da-d])\b", text):
        q_no = str(int(match.group(1)))
        pairs[q_no] = match.group(2).upper()
    return pairs


async def parse_answer_key_file(
    file_bytes: bytes, filename: str, template_id: str = "vizag_sainik_200_5col"
) -> ParseKeyResponse:
    lower = filename.lower()
    if lower.endswith(".csv"):
        return _parse_csv_bytes(file_bytes)
    if lower.endswith(".xlsx") or lower.endswith(".xls"):
        return _parse_excel_bytes(file_bytes)
    if lower.endswith(".json"):
        raw = json.loads(file_bytes.decode("utf-8"))
        sets = [AnswerKeySet(**s) for s in raw.get("sets", [])]
        max_q = max((len(s.answers) for s in sets), default=0)
        return ParseKeyResponse(sets=sets, totalQuestions=max_q, sourceType="JSON")

    if lower.endswith(".pdf"):
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        full_text = "\n".join(page.get_text() for page in doc)
        answers = _extract_pairs_from_text(full_text)
        if answers:
            return ParseKeyResponse(
                sets=[AnswerKeySet(setCode="A", answers=answers)],
                totalQuestions=len(answers),
                sourceType="PDF_TEXT",
            )

    # Try Master OMR Sheet extraction via OpenCV (for filled OMR answer sheets uploaded as key)
    tpl_path = TEMPLATES_DIR / f"{template_id}.json"
    if tpl_path.exists() and (
        lower.endswith(".pdf")
        or lower.endswith(".png")
        or lower.endswith(".jpg")
        or lower.endswith(".jpeg")
        or lower.endswith(".webp")
    ):
        try:
            template = json.loads(tpl_path.read_text(encoding="utf-8"))
            img = load_image_from_bytes(file_bytes, filename)
            aligned, _ = align_omr_sheet(
                img, template["canonicalWidth"], template["canonicalHeight"]
            )
            _, _, _, paper_code, raw_questions = extract_omr_bubbles(aligned, template)
            omr_answers = {
                str(q["questionNo"]): q["selectedOption"]
                for q in raw_questions
                if q["selectedOption"]
            }
            if len(omr_answers) >= 5:
                set_code = paper_code or "A"
                return ParseKeyResponse(
                    sets=[AnswerKeySet(setCode=set_code, answers=omr_answers)],
                    totalQuestions=len(omr_answers),
                    sourceType="OMR_MASTER_SHEET",
                )
        except Exception:
            pass

    # Optional Multimodal AI Vision fallback for scanned key images/PDFs when GEMINI_API_KEY is configured
    gemini_key = os.getenv("GEMINI_API_KEY")
    if gemini_key:
        import base64

        b64 = base64.b64encode(file_bytes).decode("utf-8")
        mime = "application/pdf" if lower.endswith(".pdf") else "image/jpeg"
        prompt = (
            "Extract all question numbers and correct answer options (A, B, C, or D) "
            "grouped by Set code (e.g. A, B, C, D) as strict JSON: "
            '{"sets":[{"setCode":"A","answers":{"1":"A"}}]}.'
        )
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={gemini_key}"
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inline_data": {"mime_type": mime, "data": b64}},
                    ]
                }
            ]
        }
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(url, json=payload)
            if resp.status_code == 200:
                text_out = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                json_match = re.search(r"\{.*\}", text_out, re.DOTALL)
                if json_match:
                    parsed = json.loads(json_match.group(0))
                    sets = [AnswerKeySet(**s) for s in parsed.get("sets", [])]
                    return ParseKeyResponse(
                        sets=sets,
                        totalQuestions=max((len(s.answers) for s in sets), default=0),
                        sourceType="AI_VISION",
                    )

    return ParseKeyResponse(
        sets=[],
        totalQuestions=0,
        sourceType="UNPARSED",
        warnings=[
            "Could not extract answer pairs automatically. Upload CSV/XLSX or set GEMINI_API_KEY for scanned key vision parsing."
        ],
    )
