import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step6/banco_mestre_laguna_araruama_controle_qualidade.xlsx`;
const outputDir = `${root}/outputs/step7`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/banco_mestre_laguna_araruama_cobertura_elegibilidade.xlsx`;
const years = Array.from({ length: 14 }, (_, i) => 2012 + i);

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const master = workbook.worksheets.getItem("Banco_mestre_longo").getUsedRange().values;
const h = Object.fromEntries(master[0].map((name, index) => [name, index]));
const data = master.slice(1);
const qcData = workbook.worksheets.getItem("QC_registros").getUsedRange().values;
const qh = Object.fromEntries(qcData[0].map((name, index) => [name, index]));
const outlierIds = new Set(qcData.slice(1).filter((r) => r[qh.qc_outlier_IQR] === "REVISAR_OUTLIER").map((r) => r[qh.record_id]));

const networks = [...new Set(data.map((r) => r[h.rede]))].sort();
const stationsByNetwork = new Map();
const parametersByNetwork = new Map();
for (const network of networks) {
  stationsByNetwork.set(network, [...new Set(data.filter((r) => r[h.rede] === network).map((r) => r[h.station_original]))].sort());
  parametersByNetwork.set(network, [...new Set(data.filter((r) => r[h.rede] === network).map((r) => r[h.parameter_standard]))].sort());
}

const countMap = new Map();
for (const r of data) {
  const key = [r[h.rede], r[h.station_original], r[h.parameter_standard], r[h.ano]].join("|");
  if (!countMap.has(key)) countMap.set(key, { total: 0, observed: 0, censored: 0 });
  const item = countMap.get(key);
  item.total++;
  if (r[h.qualifier] === "OBSERVADO") item.observed++;
  if (["LT", "GT", "ND"].includes(r[h.qualifier])) item.censored++;
}

const coverageRows = [];
for (const network of networks) {
  for (const station of stationsByNetwork.get(network)) {
    for (const parameter of parametersByNetwork.get(network)) {
      for (const year of years) {
        const item = countMap.get([network, station, parameter, year].join("|")) ?? { total: 0, observed: 0, censored: 0 };
        coverageRows.push([network, station, parameter, year, item.total, item.observed, item.censored, item.total > 0 ? "PRESENTE" : "AUSENTE"]);
      }
    }
  }
}

const coverage = workbook.worksheets.add("Cobertura_est_param_ano");
const coverageHeaders = ["rede", "station_original", "parameter_standard", "ano", "n_registros", "n_observados", "n_censurados", "presenca"];
coverage.getRangeByIndexes(0, 0, coverageRows.length + 1, coverageHeaders.length).values = [coverageHeaders, ...coverageRows];
coverage.tables.add(`A1:H${coverageRows.length + 1}`, true, "CoberturaEstParamAnoTable");
coverage.getRange("A1:H1").format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
coverage.getRange(`A1:H${coverageRows.length + 1}`).format.autofitColumns();
coverage.getRange("A:C").format.columnWidth = 28;
coverage.freezePanes.freezeRows(1);
coverage.freezePanes.freezeColumns(3);
coverage.showGridLines = false;

const seriesMap = new Map();
for (const r of data) {
  const key = [r[h.rede], r[h.station_original], r[h.parameter_standard]].join("|");
  if (!seriesMap.has(key)) seriesMap.set(key, { network: r[h.rede], station: r[h.station_original], parameter: r[h.parameter_standard], years: new Set(), total: 0, observed: 0, censored: 0, outliers: 0 });
  const s = seriesMap.get(key);
  s.years.add(r[h.ano]);
  s.total++;
  if (r[h.qualifier] === "OBSERVADO") s.observed++;
  if (["LT", "GT", "ND"].includes(r[h.qualifier])) s.censored++;
  if (outlierIds.has(r[h.record_id])) s.outliers++;
}

const networkAvailableYears = new Map();
for (const network of networks) networkAvailableYears.set(network, new Set(data.filter((r) => r[h.rede] === network).map((r) => r[h.ano])));
const eligibilityRows = [];
for (const s of [...seriesMap.values()].sort((a, b) => a.network.localeCompare(b.network) || a.station.localeCompare(b.station) || a.parameter.localeCompare(b.parameter))) {
  const ys = [...s.years].sort((a, b) => a - b);
  const nYears = ys.length;
  const first = ys[0];
  const last = ys.at(-1);
  const span = last - first + 1;
  const gapYears = span - nYears;
  const available = networkAvailableYears.get(s.network).size;
  const coverageNetwork = nYears / available;
  const pctCensored = s.total ? s.censored / s.total : 0;
  let status = "INSUFICIENTE";
  if (nYears === 1) status = "RETRATO_UNICO";
  else if (nYears >= 5 && s.total >= 10 && s.observed >= 5) status = "CANDIDATA_DESCRITIVA";
  else if (nYears >= 2) status = "COBERTURA_LIMITADA";
  const constraint = pctCensored > 0.5 ? "CENSURA_ALTA" : pctCensored >= 0.2 ? "CENSURA_RELEVANTE" : "SEM_RESTRICAO_GRAVE_DE_CENSURA";
  eligibilityRows.push([s.network, s.station, s.parameter, nYears, first, last, span, gapYears, available, coverageNetwork, s.total, s.observed, s.censored, pctCensored, s.outliers, status, constraint, "Classificacao para exploracao; nao autoriza teste de tendencia ou inferencia sem diagnostico adicional."]);
}

