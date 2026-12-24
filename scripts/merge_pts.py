#!/usr/bin/env python3
"""Attach Political Terror Scale scores to country and province metrics."""
from __future__ import annotations

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data"
CSV_PATH = Path(__file__).resolve().parent / "data" / "PTS-2026.csv"

# PTS World Bank-style codes that differ from Natural Earth / atlas IDs.
PTS_TO_ATLAS = {
    "ADO": "AND",
    "KSV": "KOS",
    "ROM": "ROU",
    "TMP": "TLS",
    "WBG": "PSX",
    "ZAR": "COD",
    "SSD": "SDS",
    "ESH": "SAH",
}

SOURCE_LABEL = {
    "PTS_A": "Amnesty International reports",
    "PTS_H": "Human Rights Watch reports",
    "PTS_S": "U.S. State Department reports",
}

PTS_NOTE = (
    "Political Terror Scale: state killings, torture, disappearances, and political "
    "imprisonment, scored 1 (low) to 5 (high). This is not street crime or terrorism "
    "by non-state groups."
)


def parse_score(value: str | None) -> int | None:
    if value is None:
        return None
    text = value.strip()
    if text in ("", "NA"):
        return None
    try:
        number = float(text)
    except ValueError:
        return None
    if 1 <= number <= 5:
        return int(number)
    return None


def atlas_id(pts_code: str) -> str | None:
    if not pts_code or pts_code == "NA":
        return None
    return PTS_TO_ATLAS.get(pts_code, pts_code)


def latest_score(rows: list[dict[str, str]]) -> dict | None:
    years = sorted({int(row["Year"]) for row in rows}, reverse=True)
    for year in years:
        year_rows = [row for row in rows if int(row["Year"]) == year]
        if not year_rows:
            continue
        row = year_rows[0]
        for key in ("PTS_A", "PTS_H", "PTS_S"):
            score = parse_score(row.get(key))
            if score is None:
                continue
            return {
                "politicalTerror": score,
                "politicalTerrorYear": year,
                "politicalTerrorSource": (
                    f"Political Terror Scale {year}, coded from {SOURCE_LABEL[key]} "
                    "(Gibney, Haschke, Arnon, Pisanò, Barrett, Park, and Barnes)"
                ),
                "politicalTerrorNote": PTS_NOTE,
            }
    return None


def load_pts() -> dict[str, dict]:
    by_id: dict[str, list[dict[str, str]]] = {}
    with CSV_PATH.open(newline="", encoding="latin-1") as handle:
        for row in csv.DictReader(handle):
            mapped = atlas_id(row.get("WordBank_Code_A", ""))
            if not mapped:
                continue
            by_id.setdefault(mapped, []).append(row)
    scores: dict[str, dict] = {}
    for country_id, rows in by_id.items():
        picked = latest_score(rows)
        if picked:
            scores[country_id] = picked
    return scores


def apply_scores(metrics: dict[str, dict], scores: dict[str, dict], country_id_key: str | None) -> int:
    attached = 0
    for region in metrics.values():
        country_id = region["id"] if country_id_key is None else region.get(country_id_key)
        payload = scores.get(country_id) if country_id else None
        for key in (
            "politicalTerror",
            "politicalTerrorYear",
            "politicalTerrorSource",
            "politicalTerrorNote",
        ):
            region.pop(key, None)
        if not payload:
            continue
        region.update(payload)
        if country_id_key is not None:
            region["politicalTerrorNote"] = (
                PTS_NOTE + " Province and state views use the country score."
            )
        attached += 1
    return attached


def main() -> None:
    if not CSV_PATH.exists():
        raise SystemExit(f"Missing PTS file: {CSV_PATH}")
    scores = load_pts()
    countries = json.loads((DATA / "countries.json").read_text())
    provinces = json.loads((DATA / "provinces.json").read_text())
    country_n = apply_scores(countries, scores, None)
    province_n = apply_scores(provinces, scores, "countryId")
    (DATA / "countries.json").write_text(json.dumps(countries, separators=(",", ":")))
    (DATA / "provinces.json").write_text(json.dumps(provinces, separators=(",", ":")))
    missing = sorted(cid for cid in countries if cid not in scores)
    print(f"PTS attached to {country_n} countries and {province_n} provinces")
    print(f"countries without PTS: {', '.join(missing) if missing else 'none'}")


if __name__ == "__main__":
    main()
