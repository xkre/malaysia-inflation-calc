"""Generate Core CPI, Urban/Rural Strata, Low-Income, and Simple Monthly CPI datasets."""

from __future__ import annotations

import csv
import json
from collections import defaultdict
from pathlib import Path
from statistics import mean
from typing import Any

ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT_DIR / "src" / "raw_data"
DATA_DIR = ROOT_DIR / "src" / "assets" / "data"
MONTHLY_DIR = DATA_DIR / "monthly"

# Map DOSM 2D division codes to frontend InflationType / CPIData field keys
DIV_TO_FIELD: list[tuple[str, str]] = [
    ("overall", "total"),
    ("01", "food"),
    ("02", "alcoholTobacco"),
    ("03", "clothing"),
    ("04", "housing"),
    ("05", "furnishing"),
    ("06", "health"),
    ("07", "transport"),
    ("08", "communication"),
    ("09", "recreative"),
    ("10", "education"),
    ("11", "restaurantHotels"),
    ("12", "insurance"),
    ("13", "misc"),
]


def load_2d_csv(filename: str) -> dict[str, dict[str, float]]:
    """Read a DOSM 2D long-format CSV into {division: {'YYYY-MM': float}}."""
    series: dict[str, dict[str, float]] = defaultdict(dict)
    with (RAW_DIR / filename).open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            raw_val = row["index"].strip()
            if raw_val == "":
                continue
            ym = row["date"].strip()[:7]
            series[row["division"].strip()][ym] = float(raw_val)
    return dict(series)


