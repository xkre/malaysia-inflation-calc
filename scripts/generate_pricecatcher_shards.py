"""
Generate pre-aggregated monthly PriceCatcher shards for Malaysia Inflation Calculator.

Downloads official KPDN / OpenDOSM PriceCatcher Parquet partitions and lookup CSVs
from https://storage.data.gov.my/pricecatcher/, collapses daily transactions into
monthly average prices (in integer sen), and emits:

  public/data/pricecatcher/
    ├── meta.json                       # Date timeline, counts, generation timestamp
    ├── lookup_item.json                # Cleaned items + EN search keywords
    ├── lookup_premise.json             # Cleaned premises + active bounds & district slug
    └── districts/<state>--<district>.json.gz  # Pre-gzipped 60-month premise shards

Can be run offline locally OR inside a scheduled GitHub Actions workflow.
Requires: pyarrow, pandas (pip install pyarrow pandas)
"""

from __future__ import annotations

import argparse
import csv
import datetime as dt
import gzip
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from statistics import median

BASE_URL = "https://storage.data.gov.my/pricecatcher"
EAST_MALAYSIA_SLUGS = {"sabah", "sarawak", "w-p-labuan"}
PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CACHE_DIR = PROJECT_ROOT / "src" / "raw_data" / "pricecatcher_cache"
DEFAULT_OUT_DIR = PROJECT_ROOT / "public" / "data" / "pricecatcher"

# Acronyms / tokens to keep uppercase when title-casing BM ALL-CAPS names
KEEP_UPPER = {
    "UHT", "KG", "ML", "RM", "KFC", "MCO", "SST", "BHP", "PETRONAS", "SHELL",
    "TMG", "NSK", "AEON", "TF", "KK", "99", "MYDIN", "CS", "DIY", "OK", "BBQ",
    "MSG", "DHA", "IQ", "XL", "XXL", "S", "M", "L", "3IN1", "2IN1", "4IN1",
    "WP", "W.P.", "SDN", "BHD", "PLT", "KL", "JB", "PJ", "USJ", "SS", "MRT",
}

# Lightweight Malay -> English keyword hints so bilingual search works intuitively
BM_TO_EN_KEYWORDS: list[tuple[str, str]] = [
    ("AYAM", "chicken poultry"),
    ("DAGING", "meat beef"),
    ("LEMBU", "beef"),
    ("KAMBING", "mutton lamb goat"),
    ("BABI", "pork"),
    ("IKAN", "fish seafood"),
    ("UDANG", "prawn shrimp seafood"),
    ("SOTONG", "squid cuttlefish seafood"),
    ("KETAM", "crab seafood"),
    ("KERANG", "cockles clams seafood"),
    ("TELUR", "egg eggs"),
    ("BERAS", "rice"),
    ("NASI", "rice meal"),
    ("MEE", "noodles"),
    ("MI ", "noodles"),
    ("BIHUN", "vermicelli noodles"),
    ("KUEY TEOW", "flat noodles"),
    ("ROTI", "bread loaf"),
    ("TEPUNG", "flour"),
    ("GULA", "sugar"),
    ("GARAM", "salt"),
    ("MINYAK MASAK", "cooking oil"),
    ("MINYAK", "oil"),
    ("MARJERIN", "margarine butter"),
    ("MENTEGA", "butter"),
    ("SUSU", "milk dairy"),
    ("KRIMER", "creamer condensed milk"),
    ("KEJU", "cheese"),
    ("KOPI", "coffee"),
    ("TEH", "tea"),
    ("MILO", "chocolate malt drink"),
    ("AIR MINERAL", "mineral water"),
    ("MINUMAN", "drink beverage"),
    ("SAYUR", "vegetable veggie"),
    ("BAYAM", "spinach"),
    ("SAWI", "mustard greens"),
    ("KANGKUNG", "water spinach"),
    ("KOBIS", "cabbage"),
    ("TOMATO", "tomato"),
    ("TIMUN", "cucumber"),
    ("KENTANG", "potato"),
    ("LOBAK", "carrot radish"),
    ("BAWANG MERAH", "shallot red onion"),
    ("BAWANG BESAR", "onion"),
    ("BAWANG PUTIH", "garlic"),
    ("CILI", "chilli chili pepper"),
    ("HALIA", "ginger"),
    ("BUAH", "fruit"),
    ("EPAL", "apple"),
    ("OREN", "orange"),
    ("PISANG", "banana"),
    ("TEMBIKAI", "watermelon"),
    ("BETIK", "papaya"),
    ("KICAP", "soy sauce"),
    ("SOS", "sauce"),
    ("SANTAN", "coconut milk"),
    ("KELAPA", "coconut"),
    ("BISKUT", "biscuit cookies"),
    ("SABUN", "soap detergent"),
    ("SYAMPU", "shampoo"),
    ("UBAT GIGI", "toothpaste"),
    ("LAMPIN", "diaper pampers baby"),
    ("TISU", "tissue paper"),
    ("PENCUCI", "cleaner detergent"),
    ("BAYI", "baby infant"),
    ("BARANGAN SEGAR", "fresh produce groceries"),
    ("BARANGAN BERBUNGKUS", "packaged groceries"),
    ("MAKANAN SIAP MASAK", "cooked food restaurant meal"),
    ("BARANGAN KERING", "dry goods"),
    ("PRODUK KEBERSIHAN", "hygiene personal care household"),
]


