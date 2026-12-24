#!/usr/bin/env python3
"""Build simplified geo + metrics datasets for Cost & Crime Atlas."""
from __future__ import annotations

import csv
import json
from pathlib import Path

from shapely import simplify
from shapely.geometry import mapping, shape

OUT = Path(__file__).resolve().parents[1]
PUBLIC = OUT / "public" / "geo"
DATA = OUT / "src" / "data"
PUBLIC.mkdir(parents=True, exist_ok=True)
DATA.mkdir(parents=True, exist_ok=True)

# Numbeo 2025 mid-year country rankings (NYC = 100): COL, rent, COL+rent, groceries, restaurant, LPP
COL_ROWS = """
Cayman Islands,108.2,76.3,94.3,113.9,96.6,149.7
Switzerland,106.8,50.6,82.3,111.9,100.3,177.8
Iceland,94.5,50.1,75.2,102.5,99.3,120.1
Bahamas,85.4,47.1,68.7,88.7,89.6,62.8
Singapore,85.3,75.1,80.9,77.7,54.3,103.0
Norway,78.9,28.2,56.8,81.1,82.4,129.9
Denmark,74.1,28.8,54.3,67.6,85.1,148.6
Luxembourg,73.5,48.0,62.4,73.4,75.9,176.0
Hong Kong,72.2,57.0,65.6,73.9,46.8,110.4
Israel,69.6,28.7,51.8,65.1,75.3,124.2
Netherlands,68.1,37.4,54.7,63.0,74.0,139.5
Austria,67.6,25.0,49.1,68.6,63.6,118.9
Ireland,66.6,44.7,57.0,64.7,69.6,117.4
Papua New Guinea,65.6,33.4,51.6,53.3,33.6,15.7
United States of America,64.8,41.3,54.6,71.3,65.5,157.2
Germany,64.7,25.4,47.6,62.1,60.8,140.4
Finland,64.5,21.1,45.6,64.9,67.0,139.5
France,64.4,22.0,46.0,70.1,60.0,119.8
United Kingdom,64.2,32.9,50.6,59.3,67.0,127.4
Belgium,63.6,22.8,45.9,61.9,71.4,127.7
Australia,63.0,32.1,49.5,71.1,58.3,143.8
Sweden,62.8,21.8,44.9,63.5,62.6,141.1
South Korea,62.4,17.7,42.9,80.7,35.0,119.6
Canada,60.7,31.9,48.1,67.5,59.0,119.4
Puerto Rico,59.8,20.6,42.7,64.8,51.3,119.6
New Zealand,59.3,26.1,44.9,65.6,56.7,136.3
Italy,57.2,20.2,41.1,59.5,57.4,93.6
Estonia,55.9,16.1,38.5,51.2,57.8,89.6
Cyprus,55.2,26.7,42.8,51.8,55.6,87.8
United Arab Emirates,53.4,42.5,48.7,42.9,52.7,125.8
Malta,53.1,26.9,41.7,53.0,58.0,83.6
Uruguay,51.3,14.2,35.2,51.0,53.3,54.7
Greece,51.0,12.8,34.4,48.6,53.9,65.3
Slovenia,50.6,20.6,37.6,49.5,46.5,90.0
Costa Rica,50.3,18.9,36.6,56.5,45.1,55.1
Jamaica,50.1,16.7,35.6,59.2,41.2,39.1
Yemen,50.1,5.9,30.8,63.2,34.5,20.4
Taiwan,49.4,14.5,34.2,64.1,26.8,105.9
Trinidad and Tobago,49.4,13.7,33.9,53.8,42.8,51.2
Latvia,49.0,11.6,32.7,44.7,49.7,82.1
Japan,48.9,15.4,34.3,59.3,30.1,126.4
Croatia,48.6,17.3,35.0,45.2,50.2,95.6
Spain,48.6,23.5,37.7,47.9,48.9,107.2
Lithuania,48.3,16.2,34.3,43.5,51.1,90.7
Czechia,48.2,20.0,35.9,46.4,37.9,94.8
Guyana,46.9,19.8,35.1,59.0,48.2,61.9
Qatar,46.9,37.1,42.7,40.3,45.5,169.9
Slovakia,46.7,15.9,33.3,47.9,38.0,81.3
Dem. Rep. Congo,46.5,26.7,37.9,43.6,54.1,27.3
Bahrain,46.1,21.1,35.2,43.8,43.8,125.0
Brunei,46.1,17.0,33.4,65.9,29.0,136.8
Maldives,46.0,23.1,36.1,49.3,36.7,58.1
Portugal,45.8,25.1,36.8,44.7,40.5,65.3
Senegal,45.0,19.7,34.0,43.3,38.9,23.7
Albania,43.7,15.3,31.3,44.1,40.7,45.1
Poland,43.7,18.4,32.7,38.6,42.2,100.4
Panama,43.3,23.4,34.6,48.6,39.5,47.6
Palestine,43.0,9.0,28.2,44.9,33.1,52.2
Côte d'Ivoire,42.7,18.4,32.1,39.8,31.1,11.0
Hungary,42.3,13.6,29.8,40.3,39.4,79.5
Belize,42.3,10.2,28.3,47.5,33.8,78.0
Botswana,41.7,6.1,26.2,29.9,26.6,72.1
Ethiopia,41.6,16.6,30.7,44.4,22.2,13.2
Saudi Arabia,41.5,11.9,28.6,39.5,31.8,151.7
Serbia,40.9,13.8,29.1,38.1,39.8,63.8
Armenia,40.5,15.7,29.7,35.4,40.3,41.6
Lebanon,40.5,13.7,28.8,33.5,39.2,39.3
Kuwait,40.4,22.3,32.5,33.6,39.7,190.4
Cuba,40.1,11.8,27.8,40.0,24.4,2.7
Montenegro,40.0,16.4,29.7,38.0,39.7,66.5
Cameroon,39.6,18.7,30.5,36.5,45.7,10.7
Bulgaria,39.3,11.7,27.3,40.5,38.7,86.3
Oman,39.3,12.3,27.5,37.8,37.9,167.0
Argentina,38.3,11.5,26.6,38.6,43.1,48.3
Romania,38.3,11.3,26.6,37.4,39.7,79.9
Turkey,38.2,14.6,27.9,38.2,34.7,58.8
Guatemala,37.9,15.3,28.0,42.6,34.6,37.8
Mexico,37.6,15.5,28.0,41.8,37.4,51.1
El Salvador,37.6,16.1,28.2,42.3,30.3,35.0
Mauritius,37.0,10.5,25.5,40.1,30.5,55.9
Jordan,36.7,7.9,24.2,34.6,34.3,56.4
Russia,36.1,14.1,26.5,35.2,34.4,62.6
Chile,35.8,11.3,25.1,38.9,34.3,56.7
Bosnia and Herzegovina,35.7,7.3,23.4,36.7,28.2,67.3
Mozambique,35.7,13.0,25.8,32.0,31.1,34.6
Venezuela,35.6,6.2,22.8,39.0,37.1,18.6
Thailand,35.3,12.9,25.6,41.5,22.0,51.9
Dominican Republic,34.7,10.0,24.0,36.2,32.4,37.1
Honduras,34.1,11.0,24.1,38.8,30.2,45.3
North Macedonia,33.6,7.7,22.4,33.2,26.5,65.3
Moldova,33.5,14.8,25.3,31.3,29.3,51.7
Zambia,33.5,9.4,23.0,28.9,20.9,24.7
Zimbabwe,33.4,9.4,23.0,33.3,31.4,30.7
Fiji,33.3,17.1,26.2,42.7,29.9,63.7
Cambodia,33.0,9.1,22.6,40.0,22.6,30.3
Sri Lanka,32.5,6.3,21.1,48.5,22.4,20.6
Nicaragua,32.5,8.4,22.0,39.9,23.0,26.3
South Africa,32.0,11.9,23.3,29.2,29.7,115.2
Namibia,31.3,13.5,23.5,32.2,27.9,75.1
Georgia,31.2,12.9,23.2,30.9,34.2,45.4
Malaysia,31.1,9.1,21.5,39.0,22.1,84.1
Ghana,31.1,10.5,22.1,34.2,29.0,18.3
Mongolia,30.1,14.3,23.2,37.3,23.2,38.8
Morocco,30.0,8.2,20.5,31.6,23.2,44.6
Peru,30.0,10.2,21.4,33.6,24.2,47.9
Rwanda,29.7,10.6,21.4,22.4,21.4,23.2
Philippines,29.5,7.3,19.8,34.9,18.5,40.5
China,29.4,10.6,21.2,33.5,19.9,88.1
Azerbaijan,29.3,9.6,20.7,27.8,32.6,44.1
Ecuador,29.3,8.1,20.1,32.3,24.2,52.0
Brazil,28.6,8.2,19.7,29.1,23.8,46.6
Kenya,28.5,8.2,19.6,30.1,24.9,36.1
Colombia,28.0,9.4,19.9,29.4,23.1,41.0
Tunisia,27.5,5.3,17.8,33.2,16.4,37.6
Iraq,27.1,7.0,18.3,27.5,22.3,62.0
Algeria,26.8,3.8,16.7,36.0,15.4,38.3
Kazakhstan,26.6,10.6,19.6,27.8,25.9,54.9
Tajikistan,26.2,8.7,18.6,31.5,21.5,25.7
Ukraine,26.1,7.9,18.2,26.6,23.1,51.2
Vietnam,25.9,9.5,18.8,30.8,15.3,46.0
Nigeria,25.7,24.0,24.9,30.6,19.5,10.1
Kyrgyzstan,25.6,11.4,19.4,27.1,20.6,42.2
Bolivia,25.5,8.6,18.1,26.6,20.7,45.6
Uganda,25.4,8.7,18.1,28.1,22.7,21.1
Belarus,25.3,9.5,18.4,25.5,25.9,65.7
Uzbekistan,24.9,12.2,19.4,27.3,20.3,47.8
Indonesia,24.6,8.4,17.6,32.4,14.4,33.3
Tanzania,24.1,8.1,17.1,24.5,17.9,35.6
Syria,23.8,3.5,15.0,25.6,18.0,6.4
Paraguay,22.8,8.4,16.6,22.7,19.0,47.9
Iran,22.7,7.7,16.2,19.9,15.1,32.0
Nepal,22.7,3.2,14.2,23.5,17.4,30.6
Madagascar,22.2,6.6,15.4,23.4,15.4,14.8
Bangladesh,21.2,2.4,13.0,25.6,15.3,38.9
Egypt,19.6,3.9,12.8,20.1,17.6,22.7
Afghanistan,19.1,2.0,11.6,16.6,13.2,35.7
India,19.0,4.7,12.8,21.9,15.2,83.8
Pakistan,17.7,3.1,11.3,17.1,14.0,33.6
Libya,17.2,3.8,11.3,20.9,11.6,55.9
""".strip().splitlines()

