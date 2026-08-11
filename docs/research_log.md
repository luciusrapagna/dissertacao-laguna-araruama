# Log científico

## 2026-08-11 - Passo 2: auditoria estrutural das fontes INEA

- Arquivos analisados: planilha consolidada e cinco boletins PDF da pasta INEA.
- Método: inspeção somente leitura, inventário estrutural, validações automáticas, extração da camada textual e renderização visual de todas as páginas.
- Resultado: 260 registros, 24 estações, nove áreas e 22 datas distintas entre 2012-04-24 e 2025-09-25.
- Cobertura: 61 registros em 2012-2013; 44 em 2014-2015; 69 em 2018-2019; 86 em 2025.
- Problemas: 647 resultados censurados/especiais nas variáveis analíticas; fitoplâncton ausente da planilha; rastreabilidade insuficiente por página/linha; IQA bienal repetido em colunas anuais.
- Validação: nenhuma duplicata exata; nenhum conflito entre ano e data; códigos de estação e áreas com formato válido; camada de texto presente nas 19 páginas.
- Próximo passo: comparar cada registro transcrito com sua tabela e página de origem, preservando qualificadores e adicionando proveniência.

## 2026-08-11 - Busca de dados ausentes na internet

- Fontes consultadas: INEA, CILSJ/CBHLSJ, AGENERSA e referências de relatórios das concessionárias.
- Resultado: localizado relatório integral de dezembro de 2024 com dez pontos; confirmado relatório de dezembro de 2020 pelo processo AGENERSA e relatórios de 2017/04 e 2018/02 por referências bibliográficas.
- Lacuna remanescente: não foi localizada série pública homogênea da rede EA para 2016-2017 e 2020-2024.
- Alerta: inventário EA publicado apresenta longitudes sistematicamente incompatíveis com a localização da laguna.
- Próximo passo: solicitar formalmente dados brutos e metadados às quatro instituições responsáveis.

## 2026-08-11 - Incorporação de dados complementares

- Criada cópia preservada da planilha com três novas abas: `Dados_complementares`, `Fontes_novas` e `Indicadores_pressao`.
- Transcritos 228 registros em formato longo do relatório extra de 10/12/2024: parâmetros de campo, físico-químicos, microbiológicos e densidades de grupos fitoplanctônicos.
- Valores censurados e `N.D.` foram preservados em `valor_original`, com `valor_numerico` e `qualificador` separados.
- Adicionados seis indicadores agregados de saneamento de 2022 para a área de concessão Araruama–Saquarema–Silva Jardim, provenientes do Relatório de Sustentabilidade 2022.
- A planilha original permaneceu inalterada; a nova versão foi validada com oito abas, 228 registros complementares, seis indicadores de pressão e zero erros de fórmula.

## 2026-08-11 - Passo 4: banco mestre em formato longo

- Criado banco mestre com 1.988 registros: 1.760 registros derivados da base INEA/EA e 228 registros complementares da rede MH de dez pontos.
- Padronizados 27 parâmetros, preservando nome e valor originais, valor numérico, qualificador, unidade, estação e proveniência.
- As redes `INEA_EA` e `MH_10_PONTOS` foram mantidas separadas; nenhuma equivalência espacial foi presumida.
- Criada matriz de cobertura por parâmetro e ano e resumo por rede e ano, ambos calculados por fórmulas a partir do banco mestre.
- Os períodos 2016–2017 e 2020–2024 foram classificados como **não disponibilizados publicamente pelo INEA**, sem afirmar ausência de amostragem e sem imputação.
- Registrado o protocolo OuvERJ nº 20260811287809 e a pendência de validação das coordenadas EA.
- Validação: nenhuma fórmula com erro; inspeção tabular e verificação visual das três novas abas concluídas.
- Próximo passo: auditar valores censurados e limites analíticos antes de qualquer análise estatística.

## 2026-08-11 - Passo 5: auditoria de censura e limites analíticos

