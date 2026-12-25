"""Download JoSAA opening and closing ranks (official archive) for one year and round.

    python scripts/fetch-josaa-orcr.py --inspect           # list the form's fields and options
    python scripts/fetch-josaa-orcr.py --year 2025         # last round of that year, from the archive
    python scripts/fetch-josaa-orcr.py --year 2026 --current   # the season on JoSAA's current page

Raw HTML is cached in data/raw/josaa/<year>/ (not committed), so a page is never downloaded twice.
Requests run one at a time with a delay. See docs/DATA_SOURCES.md section 3.
"""
import argparse, json, re, sys, time
from datetime import date
from pathlib import Path

import requests
from bs4 import BeautifulSoup

ARCHIVE = "https://josaa.admissions.nic.in/applicant/seatmatrix/openingclosingrankarchieve.aspx"
CURRENT = "https://josaa.admissions.nic.in/applicant/SeatAllotmentResult/CurrentORCR.aspx"
URL = ARCHIVE
ROOT = Path(__file__).resolve().parent.parent
DELAY = 1.5
session = requests.Session()
session.headers["User-Agent"] = "Mozilla/5.0 (compatible; research-script/1.0)"


def request(data=None):
    for attempt in range(3):
        try:
            r = session.request("POST" if data else "GET", URL, data=data, timeout=(8, 60))
            r.raise_for_status()
            time.sleep(DELAY)
            return r.text
        except requests.RequestException as e:
            print(f"  attempt {attempt + 1}: {type(e).__name__}", file=sys.stderr)
            time.sleep(2)
    sys.exit("JoSAA could not be reached. Check the internet connection and run again.")


def fields(html):
    """Everything a browser would post back: hidden inputs and current dropdown values."""
    soup = BeautifulSoup(html, "html.parser")
    data = {i["name"]: i.get("value", "") for i in soup.select("input[type=hidden][name]")}
    selects = {}
    for s in soup.select("select[name]"):
        opts = [(o.get("value", ""), o.get_text(strip=True)) for o in s.select("option")]
        chosen = s.select_one("option[selected]")
        if opts:  # browsers do not submit an empty dropdown, and ASP.NET rejects it
            data[s["name"]] = chosen.get("value", "") if chosen else opts[0][0]
        selects[s["name"]] = opts
    buttons = {b["name"]: b.get("value", "") for b in soup.select("input[type=submit][name]")}
    return data, selects, buttons


def pick(selects, hint):
    names = [n for n in selects if hint in n.lower()]
    if len(names) != 1:
        sys.exit(f"Expected one dropdown matching '{hint}', found {names}. All: {list(selects)}")
    return names[0]


def choose(html, hint, want):
    data, selects, _ = fields(html)
    name = pick(selects, hint)
    values = {label.upper(): value for value, label in selects[name]}
    if want == "LAST":
        value = max((v for v, _ in selects[name] if v.isdigit() and int(v) > 0), key=int)
    else:
        value = values.get(want.upper()) or next((v for v, _ in selects[name] if v == want), None)
    if value is None:
        sys.exit(f"'{want}' is not offered in {name}: {selects[name][:15]}")
    data[name] = value
    data["__EVENTTARGET"], data["__EVENTARGUMENT"] = name, ""
    print(f"  {hint} = {value}")
    return request(data), value


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--inspect", action="store_true")
    ap.add_argument("--year", default="2025")
    ap.add_argument("--round", default="LAST")
    ap.add_argument("--current", action="store_true")
    a = ap.parse_args()
    global URL
    URL = CURRENT if a.current else ARCHIVE

    html = request()
    if a.inspect:
        _, selects, buttons = fields(html)
        print(json.dumps({"selects": selects, "buttons": buttons}, indent=1))
        return

    raw = ROOT / "data" / "raw" / "josaa" / a.year
    raw.mkdir(parents=True, exist_ok=True)
    if a.current:
        if f"Authority {a.year}" not in BeautifulSoup(html, "html.parser").get_text(" ", strip=True):
            sys.exit(f"JoSAA's current page is not for {a.year}.")
    else:
        html, _ = choose(html, "year", a.year)
    html, rnd = choose(html, "round", a.round)
    out = raw / f"round-{rnd}.html"
    if not out.exists():
        for hint in ("instype", "institute", "branch"):
            html, _ = choose(html, hint, "ALL")
        data, selects, buttons = fields(html)
        seat = pick(selects, "seattype")
        data[seat] = next(v for v, label in selects[seat] if label.upper() == "ALL")
        name, value = next(iter(buttons.items()))
        data[name] = value
        html = request(data)
        out.write_text(html, encoding="utf-8")
        (raw / f"round-{rnd}.meta.json").write_text(json.dumps({"source": URL, "year": a.year, "round": rnd, "fetchedAt": date.today().isoformat()}))
    rows = BeautifulSoup(out.read_text(encoding="utf-8"), "html.parser").select("table tr")
    print(f"{out}: {len(rows)} table rows")


if __name__ == "__main__":
    main()
