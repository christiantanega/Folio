const { test } = require('node:test')
const assert = require('node:assert/strict')
const { orderFrom, total, csv, report, trend, importSales } = require('./sales')

const draft = { id: '1001', date: '2026-03-15', lines: [
  { product: 'Field notebook', quantity: '2', price: '18' },
  { product: 'Brass ruler', quantity: '1', price: '24.00' }
] }

test('exports every line and preserves cents and CSV punctuation', () => {
  const order = orderFrom(draft, [])
  assert.equal(total(order), 6000n)
  const other = orderFrom({ id: 'A,2', date: '2024-02-29', lines: [
    { product: 'Café, "blue"\nlarge', quantity: '3', price: '0.10' }
  ] }, [order])
  assert.equal(total(other), 30n)
  assert.deepEqual(importSales(csv([order, other])), [order, other])
  assert.equal(csv([order, other]), [
    'order_id,date,product,quantity,unit_price',
    '1001,2026-03-15,Field notebook,2,18.00',
    '1001,2026-03-15,Brass ruler,1,24.00',
    '"A,2",2024-02-29,"Café, ""blue""\nlarge",3,0.10'
  ].join('\r\n'))
})

test('analytics counts each order once and filters individual lines', () => {
  const orders = [orderFrom(draft, []), orderFrom({...draft, id:'2', date:'2027-01-01',
    lines:[draft.lines[0], draft.lines[0]]}, [])]
  const all = report(orders, draft.date, '2027-01-01')
  assert.equal(all.count, 2)
  assert.equal(all.revenue, 13200n)
  assert.equal(all.units, 7n)
  assert.equal(all.products.get('Field notebook'), 10800n)
  const filtered = report(orders, draft.date, draft.date, 'Field notebook')
  assert.equal(filtered.count, 1)
  assert.equal(filtered.units, 2n)
  assert.equal(filtered.revenue, 3600n)
  const {series} = trend(all.daily, draft.date, '2027-01-01')
  assert.equal(series[0].value, 6000n)
  assert.equal(series.at(-1).value, 7200n)
})

test('sample CSV imports as 60 orders and invalid rows are rejected', () => {
  const text = require('node:fs').readFileSync(`${__dirname}/sample-sales.csv`, 'utf8')
  const orders = importSales(text)
  const all = report(orders, '2026-01-01', '2026-06-30')
  assert.equal(all.count, 60)
  assert.equal(all.revenue, 416250n)
  assert.equal(all.products.size, 5)
  assert.throws(() => importSales(text + '\nnew,2026-01-01,Cup,0,5'), /Quantity/)
  assert.throws(() => importSales(text + '\nDEMO-1001,2026-12-10,Cup,1,5'), /date/)
})

test('rejects invalid orders and duplicate IDs', () => {
  assert.throws(() => orderFrom(draft, [orderFrom(draft, [])]), /already/)
  for (const change of [{id:' '}, {date:'2025-02-29'}, {lines:[]}])
    assert.throws(() => orderFrom({...draft, ...change}, []))
  for (const change of [{product:' '}, {quantity:'0'}, {quantity:'1.5'}, {price:'-1'}, {price:'1.001'}])
    assert.throws(() => orderFrom({...draft, lines:[{...draft.lines[0], ...change}]}, []))
})
