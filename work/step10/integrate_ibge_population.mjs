import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step9/analise_exploratoria_descritiva_laguna_araruama.xlsx`;
const populationPath = `${root}/data/raw/ibge/sidra_t6579_populacao_municipios_laguna.json`;
const metadataPath = `${root}/data/raw/ibge/sidra_t6579_populacao_municipios_laguna_metadata.json`;
const outputDir = `${root}/outputs/step10`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/integracao_preliminar_ibge_qualidade_agua.xlsx`;

function pearson(x, y) {
  const n = x.length;
  if (n < 2) return null;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  const num = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0);
  const dx = Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0));
  const dy = Math.sqrt(y.reduce((s, v) => s + (v - my) ** 2, 0));
  return dx && dy ? num / (dx * dy) : null;
}
function ranks(values) {
  const sorted = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const result = Array(values.length);
  for (let start = 0; start < sorted.length;) {
    let end = start;
    while (end + 1 < sorted.length && sorted[end + 1].v === sorted[start].v) end++;
    const rank = (start + end + 2) / 2;
    for (let j = start; j <= end; j++) result[sorted[j].i] = rank;
    start = end + 1;
  }
  return result;
}
function spearman(x, y) { return pearson(ranks(x), ranks(y)); }

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const metadata = JSON.parse(await fs.readFile(metadataPath, "utf8"));
const municipalityNames = { "3300209": "Araruama", "3300704": "Cabo Frio", "3301876": "Iguaba Grande", "3305208": "São Pedro da Aldeia" };
const population = JSON.parse(await fs.readFile(populationPath, "utf8")).slice(1)
  .filter((r) => municipalityNames[r.D1C] && Number(r.D2C) >= 2012 && Number(r.D2C) <= 2025)
  .map((r) => ({ codigo_ibge: r.D1C, municipio: municipalityNames[r.D1C], ano: r.D2C, populacao_estimada: r.V, unidade: r.MN, tabela_sidra: "6579", variavel_sidra: r.D3C, endpoint: metadata?.endpoint, consultado_em_utc: metadata?.consultado_em_utc }));
const annualEda = workbook.worksheets.getItem("EDA_parametro_ano").getUsedRange().values;
const ah = Object.fromEntries(annualEda[0].map((name, index) => [name, index]));
const eda = annualEda.slice(1);

const popRows = population.map((r) => [r.codigo_ibge, r.municipio, Number(r.ano), Number(r.populacao_estimada), r.unidade, Number(r.tabela_sidra), Number(r.variavel_sidra), r.endpoint, r.consultado_em_utc]);
const raw = workbook.worksheets.add("IBGE_populacao_municipal");
const popHeaders = ["codigo_ibge", "municipio", "ano", "populacao_estimada", "unidade", "tabela_sidra", "variavel_sidra", "endpoint", "consultado_em_utc"];
raw.getRangeByIndexes(0, 0, popRows.length + 1, popHeaders.length).values = [popHeaders, ...popRows];
raw.tables.add(`A1:I${popRows.length + 1}`, true, "IBGEPopulacaoMunicipalTable");
raw.getRange("A1:I1").format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
raw.getRange(`D2:D${popRows.length + 1}`).setNumberFormat("#,##0");
raw.getRange(`A1:I${popRows.length + 1}`).format.autofitColumns();
raw.getRange("A:B").format.columnWidth = 24;
raw.getRange("H:H").format.columnWidth = 70;
raw.getRange(`H2:H${popRows.length + 1}`).format.wrapText = true;
raw.freezePanes.freezeRows(1);
raw.showGridLines = false;

const years = [...new Set(popRows.map((r) => r[2]))].sort((a, b) => a - b);
const municipalities = [...new Set(popRows.map((r) => r[1]))].sort();
const totalByYear = new Map();
const wideRows = years.map((year) => {
  const values = municipalities.map((m) => popRows.find((r) => r[1] === m && r[2] === year)?.[3] ?? null);
  const total = values.every((v) => typeof v === "number") ? values.reduce((a, b) => a + b, 0) : null;
  totalByYear.set(year, total);
  return [year, ...values, total, null, year === 2021 ? "A serie de estimativas nao inclui 2022-2023; nao interpolado." : ""];
});
const popAnnual = workbook.worksheets.add("IBGE_populacao_anual");
const wideHeaders = ["ano", ...municipalities, "total_lindeiros", "crescimento_desde_2012", "observacao"];
const lastWideCol = String.fromCharCode(64 + wideHeaders.length);
popAnnual.getRangeByIndexes(0, 0, wideRows.length + 1, wideHeaders.length).values = [wideHeaders, ...wideRows];
const totalCol = 2 + municipalities.length;
const growthCol = totalCol + 1;
const totalLetter = String.fromCharCode(64 + totalCol);
const growthLetter = String.fromCharCode(64 + growthCol);
for (let i = 0; i < wideRows.length; i++) {
  const row = i + 2;
  popAnnual.getRange(`${growthLetter}${row}`).formulas = [[`=IF(${totalLetter}${row}="","",${totalLetter}${row}/$${totalLetter}$2-1)`]];
}
popAnnual.tables.add(`A1:${lastWideCol}${wideRows.length + 1}`, true, "IBGEPopulacaoAnualTable");
popAnnual.getRange(`A1:${lastWideCol}1`).format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
popAnnual.getRange(`B2:${totalLetter}${wideRows.length + 1}`).setNumberFormat("#,##0");
popAnnual.getRange(`${growthLetter}2:${growthLetter}${wideRows.length + 1}`).setNumberFormat("0.0%");
popAnnual.getUsedRange().format.autofitColumns();
popAnnual.getRange("H:H").format.columnWidth = 48;
popAnnual.freezePanes.freezeRows(1);
popAnnual.showGridLines = false;

