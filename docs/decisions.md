# Registro de decisões metodológicas

## DEC-001 — Classificação das lacunas temporais do INEA

- Problema: não foram localizados dados públicos homogêneos da rede INEA/EA para 2016–2017 e 2020–2024.
- Opções: classificar os anos como não amostrados; ou classificá-los como dados não disponibilizados publicamente.
- Evidência: a ausência nos boletins e arquivos localizados não comprova que as campanhas não ocorreram. Há referências a monitoramentos de outras redes em parte do período.
- Decisão: usar a expressão **NÃO DISPONIBILIZADO PUBLICAMENTE PELO INEA**.
- Justificativa: evita transformar falta de acesso em evidência de ausência de amostragem. Até resposta oficial, os anos serão tratados como lacunas de disponibilidade, sem imputação.
- Registro administrativo: OuvERJ nº 20260811287809, aberto em 11/08/2026.

## DEC-002 — Tratamento provisório de valores censurados

- Problema: o banco contém valores com `<`, `>` e `ND`, além de limites que variam entre anos e fontes.
- Opções: converter para zero; substituir por fração do limite; excluir; ou preservar a censura até a escolha de um método específico por parâmetro.
- Evidência: foram identificados 683 registros censurados em 1.988 registros, sendo 675 `LT` e oito `ND`. Há 18 ocorrências de nitrito publicadas como `<0,00`, cujo limite numérico não é utilizável sem verificação.
- Decisão: não imputar, não converter para zero e não tratar o limite como concentração observada nesta etapa.
- Justificativa: substituições simples podem enviesar distribuições, correlações e tendências, especialmente nos parâmetros com censura alta.
- Aplicação: preservar `value_original`, `value_numeric` como limite e `qualifier`; marcar `<0,00` como **REQUER VERIFICAÇÃO**; escolher posteriormente um método adequado por parâmetro e objetivo analítico.

## DEC-003 — Flags de plausibilidade e outliers

- Problema: distinguir erros potenciais de valores ambientais extremos sem apagar eventos reais da Laguna de Araruama.
- Opções: excluir automaticamente valores extremos; aplicar limites ambientais rígidos; ou usar flags conservadoras de revisão.
- Evidência: a laguna é hipersalina e espacialmente heterogênea; extremos podem representar condições ambientais reais. O controle encontrou 91 valores fora das cercas de Tukey, mas nenhum valor fora das faixas físicas amplas adotadas.
- Decisão: usar faixas físicas apenas para impossibilidades ou valores altamente implausíveis e usar IQR 1,5 exclusivamente como flag `REVISAR_OUTLIER`.
- Justificativa: o critério estatístico identifica observações para conferência, não erros comprovados.
- Aplicação: preservar todos os registros; conferir fonte, unidade, censura, estação e contexto temporal antes de qualquer exclusão.

## DEC-004 — Elegibilidade preliminar das séries temporais

- Problema: definir quais combinações estação–parâmetro têm cobertura suficiente para exploração temporal sem confundir amplitude do calendário com continuidade.
- Opções: considerar qualquer série com dois anos; exigir uma série anual contínua; ou criar classes graduais de cobertura.
- Evidência: a rede INEA possui dados públicos em sete anos entre 2012 e 2025, com grandes lacunas. A rede MH possui apenas o retrato de dezembro de 2024.
- Decisão: classificar como `CANDIDATA_DESCRITIVA` a série com pelo menos cinco anos, dez registros e cinco valores observados; `COBERTURA_LIMITADA` para dois a quatro anos ou quando os demais requisitos não forem satisfeitos; e `RETRATO_UNICO` para um ano.
- Justificativa: o critério seleciona material para exploração sem afirmar adequação a tendência, GAM ou inferência.
- Aplicação: manter a restrição de censura em coluna separada e exigir diagnóstico adicional de sazonalidade, dependência e desenho amostral antes de modelar.

## DEC-005 — Construção da base analítica preliminar

- Problema: preparar valores para exploração sem transformar limites de censura em observações e sem apagar outliers.
- Opções: usar diretamente `value_numeric`; excluir registros censurados e outliers; ou separar explicitamente medição observada, limite e flags.
- Evidência: das 70 séries candidatas, a seleção contém 791 registros, dos quais 721 são observados e 70 censurados.
- Decisão: criar `valor_observado_analise` somente para `qualifier=OBSERVADO` e `limite_censura` somente para `LT` ou `GT`.
- Justificativa: impede que um limite analítico seja tratado como concentração medida e mantém a base compatível com métodos posteriores para censura.
- Aplicação: preservar 54 outliers na base com flag de revisão; excluir apenas da seleção temporal as séries não candidatas, mantendo-as no banco mestre completo.

