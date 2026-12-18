# Sales Entry → Folio: CSV handoff

Historical proposal. The combined app shares orders directly between tabs and supports optional CSV import. See `PRODUCT.md`.

Build **Sales Entry** as a separate browser app in another directory. It records sales and exports a CSV. **Folio**, the existing Sales Analytics Dashboard, imports that CSV and turns it into totals, a revenue chart, and product rankings. The two apps don't need a shared server or database.

## Sales Entry: record and export

1. Start an order, choose its date, and assign it a unique order ID.
2. Add one or more product lines with a product name, quantity, and unit price in USD. All lines in an order share its ID and date.
3. Review, edit, or remove entries before exporting.
4. Click **Export sales CSV** to download all currently recorded orders, not just the latest ones. Keep the CSV as a backup.

## CSV format both apps must use

Use a UTF-8, comma-separated file with this header and one row per product line:

```csv
order_id,date,product,quantity,unit_price
1001,2026-03-15,Field notebook,2,18.00
1001,2026-03-15,Brass ruler,1,24.00
```

| Column | Rule |
| --- | --- |
| `order_id` | Required text identifier. Reuse it only for lines in the same order. |
| `date` | A valid calendar date in `YYYY-MM-DD` format. All rows with the same order ID must have the same date. |
| `product` | Nonblank product name. Use consistent names so the dashboard groups matching products together. |
| `quantity` | Positive whole number. |
| `unit_price` | Nonnegative unit price in USD, with up to two decimal places. No `$` sign or thousands separators. |

Use standard CSV quoting: wrap fields containing commas, quotes, or line breaks in double quotes, and double any quotes inside a quoted field. The example above represents **one order, three units, and $60.00 in revenue**. Exclude tax and shipping.

## Folio: import and analyze

Folio does not read CSV yet. These changes belong in the existing dashboard, not in the new Sales Entry project:

- Add an **Upload sales CSV** control. Read and validate the file locally in the browser. If it is invalid, show what to fix (for example, “Row 4: quantity must be a positive whole number”) and leave the current dashboard data in place.
- On successful import, **replace** the current dataset rather than appending to it. Uploading the same file twice must not double-count sales.
- Build the product dropdown and date range from the imported rows, rather than the demo catalog and dates. **Reset filters** should restore the full range of the current dataset, not switch back to the demo.
- Parse unit prices into integer cents before calculating revenue. After applying filters, sum matching line revenue and quantities, count distinct `order_id` values, and divide matching revenue by that order count for average order value. A product filter counts only the matching lines toward revenue, even when their orders also contain other products.
- Reuse the existing revenue trend and product rankings with the imported data.

## Acceptance checks

- Create the example order in Sales Entry, export it, and upload it into Folio. The dashboard shows **1 order, 3 units, $60.00 revenue, and $60.00 average order value**.
- Filter to **Field notebook**. The dashboard shows **1 order, 2 units, and $36.00 revenue**. Resetting restores both products.
- Export and import a product name containing a comma or quotes, and an order dated outside the demo period. Both appear correctly.
- Re-upload the same export and confirm the totals don't change. Upload a file with an invalid quantity and confirm the error appears without replacing the current data.

## Out of scope for the first version

Accounts, cloud storage or syncing, direct Excel import, and custom column mapping. CSV is the only handoff; don't rely on either app retaining data between visits.
