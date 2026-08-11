"""Baixa e organiza estimativas municipais de população do SIDRA/IBGE.

Entrada: API SIDRA, tabela 6579, variável 9324, municípios lindeiros à Laguna de Araruama.
Saídas: JSON bruto, CSV processado e metadados da consulta em data/raw/ibge e data/processed/ibge.
"""

from __future__ import annotations

import csv
import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw" / "ibge"
PROCESSED_DIR = ROOT / "data" / "processed" / "ibge"
LOG_DIR = ROOT / "outputs" / "logs"

MUNICIPALITIES = {
    "3300209": "Araruama",
    "3300704": "Cabo Frio",
    "3301876": "Iguaba Grande",
    "3305208": "São Pedro da Aldeia",
}
TABLE = "6579"
VARIABLE = "9324"
ENDPOINT = (
    "https://apisidra.ibge.gov.br/values/t/6579/n6/"
    + ",".join(MUNICIPALITIES)
    + "/p/all/v/9324?formato=json"
)


def download_json(url: str) -> list[dict[str, str]]:
    request = urllib.request.Request(url, headers={"User-Agent": "araruama-water-quality/0.1"})
    with urllib.request.urlopen(request, timeout=60) as response:
        if response.status != 200:
            raise RuntimeError(f"SIDRA retornou HTTP {response.status}")
        return json.loads(response.read().decode("utf-8-sig"))


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    LOG_DIR.mkdir(parents=True, exist_ok=True)
    retrieved_at = datetime.now(timezone.utc).isoformat()

    try:
        payload = download_json(ENDPOINT)
    except Exception as exc:  # noqa: BLE001 - erro deve ser legível no log
        print(f"ERRO: falha ao consultar SIDRA: {exc}", file=sys.stderr)
        return 1

    if len(payload) < 2:
        print("ERRO: resposta SIDRA sem linhas de dados.", file=sys.stderr)
        return 1

    raw_path = RAW_DIR / "sidra_t6579_populacao_municipios_laguna.json"
    raw_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    header = payload[0]
    rows: list[dict[str, object]] = []
    for item in payload[1:]:
        municipality_code = item.get("D1C")
        year_text = item.get("D2C")
        value_text = item.get("V")
        if municipality_code not in MUNICIPALITIES or not year_text or not value_text:
            continue
        if not str(year_text).isdigit() or not str(value_text).replace(" ", "").isdigit():
            continue
        year = int(year_text)
        if 2012 <= year <= 2025:
            rows.append(
                {
                    "codigo_ibge": municipality_code,
                    "municipio": MUNICIPALITIES[municipality_code],
                    "ano": year,
                    "populacao_estimada": int(str(value_text).replace(" ", "")),
                    "unidade": item.get("MN", "Pessoas"),
                    "tabela_sidra": TABLE,
                    "variavel_sidra": VARIABLE,
                    "endpoint": ENDPOINT,
                    "consultado_em_utc": retrieved_at,
                }
            )

    if not rows:
        print(f"ERRO: nenhuma linha 2012-2025 reconhecida. Cabeçalho SIDRA: {header}", file=sys.stderr)
        return 1

    rows.sort(key=lambda row: (int(row["ano"]), str(row["municipio"])))
    csv_path = PROCESSED_DIR / "populacao_municipios_laguna_2012_2025.csv"
    with csv_path.open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)

    metadata = {
        "fonte": "IBGE - SIDRA - Estimativas de População",
        "tabela": TABLE,
        "variavel": VARIABLE,
        "endpoint": ENDPOINT,
        "consultado_em_utc": retrieved_at,
        "municipios": MUNICIPALITIES,
        "periodo_solicitado": "2012-2025",
        "linhas_processadas": len(rows),
        "cabecalho_resposta": header,
        "nota_territorial": (
            "Seleção preliminar de municípios diretamente lindeiros à laguna. "
            "Não equivale à delimitação definitiva da bacia hidrográfica."
        ),
    }
    metadata_path = RAW_DIR / "sidra_t6579_populacao_municipios_laguna_metadata.json"
    metadata_path.write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"raw": str(raw_path), "processed": str(csv_path), "metadata": str(metadata_path), "rows": len(rows)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