NAME_ALIASES = {
    "United States": "United States of America",
    "Czech Republic": "Czechia",
    "Hong Kong (China)": "Hong Kong",
    "Democratic Republic of the Congo": "Dem. Rep. Congo",
    "Ivory Coast": "Côte d'Ivoire",
    "Bosnia And Herzegovina": "Bosnia and Herzegovina",
    "Trinidad And Tobago": "Trinidad and Tobago",
}

NE_NAME_TO_COL = {
    "United States of America": "United States of America",
    "South Korea": "South Korea",
    "Dem. Rep. Congo": "Dem. Rep. Congo",
    "Dominican Rep.": "Dominican Republic",
    "Bosnia and Herz.": "Bosnia and Herzegovina",
    "Czechia": "Czechia",
    "Macedonia": "North Macedonia",
    "Taiwan": "Taiwan",
    "Palestine": "Palestine",
    "Russia": "Russia",
    "Turkey": "Turkey",
    "Tanzania": "Tanzania",
    "United Kingdom": "United Kingdom",
    "Côte d'Ivoire": "Côte d'Ivoire",
}


def parse_col() -> dict[str, dict]:
    out: dict[str, dict] = {}
    for line in COL_ROWS:
        parts = line.split(",")
        name = NAME_ALIASES.get(parts[0], parts[0])
        col, rent, _colrent, _groc, rest, lpp = map(float, parts[1:])
        vacation = round(0.55 * rent + 0.45 * rest, 1)
        out[name] = {
            "costOfLiving": col,
            "rent": rent,
            "restaurant": rest,
            "vacationCost": vacation,
            "purchasingPower": lpp,
            "colSource": "Numbeo Cost of Living Index by Country, 2025 mid-year (NYC=100)",
        }
    return out


