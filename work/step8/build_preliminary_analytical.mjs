import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step7/banco_mestre_laguna_araruama_cobertura_elegibilidade.xlsx`;
const outputDir = `${root}/outputs/step8`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/base_analitica_preliminar_laguna_araruama.xlsx`;

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const master = workbook.worksheets.getItem("Banco_mestre_longo").getUsedRange().values;
const h = Object.fromEntries(master[0].map((name, index) => [name, index]));
const qc = workbook.worksheets.getItem("QC_registros").getUsedRange().values;
const qh = Object.fromEntries(qc[0].map((name, index) => [name, index]));
const eligibility = workbook.worksheets.getItem("Elegibilidade_series").getUsedRange().values;
const eh = Object.fromEntries(eligibility[0].map((name, index) => [name, index]));

const eligibleMap = new Map();
for (const r of eligibility.slice(1)) {
  if (r[eh.status_cobertura] !== "CANDIDATA_DESCRITIVA") continue;
  const key = [r[eh.rede], r[eh.station_original], r[eh.parameter_standard]].join("|");
  eligibleMap.set(key, r);
}
const qcMap = new Map(qc.slice(1).map((r) => [r[qh.record_id], r]));

const headers = [
  "record_id", "data", "ano", "mes", "periodo", "rede", "area", "station_id", "station_original",
  "parameter_original", "parameter_standard", "value_original", "value_numeric", "qualifier",
  "valor_observado_analise", "limite_censura", "unit_standard", "qc_outlier", "qc_limite_zero", "qc_geral",
  "n_anos_serie", "primeiro_ano", "ultimo_ano", "n_registros_serie", "percentual_censurado_serie",
  "restricao_censura", "uso_preliminar", "source_file", "source_sheet", "source_page", "source_table",
  "source_url", "source_row", "origem", "observacoes"
];

const rows = [];
for (const r of master.slice(1)) {
  const seriesKey = [r[h.rede], r[h.station_original], r[h.parameter_standard]].join("|");
  const e = eligibleMap.get(seriesKey);
  if (!e) continue;
  const q = qcMap.get(r[h.record_id]);
  const observed = r[h.qualifier] === "OBSERVADO" ? r[h.value_numeric] : null;
  const censorLimit = ["LT", "GT"].includes(r[h.qualifier]) ? r[h.value_numeric] : null;
  let use = "OBSERVADO_DISPONIVEL";
  if (q[qh.qc_limite_zero] === "REQUER_VERIFICACAO") use = "LIMITE_ZERO_REQUER_VERIFICACAO";
  else if (["LT", "GT", "ND"].includes(r[h.qualifier])) use = "CENSURADO_NAO_USAR_COMO_OBSERVADO";
  else if (q[qh.qc_outlier_IQR] === "REVISAR_OUTLIER") use = "OBSERVADO_REVISAR_OUTLIER";
  rows.push([
    r[h.record_id], r[h.data], r[h.ano], r[h.mes], r[h.periodo], r[h.rede], r[h.area], r[h.station_id], r[h.station_original],
    r[h.parameter_original], r[h.parameter_standard], r[h.value_original], r[h.value_numeric], r[h.qualifier],
    observed, censorLimit, r[h.unit_standard], q[qh.qc_outlier_IQR], q[qh.qc_limite_zero], q[qh.qc_geral],
    e[eh.n_anos_com_dados], e[eh.primeiro_ano], e[eh.ultimo_ano], e[eh.n_registros], e[eh.percentual_censurado],
    e[eh.restricao_censura], use, r[h.source_file], r[h.source_sheet], r[h.source_page], r[h.source_table],
    r[h.source_url], r[h.source_row], r[h.origem], r[h.observacoes]
  ]);
}

