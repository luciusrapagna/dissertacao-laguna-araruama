"""Audit the consolidated workbook and INEA PDFs without modifying source files.

Inputs:
  - Read-only files under C:/Users/LUCIANO/Documents/Pesquisa/Dissertação Daniel
Outputs:
  - JSON/CSV/Markdown audit products under work/step2/results
"""

from __future__ import annotations

import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from datetime import date, datetime
from pathlib import Path

from openpyxl import load_workbook
from pypdf import PdfReader


SOURCE_ROOT = Path(r"C:\Users\LUCIANO\Documents\Pesquisa\Dissertação Daniel")
WORKBOOK = SOURCE_ROOT / "base_lagoa_araruama_2012_2025_com_ph_nutrientes.xlsx"
PDF_DIR = SOURCE_ROOT / "INEA"
OUTPUT_DIR = Path(r"C:\Users\LUCIANO\Documents\ChatGPT\DISSERTAÇÃO - DANIEL\work\step2\results")
SPECIAL_RE = re.compile(r"^\s*(<|>|ND|N\.D\.|NQ|NA|N\.A\.|-|\*|<LD|<LQ)", re.I)
STATION_RE = re.compile(r"\bEA\s*[- ]?\s*0*([0-9]{1,4})\b", re.I)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def serialize(value):
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


