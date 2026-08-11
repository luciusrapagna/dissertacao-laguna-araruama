# Relatório de auditoria - Passo 2

## Planilha consolidada

- Registros: 260
- Estações distintas: 24
- Áreas: 1, 2, 3, 4, 5, 6, 7, 8, 9
- Datas: 2012-04-24 a 2025-09-25 (22 datas distintas)
- Duplicatas exatas adicionais: 0
- Grupos duplicados na chave provisória: 0

### Cobertura por período

- 2012-2013: 61 registros
- 2014-2015: 44 registros
- 2018-2019: 69 registros
- 2025: 86 registros

### Missing por campo

- Periodo: 0/260
- Ano: 0/260
- Data: 0/260
- Area: 0/260
- Estacao: 0/260
- pH: 0/260
- NH4_mg_L: 0/260
- NO2_mg_L: 36/260
- NO3_mg_L: 36/260
- PT_mg_L: 0/260
- OD_mg_L: 5/260
- Indicador_microbiologico: 0/260
- Microbiologia_NMP_100mL: 1/260
- Fitoplancton_Shannon: 260/260
- IQA_CCME_ponto: 242/260
- IQA_CCME_area: 3/260
- Fonte: 0/260
- Observacoes: 0/260

### Valores censurados/especiais por parâmetro

- pH: 0
- NH4_mg_L: 174
- NO2_mg_L: 189
- NO3_mg_L: 79
- PT_mg_L: 23
- OD_mg_L: 1
- Microbiologia_NMP_100mL: 181
- Fitoplancton_Shannon: 0
- IQA_CCME_ponto: 0
- IQA_CCME_area: 0

### Validações estruturais

- year_date_mismatches: 0
- invalid_station_format: 0
- invalid_area: 0
- missing_source: 0

## PDFs do INEA

- Boletim-Araruama-2012-2013.pdf: 4 páginas; 0 sem texto; 24 códigos de estação detectados
- Boletim-Araruama-2014-2015.pdf: 4 páginas; 0 sem texto; 24 códigos de estação detectados
- Boletim-Araruama-2018-2019.pdf: 4 páginas; 0 sem texto; 24 códigos de estação detectados
- Boletim-Araruama-2025.versao_01.pdf: 5 páginas; 0 sem texto; 24 códigos de estação detectados
- Boletim-IQA-Médio-Lagoa-de-Araruama-2012-2019-finalizado.pdf: 2 páginas; 0 sem texto; 24 códigos de estação detectados

## Conferência visual dos boletins

- Todas as 19 páginas dos cinco PDFs foram renderizadas e inspecionadas.
- Os mapas e as tabelas confirmam 24 códigos de estação, organizados em nove áreas.
- Os boletins apresentam pH, NH4, NO2, NO3, fósforo total, OD, microbiologia e fitoplâncton, além do IQA-CCME.
- A planilha não contém coordenadas; os mapas mostram posições, mas não fornecem uma tabela numérica de latitude/longitude.
- A camada textual é utilizável em todas as páginas, portanto OCR não é necessário nesta etapa.

## Alertas preliminares

- Valores censurados com '<' estão misturados a números nas colunas analíticas.
- Fitoplancton_Shannon está integralmente ausente na planilha, embora os boletins publiquem valores: a transcrição é incompleta.
- A planilha registra apenas uma fonte genérica; não há source_page, source_row ou source_table para rastrear cada valor.
- Não existem fórmulas nas cinco abas; os resultados e médias estão armazenados como valores estáticos.
- Marcadores como '<0,00' foram preservados, mas requerem conferência metodológica antes de qualquer conversão numérica.
- A chave provisória período/ano/data/área/estação deve ser validada antes de tratar repetições como duplicatas.
- IQA de blocos bienais foi repetido em anos individuais na aba IQA_2012_2025; não interpretar como observação anual independente.

## Próximo passo recomendado

Construir uma tabela de proveniência PDF-página-linha, comparar integralmente a transcrição da planilha com os boletins e acrescentar o fitoplâncton em produto intermediário, sem modificar os originais.