def parse_homicide(path: Path) -> dict[str, dict]:
    homicide: dict[str, dict] = {}
    with path.open(newline="") as f:
        reader = csv.DictReader(f)
        assert reader.fieldnames is not None
        valcol = next(c for c in reader.fieldnames if c.startswith("value"))
        for row in reader:
            code = (row.get("code") or "").strip()
            year_s = (row.get("year") or "").strip()
            if not code or code.startswith("OWID") or not year_s:
                continue
            try:
                year = int(year_s)
                val = float(row[valcol])
            except (TypeError, ValueError):
                continue
            prev = homicide.get(code)
            if prev is None or year > prev["year"]:
                homicide[code] = {
                    "entity": row["entity"],
                    "homicideRate": round(val, 2),
                    "year": year,
                    "source": "UNODC via Our World in Data (intentional homicide per 100k)",
                }
    return homicide


def find_col(col_by_name: dict[str, dict], props: dict) -> dict | None:
    name = props.get("NAME") or props.get("ADMIN") or ""
    for key in (
        name,
        NE_NAME_TO_COL.get(name, ""),
        props.get("NAME_LONG") or "",
        props.get("ADMIN") or "",
        props.get("FORMAL_EN") or "",
    ):
        if key and key in col_by_name:
            return col_by_name[key]
    return None


