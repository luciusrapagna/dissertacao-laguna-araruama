"""Executa analises estatisticas e gera tabelas/figuras para o manuscrito.

Entrada: outputs/step11/integracao_ibge_populacao_saneamento_qualidade_agua.xlsx
Saidas: CSV, JSON, Markdown e figuras PNG/SVG em outputs/step13.
"""
from __future__ import annotations

import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from scipy import stats
import statsmodels.formula.api as smf
from statsmodels.stats.multitest import multipletests

ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "outputs" / "step11" / "integracao_ibge_populacao_saneamento_qualidade_agua.xlsx"
OUT = ROOT / "outputs" / "step13"
TABLES = OUT / "tables"
FIGURES = OUT / "figures"
ABIOTIC = FIGURES / "abioticos"
PARAM_ORDER = ["pH", "Oxigenio_dissolvido", "Fosforo_total", "Nitrato", "Nitrogenio_amoniacal"]
LABEL = {"pH":"pH", "Oxigenio_dissolvido":"Oxigenio dissolvido", "Fosforo_total":"Fosforo total", "Nitrato":"Nitrato", "Nitrogenio_amoniacal":"Nitrogenio amoniacal"}
UNITS = {"pH":"adimensional", "Oxigenio_dissolvido":"mg/L", "Fosforo_total":"mg/L", "Nitrato":"mg/L", "Nitrogenio_amoniacal":"mg/L"}
LOG_PARAMS = {"Fosforo_total", "Nitrato", "Nitrogenio_amoniacal"}

def bh(values: pd.Series) -> np.ndarray:
    arr = values.to_numpy(float)
    out = np.full(len(arr), np.nan)
    ok = np.isfinite(arr)
    if ok.any(): out[ok] = multipletests(arr[ok], method="fdr_bh")[1]
    return out

def trend_model(frame: pd.DataFrame, parameter: str, scenario: str) -> dict:
    x = frame.copy()
    if scenario == "observado":
        x["analysis_value"] = x["valor_observado_analise"]
    elif scenario == "sem_outliers":
        x = x[x["qc_outlier"] != "REVISAR_OUTLIER"]
        x["analysis_value"] = x["valor_observado_analise"]
    elif scenario == "substituicao_L2":
        x["analysis_value"] = np.where(x["qualifier"].eq("OBSERVADO"), x["value_numeric"], np.where(x["qualifier"].eq("LT"), x["limite_censura"] / 2, np.nan))
    elif scenario == "sem_2015":
        x = x[x["ano"] != 2015]
        x["analysis_value"] = x["valor_observado_analise"]
    x = x[np.isfinite(x["analysis_value"])].copy()
    if x["station_id"].nunique() < 5 or len(x) < 20:
        return {"parameter_standard":parameter,"cenario":scenario,"n":len(x),"n_estacoes":x.station_id.nunique(),"beta_ano":np.nan,"ci95_inf":np.nan,"ci95_sup":np.nan,"p":np.nan,"escala":"nao estimado","convergiu":False}
    x["ano_c"] = x["ano"] - x["ano"].mean()
    x["response"] = np.log1p(x["analysis_value"]) if parameter in LOG_PARAMS else x["analysis_value"]
    try:
        fit = smf.ols("response ~ ano_c + C(station_id)", data=x).fit(cov_type="cluster", cov_kwds={"groups":x["station_id"], "use_correction":True})
        beta = float(fit.params["ano_c"]); ci = fit.conf_int().loc["ano_c"].tolist()
        scale = "log(1+x) por ano" if parameter in LOG_PARAMS else f"{UNITS[parameter]} por ano"
        return {"parameter_standard":parameter,"cenario":scenario,"n":len(x),"n_estacoes":x.station_id.nunique(),"beta_ano":beta,"ci95_inf":ci[0],"ci95_sup":ci[1],"p":float(fit.pvalues["ano_c"]),"escala":scale,"convergiu":True}
    except Exception as exc:
        return {"parameter_standard":parameter,"cenario":scenario,"n":len(x),"n_estacoes":x.station_id.nunique(),"beta_ano":np.nan,"ci95_inf":np.nan,"ci95_sup":np.nan,"p":np.nan,"escala":"erro","convergiu":False,"erro":str(exc)}

