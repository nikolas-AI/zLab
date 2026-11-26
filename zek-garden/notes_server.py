"""Serve the portfolio and append visitor notes to a private workbook."""
from datetime import datetime, timezone
import os
from pathlib import Path
import tempfile
from uuid import UUID

from filelock import FileLock, Timeout
from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font
from werkzeug.exceptions import HTTPException
from werkzeug.utils import send_from_directory
from werkzeug.wrappers import Request, Response

ROOT = Path(__file__).resolve().parent
PUBLIC = (ROOT / "dist").resolve()
PRIVATE = Path(os.environ.get("ZEK_NOTES_DIR", ROOT / "private")).resolve()
if PRIVATE == PUBLIC or PUBLIC in PRIVATE.parents:
    raise ValueError("Choose a workbook directory outside dist.")
BOOK = PRIVATE / "Visitor notes.xlsx"


def update_workbook(entry=None):
    PRIVATE.mkdir(parents=True, exist_ok=True)
    with FileLock(str(BOOK) + ".lock", timeout=8):
        if BOOK.exists() and entry is None:
            return
        if BOOK.exists():
            workbook = load_workbook(BOOK)
        else:
            workbook = Workbook()
            sheet = workbook.active
            sheet.title = "Visitor notes"
            sheet.append(["Received (UTC)", "Signature", "Note", "Submission ID"])
            sheet.freeze_panes = "A2"
            for cell in sheet[1]:
                cell.font = Font(bold=True, color="245941")
            for col, width in [("A", 23), ("B", 24), ("C", 75)]:
                sheet.column_dimensions[col].width = width
            sheet.column_dimensions["D"].hidden = True
        try:
            sheet = workbook.active
            if entry:
                signature, note, token = entry
                if any(row[0] == token for row in sheet.iter_rows(min_row=2, min_col=4, max_col=4, values_only=True)):
                    return
                sheet.append([datetime.now(timezone.utc).replace(tzinfo=None), signature, note, token])
                for cell in sheet[sheet.max_row][1:]:
                    cell.data_type = "s"
                sheet.cell(sheet.max_row, 3).alignment = Alignment(wrap_text=True, vertical="top")
            sheet.auto_filter.ref = sheet.dimensions
            with tempfile.NamedTemporaryFile(dir=PRIVATE, suffix=".xlsx", delete=False) as temp:
                staging = Path(temp.name)
            try:
                workbook.save(staging)
                os.replace(staging, BOOK)
            finally:
                staging.unlink(missing_ok=True)
        finally:
            workbook.close()


@Request.application
def app(request):
    try:
        if request.path != "/api/notes":
            if request.method not in ("GET", "HEAD"):
                return Response(status=405)
            return send_from_directory(PUBLIC, request.path.lstrip("/") or "index.html", request.environ)
        if request.method != "POST":
            return Response(status=405)
        request.max_content_length = 8192
        data = request.get_json()
        if not isinstance(data, dict):
            return Response(status=400)
        signature, note, token = (data.get(k) for k in ("signature", "note", "id"))
        if not all(isinstance(v, str) for v in (signature, note, token)):
            return Response(status=400)
        if len(signature) > 60 or not 0 < len(note.strip()) <= 800:
            return Response(status=400)
        if any(ord(c) < 32 and c not in "\t\r\n" or ord(c) in (0xfffe, 0xffff) or 0xd800 <= ord(c) <= 0xdfff for c in signature + note):
            return Response(status=400)
        try:
            token = str(UUID(token))
        except ValueError:
            return Response(status=400)
        update_workbook((signature.strip(), note.strip(), token))
        return Response('{"saved":true}', content_type="application/json", headers={"Cache-Control": "no-store"})
    except HTTPException as error:
        return error.get_response(request.environ)
    except (Timeout, OSError):
        return Response(status=503)


if __name__ == "__main__":
    from werkzeug.serving import run_simple
    update_workbook()
    run_simple("127.0.0.1", int(os.environ.get("PORT", "5174")), app, threaded=True)
