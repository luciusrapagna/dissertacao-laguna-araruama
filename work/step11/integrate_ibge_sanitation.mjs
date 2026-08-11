import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "C:/Users/LUCIANO/Documents/ChatGPT/DISSERTAÇÃO - DANIEL";
const inputPath = `${root}/outputs/step10/integracao_preliminar_ibge_qualidade_agua.xlsx`;
const outputDir = `${root}/outputs/step11`;
const previewDir = `${outputDir}/previews`;
const outputPath = `${outputDir}/integracao_ibge_populacao_saneamento_qualidade_agua.xlsx`;
const metadata = JSON.parse(await fs.readFile(`${root}/data/raw/ibge/sidra_esgotamento_2010_2022_metadata.json`, "utf8"));
const files = {2010: `${root}/data/raw/ibge/sidra_t1394_esgotamento_2010.json`, 2022: `${root}/data/raw/ibge/sidra_t6805_esgotamento_2022.json`};
const names = {"3300209":"Araruama","3300704":"Cabo Frio","3301876":"Iguaba Grande","3305208":"São Pedro da Aldeia"};
const strict = {2010:new Set(["92857","92858","92859","119522","119523"]), 2022:new Set(["72113","92858","72114","72115","92861"])};
const totals = {2010:"0", 2022:"46292"};
const network = {2010:new Set(["92855"]), 2022:new Set(["72110"])};
const septic = {2010:new Set(["92856"]), 2022:new Set(["72111","72112"])};

const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(inputPath));
const records = [];
for (const year of [2010,2022]) {
  const data = JSON.parse(await fs.readFile(files[year], "utf8")).slice(1);
  for (const r of data) {
    const catCode = year === 2010 ? r.D8C : r.D4C;
    const catName = year === 2010 ? r.D8N : r.D4N;
    records.push({year, code:r.D1C, municipality:names[r.D1C], variable:r.D3N, unit:r.MN, value:r.V === "-" ? null : Number(r.V), catCode, catName, table:year===2010?"1394":"6805", endpoint:metadata.consultas[String(year)].endpoint, strict:strict[year].has(catCode)?"sim":"não"});
  }
}

const raw = workbook.worksheets.add("IBGE_esgotamento_bruto");
const rawHeaders = ["ano","codigo_ibge","municipio","variavel","unidade","valor","categoria_codigo","tipo_esgotamento","inadequado_estrito","tabela_sidra","origem_url","consultado_em_utc"];
const rawRows = records.map(r=>[r.year,r.code,r.municipality,r.variable,r.unit,r.value,r.catCode,r.catName,r.strict,Number(r.table),r.endpoint,metadata.consultado_em_utc]);
raw.getRangeByIndexes(0,0,rawRows.length+1,rawHeaders.length).values=[rawHeaders,...rawRows];
raw.tables.add(`A1:L${rawRows.length+1}`,true,"IBGEEsgotamentoBrutoTable");
raw.getRange("A1:L1").format={fill:"#1F4E78",font:{bold:true,color:"#FFFFFF"},wrapText:true};
raw.getRange(`F2:F${rawRows.length+1}`).setNumberFormat("#,##0.00");
raw.getRange(`L2:L${rawRows.length+1}`).setNumberFormat("yyyy-mm-dd hh:mm");
raw.getUsedRange().format.autofitColumns(); raw.getRange("D:D").format.columnWidth=38; raw.getRange("H:H").format.columnWidth=48; raw.getRange("K:K").format.columnWidth=75;
raw.getRange(`D2:L${rawRows.length+1}`).format.wrapText=true; raw.freezePanes.freezeRows(1); raw.showGridLines=false;

const unitRecords=records.filter(r=>r.unit==="Unidades");
function sum(year,code,set){return unitRecords.filter(r=>r.year===year&&r.code===code&&set.has(r.catCode)).reduce((s,r)=>s+(r.value??0),0)}
function val(year,code,cat){return unitRecords.find(r=>r.year===year&&r.code===code&&r.catCode===cat)?.value??null}
const summaryRows=[];
for(const year of [2010,2022]) for(const [code,municipality] of Object.entries(names)) summaryRows.push([year,code,municipality,val(year,code,totals[year]),sum(year,code,network[year]),sum(year,code,septic[year]),sum(year,code,strict[year]),null,null,year===2010?"Fossa séptica não separa ligação à rede; indicador estrito exclui toda fossa séptica.":"Indicador estrito soma fossa rudimentar, vala, corpo d'água, outra forma e sem banheiro."]);
const summary=workbook.worksheets.add("Esgotamento_resumo");
const sh=["ano","codigo_ibge","municipio","domicilios_total","rede_geral_ou_pluvial","fossa_septica_total","inadequado_estrito","pct_inadequado_estrito","pct_rede_geral_ou_pluvial","nota_comparabilidade"];
summary.getRangeByIndexes(0,0,summaryRows.length+1,sh.length).values=[sh,...summaryRows];
for(let i=0;i<summaryRows.length;i++){const row=i+2;summary.getRange(`H${row}`).formulas=[[`=IF(D${row}=0,"",G${row}/D${row})`]];summary.getRange(`I${row}`).formulas=[[`=IF(D${row}=0,"",E${row}/D${row})`]];}
summary.tables.add(`A1:J${summaryRows.length+1}`,true,"EsgotamentoResumoTable"); summary.getRange("A1:J1").format={fill:"#548235",font:{bold:true,color:"#FFFFFF"},wrapText:true};
summary.getRange(`D2:G${summaryRows.length+1}`).setNumberFormat("#,##0");summary.getRange(`H2:I${summaryRows.length+1}`).setNumberFormat("0.0%");summary.getUsedRange().format.autofitColumns();summary.getRange("J:J").format.columnWidth=72;summary.getRange(`J2:J${summaryRows.length+1}`).format.wrapText=true;summary.freezePanes.freezeRows(1);summary.showGridLines=false;

