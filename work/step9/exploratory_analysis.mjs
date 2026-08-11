import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step8/base_analitica_preliminar_laguna_araruama.xlsx`;
const outputDir = `${root}/outputs/step9`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/analise_exploratoria_descritiva_laguna_araruama.xlsx`;

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const base = workbook.worksheets.getItem("Base_analitica_preliminar").getUsedRange().values;
const h = Object.fromEntries(base[0].map((name, index) => [name, index]));
const data = base.slice(1);
const parameters = [...new Set(data.map((r) => r[h.parameter_standard]))].sort();

function quantile(sorted, p) {
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return lo === hi ? sorted[lo] : sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}
function stats(rows) {
  const values = rows.map((r) => r[h.valor_observado_analise]).filter((v) => typeof v === "number").sort((a, b) => a - b);
  const total = rows.length;
  const censored = rows.filter((r) => ["LT", "GT", "ND"].includes(r[h.qualifier])).length;
  const mean = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  const variance = values.length > 1 ? values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (values.length - 1) : null;
  return {
    total, observed: values.length, censored, pctCensored: total ? censored / total : 0,
    stations: new Set(rows.map((r) => r[h.station_original])).size,
    dates: new Set(rows.map((r) => String(r[h.data]))).size,
    mean, sd: variance == null ? null : Math.sqrt(variance),
    min: values.length ? values[0] : null, q1: quantile(values, 0.25), median: quantile(values, 0.5), q3: quantile(values, 0.75), max: values.length ? values.at(-1) : null,
  };
}

const annualRows = [];
for (const parameter of parameters) {
  const years = [...new Set(data.filter((r) => r[h.parameter_standard] === parameter).map((r) => r[h.ano]))].sort((a, b) => a - b);
  for (const year of years) {
    const subset = data.filter((r) => r[h.parameter_standard] === parameter && r[h.ano] === year);
    const s = stats(subset);
    annualRows.push([parameter, year, subset[0][h.unit_standard], s.total, s.observed, s.censored, s.pctCensored, s.stations, s.dates, s.mean, s.sd, s.min, s.q1, s.median, s.q3, s.max, "Estatisticas somente dos valores observados; censurados contabilizados separadamente."]);
  }
}

const annual = workbook.worksheets.add("EDA_parametro_ano");
const annualHeaders = ["parameter_standard", "ano", "unidade", "n_total", "n_observados", "n_censurados", "percentual_censurado", "n_estacoes", "n_datas", "media", "desvio_padrao", "minimo", "Q1", "mediana", "Q3", "maximo", "observacao"];
annual.getRangeByIndexes(0, 0, annualRows.length + 1, annualHeaders.length).values = [annualHeaders, ...annualRows];
annual.tables.add(`A1:Q${annualRows.length + 1}`, true, "EDAParametroAnoTable");
annual.getRange("A1:Q1").format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
annual.getRange(`G2:G${annualRows.length + 1}`).setNumberFormat("0.0%");
annual.getRange(`J2:P${annualRows.length + 1}`).setNumberFormat("0.########");
annual.getRange(`A1:Q${annualRows.length + 1}`).format.autofitColumns();
annual.getRange("A:A").format.columnWidth = 30;
annual.getRange("Q:Q").format.columnWidth = 58;
annual.getRange(`Q2:Q${annualRows.length + 1}`).format.wrapText = true;
annual.freezePanes.freezeRows(1);
annual.freezePanes.freezeColumns(3);
annual.showGridLines = false;

