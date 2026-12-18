# Sales Entry

Open `index.html` on desktop or mobile. Save orders in **Sales Entry**, then switch to **Dashboard** to analyze them. Switching tabs preserves drafts. Saving, editing or deleting an order resets filters to show all saved orders. Product filters count only matching lines and count each matching order once.

Under **Recorded orders**, click **Import sales CSV** and choose `sample-sales.csv` for 60 fictional orders across January–June 2026. Import replaces the current orders after confirmation.

Orders stay in memory until you close or refresh the page. Export a CSV first to keep a copy, then import it to resume. Run `node --test sales.test.js` for the combined app's tests.
