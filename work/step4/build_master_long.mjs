import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step3/base_lagoa_araruama_2012_2025_com_dados_complementares.xlsx`;
const outputDir = `${root}/outputs/step4`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/banco_mestre_laguna_araruama_2012_2025.xlsx`;

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const base = workbook.worksheets.getItem("Base_monitoramento").getUsedRange().values;
const comp = workbook.worksheets.getItem("Dados_complementares").getUsedRange().values;

const headers = [
  "record_id", "data", "ano", "mes", "periodo", "rede", "tipo_registro", "area",
  "station_id", "station_original", "parameter_original", "parameter_standard",
  "value_original", "value_numeric", "qualifier", "unit_original", "unit_standard",
  "source_file", "source_sheet", "source_page", "source_table", "source_url",
  "source_row", "origem", "observacoes"
];

const parameterMap = [
  [5, "pH", "pH", "adimensional"],
  [6, "NH4_mg_L", "Nitrogenio_amoniacal", "mg/L"],
  [7, "NO2_mg_L", "Nitrito", "mg/L"],
  [8, "NO3_mg_L", "Nitrato", "mg/L"],
  [9, "PT_mg_L", "Fosforo_total", "mg/L"],
  [10, "OD_mg_L", "Oxigenio_dissolvido", "mg/L"],
  [12, "Microbiologia_NMP_100mL", null, "NMP/100 mL"],
  [13, "Fitoplancton_Shannon", "Fitoplancton_Shannon", "adimensional"],
  [14, "IQA_CCME_ponto", "IQA_CCME_ponto", "adimensional"],
];

const sourceFiles = {
  "2012-2013": "Boletim-Araruama-2012-2013.pdf",
  "2014-2015": "Boletim-Araruama-2014-2015.pdf",
  "2018-2019": "Boletim-Araruama-2018-2019.pdf",
  "2025": "Boletim-Araruama-2025.versao_01.pdf",
};

function excelDate(serial) {
  if (serial instanceof Date) return serial;
  return new Date(Math.round((Number(serial) - 25569) * 86400 * 1000));
}

function parseValue(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return { original: value, numeric: value, qualifier: "OBSERVADO" };
  const original = String(value).trim();
  if (/^N\.?D\.?$/i.test(original)) return { original, numeric: null, qualifier: "ND" };
  if (/^(NA|N\/A|-)$/i.test(original)) return { original, numeric: null, qualifier: "NAO_REPORTADO" };
  const censored = original.match(/^([<>])\s*(\d+(?:[.,]\d+)?)$/);
  if (censored) return {
    original,
    numeric: Number(censored[2].replace(",", ".")),
    qualifier: censored[1] === "<" ? "LT" : "GT",
  };
  const numeric = Number(original.replace(",", "."));
  return { original, numeric: Number.isFinite(numeric) ? numeric : null, qualifier: Number.isFinite(numeric) ? "OBSERVADO" : "TEXTO" };
}

const rows = [];
let baseId = 1;
for (let r = 1; r < base.length; r++) {
  const row = base[r];
  const date = excelDate(row[2]);
  for (const [index, originalName, standardName0, unit] of parameterMap) {
    const parsed = parseValue(row[index]);
    if (!parsed) continue;
    const isMicro = index === 12;
    const standardName = isMicro
      ? (String(row[11]).toLowerCase().includes("enteroc") ? "Enterococos" : "Coliformes_termotolerantes")
      : standardName0;
    const isIndex = index === 14;
    rows.push([
      `INEA-${String(baseId++).padStart(6, "0")}`, date, row[1], date.getUTCMonth() + 1, row[0], "INEA_EA",
      isIndex ? "INDICE_PONTO" : "MEDICAO", row[3], row[4], row[4], isMicro ? row[11] : originalName,
      standardName, parsed.original, parsed.numeric, parsed.qualifier, unit, unit,
      sourceFiles[row[0]] ?? "DADO NAO ENCONTRADO", "Base_monitoramento", null,
      "Tabela de resultados por estacao", null, r + 1, row[16],
      `${row[17]}${isIndex ? " IQA-CCME deve ser interpretado conforme o periodo do boletim, nao como observacao anual independente." : ""}`
    ]);
  }
}

const ch = Object.fromEntries(comp[0].map((name, index) => [name, index]));
for (let r = 1; r < comp.length; r++) {
  const row = comp[r];
  const date = excelDate(row[ch.data]);
  rows.push([
    row[ch.record_id], date, row[ch.ano], date.getUTCMonth() + 1, "2024-12", row[ch.rede], "MEDICAO", null,
    null, row[ch.estacao_original], row[ch.parametro_original], row[ch.parametro_padronizado],
    row[ch.valor_original], row[ch.valor_numerico], row[ch.qualificador], row[ch.unidade_original], row[ch.unidade_original],
    row[ch.source_file], "Dados_complementares", row[ch.source_page], row[ch.source_table], row[ch.source_url], r + 1,
    row[ch.origem], `${row[ch.observacoes] ?? ""} Rede distinta da rede INEA_EA; correspondencia espacial nao estabelecida.`.trim()
  ]);
}

