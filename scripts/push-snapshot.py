#!/usr/bin/env python3
"""
push-snapshot.py — companion script for the Claude Code + Chrome MCP scraper.

Reads a venezuela-logistics-pricing.xlsx in the same shape the scraper produces,
converts it to the JSON contract the dashboard expects, and POSTs it to
/api/snapshots with the API key.

Usage:
    export APP_URL=https://aerocav-pricing-intel.vercel.app
    export AEROCAV_API_KEY=<paste-the-plaintext-key>
    python scripts/push-snapshot.py /path/to/venezuela-logistics-pricing.xlsx

Requirements:
    pip install openpyxl requests
"""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

import openpyxl
import requests

APP_URL = os.environ.get("APP_URL")
API_KEY = os.environ.get("AEROCAV_API_KEY")


def _s(v) -> str | None:
    if v is None:
        return None
    s = str(v).strip()
    return s if s else None


def _n(v) -> float | None:
    if v is None or v == "":
        return None
    try:
        return float(v)
    except (ValueError, TypeError):
        return None


def parse_meta(wb) -> dict:
    sheet = wb["Overview"]
    rows = list(sheet.iter_rows(values_only=True))
    bcv = None
    scraped_at = datetime.now(timezone.utc).isoformat()
    for r in rows[:5]:
        text = " ".join(str(c) for c in r if c is not None)
        m = re.search(r"Bs\s*([\d.,]+)\s*/\s*USD", text, re.I)
        if m:
            bcv = float(m.group(1).replace(",", ""))
        d = re.search(r"Compiled\s+([A-Za-z]+\s+\d{4})", text)
        if d:
            try:
                dt = datetime.strptime(d.group(1), "%B %Y").replace(tzinfo=timezone.utc)
                scraped_at = dt.isoformat()
            except ValueError:
                pass
    if not bcv:
        raise ValueError("Could not find BCV rate in Overview sheet")
    return {"scraped_at": scraped_at, "bcv_rate_bs_per_usd": bcv}


def parse_master(wb) -> list[dict]:
    sheet = wb["Master Comparison"]
    rows = list(sheet.iter_rows(values_only=True))
    out = []
    for r in rows[1:]:
        if not r or not r[0]:
            continue
        weight_kg = _n(r[5])
        out.append(
            {
                "carrier": _s(r[0]),
                "service": _s(r[1]),
                "origin": _s(r[2]),
                "destination": _s(r[3]),
                "zone": _s(r[4]),
                "weight_kg": weight_kg,
                "weight_label": _s(r[5]) if weight_kg is None else None,
                "price_usd": _n(r[6]),
                "price_bs": _n(r[7]),
                "payment": _s(r[8]),
                "delivery": _s(r[9]),
                "usd_per_kg": _n(r[10]),
                "pricing_model": _s(r[11]),
                "notes": _s(r[12]),
                "source_url": _s(r[13]),
            }
        )
    return out


def parse_carriers(wb) -> list[dict]:
    sheet = wb["Carrier Map"]
    rows = list(sheet.iter_rows(values_only=True))
    out = []
    for r in rows[1:]:
        if not r or not r[0]:
            continue
        out.append(
            {
                "name": _s(r[0]),
                "site": _s(r[1]),
                "tier": _s(r[2]),
                "pricing_model": _s(r[3]),
                "strength": _s(r[4]),
                "weak_spot": _s(r[5]),
                "status": _s(r[6]),
            }
        )
    return out


def parse_surcharges(wb) -> list[dict]:
    sheet = wb["Surcharges & Rules"]
    rows = list(sheet.iter_rows(values_only=True))
    out = []
    for r in rows[1:]:
        if not r or not r[0]:
            continue
        out.append(
            {
                "carrier": _s(r[0]),
                "iva": _s(r[1]),
                "fpo": _s(r[2]),
                "insurance": _s(r[3]),
                "fuel_surcharge": _s(r[4]),
                "cod_premium": _s(r[5]),
                "domicilio_premium": _s(r[6]),
                "other": _s(r[7]),
            }
        )
    return out


def parse_opportunities(wb) -> list[dict]:
    sheet = wb["Strategic Insights"]
    rows = list(sheet.iter_rows(values_only=True))
    header_idx = next(
        (i for i, r in enumerate(rows) if r and _s(r[0]) and _s(r[0]).lower() == "opportunity"),
        -1,
    )
    if header_idx < 0:
        return []
    out = []
    for r in rows[header_idx + 1 :]:
        if not r or not r[0]:
            continue
        opp = _s(r[0])
        if not opp or "pricing posture" in opp.lower():
            break
        out.append(
            {
                "opportunity": opp,
                "market_problem": _s(r[1]),
                "aerocav_play": _s(r[2]),
                "priority": _s(r[3]),
            }
        )
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit("usage: push-snapshot.py <path/to/workbook.xlsx>")
    if not APP_URL or not API_KEY:
        sys.exit("set APP_URL and AEROCAV_API_KEY environment variables")

    path = Path(sys.argv[1])
    if not path.exists():
        sys.exit(f"file not found: {path}")

    wb = openpyxl.load_workbook(path, data_only=True)
    meta = parse_meta(wb)
    payload = {
        **meta,
        "price_points": parse_master(wb),
        "carriers": parse_carriers(wb),
        "surcharges": parse_surcharges(wb),
        "opportunities": parse_opportunities(wb),
    }

    print(
        f"→ POST {APP_URL}/api/snapshots  "
        f"({len(payload['price_points'])} prices · {len(payload['carriers'])} carriers · "
        f"BCV {payload['bcv_rate_bs_per_usd']})"
    )

    res = requests.post(
        f"{APP_URL}/api/snapshots",
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
        data=json.dumps(payload),
        timeout=60,
    )
    if res.ok:
        print("✓", res.json())
    else:
        print("✗", res.status_code, res.text)
        sys.exit(1)


if __name__ == "__main__":
    main()
