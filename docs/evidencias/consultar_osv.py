"""Consulta avisos de OSV para un listado de dependencias Maven en ejecución."""

import argparse
import csv
import json
import re
from pathlib import Path
from urllib.request import Request, urlopen


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("dependencias", type=Path, help="Archivo creado por Maven dependency:list.")
    parser.add_argument("resultado", type=Path, help="Archivo CSV de salida.")
    args = parser.parse_args()

    coordinates = re.compile(
        r"^\s+([\w.-]+:[\w.-]+):jar:(?:[\w.-]+:)?([\w.-]+):(?:compile|runtime)(?:\s|$)",
        re.MULTILINE,
    )
    components = sorted(set(coordinates.findall(args.dependencias.read_text(encoding="utf-8"))))
    if not components:
        parser.error("No se encontraron dependencias JAR de alcance compile o runtime.")

    queries = [
        {"package": {"ecosystem": "Maven", "name": name}, "version": version}
        for name, version in components
    ]
    request = Request(
        "https://api.osv.dev/v1/querybatch",
        data=json.dumps({"queries": queries}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
    )
    with urlopen(request, timeout=40) as response:
        status = response.status
        results = json.load(response)["results"]
    if len(results) != len(components) or any(item.get("next_page_token") for item in results):
        raise RuntimeError("La respuesta fue incompleta; no se generó el informe.")

    affected = 0
    with args.resultado.open("w", encoding="utf-8", newline="") as output:
        writer = csv.writer(output)
        writer.writerow(["componente_maven", "version", "avisos_osv"])
        for (name, version), result in zip(components, results):
            advisories = [entry["id"] for entry in result.get("vulns", [])]
            affected += bool(advisories)
            writer.writerow([name, version, " ".join(advisories)])
    print(f"HTTP {status}. Componentes: {len(components)}. Con avisos: {affected}.")


if __name__ == "__main__":
    main()
