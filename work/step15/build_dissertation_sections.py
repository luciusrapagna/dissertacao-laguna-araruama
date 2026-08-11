"""Gera capitulos de hipotese, objetivos, material e metodos e resultados."""
from __future__ import annotations
from pathlib import Path
import pandas as pd
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Inches, Pt, RGBColor

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/"outputs"/"step15"
TABLES=ROOT/"outputs"/"step13"/"tables"
FIG=ROOT/"outputs"/"step13"/"figures"
MAP=ROOT/"outputs"/"step14"/"mapa_area_estudo_estacoes_ea.png"
OUTPUT=OUT/"Capitulos_Hipotese_Objetivos_Material_Metodos_Resultados.docx"

def set_cell_shading(cell,fill):
    tcPr=cell._tc.get_or_add_tcPr(); shd=tcPr.find(qn('w:shd'))
    if shd is None: shd=OxmlElement('w:shd'); tcPr.append(shd)
    shd.set(qn('w:fill'),fill)

def set_cell_margins(cell,top=90,start=100,bottom=90,end=100):
    tc=cell._tc; tcPr=tc.get_or_add_tcPr(); tcMar=tcPr.first_child_found_in('w:tcMar')
    if tcMar is None: tcMar=OxmlElement('w:tcMar'); tcPr.append(tcMar)
    for m,v in [('top',top),('start',start),('bottom',bottom),('end',end)]:
        node=tcMar.find(qn(f'w:{m}'))
        if node is None: node=OxmlElement(f'w:{m}'); tcMar.append(node)
        node.set(qn('w:w'),str(v)); node.set(qn('w:type'),'dxa')

def repeat_header(row):
    trPr=row._tr.get_or_add_trPr(); tblHeader=OxmlElement('w:tblHeader');tblHeader.set(qn('w:val'),'true');trPr.append(tblHeader)

def keep_with_next(p): p.paragraph_format.keep_with_next=True

def add_caption(doc,text,kind):
    p=doc.add_paragraph(style='Caption');p.alignment=WD_ALIGN_PARAGRAPH.CENTER;keep_with_next(p)
    r=p.add_run(text);r.bold=True if kind=='Tabela' else False
    return p

def add_source(doc,text):
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.LEFT;p.paragraph_format.space_before=Pt(2);p.paragraph_format.space_after=Pt(8)
    p.paragraph_format.first_line_indent=Cm(0);p.paragraph_format.left_indent=Cm(0);p.paragraph_format.right_indent=Cm(0);p.paragraph_format.line_spacing=1.0;p.paragraph_format.keep_with_next=False
    r=p.add_run(text);r.font.name='Times New Roman';r.font.size=Pt(9);r.italic=True

def add_figure(doc,path,caption,width=16.0):
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.keep_with_next=True
    run=p.add_run();run.add_picture(str(path),width=Cm(width))
    add_caption(doc,caption,'Figura')
    add_source(doc,'Fonte: elaboração própria.')

def fmt_num(x,d=2):
    if pd.isna(x): return '—'
    return f'{x:.{d}f}'.replace('.',',')

def add_table(doc,headers,rows,widths,caption,source,font_size=8.5):
    add_caption(doc,caption,'Tabela')
    t=doc.add_table(rows=1,cols=len(headers));t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
    t.style='Table Grid';repeat_header(t.rows[0])
    for j,h in enumerate(headers):
        c=t.rows[0].cells[j];c.width=Cm(widths[j]);set_cell_shading(c,'D9EAF2');set_cell_margins(c);c.vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
        p=c.paragraphs[0];p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.first_line_indent=Cm(0);p.paragraph_format.left_indent=Cm(0);p.paragraph_format.right_indent=Cm(0);p.paragraph_format.line_spacing=1.0;r=p.add_run(str(h));r.bold=True;r.font.name='Times New Roman';r.font.size=Pt(font_size)
    for row in rows:
        cells=t.add_row().cells
        for j,v in enumerate(row):
            cells[j].width=Cm(widths[j]);set_cell_margins(cells[j]);cells[j].vertical_alignment=WD_CELL_VERTICAL_ALIGNMENT.CENTER
            p=cells[j].paragraphs[0];p.alignment=WD_ALIGN_PARAGRAPH.LEFT if j==0 else WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.first_line_indent=Cm(0);p.paragraph_format.left_indent=Cm(0);p.paragraph_format.right_indent=Cm(0);p.paragraph_format.line_spacing=1.0
            r=p.add_run(str(v));r.font.name='Times New Roman';r.font.size=Pt(font_size)
    add_source(doc,source);return t

