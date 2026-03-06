#!/usr/bin/env python3
"""
Kenya GeoAdmin — Data Update Script
====================================
Use this script to update any level of the hierarchy with new data from:
  - JSON files
  - CSV files  
  - Excel (.xlsx) files
  - Manual entry (Python dict)
  - PDF extraction (requires pdfplumber: pip install pdfplumber)

USAGE:
  python3 update_data.py --help
  python3 update_data.py --list-counties
  python3 update_data.py --update-county KE-001 --file nairobi_update.json
  python3 update_data.py --update-ward KE-001-01-001 --file ward_data.csv
  python3 update_data.py --add-leader --level ward --code KE-047-01-001 --role mca --name "Jane Njeri" --party UDA
  python3 update_data.py --import-pdf leaders.pdf --level county --field governor
  python3 update_data.py --batch-update counties_update.csv --level county
  python3 update_data.py --export-template county
  python3 update_data.py --validate
  python3 update_data.py --stats

BEST PRACTICES FOR DATA UPDATES:
  1. Always run --validate after updates
  2. Keep backups before bulk updates  
  3. Use --dry-run to preview changes
  4. For PDF data, export to CSV first, then import
"""

import json
import csv
import sys
import os
import argparse
import copy
from pathlib import Path
from datetime import datetime

# ── Paths ──────────────────────────────────────────────────────────────────────
BASE_DIR     = Path(__file__).parent
DATA_DIR     = BASE_DIR / "src" / "data"
COUNTIES_JS  = DATA_DIR / "counties.js"
DETAIL_JS    = DATA_DIR / "countyDetail.js"
LOC_JS       = DATA_DIR / "locationData.js"
BACKUP_DIR   = BASE_DIR / "data_backups"
RAW_JSON     = BASE_DIR / "kenya_full_l7.json"   # source of truth

BACKUP_DIR.mkdir(exist_ok=True)


# ── JS ↔ JSON helpers ──────────────────────────────────────────────────────────
def js_to_json(js_content: str, var_name: str) -> any:
    """Extract JSON data from a JS module export."""
    import re
    # Strip 'export const VAR_NAME = ' and trailing ';'
    pattern = rf"export\s+const\s+{var_name}\s*=\s*"
    content = re.sub(pattern, "", js_content, count=1).strip()
    if content.endswith(";"):
        content = content[:-1]
    return json.loads(content)


def json_to_js_counties(data: list, var_name: str = "COUNTIES") -> str:
    """Convert county list back to JS module."""
    json_str = json.dumps(data, indent=2, ensure_ascii=False)
    return f"export const {var_name} = {json_str};\n"


def json_to_js_detail(data: dict, var_name: str = "COUNTY_DETAIL") -> str:
    """Convert detail dict back to JS module."""
    json_str = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    return f"export const {var_name} = {json_str};\n"


# ── Load data ──────────────────────────────────────────────────────────────────
def load_counties():
    content = COUNTIES_JS.read_text(encoding="utf-8")
    return js_to_json(content, "COUNTIES")


def load_detail():
    content = DETAIL_JS.read_text(encoding="utf-8")
    return js_to_json(content, "COUNTY_DETAIL")


def load_raw():
    """Load full L1-L7 source JSON if available."""
    if RAW_JSON.exists():
        with open(RAW_JSON) as f:
            return json.load(f)
    return None


def backup_files(label="update"):
    """Create timestamped backup of data files."""
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    bdir = BACKUP_DIR / f"{ts}_{label}"
    bdir.mkdir(exist_ok=True)
    for f in [COUNTIES_JS, DETAIL_JS]:
        if f.exists():
            (bdir / f.name).write_text(f.read_text(encoding="utf-8"))
    print(f"✅ Backup saved to: {bdir}")
    return bdir


# ── Find helpers ──────────────────────────────────────────────────────────────
def find_county(counties, code_or_name: str):
    code = code_or_name.upper()
    for c in counties:
        if c["code"] == code or c["name"].lower() == code_or_name.lower():
            return c
    return None