def clean_text(val: str | None) -> str:
    if not val:
        return ""
    return re.sub(r"\s+", " ", val.strip())


def smart_title(text: str) -> str:
    cleaned = clean_text(text)
    if not cleaned:
        return ""
    # Clean spacing around parentheses
    cleaned = re.sub(r"\(\s+", "(", cleaned)
    cleaned = re.sub(r"\s+\)", ")", cleaned)

    tokens = cleaned.split(" ")
    out: list[str] = []
    for tok in tokens:
        bare = re.sub(r"^[^A-Za-z0-9]+|[^A-Za-z0-9]+$", "", tok)
        if bare.upper() in KEEP_UPPER or re.fullmatch(r"\d+[A-Za-z]{1,3}", bare):
            out.append(tok.upper())
        else:
            # Title-case each hyphen/slash/paren sub-part
            def cap_part(m: re.Match[str]) -> str:
                word = m.group(0)
                if word.upper() in KEEP_UPPER:
                    return word.upper()
                return word[:1].upper() + word[1:].lower()

            out.append(re.sub(r"[A-Za-z]+", cap_part, tok))
    return " ".join(out)


def slugify(text: str) -> str:
    s = clean_text(text).lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-") or "unknown"


def district_slug(state: str, district: str) -> str:
    return f"{slugify(state)}--{slugify(district)}"


def infer_en_keywords(item_name: str, group: str, category: str) -> str:
    haystack = f"{item_name} {group} {category}".upper()
    found: list[str] = []
    seen: set[str] = set()
    for bm, en in BM_TO_EN_KEYWORDS:
        if bm in haystack:
            for word in en.split():
                if word not in seen:
                    seen.add(word)
                    found.append(word)
    return " ".join(found)


def month_range(start_ym: str, end_ym: str) -> list[str]:
    sy, sm = map(int, start_ym.split("-"))
    ey, em = map(int, end_ym.split("-"))
    cur = sy * 12 + (sm - 1)
    end = ey * 12 + (em - 1)
    res: list[str] = []
    while cur <= end:
        y, m0 = divmod(cur, 12)
        res.append(f"{y:04d}-{m0 + 1:02d}")
        cur += 1
    return res