const agg=workbook.worksheets.add("Esgotamento_agregado");
agg.getRange("A1:G4").values=[["ano","domicilios_total","rede_geral_ou_pluvial","inadequado_estrito","pct_inadequado_estrito","variacao_domicilios_2010","variacao_inadequados_2010"],[2010,null,null,null,null,null,null],[2022,null,null,null,null,null,null],["Interpretação","O crescimento populacional aumenta a pressão potencial, mas o efeito ambiental depende da infraestrutura de saneamento. A comparação censitária não prova causalidade com a qualidade da água.",null,null,null,null,null]];
for(const [row,start,end] of [[2,2,5],[3,6,9]]){agg.getRange(`B${row}`).formulas=[[`=SUM('Esgotamento_resumo'!D${start}:'Esgotamento_resumo'!D${end})`]];agg.getRange(`C${row}`).formulas=[[`=SUM('Esgotamento_resumo'!E${start}:'Esgotamento_resumo'!E${end})`]];agg.getRange(`D${row}`).formulas=[[`=SUM('Esgotamento_resumo'!G${start}:'Esgotamento_resumo'!G${end})`]];agg.getRange(`E${row}`).formulas=[[`=D${row}/B${row}`]];}
agg.getRange("F2:G2").values=[[0,0]];agg.getRange("F3").formulas=[["=B3/B2-1"]];agg.getRange("G3").formulas=[["=D3/D2-1"]];
agg.getRange("A1:G1").format={fill:"#7030A0",font:{bold:true,color:"#FFFFFF"},wrapText:true};agg.getRange("B2:D3").setNumberFormat("#,##0");agg.getRange("E2:G3").setNumberFormat("0.0%");agg.getRange("A4:G4").format={fill:"#FFF2CC",font:{italic:true},wrapText:true};agg.getUsedRange().format.autofitColumns();agg.getRange("B:B").format.columnWidth=70;agg.showGridLines=false;
const chart=agg.charts.add("bar",{chartType:"bar",title:"Domicílios com esgotamento inadequado estrito (%)",hasLegend:false});
chart.title="Domicílios com esgotamento inadequado estrito (%)";chart.hasLegend=false;chart.setPosition("I1","P17");
const series=chart.series.add("Percentual inadequado");series.categoryFormula="'Esgotamento_agregado'!$A$2:$A$3";series.formula="'Esgotamento_agregado'!$E$2:$E$3";series.fill="#C65911";chart.yAxis={numberFormatCode:"0%",min:0};

const notes=workbook.worksheets.add("Notas_saneamento_IBGE");
const nr=[["nota_id","tema","nota","origem"],["SAN-001","Escopo","Quatro municípios: Araruama, Cabo Frio, Iguaba Grande e São Pedro da Aldeia. Não equivale à população da bacia contribuinte.",""],["SAN-002","Indicador estrito","2010: fossa rudimentar, vala, rio/lago/mar, outro tipo e não tinham. 2022: fossa rudimentar, vala, rio/lago/córrego/mar, outra forma e sem banheiro/sanitário.",""],["SAN-003","Comparabilidade","O Censo 2022 separa fossa séptica ligada e não ligada à rede; 2010 não. Por isso, fossas sépticas foram excluídas do indicador inadequado estrito.",""],["SAN-004","Inferência","Os dados permitem mostrar crescimento da pressão demográfica e persistência/mudança de esgotamento inadequado, mas não atribuir causalmente a poluição da laguna.",""],["SAN-005","Fonte 2010","SIDRA tabela 1394, Censo Demográfico 2010.",metadata.consultas["2010"].endpoint],["SAN-006","Fonte 2022","SIDRA tabela 6805, Censo Demográfico 2022.",metadata.consultas["2022"].endpoint]];
notes.getRange(`A1:D${nr.length}`).values=nr;notes.tables.add(`A1:D${nr.length}`,true,"NotasSaneamentoTable");notes.getRange("A1:D1").format={fill:"#5B9BD5",font:{bold:true,color:"#FFFFFF"}};notes.getUsedRange().format.autofitColumns();notes.getRange("C:C").format.columnWidth=90;notes.getRange("D:D").format.columnWidth=80;notes.getRange(`C2:D${nr.length}`).format.wrapText=true;notes.showGridLines=false;

await fs.mkdir(previewDir,{recursive:true});
const check=await workbook.inspect({kind:"table",sheetId:"Esgotamento_resumo",range:"A1:J9",include:"values,formulas",tableMaxRows:12,tableMaxCols:10,maxChars:12000});await fs.writeFile(`${outputDir}/validation_summary.ndjson`,check.ndjson,"utf8");
const errors=await workbook.inspect({kind:"match",searchTerm:"#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",options:{useRegex:true,maxResults:300},summary:"final formula error scan"});await fs.writeFile(`${outputDir}/validation_errors.ndjson`,errors.ndjson,"utf8");
for(const [name,range] of [["IBGE_esgotamento_bruto","A1:L25"],["Esgotamento_resumo","A1:J9"],["Esgotamento_agregado","A1:P17"],["Notas_saneamento_IBGE",`A1:D${nr.length}`]]){const p=await workbook.render({sheetName:name,range,scale:1,format:"png"});await fs.writeFile(`${previewDir}/${name}.png`,new Uint8Array(await p.arrayBuffer()));}
await (await SpreadsheetFile.exportXlsx(workbook)).save(outputPath);
console.log(JSON.stringify({outputPath,records:records.length,summaryRows:summaryRows.length}));
