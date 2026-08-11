import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const sourceWorkbook = "C:/Users/LUCIANO/Documents/Pesquisa/Dissertação Daniel/base_lagoa_araruama_2012_2025_com_ph_nutrientes.xlsx";
const outputDir = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL/outputs/step3";
const outputWorkbook = `${outputDir}/base_lagoa_araruama_2012_2025_com_dados_complementares.xlsx`;
const previewDir = `${outputDir}/previews`;
const sourceUrl = "https://cbhlagossaojoao.org.br/wp-content/uploads/2025/08/20250819165239_ZLJ1HWIAJX4_38.-Sinopse-reuniao-CT-Pesca-emergencial_25-01-25.pdf";
const sourceFile = "CBHLSJ_relatorio_fitoplancton_extra_2024-12.pdf";
const sustainabilityUrl = "https://grupoaguasdobrasil2022.relatorioanual.com.br/download/pt/relatorio-de-sustentabilidade-2022.pdf";

const stations = ["Excursionista", "Araruama", "Barbudo", "Iguabinha 2", "Camerum", "Pta. Da Baleia", "Olga Zacarias", "Boqueirão", "Siqueira", "Palmeiras"];

const physical = {
  "Temperatura": { unit: "°C", page: 23, values: ["28,3", "28,5", "28,3", "28,3", "27,6", "28,1", "28,6", "28,4", "28,2", "25,2"] },
  "Salinidade_campo": { unit: "‰", page: 23, values: ["42", "49", "51", "53", "44", "53", "40", "44", "49", "38"] },
  "Profundidade": { unit: "m", page: 23, values: ["1,8", "3", "4,5", "7,9", "1,2", "1,9", "1,2", "2", "1,1", "0,8"] },
  "Disco_Secchi": { unit: "m", page: 23, values: ["1", "1,4", "2", "2,1", "1,2", "1,9", "0,4", "1", "0,3", "0,2"] },
};

const chemistry = {
  "Turbidez": { unit: "NTU", values: ["2,10", "1,95", "1,51", "1,13", "1,29", "1,17", "6,48", "1,61", "4,86", "2,78"] },
  "Cor": { unit: "PtCo", values: ["41", "34", "20", "13", "16", "12", "110", "31", "66", "46"] },
  "pH": { unit: "adimensional", values: ["7,95", "8,21", "8,14", "8,12", "8,18", "8,10", "8,26", "8,24", "8,26", "8,27"] },
  "Fosforo_total": { unit: "mg/L", values: ["<0,01", "<0,01", "<0,01", "<0,01", "<0,01", "<0,01", "1,06", "<0,01", "0,23", "0,08"] },
  "Fosfato": { unit: "mg/L", values: ["N.D.", "N.D.", "N.D.", "N.D.", "N.D.", "N.D.", "N.D.", "N.D.", "0,04", "0,07"] },
  "Nitrito": { unit: "mg/L", values: ["<0,01", "0,01", "<0,01", "<0,01", "<0,01", "<0,01", "0,03", "<0,01", "<0,01", "0,01"] },
  "Nitrato": { unit: "mg/L", values: ["0,2", "0,12", "0,36", "1,01", "0,41", "0,22", "0,06", "0,67", "0,66", "0,51"] },
  "Nitrogenio_amoniacal": { unit: "mg/L", values: ["0,2", "0,09", "0,22", "0,04", "0,06", "0,07", "0,90", "0,15", "0,36", "0,06"] },
  "Nitrogenio_total": { unit: "mg/L", values: ["1,9", "1,6", "1,5", "1,7", "1,4", "1,7", "5,5", "2,1", "2,1", "0,8"] },
  "Nitrogenio_dissolvido": { unit: "mg/L", values: ["1,6", "0,9", "0,8", "1,34", "0,97", "0,83", "2,10", "1,67", "2,06", "0,79"] },
  "Clorofila": { unit: "µg/L", values: ["5,1", "1,43", "0,95", "1,44", "0,48", "0,24", "99,52", "0,49", "27,18", "3,58"] },
  "Feofitina": { unit: "µg/L", values: ["5,1", "<0,01", "<0,01", "<0,01", "0,02", "<0,01", "8,2", "0,36", "6,03", "<0,01"] },
  "DBO": { unit: "mg/L", values: ["6", "3", "4", "5", "3", "4", "4", "5", "4", "2"] },
  "Enterococos": { unit: "NMP/100 mL", values: ["<1,0", "<1,0", "<1,0", "<1,0", "<1,0", "<1,0", "143,0", "<1,0", "<1,0", "<1,0"] },
  "Salinidade_laboratorio": { unit: "‰", values: ["42", "49", "51", "53", "44", "53", "40", "44", "49", "38"] },
};

