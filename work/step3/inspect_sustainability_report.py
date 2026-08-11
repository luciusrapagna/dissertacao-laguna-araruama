"""Inspect the 2022 sustainability report for Araruama/Juturnaíba evidence."""

import re
import sys
from pathlib import Path
from pypdf import PdfReader

sys.stdout.reconfigure(encoding="utf-8")

PDF = Path(r"C:\Users\LUCIANO\Documents\ChatGPT\DISSERTAÇÃO - DANIEL\work\step3\sources\Aguas_do_Brasil_Relatorio_Sustentabilidade_2022.pdf")
patterns = [r"Araruama", r"Juturna[ií]ba", r"monitoramento", r"efluente", r"esgoto", r"qualidade da [áa]gua", r"f[oó]sforo", r"nitrog[eê]nio"]
reader = PdfReader(PDF)
print(f"PAGES={len(reader.pages)}")
for number, page in enumerate(reader.pages, start=1):
    text = page.extract_text() or ""
    hits = [pattern for pattern in patterns if re.search(pattern, text, re.I)]
    if hits:
        compact = " ".join(text.split())
        print(f"PAGE={number} HITS={','.join(hits)}")
        for term in ["Araruama", "Juturnaíba", "monitoramento", "efluente", "esgoto"]:
            pos = compact.lower().find(term.lower())
            if pos >= 0:
                print(compact[max(0, pos-180):pos+420])
