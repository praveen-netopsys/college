from typing import Any, Dict, List, Optional, Tuple
import cv2
import numpy as np


def _preprocess_for_bubbles(aligned_bgr: np.ndarray) -> np.ndarray:
    """
    Uses CIELAB L-channel + CLAHE + Otsu thresholding so black/blue pen marks
    stand out cleanly against pink/magenta printed OMR grids.
    """
    lab = cv2.cvtColor(aligned_bgr, cv2.COLOR_BGR2LAB)
    l_channel, _, _ = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(l_channel)
    _, binary = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    return binary


def _circle_fill_ratio(binary: np.ndarray, cx: int, cy: int, radius: int) -> float:
    h, w = binary.shape
    mask = np.zeros((h, w), dtype=np.uint8)
    cv2.circle(mask, (cx, cy), max(2, radius), 255, -1)
    roi = cv2.bitwise_and(binary, binary, mask=mask)
    total_pixels = cv2.countNonZero(mask)
    if total_pixels == 0:
        return 0.0
    filled_pixels = cv2.countNonZero(roi)
    return round(filled_pixels / float(total_pixels), 4)


def _read_digit_grid(
    binary: np.ndarray,
    grid_cfg: Dict[str, Any],
    width: int,
    height: int,
    marked_ratio: float,
) -> str:
    digits: List[str] = []
    radius = int(grid_cfg["bubbleRadius"] * width)

    for col_idx in range(grid_cfg["digitsCount"]):
        cx = int((grid_cfg["startX"] + col_idx * grid_cfg["colStepX"]) * width)
        best_digit = "0"
        best_ratio = 0.0

        for row_idx in range(10):
            cy = int((grid_cfg["startY"] + row_idx * grid_cfg["rowStepY"]) * height)
            ratio = _circle_fill_ratio(binary, cx, cy, radius)
            if ratio > best_ratio:
                best_ratio = ratio
                best_digit = str(row_idx)

        digits.append(best_digit if best_ratio >= marked_ratio * 0.75 else "?")

    return "".join(digits)


def extract_omr_bubbles(
    aligned_bgr: np.ndarray, template: Dict[str, Any]
) -> Tuple[str, str, str, List[Dict[str, Any]]]:
    """
    Extracts Roll Number, Exam Centre Code, Question Booklet Code, and all
    125 question bubble fill ratios from the aligned OMR sheet.
    """
    h, w = aligned_bgr.shape[:2]
    binary = _preprocess_for_bubbles(aligned_bgr)

    marked_ratio = float(template["thresholds"]["markedRatio"])
    ambiguous_delta = float(template["thresholds"]["ambiguousDelta"])
    options: List[str] = template["options"]

    roll_number = _read_digit_grid(
        binary, template["rollNumberGrid"], w, h, marked_ratio
    )
    exam_centre_code = _read_digit_grid(
        binary, template["centreCodeGrid"], w, h, marked_ratio
    )
    booklet_code = _read_digit_grid(
        binary, template["bookletCodeGrid"], w, h, marked_ratio
    )

    ans_cfg = template["answerGrid"]
    col_xs: List[float] = ans_cfg["columnStartXs"]
    q_per_col: int = ans_cfg["questionsPerColumn"]
    radius = int(ans_cfg["bubbleRadius"] * w)

    raw_questions: List[Dict[str, Any]] = []

    for q_idx in range(ans_cfg["totalQuestions"]):
        q_no = q_idx + 1
        col = q_idx // q_per_col
        row = q_idx % q_per_col

        base_x = col_xs[col]
        cy = int((ans_cfg["startY"] + row * ans_cfg["rowStepY"]) * h)

        fill_ratios: Dict[str, float] = {}
        centers: Dict[str, Tuple[int, int]] = {}

        for opt_idx, opt_label in enumerate(options):
            cx = int((base_x + opt_idx * ans_cfg["optionStepX"]) * w)
            fill_ratios[opt_label] = _circle_fill_ratio(binary, cx, cy, radius)
            centers[opt_label] = (cx, cy)

        sorted_opts = sorted(fill_ratios.items(), key=lambda x: x[1], reverse=True)
        top_opt, top_val = sorted_opts[0]
        second_val = sorted_opts[1][1] if len(sorted_opts) > 1 else 0.0

        selected: Optional[str] = None
        is_ambiguous = False

        if top_val >= marked_ratio:
            if second_val >= marked_ratio or (top_val - second_val) < ambiguous_delta:
                is_ambiguous = True
            else:
                selected = top_opt

        confidence = min(1.0, max(0.0, round((top_val - second_val) / max(marked_ratio, 0.1), 3)))
        if selected is None and not is_ambiguous:
            confidence = round(1.0 - top_val, 3)

        raw_questions.append(
            {
                "questionNo": q_no,
                "selectedOption": selected,
                "isAmbiguous": is_ambiguous,
                "fillRatios": fill_ratios,
                "centers": centers,
                "radius": radius,
                "confidence": confidence,
            }
        )

    return roll_number, exam_centre_code, booklet_code, raw_questions