const phyto = {
  "Diatomaceas": ["68376", "50468", "68376", "5698", "45584", "24420", "286528", "86284", "100000", "27676"],
  "Dinoflagelados": ["260480", "1066748", "1050468", "126048", "153724", "131868", "211640", "134672", "1013024", "14652"],
  "Cianobacterias": [null, null, null, null, "814", "2442", "29304", "3256", "4070", "3256"],
  "Euglenophyceae": [null, null, null, null, null, null, "110704", "3256", null, null],
  "Fitoplancton_total": ["328856", "1117216", "1118844", "131746", "200122", "158730", "638176", "227468", "1117094", "45584"],
};

function parseOriginal(value) {
  if (value == null || value === "") return { numeric: null, qualifier: "NAO_REPORTADO" };
  const text = String(value).trim();
  if (/^N\.?D\.?$/i.test(text)) return { numeric: null, qualifier: "ND" };
  const match = text.match(/^([<>])\s*(\d+(?:,\d+)?)$/);
  if (match) return { numeric: Number(match[2].replace(",", ".")), qualifier: match[1] === "<" ? "LT" : "GT" };
  const numeric = Number(text.replace(",", "."));
  return { numeric: Number.isFinite(numeric) ? numeric : null, qualifier: "OBSERVADO" };
}

const headers = ["record_id", "data", "ano", "rede", "estacao_original", "parametro_original", "parametro_padronizado", "valor_original", "valor_numerico", "qualificador", "unidade_original", "origem", "source_file", "source_page", "source_table", "source_url", "observacoes"];
const rows = [];
let id = 1;

function add(parameter, unit, values, page, table, note = "") {
  values.forEach((original, index) => {
    if (original == null) return;
    const parsed = parseOriginal(original);
    rows.push([
      `COMP2024-${String(id++).padStart(4, "0")}`,
      new Date("2024-12-10T00:00:00"),
      2024,
      "MH_10_PONTOS",
      stations[index],
      parameter,
      parameter,
      original,
      parsed.numeric,
      parsed.qualifier,
      unit,
      "MH Análises Ambientais Ltda / CBHLSJ",
      sourceFile,
      page,
      table,
      sourceUrl,
      note,
    ]);
  });
}

for (const [parameter, spec] of Object.entries(physical)) add(parameter, spec.unit, spec.values, spec.page, "Parâmetros de campo");
for (const [parameter, spec] of Object.entries(chemistry)) add(parameter, spec.unit, spec.values, 25, "Tabela 02 - parâmetros físico-químicos");
for (const [parameter, values] of Object.entries(phyto)) add(parameter, "células/L", values, 19, "Tabela 1 - densidade celular", "Células em branco no documento não foram convertidas em zero nem transcritas.");

const input = await FileBlob.load(sourceWorkbook);
const workbook = await SpreadsheetFile.importXlsx(input);
await fs.mkdir(previewDir, { recursive: true });

