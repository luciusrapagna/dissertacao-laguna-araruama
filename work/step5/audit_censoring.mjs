import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step4/banco_mestre_laguna_araruama_2012_2025.xlsx`;
const outputDir = `${root}/outputs/step5`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/banco_mestre_laguna_araruama_auditado_censura.xlsx`;

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const masterSheet = workbook.worksheets.getItem("Banco_mestre_longo");
const master = masterSheet.getUsedRange().values;
const h = Object.fromEntries(master[0].map((name, index) => [name, index]));
const data = master.slice(1);
const endRow = master.length;

const parameterNetwork = [...new Set(data.map((r) => `${r[h.parameter_standard]}\t${r[h.rede]}`))]
  .map((key) => key.split("\t"))
  .sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));

const summary = workbook.worksheets.add("Auditoria_censura");
const summaryHeaders = ["parameter_standard", "rede", "total", "observado", "LT", "GT", "ND", "outros", "censurados_total", "percentual_censurado", "interpretacao"];
summary.getRangeByIndexes(0, 0, parameterNetwork.length + 1, summaryHeaders.length).values = [summaryHeaders, ...parameterNetwork.map(([p, n]) => [p, n, null, null, null, null, null, null, null, null, null])];
for (let i = 0; i < parameterNetwork.length; i++) {
  const row = i + 2;
  summary.getRange(`C${row}:K${row}`).formulas = [[
    `=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${endRow},$A${row},'Banco_mestre_longo'!$F$2:$F$${endRow},$B${row})`,
    `=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${endRow},$A${row},'Banco_mestre_longo'!$F$2:$F$${endRow},$B${row},'Banco_mestre_longo'!$O$2:$O$${endRow},"OBSERVADO")`,
    `=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${endRow},$A${row},'Banco_mestre_longo'!$F$2:$F$${endRow},$B${row},'Banco_mestre_longo'!$O$2:$O$${endRow},"LT")`,
    `=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${endRow},$A${row},'Banco_mestre_longo'!$F$2:$F$${endRow},$B${row},'Banco_mestre_longo'!$O$2:$O$${endRow},"GT")`,
    `=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${endRow},$A${row},'Banco_mestre_longo'!$F$2:$F$${endRow},$B${row},'Banco_mestre_longo'!$O$2:$O$${endRow},"ND")`,
    `=C${row}-SUM(D${row}:G${row})`,
    `=SUM(E${row}:G${row})`,
    `=IF(C${row}=0,0,I${row}/C${row})`,
    `=IF(J${row}=0,"SEM CENSURA",IF(J${row}<0.2,"CENSURA BAIXA",IF(J${row}<0.5,"CENSURA MODERADA","CENSURA ALTA")))`,
  ]];
}
summary.tables.add(`A1:K${parameterNetwork.length + 1}`, true, "AuditoriaCensuraTable");
summary.getRange("A1:K1").format = { fill: "#7030A0", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
summary.getRange(`J2:J${parameterNetwork.length + 1}`).setNumberFormat("0.0%");
summary.getRange(`A1:K${parameterNetwork.length + 1}`).format.autofitColumns();
summary.getRange("A:A").format.columnWidth = 30;
summary.getRange("K:K").format.columnWidth = 22;
summary.freezePanes.freezeRows(1);
summary.freezePanes.freezeColumns(2);
summary.showGridLines = false;

const limitKeys = new Map();
for (const row of data) {
  const qualifier = row[h.qualifier];
  if (!(["LT", "GT"].includes(qualifier))) continue;
  const key = [row[h.parameter_standard], row[h.rede], row[h.ano], row[h.unit_standard], qualifier, row[h.value_numeric], row[h.value_original]].join("\t");
  if (!limitKeys.has(key)) limitKeys.set(key, [row[h.parameter_standard], row[h.rede], row[h.ano], row[h.unit_standard], qualifier, row[h.value_numeric], row[h.value_original], null, null, null]);
}
const limits = [...limitKeys.values()].sort((a, b) => String(a[0]).localeCompare(String(b[0])) || Number(a[2]) - Number(b[2]) || Number(a[5]) - Number(b[5]));
const limitSheet = workbook.worksheets.add("Limites_reportados");
const limitHeaders = ["parameter_standard", "rede", "ano", "unit_standard", "qualifier", "limite_numerico", "value_original", "n_registros", "status", "observacao"];
limitSheet.getRangeByIndexes(0, 0, limits.length + 1, limitHeaders.length).values = [limitHeaders, ...limits];
for (let i = 0; i < limits.length; i++) {
  const row = i + 2;
  limitSheet.getRange(`H${row}:J${row}`).formulas = [[
    `=COUNTIFS('Banco_mestre_longo'!$L$2:$L$${endRow},$A${row},'Banco_mestre_longo'!$F$2:$F$${endRow},$B${row},'Banco_mestre_longo'!$C$2:$C$${endRow},$C${row},'Banco_mestre_longo'!$O$2:$O$${endRow},$E${row},'Banco_mestre_longo'!$N$2:$N$${endRow},$F${row})`,
    `=IF(F${row}=0,"REQUER VERIFICACAO","LIMITE EXTRAIDO")`,
    `=IF(F${row}=0,"Limite publicado como zero; nao usar em substituicao ou analise antes de conferir o PDF e o metodo.","Valor numerico representa o limite informado, nao uma concentracao observada.")`,
  ]];
}
limitSheet.tables.add(`A1:J${limits.length + 1}`, true, "LimitesReportadosTable");
limitSheet.getRange("A1:J1").format = { fill: "#C65911", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
limitSheet.getRange(`F2:F${limits.length + 1}`).setNumberFormat("0.########");
limitSheet.getRange(`A1:J${limits.length + 1}`).format.autofitColumns();
limitSheet.getRange("A:A").format.columnWidth = 30;
limitSheet.getRange("J:J").format.columnWidth = 58;
limitSheet.getRange(`J2:J${limits.length + 1}`).format.wrapText = true;
limitSheet.freezePanes.freezeRows(1);
limitSheet.freezePanes.freezeColumns(2);
limitSheet.showGridLines = false;

const rules = workbook.worksheets.add("Protocolo_censura");
const ruleRows = [
  ["regra_id", "situacao", "decisao_provisoria", "justificativa", "aplicacao"],
  ["CEN-001", "OBSERVADO", "Usar value_numeric como medicao observada.", "O valor foi reportado sem marcador de censura.", "Analises descritivas e posteriores, apos controle de qualidade."],
  ["CEN-002", "LT (<LQ ou <LD)", "Nao converter para zero e nao substituir nesta etapa.", "value_numeric registra o limite informado, nao o valor observado.", "Manter qualifier=LT; definir metodo somente apos avaliar censura por parametro."],
  ["CEN-003", "GT (>limite)", "Nao tratar o limite como valor observado.", "O valor real e superior ao limite publicado.", "Manter qualifier=GT e avaliar metodo especifico."],
  ["CEN-004", "ND", "Manter value_numeric vazio.", "ND nao informa necessariamente um limite numerico.", "Solicitar LQ/LD ou metodo analitico quando relevante."],
  ["CEN-005", "Limite igual a zero (<0,00)", "Marcar REQUER VERIFICACAO e excluir de transformacoes numericas provisoriamente.", "Pode representar arredondamento, erro de transcricao ou limite incompleto.", "Conferir pagina do boletim e metadados laboratoriais."],
  ["CEN-006", "Comparacao temporal", "Nao comparar diretamente series com limites diferentes sem diagnostico de sensibilidade.", "Mudancas de LQ/LD podem criar tendencias artificiais.", "Estratificar por periodo/metodo e testar cenarios posteriormente."],
];
rules.getRange(`A1:E${ruleRows.length}`).values = ruleRows;
rules.tables.add(`A1:E${ruleRows.length}`, true, "ProtocoloCensuraTable");
rules.getRange("A1:E1").format = { fill: "#548235", font: { bold: true, color: "#FFFFFF" }, wrapText: true };
rules.getRange(`A1:E${ruleRows.length}`).format.autofitColumns();
for (const col of [1, 2, 3, 4]) rules.getRangeByIndexes(0, col, ruleRows.length, 1).format.columnWidth = col === 1 ? 25 : 48;
rules.getRange(`B2:E${ruleRows.length}`).format.wrapText = true;
rules.freezePanes.freezeRows(1);
rules.showGridLines = false;

await fs.mkdir(previewDir, { recursive: true });
const checks = await workbook.inspect({ kind: "table", sheetId: "Auditoria_censura", range: `A1:K${Math.min(parameterNetwork.length + 1, 40)}`, include: "values,formulas", tableMaxRows: 40, tableMaxCols: 11, maxChars: 18000 });
await fs.writeFile(`${outputDir}/validation_censoring.ndjson`, checks.ndjson, "utf8");
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 300 }, summary: "final formula error scan" });
await fs.writeFile(`${outputDir}/validation_errors.ndjson`, errors.ndjson, "utf8");
const targets = [
  ["Auditoria_censura", `A1:K${parameterNetwork.length + 1}`],
  ["Limites_reportados", `A1:J${Math.min(limits.length + 1, 45)}`],
  ["Protocolo_censura", `A1:E${ruleRows.length}`],
];
for (const [name, range] of targets) {
  const preview = await workbook.render({ sheetName: name, range, scale: 1, format: "png" });
  await fs.writeFile(`${previewDir}/${name}.png`, new Uint8Array(await preview.arrayBuffer()));
}
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);

const censoredCount = data.filter((r) => ["LT", "GT", "ND"].includes(r[h.qualifier])).length;
const zeroLimitCount = data.filter((r) => ["LT", "GT"].includes(r[h.qualifier]) && Number(r[h.value_numeric]) === 0).length;
console.log(JSON.stringify({ outputPath, totalRecords: data.length, censoredCount, zeroLimitCount, distinctLimitRows: limits.length, summaryRows: parameterNetwork.length }));