const master = workbook.worksheets.add("Banco_mestre_longo");
master.getRangeByIndexes(0, 0, rows.length + 1, headers.length).values = [headers, ...rows];
master.tables.add(`A1:Y${rows.length + 1}`, true, "BancoMestreLongoTable");
master.getRange("A1:Y1").format = { fill: "#17365D", font: { bold: true, color: "#FFFFFF" }, wrapText: true, verticalAlignment: "center" };
master.getRange(`B2:B${rows.length + 1}`).setNumberFormat("yyyy-mm-dd");
master.getRange(`N2:N${rows.length + 1}`).setNumberFormat("0.########");
master.getRange(`A1:Y${rows.length + 1}`).format.autofitColumns();
for (const c of [0, 4, 5, 6, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 20, 23]) master.getRangeByIndexes(0, c, rows.length + 1, 1).format.columnWidth = 22;
for (const c of [21, 24]) master.getRangeByIndexes(0, c, rows.length + 1, 1).format.columnWidth = 48;
master.getRange(`V2:V${rows.length + 1}`).format.wrapText = true;
master.getRange(`Y2:Y${rows.length + 1}`).format.wrapText = true;
master.freezePanes.freezeRows(1);
master.freezePanes.freezeColumns(10);
master.showGridLines = false;

const years = Array.from({ length: 14 }, (_, i) => 2012 + i);
const networks = ["INEA_EA", "MH_10_PONTOS"];
const coverage = workbook.worksheets.add("Cobertura_banco_mestre");
coverage.getRange("A1:P1").values = [["parameter_standard", ...years, "Total"]];
const parameters = [...new Set(rows.map((r) => r[11]))].sort();
coverage.getRangeByIndexes(1, 0, parameters.length, 1).values = parameters.map((p) => [p]);
const masterEnd = rows.length + 1;
for (let i = 0; i < parameters.length; i++) {
  for (let j = 0; j < years.length; j++) {
    coverage.getCell(i + 1, j + 1).formulas = [[`=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${masterEnd},$A${i + 2},'Banco_mestre_longo'!$C$2:$C$${masterEnd},${years[j]})`]];
  }
  coverage.getCell(i + 1, 15).formulas = [[`=SUM(B${i + 2}:O${i + 2})`]];
}
const netStart = parameters.length + 4;
coverage.getRangeByIndexes(netStart - 1, 0, 1, 16).values = [["rede", ...years, "Total"]];
coverage.getRangeByIndexes(netStart, 0, networks.length, 1).values = networks.map((n) => [n]);
for (let i = 0; i < networks.length; i++) {
  for (let j = 0; j < years.length; j++) {
    coverage.getCell(netStart + i, j + 1).formulas = [[`=COUNTIFS('Banco_mestre_longo'!$F$2:$F$${masterEnd},$A${netStart + i + 1},'Banco_mestre_longo'!$C$2:$C$${masterEnd},${years[j]})`]];
  }
  coverage.getCell(netStart + i, 15).formulas = [[`=SUM(B${netStart + i + 1}:O${netStart + i + 1})`]];
}
coverage.getRange("A1:P1").format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" } };
coverage.getRangeByIndexes(netStart - 1, 0, 1, 16).format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" } };
coverage.getUsedRange().format.autofitColumns();
coverage.getRange("A:A").format.columnWidth = 30;
coverage.freezePanes.freezeRows(1);
coverage.freezePanes.freezeColumns(1);
coverage.showGridLines = false;

const gaps = workbook.worksheets.add("Lacunas_e_pendencias");
const gapRows = [
  ["item_id", "periodo", "rede", "situacao", "acao", "referencia"],
  ["GAP-001", "2016-2017", "INEA_EA", "NAO DISPONIBILIZADO PUBLICAMENTE PELO INEA", "Tratar como lacuna de disponibilidade, sem concluir que nao houve amostragem e sem imputar.", "OuvERJ 20260811287809"],
  ["GAP-002", "2020-2024", "INEA_EA", "NAO DISPONIBILIZADO PUBLICAMENTE PELO INEA", "Tratar como lacuna de disponibilidade, sem concluir que nao houve amostragem e sem imputar.", "OuvERJ 20260811287809"],
  ["GAP-003", "2024-12", "MH_10_PONTOS", "DADOS COMPLEMENTARES DISPONIVEIS", "Manter separados da rede EA ate validar correspondencia espacial e metodologica.", "Relatorio MH/CBHLSJ"],
  ["GAP-004", "Sem periodo", "INEA_EA", "COORDENADAS REQUEREM VERIFICACAO", "Nao mapear estacoes EA com as longitudes publicadas proximas de 47 W.", "Pedido incluido no protocolo INEA"],
];
gaps.getRange(`A1:F${gapRows.length}`).values = gapRows;
gaps.tables.add(`A1:F${gapRows.length}`, true, "LacunasPendenciasTable");
gaps.getRange("A1:F1").format = { fill: "#C65911", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
gaps.getRange("A1:F5").format.autofitColumns();
gaps.getRange("D:F").format.columnWidth = 42;
gaps.getRange("D2:F5").format.wrapText = true;
gaps.freezePanes.freezeRows(1);
gaps.showGridLines = false;

await fs.mkdir(previewDir, { recursive: true });
const keyCheck = await workbook.inspect({ kind: "table", sheetId: "Banco_mestre_longo", range: "A1:Y16", include: "values,formulas", tableMaxRows: 16, tableMaxCols: 25, maxChars: 12000 });
await fs.writeFile(`${outputDir}/validation_master.ndjson`, keyCheck.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
const renderTargets = [
  ["Banco_mestre_longo", "A1:Y35"],
  ["Cobertura_banco_mestre", `A1:P${netStart + networks.length}`],
  ["Lacunas_e_pendencias", "A1:F5"],
];
for (const [name, range] of renderTargets) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, masterRows: rows.length, baseLongRows: rows.filter((r) => r[5] === "INEA_EA").length, complementaryRows: rows.filter((r) => r[5] === "MH_10_PONTOS").length, parameters: parameters.length, sheets: workbook.worksheets.items.length }));
