import base64
from typing import Any, Dict, List
import cv2
import numpy as np
from app.schemas import QuestionEvaluation


def annotate_omr_sheet(
    aligned_bgr: np.ndarray,
    raw_questions: List[Dict[str, Any]],
    evaluations: List[QuestionEvaluation],
) -> str:
    """
    Draws green (CORRECT), red (WRONG), and amber (UNATTEMPTED/AMBIGUOUS) ring
    overlays on the aligned OMR sheet and returns a base64-encoded JPEG string.
    """
    canvas = aligned_bgr.copy()

    for raw_q, ev in zip(raw_questions, evaluations):
        centers = raw_q["centers"]
        radius = max(8, raw_q["radius"] + 2)

        if ev.status == "CORRECT" and ev.selectedOption in centers:
            cv2.circle(canvas, centers[ev.selectedOption], radius, (16, 185, 129), 2)
        elif ev.status == "WRONG":
            if ev.selectedOption in centers:
                cv2.circle(canvas, centers[ev.selectedOption], radius, (239, 68, 68), 2)
            if ev.correctOption in centers:
                cv2.circle(canvas, centers[ev.correctOption], radius, (16, 185, 129), 2)
        elif ev.status in ("AMBIGUOUS", "BONUS") and ev.correctOption in centers:
            cv2.circle(canvas, centers[ev.correctOption], radius, (245, 158, 11), 2)
        elif ev.status == "UNATTEMPTED" and ev.correctOption in centers:
            cv2.circle(canvas, centers[ev.correctOption], radius, (59, 130, 246), 1)

    ok, buf = cv2.imencode(".jpg", canvas, [int(cv2.IMWRITE_JPEG_QUALITY), 85])
    if not ok:
        raise ValueError("Failed to encode annotated OMR image")

    b64 = base64.b64encode(buf.tobytes()).decode("utf-8")
    return f"data:image/jpeg;base64,{b64}"