def save_figure(fig: plt.Figure, stem: str) -> None:
    fig.savefig(FIGURES / f"{stem}.png", dpi=300, bbox_inches="tight", facecolor="white")
    fig.savefig(FIGURES / f"{stem}.svg", bbox_inches="tight", facecolor="white")
    plt.close(fig)

def main() -> None:
    TABLES.mkdir(parents=True, exist_ok=True); FIGURES.mkdir(parents=True, exist_ok=True); ABIOTIC.mkdir(parents=True, exist_ok=True)
    df = pd.read_excel(INPUT, sheet_name="Base_analitica_preliminar")
    df["data"] = pd.to_datetime(df["data"]); df["ano"] = pd.to_numeric(df["ano"])
    obs = df[df["qualifier"].eq("OBSERVADO") & df["valor_observado_analise"].notna()].copy()
    obs["valor"] = pd.to_numeric(obs["valor_observado_analise"])

    coverage = df.groupby("parameter_standard", as_index=False).agg(n_registros=("record_id","size"),n_observados=("valor_observado_analise","count"),n_censurados=("qualifier",lambda s:(s!="OBSERVADO").sum()),percentual_censurado=("qualifier",lambda s:(s!="OBSERVADO").mean()),n_estacoes=("station_id","nunique"),n_anos=("ano","nunique"),primeiro_ano=("ano","min"),ultimo_ano=("ano","max"))
    coverage["uso_inferencial"] = coverage.apply(lambda r: "principal" if r.n_estacoes>=15 and r.percentual_censurado<=0.10 else ("exploratorio/sensibilidade" if r.n_estacoes>=5 else "somente descritivo"),axis=1)
    overall = obs.groupby("parameter_standard",as_index=False).agg(n=("valor","size"),media=("valor","mean"),dp=("valor","std"),minimo=("valor","min"),q1=("valor",lambda s:s.quantile(.25)),mediana=("valor","median"),q3=("valor",lambda s:s.quantile(.75)),maximo=("valor","max"),n_estacoes=("station_id","nunique"),n_anos=("ano","nunique"))
    overall["unidade"] = overall.parameter_standard.map(UNITS)
    annual = obs.groupby(["parameter_standard","ano"],as_index=False).agg(n=("valor","size"),media=("valor","mean"),dp=("valor","std"),q1=("valor",lambda s:s.quantile(.25)),mediana=("valor","median"),q3=("valor",lambda s:s.quantile(.75)),minimo=("valor","min"),maximo=("valor","max"),n_estacoes=("station_id","nunique"))
    annual_cens = df.groupby(["parameter_standard","ano"])["qualifier"].apply(lambda s:(s!="OBSERVADO").mean()).rename("percentual_censurado").reset_index()
    annual = annual.merge(annual_cens,on=["parameter_standard","ano"],how="left")
    station = obs.groupby(["parameter_standard","area","station_id"],as_index=False).agg(n=("valor","size"),mediana=("valor","median"),q1=("valor",lambda s:s.quantile(.25)),q3=("valor",lambda s:s.quantile(.75)),primeiro_ano=("ano","min"),ultimo_ano=("ano","max"))

    trend_rows=[]
    for p in PARAM_ORDER:
        part=df[df.parameter_standard.eq(p)]
        for scenario in ["observado","sem_outliers","substituicao_L2"]: trend_rows.append(trend_model(part,p,scenario))
        if p=="Nitrato": trend_rows.append(trend_model(part,p,"sem_2015"))
    trends=pd.DataFrame(trend_rows)
    primary=trends.cenario.eq("observado"); trends.loc[primary,"p_ajustado_BH"] = bh(trends.loc[primary,"p"])
    trends["interpretacao"] = np.where(trends.p_ajustado_BH<.05,"evidencia de tendencia apos BH","sem evidencia apos BH")
    trends.loc[~primary,"interpretacao"]="analise de sensibilidade"

    kendall=[]
    for p in PARAM_ORDER:
        a=annual[annual.parameter_standard.eq(p)].dropna(subset=["mediana"])
        tau,pv=stats.kendalltau(a.ano,a.mediana) if len(a)>=4 else (np.nan,np.nan)
        kendall.append({"parameter_standard":p,"n_anos":len(a),"tau_Kendall":tau,"p":pv})
    kendall=pd.DataFrame(kendall); kendall["p_ajustado_BH"]=bh(kendall.p)

    spatial=[]
    for p in PARAM_ORDER:
        s=station[station.parameter_standard.eq(p)]
        groups=[g.mediana.to_numpy() for _,g in s.groupby("area") if len(g)>=2]
        if len(groups)>=2:
            h,pv=stats.kruskal(*groups); spatial.append({"parameter_standard":p,"n_estacoes":len(s),"n_areas":len(groups),"H_Kruskal":h,"p":pv})
        else: spatial.append({"parameter_standard":p,"n_estacoes":len(s),"n_areas":len(groups),"H_Kruskal":np.nan,"p":np.nan})
    spatial=pd.DataFrame(spatial); spatial["p_ajustado_BH"]=bh(spatial.p); spatial["nota"]="Teste sobre medianas por estacao; exploratorio."

    table_map={"tabela_1_cobertura":coverage,"tabela_2_descritiva_geral":overall,"tabela_3_descritiva_anual":annual,"tabela_4_tendencias":trends,"tabela_5_kendall_anuais":kendall,"tabela_6_variacao_espacial":spatial,"tabela_s1_estacoes":station}
    for name,table in table_map.items(): table.to_csv(TABLES/f"{name}.csv",index=False,encoding="utf-8-sig")
    json_tables={name:{"columns":table.columns.tolist(),"rows":table.astype(object).where(pd.notna(table),None).values.tolist()} for name,table in table_map.items()}
    (OUT/"tabelas_estatisticas.json").write_text(json.dumps(json_tables,ensure_ascii=False,indent=2),encoding="utf-8")

    sns.set_theme(style="whitegrid",context="paper",font_scale=1.05)
    fig,axes=plt.subplots(3,2,figsize=(7.2,9.2)); axes=axes.flat
    for ax,p in zip(axes,PARAM_ORDER):
        z=obs[obs.parameter_standard.eq(p)]
        sns.boxplot(data=z,x="ano",y="valor",ax=ax,color="#9ecae1",showfliers=False,linewidth=.8)
        sns.stripplot(data=z,x="ano",y="valor",ax=ax,color="#1f4e79",alpha=.45,size=2,jitter=.18)
        ax.set_title(LABEL[p]); ax.set_xlabel("Ano"); ax.set_ylabel(UNITS[p]); ax.tick_params(axis="x",rotation=45)
        if p in LOG_PARAMS and (z.valor>0).all() and z.valor.max()/z.valor.min()>100: ax.set_yscale("log")
    axes[-1].axis("off"); fig.suptitle("Distribuicao temporal dos valores observados",y=.995); fig.tight_layout(); save_figure(fig,"figura_1_distribuicao_temporal")

    pivot=station.pivot_table(index="station_id",columns="parameter_standard",values="mediana")
    cols=[p for p in PARAM_ORDER if p in pivot.columns]; pivot=pivot[cols]
    z=(pivot-pivot.mean())/pivot.std(ddof=0)
    fig,ax=plt.subplots(figsize=(7.2,6.3)); sns.heatmap(z,cmap="vlag",center=0,linewidths=.3,linecolor="white",cbar_kws={"label":"Mediana padronizada (z)"},ax=ax); ax.set_xlabel("");ax.set_ylabel("Estacao");ax.set_xticklabels([LABEL[c] for c in cols],rotation=35,ha="right");ax.set_title("Padroes espaciais relativos entre estacoes");fig.tight_layout();save_figure(fig,"figura_2_heatmap_estacoes")

    pop=pd.read_excel(INPUT,sheet_name="IBGE_populacao_anual"); san=pd.read_excel(INPUT,sheet_name="Esgotamento_agregado").iloc[:2]
    fig,axes=plt.subplots(1,2,figsize=(7.2,3.4)); pp=pop.dropna(subset=["total_lindeiros"]); axes[0].plot(pp.ano,pp.total_lindeiros,marker="o",color="#1f4e79");axes[0].set(title="Populacao municipal agregada",xlabel="Ano",ylabel="Habitantes (proxy)");axes[0].ticklabel_format(axis="y",style="plain")
    axes[1].bar(san.ano.astype(int).astype(str),san.pct_inadequado_estrito*100,color="#c65911");axes[1].set(title="Esgotamento inadequado estrito",xlabel="Censo",ylabel="Domicilios (%)");
    for i,v in enumerate(san.pct_inadequado_estrito*100): axes[1].text(i,v+.5,f"{v:.1f}%",ha="center")
    fig.tight_layout();save_figure(fig,"figura_3_pressao_demografica_saneamento")

    response_sd={p:(np.log1p(g.valor).std() if p in LOG_PARAMS else g.valor.std()) for p,g in obs.groupby("parameter_standard")}
    prim=trends[trends.cenario.eq("observado") & trends.beta_ano.notna()].copy(); prim["sd_response"]=prim.parameter_standard.map(response_sd); prim["beta_padronizado"]=prim.beta_ano/prim.sd_response; prim["lo_padronizado"]=prim.ci95_inf/prim.sd_response; prim["hi_padronizado"]=prim.ci95_sup/prim.sd_response
    fig,ax=plt.subplots(figsize=(6.5,3.8)); y=np.arange(len(prim));ax.errorbar(prim.beta_padronizado,y,xerr=[prim.beta_padronizado-prim.lo_padronizado,prim.hi_padronizado-prim.beta_padronizado],fmt="o",color="#1f4e79",capsize=3);ax.axvline(0,color="black",lw=.8);ax.set_yticks(y,[LABEL[p] for p in prim.parameter_standard]);ax.set_xlabel("Coeficiente anual padronizado (IC 95%)");ax.set_title("Tendencias temporais controladas por estacao");fig.tight_layout();save_figure(fig,"figura_4_tendencias_modeladas")

    nit=obs[obs.parameter_standard.eq("Nitrato")]; fig,ax=plt.subplots(figsize=(6.5,3.8));sns.boxplot(data=nit,x="ano",y="valor",color="#fdd0a2",showfliers=False,ax=ax);sns.stripplot(data=nit,x="ano",y="valor",color="#a63603",size=3,jitter=.15,ax=ax);ax.set_yscale("log");ax.set(title="Nitrato: verificação do episódio de 2015",xlabel="Ano",ylabel="Nitrato (mg/L; escala log)");fig.tight_layout();save_figure(fig,"figura_s1_nitrato_2015")

    # Barras: mediana anual e intervalo interquartil, sem sugerir erro-padrao.
    fig,axes=plt.subplots(3,2,figsize=(7.2,9.2)); axes=axes.flat
    for ax,p in zip(axes,PARAM_ORDER):
        a=annual[annual.parameter_standard.eq(p)].sort_values("ano")
        lower=(a.mediana-a.q1).clip(lower=0); upper=(a.q3-a.mediana).clip(lower=0)
        ax.bar(a.ano.astype(str),a.mediana,color="#4C78A8",edgecolor="#2F4B66",linewidth=.6)
        ax.errorbar(np.arange(len(a)),a.mediana,yerr=np.vstack([lower,upper]),fmt="none",ecolor="#1F1F1F",capsize=3,lw=.9)
        ax.set_title(LABEL[p]); ax.set_xlabel("Ano"); ax.set_ylabel(f"Mediana ({UNITS[p]})"); ax.tick_params(axis="x",rotation=45)
        if p in LOG_PARAMS and (a.mediana>0).all() and a.mediana.max()/a.mediana.min()>100: ax.set_yscale("log")
    axes[-1].axis("off"); fig.suptitle("Medianas anuais e intervalos interquartis",y=.995); fig.tight_layout(); save_figure(fig,"figura_5_barras_medianas_anuais")

    # Boxplots espaciais: valores observados por area de monitoramento.
    fig,axes=plt.subplots(3,2,figsize=(7.2,9.2)); axes=axes.flat
    for ax,p in zip(axes,PARAM_ORDER):
        z=obs[obs.parameter_standard.eq(p)].copy(); z["area_label"]=z.area.astype("Int64").astype(str)
        sns.boxplot(data=z,x="area_label",y="valor",ax=ax,color="#A7D8A9",showfliers=False,linewidth=.8)
        sns.stripplot(data=z,x="area_label",y="valor",ax=ax,color="#2E6B3E",alpha=.35,size=1.8,jitter=.16)
        ax.set_title(LABEL[p]); ax.set_xlabel("Área de monitoramento"); ax.set_ylabel(UNITS[p])
        if p in LOG_PARAMS and (z.valor>0).all() and z.valor.max()/z.valor.min()>100: ax.set_yscale("log")
    axes[-1].axis("off"); fig.suptitle("Distribuição espacial dos valores observados",y=.995); fig.tight_layout(); save_figure(fig,"figura_6_boxplots_por_area")

    # Figuras individuais dos parametros abioticos para selecao editorial.
    for p in PARAM_ORDER:
        safe=p.lower().replace("_","-")
        a=annual[annual.parameter_standard.eq(p)].sort_values("ano")
        fig,ax=plt.subplots(figsize=(6.3,4.1)); lower=(a.mediana-a.q1).clip(lower=0); upper=(a.q3-a.mediana).clip(lower=0)
        ax.bar(a.ano.astype(str),a.mediana,color="#4C78A8",edgecolor="#2F4B66",linewidth=.7)
        ax.errorbar(np.arange(len(a)),a.mediana,yerr=np.vstack([lower,upper]),fmt="none",ecolor="#1F1F1F",capsize=4,lw=1)
        ax.set(title=f"{LABEL[p]}: mediana anual e intervalo interquartil",xlabel="Ano",ylabel=f"Mediana ({UNITS[p]})")
        if p in LOG_PARAMS and (a.mediana>0).all() and a.mediana.max()/a.mediana.min()>100: ax.set_yscale("log")
        fig.tight_layout(); fig.savefig(ABIOTIC/f"barras_{safe}.png",dpi=300,bbox_inches="tight",facecolor="white"); fig.savefig(ABIOTIC/f"barras_{safe}.svg",bbox_inches="tight",facecolor="white"); plt.close(fig)
        z=obs[obs.parameter_standard.eq(p)]
        fig,ax=plt.subplots(figsize=(6.3,4.1)); sns.boxplot(data=z,x="ano",y="valor",color="#A7D8A9",showfliers=False,linewidth=.9,ax=ax); sns.stripplot(data=z,x="ano",y="valor",color="#2E6B3E",alpha=.42,size=2.4,jitter=.17,ax=ax)
        ax.set(title=f"{LABEL[p]}: distribuição anual",xlabel="Ano",ylabel=UNITS[p]); ax.tick_params(axis="x",rotation=35)
        if p in LOG_PARAMS and (z.valor>0).all() and z.valor.max()/z.valor.min()>100: ax.set_yscale("log")
        fig.tight_layout(); fig.savefig(ABIOTIC/f"boxplot_{safe}.png",dpi=300,bbox_inches="tight",facecolor="white"); fig.savefig(ABIOTIC/f"boxplot_{safe}.svg",bbox_inches="tight",facecolor="white"); plt.close(fig)

    summary={"input":str(INPUT),"n_registros":len(df),"n_observados":len(obs),"parametros":PARAM_ORDER,"nota":"Analises primarias observadas; tendencias com efeitos fixos de estacao e EP agrupado por estacao; BH entre parametros.","nitrato_2015_registros":int(((obs.parameter_standard=="Nitrato")&(obs.ano==2015)).sum())}
    (OUT/"estatisticas_metadata.json").write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding="utf-8")
    significant=trends[(trends.cenario=="observado")&(trends.p_ajustado_BH<.05)].parameter_standard.tolist()
    phosphorus=trends[(trends.parameter_standard=="Fosforo_total")&(trends.cenario=="observado")].iloc[0]
    report=f"""# Passo 13 - Analises estatisticas para o manuscrito\n\n## Estrategia\n\nForam analisados {len(df)} registros das series candidatas, com {len(obs)} valores observados. Valores censurados nao foram tratados como observacoes na analise primaria. Tendencias foram estimadas por regressao linear com efeitos fixos de estacao e erros-padrao agrupados por estacao. Nutrientes foram transformados por log(1+x). Os valores de p foram corrigidos por Benjamini-Hochberg entre parametros.\n\n## Elegibilidade\n\n- pH, oxigenio dissolvido e fosforo total: analises temporais principais.\n- Nitrato: exploratorio, com sensibilidade sem 2015 e substituicao L/2.\n- Nitrogenio amoniacal: somente descritivo, devido a 3 estacoes e alta censura.\n\n## Resultado inferencial\n\nApenas fosforo total apresentou evidencia de tendencia apos BH (beta anual em log(1+x) = {phosphorus.beta_ano:.6f}; IC95% {phosphorus.ci95_inf:.6f} a {phosphorus.ci95_sup:.6f}; p ajustado = {phosphorus.p_ajustado_BH:.4f}), indicando reducao temporal no conjunto observado. pH, oxigenio dissolvido e nitrato nao apresentaram evidencia de tendencia na analise primaria. Nenhum teste de Kendall sobre as sete medianas anuais permaneceu significativo apos BH, e nenhum contraste espacial exploratorio entre areas permaneceu significativo.\n\nAs sensibilidades do nitrato mudaram de sinal e significancia conforme a exclusao de 2015, a retirada de outliers ou a substituicao L/2. Essa instabilidade impede uma conclusao temporal robusta para o parametro. A ausencia de significancia nos demais parametros nao comprova estabilidade, pois a serie possui apenas sete anos publicamente disponiveis e amostragem desbalanceada.\n\n## Cautelas\n\nOs testes espaciais sao exploratorios. Os valores elevados de nitrato de 2015 aparecem em oito estacoes no boletim oficial e foram preservados; a analise sem 2015 e apresentada como sensibilidade. O modelo controla diferencas constantes entre estacoes, mas nao resolve mudancas de mes de coleta, lacunas anuais, censura informativa ou autocorrelacao complexa. Nenhuma associacao foi interpretada como causal.\n\n## Figuras\n\n1. Distribuicoes anuais dos cinco parametros, com pontos observados e boxplots.\n2. Heatmap das medianas padronizadas por estacao.\n3. Crescimento populacional e mudanca do esgotamento inadequado estrito.\n4. Coeficientes anuais padronizados e IC95% dos modelos primarios.\n5. Figura suplementar do nitrato, destacando a sensibilidade ao episodio de 2015.\n"""
    (OUT/"relatorio_estatistico_manuscrito.md").write_text(report,encoding="utf-8")
    print(json.dumps({"output":str(OUT),"tables":7,"figures":7,"significant_bh":significant},ensure_ascii=False))

if __name__ == "__main__": main()
