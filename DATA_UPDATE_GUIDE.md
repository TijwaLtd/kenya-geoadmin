# Kenya GeoAdmin — Data Update Guide

## How to Add or Update Data

### Quick Reference

| Source | Best Approach |
|--------|--------------|
| PDF (IEBC, Ministry) | Export to CSV → clean → `--batch-update` |
| Excel / Google Sheets | Save as CSV → `--batch-update` |
| JSON file | Direct `--file update.json` |
| Single leader name | `--add-leader` command |
| Bulk names list | Fill CSV template → `--batch-update` |

---

## Step-by-step Workflows

### 1. Update governor/senator names from a PDF

```bash
# Step 1: Extract text from PDF
python3 update_data.py --extract-pdf iebc_results.pdf

# Step 2: Review the extracted file (iebc_results_extracted.json)
# Step 3: Export a template to know the expected CSV format
python3 update_data.py --export-template county --output my_updates.csv

# Step 4: Fill in the CSV in Excel or Google Sheets
# Step 5: Preview changes first
python3 update_data.py --batch-update my_updates.csv --level county --dry-run

# Step 6: Apply changes
python3 update_data.py --batch-update my_updates.csv --level county
```

### 2. Update MCA names for wards

```bash
# Get template
python3 update_data.py --export-template ward --output ward_updates.csv

# Fill CSV, then apply
python3 update_data.py --batch-update ward_updates.csv --level ward
```

### 3. Update a single leader

```bash
# Update governor
python3 update_data.py --add-leader --level county --code KE-047 \
  --role governor --name "Johnson Sakaja" --party UDA --phone "+254722000000"

# Update MCA
python3 update_data.py --add-leader --level ward --code KE-001-01-001 \
  --role mca --name "Jane Njeri" --party Jubilee
```

### 4. Update from Excel

1. Open Excel file
2. File → Save As → CSV (Comma delimited)
3. Run: `python3 update_data.py --batch-update your_file.csv --level county`

### 5. Validate your data after updates

```bash
python3 update_data.py --validate
```

---

## CSV Column Reference

### County template
| Column | Description | Example |
|--------|-------------|---------|
| code | County code | KE-001 |
| governor_name | Governor's full name | John Doe |
| governor_party | Party | UDA |
| governor_deputy | Deputy governor | Jane Doe |
| senator_name | Senator's name | Peter Mwangi |
| senator_party | Party | ODM |
| women_rep_name | Women rep name | Mary Wanjiku |
| women_rep_party | Party | Jubilee |
| population | Population number | 1200000 |
| registered_voters_2022 | IEBC voters | 450000 |

### Ward template
| Column | Description |
|--------|-------------|
| code | Ward code (KE-001-01-001) |
| mca_name | MCA full name |
| mca_party | Party |
| mca_phone | Phone number |
| voter_turnout_2022 | e.g. "72%" |
| dominant_party | Winning party |
| polling_stations | Number |

---

## Data Architecture

```
Level 1: County (47)          ← counties.js
Level 2: Sub-County (290)     ← countyDetail.js
Level 3: Ward (1,451)         ← countyDetail.js
Level 4: Location (6,512)     ← locationData.js
Level 5: Sub-Location (22,873)← locationData.js
Level 6: Mji Kumi (114,182+)  ← locationData.js
```

Each level is a separate JS module. For L4-L7 updates, edit `locationData.js` directly or rebuild from `kenya_full_l7.json`.

---

## Groups & Members Data

Groups and members are stored in the browser's `localStorage` automatically.
To export: click **⬇ CSV** button on any group detail page.
To backup: export from browser → import into your database.

---

## Installing PDF support

```bash
pip install pdfplumber openpyxl
```

## Tips

- Always run `--dry-run` first to preview changes
- Backups are auto-saved to `data_backups/` folder  
- After updates, restart the dev server: `npm run dev`
- For large updates (all 1,451 wards), split CSV into batches of ~200 rows