def load_strata_csv(filename: str) -> dict[str, dict[str, dict[str, float]]]:
    """Read cpi_2d_strata.csv into {strata: {division: {'YYYY-MM': float}}}."""
    out: dict[str, dict[str, dict[str, float]]] = defaultdict(lambda: defaultdict(dict))
    with (RAW_DIR / filename).open("r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            raw_val = row["index"].strip()
            if raw_val == "":
                continue
            ym = row["date"].strip()[:7]
            out[row["strata"].strip()][row["division"].strip()][ym] = float(raw_val)
    return {st: dict(divs) for st, divs in out.items()}


def build_monthly_tuple(
    values_by_ym: dict[str, float],
    all_dates: list[str],
    date_to_idx: dict[str, int],
    label: str,
) -> list[Any]:
    """Convert {'YYYY-MM': float} into [startIdx, values] asserting zero internal gaps."""
    sorted_yms = sorted(values_by_ym.keys())
    if not sorted_yms:
        raise ValueError(f"Series {label} has no non-null monthly values")

    start_idx = date_to_idx[sorted_yms[0]]
    end_idx = date_to_idx[sorted_yms[-1]]
    expected_len = end_idx - start_idx + 1
    if len(sorted_yms) != expected_len:
        missing = [
            all_dates[i]
            for i in range(start_idx, end_idx + 1)
            if all_dates[i] not in values_by_ym
        ]
        raise ValueError(f"Series {label} has internal month gaps: {missing}")

    values = [values_by_ym[all_dates[i]] for i in range(start_idx, end_idx + 1)]
    return [start_idx, values]


def compute_annual_averages(values_by_ym: dict[str, float]) -> dict[int, float]:
    """Compute annual mean indices rounded to 2 decimal places."""
    by_year: dict[int, list[float]] = defaultdict(list)
    for ym, val in values_by_ym.items():
        by_year[int(ym[:4])].append(val)
    return {yr: round(mean(vals), 2) for yr, vals in sorted(by_year.items())}


def format_cpi_dataset_ts(name: str, by_div: dict[str, dict[str, float]]) -> str:
    """Format a CPIDataset TypeScript export from {division: {'YYYY-MM': float}}."""
    ann_by_field = {
        field: compute_annual_averages(by_div[div])
        for div, field in DIV_TO_FIELD
        if div in by_div
    }
    years = sorted({yr for m in ann_by_field.values() for yr in m.keys()})

    lines = [f"export const {name}: CPIDataset = {{"]
    for yr in years:
        lines.append(f"  {yr}: {{")
        for _, field in DIV_TO_FIELD:
            val = ann_by_field.get(field, {}).get(yr)
            if val is not None:
                lines.append(f"    {field}: {val},")
        lines.append("  },")
    lines.append("}")
    return "\n".join(lines)


def main() -> None:
    nat_2d = load_2d_csv("cpi_2d.csv")
    core_2d = load_2d_csv("cpi_2d_core.csv")
    strata_2d = load_strata_csv("cpi_2d_strata.csv")
    lowinc_2d = load_2d_csv("cpi_2d_lowincome.csv")

    assert "urban" in strata_2d and "rural" in strata_2d, "Missing urban/rural in cpi_2d_strata.csv"
    assert "overall" in core_2d, "Missing overall in cpi_2d_core.csv"

    # Build master monthly date timeline from national 2D (1980-01 .. latest)
    all_dates = sorted({ym for vals in nat_2d.values() for ym in vals.keys()})
    date_to_idx = {ym: idx for idx, ym in enumerate(all_dates)}
    min_month = all_dates[0]
    latest_month = all_dates[-1]
    ytd_year = int(latest_month[:4])
    ytd_months = sum(1 for ym in all_dates if ym.startswith(f"{ytd_year}-"))

    # 1. Generate src/assets/data/cpiCore.ts (Overall Core CPI annual averages, isolated from Headline)
    core_annual = compute_annual_averages(core_2d["overall"])
    core_lines = [
        "// Generated by scripts/generate_simple_extended_cpi.py from src/raw_data/cpi_2d_core.csv",
        "// Overall Core CPI annual averages (2010 = 100). Kept isolated from Headline cpiMalaysia.ts.",
        "export const cpiCore: MiscDataset = {",
    ]
    for yr, val in core_annual.items():
        core_lines.append(f"  {yr}: {val},")
    core_lines.append("}")
    core_ts_path = DATA_DIR / "cpiCore.ts"
    core_ts_path.write_text("\n".join(core_lines) + "\n", encoding="utf-8")
    print(f"Wrote {core_ts_path.relative_to(ROOT_DIR)} ({core_ts_path.stat().st_size:,} bytes)")

    # 2. Generate src/assets/data/cpiDemographic.ts (Urban, Rural, Low-Income annual averages)
    demo_header = (
        "// Generated by scripts/generate_simple_extended_cpi.py from\n"
        "// src/raw_data/cpi_2d_strata.csv and src/raw_data/cpi_2d_lowincome.csv (2010 = 100).\n\n"
    )
    demo_body = "\n\n".join([
        format_cpi_dataset_ts("cpiUrban", strata_2d["urban"]),
        format_cpi_dataset_ts("cpiRural", strata_2d["rural"]),
        format_cpi_dataset_ts("cpiLowIncome", lowinc_2d),
    ])
    demo_ts_path = DATA_DIR / "cpiDemographic.ts"
    demo_ts_path.write_text(demo_header + demo_body + "\n", encoding="utf-8")
    print(f"Wrote {demo_ts_path.relative_to(ROOT_DIR)} ({demo_ts_path.stat().st_size:,} bytes)")

    # 3. Generate lazy-loaded src/assets/data/monthly/cpiSimpleMonthly.json
    def pack_group(src: dict[str, dict[str, float]], group_label: str) -> dict[str, list[Any]]:
        packed: dict[str, list[Any]] = {}
        for div, field in DIV_TO_FIELD:
            if div in src:
                packed[field] = build_monthly_tuple(
                    src[div], all_dates, date_to_idx, f"{group_label}.{field}"
                )
        return packed

    malaysia_monthly = pack_group(nat_2d, "malaysia")
    malaysia_monthly["core"] = build_monthly_tuple(
        core_2d["overall"], all_dates, date_to_idx, "malaysia.core"
    )

    monthly_payload = {
        "meta": {
            "minMonth": min_month,
            "maxMonth": latest_month,
            "ytdYear": ytd_year,
            "ytdMonths": ytd_months,
            "dates": all_dates,
        },
        "malaysia": malaysia_monthly,
        "urban": pack_group(strata_2d["urban"], "urban"),
        "rural": pack_group(strata_2d["rural"], "rural"),
        "lowIncome": pack_group(lowinc_2d, "lowIncome"),
    }

    MONTHLY_DIR.mkdir(parents=True, exist_ok=True)
    monthly_json_path = MONTHLY_DIR / "cpiSimpleMonthly.json"
    with monthly_json_path.open("w", encoding="utf-8") as f:
        json.dump(monthly_payload, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Wrote {monthly_json_path.relative_to(ROOT_DIR)} ({monthly_json_path.stat().st_size:,} bytes)")

    # Spot-check verification
    print(f"\nTimeline: {len(all_dates)} months ({min_month} .. {latest_month}), YTD={ytd_year} ({ytd_months}m)")
    print(f"  Overall   1980-01={nat_2d['overall']['1980-01']} | {latest_month}={nat_2d['overall'][latest_month]}")
    print(f"  Core      2018-01={core_2d['overall']['2018-01']} | {latest_month}={core_2d['overall'][latest_month]} | 2025 avg={core_annual[2025]} | 2026 YTD={core_annual[2026]}")
    print(f"  Urban     2010-01={strata_2d['urban']['overall']['2010-01']} | {latest_month}={strata_2d['urban']['overall'][latest_month]}")
    print(f"  Rural     2010-01={strata_2d['rural']['overall']['2010-01']} | {latest_month}={strata_2d['rural']['overall'][latest_month]}")
    print(f"  LowIncome 2010-01={lowinc_2d['overall']['2010-01']} | {latest_month}={lowinc_2d['overall'][latest_month]}")


if __name__ == "__main__":
    main()
