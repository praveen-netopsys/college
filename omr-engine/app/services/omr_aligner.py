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
    Detects corner fiducials / timing mark bounding frame and applies a 4-point
    perspective warp to canonical dimensions. Falls back to direct resize if
    the input is already a clean cropped digital sheet.
    """
    h, w = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)

    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    # Look for dark fiducial / timing-mark blobs near the 4 quadrants
    quadrants = {"tl": [], "tr": [], "bl": [], "br": []}
    min_area = (w * h) * 0.00004
    max_area = (w * h) * 0.006

    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < min_area or area > max_area:
            continue
        x, y, cw, ch = cv2.boundingRect(cnt)
        aspect = cw / float(ch + 1e-5)
        if not (0.4 <= aspect <= 2.8):
            continue
        cx, cy = x + cw / 2.0, y + ch / 2.0
        if cx < w * 0.15 and cy < h * 0.15:
            quadrants["tl"].append((x, y))
        elif cx > w * 0.85 and cy < h * 0.15:
            quadrants["tr"].append((x + cw, y))
        elif cx < w * 0.15 and cy > h * 0.85:
            quadrants["bl"].append((x, y + ch))
        elif cx > w * 0.85 and cy > h * 0.85:
            quadrants["br"].append((x + cw, y + ch))

    if all(len(v) > 0 for v in quadrants.values()):
        tl = min(quadrants["tl"], key=lambda p: p[0] + p[1])
        tr = max(quadrants["tr"], key=lambda p: p[0] - p[1])
        bl = min(quadrants["bl"], key=lambda p: p[0] - p[1])
        br = max(quadrants["br"], key=lambda p: p[0] + p[1])

        src_pts = _order_points(np.array([tl, tr, br, bl], dtype="float32"))
        dst_pts = np.array(
            [
                [20, 20],
                [target_width - 20, 20],
                [target_width - 20, target_height - 20],
                [20, target_height - 20],
            ],
            dtype="float32",
        )
        matrix = cv2.getPerspectiveTransform(src_pts, dst_pts)
        warped = cv2.warpPerspective(image, matrix, (target_width, target_height))
        return warped, "FIDUCIAL_PERSPECTIVE_WARP"

    resized = cv2.resize(image, (target_width, target_height), interpolation=cv2.INTER_AREA)
    return resized, "DIRECT_CANONICAL_RESIZE"