for (const name of ["Base_monitoramento", "Cobertura_temporal", "Dicionario", "IQA_areas", "IQA_2012_2025"]) {
  const preview = await workbook.render({ sheetName: name, autoCrop: "all", scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/before_${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}

const dataSheet = workbook.worksheets.add("Dados_complementares");
dataSheet.getRangeByIndexes(0, 0, rows.length + 1, headers.length).values = [headers, ...rows];
dataSheet.tables.add(`A1:Q${rows.length + 1}`, true, "DadosComplementaresTable");
dataSheet.getRange("A1:Q1").format = { fill: "#1F4E78", font: { bold: true, color: "#FFFFFF" }, wrapText: true, verticalAlignment: "center" };
dataSheet.getRange(`A2:Q${rows.length + 1}`).format.borders = { preset: "inside", style: "thin", color: "#D9E2F3" };
dataSheet.getRange(`B2:B${rows.length + 1}`).setNumberFormat("yyyy-mm-dd");
dataSheet.getRange(`I2:I${rows.length + 1}`).setNumberFormat("0.########");
dataSheet.getRange(`A1:Q${rows.length + 1}`).format.autofitColumns();
for (const col of [0, 3, 4, 5, 6, 7, 9, 10, 11, 12, 14, 16]) dataSheet.getRangeByIndexes(0, col, rows.length + 1, 1).format.columnWidth = 24;
dataSheet.getRangeByIndexes(0, 15, rows.length + 1, 1).format.columnWidth = 45;
dataSheet.getRange(`P2:P${rows.length + 1}`).format.wrapText = true;
dataSheet.getRange(`Q2:Q${rows.length + 1}`).format.wrapText = true;
dataSheet.freezePanes.freezeRows(1);
dataSheet.freezePanes.freezeColumns(5);
dataSheet.showGridLines = false;

const sourceSheet = workbook.worksheets.add("Fontes_novas");
const sourceRows = [
  ["source_id", "periodo", "instituicao", "descricao", "situacao", "rede", "documento", "url", "observacao"],
  ["SRC-2024-MH", "2024-12", "MH Análises Ambientais / CBHLSJ", "Relatório extra de fitoplâncton e parâmetros físico-químicos", "DADOS TRANSCRITOS", "MH_10_PONTOS", sourceFile, sourceUrl, "Dados incluídos em Dados_complementares; rede distinta da rede EA."],
  ["SRC-2020-AGENERSA", "2020-12", "Prolagos / Águas de Juturnaíba / MH Análises", "Relatório de fitoplâncton de dezembro de 2020", "ANEXO A SOLICITAR", "10 pontos", "SEI 12320058; processo SEI-220007/000183/2021", "https://www.rj.gov.br/agenersa/sites/default/files/arquivos_paginas_basicas/DELIBERACAO4530.pdf", "O processo confirma a existência, mas não publica as tabelas completas."],
  ["SRC-2021-2022-CBH", "2021-2022", "Concessionárias / CBHLSJ", "Monitoramento mensal apresentado em reunião", "TABELAS A SOLICITAR", "10 e/ou 27 pontos", "Sinopse de reunião 2022", "https://transparencia.cilsj.org.br/arquivos/307/SINOPSE%20DE%20REUNIAO__2022_0000001.pdf", "Não integrar sem obter os dados e metadados originais."],
  ["SRC-2022-AJB-SUST", "2022", "Águas de Juturnaíba / Grupo Águas do Brasil", "Indicadores agregados de saneamento da área de concessão", "INDICADORES TRANSCRITOS", "Araruama, Saquarema e Silva Jardim", "Relatório de Sustentabilidade 2022", sustainabilityUrl, "Indicadores agregados; não desagregar ou atribuir a municípios individualmente."],
];
sourceSheet.getRange(`A1:I${sourceRows.length}`).values = sourceRows;
sourceSheet.tables.add(`A1:I${sourceRows.length}`, true, "FontesNovasTable");
sourceSheet.getRange("A1:I1").format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
sourceSheet.getRange(`A1:I${sourceRows.length}`).format.autofitColumns();
sourceSheet.getRange(`C1:I${sourceRows.length}`).format.wrapText = true;
sourceSheet.getRange(`C1:C${sourceRows.length}`).format.columnWidth = 28;
sourceSheet.getRange(`D1:D${sourceRows.length}`).format.columnWidth = 38;
sourceSheet.getRange(`G1:G${sourceRows.length}`).format.columnWidth = 38;
sourceSheet.getRange(`H1:H${sourceRows.length}`).format.columnWidth = 52;
sourceSheet.getRange(`I1:I${sourceRows.length}`).format.columnWidth = 45;
sourceSheet.freezePanes.freezeRows(1);
sourceSheet.showGridLines = false;

const pressureSheet = workbook.worksheets.add("Indicadores_pressao");
const pressureRows = [
  ["record_id", "ano", "territorio", "indicador", "valor", "unidade", "origem", "source_file", "source_page", "source_url", "observacoes"],
  ["PRESS-2022-001", 2022, "Araruama|Saquarema|Silva Jardim", "Populacao_area_concessao", 304758, "pessoas", "Águas de Juturnaíba / Grupo Águas do Brasil", "Relatório de Sustentabilidade 2022", 123, sustainabilityUrl, "Valor agregado para os três municípios; não é população individual por município."],
  ["PRESS-2022-002", 2022, "Araruama|Saquarema|Silva Jardim", "Cobertura_agua", 0.991, "%", "Águas de Juturnaíba / Grupo Águas do Brasil", "Relatório de Sustentabilidade 2022", 123, sustainabilityUrl, "Cobertura da área de concessão."],
  ["PRESS-2022-003", 2022, "Araruama|Saquarema|Silva Jardim", "Numero_ETAs", 8, "unidades", "Águas de Juturnaíba / Grupo Águas do Brasil", "Relatório de Sustentabilidade 2022", 123, sustainabilityUrl, "Total agregado da concessionária."],
  ["PRESS-2022-004", 2022, "Araruama|Saquarema|Silva Jardim", "Cobertura_esgoto", 0.891, "%", "Águas de Juturnaíba / Grupo Águas do Brasil", "Relatório de Sustentabilidade 2022", 123, sustainabilityUrl, "Cobertura da área de concessão."],
  ["PRESS-2022-005", 2022, "Araruama|Saquarema|Silva Jardim", "Esgoto_tratado", 0.809, "%", "Águas de Juturnaíba / Grupo Águas do Brasil", "Relatório de Sustentabilidade 2022", 123, sustainabilityUrl, "Indicador agregado da concessionária; definição deve ser confirmada nos metadados do relatório."],
  ["PRESS-2022-006", 2022, "Araruama|Saquarema|Silva Jardim", "Numero_ETEs", 8, "unidades", "Águas de Juturnaíba / Grupo Águas do Brasil", "Relatório de Sustentabilidade 2022", 123, sustainabilityUrl, "Total agregado da concessionária."],
];
pressureSheet.getRange(`A1:K${pressureRows.length}`).values = pressureRows;
pressureSheet.tables.add(`A1:K${pressureRows.length}`, true, "IndicadoresPressaoTable");
pressureSheet.getRange("A1:K1").format = { fill: "#A64D79", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
pressureSheet.getRange(`A1:K${pressureRows.length}`).format.autofitColumns();
pressureSheet.getRange(`C1:C${pressureRows.length}`).format.columnWidth = 34;
pressureSheet.getRange(`G1:H${pressureRows.length}`).format.columnWidth = 34;
pressureSheet.getRange(`J1:J${pressureRows.length}`).format.columnWidth = 52;
pressureSheet.getRange(`K1:K${pressureRows.length}`).format.columnWidth = 48;
pressureSheet.getRange(`C1:K${pressureRows.length}`).format.wrapText = true;
pressureSheet.getRange("E3:E3").setNumberFormat("0.0%");
pressureSheet.getRange("E5:E6").setNumberFormat("0.0%");
pressureSheet.freezePanes.freezeRows(1);
pressureSheet.showGridLines = false;

await fs.mkdir(outputDir, { recursive: true });
for (const name of ["Base_monitoramento", "Cobertura_temporal", "Dicionario", "IQA_areas", "IQA_2012_2025", "Dados_complementares", "Fontes_novas", "Indicadores_pressao"]) {
  const preview = await workbook.render({ sheetName: name, autoCrop: "all", scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/after_${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}

const check = await workbook.inspect({ kind: "table", sheetId: "Dados_complementares", range: `A1:Q${Math.min(rows.length + 1, 20)}`, include: "values,formulas", tableMaxRows: 20, tableMaxCols: 17, maxChars: 12000 });
await fs.writeFile(`${outputDir}/validation_table.ndjson`, check.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputWorkbook);
console.log(JSON.stringify({ outputWorkbook, complementaryRows: rows.length, pressureIndicators: 6, sheets: 8 }));