def add_body(doc,text):
    p=doc.add_paragraph(text);p.style='Normal';return p

def add_item(doc,text):
    p=doc.add_paragraph(style='List Number');p.add_run(text);return p

def configure(doc):
    sec=doc.sections[0];sec.page_height=Cm(29.7);sec.page_width=Cm(21);sec.top_margin=Cm(3);sec.left_margin=Cm(3);sec.right_margin=Cm(2);sec.bottom_margin=Cm(2);sec.header_distance=Cm(1.3);sec.footer_distance=Cm(1.2)
    styles=doc.styles
    normal=styles['Normal'];normal.font.name='Times New Roman';normal._element.rPr.rFonts.set(qn('w:ascii'),'Times New Roman');normal._element.rPr.rFonts.set(qn('w:hAnsi'),'Times New Roman');normal.font.size=Pt(12)
    normal.paragraph_format.alignment=WD_ALIGN_PARAGRAPH.JUSTIFY;normal.paragraph_format.first_line_indent=Cm(1.25);normal.paragraph_format.line_spacing=1.5;normal.paragraph_format.space_after=Pt(0)
    for name,size,before,after in [('Heading 1',14,18,8),('Heading 2',13,14,6),('Heading 3',12,10,4)]:
        s=styles[name];s.font.name='Times New Roman';s._element.rPr.rFonts.set(qn('w:ascii'),'Times New Roman');s._element.rPr.rFonts.set(qn('w:hAnsi'),'Times New Roman');s.font.size=Pt(size);s.font.bold=True;s.font.color.rgb=RGBColor(0,0,0);s.paragraph_format.space_before=Pt(before);s.paragraph_format.space_after=Pt(after);s.paragraph_format.keep_with_next=True
    cap=styles['Caption'];cap.font.name='Times New Roman';cap._element.rPr.rFonts.set(qn('w:ascii'),'Times New Roman');cap._element.rPr.rFonts.set(qn('w:hAnsi'),'Times New Roman');cap.font.size=Pt(10);cap.font.italic=False;cap.font.color.rgb=RGBColor(0,0,0);cap.paragraph_format.space_before=Pt(4);cap.paragraph_format.space_after=Pt(3)
    for list_name in ['List Number','List Bullet']:
        s=styles[list_name];s.font.name='Times New Roman';s.font.size=Pt(12);s.paragraph_format.left_indent=Cm(1.25);s.paragraph_format.first_line_indent=Cm(-.63);s.paragraph_format.line_spacing=1.5;s.paragraph_format.space_after=Pt(0)
    header=sec.header.paragraphs[0];header.text='Mudanças de longo prazo na qualidade da água da Laguna de Araruama';header.alignment=WD_ALIGN_PARAGRAPH.CENTER
    for r in header.runs:r.font.name='Times New Roman';r.font.size=Pt(9);r.font.color.rgb=RGBColor(90,90,90)
    footer=sec.footer.paragraphs[0];footer.alignment=WD_ALIGN_PARAGRAPH.CENTER
    fld=OxmlElement('w:fldSimple');fld.set(qn('w:instr'),'PAGE');footer._p.append(fld)

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    cov=pd.read_csv(TABLES/'tabela_1_cobertura.csv'); overall=pd.read_csv(TABLES/'tabela_2_descritiva_geral.csv'); trends=pd.read_csv(TABLES/'tabela_4_tendencias.csv'); spatial=pd.read_csv(TABLES/'tabela_6_variacao_espacial.csv')
    doc=Document();configure(doc)
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.space_before=Pt(72);p.paragraph_format.space_after=Pt(18)
    r=p.add_run('HIPÓTESE, OBJETIVOS, MATERIAL E MÉTODOS E RESULTADOS');r.font.name='Times New Roman';r.font.size=Pt(16);r.bold=True
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;r=p.add_run('Mudanças de longo prazo na qualidade da água da Laguna de Araruama: padrões espaço-temporais e pressões antrópicas');r.font.name='Times New Roman';r.font.size=Pt(14);r.italic=True
    p=doc.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.paragraph_format.space_before=Pt(48);r=p.add_run('Versão técnica para integração à dissertação');r.font.name='Times New Roman';r.font.size=Pt(11)
    doc.add_page_break()

    doc.add_heading('1 HIPÓTESE',level=1)
    add_body(doc,'A qualidade da água da Laguna de Araruama apresenta heterogeneidade espacial e temporal, de modo que estações e setores submetidos a diferentes condições hidrodinâmicas e pressões antrópicas exibem trajetórias ambientais distintas. Esperava-se que o crescimento demográfico e a infraestrutura sanitária do entorno estivessem associados às variações de nutrientes, pH e oxigênio dissolvido, sem pressupor que essas relações fossem necessariamente lineares ou causais.')
    add_body(doc,'A hipótese foi avaliada de forma parcimoniosa. Evidência compatível com a hipótese exigiria variação temporal ou espacial reproduzível após o controle das diferenças entre estações e das comparações múltiplas. A ausência de associação estatística não foi interpretada como prova de estabilidade ambiental, porque a série pública contém lacunas, censura analítica e desenho amostral desbalanceado. Do mesmo modo, associações entre população, saneamento e qualidade da água foram consideradas exploratórias e não causais.')

    doc.add_heading('2 OBJETIVOS',level=1)
    doc.add_heading('2.1 Objetivo geral',level=2)
    add_body(doc,'Avaliar os padrões espaciais e temporais da qualidade da água da Laguna de Araruama ao longo da série histórica publicamente disponível e investigar sua relação com pressões antrópicas no entorno lagunar.')
    doc.add_heading('2.2 Objetivos específicos',level=2)
    objectives=[
        'Auditar, padronizar e integrar registros de qualidade da água, preservando a rastreabilidade até os documentos de origem.',
        'Caracterizar a cobertura temporal, espacial e analítica das estações e dos parâmetros monitorados.',
        'Quantificar valores censurados, lacunas e observações potencialmente extremas sem realizar exclusões automáticas.',
        'Descrever as distribuições de pH, oxigênio dissolvido, fósforo total, nitrato e nitrogênio amoniacal entre anos, estações e setores analíticos.',
        'Testar tendências temporais controlando diferenças persistentes entre estações e a dependência intragrupo.',
        'Avaliar diferenças espaciais entre áreas de monitoramento e a robustez dos resultados a decisões sobre censura e valores extremos.',
        'Integrar indicadores demográficos e de esgotamento sanitário do IBGE como aproximações preliminares de pressão antrópica.',
        'Produzir dados, scripts, tabelas, figuras e metadados reprodutíveis, compatíveis com princípios de ciência aberta.'
    ]
    for x in objectives:add_item(doc,x)

    doc.add_heading('3 MATERIAL E MÉTODOS',level=1)
    doc.add_heading('3.1 Área de estudo',level=2)
    add_body(doc,'A Laguna de Araruama localiza-se na Região dos Lagos, litoral do estado do Rio de Janeiro, sudeste do Brasil. Trata-se de um sistema costeiro permanente e hipersalino, com superfície aproximada de 220 km², conectado ao oceano Atlântico pelo Canal do Itajuru. A restrição da troca com o mar, a elevada evaporação, a baixa profundidade e a heterogeneidade de enseadas e canais contribuem para fortes gradientes espaciais. Estudos anteriores demonstraram que nutrientes e outros atributos da qualidade da água variam intensamente no espaço e no tempo e que aportes de efluentes domésticos podem intensificar processos eutróficos (Vicente et al., 2021; Trevisan et al., 2022).')
    add_body(doc,'O recorte espacial compreendeu os municípios de Araruama, Iguaba Grande, São Pedro da Aldeia e Cabo Frio e as 24 estações EA presentes na base analítica. As estações foram agrupadas nas nove áreas adotadas nos boletins do INEA. A Figura 1 apresenta a localização dos pontos efetivamente utilizados nas análises e sua distribuição ao longo do eixo oeste-leste da laguna.')
    add_figure(doc,MAP,'Figura 1 – Área de estudo, limites municipais e 24 estações EA utilizadas nas análises, agrupadas em nove setores analíticos.',16)

    doc.add_heading('3.2 Obtenção dos dados de qualidade da água',level=2)
    add_body(doc,'Os dados de qualidade da água foram obtidos de boletins públicos do Instituto Estadual do Ambiente (INEA) referentes aos períodos 2012–2013, 2014–2015, 2018–2019 e ao ano de 2025. Foram utilizadas exclusivamente informações recuperáveis das tabelas publicadas, mantendo arquivo, período, data, estação, área, parâmetro, unidade e valor original. Os anos sem arquivos homogêneos localizados foram classificados como “não disponibilizados publicamente pelo INEA”, e não como anos sem amostragem.')
    add_body(doc,'Uma campanha complementar realizada em dezembro de 2024 por MH Análises Ambientais/CBHLSJ foi preservada em rede separada. Como seus dez pontos não possuíam correspondência espacial e metodológica validada com as estações EA, essa campanha foi usada apenas como caracterização pontual e não integrou os modelos temporais principais.')
    add_body(doc,'As coordenadas das estações EA foram obtidas da listagem oficial de pontos de amostragem de águas interiores publicada pelo INEA em 2019. Os limites municipais foram obtidos da API de malhas do IBGE, e o contorno do corpo lagunar foi utilizado somente como referência cartográfica. Todo o processamento espacial foi realizado em coordenadas geográficas EPSG:4326.')

    doc.add_heading('3.3 Construção, padronização e controle de qualidade do banco',level=2)
    add_body(doc,'Os registros foram estruturados em formato longo, com um resultado por linha. Foram preservados o nome original do parâmetro, valor publicado, unidade, qualificador analítico, estação original e proveniência. Os nomes foram padronizados sem apagar a informação de origem. Valores precedidos por “<” ou “>”, bem como “ND”, não foram convertidos em zero. Para cada registro foram separados valor numérico, qualificador e limite de censura.')
    add_body(doc,'O controle de qualidade verificou duplicatas analíticas, coerência de datas, unidades, faixas físicas conservadoras e valores extremos. As cercas de Tukey de 1,5 amplitude interquartil foram utilizadas apenas como sinalização para revisão, e não como regra de exclusão. A base mestre totalizou 1.988 registros, dos quais 683 eram censurados. A seleção temporal preliminar reuniu 791 registros pertencentes a 70 séries candidatas; 721 correspondiam a valores efetivamente observados e 70 a resultados censurados.')

    doc.add_heading('3.4 Elegibilidade dos parâmetros',level=2)
    add_body(doc,'Uma combinação estação–parâmetro foi classificada como candidata descritiva quando apresentava pelo menos cinco anos, dez registros e cinco valores observados. A seleção resultante incluiu pH, oxigênio dissolvido, fósforo total, nitrato e nitrogênio amoniacal. A cobertura, entretanto, diferiu entre os parâmetros, conforme sintetizado na Tabela 1. pH, oxigênio dissolvido e fósforo total apresentaram 19 estações e foram tratados como parâmetros principais; nitrato foi considerado exploratório; e nitrogênio amoniacal permaneceu apenas descritivo por conter somente três estações e censura elevada.')
    cov_rows=[]
    labels={'pH':'pH','Oxigenio_dissolvido':'Oxigênio dissolvido','Fosforo_total':'Fósforo total','Nitrato':'Nitrato','Nitrogenio_amoniacal':'Nitrogênio amoniacal'}
    for _,r in cov.iterrows():cov_rows.append([labels[r.parameter_standard],int(r.n_registros),int(r.n_observados),int(r.n_censurados),f'{100*r.percentual_censurado:.1f}%',int(r.n_estacoes),int(r.n_anos),r.uso_inferencial])
    add_table(doc,['Parâmetro','Registros','Observados','Censurados','Censura','Estações','Anos','Uso'],cov_rows,[3.4,1.4,1.5,1.5,1.4,1.4,1.0,3.6],'Tabela 1 – Cobertura analítica e elegibilidade dos parâmetros selecionados.','Fonte: elaboração própria a partir dos boletins do INEA.',8)

    doc.add_heading('3.5 Dados demográficos e de saneamento',level=2)
    add_body(doc,'As estimativas anuais de população foram obtidas programaticamente da tabela 6579 do SIDRA/IBGE para Araruama, Cabo Frio, Iguaba Grande e São Pedro da Aldeia. A soma foi usada como proxy preliminar de população lindeira e não como estimativa da população da bacia contribuinte. Saquarema não foi incorporada por depender de delimitação cartográfica específica.')
    add_body(doc,'O esgotamento sanitário foi obtido das tabelas SIDRA 1394, do Censo 2010, e 6805, do Censo 2022. Como a classificação de fossas sépticas mudou entre os censos, foi definido o indicador conservador “esgotamento inadequado estrito”, composto por fossa rudimentar, vala, lançamento em corpo d’água, outra forma e ausência de banheiro ou sanitário. Todas as fossas sépticas foram excluídas desse indicador harmonizado.')

    doc.add_heading('3.6 Análises estatísticas',level=2)
    add_body(doc,'As estatísticas descritivas foram calculadas somente para valores observados e incluíram número de registros, média, desvio-padrão, mínimo, quartis, mediana e máximo. Resultados censurados foram contabilizados separadamente. Para nutrientes, as figuras utilizaram escala logarítmica quando a amplitude excedeu duas ordens de grandeza.')
    add_body(doc,'A tendência temporal principal foi estimada por regressão linear com ano como variável contínua, efeitos fixos de estação e erros-padrão agrupados por estação. Essa formulação controla diferenças constantes entre os pontos e relaxa a independência das observações dentro de cada estação. Fósforo total, nitrato e nitrogênio amoniacal foram transformados por log(1+x). Os valores de p dos modelos primários foram ajustados pelo procedimento de Benjamini–Hochberg para controle da taxa de falsas descobertas (Benjamini; Hochberg, 1995).')
    add_body(doc,'A robustez foi examinada por três sensibilidades: exclusão de observações marcadas como outlier, substituição de resultados “menor que” por metade do limite analítico (L/2) e, para nitrato, repetição sem o ano de 2015. A substituição L/2 foi usada apenas para avaliar estabilidade e não substituiu o banco preservado. Tendências das medianas anuais foram examinadas por tau de Kendall. Diferenças espaciais foram avaliadas exploratoriamente pelo teste de Kruskal–Wallis aplicado às medianas por estação, seguido de correção Benjamini–Hochberg. Nitrogênio amoniacal não recebeu modelo inferencial por possuir três estações.')

    doc.add_heading('3.7 Ciência aberta e reprodutibilidade',level=2)
    add_body(doc,'O fluxo de trabalho foi estruturado para ciência aberta e reprodutibilidade. Dados originais foram mantidos em modo somente leitura; respostas brutas das APIs foram preservadas antes do processamento; decisões metodológicas, fontes, datas de consulta e limitações foram registradas; e scripts numerados regeneram as bases, tabelas, figuras e o mapa. As dependências computacionais foram registradas em requirements.txt e os resultados intermediários foram mantidos separados dos dados brutos.')
    add_body(doc,'A organização é compatível com versionamento em Git e disponibilização futura no GitHub e no Zenodo. Entretanto, a publicação externa deve ocorrer somente após a verificação das licenças de redistribuição, dos metadados, da resposta oficial do INEA e da versão final aprovada da dissertação. Assim, a existência de um fluxo preparado para depósito não foi confundida com depósito já realizado.')

    doc.add_page_break();doc.add_heading('4 RESULTADOS',level=1)
    doc.add_heading('4.1 Estrutura e cobertura da base',level=2)
    add_body(doc,'A auditoria reuniu 1.988 registros de qualidade da água, distribuídos entre a rede histórica INEA/EA e a campanha complementar de dezembro de 2024. A base temporal principal incluiu 791 registros de 19 estações elegíveis e cinco parâmetros. A proporção de censura variou substancialmente entre parâmetros: foi inexistente para pH e oxigênio dissolvido na seleção, baixa para fósforo total, relevante para nitrato e alta para nitrogênio amoniacal (Tabela 1).')
    add_body(doc,'A Tabela 2 apresenta as estatísticas descritivas dos valores observados. As medianas gerais foram 8,10 para pH, 6,45 mg/L para oxigênio dissolvido, 0,06 mg/L para fósforo total, 0,09 mg/L para nitrato e 0,20 mg/L para nitrogênio amoniacal. A amplitude máxima de nitrato e nitrogênio amoniacal foi muito superior à variação interquartil, indicando distribuições assimétricas e eventos extremos.')
    overall_rows=[]
    for _,r in overall.iterrows():overall_rows.append([labels[r.parameter_standard],int(r.n),r.unidade,fmt_num(r.media,3),fmt_num(r.dp,3),fmt_num(r.q1,3),fmt_num(r.mediana,3),fmt_num(r.q3,3),fmt_num(r.maximo,3)])
    add_table(doc,['Parâmetro','n','Unidade','Média','DP','Q1','Mediana','Q3','Máximo'],overall_rows,[3.2,.8,2.0,1.3,1.2,1.2,1.4,1.2,1.4],'Tabela 2 – Estatísticas descritivas gerais dos valores observados na base analítica.','Nota: registros censurados não foram utilizados no cálculo das concentrações. Fonte: elaboração própria.',8)

    doc.add_heading('4.2 Padrões temporais dos parâmetros abióticos',level=2)
    add_body(doc,'As distribuições anuais demonstraram trajetórias distintas entre os parâmetros (Figura 2). O pH foi mais baixo em 2012 e permaneceu predominantemente alcalino nos anos posteriores. O oxigênio dissolvido apresentou sobreposição ampla entre os anos, com valores elevados pontuais em 2014. O fósforo total apresentou menores medianas em 2015 e 2019, mas voltou a aumentar em 2025. O nitrato apresentou um episódio excepcional em 2015, enquanto o nitrogênio amoniacal mostrou aumento das medianas observadas nos quatro anos com dados quantificáveis; este último padrão não foi submetido a inferência devido à baixa cobertura.')
    add_figure(doc,FIG/'figura_1_distribuicao_temporal.png','Figura 2 – Distribuição temporal de pH, oxigênio dissolvido, fósforo total, nitrato e nitrogênio amoniacal. Os pontos representam valores observados; caixas representam o intervalo interquartil e a linha interna, a mediana. Nutrientes com grande amplitude são apresentados em escala logarítmica.',13.5)
    add_body(doc,'A representação por barras confirma a ausência de monotonicidade simples para a maioria das variáveis (Figura 3). As hastes correspondem ao intervalo interquartil e não a erro-padrão. O fósforo total apresentou mediana de 0,08 mg/L em 2013, 0,04 mg/L em 2019 e 0,06 mg/L em 2025. Para nitrato, a mediana de 2015 foi aproximadamente duas ordens de grandeza superior às medianas de vários outros anos, justificando sua avaliação específica de sensibilidade.')
    add_figure(doc,FIG/'figura_5_barras_medianas_anuais.png','Figura 3 – Medianas anuais dos parâmetros abióticos e respectivos intervalos interquartis. As barras resumem somente valores observados; anos ausentes não foram interpolados.',13.5)

    doc.add_heading('4.3 Tendências temporais controladas por estação',level=2)
    primary=trends[trends.cenario.eq('observado')]
    trend_rows=[]
    for _,r in primary.iterrows():
        trend_rows.append([labels[r.parameter_standard],int(r.n),int(r.n_estacoes),r.escala,fmt_num(r.beta_ano,6),f'{fmt_num(r.ci95_inf,6)} a {fmt_num(r.ci95_sup,6)}',fmt_num(r.p,4),fmt_num(r.p_ajustado_BH,4)])
    add_body(doc,'Os modelos temporais primários estão sintetizados na Tabela 3 e na Figura 4. Após o controle das diferenças entre estações e a correção para comparações múltiplas, apenas fósforo total apresentou coeficiente anual diferente de zero. O coeficiente foi negativo em log(1+x) (β = −0,001878; IC95%: −0,002959 a −0,000796; p ajustado = 0,0027). pH, oxigênio dissolvido e nitrato não apresentaram evidência de tendência na análise primária. Nitrogênio amoniacal não foi estimado inferencialmente.')
    add_table(doc,['Parâmetro','n','Estações','Escala do coeficiente','β/ano','IC95%','p','p ajust.'],trend_rows,[2.8,.8,1.1,3.1,1.5,2.9,1.2,1.4],'Tabela 3 – Modelos temporais primários com efeitos fixos de estação e erros-padrão agrupados.','Nota: nutrientes foram transformados por log(1+x); p ajustado pelo procedimento Benjamini–Hochberg. Fonte: elaboração própria.',7.7)
    add_figure(doc,FIG/'figura_4_tendencias_modeladas.png','Figura 4 – Coeficientes anuais padronizados e intervalos de confiança de 95% dos modelos temporais primários. Valores negativos indicam redução ao longo do tempo; intervalos que cruzam zero não fornecem evidência de tendência.',15.5)
    add_body(doc,'O resultado do fósforo foi consistente com a hipótese de mudança temporal, mas não descreveu uma redução monotônica das medianas em todos os anos. O coeficiente representa uma tendência média condicionada à estação, em uma série com lacunas e meses de coleta variáveis. Portanto, ele não deve ser interpretado como taxa causal de recuperação ambiental.')

    doc.add_heading('4.4 Heterogeneidade espacial',level=2)
    add_body(doc,'Os boxplots por setor mostram sobreposição considerável, acompanhada de contrastes locais (Figura 5). pH e fósforo total tenderam a apresentar medianas relativamente maiores em setores ocidentais e em parte do setor 8, enquanto oxigênio dissolvido apresentou valores elevados no setor 9. Nitrato foi dominado pelo episódio de 2015 em várias áreas; nitrogênio amoniacal possuía dados suficientes somente nos setores 5 e 8.')
    add_figure(doc,FIG/'figura_6_boxplots_por_area.png','Figura 5 – Distribuição espacial dos valores observados por área de monitoramento. Pontos representam observações individuais; caixas representam intervalo interquartil e mediana.',13.5)
    add_body(doc,'Apesar desses contrastes descritivos, nenhum teste de Kruskal–Wallis sobre medianas por estação permaneceu significativo após correção Benjamini–Hochberg. Os menores valores de p não ajustados ocorreram para fósforo total e pH, ambos próximos de 0,05, mas os valores ajustados foram aproximadamente 0,107. Assim, a evidência espacial foi sugestiva, porém insuficiente para rejeitar a hipótese nula na família de testes.')
    add_body(doc,'O mapa de medianas padronizadas reforçou a existência de mosaico espacial e de cobertura incompleta para nitrato e nitrogênio amoniacal (Figura 6). Os valores padronizados devem ser interpretados dentro de cada parâmetro e não como concentrações comparáveis entre substâncias.')
    add_figure(doc,FIG/'figura_2_heatmap_estacoes.png','Figura 6 – Medianas padronizadas por estação e parâmetro. Tons quentes indicam medianas acima da média entre estações; tons frios indicam valores abaixo da média. Células vazias representam ausência de cobertura elegível.',15.5)

    doc.add_heading('4.5 Sensibilidade do nitrato',level=2)
    add_body(doc,'Os oito valores elevados de nitrato de março de 2015 ocorreram em diferentes estações e foram confirmados no boletim original, razão pela qual permaneceram na análise primária (Figura 7). Entretanto, as análises de sensibilidade mudaram de sinal e significância quando 2015 foi removido, quando outliers foram excluídos ou quando resultados censurados foram substituídos por L/2. Essa instabilidade demonstrou que a série não sustenta uma conclusão temporal robusta para nitrato.')
    add_figure(doc,FIG/'figura_s1_nitrato_2015.png','Figura 7 – Distribuição anual do nitrato em escala logarítmica, com destaque para os valores elevados publicados em oito estações em março de 2015.',14)

    doc.add_heading('4.6 Pressões demográficas e saneamento',level=2)
    add_body(doc,'A população agregada dos quatro municípios lindeiros aumentou de 427.236 habitantes em 2012 para 516.637 habitantes em 2025, crescimento de 20,9%. O número de domicílios aumentou de 130.573 em 2010 para 178.809 em 2022, variação de 36,9%. Em sentido oposto, o indicador de esgotamento inadequado estrito diminuiu de 28.853 para 11.103 domicílios, e sua participação caiu de 22,1% para 6,2% (Figura 8).')
    add_figure(doc,FIG/'figura_3_pressao_demografica_saneamento.png','Figura 8 – Evolução da população municipal agregada e comparação censitária do esgotamento inadequado estrito. A população é uma proxy municipal; o indicador sanitário exclui fossas sépticas para preservar comparabilidade entre 2010 e 2022.',13.5)
    add_body(doc,'Esses resultados sustentaram parcialmente a hipótese de aumento da pressão antrópica potencial, pois a população e o número de domicílios cresceram. Contudo, não sustentaram a proposição de que o crescimento populacional, isoladamente, tenha provocado deterioração mensurável da qualidade da água. A melhora do indicador sanitário e as associações heterogêneas entre população e parâmetros mostraram que a transferência da pressão demográfica para a laguna depende da cobertura e eficiência do saneamento, da localização das fontes, do uso do solo e da hidrodinâmica.')

    doc.add_heading('4.7 Síntese em relação à hipótese',level=2)
    add_body(doc,'A hipótese central foi parcialmente corroborada. Houve evidência de heterogeneidade descritiva entre estações e anos e de tendência temporal negativa para fósforo total após ajuste estatístico. Entretanto, as diferenças espaciais não permaneceram significativas após correção por comparações múltiplas, e pH, oxigênio dissolvido e nitrato não apresentaram tendências robustas. O nitrato foi particularmente sensível a 2015 e à censura, enquanto o nitrogênio amoniacal não possuía cobertura suficiente para inferência.')
    add_body(doc,'Portanto, os dados demonstram que a Laguna de Araruama não pode ser representada por uma trajetória ambiental única. A evidência disponível é compatível com mudanças específicas de parâmetro e com heterogeneidade espacial, mas não permite atribuir causalmente essas mudanças ao crescimento populacional. A conclusão cientificamente defensável é que pressões antrópicas, saneamento, hidrodinâmica, sazonalidade e desenho amostral atuam conjuntamente e devem ser considerados em análises posteriores com delimitação da bacia, uso do solo e séries temporais mais completas.')

    doc.add_heading('REFERÊNCIAS CITADAS',level=1)
    refs=[
        'BENJAMINI, Y.; HOCHBERG, Y. Controlling the false discovery rate: a practical and powerful approach to multiple testing. Journal of the Royal Statistical Society: Series B, v. 57, n. 1, p. 289–300, 1995. DOI: 10.1111/j.2517-6161.1995.tb02031.x.',
        'IBGE. Censo Demográfico 2010: domicílios particulares permanentes por tipo de esgotamento sanitário. SIDRA, tabela 1394. Rio de Janeiro: IBGE, 2010.',
        'IBGE. Censo Demográfico 2022: domicílios particulares permanentes ocupados por tipo de esgotamento sanitário. SIDRA, tabela 6805. Rio de Janeiro: IBGE, 2022.',
        'IBGE. Estimativas da população residente para os municípios e para as unidades da federação. SIDRA, tabela 6579. Rio de Janeiro: IBGE.',
        'INEA. Coordenadas geográficas dos pontos de amostragem de qualidade das águas – águas interiores. Rio de Janeiro: Instituto Estadual do Ambiente, 2019.',
        'INEA. Boletim consolidado de qualidade das águas da Lagoa de Araruama: resultados referentes aos anos 2012–2019. Rio de Janeiro: Instituto Estadual do Ambiente, 2022.',
        'STOCK, J. H.; WATSON, M. W. Heteroskedasticity-robust standard errors for fixed effects panel data regression. Econometrica, v. 76, n. 1, p. 155–174, 2008. DOI: 10.1111/j.0012-9682.2008.00821.x.',
        'TREVISAN, C. L. et al. Assessment of the trophic processes considering different depths in a hypersaline lagoon – Araruama Lagoon – RJ. Geochimica Brasiliensis, v. 36, n. 1, 2022. DOI: 10.21715/GB2358-2812.202236001.',
        'VICENTE, M. C. et al. Spatial–temporal distribution of dissolved inorganic nutrients in the hypersaline Araruama Lagoon, Rio de Janeiro, Brazil. Regional Studies in Marine Science, v. 44, 101787, 2021. DOI: 10.1016/j.rsma.2021.101787.'
    ]
    for ref in refs:
        p=doc.add_paragraph(ref);p.paragraph_format.first_line_indent=Cm(-1.25);p.paragraph_format.left_indent=Cm(1.25);p.paragraph_format.line_spacing=1.0;p.paragraph_format.space_after=Pt(6);p.alignment=WD_ALIGN_PARAGRAPH.LEFT
    doc.core_properties.title='Hipótese, objetivos, material e métodos e resultados - Laguna de Araruama';doc.core_properties.subject='Seções técnicas da dissertação';doc.core_properties.author='Projeto Laguna de Araruama'
    doc.save(OUTPUT);print(OUTPUT)

if __name__=='__main__':main()