def find_sc(detail, county_code: str, sc_code_or_name: str):
    scs = detail.get(county_code, [])
    for sc in scs:
        if sc["code"] == sc_code_or_name or sc["name"].lower() == sc_code_or_name.lower():
            return sc
    return None


def find_ward(detail, county_code: str, ward_code: str):
    for sc in detail.get(county_code, []):
        for w in sc.get("wards", []):
            if w["code"] == ward_code:
                return w, sc
    return None, None


# ── Update functions ───────────────────────────────────────────────────────────
def update_county(counties, code: str, updates: dict, dry_run=False):
    """Update county summary fields."""
    county = find_county(counties, code)
    if not county:
        print(f"❌ County not found: {code}")
        return False
    
    old = {k: county.get(k) for k in updates}
    if dry_run:
        print(f"DRY RUN — Would update {county['name']}:")
        for k, v in updates.items():
            print(f"  {k}: {old.get(k)} → {v}")
        return True
    
    county.update(updates)
    print(f"✅ Updated county: {county['name']}")
    for k, v in updates.items():
        print(f"  {k}: {old.get(k)} → {v}")
    return True


def update_leader(detail, counties, level: str, code: str, role: str, name: str, party: str = None, phone: str = None, dry_run=False):
    """Update a leader at any level."""
    leader_data = {"name": name}
    if party: leader_data["party"] = party
    if phone: leader_data["phone"] = phone
    
    if level == "county":
        county = find_county(counties, code)
        if not county:
            print(f"❌ County not found: {code}")
            return False
        if dry_run:
            print(f"DRY RUN — Would set {county['name']}.{role} = {leader_data}")
            return True
        county[role] = leader_data
        print(f"✅ Updated {county['name']}.{role} = {name}")
        
    elif level == "ward":
        county_code = "-".join(code.split("-")[:2])  # KE-001 from KE-001-01-001
        ward, sc = find_ward(detail, county_code, code)
        if not ward:
            print(f"❌ Ward not found: {code}")
            return False
        if dry_run:
            print(f"DRY RUN — Would set ward {ward['name']}.{role} = {leader_data}")
            return True
        if role == "mca":
            ward["mca"] = leader_data
        else:
            ward.setdefault("leaders", {})[role] = name
        print(f"✅ Updated ward {ward['name']}.{role} = {name}")
    
    return True