def build_provinces() -> dict[str, dict]:
    province_metrics: dict[str, dict] = {}

    us_violent = {
        "AL": 417.22, "AK": 733.60, "AZ": 433.76, "AR": 623.30, "CA": 506.94, "CO": 485.20,
        "CT": 183.60, "DE": 394.05, "DC": 1141.53, "FL": 292.70, "GA": 367.01, "HI": 254.20,
        "ID": 241.10, "IL": 425.90, "IN": 357.80, "IA": 287.00, "KS": 468.61, "KY": 220.50,
        "LA": 562.07, "ME": 108.60, "MD": 440.26, "MA": 308.80, "MI": 460.77, "MN": 280.60,
        "MS": 210.40, "MO": 470.99, "MT": 448.69, "NE": 280.40, "NV": 433.71, "NH": 125.60,
        "NJ": 202.90, "NM": 746.90, "NY": 391.13, "NC": 393.48, "ND": 231.50, "OH": 293.60,
        "OK": 418.22, "OR": 343.30, "PA": 279.00, "RI": 230.80, "SC": 477.09, "SD": 352.17,
        "TN": 636.47, "TX": 407.27, "UT": 241.80, "VT": 173.40, "VA": 234.70, "WA": 359.30,
        "WV": 278.00, "WI": 297.10, "WY": 234.20,
    }
    us_col_usavg = {
        "AL": 88.0, "AK": 124.4, "AZ": 107.2, "AR": 89.0, "CA": 134.5, "CO": 105.5,
        "CT": 113.0, "DE": 102.6, "DC": 146.8, "FL": 102.8, "GA": 91.0, "HI": 179.0,
        "ID": 104.8, "IL": 94.5, "IN": 91.5, "IA": 89.7, "KS": 87.0, "KY": 93.0,
        "LA": 92.5, "ME": 111.5, "MD": 119.5, "MA": 131.6, "MI": 92.8, "MN": 97.2,
        "MS": 85.3, "MO": 88.4, "MT": 103.7, "NE": 90.1, "NV": 101.3, "NH": 115.0,
        "NJ": 114.1, "NM": 94.2, "NY": 125.1, "NC": 96.1, "ND": 96.0, "OH": 94.0,
        "OK": 86.0, "OR": 115.1, "PA": 99.0, "RI": 110.5, "SC": 96.5, "SD": 93.8,
        "TN": 90.4, "TX": 93.0, "UT": 101.5, "VT": 114.9, "VA": 103.1, "WA": 118.7,
        "WV": 90.5, "WI": 95.4, "WY": 92.8,
    }
    us_names = {
        "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California",
        "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "DC": "District of Columbia",
        "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois",
        "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana",
        "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
        "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
        "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
        "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon",
        "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota",
        "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia",
        "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
    }
    us_vac_mult = {k: 1.0 for k in us_names}
    for k in ["HI", "FL", "CA", "NY", "NV", "AK", "DC", "MA", "WA", "CO"]:
        us_vac_mult[k] = 1.15
    for k in ["MS", "OK", "KS", "AR", "AL", "WV", "IA"]:
        us_vac_mult[k] = 0.92
    us_col_national = 64.8
    for code, name in us_names.items():
        col = round(us_col_usavg[code] * us_col_national / 100, 1)
        vac = round(col * us_vac_mult[code] * 0.95, 1)
        province_metrics[f"US-{code}"] = {
            "id": f"US-{code}",
            "iso3166_2": f"US-{code}",
            "countryId": "USA",
            "name": name,
            "level": "province",
            "costOfLiving": col,
            "vacationCost": vac,
            "violentCrime": us_violent[code],
            "violentCrimeUnit": "violent crimes per 100k",
            "violentCrimeYear": 2023,
            "violentCrimeNote": "FBI UCR estimated violent crime rate (murder, rape, robbery, aggravated assault).",
            "violentCrimeSource": "FBI UCR 2023 estimated state rates",
            "colSource": "Derived from MERIC 2023 state COL (US avg=100), scaled to Numbeo US country index",
            "vacationSource": "Modeled from state COL with tourism destination adjustment",
        }

    ca_violent = {
        "NL": 1838.5, "PE": 1477.1, "NS": 1561.9, "NB": 1815.5, "QC": 1472.2, "ON": 1077.8,
        "MB": 2340.7, "SK": 2581.5, "AB": 1540.7, "BC": 1530.8, "YT": 4556.9, "NT": 11630.0, "NU": 14702.4,
    }
    ca_col_rel = {
        "NL": 0.92, "PE": 0.95, "NS": 0.97, "NB": 0.93, "QC": 0.90, "ON": 1.08, "MB": 0.94,
        "SK": 0.95, "AB": 1.00, "BC": 1.12, "YT": 1.15, "NT": 1.25, "NU": 1.35,
    }
    ca_names = {
        "NL": "Newfoundland and Labrador", "PE": "Prince Edward Island", "NS": "Nova Scotia",
        "NB": "New Brunswick", "QC": "Quebec", "ON": "Ontario", "MB": "Manitoba",
        "SK": "Saskatchewan", "AB": "Alberta", "BC": "British Columbia", "YT": "Yukon",
        "NT": "Northwest Territories", "NU": "Nunavut",
    }
    ca_col = 60.7
    for code, name in ca_names.items():
        col = round(ca_col * ca_col_rel[code], 1)
        vac = round(col * (1.1 if code in ("BC", "ON", "YT") else 0.98), 1)
        province_metrics[f"CA-{code}"] = {
            "id": f"CA-{code}",
            "iso3166_2": f"CA-{code}",
            "countryId": "CAN",
            "name": name,
            "level": "province",
            "costOfLiving": col,
            "vacationCost": vac,
            "violentCrime": ca_violent[code],
            "violentCrimeUnit": "violent crimes per 100k",
            "violentCrimeYear": 2025,
            "violentCrimeNote": "Statistics Canada police-reported violent crime rate.",
            "violentCrimeSource": "Statistics Canada table 35-10-0177-01 (2025)",
            "colSource": "Scaled from Numbeo Canada index using provincial price-level differentials",
            "vacationSource": "Modeled from provincial COL with destination adjustment",
        }

    au_violent = {
        "NSW": 380, "VIC": 420, "QLD": 450, "SA": 510, "WA": 520, "TAS": 390, "NT": 2100, "ACT": 310,
    }
    au_col_rel = {
        "NSW": 1.08, "VIC": 1.05, "QLD": 0.97, "SA": 0.94, "WA": 0.98, "TAS": 0.92, "NT": 1.10, "ACT": 1.06,
    }
    au_names = {
        "NSW": "New South Wales", "VIC": "Victoria", "QLD": "Queensland", "SA": "South Australia",
        "WA": "Western Australia", "TAS": "Tasmania", "NT": "Northern Territory",
        "ACT": "Australian Capital Territory",
    }
    au_col = 63.0
    for code, name in au_names.items():
        col = round(au_col * au_col_rel[code], 1)
        vac = round(col * (1.12 if code in ("QLD", "NSW", "NT") else 1.0), 1)
        province_metrics[f"AU-{code}"] = {
            "id": f"AU-{code}",
            "iso3166_2": f"AU-{code}",
            "countryId": "AUS",
            "name": name,
            "level": "province",
            "costOfLiving": col,
            "vacationCost": vac,
            "violentCrime": au_violent[code],
            "violentCrimeUnit": "violent crimes per 100k",
            "violentCrimeYear": 2023,
            "violentCrimeNote": "Approximate recorded violent offences per 100k from ABS/state recorded crime publications.",
            "violentCrimeSource": "ABS / state recorded crime (approx. 2023)",
            "colSource": "Scaled from Numbeo Australia index using state price differentials",
            "vacationSource": "Modeled from state COL with destination adjustment",
        }

    mx_homicide = {
        "AGU": 3.5, "BCN": 35.0, "BCS": 5.2, "CAM": 8.1, "CHP": 12.0, "CHH": 45.0, "CMX": 8.5,
        "COA": 18.0, "COL": 40.0, "DUR": 15.0, "GUA": 20.0, "GRO": 45.0, "HID": 6.0, "JAL": 25.0,
        "MEX": 12.0, "MIC": 55.0, "MOR": 30.0, "NAY": 22.0, "NLE": 10.0, "OAX": 18.0, "PUE": 10.0,
        "QUE": 5.0, "ROO": 25.0, "SLP": 12.0, "SIN": 50.0, "SON": 30.0, "TAB": 20.0, "TAM": 18.0,
        "TLA": 8.0, "VER": 15.0, "YUC": 2.5, "ZAC": 35.0,
    }
    mx_names = {
        "AGU": "Aguascalientes", "BCN": "Baja California", "BCS": "Baja California Sur",
        "CAM": "Campeche", "CHP": "Chiapas", "CHH": "Chihuahua", "CMX": "Ciudad de México",
        "COA": "Coahuila", "COL": "Colima", "DUR": "Durango", "GUA": "Guanajuato", "GRO": "Guerrero",
        "HID": "Hidalgo", "JAL": "Jalisco", "MEX": "México", "MIC": "Michoacán", "MOR": "Morelos",
        "NAY": "Nayarit", "NLE": "Nuevo León", "OAX": "Oaxaca", "PUE": "Puebla", "QUE": "Querétaro",
        "ROO": "Quintana Roo", "SLP": "San Luis Potosí", "SIN": "Sinaloa", "SON": "Sonora",
        "TAB": "Tabasco", "TAM": "Tamaulipas", "TLA": "Tlaxcala", "VER": "Veracruz", "YUC": "Yucatán",
        "ZAC": "Zacatecas",
    }
    mx_col_rel = {k: 0.95 for k in mx_names}
    mx_col_rel.update(
        {
            "CMX": 1.25, "JAL": 1.05, "NLE": 1.10, "ROO": 1.20, "BCN": 1.08, "QUE": 1.05,
            "MEX": 1.00, "YUC": 0.98,
        }
    )
    mx_col = 37.6
    for code, name in mx_names.items():
        col = round(mx_col * mx_col_rel.get(code, 0.95), 1)
        vac = round(col * (1.25 if code in ("ROO", "BCN", "JAL", "CMX", "YUC") else 1.0), 1)
        province_metrics[f"MX-{code}"] = {
            "id": f"MX-{code}",
            "iso3166_2": f"MX-{code}",
            "countryId": "MEX",
            "name": name,
            "level": "province",
            "costOfLiving": col,
            "vacationCost": vac,
            "violentCrime": mx_homicide[code],
            "violentCrimeUnit": "homicides per 100k",
            "violentCrimeYear": 2023,
            "violentCrimeNote": "State intentional homicide rate used as violent-crime proxy (rounded published rates).",
            "violentCrimeSource": "SESNSP / INEGI homicide rates (approx. 2023)",
            "colSource": "Scaled from Numbeo Mexico index using state price differentials",
            "vacationSource": "Modeled from state COL with tourism destination adjustment",
        }

    br_homicide = {
        "AC": 35, "AL": 40, "AP": 30, "AM": 25, "BA": 35, "CE": 35, "DF": 15, "ES": 30, "GO": 25,
        "MA": 30, "MT": 30, "MS": 20, "MG": 15, "PA": 40, "PB": 30, "PR": 18, "PE": 35, "PI": 20,
        "RJ": 25, "RN": 30, "RS": 15, "RO": 30, "RR": 25, "SC": 10, "SP": 8, "SE": 30, "TO": 25,
    }
    br_names = {
        "AC": "Acre", "AL": "Alagoas", "AP": "Amapá", "AM": "Amazonas", "BA": "Bahia", "CE": "Ceará",
        "DF": "Distrito Federal", "ES": "Espírito Santo", "GO": "Goiás", "MA": "Maranhão",
        "MT": "Mato Grosso", "MS": "Mato Grosso do Sul", "MG": "Minas Gerais", "PA": "Pará",
        "PB": "Paraíba", "PR": "Paraná", "PE": "Pernambuco", "PI": "Piauí", "RJ": "Rio de Janeiro",
        "RN": "Rio Grande do Norte", "RS": "Rio Grande do Sul", "RO": "Rondônia", "RR": "Roraima",
        "SC": "Santa Catarina", "SP": "São Paulo", "SE": "Sergipe", "TO": "Tocantins",
    }
    br_col_rel = {k: 0.95 for k in br_names}
    br_col_rel.update(
        {
            "SP": 1.20, "RJ": 1.15, "DF": 1.18, "SC": 1.05, "RS": 1.02, "PR": 1.00,
            "MG": 0.98, "BA": 0.90, "AM": 1.05,
        }
    )
    br_col = 28.6
    for code, name in br_names.items():
        col = round(br_col * br_col_rel.get(code, 0.95), 1)
        vac = round(col * (1.2 if code in ("RJ", "SP", "BA", "AM", "SC") else 1.0), 1)
        province_metrics[f"BR-{code}"] = {
            "id": f"BR-{code}",
            "iso3166_2": f"BR-{code}",
            "countryId": "BRA",
            "name": name,
            "level": "province",
            "costOfLiving": col,
            "vacationCost": vac,
            "violentCrime": br_homicide[code],
            "violentCrimeUnit": "homicides per 100k",
            "violentCrimeYear": 2023,
            "violentCrimeNote": "State homicide rate used as violent-crime proxy (rounded published rates).",
            "violentCrimeSource": "FBSP / IPEA homicide rates (approx. 2023)",
            "colSource": "Scaled from Numbeo Brazil index using state price differentials",
            "vacationSource": "Modeled from state COL with destination adjustment",
        }

    return province_metrics


