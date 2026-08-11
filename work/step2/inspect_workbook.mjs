import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const inputPath = "C:/Users/LUCIANO/Documents/Pesquisa/Dissertação Daniel/base_lagoa_araruama_2012_2025_com_ph_nutrientes.xlsx";
const outputPath = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL/work/step2/workbook_inspection.ndjson";

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const chunks = [];
chunks.push((await workbook.inspect({
  kind: "workbook,sheet,table,definedName,drawing",
  maxChars: 12000,
  tableMaxRows: 8,
  tableMaxCols: 12,
  tableMaxCellChars: 120,
})).ndjson);

for (const name of ["Base_monitoramento", "Cobertura_temporal", "Dicionario", "IQA_areas", "IQA_2012_2025"]) {
  chunks.push((await workbook.inspect({
    kind: "region,formula",
    sheetId: name,
    maxChars: 18000,
    tableMaxRows: 15,
    tableMaxCols: 25,
    tableMaxCellChars: 160,
    options: { maxResults: 300 },
  })).ndjson);
}

await fs.mkdir(new URL(".", `file:///${outputPath.replaceAll("\\", "/")}`), { recursive: true });
await fs.writeFile(outputPath, chunks.filter(Boolean).join("\n"), "utf8");
console.log(outputPath);
