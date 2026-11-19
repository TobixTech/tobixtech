#!/usr/bin/env python3
"""Review-only FUOYE curriculum collector. No credentials or database writes.

Official department pages may block automation. Blocked pages are recorded, not
filled with guesses. All extracted records require source review before import.
"""
import csv, json, re, time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote
import requests
from bs4 import BeautifulSoup

ROOT = Path(__file__).parent
OUTPUT = ROOT / "curriculum-audit"
OUTPUT.mkdir(exist_ok=True)
names = (ROOT / "fuoye-departments.txt").read_text().splitlines()
session = requests.Session()
session.headers.update({"User-Agent": "TobixFuoye curriculum audit; contact https://tobixfuoye.com.ng"})
results, all_rows = [], []
CODE = re.compile(r"^(?:[A-Z]{2,8}[- ]?){1,2}\d{3}[A-Z]?$", re.I)
YEAR = re.compile(r"\b(?:year\s+(one|two|three|four|five|six)|([1-6])00\s*level)\b", re.I)
SEM = re.compile(r"\b(first|second|1st|2nd)\s+semester\b", re.I)
levels = {"one":100,"two":200,"three":300,"four":400,"five":500,"six":600}
def norm(s): return " ".join(s.split())
def slug(s):
    return re.sub(r"-+$","",re.sub(r"[^a-z0-9]+","-",s.lower()))
def unit(s):
    x = re.search(r"(?<!\d)(\d(?:\.0)?)(?:\s*[CE])?$",s.strip(),re.I)
    if not x: return None
    value = int(float(x.group(1)))
    return value if 0 <= value <= 8 else None
def audit(name):
    url = f"https://fuoye.edu.ng/rt-department/department-of-{slug(name)}/"
    try:
        response = session.get(url, timeout=16)
        if response.status_code != 200:
            return {"department":name,"url":url,"status":"http_error","http":response.status_code,"rows":0},[]
        soup = BeautifulSoup(response.text,"html.parser")
        main = soup.find("main") or soup.select_one(".elementor-widget-container") or soup
        # Prevent templated demo pages and unrelated page navigation being accepted.
        if re.search(r"ALL NEW Templates|Department Template practice",soup.title.get_text(" ",strip=True) if soup.title else "",re.I):
            return {"department":name,"url":url,"status":"template_page","rows":0},[]
        year, semester = None, None
        found = []
        for element in main.find_all(["h2","h3","h4","h5","p","tr"]):
            if element.name == "tr":
                cells = [norm(x.get_text(" ",strip=True)) for x in element.find_all(["td","th"],recursive=False)]
                if len(cells)<3: continue
                # course tables may have row number, code, title, units, elective
                if re.fullmatch(r"\d{1,3}",cells[0]) and len(cells)>=4: cells=cells[1:]
                if not CODE.fullmatch(cells[0].replace(" ","").replace("-","-")): continue
                if year is None or semester is None: continue
                credit = unit(cells[-1])
                if credit is None and len(cells)>3: credit=unit(cells[-2])
                if credit is None: continue
                title=norm(cells[1])
                if len(title)<3 or title.lower() in ("course title","total"): continue
                found.append({"department":name,"level":year,"semester":semester,"course_code":cells[0].upper(),
                              "course_title":title,"credit_units":credit,"source_url":url})
            else:
                text=norm(element.get_text(" ",strip=True))
                if len(text)>180: continue
                m=YEAR.search(text)
                if m:
                    year = levels[m.group(1).lower()] if m.group(1) else int(m.group(2))*100
                    semester=None
                m=SEM.search(text)
                if m: semester = "first" if m.group(1).lower() in ("first","1st") else "second"
        unique=list({(x["level"],x["semester"],x["course_code"]):x for x in found}.values())
        status="needs_review" if len(unique)>=5 else "no_parseable_table"
        return {"department":name,"url":url,"status":status,"rows":len(unique)},unique
    except requests.RequestException as exc:
        return {"department":name,"url":url,"status":"request_failed","reason":type(exc).__name__,"rows":0},[]
for i,name in enumerate(names,1):
    result,rows=audit(name)
    results.append(result);all_rows.extend(rows)
    print(f"[{i}/{len(names)}] {name}: {result['status']} ({len(rows)})",flush=True)
    time.sleep(.65)
(OUTPUT / "status.json").write_text(json.dumps({"timestamp":datetime.now(timezone.utc).isoformat(),
 "departments":len(results),"course_rows_for_review":len(all_rows),"status":results},indent=2))
with (OUTPUT / "candidate-courses.csv").open("w",newline="") as f:
    writer=csv.DictWriter(f,fieldnames=["department","level","semester","course_code","course_title","credit_units","source_url"])
    writer.writeheader();writer.writerows(all_rows)
print(f"Completed audit: {len(results)} departments, {len(all_rows)} candidates awaiting review.")
