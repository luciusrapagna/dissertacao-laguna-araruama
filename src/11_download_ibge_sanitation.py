"""Baixa tabelas municipais de esgotamento sanitário dos Censos 2010 e 2022.

Entradas: API SIDRA, tabelas 1394 (2010) e 6805 (2022), quatro municípios lindeiros.
Saídas: respostas JSON brutas e metadados em data/raw/ibge.
"""

from __future__ import annotations

import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
RAW_DIR = ROOT / "data" / "raw" / "ibge"
MUNICIPALITIES = ["3300209", "3300704", "3301876", "3305208"]
TABLES = {
    "2010": "1394",
    "2022": "6805",
}
CLASSIFICATIONS = {
    "2010": "c1/0/c458/0/c125/0/c63/0/c11558/all",
    "2022": "c11558/all",
}


def download(url: str) -> list[dict[str, str]]:
    request = urllib.request.Request(url, headers={"User-Agent": "araruama-water-quality/0.1"})
    with urllib.request.urlopen(request, timeout=90) as response:
        if response.status != 200:
            raise RuntimeError(f"HTTP {response.status}")
        return json.loads(response.read().decode("utf-8-sig"))


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    retrieved_at = datetime.now(timezone.utc).isoformat()
    result: dict[str, object] = {"consultado_em_utc": retrieved_at, "consultas": {}}

    for census_year, table in TABLES.items():
        endpoint = (
            f"https://apisidra.ibge.gov.br/values/t/{table}/n6/"
            + ",".join(MUNICIPALITIES)
            + f"/p/all/v/all/{CLASSIFICATIONS[census_year]}?formato=json"
        )
        try:
            payload = download(endpoint)
        except Exception as exc:  # noqa: BLE001
            print(f"ERRO: tabela {table}: {exc}", file=sys.stderr)
            return 1
        if len(payload) < 2:
            print(f"ERRO: tabela {table} sem dados.", file=sys.stderr)
            return 1
        path = RAW_DIR / f"sidra_t{table}_esgotamento_{census_year}.json"
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        result["consultas"][census_year] = {
            "tabela": table,
            "endpoint": endpoint,
            "arquivo": str(path),
            "linhas_incluindo_cabecalho": len(payload),
            "cabecalho": payload[0],
        }

    metadata_path = RAW_DIR / "sidra_esgotamento_2010_2022_metadata.json"
    metadata_path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"metadata": str(metadata_path), **{year: item["linhas_incluindo_cabecalho"] for year, item in result["consultas"].items()}}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