def batch_update_from_csv(counties, detail, csv_path: str, level: str, dry_run=False):
    """
    Batch update from CSV file.
    
    CSV format for counties:
      code, name, governor_name, governor_party, senator_name, senator_party, ...
    
    CSV format for wards:
      code, mca_name, mca_party, voter_turnout_2022, dominant_party
    """
    updates_count = 0
    errors = []
    
    with open(csv_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
    
    print(f"Processing {len(rows)} rows from {csv_path}...")
    
    for row in rows:
        code = row.get("code", "").strip()
        if not code:
            continue
        
        if level == "county":
            county = find_county(counties, code)
            if not county:
                errors.append(f"County not found: {code}")
                continue
            
            updates = {}
            
            # Governor
            if row.get("governor_name"):
                updates["governor"] = {
                    "name": row["governor_name"].strip(),
                    "party": row.get("governor_party", "").strip(),
                    "deputy": row.get("governor_deputy", "").strip(),
                }
            
            # Senator
            if row.get("senator_name"):
                updates["senator"] = {
                    "name": row["senator_name"].strip(),
                    "party": row.get("senator_party", "").strip(),
                }
            
            # Women rep
            if row.get("women_rep_name"):
                updates["women_representative"] = {
                    "name": row["women_rep_name"].strip(),
                    "party": row.get("women_rep_party", "").strip(),
                }
            
            # Numeric fields
            for field in ["population", "registered_voters_2022"]:
                if row.get(field):
                    try:
                        updates[field] = int(row[field].replace(",", "").strip())
                    except ValueError:
                        errors.append(f"Invalid number for {code}.{field}: {row[field]}")
            
            if updates:
                if dry_run:
                    print(f"  DRY RUN: {county['name']} → {list(updates.keys())}")
                else:
                    county.update(updates)
                updates_count += 1
        
        elif level == "ward":
            county_code = "-".join(code.split("-")[:2])
            ward, sc = find_ward(detail, county_code, code)
            if not ward:
                errors.append(f"Ward not found: {code}")
                continue
            
            if row.get("mca_name"):
                ward["mca"] = {"name": row["mca_name"].strip(), "party": row.get("mca_party", "").strip(), "phone": row.get("mca_phone", "").strip()}
            if row.get("voter_turnout_2022"):
                ward.setdefault("campaign_data", {})["voter_turnout_2022"] = row["voter_turnout_2022"].strip()
            if row.get("dominant_party"):
                ward.setdefault("campaign_data", {})["dominant_party"] = row["dominant_party"].strip()
            
            updates_count += 1
    
    print(f"✅ Updated {updates_count} records")
    if errors:
        print(f"⚠️  {len(errors)} errors:")
        for e in errors[:10]:
            print(f"   {e}")
    
    return updates_count, errors


def import_from_pdf_extract(pdf_path: str, level: str, field: str):
    """
    Extract structured data from PDF.
    
    Requires: pip install pdfplumber
    
    RECOMMENDED WORKFLOW:
    1. Run this to extract text:  python3 update_data.py --extract-pdf file.pdf
    2. Review the output
    3. Clean it into a CSV
    4. Run: python3 update_data.py --batch-update cleaned.csv --level county
    """
    try:
        import pdfplumber
    except ImportError:
        print("❌ pdfplumber not installed. Run: pip install pdfplumber")
        print("\nALTERNATIVE WORKFLOW:")
        print("  1. Open PDF in Adobe Acrobat or Google Docs")
        print("  2. Export as CSV or Excel")
        print("  3. Clean the data in Excel/Google Sheets")
        print("  4. Run: python3 update_data.py --batch-update cleaned_data.csv --level county")
        return None
    
    print(f"Extracting from: {pdf_path}")
    text_blocks = []
    
    with pdfplumber.open(pdf_path) as pdf:
        for i, page in enumerate(pdf.pages):
            print(f"  Page {i+1}/{len(pdf.pages)}...")
            
            # Try table extraction first
            tables = page.extract_tables()
            if tables:
                for table in tables:
                    text_blocks.append({"type": "table", "page": i+1, "data": table})
            
            # Also extract raw text
            text = page.extract_text()
            if text:
                text_blocks.append({"type": "text", "page": i+1, "data": text})
    
    # Save extracted content for review
    out_path = Path(pdf_path).stem + "_extracted.json"
    with open(out_path, "w") as f:
        json.dump(text_blocks, f, indent=2, default=str)
    
    print(f"✅ Extracted {len(text_blocks)} blocks → {out_path}")
    print("\nNEXT STEPS:")
    print(f"  1. Review: {out_path}")
    print(f"  2. Create a CSV with columns: code, {field}_name, {field}_party, ...")
    print(f"  3. Run: python3 update_data.py --batch-update your_file.csv --level {level}")
    
    return text_blocks


# ── Export template ────────────────────────────────────────────────────────────
TEMPLATES = {
    "county": {
        "description": "CSV template for bulk county updates",
        "columns": ["code", "governor_name", "governor_party", "governor_deputy",
                    "senator_name", "senator_party", "women_rep_name", "women_rep_party",
                    "population", "registered_voters_2022"],
        "example": ["KE-001", "John Doe", "UDA", "Jane Doe",
                    "Peter Mwangi", "ODM", "Mary Wanjiku", "Jubilee",
                    "1200000", "450000"]
    },
    "ward": {
        "description": "CSV template for bulk ward updates",
        "columns": ["code", "mca_name", "mca_party", "mca_phone",
                    "voter_turnout_2022", "dominant_party", "polling_stations"],
        "example": ["KE-001-01-001", "Jane Njeri", "UDA", "+254700123456",
                    "72%", "UDA", "45"]
    },
    "sub_county": {
        "description": "CSV template for sub-county MP updates",
        "columns": ["code", "mp_name", "mp_party", "mp_phone",
                    "population", "registered_voters_2022"],
        "example": ["KE-001-01", "Hon. James Oduya", "ODM", "+254711222333",
                    "350000", "120000"]
    },
    "location": {
        "description": "CSV template for location chief updates",
        "columns": ["ward_code", "location_name", "chief_name", "chief_phone",
                    "dominant_language", "population"],
        "example": ["KE-001-01-001", "Mvita Location", "Chief Omar Hassan", "+254722333444",
                    "Swahili", "15000"]
    },
    "sub_location": {
        "description": "CSV template for sub-location assistant chief updates",
        "columns": ["location_code", "sub_location_name", "asst_chief_name", "asst_chief_phone",
                    "dominant_language", "population"],
        "example": ["KE-001-01-001-01", "North Mvita", "AC Fatuma Said", "+254733444555",
                    "Swahili", "4500"]
    },
    "mji_kumi": {
        "description": "CSV template for mji kumi / village elder updates",
        "columns": ["sub_location_code", "mji_name", "elder_name", "elder_phone",
                    "dominant_language", "population", "households"],
        "example": ["KE-001-01-001-01-01", "Mji 1 - North", "Mzee Hamisi Bakari", "+254744555666",
                    "Swahili", "350", "65"]
    },
}


def export_template(level: str, output_path: str = None):
    if level not in TEMPLATES:
        print(f"❌ Unknown level: {level}. Options: {list(TEMPLATES.keys())}")
        return
    
    tmpl = TEMPLATES[level]
    path = output_path or f"template_{level}.csv"
    
    with open(path, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(tmpl["columns"])
        writer.writerow(tmpl["example"])
    
    print(f"✅ Template saved: {path}")
    print(f"   {tmpl['description']}")
    print(f"   Columns: {', '.join(tmpl['columns'])}")


# ── Save back to JS ────────────────────────────────────────────────────────────
def save_counties(counties, dry_run=False):
    js = json_to_js_counties(counties)
    if dry_run:
        print(f"DRY RUN — Would write {len(js)} bytes to {COUNTIES_JS}")
        return
    COUNTIES_JS.write_text(js, encoding="utf-8")
    print(f"✅ Saved counties.js ({len(js)//1024} KB)")


def save_detail(detail, dry_run=False):
    js = json_to_js_detail(detail)
    if dry_run:
        print(f"DRY RUN — Would write {len(js)//1024} KB to {DETAIL_JS}")
        return
    DETAIL_JS.write_text(js, encoding="utf-8")
    print(f"✅ Saved countyDetail.js ({len(js)//1024} KB)")


# ── Validate ───────────────────────────────────────────────────────────────────
def validate_data(counties, detail):
    errors = []
    warnings = []
    
    print("🔍 Validating data integrity...")
    
    # County validations
    for c in counties:
        if not c.get("code"):
            errors.append(f"County missing code: {c.get('name', 'UNKNOWN')}")
        if not c.get("name"):
            errors.append(f"County missing name: {c.get('code', 'UNKNOWN')}")
        if not c.get("governor", {}).get("name"):
            warnings.append(f"County {c.get('code')} missing governor name")
        if not c.get("registered_voters_2022"):
            warnings.append(f"County {c.get('code')} missing voter count")
        
        # Check detail exists
        if c["code"] not in detail:
            warnings.append(f"County {c['code']} has no detail data")
    
    # Detail validations
    total_wards = 0
    for county_code, scs in detail.items():
        for sc in scs:
            if not sc.get("code"):
                errors.append(f"Sub-county missing code in {county_code}")
            if not sc.get("mp", {}).get("name"):
                warnings.append(f"SC {sc.get('code')} missing MP name")
            for ward in sc.get("wards", []):
                total_wards += 1
                if not ward.get("mca", {}).get("name"):
                    warnings.append(f"Ward {ward.get('code')} missing MCA name")
    
    print(f"\n📊 Summary:")
    print(f"  Counties:  {len(counties)}")
    print(f"  Sub-counties: {sum(len(v) for v in detail.values())}")
    print(f"  Wards: {total_wards}")
    print(f"\n✅ Errors:   {len(errors)}")
    print(f"⚠️  Warnings: {len(warnings)}")
    
    if errors:
        print("\nERRORS (must fix):")
        for e in errors[:20]: print(f"  ❌ {e}")
    
    if warnings:
        print(f"\nWARNINGS (first 20 of {len(warnings)}):")
        for w in warnings[:20]: print(f"  ⚠️  {w}")
    
    return len(errors) == 0


def print_stats(counties, detail):
    total_voters = sum(c.get("registered_voters_2022", 0) for c in counties)
    total_pop = sum(c.get("population", 0) for c in counties)
    total_scs = sum(len(v) for v in detail.values())
    total_wards = sum(len(w.get("wards", [])) for scs in detail.values() for w in scs)
    
    print("🇰🇪 Kenya GeoAdmin — Data Statistics")
    print("=" * 40)
    print(f"Counties:          {len(counties)}")
    print(f"Sub-Counties:      {total_scs}")
    print(f"Wards:             {total_wards}")
    print(f"Total Population:  {total_pop:,}")
    print(f"Registered Voters: {total_voters:,}")
    print()
    
    # Top 5 by voters
    top5 = sorted(counties, key=lambda c: c.get("registered_voters_2022", 0), reverse=True)[:5]
    print("Top 5 Counties by Voters:")
    for c in top5:
        print(f"  {c['name']:20} {c.get('registered_voters_2022',0):>10,}")
    
    # Party dominance
    parties = {}
    for c in counties:
        p = c.get("campaign_data", {}).get("dominant_party", "Unknown")
        parties[p] = parties.get(p, 0) + 1
    
    print("\nParty Dominance:")
    for p, count in sorted(parties.items(), key=lambda x: -x[1])[:8]:
        bar = "█" * count
        print(f"  {p:20} {count:3}  {bar}")


# ── CLI ────────────────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(
        description="Kenya GeoAdmin Data Update Script",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog=__doc__
    )
    
    parser.add_argument("--list-counties", action="store_true", help="List all counties")
    parser.add_argument("--stats", action="store_true", help="Show data statistics")
    parser.add_argument("--validate", action="store_true", help="Validate data integrity")
    
    parser.add_argument("--update-county", metavar="CODE", help="Update a county (use with --file or --set)")
    parser.add_argument("--update-ward", metavar="CODE", help="Update a ward")
    
    parser.add_argument("--add-leader", action="store_true", help="Add/update a leader")
    parser.add_argument("--level", choices=["county", "sub_county", "ward", "location", "sub_location", "mji_kumi"])
    parser.add_argument("--code", help="Entity code (e.g. KE-001, KE-001-01-001)")
    parser.add_argument("--role", help="Leader role (governor, senator, mca, chief, etc.)")
    parser.add_argument("--name", help="Leader name")
    parser.add_argument("--party", help="Political party")
    parser.add_argument("--phone", help="Phone number")
    
    parser.add_argument("--batch-update", metavar="CSV_FILE", help="Batch update from CSV")
    parser.add_argument("--file", metavar="FILE", help="JSON/CSV/Excel input file")
    
    parser.add_argument("--import-pdf", metavar="PDF_FILE", help="Extract data from PDF")
    parser.add_argument("--field", help="Field to target for PDF import")
    parser.add_argument("--extract-pdf", metavar="PDF_FILE", help="Extract all text/tables from PDF for review")
    
    parser.add_argument("--export-template", metavar="LEVEL", help="Export CSV template for a level")
    parser.add_argument("--output", metavar="FILE", help="Output file path")
    
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without saving")
    parser.add_argument("--no-backup", action="store_true", help="Skip backup (not recommended)")
    
    args = parser.parse_args()
    
    # ── Check data directory ──────────────────────────────────────────────────
    if not DATA_DIR.exists():
        print(f"❌ Data directory not found: {DATA_DIR}")
        print("Make sure you're running from the kenya-geoadmin project root.")
        sys.exit(1)
    
    # ── Export template (no data loading needed) ──────────────────────────────
    if args.export_template:
        export_template(args.export_template, args.output)
        return
    
    # ── Extract PDF (no data loading needed) ──────────────────────────────────
    if args.extract_pdf:
        import_from_pdf_extract(args.extract_pdf, args.level or "county", args.field or "governor")
        return
    
    # ── Load data ─────────────────────────────────────────────────────────────
    print("Loading data...")
    try:
        counties = load_counties()
        detail = load_detail()
    except Exception as e:
        print(f"❌ Failed to load data: {e}")
        sys.exit(1)
    
    print(f"✅ Loaded {len(counties)} counties, {sum(len(v) for v in detail.values())} sub-counties")
    
    # ── Read-only operations ──────────────────────────────────────────────────
    if args.list_counties:
        for c in sorted(counties, key=lambda x: x["code"]):
            print(f"  {c['code']}  {c['name']:25}  Pop: {c.get('population',0):>10,}  Voters: {c.get('registered_voters_2022',0):>10,}")
        return
    
    if args.stats:
        print_stats(counties, detail)
        return
    
    if args.validate:
        ok = validate_data(counties, detail)
        sys.exit(0 if ok else 1)
    
    # ── Write operations (create backup first) ────────────────────────────────
    needs_write = any([args.update_county, args.update_ward, args.add_leader, args.batch_update])
    
    if needs_write and not args.dry_run and not args.no_backup:
        backup_files("pre_update")
    
    changed_counties = False
    changed_detail = False
    
    if args.add_leader:
        if not all([args.level, args.code, args.role, args.name]):
            print("❌ --add-leader requires --level, --code, --role, --name")
            sys.exit(1)
        ok = update_leader(detail, counties, args.level, args.code, args.role, args.name, args.party, args.phone, args.dry_run)
        if ok:
            if args.level == "county":
                changed_counties = True
            else:
                changed_detail = True
    
    if args.batch_update:
        if not args.level:
            print("❌ --batch-update requires --level")
            sys.exit(1)
        count, errors = batch_update_from_csv(counties, detail, args.batch_update, args.level, args.dry_run)
        if count > 0:
            changed_counties = args.level == "county"
            changed_detail = args.level != "county"
    
    if args.update_county and args.file:
        file_path = args.file
        updates = {}
        if file_path.endswith(".json"):
            with open(file_path) as f:
                updates = json.load(f)
        elif file_path.endswith(".csv"):
            _, errors = batch_update_from_csv(counties, detail, file_path, "county", args.dry_run)
            changed_counties = True
        
        if updates:
            ok = update_county(counties, args.update_county, updates, args.dry_run)
            if ok: changed_counties = True
    
    if args.import_pdf:
        data = import_from_pdf_extract(args.import_pdf, args.level or "county", args.field or "governor")
        # PDF import outputs a review file; user must clean and re-import via CSV
        return
    
    # ── Save ──────────────────────────────────────────────────────────────────
    if not args.dry_run:
        if changed_counties:
            save_counties(counties)
        if changed_detail:
            save_detail(detail)
        
        if changed_counties or changed_detail:
            print("\n🎉 Data updated successfully!")
            print("   Restart the dev server to see changes: npm run dev")
        elif needs_write:
            print("\nℹ️  No changes were made.")
    else:
        print("\n[DRY RUN] No files were modified.")


if __name__ == "__main__":
    main()