## DEC-006 — Uso da população municipal como proxy de pressão

- Problema: avaliar se o aumento populacional ao redor da laguna acompanha alterações da qualidade da água.
- Opções: somar todos os municípios sugeridos; usar somente municípios lindeiros; ou aguardar a delimitação completa da bacia.
- Evidência: as coordenadas das estações e a bacia contribuinte ainda não foram validadas. Araruama, Cabo Frio, Iguaba Grande e São Pedro da Aldeia confrontam diretamente a laguna; Saquarema exige justificativa cartográfica.
- Decisão: usar provisoriamente a soma dos quatro municípios lindeiros como proxy agregada e manter Saquarema fora desta etapa.
- Justificativa: a proxy permite uma primeira exploração sem fingir que população municipal equivale à população da bacia ou à carga de esgoto.
- Aplicação: classificar todas as correlações como `NAO CAUSAL`, controlar explicitamente o ano em análises posteriores e integrar saneamento antes de interpretar pressão antrópica.

## DEC-007 — Indicador censitário harmonizado de esgotamento inadequado

- Problema: comparar o esgotamento sanitário municipal dos Censos 2010 e 2022 apesar da mudança nas categorias de fossa séptica.
- Evidência: em 2022, o IBGE separa fossas sépticas ligadas e não ligadas à rede; em 2010, a categoria `Fossa séptica` não possui essa separação.
- Decisão: utilizar um indicador **inadequado estrito**, excluindo todas as fossas sépticas e somando apenas fossa rudimentar, vala, lançamento em rio/lago/córrego/mar, outra forma/outro tipo e domicílios sem banheiro ou sanitário.
- Justificativa: esse recorte reduz a falsa equivalência entre categorias censitárias e preserva uma comparação conceitual conservadora.
- Resultado: nos quatro municípios, os domicílios classificados no indicador passaram de 28.853 (22,1%) em 2010 para 11.103 (6,2%) em 2022, enquanto o total de domicílios aumentou 36,9%.
- Aplicação: interpretar a população como pressão potencial modulada pela infraestrutura; não usar crescimento populacional isolado como evidência causal de deterioração da qualidade da água.

## DEC-008 — Estratégia estatística para o manuscrito

- Problema: testar variações temporais e espaciais em uma série desbalanceada, com anos ausentes, medidas repetidas por estação e censura analítica.
- Decisão: usar como análise temporal principal regressão linear com efeitos fixos de estação e erros-padrão agrupados por estação; transformar nutrientes por `log(1+x)` e corrigir os valores de p por Benjamini–Hochberg entre parâmetros.
- Censura: analisar primariamente somente valores observados e apresentar substituição `L/2` apenas como sensibilidade, nunca como banco definitivo.
- Elegibilidade: pH, oxigênio dissolvido e fósforo total como principais; nitrato como exploratório; nitrogênio amoniacal somente descritivo.
- Nitrato 2015: preservar os oito valores publicados e repetir a análise sem 2015 como sensibilidade.
- Resultado: somente fósforo total apresentou tendência após BH; nitrato mostrou resultados contraditórios entre sensibilidades; testes espaciais e Kendall anual não permaneceram significativos após BH.
- Limitação: o modelo não resolve mudanças no mês de coleta, censura informativa, anos ausentes ou dependência temporal complexa.

## DEC-009 — Coordenadas das estações no mapa da área de estudo

- Problema: o diagnóstico secundário anteriormente localizado apresentava longitudes aproximadamente 5° deslocadas para oeste.
- Decisão: descartar essas longitudes e usar a listagem oficial `Estações de Monitoramento — Águas Interiores`, publicada pelo INEA em janeiro de 2019.
- Correspondência: os códigos oficiais `EA001` a `EA052` foram associados diretamente aos identificadores preservados no banco (`EA0001` a `EA0052`), sem alterar os IDs analíticos.
- Escopo: mapear somente as 24 estações presentes na base analítica principal; a rede complementar de dez pontos de 2024 permanece separada.
- Cartografia: limites municipais obtidos da API de malhas do IBGE; contorno da laguna obtido do OpenStreetMap; coordenadas em EPSG:4326.