def simplify_geom(geom, tolerance: float):
    if not geom.is_valid:
        geom = geom.buffer(0)
    return simplify(geom, tolerance=tolerance, preserve_topology=True)


def main() -> None:
    col_by_name = parse_col()
    homicide = parse_homicide(Path("/tmp/homicide.csv"))
    print(f"COL countries: {len(col_by_name)}, homicide codes: {len(homicide)}")

    with Path("/tmp/ne_110m_countries.geojson").open() as f:
        countries = json.load(f)

    country_metrics: dict[str, dict] = {}
    country_features = []
    for feat in countries["features"]:
        props = feat["properties"]
        name = props.get("NAME") or props.get("ADMIN") or ""
        iso3 = props.get("ADM0_A3") or props.get("ISO_A3")
        iso2 = props.get("ISO_A2")
        if iso3 in ("ATA", "-99") or name == "Antarctica":
            continue

        geom = simplify_geom(shape(feat["geometry"]), 0.05)
        col = find_col(col_by_name, props)
        hom = homicide.get(iso3) if iso3 else None
        if not hom:
            for h in homicide.values():
                if h["entity"] in {name, props.get("NAME_LONG"), props.get("ADMIN")}:
                    hom = h
                    break

        metrics: dict = {
            "id": iso3,
            "iso2": iso2,
            "name": name,
            "level": "country",
            "hasProvinces": False,
        }
        if col:
            metrics.update(col)
        if hom:
            metrics["violentCrime"] = hom["homicideRate"]
            metrics["violentCrimeUnit"] = "homicides per 100k"
            metrics["violentCrimeYear"] = hom["year"]
            metrics["violentCrimeNote"] = (
                "Country level uses intentional homicide rate (UNODC), "
                "a comparable violent-crime proxy across nations."
            )
            metrics["violentCrimeSource"] = hom["source"]

        country_metrics[iso3] = metrics
        country_features.append(
            {
                "type": "Feature",
                "properties": {"id": iso3, "name": name, "iso2": iso2},
                "geometry": mapping(geom),
            }
        )

    province_metrics = build_provinces()
    for cid in ("USA", "CAN", "AUS", "MEX", "BRA"):
        if cid in country_metrics:
            country_metrics[cid]["hasProvinces"] = True

    with Path("/tmp/ne_10m_admin1.geojson").open() as f:
        admin1 = json.load(f)

    target_countries = {
        "United States of America": "USA",
        "Canada": "CAN",
        "Australia": "AUS",
        "Mexico": "MEX",
        "Brazil": "BRA",
    }
    specials = {
        ("Mexico", "Distrito Federal"): "MX-CMX",
        ("Mexico", "Mexico"): "MX-MEX",
        ("Mexico", "México"): "MX-MEX",
        ("Mexico", "Ciudad de México"): "MX-CMX",
        ("Mexico", "Federal District"): "MX-CMX",
        ("Brazil", "Federal District"): "BR-DF",
        ("United States of America", "District of Columbia"): "US-DC",
    }
    skip = {("Australia", "Jervis Bay Territory")}

    admin_features = []
    unmatched = []
    for feat in admin1["features"]:
        props = feat["properties"]
        admin = props.get("admin")
        if admin not in target_countries:
            continue
        country_id = target_countries[admin]
        iso = props.get("iso_3166_2") or ""
        postal = (props.get("postal") or "").upper()
        name = props.get("name") or props.get("name_en") or ""
        if (admin, name) in skip:
            continue

        candidates = []
        if iso and "~" not in iso and "-" in iso:
            candidates.append(iso)
        if postal:
            prefix = {"USA": "US", "CAN": "CA", "AUS": "AU", "MEX": "MX", "BRA": "BR"}[country_id]
            candidates.append(f"{prefix}-{postal}")

        mid = next((c for c in candidates if c in province_metrics), None)
        if not mid:
            for pid, pm in province_metrics.items():
                if pm["countryId"] == country_id and pm["name"].lower() == name.lower():
                    mid = pid
                    break
        if not mid:
            mid = specials.get((admin, name))
        if not mid:
            unmatched.append((admin, name, iso, postal))
            continue

        geom = simplify_geom(shape(feat["geometry"]), 0.02)
        admin_features.append(
            {
                "type": "Feature",
                "properties": {
                    "id": mid,
                    "name": province_metrics[mid]["name"],
                    "countryId": country_id,
                },
                "geometry": mapping(geom),
            }
        )

    print(f"countries: {len(country_features)}")
    print(f"with COL: {sum(1 for m in country_metrics.values() if 'costOfLiving' in m)}")
    print(f"with crime: {sum(1 for m in country_metrics.values() if 'violentCrime' in m)}")
    print(f"admin matched: {len(admin_features)} unmatched: {len(unmatched)}")
    if unmatched:
        print("unmatched sample:", unmatched[:25])

    (PUBLIC / "countries.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": country_features}, separators=(",", ":"))
    )
    (PUBLIC / "provinces.geojson").write_text(
        json.dumps({"type": "FeatureCollection", "features": admin_features}, separators=(",", ":"))
    )

    meta = {
        "title": "Cost & Crime Atlas",
        "updated": "2026-11-28",
        "metrics": {
            "composite": {
                "label": "Composite",
                "unit": "score 0–100",
                "higherMeans": "cheaper, safer, and lower state violence",
                "description": (
                    "Equal-weight score from cost of living, violent crime, and the Political Terror Scale. "
                    "Higher is better. Vacation cost is not part of the score."
                ),
            },
            "costOfLiving": {
                "label": "Cost of living",
                "unit": "index (NYC = 100)",
                "higherMeans": "more expensive",
                "description": (
                    "Everyday goods and services. Country values from Numbeo 2025 mid-year; "
                    "province values are scaled national indices with regional differentials."
                ),
            },
            "vacationCost": {
                "label": "Vacation cost",
                "unit": "index (NYC = 100)",
                "higherMeans": "more expensive",
                "description": (
                    "Traveler cost proxy from lodging/rent pressure and restaurant prices, "
                    "with tourism-destination adjustments at province level."
                ),
            },
            "violentCrime": {
                "label": "Violent crime",
                "unit": "per 100k people",
                "higherMeans": "more crime",
                "description": (
                    "Country level: intentional homicide (UNODC). Province level: FBI/StatCan-style "
                    "violent crime rates where available, else homicide — see each region for unit/source."
                ),
            },
            "politicalTerror": {
                "label": "State violence",
                "unit": "PTS 1–5",
                "higherMeans": "more state violence",
                "description": (
                    "Political Terror Scale: state killings, torture, disappearances, and political "
                    "imprisonment. Country scores, including in province views. This is reported "
                    "state violence, not street crime."
                ),
            },
        },
        "coverage": {
            "countries": len(country_metrics),
            "provinces": len(province_metrics),
            "provinceCountries": ["United States", "Canada", "Australia", "Mexico", "Brazil"],
        },
    }
    (DATA / "meta.json").write_text(json.dumps(meta, indent=2))
    (DATA / "countries.json").write_text(json.dumps(country_metrics, separators=(",", ":")))
    (DATA / "provinces.json").write_text(json.dumps(province_metrics, separators=(",", ":")))
    import sys

    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from merge_pts import main as merge_pts

    merge_pts()
    print(
        "sizes",
        (PUBLIC / "countries.geojson").stat().st_size,
        (PUBLIC / "provinces.geojson").stat().st_size,
        "provinces",
        len(province_metrics),
    )


if __name__ == "__main__":
    main()