- Auditados 1.988 registros do banco mestre.
- Identificados 683 registros censurados: 675 com qualificador `LT` e oito `ND`, correspondendo a 34,4% do banco mestre.
- Censura alta na rede INEA/EA para nitrito (84,4%), enterococos (70,9%), nitrogênio amoniacal (66,9%) e coliformes termotolerantes (66,7%).
- Censura moderada para nitrato da rede INEA/EA (35,3%); baixa para fósforo total (8,8%) e oxigênio dissolvido (0,4%).
- Identificadas 18 ocorrências de nitrito com limite `<0,00`, todas marcadas como **REQUER VERIFICAÇÃO**.
- Criadas abas de resumo da censura, inventário de limites por ano/rede e protocolo provisório de tratamento.
- Nenhuma substituição, imputação ou exclusão foi aplicada aos dados.
- Validação: nenhuma fórmula com erro; inspeção tabular e verificação visual das três novas abas concluídas.
- Próximo passo: controle de qualidade de faixas plausíveis, unidades, duplicatas e consistência temporal, preservando outliers como flags.

## 2026-08-11 - Passo 6: controle de qualidade estrutural e de plausibilidade

- Aplicadas regras auditáveis a 1.988 registros, sem modificar o banco mestre original.
- Criados 33 grupos de regras por combinação de parâmetro e rede.
- Resultado: zero duplicatas analíticas, zero inconsistências de unidade e zero valores fora das faixas físicas conservadoras.
- Permanecem 18 limites `<0,00` para verificação e 683 registros censurados, já identificados na etapa anterior.
- O critério IQR 1,5 marcou 91 observações como `REVISAR_OUTLIER`; nenhuma foi excluída ou alterada.
- Ao todo, 109 registros receberam `qc_geral=REVISAR`, correspondentes aos 91 outliers estatísticos e aos 18 limites zero.
- Criadas abas `Regras_QC`, `QC_registros` e `Resumo_QC`, com resumo calculado a partir dos flags.
- Validação: nenhuma fórmula com erro e verificação visual das três novas abas concluída.
- Próximo passo: analisar a cobertura estação × parâmetro × ano e definir quais séries são elegíveis para análise temporal.

## 2026-08-11 - Passo 7: cobertura estação × parâmetro × ano

- Gerada grade completa com 6.384 combinações de rede, estação, parâmetro e ano entre 2012 e 2025.
- Avaliadas 436 séries estação–parâmetro: 70 candidatas descritivas, 116 com cobertura limitada e 250 retratos de um único ano.
- Entre as séries avaliadas, 113 apresentam censura alta e 38 censura relevante.
- A rede INEA contém 24 estações e dados públicos em sete anos; mesmo as séries com cobertura integral da rede têm sete lacunas no calendário de 2012–2025.
- A rede `MH_10_PONTOS` contém dez estações e apenas uma campanha em dezembro de 2024, devendo ser usada como caracterização pontual.
- As séries mais recorrentes da rede INEA incluem pH, oxigênio dissolvido e fósforo total; nitrato é candidato em parte das estações, mas frequentemente possui censura relevante.
- Nitrito e nitrogênio amoniacal apresentam cobertura nominal, porém a censura alta limita seu uso convencional.
- Criadas abas `Cobertura_est_param_ano`, `Elegibilidade_series` e `Resumo_elegibilidade`.
- Validação: zero erros de fórmula e verificação visual das três novas abas concluída.
- Próximo passo: construir uma base analítica preliminar apenas para as séries candidatas, mantendo os qualificadores e sem imputar censura.

## 2026-08-11 - Passo 8: base analítica preliminar

- Selecionados 791 registros pertencentes às 70 séries classificadas como `CANDIDATA_DESCRITIVA`.
- A base analítica contém 19 estações INEA e cinco parâmetros: pH, oxigênio dissolvido, fósforo total, nitrato e nitrogênio amoniacal.
- Distribuição: pH com 217 registros em 19 estações; oxigênio dissolvido com 212 em 19; fósforo total com 217 em 19; nitrato com 109 em dez; nitrogênio amoniacal com 36 em três.
- Separados 721 valores observados e 70 registros censurados. O campo `valor_observado_analise` permanece vazio para censurados e `limite_censura` armazena apenas o limite reportado.
- Os 54 outliers estatísticos selecionados foram preservados com flag `OBSERVADO_REVISAR_OUTLIER`.
- Nenhum limite `<0,00` entrou na base preliminar, pois nitrito não satisfez o critério de série candidata.
- A rede MH de dezembro de 2024 permaneceu fora da base temporal por representar campanha única e não possuir correspondência validada com a rede EA.
- Criadas abas `Base_analitica_preliminar`, `Resumo_base_analitica` e `Protocolo_base_analitica`.
- Validação: zero erros de fórmula e verificação visual das três novas abas concluída.
- Próximo passo: realizar análise exploratória descritiva por parâmetro, ano e estação, sem testes de tendência nesta fase.

