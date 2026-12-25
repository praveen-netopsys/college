from typing import Any, Dict, List, Optional, Tuple
import cv2
import numpy as np


def _preprocess_for_bubbles(aligned_bgr: np.ndarray) -> np.ndarray:
    """
    Industrial OMR 'Red-Dropout' preprocessing:
    Extracts the Red channel (BGR index 2) where red/pink/magenta printed OMR
    circle outlines and letters appear bright (near paper white), while blue
    and black pen marks appear dark, then applies CLAHE + Otsu thresholding.
    """
    red_channel = aligned_bgr[:, :, 2]
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(red_channel)
    _, binary = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    cleaned = cv2.morphologyEx(binary, cv2.MORPH_OPEN, kernel)
    return cleaned


def _circle_fill_ratio(binary: np.ndarray, cx: int, cy: int, radius: int) -> float:
    h, w = binary.shape
    mask = np.zeros((h, w), dtype=np.uint8)
    inner_r = max(2, int(radius * 0.85))
    cv2.circle(mask, (cx, cy), inner_r, 255, -1)
    roi = cv2.bitwise_and(binary, binary, mask=mask)
    total_pixels = cv2.countNonZero(mask)
    if total_pixels == 0:
        return 0.0
    filled_pixels = cv2.countNonZero(roi)
    return round(filled_pixels / float(total_pixels), 4)


def _read_digit_grid(
    binary: np.ndarray,
    grid_cfg: Dict[str, Any],
    digits_labels: List[str],
    width: int,
    height: int,
    marked_ratio: float,
) -> str:
    digits: List[str] = []
    radius = int(grid_cfg["bubbleRadius"] * width)

    for col_idx in range(grid_cfg["digitsCount"]):
        cx = int((grid_cfg["startX"] + col_idx * grid_cfg["colStepX"]) * width)
        best_digit = digits_labels[0]
        best_ratio = 0.0

        for row_idx, label in enumerate(digits_labels):
            cy = int((grid_cfg["startY"] + row_idx * grid_cfg["rowStepY"]) * height)
            ratio = _circle_fill_ratio(binary, cx, cy, radius)
            if ratio > best_ratio:
                best_ratio = ratio
                best_digit = label

        digits.append(best_digit if best_ratio >= marked_ratio * 0.65 else "?")

    return "".join(digits)


def _read_paper_code(
    binary: np.ndarray,
    paper_cfg: Optional[Dict[str, Any]],
    width: int,
    height: int,
    marked_ratio: float,
) -> Optional[str]:
    if not paper_cfg:
        return None
    cx = int(paper_cfg["x"] * width)
    radius = int(paper_cfg["bubbleRadius"] * width)
    best_code: Optional[str] = None
    best_ratio = 0.0

    for idx, code in enumerate(paper_cfg["codes"]):
        cy = int((paper_cfg["startY"] + idx * paper_cfg["rowStepY"]) * height)
        ratio = _circle_fill_ratio(binary, cx, cy, radius)
        if ratio > best_ratio:
            best_ratio = ratio
            best_code = code

    return best_code if best_ratio >= marked_ratio * 0.65 else None


def _cluster_1d(values: List[float], tol: float) -> List[float]:
    if not values:
        return []
    sorted_vals = sorted(values)
    clusters: List[List[float]] = [[sorted_vals[0]]]
    for v in sorted_vals[1:]:
        if v - clusters[-1][-1] <= tol:
            clusters[-1].append(v)
        else:
            clusters.append([v])
    return [float(np.median(c)) for c in clusters]


def _detect_40_block_grid(
    aligned_bgr: np.ndarray,
) -> Optional[Tuple[List[List[Tuple[float, float, float, float]]], float, float]]:
    """
    Auto-calibrates the 5 columns x 8 block rows directly from the printed
    red/dark block rectangles using the Green channel, so both full-sheet
    scans and cropped answer-grid scans align with sub-millimeter accuracy.
    """
    h, w = aligned_bgr.shape[:2]
    green = aligned_bgr[:, :, 1]
    th = cv2.adaptiveThreshold(
        green, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 25, 10
    )
    cnts, _ = cv2.findContours(th, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)

    candidates: List[Tuple[int, int, int, int]] = []
    min_bw, max_bw = int(w * 0.125), int(w * 0.23)
    min_bh, max_bh = int(h * 0.072), int(h * 0.15)

    for c in cnts:
        x, y, cw, ch = cv2.boundingRect(c)
        if min_bw <= cw <= max_bw and min_bh <= ch <= max_bh:
            candidates.append((x, y, cw, ch))

    # Keep only outer block boxes (reject inner ABCD sub-boxes whose width is ~78% of outer)
    max_observed_bw = max((b[2] for b in candidates), default=0)
    outer_candidates = [b for b in candidates if b[2] >= max_observed_bw * 0.88]
    if len(outer_candidates) < 10:
        outer_candidates = candidates

    outer_candidates.sort(key=lambda b: b[2] * b[3], reverse=True)
    raw_boxes: List[Tuple[int, int, int, int]] = []
    for x, y, cw, ch in outer_candidates:
        if not any(abs(x - bx) < 40 and abs(y - by) < 35 for bx, by, _, _ in raw_boxes):
            raw_boxes.append((x, y, cw, ch))

    if len(raw_boxes) < 15:
        return None

    med_bw = float(np.median([b[2] for b in raw_boxes]))
    med_bh = float(np.median([b[3] for b in raw_boxes]))

    col_xs = _cluster_1d([float(b[0]) for b in raw_boxes], tol=med_bw * 0.45)
    row_ys = _cluster_1d([float(b[1]) for b in raw_boxes], tol=med_bh * 0.45)

    if len(col_xs) != 5 or len(row_ys) != 8:
        return None

    # Use uniform outer-box (med_bw, med_bh) across all 40 cells so inner sub-boxes never shift coordinates
    grid: List[List[Tuple[float, float, float, float]]] = []
    for ry in row_ys:
        row_blocks: List[Tuple[float, float, float, float]] = []
        for cx in col_xs:
            match = next(
                (
                    b
                    for b in raw_boxes
                    if abs(b[0] - cx) <= med_bw * 0.25 and abs(b[1] - ry) <= med_bh * 0.25
                ),
                None,
            )
            bx = float(match[0]) if match else cx
            by = float(match[1]) if match else ry
            row_blocks.append((bx, by, med_bw, med_bh))
        grid.append(row_blocks)

    return grid, med_bw, med_bh


