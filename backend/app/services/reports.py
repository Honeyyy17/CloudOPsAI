"""Incident report export: CSV, and a hand-rolled minimal valid PDF (no extra deps)."""
import csv
import io

from app.core.utils import iso

FIELDS = ["id", "title", "severity", "service", "status", "detected_at",
          "resolved_at", "root_cause", "recommended_solution"]


def incidents_csv(incidents) -> bytes:
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=FIELDS)
    writer.writeheader()
    for inc in incidents:
        d = inc.to_dict()
        writer.writerow({k: d.get(k) or "" for k in FIELDS})
    return buf.getvalue().encode()


def _pdf_escape(text: str) -> str:
    return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def incidents_pdf(incidents) -> bytes:
    lines = ["CloudOps AI - Incident Report (demo data)", ""]
    for inc in incidents:
        lines.append(f"#{inc.id} [{inc.severity}] {inc.title}")
        lines.append(f"  service={inc.service} status={inc.status} "
                     f"detected={iso(inc.detected_at)} resolved={iso(inc.resolved_at) or '-'}")
        if inc.root_cause:
            lines.append(f"  root cause: {inc.root_cause}")
        lines.append("")
    # Paginate at 45 lines/page.
    pages = [lines[i:i + 45] for i in range(0, max(len(lines), 1), 45)] or [["(no incidents)"]]
    objects: list[bytes] = []
    # 1=Catalog 2=Pages 3=Font, then per page: Page obj + Contents obj.
    page_ids = [4 + i * 2 for i in range(len(pages))]
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    kids = " ".join(f"{pid} 0 R" for pid in page_ids)
    objects.append(f"<< /Type /Pages /Kids [{kids}] /Count {len(pages)} >>".encode())
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")
    for idx, page_lines in enumerate(pages):
        content_id = page_ids[idx] + 1
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Contents {content_id} 0 R /Resources << /Font << /F1 3 0 R >> >> >>".encode())
        stream = ["BT /F1 11 Tf 50 750 Td 14 TL"]
        for line in page_lines:
            stream.append(f"({_pdf_escape(line[:110])}) Tj T*")
        stream.append("ET")
        data = "\n".join(stream).encode("latin-1", "replace")
        objects.append(b"<< /Length " + str(len(data)).encode() + b" >>\nstream\n"
                       + data + b"\nendstream")
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for num, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{num} 0 obj\n".encode() + body + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objects) + 1}\n".encode()
    out += b"0000000000 65535 f \n"
    for off in offsets:
        out += f"{off:010d} 00000 n \n".encode()
    out += (f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref}\n%%EOF\n").encode()
    return bytes(out)