## 2026-08-11 - Passo 9: análise exploratória descritiva

- Calculados 35 grupos parâmetro–ano e 70 grupos parâmetro–estação da base analítica preliminar.
- Estatísticas geradas apenas para valores observados: média, desvio-padrão, mínimo, quartis, mediana e máximo. Censurados foram contabilizados separadamente.
- Criados cinco gráficos de medianas anuais observadas para pH, oxigênio dissolvido, fósforo total, nitrato e nitrogênio amoniacal, acompanhados de quartis, n observado e percentual censurado.
- Resultados descritivos gerais: mediana de pH 8,1; oxigênio dissolvido 6,45 mg/L; fósforo total 0,06 mg/L; nitrato 0,09 mg/L; nitrogênio amoniacal 0,20 mg/L entre os valores observados selecionados.
- Alerta: nitrato em 2015 apresenta mediana observada de 6,42 mg/L, muito distinta dos demais anos, devendo ser conferido integralmente no boletim antes de qualquer interpretação ambiental.
- Nitrogênio amoniacal permanece inadequado para comparação simples de medianas por ter apenas três estações candidatas e 52,8% de censura na base selecionada.
- Nenhum teste de tendência, significância ou causalidade foi aplicado.
- Criadas abas `EDA_parametro_ano`, `EDA_parametro_estacao`, `Resumo_EDA`, `Graficos_EDA` e `Notas_EDA`.
- Validação: zero erros de fórmula e verificação visual das tabelas e dos cinco gráficos concluída.
- Próximo passo proposto: adquirir população municipal anual e indicadores censitários de saneamento do IBGE, delimitar espacialmente os municípios/bacia e testar associações exploratórias pressão–estado com controle explícito do tempo.

## 2026-08-11 - Passo 10: integração preliminar com população IBGE

- Criado script reprodutível para consultar a API SIDRA, tabela 6579, variável 9324.
- Salvos JSON bruto, metadados da consulta e CSV processado com 48 registros municipais.
- Municípios incluídos provisoriamente: Araruama, Cabo Frio, Iguaba Grande e São Pedro da Aldeia. Saquarema foi mantida fora até delimitação cartográfica da bacia.
- A soma populacional lindeira passou de 427.236 habitantes em 2012 para 516.637 em 2025, crescimento estimado de 20,9%.
- A série consultada não retornou 2022–2023; nenhuma interpolação foi realizada. Todos os sete anos da base de qualidade da água possuem estimativa populacional correspondente.
- Correlações exploratórias foram mistas: fósforo total negativo; oxigênio dissolvido e pH próximos de ausência de associação; nitrato instável e dominado por 2015; nitrogênio amoniacal positivo, mas baseado em quatro anos, três estações e censura alta.
- Conclusão provisória: os dados atuais não corroboram de forma robusta a afirmação de que o crescimento populacional explica a poluição da laguna.
- Criadas abas de população municipal, população anual agregada, integração pressão–estado, associações, notas e gráficos.
- Validação: zero erros de fórmula e verificação visual das tabelas e dos cinco gráficos de dispersão concluída.
- Próximo passo: incorporar indicadores municipais de esgotamento sanitário de 2010 e 2022 e avaliar uma proxy de população sem atendimento adequado.

## 2026-08-11 - Passo 11: integração com esgotamento sanitário IBGE

