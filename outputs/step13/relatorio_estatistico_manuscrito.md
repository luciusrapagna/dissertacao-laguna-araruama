# Passo 13 - Analises estatisticas para o manuscrito

## Estrategia

Foram analisados 791 registros das series candidatas, com 721 valores observados. Valores censurados nao foram tratados como observacoes na analise primaria. Tendencias foram estimadas por regressao linear com efeitos fixos de estacao e erros-padrao agrupados por estacao. Nutrientes foram transformados por log(1+x). Os valores de p foram corrigidos por Benjamini-Hochberg entre parametros.

## Elegibilidade

- pH, oxigenio dissolvido e fosforo total: analises temporais principais.
- Nitrato: exploratorio, com sensibilidade sem 2015 e substituicao L/2.
- Nitrogenio amoniacal: somente descritivo, devido a 3 estacoes e alta censura.

## Resultado inferencial

Apenas fosforo total apresentou evidencia de tendencia apos BH (beta anual em log(1+x) = -0.001878; IC95% -0.002959 a -0.000796; p ajustado = 0.0027), indicando reducao temporal no conjunto observado. pH, oxigenio dissolvido e nitrato nao apresentaram evidencia de tendencia na analise primaria. Nenhum teste de Kendall sobre as sete medianas anuais permaneceu significativo apos BH, e nenhum contraste espacial exploratorio entre areas permaneceu significativo.

As sensibilidades do nitrato mudaram de sinal e significancia conforme a exclusao de 2015, a retirada de outliers ou a substituicao L/2. Essa instabilidade impede uma conclusao temporal robusta para o parametro. A ausencia de significancia nos demais parametros nao comprova estabilidade, pois a serie possui apenas sete anos publicamente disponiveis e amostragem desbalanceada.

## Cautelas

Os testes espaciais sao exploratorios. Os valores elevados de nitrato de 2015 aparecem em oito estacoes no boletim oficial e foram preservados; a analise sem 2015 e apresentada como sensibilidade. O modelo controla diferencas constantes entre estacoes, mas nao resolve mudancas de mes de coleta, lacunas anuais, censura informativa ou autocorrelacao complexa. Nenhuma associacao foi interpretada como causal.

## Figuras

1. Distribuicoes anuais dos cinco parametros, com pontos observados e boxplots.
2. Heatmap das medianas padronizadas por estacao.
3. Crescimento populacional e mudanca do esgotamento inadequado estrito.
4. Coeficientes anuais padronizados e IC95% dos modelos primarios.
5. Figura suplementar do nitrato, destacando a sensibilidade ao episodio de 2015.