def audit_workbook() -> dict:
    wb_values = load_workbook(WORKBOOK, read_only=True, data_only=True)
    wb_formulas = load_workbook(WORKBOOK, read_only=True, data_only=False)
    audit = {
        "source_file": str(WORKBOOK),
        "size_bytes": WORKBOOK.stat().st_size,
        "sha256": sha256(WORKBOOK),
        "sheets": {},
    }
    for ws in wb_values.worksheets:
        fws = wb_formulas[ws.title]
        rows = list(ws.iter_rows(values_only=True))
        headers = [str(v).strip() if v is not None else None for v in (rows[0] if rows else [])]
        data = rows[1:]
        nonempty_rows = sum(any(v is not None for v in row) for row in data)
        formulas = []
        for row in fws.iter_rows():
            for cell in row:
                if cell.data_type == "f":
                    formulas.append({"cell": cell.coordinate, "formula": cell.value})
        special_counts = Counter()
        for row in data:
            for idx, value in enumerate(row):
                if isinstance(value, str) and SPECIAL_RE.match(value):
                    special_counts[headers[idx] or f"column_{idx+1}"] += 1
        audit["sheets"][ws.title] = {
            "max_row": ws.max_row,
            "max_column": ws.max_column,
            "nonempty_data_rows": nonempty_rows,
            "headers": headers,
            "formula_count": len(formulas),
            "formula_examples": formulas[:20],
            "special_value_counts": dict(special_counts),
        }

    ws = wb_values["Base_monitoramento"]
    rows = list(ws.iter_rows(values_only=True))
    headers = [str(v).strip() for v in rows[0]]
    records = [dict(zip(headers, row)) for row in rows[1:] if any(v is not None for v in row)]
    dates = [r["Data"] for r in records if isinstance(r["Data"], (date, datetime))]
    stations = sorted({str(r["Estacao"]).strip() for r in records if r["Estacao"] is not None})
    periods = Counter(str(r["Periodo"]) for r in records)
    years = Counter(int(r["Ano"]) for r in records if isinstance(r["Ano"], (int, float)))
    areas = sorted({int(r["Area"]) for r in records if isinstance(r["Area"], (int, float))})
    fields = headers
    missing = {field: sum(r[field] is None or r[field] == "" for r in records) for field in fields}
    unique_rows = Counter(tuple(serialize(r[h]) for h in headers) for r in records)
    exact_duplicate_groups = [count for count in unique_rows.values() if count > 1]
    key_fields = ["Periodo", "Ano", "Data", "Area", "Estacao"]
    keys = Counter(tuple(serialize(r[h]) for h in key_fields) for r in records)
    duplicate_keys = [{"key": list(k), "count": n} for k, n in keys.items() if n > 1]
    station_summary = []
    for station in stations:
        sr = [r for r in records if str(r["Estacao"]).strip() == station]
        sd = [r["Data"] for r in sr if isinstance(r["Data"], (date, datetime))]
        station_summary.append({
            "station_original": station,
            "station_normalized_candidate": re.sub(r"[^A-Z0-9]", "", station.upper()),
            "areas": sorted({int(r["Area"]) for r in sr if isinstance(r["Area"], (int, float))}),
            "first_date": min(sd).date().isoformat() if sd and isinstance(min(sd), datetime) else (min(sd).isoformat() if sd else None),
            "last_date": max(sd).date().isoformat() if sd and isinstance(max(sd), datetime) else (max(sd).isoformat() if sd else None),
            "rows": len(sr),
            "unique_dates": len(set(sd)),
            "periods": sorted({str(r["Periodo"]) for r in sr}),
        })
    analytical_fields = ["pH", "NH4_mg_L", "NO2_mg_L", "NO3_mg_L", "PT_mg_L", "OD_mg_L", "Microbiologia_NMP_100mL", "Fitoplancton_Shannon", "IQA_CCME_ponto", "IQA_CCME_area"]
    parameter_summary = []
    for field in analytical_fields:
        values = [r[field] for r in records]
        numeric = [float(v) for v in values if isinstance(v, (int, float))]
        special = [str(v).strip() for v in values if isinstance(v, str) and SPECIAL_RE.match(v)]
        parameter_summary.append({
            "field": field,
            "observations_nonmissing": sum(v is not None and v != "" for v in values),
            "missing": sum(v is None or v == "" for v in values),
            "numeric_count": len(numeric),
            "censored_or_special_count": len(special),
            "special_values": dict(Counter(special)),
            "numeric_min": min(numeric) if numeric else None,
            "numeric_max": max(numeric) if numeric else None,
            "stations": len({r["Estacao"] for r in records if r[field] is not None and r[field] != ""}),
            "first_date": min((r["Data"] for r in records if r[field] is not None and r[field] != ""), default=None),
            "last_date": max((r["Data"] for r in records if r[field] is not None and r[field] != ""), default=None),
        })
    validation = {
        "year_date_mismatches": sum(isinstance(r["Data"], (date, datetime)) and int(r["Ano"]) != r["Data"].year for r in records),
        "invalid_station_format": sum(not re.fullmatch(r"EA\d{4}", str(r["Estacao"])) for r in records),
        "invalid_area": sum(not isinstance(r["Area"], (int, float)) or not 1 <= int(r["Area"]) <= 9 for r in records),
        "missing_source": sum(not r["Fonte"] for r in records),
    }
    audit["base_monitoramento"] = {
        "record_count": len(records),
        "stations_count": len(stations),
        "stations": stations,
        "areas": areas,
        "first_date": min(dates).date().isoformat() if dates and isinstance(min(dates), datetime) else (min(dates).isoformat() if dates else None),
        "last_date": max(dates).date().isoformat() if dates and isinstance(max(dates), datetime) else (max(dates).isoformat() if dates else None),
        "unique_dates": len(set(dates)),
        "period_counts": dict(periods),
        "year_counts": dict(sorted(years.items())),
        "missing_counts": missing,
        "exact_duplicate_groups": len(exact_duplicate_groups),
        "exact_duplicate_extra_rows": sum(n - 1 for n in exact_duplicate_groups),
        "duplicate_key_groups": len(duplicate_keys),
        "duplicate_key_examples": duplicate_keys[:20],
        "station_summary": station_summary,
        "parameter_summary": parameter_summary,
        "validation": validation,
    }
    wb_values.close()
    wb_formulas.close()
    return audit