def extract_omr_bubbles(
    aligned_bgr: np.ndarray, template: Dict[str, Any]
) -> Tuple[str, str, str, Optional[str], List[Dict[str, Any]]]:
    """
    Extracts Roll Number, Exam Centre Code, Question Booklet Code, Paper Code (A/B/C/D),
    and all question bubble fill ratios. Uses 40-block auto-calibration for grouped_blocks
    layouts when blocks are detected, with template fallback.
    """
    h, w = aligned_bgr.shape[:2]
    binary = _preprocess_for_bubbles(aligned_bgr)

    marked_ratio = float(template["thresholds"]["markedRatio"])
    ambiguous_delta = float(template["thresholds"]["ambiguousDelta"])
    options: List[str] = template["options"]
    digits_labels: List[str] = template.get(
        "digits", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"]
    )

    roll_number = _read_digit_grid(
        binary, template["rollNumberGrid"], digits_labels, w, h, marked_ratio
    )
    exam_centre_code = _read_digit_grid(
        binary, template["centreCodeGrid"], digits_labels, w, h, marked_ratio
    )
    booklet_code = _read_digit_grid(
        binary, template["bookletCodeGrid"], digits_labels, w, h, marked_ratio
    )
    paper_code = _read_paper_code(
        binary, template.get("paperCodeGrid"), w, h, marked_ratio
    )

    ans_cfg = template["answerGrid"]
    col_xs: List[float] = ans_cfg["columnStartXs"]
    default_radius = int(ans_cfg["bubbleRadius"] * w)
    layout = ans_cfg.get("layout", "continuous")

    auto_grid = _detect_40_block_grid(aligned_bgr) if layout == "grouped_blocks" else None

    raw_questions: List[Dict[str, Any]] = []
    total_q = int(ans_cfg["totalQuestions"])

    for q_idx in range(total_q):
        q_no = q_idx + 1
        centers: Dict[str, Tuple[int, int]] = {}
        fill_ratios: Dict[str, float] = {}
        radius = default_radius

        if layout == "grouped_blocks":
            q_per_block = int(ans_cfg["questionsPerBlock"])
            cols = int(ans_cfg["columns"])
            band = q_idx // (cols * q_per_block * 2)
            in_band = q_idx % (cols * q_per_block * 2)
            col = in_band // (q_per_block * 2)
            sub_block = (in_band % (q_per_block * 2)) // q_per_block
            block_idx = band * 2 + sub_block
            row = in_band % q_per_block

            if auto_grid is not None:
                grid_blocks, _, _ = auto_grid
                bx, by, bw, bh = grid_blocks[block_idx][col]
                abcd_x0 = bx + bw * 0.21
                abcd_w = bw * 0.79
                grid_y0 = by + bh * 0.22
                grid_h = bh * 0.78
                radius = max(4, int(abcd_w * 0.075))
                cy = int(grid_y0 + (row + 0.5) * (grid_h / 5.0))
                for opt_idx, opt_label in enumerate(options):
                    cx = int(abcd_x0 + (opt_idx + 0.5) * (abcd_w / 4.0))
                    fill_ratios[opt_label] = _circle_fill_ratio(binary, cx, cy, radius)
                    centers[opt_label] = (cx, cy)
            else:
                base_x = col_xs[col]
                cy = int((ans_cfg["blockStartYs"][block_idx] + row * ans_cfg["rowStepY"]) * h)
                for opt_idx, opt_label in enumerate(options):
                    cx = int((base_x + opt_idx * ans_cfg["optionStepX"]) * w)
                    fill_ratios[opt_label] = _circle_fill_ratio(binary, cx, cy, radius)
                    centers[opt_label] = (cx, cy)
        else:
            q_per_col = int(ans_cfg["questionsPerColumn"])
            col = q_idx // q_per_col
            row = q_idx % q_per_col
            base_x = col_xs[col]
            cy = int((ans_cfg["startY"] + row * ans_cfg["rowStepY"]) * h)
            for opt_idx, opt_label in enumerate(options):
                cx = int((base_x + opt_idx * ans_cfg["optionStepX"]) * w)
                fill_ratios[opt_label] = _circle_fill_ratio(binary, cx, cy, radius)
                centers[opt_label] = (cx, cy)

        sorted_opts = sorted(fill_ratios.items(), key=lambda x: x[1], reverse=True)
        top_opt, top_val = sorted_opts[0]
        second_val = sorted_opts[1][1] if len(sorted_opts) > 1 else 0.0
        min_val = sorted_opts[-1][1]

        selected: Optional[str] = None
        is_ambiguous = False

        if top_val >= marked_ratio and (top_val - min_val) >= 0.16:
            if second_val >= marked_ratio and (top_val - second_val) < ambiguous_delta:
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

    return roll_number, exam_centre_code, booklet_code, paper_code, raw_questions
