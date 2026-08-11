"""Gera mapa da area de estudo e das 24 estacoes EA usadas na analise.

Entradas: coordenadas INEA 2019, limites municipais IBGE e contorno OSM.
Saidas: PNG, SVG, PDF e metadados em outputs/step14.
"""
from __future__ import annotations
import json
from pathlib import Path
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.lines import Line2D
from matplotlib.patches import Patch
import numpy as np
import pandas as pd

ROOT=Path(__file__).resolve().parents[1]
RAW=ROOT/"data"/"raw"/"geospatial"
STATIONS=ROOT/"data"/"processed"/"estacoes_ea_coordenadas_inea_2019.csv"
OUT=ROOT/"outputs"/"step14"
MUNIC={"3300209":"Araruama","3300704":"Cabo Frio","3301876":"Iguaba Grande","3305208":"São Pedro da Aldeia"}

def geometries(path):
    return [f["geometry"] for f in json.loads(path.read_text(encoding="utf-8")).get("features",[])]

def rings(geom):
    if geom["type"]=="Polygon": return geom["coordinates"]
    if geom["type"]=="MultiPolygon": return [r for poly in geom["coordinates"] for r in poly]
    return []

def draw_geom(ax,geom,**kwargs):
    for ring in rings(geom):
        xy=np.asarray(ring); ax.fill(xy[:,0],xy[:,1],**kwargs)

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    st=pd.read_csv(STATIONS); assert len(st)==24 and st.station_id.nunique()==24
    osm=json.loads((RAW/"osm_laguna_araruama_search.geojson").read_text(encoding="utf-8"))
    lagoon=next(f["geometry"] for f in osm["features"] if f["geometry"]["type"] in {"Polygon","MultiPolygon"})
    fig,ax=plt.subplots(figsize=(11.7,7.2))
    for code,name in MUNIC.items():
        for geom in geometries(RAW/f"ibge_{code}.geojson"):
            draw_geom(ax,geom,facecolor="#F2EFE9",edgecolor="#7A746B",linewidth=.8,zorder=1)
    draw_geom(ax,lagoon,facecolor="#B9DCEB",edgecolor="#3E7C98",linewidth=1.2,zorder=2)
    colors=plt.cm.tab10(np.linspace(0,1,9))
    for area,g in st.groupby("area"):
        ax.scatter(g.longitude,g.latitude,s=42,c=[colors[area-1]],edgecolors="white",linewidths=.7,zorder=4,label=f"Área {area}")
        for j,r in g.reset_index(drop=True).iterrows():
            dy=7 if j%2==0 else -10
            ax.annotate(r.station_id,(r.longitude,r.latitude),xytext=(3,dy),textcoords="offset points",fontsize=6.3,fontweight="bold",color="#1F1F1F",zorder=5)
    # Rotulos municipais posicionados fora do corpo lagunar para contexto.
    labels={"Araruama":(-42.33,-22.79),"Iguaba Grande":(-42.23,-22.82),"São Pedro da Aldeia":(-42.12,-22.78),"Cabo Frio":(-42.02,-22.82)}
    for name,(x,y) in labels.items(): ax.text(x,y,name,ha="center",va="center",fontsize=8.5,color="#55504A",fontweight="bold")
    ax.set_xlim(-42.43,-41.96); ax.set_ylim(-22.97,-22.75); ax.set_aspect(1/np.cos(np.deg2rad(-22.87)))
    ax.set_xlabel("Longitude (°W)"); ax.set_ylabel("Latitude (°S)")
    ax.set_title("Área de estudo e estações de monitoramento da Laguna de Araruama",fontsize=14,fontweight="bold",pad=12)
    ax.text(.01,.01,"Coordenadas: INEA (2019) | Limites municipais: IBGE | Laguna: OpenStreetMap | CRS: SIRGAS 2000 / WGS 84 (EPSG:4326)",transform=ax.transAxes,fontsize=7,color="#3A3A3A")
    # Norte e escala aproximada em latitude media.
    ax.annotate("N",xy=(.955,.91),xytext=(.955,.80),xycoords="axes fraction",ha="center",va="center",fontsize=11,fontweight="bold",arrowprops=dict(arrowstyle="-|>",lw=1.2,color="black"))
    lat=-22.945; x0=-42.40; deg10=10/(111.32*np.cos(np.deg2rad(lat))); ax.plot([x0,x0+deg10],[lat,lat],color="black",lw=2.2,zorder=6);ax.plot([x0,x0],[lat-.002,lat+.002],color="black",lw=1);ax.plot([x0+deg10,x0+deg10],[lat-.002,lat+.002],color="black",lw=1);ax.text(x0+deg10/2,lat+.004,"10 km",ha="center",fontsize=7)
    ax.legend(title="Setores analíticos",loc="lower right",ncol=3,fontsize=7,title_fontsize=8,frameon=True)
    ax.grid(color="#FFFFFF",linewidth=.7,zorder=0); fig.tight_layout()
    for ext in ["png","svg","pdf"]:
        fig.savefig(OUT/f"mapa_area_estudo_estacoes_ea.{ext}",dpi=400 if ext=="png" else None,bbox_inches="tight",facecolor="white")
    plt.close(fig)
    metadata={"n_estacoes":24,"estacoes":st.station_id.tolist(),"crs":"EPSG:4326","fonte_coordenadas":"INEA 2019 - Estacoes de Monitoramento Aguas Interiores","fonte_limites":"IBGE API de malhas municipais","fonte_laguna":"OpenStreetMap/Nominatim","nota":"As 24 estacoes correspondem exatamente aos pontos EA presentes na base analitica."}
    (OUT/"mapa_metadata.json").write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"output":str(OUT),"n_estacoes":len(st)},ensure_ascii=False))

if __name__=="__main__": main()