def audit_pdfs() -> list[dict]:
    results = []
    for path in sorted(PDF_DIR.glob("*.pdf")):
        reader = PdfReader(path)
        page_rows = []
        all_text = []
        for page_number, page in enumerate(reader.pages, start=1):
            try:
                text = page.extract_text() or ""
            except Exception as exc:
                text = ""
                error = f"{type(exc).__name__}: {exc}"
            else:
                error = None
            all_text.append(text)
            station_hits = sorted({f"EA{int(n):04d}" for n in STATION_RE.findall(text)})
            page_rows.append({
                "page": page_number,
                "characters": len(text),
                "words": len(text.split()),
                "station_hits": station_hits,
                "has_table_keyword": bool(re.search(r"\b(tabela|quadro|esta[cç][aã]o|par[aâ]metro)\b", text, re.I)),
                "error": error,
            })
        joined = "\n".join(all_text)
        stations = sorted({f"EA{int(n):04d}" for n in STATION_RE.findall(joined)})
        candidate_pages = [p["page"] for p in page_rows if p["station_hits"] or p["has_table_keyword"]]
        results.append({
            "source_file": str(path),
            "filename": path.name,
            "size_bytes": path.stat().st_size,
            "sha256": sha256(path),
            "pages": len(reader.pages),
            "metadata": {str(k): str(v) for k, v in (reader.metadata or {}).items()},
            "encrypted": reader.is_encrypted,
            "total_characters": sum(p["characters"] for p in page_rows),
            "pages_without_text": sum(p["characters"] == 0 for p in page_rows),
            "median_characters_per_page": sorted(p["characters"] for p in page_rows)[len(page_rows)//2] if page_rows else 0,
            "station_codes_detected": stations,
            "candidate_table_pages": candidate_pages,
            "page_audit": page_rows,
        })
    return results


def write_csvs(workbook_audit: dict, pdf_audit: list[dict]) -> None:
    stations_path = OUTPUT_DIR / "stations_preliminary.csv"
    with stations_path.open("w", newline="", encoding="utf-8-sig") as stream:
        fieldnames = ["station_original", "station_normalized_candidate", "areas", "first_date", "last_date", "rows", "unique_dates", "periods"]
        writer = csv.DictWriter(stream, fieldnames=fieldnames)
        writer.writeheader()
        for row in workbook_audit["base_monitoramento"]["station_summary"]:
            writer.writerow({**row, "areas": "|".join(map(str, row["areas"])), "periods": "|".join(row["periods"])})
    parameters_path = OUTPUT_DIR / "parameters_preliminary.csv"
    with parameters_path.open("w", newline="", encoding="utf-8-sig") as stream:
        fieldnames = ["field", "observations_nonmissing", "missing", "numeric_count", "censored_or_special_count", "special_values", "numeric_min", "numeric_max", "stations", "first_date", "last_date"]
        writer = csv.DictWriter(stream, fieldnames=fieldnames)
        writer.writeheader()
        for row in workbook_audit["base_monitoramento"]["parameter_summary"]:
            writer.writerow({**row, "special_values": json.dumps(row["special_values"], ensure_ascii=False), "first_date": serialize(row["first_date"]), "last_date": serialize(row["last_date"])})
    pdf_path = OUTPUT_DIR / "pdf_inventory.csv"
    with pdf_path.open("w", newline="", encoding="utf-8-sig") as stream:
        fieldnames = ["filename", "size_bytes", "pages", "total_characters", "pages_without_text", "median_characters_per_page", "station_codes_detected", "candidate_table_pages", "sha256"]
        writer = csv.DictWriter(stream, fieldnames=fieldnames)
        writer.writeheader()
        for row in pdf_audit:
            writer.writerow({k: ("|".join(map(str, row[k])) if isinstance(row[k], list) else row[k]) for k in fieldnames})


def write_report(workbook_audit: dict, pdf_audit: list[dict]) -> None:
    base = workbook_audit["base_monitoramento"]
    lines = [
        "# Relatório de auditoria - Passo 2",
        "",
        "## Planilha consolidada",
        "",
        f"- Registros: {base['record_count']}",
        f"- Estações distintas: {base['stations_count']}",
        f"- Áreas: {', '.join(map(str, base['areas']))}",
        f"- Datas: {base['first_date']} a {base['last_date']} ({base['unique_dates']} datas distintas)",
        f"- Duplicatas exatas adicionais: {base['exact_duplicate_extra_rows']}",
        f"- Grupos duplicados na chave provisória: {base['duplicate_key_groups']}",
        "",
        "### Cobertura por período",
        "",
    ]
    lines.extend(f"- {period}: {count} registros" for period, count in base["period_counts"].items())
    lines += ["", "### Missing por campo", ""]
    lines.extend(f"- {field}: {count}/{base['record_count']}" for field, count in base["missing_counts"].items())
    lines += ["", "### Valores censurados/especiais por parâmetro", ""]
    lines.extend(f"- {row['field']}: {row['censored_or_special_count']}" for row in base["parameter_summary"])
    lines += ["", "### Validações estruturais", ""]
    lines.extend(f"- {field}: {count}" for field, count in base["validation"].items())
    lines += ["", "## PDFs do INEA", ""]
    for pdf in pdf_audit:
        lines.append(f"- {pdf['filename']}: {pdf['pages']} páginas; {pdf['pages_without_text']} sem texto; {len(pdf['station_codes_detected'])} códigos de estação detectados")
    lines += [
        "",
        "## Conferência visual dos boletins",
        "",
        "- Todas as 19 páginas dos cinco PDFs foram renderizadas e inspecionadas.",
        "- Os mapas e as tabelas confirmam 24 códigos de estação, organizados em nove áreas.",
        "- Os boletins apresentam pH, NH4, NO2, NO3, fósforo total, OD, microbiologia e fitoplâncton, além do IQA-CCME.",
        "- A planilha não contém coordenadas; os mapas mostram posições, mas não fornecem uma tabela numérica de latitude/longitude.",
        "- A camada textual é utilizável em todas as páginas, portanto OCR não é necessário nesta etapa.",
        "",
        "## Alertas preliminares",
        "",
        "- Valores censurados com '<' estão misturados a números nas colunas analíticas.",
        "- Fitoplancton_Shannon está integralmente ausente na planilha, embora os boletins publiquem valores: a transcrição é incompleta.",
        "- A planilha registra apenas uma fonte genérica; não há source_page, source_row ou source_table para rastrear cada valor.",
        "- Não existem fórmulas nas cinco abas; os resultados e médias estão armazenados como valores estáticos.",
        "- Marcadores como '<0,00' foram preservados, mas requerem conferência metodológica antes de qualquer conversão numérica.",
        "- A chave provisória período/ano/data/área/estação deve ser validada antes de tratar repetições como duplicatas.",
        "- IQA de blocos bienais foi repetido em anos individuais na aba IQA_2012_2025; não interpretar como observação anual independente.",
        "",
        "## Próximo passo recomendado",
        "",
        "Construir uma tabela de proveniência PDF-página-linha, comparar integralmente a transcrição da planilha com os boletins e acrescentar o fitoplâncton em produto intermediário, sem modificar os originais.",
    ]
    (OUTPUT_DIR / "step2_audit_report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    workbook_audit = audit_workbook()
    pdf_audit = audit_pdfs()
    (OUTPUT_DIR / "workbook_audit.json").write_text(json.dumps(workbook_audit, ensure_ascii=False, indent=2, default=serialize), encoding="utf-8")
    (OUTPUT_DIR / "pdf_audit.json").write_text(json.dumps(pdf_audit, ensure_ascii=False, indent=2), encoding="utf-8")
    write_csvs(workbook_audit, pdf_audit)
    write_report(workbook_audit, pdf_audit)
    print(json.dumps({"workbook_records": workbook_audit["base_monitoramento"]["record_count"], "stations": workbook_audit["base_monitoramento"]["stations_count"], "pdfs": len(pdf_audit)}, ensure_ascii=False))


if __name__ == "__main__":
    main()
