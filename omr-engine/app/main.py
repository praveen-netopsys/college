import json
import os
from pathlib import Path
from typing import List, Optional
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.schemas import AnswerKeySet, EvaluateOmrResponse, MarkingScheme, ParseKeyResponse
from app.services.annotator import annotate_omr_sheet
from app.services.bubble_reader import extract_omr_bubbles
from app.services.grader import grade_omr_responses
from app.services.key_parser import parse_answer_key_file
from app.services.omr_aligner import align_omr_sheet, load_image_from_bytes
from app.services.scanner_bridge import acquire_sheet_from_scanner, list_connected_scanners

TEMPLATES_DIR = Path(__file__).resolve().parent / "templates"
INTERNAL_API_KEY = os.getenv("OMR_ENGINE_API_KEY", "edupulse-omr-internal-key")

app = FastAPI(title="Vizag Sainik Academy AI OMR Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def verify_internal_key(x_internal_api_key: Optional[str] = Header(default=None)):
    if INTERNAL_API_KEY and x_internal_api_key != INTERNAL_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid internal API key")


def load_template(template_id: str) -> dict:
    tpl_path = TEMPLATES_DIR / f"{template_id}.json"
    if not tpl_path.exists():
        raise HTTPException(status_code=404, detail=f"OMR template '{template_id}' not found")
    return json.loads(tpl_path.read_text(encoding="utf-8"))


@app.get("/health")
def health():
    return {"status": "ok", "service": "omr-engine"}


@app.get("/api/omr/templates", dependencies=[Depends(verify_internal_key)])
def list_templates():
    templates = []
    for f in TEMPLATES_DIR.glob("*.json"):
        data = json.loads(f.read_text(encoding="utf-8"))
        templates.append(
            {
                "templateId": data["templateId"],
                "name": data["name"],
                "totalQuestions": data["answerGrid"]["totalQuestions"],
            }
        )
    return {"templates": templates}


@app.post(
    "/api/omr/parse-key",
    response_model=ParseKeyResponse,
    dependencies=[Depends(verify_internal_key)],
)
async def parse_key(
    file: UploadFile = File(...),
    templateId: str = Form(default="vizag_sainik_200_5col"),
):
    file_bytes = await file.read()
    return await parse_answer_key_file(file_bytes, file.filename or "key.csv", templateId)


@app.post(
    "/api/omr/evaluate",
    response_model=EvaluateOmrResponse,
    dependencies=[Depends(verify_internal_key)],
)
async def evaluate_sheet(
    file: UploadFile = File(...),
    templateId: str = Form(default="aissee_125_5col"),
    answerSetsJson: str = Form(...),
    correctMarks: float = Form(default=4.0),
    negativeMarks: float = Form(default=1.0),
    unattemptedMarks: float = Form(default=0.0),
    overrideSetCode: Optional[str] = Form(default=None),
):
    template = load_template(templateId)
    raw_sets = json.loads(answerSetsJson)
    answer_sets: List[AnswerKeySet] = [AnswerKeySet(**s) for s in raw_sets]
    scheme = MarkingScheme(
        correctMarks=correctMarks,
        negativeMarks=negativeMarks,
        unattemptedMarks=unattemptedMarks,
    )

    file_bytes = await file.read()
    img = load_image_from_bytes(file_bytes, file.filename or "sheet.jpg")
    aligned, alignment_method = align_omr_sheet(
        img, template["canonicalWidth"], template["canonicalHeight"]
    )
    roll_no, centre_code, booklet_code, paper_code, raw_questions = extract_omr_bubbles(
        aligned, template
    )
    detected_set, evaluations, summary = grade_omr_responses(
        raw_questions, answer_sets, booklet_code, scheme, overrideSetCode or paper_code
    )
    annotated_b64 = annotate_omr_sheet(aligned, raw_questions, evaluations)

    return EvaluateOmrResponse(
        templateId=templateId,
        rollNumber=roll_no,
        examCentreCode=centre_code,
        bookletCode=booklet_code,
        detectedSet=detected_set,
        alignmentMethod=alignment_method,
        questions=evaluations,
        annotatedImageBase64=annotated_b64,
        **summary,
    )


@app.get("/api/omr/scanner/devices", dependencies=[Depends(verify_internal_key)])
def scanner_devices():
    return {"devices": list_connected_scanners()}


@app.post(
    "/api/omr/scanner/acquire-and-evaluate",
    response_model=EvaluateOmrResponse,
    dependencies=[Depends(verify_internal_key)],
)
async def acquire_and_evaluate(
    deviceId: Optional[str] = Form(default=None),
    templateId: str = Form(default="aissee_125_5col"),
    answerSetsJson: str = Form(...),
    correctMarks: float = Form(default=4.0),
    negativeMarks: float = Form(default=1.0),
    unattemptedMarks: float = Form(default=0.0),
    overrideSetCode: Optional[str] = Form(default=None),
):
    try:
        file_bytes, filename = acquire_sheet_from_scanner(deviceId)
    except (FileNotFoundError, RuntimeError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    template = load_template(templateId)
    raw_sets = json.loads(answerSetsJson)
    answer_sets: List[AnswerKeySet] = [AnswerKeySet(**s) for s in raw_sets]
    scheme = MarkingScheme(
        correctMarks=correctMarks,
        negativeMarks=negativeMarks,
        unattemptedMarks=unattemptedMarks,
    )

    img = load_image_from_bytes(file_bytes, filename)
    aligned, alignment_method = align_omr_sheet(
        img, template["canonicalWidth"], template["canonicalHeight"]
    )
    roll_no, centre_code, booklet_code, paper_code, raw_questions = extract_omr_bubbles(
        aligned, template
    )
    detected_set, evaluations, summary = grade_omr_responses(
        raw_questions, answer_sets, booklet_code, scheme, overrideSetCode or paper_code
    )
    annotated_b64 = annotate_omr_sheet(aligned, raw_questions, evaluations)

    return EvaluateOmrResponse(
        templateId=templateId,
        rollNumber=roll_no,
        examCentreCode=centre_code,
        bookletCode=booklet_code,
        detectedSet=detected_set,
        alignmentMethod=alignment_method,
        questions=evaluations,
        annotatedImageBase64=annotated_b64,
        **summary,
    )
