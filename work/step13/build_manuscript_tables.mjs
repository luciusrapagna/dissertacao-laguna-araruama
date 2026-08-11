import fs from "node:fs/promises";
import { Workbook, SpreadsheetFile } from "@oai/artifact-tool";

const root="C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const out=`${root}/outputs/step13`;
const tables=JSON.parse(await fs.readFile(`${out}/tabelas_estatisticas.json`,"utf8"));
const workbook=Workbook.create();
const readme=workbook.worksheets.add("LEIA-ME");
const notes=[
 ["Pacote estatistico para o manuscrito"],
 ["Analise primaria","Valores observados; regressao com efeitos fixos de estacao e erros-padrao agrupados por estacao."],
 ["Nutrientes","Transformacao log(1+x)."],
 ["Multiplicidade","Benjamini-Hochberg entre parametros."],
 ["Censura","Nao tratada como observacao na analise primaria; sensibilidade por L/2."],
 ["Nitrato 2015","Preservado na analise primaria e removido apenas em sensibilidade explicitamente identificada."],
 ["Inferencia","Nitrogenio amoniacal somente descritivo; testes espaciais exploratorios; nenhuma inferencia causal."],
 ["Fonte da base",`${root}/outputs/step11/integracao_ibge_populacao_saneamento_qualidade_agua.xlsx`],
];
readme.getRange("A1:B8").values=notes;readme.getRange("A1:B1").format={fill:"#1F4E78",font:{bold:true,color:"#FFFFFF"}};readme.getRange("A2:A8").format={fill:"#D9EAF7",font:{bold:true}};readme.getRange("B2:B8").format.wrapText=true;readme.getRange("A:A").format.columnWidth=28;readme.getRange("B:B").format.columnWidth=95;readme.showGridLines=false;

const mapping={tabela_1_cobertura:"Tabela_1_cobertura",tabela_2_descritiva_geral:"Tabela_2_descritiva",tabela_3_descritiva_anual:"Tabela_3_anual",tabela_4_tendencias:"Tabela_4_tendencias",tabela_5_kendall_anuais:"Tabela_5_Kendall",tabela_6_variacao_espacial:"Tabela_6_espacial",tabela_s1_estacoes:"Tabela_S1_estacoes"};
let tableIndex=1;
for(const [key,sheetName] of Object.entries(mapping)){
 const data=tables[key]; const sheet=workbook.worksheets.add(sheetName); const matrix=[data.columns,...data.rows];
 sheet.getRangeByIndexes(0,0,matrix.length,matrix[0].length).values=matrix;
 const lastCol=String.fromCharCode(64+matrix[0].length); const tableName=`ManuscriptTable${tableIndex++}`;
 sheet.tables.add(`A1:${lastCol}${matrix.length}`,true,tableName);
 sheet.getRange(`A1:${lastCol}1`).format={fill:"#1F4E78",font:{bold:true,color:"#FFFFFF"},wrapText:true};
 sheet.getUsedRange().format.autofitColumns();
 for(let c=0;c<matrix[0].length;c++){const h=String(matrix[0][c]);if(h.includes("nota")||h.includes("interpretacao")||h.includes("escala")||h.includes("uso_inferencial"))sheet.getRangeByIndexes(0,c,matrix.length,1).format.columnWidth=38;else sheet.getRangeByIndexes(0,c,matrix.length,1).format.columnWidth=Math.min(24,Math.max(12,h.length+2));}
 for(let c=0;c<matrix[0].length;c++){const h=String(matrix[0][c]);if(h==="p"||h.includes("p_ajustado"))sheet.getRangeByIndexes(1,c,matrix.length-1,1).setNumberFormat("0.0000");else if(h.includes("percentual"))sheet.getRangeByIndexes(1,c,matrix.length-1,1).setNumberFormat("0.0%");else if(["media","dp","minimo","q1","mediana","q3","maximo","beta_ano","ci95_inf","ci95_sup","tau_Kendall","H_Kruskal"].includes(h))sheet.getRangeByIndexes(1,c,matrix.length-1,1).setNumberFormat("0.0000");}
 sheet.freezePanes.freezeRows(1);sheet.showGridLines=false;
}
await fs.mkdir(`${out}/table_previews`,{recursive:true});
const errors=await workbook.inspect({kind:"match",searchTerm:"#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",options:{useRegex:true,maxResults:300},summary:"formula error scan"});await fs.writeFile(`${out}/validation_table_errors.ndjson`,errors.ndjson,"utf8");
for(const sheetName of ["LEIA-ME",...Object.values(mapping)]){const sh=workbook.worksheets.getItem(sheetName);const used=sh.getUsedRange();const rows=Math.min(25,used.rowCount);const cols=used.columnCount;const end=String.fromCharCode(64+cols);const p=await workbook.render({sheetName,range:`A1:${end}${rows}`,scale:1,format:"png"});await fs.writeFile(`${out}/table_previews/${sheetName}.png`,new Uint8Array(await p.arrayBuffer()));}
const path=`${out}/tabelas_estatisticas_manuscrito.xlsx`;await (await SpreadsheetFile.exportXlsx(workbook)).save(path);console.log(JSON.stringify({path,sheets:1+Object.keys(mapping).length}));