- Consultadas programaticamente as tabelas SIDRA 1394 (Censo 2010) e 6805 (Censo 2022) para Araruama, Cabo Frio, Iguaba Grande e São Pedro da Aldeia.
- Preservados 144 registros brutos, incluindo valores absolutos, percentuais, categorias, códigos, endpoints e data da consulta.
- Criado indicador harmonizado `inadequado_estrito`, sem considerar fossa séptica, devido à mudança de definição entre os censos.
- O total de domicílios passou de 130.573 em 2010 para 178.809 em 2022, aumento de 36,9%.
- Os domicílios com esgotamento inadequado estrito passaram de 28.853 (22,1%) para 11.103 (6,2%), redução de 61,5% em quantidade absoluta.
- Em 2022, os percentuais municipais foram: Araruama 8,7%, Iguaba Grande 6,7%, São Pedro da Aldeia 5,6% e Cabo Frio 5,0%.
- Conclusão: o crescimento demográfico representa aumento de pressão potencial, mas os dados censitários mostram melhora do indicador sanitário estrito; não há suporte para atribuir a poluição ao crescimento populacional isoladamente.
- Validação: nenhuma fórmula com erro; tabelas, notas e gráfico 2010–2022 verificados visualmente.
- Próximo passo: formalizar o texto de Métodos, Resultados e Discussão e, posteriormente, delimitar espacialmente a bacia para substituir a proxy municipal.

## 2026-08-11 - Passo 13: análises estatísticas e produtos para o manuscrito

- Analisados 791 registros das 70 séries candidatas, dos quais 721 eram valores observados.
- Geradas sete tabelas: cobertura, descritiva geral, descritiva anual, modelos de tendência, Kendall das medianas anuais, variação espacial e resumo por estação.
- Tendências estimadas com efeitos fixos de estação, erros-padrão agrupados e correção BH; nutrientes transformados por `log(1+x)`.
- Fósforo total apresentou coeficiente anual negativo (beta = -0,001878; IC95% -0,002959 a -0,000796; p ajustado = 0,0027).
- pH, oxigênio dissolvido e nitrato não apresentaram evidência de tendência na análise primária.
- O nitrato apresentou mudança de sinal e significância entre as sensibilidades, impedindo conclusão temporal robusta.
- Nitrogênio amoniacal permaneceu somente descritivo, com 17 observados e três estações.
- Nenhum teste de Kendall anual ou contraste espacial exploratório permaneceu significativo após BH.
- Produzidas quatro figuras principais e uma suplementar em PNG 300 dpi e SVG, além de workbook auditável com oito abas.
- Validação: nenhum erro de fórmula nas tabelas; inspeção visual das figuras e das oito abas concluída.
- Complemento gráfico: produzidos painéis de barras com medianas anuais e intervalos interquartis e boxplots por área. Para cada variável abiótica elegível (pH, oxigênio dissolvido, fósforo total, nitrato e nitrogênio amoniacal), foram exportadas versões individuais em barras e boxplot, em PNG 300 dpi e SVG.

## 2026-08-11 - Passo 14: mapa da área de estudo

- Recuperadas coordenadas decimais oficiais do INEA para as 24 estações EA usadas na base analítica.
- A fonte corrigida de 2019 substituiu o diagnóstico secundário com longitudes incompatíveis.
- Incorporados limites municipais oficiais do IBGE para Araruama, Cabo Frio, Iguaba Grande e São Pedro da Aldeia.
- Utilizado contorno cartográfico da Laguna de Araruama proveniente do OpenStreetMap.
- Mapa organizado pelos nove setores analíticos, com códigos das estações, norte, escala, coordenadas, fontes e CRS.
- Exportações produzidas em PNG 400 dpi, SVG e PDF; tabela de coordenadas e metadados preservados.

## 2026-08-11 - Passo 15: redação dos capítulos científicos

- Elaboradas as seções de Hipótese, Objetivos, Material e Métodos e Resultados em formato Word editável.
- Material e Métodos documenta a área de estudo, obtenção e padronização dos dados, censura analítica, controle de qualidade, elegibilidade, integração IBGE, modelos estatísticos, sensibilidades e ciência aberta.
- Resultados articulados à hipótese e aos objetivos, com três tabelas e oito figuras numeradas, legendadas e mencionadas no texto.
- Mantida interpretação não causal para população e saneamento e registrada a indisponibilidade pública dos anos ausentes, sem classificá-los como não amostrados.
- Documento final renderizado em 16 páginas e inspecionado visualmente; corrigidos recuos das tabelas, fontes das figuras e paginação dos painéis gráficos.