const waterYears = [...new Set(eda.map((r) => r[ah.ano]))].sort((a, b) => a - b).filter((y) => totalByYear.has(y));
const parameters = [...new Set(eda.map((r) => r[ah.parameter_standard]))].sort();
const integrationHeaders = ["ano", "populacao_total_lindeiros"];
for (const p of parameters) integrationHeaders.push(`${p}_mediana_observada`, `${p}_n_observado`, `${p}_pct_censurado`);
const integrationRows = waterYears.map((year) => {
  const row = [year, totalByYear.get(year)];
  for (const p of parameters) {
    const item = eda.find((r) => r[ah.ano] === year && r[ah.parameter_standard] === p);
    row.push(item?.[ah.mediana] ?? null, item?.[ah.n_observados] ?? 0, item?.[ah.percentual_censurado] ?? null);
  }
  return row;
});
const integration = workbook.worksheets.add("Integracao_pressao_estado");
integration.getRangeByIndexes(0, 0, integrationRows.length + 1, integrationHeaders.length).values = [integrationHeaders, ...integrationRows];
const lastCol = String.fromCharCode(64 + integrationHeaders.length);
integration.tables.add(`A1:${lastCol}${integrationRows.length + 1}`, true, "IntegracaoPressaoEstadoTable");
integration.getRange(`A1:${lastCol}1`).format = { fill: "#7030A0", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
integration.getRange(`B2:B${integrationRows.length + 1}`).setNumberFormat("#,##0");
for (let c = 2; c < integrationHeaders.length; c += 3) {
  integration.getRangeByIndexes(1, c, integrationRows.length, 1).setNumberFormat("0.########");
  integration.getRangeByIndexes(1, c + 2, integrationRows.length, 1).setNumberFormat("0.0%");
}
integration.getUsedRange().format.autofitColumns();
for (let c = 2; c < integrationHeaders.length; c++) integration.getRangeByIndexes(0, c, integrationRows.length + 1, 1).format.columnWidth = 24;
integration.freezePanes.freezeRows(1);
integration.freezePanes.freezeColumns(2);
integration.showGridLines = false;

const associationRows = [];
for (const p of parameters) {
  const points = waterYears.map((year) => {
    const item = eda.find((r) => r[ah.ano] === year && r[ah.parameter_standard] === p);
    return [totalByYear.get(year), item?.[ah.mediana], year];
  }).filter(([pop, value]) => typeof pop === "number" && typeof value === "number");
  const x = points.map((r) => r[0]), y = points.map((r) => r[1]);
  const warning = p === "Nitrato"
    ? "Resultado dominado pelos valores muito elevados de 2015; conferir fonte e executar sensibilidade sem 2015."
    : p === "Nitrogenio_amoniacal"
      ? "Apenas tres estacoes candidatas e censura alta; associacao nao e confiavel para inferencia."
      : "n pequeno, anos descontínuos e populacao colinear com tempo; associacao apenas exploratoria.";
  associationRows.push([p, points.length, pearson(x, y), spearman(x, y), warning, "NAO CAUSAL"]);
  if (p === "Nitrato") {
    const sensitivity = points.filter((r) => r[2] !== 2015);
    const sx = sensitivity.map((r) => r[0]), sy = sensitivity.map((r) => r[1]);
    associationRows.push(["Nitrato_sem_2015_sensibilidade", sensitivity.length, pearson(sx, sy), spearman(sx, sy), "Analise de sensibilidade; 2015 permanece preservado no banco e requer verificacao.", "NAO CAUSAL"]);
  }
}
const associations = workbook.worksheets.add("Associacoes_exploratorias");
const associationHeaders = ["parameter_standard", "n_anos", "correlacao_Pearson", "correlacao_Spearman", "limitacao_principal", "interpretacao"];
associations.getRangeByIndexes(0, 0, associationRows.length + 1, associationHeaders.length).values = [associationHeaders, ...associationRows];
associations.tables.add(`A1:F${associationRows.length + 1}`, true, "AssociacoesExploratoriasTable");
associations.getRange("A1:F1").format = { fill: "#C65911", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
associations.getRange(`C2:D${associationRows.length + 1}`).setNumberFormat("0.000");
associations.getUsedRange().format.autofitColumns();
associations.getRange("A:A").format.columnWidth = 36;
associations.getRange("E:E").format.columnWidth = 75;
associations.getRange(`E2:E${associationRows.length + 1}`).format.wrapText = true;
associations.freezePanes.freezeRows(1);
associations.showGridLines = false;

const notes = workbook.worksheets.add("Notas_integracao_IBGE");
const noteRows = [
  ["nota_id", "tema", "nota"],
  ["IBGE-001", "Fonte", `SIDRA tabela ${metadata.tabela}, variavel ${metadata.variavel}; consulta ${metadata.consultado_em_utc}.`],
  ["IBGE-002", "Territorio", "Araruama, Cabo Frio, Iguaba Grande e Sao Pedro da Aldeia foram usados como proxy preliminar de populacao lindeira; nao equivalem a populacao da bacia contribuinte."],
  ["IBGE-003", "Saquarema", "Nao incluida nesta etapa; sua participacao deve ser definida por delimitacao cartografica da bacia, e nao por conveniencia estatistica."],
  ["IBGE-004", "Anos ausentes", "A tabela de estimativas consultada nao retornou 2022 e 2023. Nenhuma interpolacao foi aplicada."],
  ["IBGE-005", "Causalidade", "Correlacao populacao-qualidade da agua nao demonstra causalidade; populacao, saneamento, urbanizacao e tempo sao confundidores."],
  ["IBGE-006", "Proximo dado", "Integrar esgotamento sanitario e domicilios sem atendimento adequado do Censo 2010/2022 antes de interpretar pressao antropica."],
];
notes.getRange(`A1:C${noteRows.length}`).values = noteRows;
notes.tables.add(`A1:C${noteRows.length}`, true, "NotasIntegracaoIBGETable");
notes.getRange("A1:C1").format = { fill: "#5B9BD5", font: { bold: true, color: "#FFFFFF" } };
notes.getRange(`A1:C${noteRows.length}`).format.autofitColumns();
notes.getRange("B:B").format.columnWidth = 26;
notes.getRange("C:C").format.columnWidth = 90;
notes.getRange(`C2:C${noteRows.length}`).format.wrapText = true;
notes.showGridLines = false;

const charts = workbook.worksheets.add("Graficos_pressao_estado");
charts.showGridLines = false;
for (let i = 0; i < parameters.length; i++) {
  const p = parameters[i];
  const pIndex = parameters.indexOf(p);
  const medCol = 3 + pIndex * 3;
  const medLetter = String.fromCharCode(64 + medCol);
  const start = 2 + i * 17;
  charts.getRange(`A${start}:B${start + waterYears.length}`).values = [
    ["Populacao lindeira (proxy)", `${p} - mediana observada`],
    ...integrationRows.map((r) => [r[1], r[medCol - 1]])
  ];
  charts.getRange(`A${start}:B${start}`).format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" } };
  charts.getRange(`A${start + 1}:A${start + waterYears.length}`).setNumberFormat("#,##0");
  const chart = charts.charts.add("scatter", charts.getRange(`A${start}:B${start + waterYears.length}`));
  chart.title = `${p} x populacao lindeira (exploratorio)`;
  chart.hasLegend = false;
  chart.xAxis = { title: { text: "Populacao total - proxy municipal" }, numberFormatCode: "#,##0" };
  chart.yAxis = { title: { text: eda.find((r) => r[ah.parameter_standard] === p)?.[ah.unidade] ?? "" }, numberFormatCode: "0.00" };
  chart.setPosition(`D${start}`, `L${start + 13}`);
}

await fs.mkdir(previewDir, { recursive: true });
const check = await workbook.inspect({ kind: "table", sheetId: "Associacoes_exploratorias", range: `A1:F${associationRows.length + 1}`, include: "values,formulas", tableMaxRows: 12, tableMaxCols: 6, maxChars: 10000 });
await fs.writeFile(`${outputDir}/validation_associations.ndjson`, check.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
for (const [name, range] of [["IBGE_populacao_anual", `A1:H${wideRows.length + 1}`], ["Integracao_pressao_estado", `A1:${lastCol}${integrationRows.length + 1}`], ["Associacoes_exploratorias", `A1:F${associationRows.length + 1}`], ["Notas_integracao_IBGE", `A1:C${noteRows.length}`], ["Graficos_pressao_estado", "A1:L86"]]) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);
console.log(JSON.stringify({ outputPath, populationRows: popRows.length, integrationYears: waterYears, associations: associationRows.map((r) => ({ parameter: r[0], n: r[1], pearson: r[2], spearman: r[3] })) }));