def fetch_bytes(url: str, timeout: int = 60, retries: int = 3) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": "malaysia-inflation-calc/2.0"})
    last_err: Exception | None = None
    for attempt in range(1, max(1, retries) + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            last_err = e
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last_err = e
        if attempt < retries:
            time.sleep(2 ** attempt)
    assert last_err is not None
    raise last_err


def _read_cached_month(cache_file: Path) -> dict[int, dict[int, int]]:
    with gzip.open(cache_file, "rt", encoding="utf-8") as f:
        raw = json.load(f)
    return {
        int(p): {int(it): int(c) for it, c in items.items()}
        for p, items in raw.items()
    }


def aggregate_month_parquet(
    ym: str,
    monthly_cache_dir: Path,
    force_refresh: bool,
) -> tuple[str, dict[int, dict[int, int]] | None, str]:
    """
    Returns (ym, {premise_code: {item_code: avg_cents}}, status_msg).
    Caches compact monthly summary JSON.gz so subsequent runs skip already-built months.
    """
    import pandas as pd

    cache_file = monthly_cache_dir / f"{ym}.json.gz"
    if cache_file.exists() and not force_refresh:
        return ym, _read_cached_month(cache_file), "cached"

    url = f"{BASE_URL}/pricecatcher_{ym}.parquet"
    try:
        blob = fetch_bytes(url, timeout=90)
    except Exception as exc:
        if cache_file.exists():
            return ym, _read_cached_month(cache_file), f"cached-fallback ({exc})"
        raise
    if blob is None:
        if cache_file.exists():
            return ym, _read_cached_month(cache_file), "cached-404"
        return ym, None, "404"

    df = pd.read_parquet(
        io.BytesIO(blob),
        columns=["premise_code", "item_code", "price"],
    )
    # Filter invalid sentinels & non-positive prices
    df = df[(df["premise_code"] > 0) & (df["item_code"] > 0) & (df["price"] > 0)]
    if df.empty:
        return ym, {}, "empty"

    grouped = df.groupby(["premise_code", "item_code"], sort=False)["price"].mean()

    result: dict[int, dict[int, int]] = defaultdict(dict)
    for (p_code, i_code), mean_price in grouped.items():
        cents = int(round(float(mean_price) * 100))
        if cents > 0:
            result[int(p_code)][int(i_code)] = cents

    serializable = {str(p): {str(it): c for it, c in d.items()} for p, d in result.items()}
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    with gzip.open(cache_file, "wt", encoding="utf-8", compresslevel=6) as f:
        json.dump(serializable, f, separators=(",", ":"))

    return ym, dict(result), f"fetched ({len(df):,} rows -> {len(grouped):,} pairs)"


def load_lookup_csv(name: str, cache_dir: Path, refresh: bool) -> list[dict[str, str]]:
    cache_file = cache_dir / name
    if refresh or not cache_file.exists():
        try:
            blob = fetch_bytes(f"{BASE_URL}/{name}", timeout=45)
            if blob is None:
                raise RuntimeError(f"Failed to download {name} (404)")
            cache_file.parent.mkdir(parents=True, exist_ok=True)
            cache_file.write_bytes(blob)
        except Exception as exc:
            if cache_file.exists():
                print(f"    WARNING: Refresh of {name} failed ({exc}); using cached copy.")
            else:
                raise

    with open(cache_file, "r", encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def main() -> int:
    parser = argparse.ArgumentParser(description="Build monthly PriceCatcher district shards.")
    parser.add_argument("--start", default="2022-01", help="Start YYYY-MM (default: 2022-01)")
    parser.add_argument(
        "--end",
        default=dt.datetime.now(dt.timezone.utc).strftime("%Y-%m"),
        help="End YYYY-MM (default: current UTC month)",
    )
    parser.add_argument(
        "--refresh-latest",
        type=int,
        default=2,
        help="Always re-fetch the latest N months (default: 2)",
    )
    parser.add_argument(
        "--workers",
        type=int,
        default=6,
        help="Concurrent download/aggregation workers (default: 6)",
    )
    parser.add_argument(
        "--cache-dir",
        type=Path,
        default=DEFAULT_CACHE_DIR,
        help="Local cache directory (gitignored)",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=DEFAULT_OUT_DIR,
        help="Output directory for generated shards",
    )
    parser.add_argument(
        "--offline-cache-only",
        action="store_true",
        help="Use only existing cached files without network requests",
    )
    args = parser.parse_args()

    try:
        import pandas  # noqa: F401
    except ImportError as exc:
        print(
            f"ERROR: Missing required dependency ({exc}). Install via: pip install pandas pyarrow (or fastparquet brotli)",
            file=sys.stderr,
        )
        return 1

    has_engine = False
    for eng in ("pyarrow", "fastparquet"):
        try:
            __import__(eng)
            has_engine = True
            break
        except ImportError:
            continue
    if not has_engine:
        print(
            "ERROR: Missing Parquet engine. Install via: pip install pyarrow (or fastparquet brotli)",
            file=sys.stderr,
        )
        return 1

    cache_dir: Path = args.cache_dir
    monthly_cache_dir = cache_dir / "monthly"
    out_dir: Path = args.out_dir
    districts_out_dir = out_dir / "districts"
    states_out_dir = out_dir / "states"
    monthly_cache_dir.mkdir(parents=True, exist_ok=True)
    districts_out_dir.mkdir(parents=True, exist_ok=True)
    states_out_dir.mkdir(parents=True, exist_ok=True)

    print("1/4 Loading lookup tables...")
    raw_items = load_lookup_csv("lookup_item.csv", cache_dir, refresh=not args.offline_cache_only)
    raw_premises = load_lookup_csv("lookup_premise.csv", cache_dir, refresh=not args.offline_cache_only)

    # Clean lookup_item
    items_by_code: dict[int, dict[str, object]] = {}
    for r in raw_items:
        try:
            code = int(clean_text(r.get("item_code")))
        except ValueError:
            continue
        if code <= 0:
            continue
        raw_name = clean_text(r.get("item"))
        if not raw_name:
            continue
        unit = clean_text(r.get("unit"))
        group = smart_title(r.get("item_group", ""))
        category = smart_title(r.get("item_category", ""))
        en_kw = infer_en_keywords(raw_name, r.get("item_group", ""), r.get("item_category", ""))
        items_by_code[code] = {
            "c": code,
            "n": smart_title(raw_name),
            "u": unit,
            "g": group,
            "k": category,
            "en": en_kw,
        }

    # Clean lookup_premise
    premises_by_code: dict[int, dict[str, object]] = {}
    for r in raw_premises:
        try:
            code = int(clean_text(r.get("premise_code")))
        except ValueError:
            continue
        if code <= 0:
            continue
        name = clean_text(r.get("premise"))
        state = clean_text(r.get("state"))
        district = clean_text(r.get("district"))
        ptype = clean_text(r.get("premise_type"))
        if not name or not state:
            continue
        if not district:
            district = state
        premises_by_code[code] = {
            "c": code,
            "n": smart_title(name),
            "a": smart_title(r.get("address", "")),
            "t": ptype or "Other",
            "s": state,
            "d": smart_title(district),
            "slug": district_slug(state, district),
        }

    print(f"    Cleaned {len(items_by_code):,} items and {len(premises_by_code):,} premises.")

    # Aggregate months in parallel
    months = month_range(args.start, args.end)
    refresh_set = (
        set()
        if args.offline_cache_only
        else set(months[-max(0, args.refresh_latest) :])
    )
    print(
        f"2/4 Aggregating {len(months)} months ({months[0]} -> {months[-1]}, "
        f"refreshing latest {len(refresh_set)})..."
    )

    monthly_data: dict[str, dict[int, dict[int, int]]] = {}
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {
            pool.submit(
                aggregate_month_parquet,
                ym,
                monthly_cache_dir,
                ym in refresh_set,
            ): ym
            for ym in months
        }
        completed = 0
        for fut in as_completed(futures):
            ym, data, status = fut.result()
            completed += 1
            if data is not None and len(data) > 0:
                monthly_data[ym] = data
            if completed % 10 == 0 or completed == len(months) or status.startswith("fetched"):
                print(f"    [{completed:02d}/{len(months):02d}] {ym}: {status}")

    valid_dates = sorted(monthly_data.keys())
    if not valid_dates:
        print("ERROR: No monthly PriceCatcher data aggregated.", file=sys.stderr)
        return 1

    date_to_idx = {ym: idx for idx, ym in enumerate(valid_dates)}
    num_months = len(valid_dates)
    print(f"3/4 Building premise time-series across {num_months} months ({valid_dates[0]} -> {valid_dates[-1]})...")

    # Track per-premise observations, per-state sums/counts, and per-region (west/east) lists for medians
    premise_series: dict[int, dict[int, dict[int, int]]] = defaultdict(lambda: defaultdict(dict))
    state_sums: dict[str, dict[int, dict[int, list[int]]]] = defaultdict(
        lambda: defaultdict(dict)
    )
    region_prices: dict[str, dict[int, dict[int, list[int]]]] = {
        "west": defaultdict(lambda: defaultdict(list)),
        "east": defaultdict(lambda: defaultdict(list)),
    }
    state_names_by_slug: dict[str, str] = {}
    premise_first_idx: dict[int, int] = {}
    premise_last_idx: dict[int, int] = {}
    observed_items: set[int] = set()

    for ym in valid_dates:
        m_idx = date_to_idx[ym]
        m_dict = monthly_data[ym]
        for p_code, item_prices in m_dict.items():
            p_meta = premises_by_code.get(p_code)
            if p_meta is None:
                continue
            s_name = str(p_meta["s"])
            s_slug = slugify(s_name)
            reg_key = "east" if s_slug in EAST_MALAYSIA_SLUGS else "west"
            state_names_by_slug[s_slug] = s_name

            if p_code not in premise_first_idx or m_idx < premise_first_idx[p_code]:
                premise_first_idx[p_code] = m_idx
            if p_code not in premise_last_idx or m_idx > premise_last_idx[p_code]:
                premise_last_idx[p_code] = m_idx
            p_map = premise_series[p_code]
            s_map = state_sums[s_slug]
            r_map = region_prices[reg_key]
            for i_code, cents in item_prices.items():
                if i_code not in items_by_code:
                    continue
                p_map[i_code][m_idx] = cents
                observed_items.add(i_code)
                acc = s_map[i_code].get(m_idx)
                if acc is None:
                    s_map[i_code][m_idx] = [cents, 1]
                else:
                    acc[0] += cents
                    acc[1] += 1
                r_map[i_code][m_idx].append(cents)

    # Group premises into district shards
    district_buckets: dict[str, dict[str, object]] = {}
    active_premises_out: list[dict[str, object]] = []

    for p_code, item_map in premise_series.items():
        p_meta = premises_by_code[p_code]
        slug = str(p_meta["slug"])
        if slug not in district_buckets:
            district_buckets[slug] = {
                "slug": slug,
                "state": p_meta["s"],
                "district": p_meta["d"],
                "premises": {},
            }

        # Encode each item as [startIdx, [cents_or_0, ...]] trimmed to [first, last]
        encoded_items: dict[str, list[object]] = {}
        latest_m = premise_last_idx[p_code]
        recent_item_count = 0

        for i_code, m_prices in item_map.items():
            m_indices = sorted(m_prices.keys())
            first_m = m_indices[0]
            last_m = m_indices[-1]
            arr = [m_prices.get(idx, 0) for idx in range(first_m, last_m + 1)]
            encoded_items[str(i_code)] = [first_m, arr]
            if latest_m - last_m <= 2:
                recent_item_count += 1

        district_buckets[slug]["premises"][str(p_code)] = encoded_items  # type: ignore[index]

        active_premises_out.append(
            {
                **p_meta,
                "ic": len(encoded_items),
                "rc": recent_item_count,
                "fm": premise_first_idx[p_code],
                "lm": latest_m,
            }
        )

    # Sort lookups cleanly for deterministic output
    active_premises_out.sort(key=lambda x: (str(x["s"]), str(x["d"]), str(x["n"]), int(x["c"])))
    active_items_out = [
        items_by_code[c] for c in sorted(observed_items) if c in items_by_code
    ]

    print(f"4/4 Writing {len(district_buckets)} pre-gzipped district shards to {out_dir}...")
    # Clear stale shards if any
    for old in districts_out_dir.glob("*.json.gz"):
        old.unlink()

    total_gz_bytes = 0
    max_shard_bytes = 0
    for slug, payload in sorted(district_buckets.items()):
        shard_path = districts_out_dir / f"{slug}.json.gz"
        raw_bytes = json.dumps(payload, separators=(",", ":")).encode("utf-8")
        gz_bytes = gzip.compress(raw_bytes, compresslevel=9)
        shard_path.write_bytes(gz_bytes)
        total_gz_bytes += len(gz_bytes)
        if len(gz_bytes) > max_shard_bytes:
            max_shard_bytes = len(gz_bytes)

    # Write per-state monthly average shards (for Tier-4 state fallback)
    for old in states_out_dir.glob("*.json.gz"):
        old.unlink()

    total_state_gz_bytes = 0
    for s_slug, item_map in sorted(state_sums.items()):
        encoded_state_items: dict[str, list[object]] = {}
        for i_code, m_acc in item_map.items():
            m_indices = sorted(m_acc.keys())
            first_m = m_indices[0]
            last_m = m_indices[-1]
            arr = []
            for idx in range(first_m, last_m + 1):
                pair = m_acc.get(idx)
                arr.append(int(round(pair[0] / pair[1])) if pair else 0)
            encoded_state_items[str(i_code)] = [first_m, arr]

        state_payload = {
            "slug": s_slug,
            "state": state_names_by_slug.get(s_slug, s_slug),
            "items": encoded_state_items,
        }
        state_path = states_out_dir / f"{s_slug}.json.gz"
        gz_bytes = gzip.compress(
            json.dumps(state_payload, separators=(",", ":")).encode("utf-8"),
            compresslevel=9,
        )
        state_path.write_bytes(gz_bytes)
        total_state_gz_bytes += len(gz_bytes)

    # Write West & East Malaysia monthly median shard (Tier-5 regional median fallback)
    regions_payload: dict[str, dict[str, list[object]]] = {"west": {}, "east": {}}
    for reg_key in ("west", "east"):
        encoded_reg: dict[str, list[object]] = {}
        for i_code, m_lists in region_prices[reg_key].items():
            m_indices = sorted(m_lists.keys())
            first_m = m_indices[0]
            last_m = m_indices[-1]
            arr = []
            for idx in range(first_m, last_m + 1):
                vals = m_lists.get(idx)
                arr.append(int(round(median(vals))) if vals else 0)
            encoded_reg[str(i_code)] = [first_m, arr]
        regions_payload[reg_key] = encoded_reg

    regions_path = out_dir / "regions.json.gz"
    regions_gz = gzip.compress(
        json.dumps(regions_payload, separators=(",", ":")).encode("utf-8"),
        compresslevel=9,
    )
    regions_path.write_bytes(regions_gz)

    # Write lookup_item.json, lookup_premise.json, and meta.json
    items_path = out_dir / "lookup_item.json"
    premises_path = out_dir / "lookup_premise.json"
    meta_path = out_dir / "meta.json"

    items_path.write_text(
        json.dumps(active_items_out, separators=(",", ":"), ensure_ascii=False),
        encoding="utf-8",
    )
    premises_path.write_text(
        json.dumps(active_premises_out, separators=(",", ":"), ensure_ascii=False),
        encoding="utf-8",
    )

    meta_payload = {
        "generatedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "minMonth": valid_dates[0],
        "maxMonth": valid_dates[-1],
        "dates": valid_dates,
        "premiseCount": len(active_premises_out),
        "itemCount": len(active_items_out),
        "districtCount": len(district_buckets),
        "totalShardBytes": total_gz_bytes,
    }
    meta_path.write_text(
        json.dumps(meta_payload, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print("DONE!")
    print(f"  Months covered : {valid_dates[0]} -> {valid_dates[-1]} ({len(valid_dates)} months)")
    print(f"  Active items   : {len(active_items_out):,} ({items_path.stat().st_size / 1024:.1f} KB)")
    print(f"  Active premises: {len(active_premises_out):,} ({premises_path.stat().st_size / 1024:.1f} KB)")
    print(
        f"  District shards: {len(district_buckets)} files, "
        f"total {total_gz_bytes / (1024 * 1024):.2f} MB gz "
        f"(max shard {max_shard_bytes / 1024:.1f} KB gz)"
    )
    print(
        f"  State averages : {len(state_sums)} files, "
        f"total {total_state_gz_bytes / 1024:.1f} KB gz"
    )
    print(f"  Region medians : regions.json.gz ({len(regions_gz) / 1024:.1f} KB gz)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