const stationSeries = new Map();
for (const r of data) {
  const key = `${r[h.station_original]}|${r[h.parameter_standard]}`;
  if (!stationSeries.has(key)) stationSeries.set(key, []);
  stationSeries.get(key).push(r);
}
const stationRows = [];
for (const [key, subset] of [...stationSeries.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const [station, parameter] = key.split("|");
  const s = stats(subset);
  const years = [...new Set(subset.map((r) => r[h.ano]))].sort((a, b) => a - b);
  stationRows.push([station, parameter, subset[0][h.unit_standard], years.length, years[0], years.at(-1), s.total, s.observed, s.censored, s.pctCensored, s.mean, s.sd, s.min, s.q1, s.median, s.q3, s.max, subset.filter((r) => r[h.qc_outlier] === "REVISAR_OUTLIER").length]);
}
const station = workbook.worksheets.add("EDA_parametro_estacao");
const stationHeaders = ["station_original", "parameter_standard", "unidade", "n_anos", "primeiro_ano", "ultimo_ano", "n_total", "n_observados", "n_censurados", "percentual_censurado", "media", "desvio_padrao", "minimo", "Q1", "mediana", "Q3", "maximo", "n_outliers_revisao"];
station.getRangeByIndexes(0, 0, stationRows.length + 1, stationHeaders.length).values = [stationHeaders, ...stationRows];
station.tables.add(`A1:R${stationRows.length + 1}`, true, "EDAParametroEstacaoTable");
station.getRange("A1:R1").format = { fill: "#7030A0", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
station.getRange(`J2:J${stationRows.length + 1}`).setNumberFormat("0.0%");
station.getRange(`K2:Q${stationRows.length + 1}`).setNumberFormat("0.########");
station.getRange(`A1:R${stationRows.length + 1}`).format.autofitColumns();
station.getRange("A:B").format.columnWidth = 30;
station.freezePanes.freezeRows(1);
station.freezePanes.freezeColumns(2);
station.showGridLines = false;

const overviewRows = [];
for (const parameter of parameters) {
  const subset = data.filter((r) => r[h.parameter_standard] === parameter);
  const s = stats(subset);
  const annualSubset = annualRows.filter((r) => r[0] === parameter && typeof r[13] === "number");
  const low = annualSubset.reduce((a, b) => a[13] < b[13] ? a : b);
  const high = annualSubset.reduce((a, b) => a[13] > b[13] ? a : b);
  overviewRows.push([parameter, subset[0][h.unit_standard], s.total, s.observed, s.censored, s.pctCensored, s.stations, s.median, low[1], low[13], high[1], high[13], parameter === "Nitrogenio_amoniacal" ? "Censura alta e apenas tres estacoes; nao interpretar medianas observadas como representativas do conjunto." : "Diferencas entre anos sao descritivas e podem refletir estacoes, datas e esforco amostral distintos."]);
}
const overview = workbook.worksheets.add("Resumo_EDA");
const overviewHeaders = ["parameter_standard", "unidade", "n_total", "n_observados", "n_censurados", "percentual_censurado", "n_estacoes", "mediana_geral_observada", "ano_menor_mediana", "menor_mediana_anual", "ano_maior_mediana", "maior_mediana_anual", "interpretacao_limitada"];
overview.getRangeByIndexes(0, 0, overviewRows.length + 1, overviewHeaders.length).values = [overviewHeaders, ...overviewRows];
overview.tables.add(`A1:M${overviewRows.length + 1}`, true, "ResumoEDATable");
overview.getRange("A1:M1").format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
overview.getRange(`F2:F${overviewRows.length + 1}`).setNumberFormat("0.0%");
overview.getRange(`H2:L${overviewRows.length + 1}`).setNumberFormat("0.########");
overview.getRange(`A1:M${overviewRows.length + 1}`).format.autofitColumns();
overview.getRange("A:A").format.columnWidth = 30;
overview.getRange("M:M").format.columnWidth = 72;
overview.getRange(`M2:M${overviewRows.length + 1}`).format.wrapText = true;
overview.showGridLines = false;

const charts = workbook.worksheets.add("Graficos_EDA");
charts.showGridLines = false;
const colorByParameter = { pH: "#3366CC", Oxigenio_dissolvido: "#109618", Fosforo_total: "#FF9900", Nitrato: "#DC3912", Nitrogenio_amoniacal: "#990099" };
for (let i = 0; i < parameters.length; i++) {
  const parameter = parameters[i];
  const subset = annualRows.filter((r) => r[0] === parameter);
  const start = 2 + i * 18;
  charts.getRange(`A${start}:F${start + subset.length}`).values = [
    ["Ano", "Mediana observada", "Q1", "Q3", "n observado", "% censurado"],
    ...subset.map((r) => [String(r[1]), r[13], r[12], r[14], r[4], r[6]])
  ];
  charts.getRange(`A${start}:F${start}`).format = { fill: colorByParameter[parameter] ?? "#1F4E78", font: { bold: true, color: "#FFFFFF" } };
  charts.getRange(`F${start + 1}:F${start + subset.length}`).setNumberFormat("0.0%");
  charts.getRange(`A${start}:F${start + subset.length}`).format.autofitColumns();
  const chart = charts.charts.add("line", charts.getRange(`A${start}:B${start + subset.length}`));
  chart.title = `${parameter}: mediana anual dos valores observados`;
  chart.hasLegend = false;
  chart.xAxis = { axisType: "textAxis", title: { text: "Ano" } };
  chart.yAxis = { title: { text: subset[0][2] }, numberFormatCode: "0.00" };
  chart.setPosition(`H${start}`, `P${start + 14}`);
}

const notes = workbook.worksheets.add("Notas_EDA");
const noteRows = [
  ["nota_id", "tema", "nota"],
  ["EDA-001", "Escopo", "Analise descritiva; nenhum teste de tendencia, causalidade ou significancia foi aplicado."],
  ["EDA-002", "Censura", "Media, mediana, quartis e extremos foram calculados apenas com valores observados. A proporcao censurada e apresentada separadamente."],
  ["EDA-003", "Comparacao anual", "Os anos possuem numero de estacoes, datas e campanhas diferentes. Mudancas nas estatisticas anuais nao devem ser interpretadas isoladamente como mudanca ambiental."],
  ["EDA-004", "Outliers", "Outliers marcados anteriormente foram mantidos nas estatisticas; representam pontos para conferencia, nao erros confirmados."],
  ["EDA-005", "Nitrogenio amoniacal", "A base candidata inclui apenas tres estacoes e censura alta; estatisticas dos detectados podem sofrer vies de selecao."],
  ["EDA-006", "Rede", "Os graficos e resumos temporais usam somente a rede INEA_EA. A campanha MH de 2024 permanece separada."],
];
notes.getRange(`A1:C${noteRows.length}`).values = noteRows;
notes.tables.add(`A1:C${noteRows.length}`, true, "NotasEDATable");
notes.getRange("A1:C1").format = { fill: "#C65911", font: { bold: true, color: "#FFFFFF" } };
notes.getRange(`A1:C${noteRows.length}`).format.autofitColumns();
notes.getRange("B:B").format.columnWidth = 28;
notes.getRange("C:C").format.columnWidth = 85;
notes.getRange(`C2:C${noteRows.length}`).format.wrapText = true;
notes.showGridLines = false;

await fs.mkdir(previewDir, { recursive: true });
const check = await workbook.inspect({ kind: "table", sheetId: "Resumo_EDA", range: `A1:M${overviewRows.length + 1}`, include: "values,formulas", tableMaxRows: 10, tableMaxCols: 13, maxChars: 12000 });
await fs.writeFile(`${outputDir}/validation_summary.ndjson`, check.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
for (const [name, range] of [["EDA_parametro_ano", `A1:Q${annualRows.length + 1}`], ["EDA_parametro_estacao", "A1:R35"], ["Resumo_EDA", `A1:M${overviewRows.length + 1}`], ["Graficos_EDA", "A1:P90"], ["Notas_EDA", `A1:C${noteRows.length}`]]) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, annualGroups: annualRows.length, stationSeries: stationRows.length, parameters, charts: parameters.length }));
