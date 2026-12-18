# Sales Entry Implementation Plan

> **For agentic workers:** Use executing-plans for inline implementation.

**Goal:** Record and revise orders, then download every saved line for Folio.

**Architecture:** A static page holds a draft and a list of saved orders in memory. A separate script handles validation, cents and CSV encoding.

**Tech Stack:** HTML, CSS, JavaScript, Node's built-in test runner.

**Spec:** [SALES_ENTRY_SPEC.md](../../../SALES_ENTRY_SPEC.md)

## Global Constraints

One unique text ID and calendar date per order. UTF-8 CSV only, USD excluding tax and shipping. No server or persistence required.

## Review Focus

- Reject duplicate IDs when editing another order.
- Reject whitespace names and invalid dates.
- Reject fractional quantities and excess price precision.
- Preserve commas, quotes and newlines.
- Keep unsaved edits out of exports.

### 1. Sales data

- [ ] Write `sales.test.js` for `orderFrom(draft, others)`, `total(order)` and `csv(orders)`; assert 6000 cents for the sample, validation failures and exact escaped rows across orders.
- [ ] Run `node --test` before and after creating `sales.js`; expect missing implementation then passing tests.

### 2. Browser workflow

- [ ] Check for the missing order form, then build `index.html`, `styles.css` and `app.js` using the sales functions.
- [ ] In browser, save the sample, edit and cancel, remove a line and an order, and check full CSV download and narrow layout.
