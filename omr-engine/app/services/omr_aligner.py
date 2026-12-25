from typing import Tuple
import cv2
import fitz  # PyMuPDF
import numpy as np


def load_image_from_bytes(file_bytes: bytes, filename: str) -> np.ndarray:
    """Loads an image (PNG/JPG/WEBP) or renders the first page of a PDF at 200 DPI."""
    if filename.lower().endswith(".pdf"):
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        if len(doc) == 0:
            raise ValueError("Uploaded PDF has no pages")
        page = doc[0]
        pix = page.get_pixmap(dpi=200)
        img_array = np.frombuffer(pix.samples, dtype=np.uint8).reshape(
            pix.height, pix.width, pix.n
        )
        if pix.n == 4:
            return cv2.cvtColor(img_array, cv2.COLOR_RGBA2BGR)
        return cv2.cvtColor(img_array, cv2.COLOR_RGB2BGR)

    nparr = np.frombuffer(file_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Unable to decode image file")
    return img


def _order_points(pts: np.ndarray) -> np.ndarray:
    rect = np.zeros((4, 2), dtype="float32")
    s = pts.sum(axis=1)
    rect[0] = pts[np.argmin(s)]      # top-left
    rect[2] = pts[np.argmax(s)]      # bottom-right
    diff = np.diff(pts, axis=1)
    rect[1] = pts[np.argmin(diff)]   # top-right
    rect[3] = pts[np.argmax(diff)]   # bottom-left
    return rect


def align_omr_sheet(
    image: np.ndarray, target_width: int = 1200, target_height: int = 1700
) -> Tuple[np.ndarray, str]:
    """
    Detects the FULL-SHEET outer rectangular OMR frame (must span >= 72% of width
    and >= 72% of height so left metadata columns are never cropped out).
    Falls back to canonical resize if the scan is already full-page.
    """
    h, w = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    edges = cv2.Canny(blurred, 35, 130)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (7, 7))
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel)
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    contours = sorted(contours, key=cv2.contourArea, reverse=True)

    min_frame_area = (w * h) * 0.55
    for cnt in contours[:5]:
        area = cv2.contourArea(cnt)
        if area < min_frame_area:
            break
        x, y, cw, ch = cv2.boundingRect(cnt)
        # Ensure we only accept the full-sheet outer border, never a sub-box
        if cw < w * 0.72 or ch < h * 0.72:
            continue
        peri = cv2.arcLength(cnt, True)
        approx = cv2.approxPolyDP(cnt, 0.02 * peri, True)
        if len(approx) == 4:
            src_pts = _order_points(approx.reshape(4, 2).astype("float32"))
            dst_pts = np.array(
                [
                    [36, 155],
                    [target_width - 60, 155],
                    [target_width - 60, target_height - 40],
                    [36, target_height - 40],
                ],
                dtype="float32",
            )
            matrix = cv2.getPerspectiveTransform(src_pts, dst_pts)
            warped = cv2.warpPerspective(image, matrix, (target_width, target_height))
            return warped, "FULL_SHEET_FRAME_WARP"

    resized = cv2.resize(image, (target_width, target_height), interpolation=cv2.INTER_AREA)
    return resized, "DIRECT_CANONICAL_RESIZE"