const analytical = workbook.worksheets.add("Base_analitica_preliminar");
analytical.getRangeByIndexes(0, 0, rows.length + 1, headers.length).values = [headers, ...rows];
analytical.tables.add(`A1:AI${rows.length + 1}`, true, "BaseAnaliticaPreliminarTable");
analytical.getRange("A1:AI1").format = { fill: "#17365D", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
analytical.getRange(`B2:B${rows.length + 1}`).setNumberFormat("yyyy-mm-dd");
analytical.getRange(`M2:P${rows.length + 1}`).setNumberFormat("0.########");
analytical.getRange(`Y2:Y${rows.length + 1}`).setNumberFormat("0.0%");
analytical.getRange(`A1:AI${rows.length + 1}`).format.autofitColumns();
for (const c of [0, 4, 5, 8, 9, 10, 11, 13, 16, 17, 18, 19, 25, 26, 27, 28, 30, 33]) analytical.getRangeByIndexes(0, c, rows.length + 1, 1).format.columnWidth = 24;
analytical.getRange("AF:AF").format.columnWidth = 48;
analytical.getRange("AI:AI").format.columnWidth = 55;
analytical.getRange(`AF2:AF${rows.length + 1}`).format.wrapText = true;
analytical.getRange(`AI2:AI${rows.length + 1}`).format.wrapText = true;
analytical.freezePanes.freezeRows(1);
analytical.freezePanes.freezeColumns(11);
analytical.showGridLines = false;

const parameters = [...new Set(rows.map((r) => r[10]))].sort();
const stations = [...new Set(rows.map((r) => r[8]))].sort();
const summary = workbook.worksheets.add("Resumo_base_analitica");
const summaryRows = [
  ["indicador", "valor"],
  ["Registros selecionados", null],
  ["Series candidatas", null],
  ["Estacoes", null],
  ["Parametros", null],
  ["Valores observados", null],
  ["Registros censurados", null],
  ["Limites zero", null],
  ["Outliers para revisar", null],
];
summary.getRange("A1:B9").values = summaryRows;
const end = rows.length + 1;
summary.getRange("B2:B9").formulas = [
  [`=COUNTA('Base_analitica_preliminar'!$A$2:$A$${end})`],
  [eligibleMap.size],
  [stations.length],
  [parameters.length],
  [`=COUNT('Base_analitica_preliminar'!$O$2:$O$${end})`],
  [`=COUNTIF('Base_analitica_preliminar'!$AA$2:$AA$${end},"CENSURADO_NAO_USAR_COMO_OBSERVADO")+COUNTIF('Base_analitica_preliminar'!$AA$2:$AA$${end},"LIMITE_ZERO_REQUER_VERIFICACAO")`],
  [`=COUNTIF('Base_analitica_preliminar'!$S$2:$S$${end},"REQUER_VERIFICACAO")`],
  [`=COUNTIF('Base_analitica_preliminar'!$R$2:$R$${end},"REVISAR_OUTLIER")`],
];
summary.tables.add("A1:B9", true, "ResumoBaseAnaliticaTable");
summary.getRange("A1:B1").format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" } };
summary.getRange("A1:B9").format.autofitColumns();
summary.getRange("A:A").format.columnWidth = 34;

const parameterRows = [["parameter_standard", "n_registros", "n_observados", "n_censurados", "n_estacoes", "observacao"]];
for (const parameter of parameters) {
  const subset = rows.filter((r) => r[10] === parameter);
  const observed = subset.filter((r) => r[14] != null).length;
  const censored = subset.filter((r) => ["LT", "GT", "ND"].includes(r[13])).length;
  const nStations = new Set(subset.map((r) => r[8])).size;
  parameterRows.push([parameter, subset.length, observed, censored, nStations, censored / subset.length > 0.5 ? "Censura alta; requer metodo especifico." : "Disponivel para exploracao descritiva com as ressalvas registradas."]);
}
summary.getRangeByIndexes(0, 3, parameterRows.length, 6).values = parameterRows;
summary.tables.add(`D1:I${parameterRows.length}`, true, "ParametrosBaseAnaliticaTable");
summary.getRange("D1:I1").format = { fill: "#C65911", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
summary.getRange(`D1:I${parameterRows.length}`).format.autofitColumns();
summary.getRange("D:D").format.columnWidth = 30;
summary.getRange("I:I").format.columnWidth = 58;
summary.getRange(`I2:I${parameterRows.length}`).format.wrapText = true;
summary.showGridLines = false;

const protocol = workbook.worksheets.add("Protocolo_base_analitica");
const protocolRows = [
  ["regra_id", "campo ou situacao", "regra", "justificativa"],
  ["ANA-001", "Selecao de series", "Somente status CANDIDATA_DESCRITIVA.", "Evita misturar retratos pontuais e series com cobertura insuficiente."],
  ["ANA-002", "valor_observado_analise", "Preenchido apenas quando qualifier=OBSERVADO.", "O limite de censura nao e uma concentracao observada."],
  ["ANA-003", "limite_censura", "Preenchido apenas para LT ou GT.", "Preserva a informacao necessaria para metodos de dados censurados."],
  ["ANA-004", "Outliers", "Preservar o valor e marcar OBSERVADO_REVISAR_OUTLIER.", "Outlier estatistico pode ser evento ambiental real."],
  ["ANA-005", "Rede MH 2024", "Nao incluir na base temporal preliminar.", "A rede possui uma campanha e estacoes sem correspondencia validada com a rede EA."],
  ["ANA-006", "Analise temporal", "Nao interpretar a classificacao como autorizacao para teste de tendencia.", "As series possuem grandes lacunas entre 2012 e 2025."],
];
protocol.getRange(`A1:D${protocolRows.length}`).values = protocolRows;
protocol.tables.add(`A1:D${protocolRows.length}`, true, "ProtocoloBaseAnaliticaTable");
protocol.getRange("A1:D1").format = { fill: "#7030A0", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
protocol.getRange(`A1:D${protocolRows.length}`).format.autofitColumns();
protocol.getRange("B:B").format.columnWidth = 30;
protocol.getRange("C:D").format.columnWidth = 58;
protocol.getRange(`B2:D${protocolRows.length}`).format.wrapText = true;
protocol.freezePanes.freezeRows(1);
protocol.showGridLines = false;

await fs.mkdir(previewDir, { recursive: true });
const check = await workbook.inspect({ kind: "table", sheetId: "Resumo_base_analitica", range: `A1:I${Math.max(9, parameterRows.length)}`, include: "values,formulas", tableMaxRows: 20, tableMaxCols: 9, maxChars: 12000 });
await fs.writeFile(`${outputDir}/validation_summary.ndjson`, check.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
for (const [name, range] of [["Base_analitica_preliminar", "A1:AI35"], ["Resumo_base_analitica", `A1:I${Math.max(9, parameterRows.length)}`], ["Protocolo_base_analitica", `A1:D${protocolRows.length}`]]) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, records: rows.length, eligibleSeries: eligibleMap.size, stations: stations.length, parameters, observed: rows.filter((r) => r[14] != null).length, censored: rows.filter((r) => ["LT", "GT", "ND"].includes(r[13])).length }));
