import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step5/banco_mestre_laguna_araruama_auditado_censura.xlsx`;
const outputDir = `${root}/outputs/step6`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/banco_mestre_laguna_araruama_controle_qualidade.xlsx`;

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const master = workbook.worksheets.getItem("Banco_mestre_longo").getUsedRange().values;
const h = Object.fromEntries(master[0].map((name, index) => [name, index]));
const data = master.slice(1);
const masterEnd = master.length;

const physicalRules = {
  pH: [0, 14],
  Temperatura: [0, 50],
  Salinidade_campo: [0, 100],
  Salinidade_laboratorio: [0, 100],
  Oxigenio_dissolvido: [0, 30],
  Profundidade: [0, 100],
  Disco_Secchi: [0, 100],
  IQA_CCME_ponto: [0, 100],
};

function quantile(sorted, p) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

const groupMap = new Map();
for (const row of data) {
  const key = `${row[h.parameter_standard]}|${row[h.rede]}`;
  if (!groupMap.has(key)) groupMap.set(key, { parameter: row[h.parameter_standard], network: row[h.rede], units: new Set(), values: [] });
  const group = groupMap.get(key);
  group.units.add(row[h.unit_standard]);
  if (row[h.qualifier] === "OBSERVADO" && typeof row[h.value_numeric] === "number") group.values.push(row[h.value_numeric]);
}

