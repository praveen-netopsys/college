import os
import platform
import subprocess
import tempfile
from pathlib import Path
from typing import Dict, List, Optional

INBOX_DIR = Path(__file__).resolve().parent.parent.parent / "scanner_inbox"
INBOX_DIR.mkdir(parents=True, exist_ok=True)


def list_connected_scanners() -> List[Dict[str, str]]:
    """
    Lists connected physical scanners on Windows via WIA (Windows Image Acquisition)
    plus the local scanner hot-folder watcher.
    """
    devices: List[Dict[str, str]] = []

    if platform.system() == "Windows":
        ps_script = (
            "$dm = New-Object -ComObject WIA.DeviceManager; "
            "foreach ($d in $dm.DeviceInfos) { "
            "  if ($d.Type -eq 1) { "
            "    Write-Output ($d.DeviceID + '|' + $d.Properties('Name').Value) "
            "  } "
            "}"
        )
        try:
            proc = subprocess.run(
                ["powershell", "-NoProfile", "-Command", ps_script],
                capture_output=True,
                text=True,
                timeout=6,
            )
            if proc.returncode == 0:
                for line in proc.stdout.strip().splitlines():
                    if "|" in line:
                        dev_id, name = line.split("|", 1)
                        devices.append(
                            {
                                "id": dev_id.strip(),
                                "name": name.strip(),
                                "type": "WIA_HARDWARE",
                            }
                        )
        except Exception:
            pass

    devices.append(
        {
            "id": "hot-folder",
            "name": f"Scanner Hot-Folder ({INBOX_DIR.name}/)",
            "type": "HOT_FOLDER",
        }
    )
    return devices


def acquire_sheet_from_scanner(device_id: Optional[str] = None) -> tuple[bytes, str]:
    """
    Acquires a scanned OMR sheet from the selected Windows WIA hardware scanner,
    or reads the latest image/PDF from scanner_inbox/ if using hot-folder mode.
    """
    if device_id and device_id != "hot-folder" and platform.system() == "Windows":
        tmp_path = os.path.join(tempfile.gettempdir(), f"omr_scan_{os.getpid()}.jpg")
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

        ps_scan = (
            "$dm = New-Object -ComObject WIA.DeviceManager; "
            f"$devInfo = $dm.DeviceInfos | Where-Object {{ $_.DeviceID -eq '{device_id}' }} | Select-Object -First 1; "
            "if (-not $devInfo) { throw 'Scanner device not found' }; "
            "$dev = $devInfo.Connect(); "
            "$item = $dev.Items[1]; "
            "$img = $item.Transfer('{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}'); "
            f"$img.SaveFile('{tmp_path}');"
        )
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-Command", ps_scan],
            capture_output=True,
            text=True,
            timeout=30,
        )
        if proc.returncode != 0 or not os.path.exists(tmp_path):
            raise RuntimeError(
                f"Hardware scanner failed to acquire page: {proc.stderr.strip() or 'Check paper feed / connection'}"
            )
        with open(tmp_path, "rb") as f:
            data = f.read()
        os.remove(tmp_path)
        return data, "hardware_scan.jpg"

    # Hot-folder fallback: pick the newest image/PDF dropped by any scanner utility
    candidates = sorted(
        [
            p
            for p in INBOX_DIR.iterdir()
            if p.is_file() and p.suffix.lower() in {".jpg", ".jpeg", ".png", ".pdf"}
        ],
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    if not candidates:
        raise FileNotFoundError(
            f"No physical WIA scanner selected and no scanned files found in {INBOX_DIR}. "
            "Connect a WIA/TWAIN scanner or drop a scanned sheet into omr-engine/scanner_inbox/."
        )

    latest = candidates[0]
    return latest.read_bytes(), latest.name