const eligibility = workbook.worksheets.add("Elegibilidade_series");
const eligibilityHeaders = ["rede", "station_original", "parameter_standard", "n_anos_com_dados", "primeiro_ano", "ultimo_ano", "amplitude_calendario", "lacunas_no_intervalo", "anos_disponiveis_na_rede", "cobertura_anos_rede", "n_registros", "n_observados", "n_censurados", "percentual_censurado", "n_outliers_revisao", "status_cobertura", "restricao_censura", "observacao"];
eligibility.getRangeByIndexes(0, 0, eligibilityRows.length + 1, eligibilityHeaders.length).values = [eligibilityHeaders, ...eligibilityRows];
eligibility.tables.add(`A1:R${eligibilityRows.length + 1}`, true, "ElegibilidadeSeriesTable");
eligibility.getRange("A1:R1").format = { fill: "#7030A0", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
eligibility.getRange(`J2:J${eligibilityRows.length + 1}`).setNumberFormat("0.0%");
eligibility.getRange(`N2:N${eligibilityRows.length + 1}`).setNumberFormat("0.0%");
eligibility.getRange(`A1:R${eligibilityRows.length + 1}`).format.autofitColumns();
for (const c of [0, 1, 2, 15, 16]) eligibility.getRangeByIndexes(0, c, eligibilityRows.length + 1, 1).format.columnWidth = 28;
eligibility.getRange("R:R").format.columnWidth = 55;
eligibility.getRange(`R2:R${eligibilityRows.length + 1}`).format.wrapText = true;
eligibility.freezePanes.freezeRows(1);
eligibility.freezePanes.freezeColumns(3);
eligibility.showGridLines = false;

const summary = workbook.worksheets.add("Resumo_elegibilidade");
const summaryRows = [
  ["indicador", "valor"],
  ["Series avaliadas", null],
  ["Candidatas descritivas", null],
  ["Cobertura limitada", null],
  ["Retrato unico", null],
  ["Insuficientes", null],
  ["Com censura alta", null],
  ["Com censura relevante", null],
];
summary.getRange("A1:B8").values = summaryRows;
const eEnd = eligibilityRows.length + 1;
summary.getRange("B2:B8").formulas = [
  [`=COUNTA('Elegibilidade_series'!$A$2:$A$${eEnd})`],
  [`=COUNTIF('Elegibilidade_series'!$P$2:$P$${eEnd},"CANDIDATA_DESCRITIVA")`],
  [`=COUNTIF('Elegibilidade_series'!$P$2:$P$${eEnd},"COBERTURA_LIMITADA")`],
  [`=COUNTIF('Elegibilidade_series'!$P$2:$P$${eEnd},"RETRATO_UNICO")`],
  [`=COUNTIF('Elegibilidade_series'!$P$2:$P$${eEnd},"INSUFICIENTE")`],
  [`=COUNTIF('Elegibilidade_series'!$Q$2:$Q$${eEnd},"CENSURA_ALTA")`],
  [`=COUNTIF('Elegibilidade_series'!$Q$2:$Q$${eEnd},"CENSURA_RELEVANTE")`],
];
summary.tables.add("A1:B8", true, "ResumoElegibilidadeTable");
summary.getRange("A1:B1").format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" } };
summary.getRange("A1:B8").format.autofitColumns();
summary.getRange("A:A").format.columnWidth = 34;

const criteriaRows = [
  ["status", "criterio", "interpretacao"],
  ["CANDIDATA_DESCRITIVA", ">=5 anos, >=10 registros e >=5 observados", "Permite exploracao temporal descritiva; ainda requer avaliar lacunas, censura, sazonalidade e dependencia."],
  ["COBERTURA_LIMITADA", "2 a 4 anos, ou cobertura que nao satisfaz o criterio acima", "Usar apenas em comparacoes limitadas e claramente qualificadas."],
  ["RETRATO_UNICO", "1 ano", "Caracterizacao pontual; nao permite inferir tendencia."],
  ["INSUFICIENTE", "Sem cobertura utilizavel", "Nao usar em analise temporal."],
  ["CENSURA_ALTA", ">50% censurado", "Exige metodo especifico para dados censurados; medias convencionais podem ser inadequadas."],
  ["CENSURA_RELEVANTE", "20% a 50% censurado", "Exige analise de sensibilidade e justificativa do tratamento."],
];
summary.getRange(`D1:F${criteriaRows.length}`).values = criteriaRows;
summary.tables.add(`D1:F${criteriaRows.length}`, true, "CriteriosElegibilidadeTable");
summary.getRange("D1:F1").format = { fill: "#C65911", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
summary.getRange(`D1:F${criteriaRows.length}`).format.autofitColumns();
summary.getRange("D:D").format.columnWidth = 28;
summary.getRange("E:E").format.columnWidth = 48;
summary.getRange("F:F").format.columnWidth = 62;
summary.getRange(`E2:F${criteriaRows.length}`).format.wrapText = true;
summary.showGridLines = false;

await fs.mkdir(previewDir, { recursive: true });
const summaryEnd = Math.max(summaryRows.length, criteriaRows.length);
const check = await workbook.inspect({ kind: "table", sheetId: "Resumo_elegibilidade", range: `A1:F${summaryEnd}`, include: "values,formulas", tableMaxRows: 12, tableMaxCols: 6, maxChars: 9000 });
await fs.writeFile(`${outputDir}/validation_summary.ndjson`, check.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
for (const [name, range] of [["Cobertura_est_param_ano", "A1:H35"], ["Elegibilidade_series", "A1:R35"], ["Resumo_elegibilidade", `A1:F${summaryEnd}`]]) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, coverageRows: coverageRows.length, series: eligibilityRows.length, networks, stations: Object.fromEntries(networks.map((n) => [n, stationsByNetwork.get(n).length])) }));