const rulesRows = [];
for (const [key, group] of [...groupMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const values = group.values.sort((a, b) => a - b);
  const q1 = values.length >= 4 ? quantile(values, 0.25) : null;
  const q3 = values.length >= 4 ? quantile(values, 0.75) : null;
  const iqr = q1 == null ? null : q3 - q1;
  const lower = values.length >= 8 ? q1 - 1.5 * iqr : null;
  const upper = values.length >= 8 ? q3 + 1.5 * iqr : null;
  const physical = physicalRules[group.parameter] ?? [0, null];
  const units = [...group.units].sort();
  rulesRows.push([
    key, group.parameter, group.network, units.join(" | "), units.length,
    physical[0], physical[1], values.length, q1, q3, iqr, lower, upper,
    values.length >= 8 ? "IQR 1,5; flag de revisao, nao criterio de exclusao." : "Amostra observada insuficiente para flag IQR (n<8).",
  ]);
}

const rules = workbook.worksheets.add("Regras_QC");
const rulesHeaders = ["chave", "parameter_standard", "rede", "unidades_encontradas", "n_unidades", "min_fisico", "max_fisico", "n_observado", "Q1", "Q3", "IQR", "limite_inferior_IQR", "limite_superior_IQR", "observacao"];
rules.getRangeByIndexes(0, 0, rulesRows.length + 1, rulesHeaders.length).values = [rulesHeaders, ...rulesRows];
rules.tables.add(`A1:N${rulesRows.length + 1}`, true, "RegrasQCTable");
rules.getRange("A1:N1").format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
rules.getRange(`F2:M${rulesRows.length + 1}`).setNumberFormat("0.########");
rules.getRange(`A1:N${rulesRows.length + 1}`).format.autofitColumns();
rules.getRange("A:B").format.columnWidth = 30;
rules.getRange("D:D").format.columnWidth = 24;
rules.getRange("N:N").format.columnWidth = 48;
rules.getRange(`N2:N${rulesRows.length + 1}`).format.wrapText = true;
rules.freezePanes.freezeRows(1);
rules.freezePanes.freezeColumns(3);
rules.showGridLines = false;

const qc = workbook.worksheets.add("QC_registros");
const qcHeaders = ["record_id", "data", "ano", "rede", "station_original", "parameter_standard", "value_original", "value_numeric", "qualifier", "unit_standard", "chave", "n_chave_analitica", "qc_duplicata", "qc_censura", "qc_limite_zero", "qc_unidade", "qc_faixa_fisica", "qc_outlier_IQR", "qc_geral", "observacao_qc"];
const analyticalCounts = new Map();
for (const r of data) {
  const key = [r[h.data], r[h.rede], r[h.station_original], r[h.parameter_standard]].join("|");
  analyticalCounts.set(key, (analyticalCounts.get(key) ?? 0) + 1);
}
const ruleByKey = new Map(rulesRows.map((r) => [r[0], r]));
const qcRows = data.map((r) => {
  const groupKey = `${r[h.parameter_standard]}|${r[h.rede]}`;
  const analyticalKey = [r[h.data], r[h.rede], r[h.station_original], r[h.parameter_standard]].join("|");
  const count = analyticalCounts.get(analyticalKey);
  const rule = ruleByKey.get(groupKey);
  const qualifier = r[h.qualifier];
  const value = r[h.value_numeric];
  const duplicate = count > 1 ? "REVISAR_DUPLICATA" : "OK";
  const censored = ["LT", "GT", "ND"].includes(qualifier) ? "CENSURADO" : "OK";
  const zeroLimit = ["LT", "GT"].includes(qualifier) && Number(value) === 0 ? "REQUER_VERIFICACAO" : "OK";
  const unit = rule[3] === r[h.unit_standard] ? "OK" : "REVISAR_UNIDADE";
  let physical = "NAO_AVALIADO";
  let outlier = "NAO_AVALIADO";
  if (qualifier === "OBSERVADO" && typeof value === "number") {
    physical = ((rule[5] != null && value < rule[5]) || (rule[6] != null && value > rule[6])) ? "FORA_FAIXA_FISICA" : "OK";
    if (rule[7] >= 8) outlier = (value < rule[11] || value > rule[12]) ? "REVISAR_OUTLIER" : "OK";
  }
  const general = [duplicate, zeroLimit, unit, physical, outlier].some((x) => !["OK", "NAO_AVALIADO"].includes(x)) ? "REVISAR" : "OK";
  const note = general === "OK" ? "Sem flag estrutural ou estatistica." : "Flag de revisao; preservar o registro e conferir a fonte antes de qualquer decisao.";
  return [r[h.record_id], r[h.data], r[h.ano], r[h.rede], r[h.station_original], r[h.parameter_standard], r[h.value_original], value, qualifier, r[h.unit_standard], groupKey, count, duplicate, censored, zeroLimit, unit, physical, outlier, general, note];
});
qc.getRangeByIndexes(0, 0, qcRows.length + 1, qcHeaders.length).values = [qcHeaders, ...qcRows];
qc.tables.add(`A1:T${qcRows.length + 1}`, true, "QCRegistrosTable");
qc.getRange("A1:T1").format = { fill: "#7030A0", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
qc.getRange(`B2:B${qcRows.length + 1}`).setNumberFormat("yyyy-mm-dd");
qc.getRange(`H2:H${qcRows.length + 1}`).setNumberFormat("0.########");
qc.getRange(`A1:T${qcRows.length + 1}`).format.autofitColumns();
for (const c of [0, 3, 4, 5, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18]) qc.getRangeByIndexes(0, c, qcRows.length + 1, 1).format.columnWidth = 23;
qc.getRange("T:T").format.columnWidth = 50;
qc.getRange(`T2:T${qcRows.length + 1}`).format.wrapText = true;
qc.freezePanes.freezeRows(1);
qc.freezePanes.freezeColumns(6);
qc.showGridLines = false;

const summary = workbook.worksheets.add("Resumo_QC");
const labels = ["Total de registros", "Registros para revisar", "Duplicatas analiticas", "Valores censurados", "Limites zero", "Unidades para revisar", "Fora da faixa fisica", "Outliers IQR para revisar"];
summary.getRange("A1:B9").values = [["indicador", "valor"], ...labels.map((x) => [x, null])];
const qEnd = qcRows.length + 1;
summary.getRange("B2:B9").formulas = [
  [`=COUNTA('QC_registros'!$A$2:$A$${qEnd})`],
  [`=COUNTIF('QC_registros'!$S$2:$S$${qEnd},"REVISAR")`],
  [`=COUNTIF('QC_registros'!$M$2:$M$${qEnd},"REVISAR_DUPLICATA")`],
  [`=COUNTIF('QC_registros'!$N$2:$N$${qEnd},"CENSURADO")`],
  [`=COUNTIF('QC_registros'!$O$2:$O$${qEnd},"REQUER_VERIFICACAO")`],
  [`=COUNTIF('QC_registros'!$P$2:$P$${qEnd},"REVISAR_UNIDADE")`],
  [`=COUNTIF('QC_registros'!$Q$2:$Q$${qEnd},"FORA_FAIXA_FISICA")`],
  [`=COUNTIF('QC_registros'!$R$2:$R$${qEnd},"REVISAR_OUTLIER")`],
];
summary.tables.add("A1:B9", true, "ResumoQCTable");
summary.getRange("A1:B1").format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" } };
summary.getRange("A1:B9").format.autofitColumns();
summary.getRange("A:A").format.columnWidth = 36;
summary.showGridLines = false;

await fs.mkdir(previewDir, { recursive: true });
const check = await workbook.inspect({ kind: "table", sheetId: "Resumo_QC", range: "A1:B9", include: "values,formulas", tableMaxRows: 9, tableMaxCols: 2, maxChars: 6000 });
await fs.writeFile(`${outputDir}/validation_summary.ndjson`, check.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
for (const [name, range] of [["Regras_QC", `A1:N${rulesRows.length + 1}`], ["QC_registros", "A1:T32"], ["Resumo_QC", "A1:B9"]]) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, records: qcRows.length, ruleGroups: rulesRows.length }));
