"""Genera la copia local desde WDI_CSV.zip y el catálogo JSON del Banco Mundial."""
import argparse
import csv
import io
import json
import subprocess
from pathlib import Path
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("archivo_wdi", type=Path)
parser.add_argument("archivo_paises", type=Path)
args = parser.parse_args()
raiz = Path(__file__).resolve().parents[1]

catalogo = json.loads(subprocess.check_output([
    "node", "--input-type=module", "-e",
    "import { catalogo } from './src/lib/catalogo.js'; console.log(JSON.stringify(catalogo));",
], cwd=raiz, text=True))
codigos = {item.get("codigoTasa", item["codigo"]) for item in catalogo}

metadatos, registros = json.loads(args.archivo_paises.read_text())
if int(metadatos["pages"]) != 1:
    raise ValueError("Se necesita el catálogo completo en una sola página")
paises = [
    {campo: pais[campo] for campo in ("id", "iso2Code", "name", "region", "capitalCity")}
    for pais in registros if pais["region"]["id"] != "NA"
]
series = {pais["id"]: {} for pais in paises}

with ZipFile(args.archivo_wdi) as archivo:
    tabla = archivo.getinfo("WDICSV.csv")
    fecha = "-".join((str(tabla.date_time[0]), *(f"{n:02}" for n in tabla.date_time[1:3])))
    with io.TextIOWrapper(archivo.open(tabla), encoding="utf-8-sig", newline="") as datos:
        lector = csv.DictReader(datos)
        anios = sorted((campo for campo in lector.fieldnames if campo.isdecimal()), reverse=True)
        for fila in lector:
            pais, indicador = fila["Country Code"], fila["Indicator Code"]
            if pais in series and indicador in codigos:
                series[pais][indicador] = {anio: float(fila[anio]) for anio in anios if fila[anio]}

if set().union(*(datos.keys() for datos in series.values())) != codigos:
    raise ValueError("Faltan códigos de indicadores en el archivo WDI")

indicadores = {}
for pais, datos in series.items():
    indicadores[pais] = {}
    for item in catalogo:
        codigo = item["codigo"]
        if "codigoTasa" in item:
            poblacion = datos.get("SP.POP.TOTL", {})
            tasas = datos.get(item["codigoTasa"], {})
            comunes = poblacion.keys() & tasas.keys()
            if comunes:
                anio = max(comunes)
                valor = int(poblacion[anio] * tasas[anio] / 1000 + 0.5)
            else:
                anio = None
        else:
            serie = datos.get(codigo, {})
            anio = next(iter(serie), None)
            if anio:
                valor = serie[anio]
        indicadores[pais][codigo] = [valor, int(anio)] if anio else None

destino = raiz / "src/data/banco-mundial.json"
destino.write_text(json.dumps({"fecha": fecha, "paises": paises, "indicadores": indicadores},
                             ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
