function cents(price) {
  if (!/^(?:\d+|\d*\.\d{1,2})$/.test(price)) return null
  const [whole, fraction = ''] = price.split('.')
  return BigInt(whole + fraction.padEnd(2, '0'))
}

function orderFrom(draft, others) {
  const id = draft.id.trim()
  const date = draft.date
  if (!id) throw Error('Enter an order ID.')
  if (others.some(order => order.id === id)) throw Error('That order ID is already in use.')
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || date.startsWith('0000') ||
      !Number.isFinite(Date.parse(date)) || !new Date(date).toISOString().startsWith(date))
    throw Error('Choose a valid order date.')
  if (!draft.lines.length) throw Error('Add a product.')
  const lines = draft.lines.map(({product, quantity, price}, index) => {
    const label = `Line ${index + 1}: `
    if (!product.trim()) throw Error(label + 'Enter a product name.')
    if (!/^\d+$/.test(quantity) || !BigInt(quantity))
      throw Error(label + 'Quantity must be a positive whole number.')
    if (cents(price) === null)
      throw Error(label + 'Enter a nonnegative price with up to two decimal places.')
    return {product: product.trim(), quantity: BigInt(quantity), price: cents(price)}
  })
  return {id, date, lines}
}

function total(order) {
  return order.lines.reduce((sum, line) => sum + line.quantity * line.price, 0n)
}

function decimal(value) {
  return `${value / 100n}.${String(value % 100n).padStart(2, '0')}`
}

function quote(text) {
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

function csv(orders) {
  const rows = ['order_id,date,product,quantity,unit_price']
  for (const {id, date, lines} of orders) {
    for (const line of lines)
      rows.push([quote(id), date, quote(line.product), line.quantity, decimal(line.price)].join(','))
  }
  return rows.join('\r\n')
}

function importSales(text) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  if (!text.startsWith(csv([]) + '\n')) throw Error(`Expected CSV header: ${csv([])}`)
  const orders = new Map()
  const field = /(?:"((?:[^"]|"")*)"|([^",\n]*))(,|\n|$)/y
  field.lastIndex = text.indexOf('\n') + 1
  let row = 1
  while (field.lastIndex < text.length) {
    row++
    const cells = []
    for (let i = 0; i < 5; i++) {
      const match = field.exec(text)
      if (!match || (match[3] === ',') !== (i < 4))
        throw Error(`Row ${row}: Expected five CSV fields.`)
      cells.push(match[1] === undefined ? match[2] : match[1].replaceAll('""', '"'))
    }
    const [id, date, product, quantity, price] = cells
    try {
      const order = orderFrom({id, date, lines: [{product, quantity, price}]}, [])
      const existing = orders.get(order.id)
      if (!existing) orders.set(order.id, order)
      else if (existing.date !== date) throw Error('Use one date per order ID.')
      else existing.lines.push(order.lines[0])
    } catch (error) {
      throw Error(`Row ${row}: ${error.message.replace(/^Line 1: /, '')}`)
    }
  }
  if (!orders.size) throw Error('No sales found in this CSV.')
  return [...orders.values()]
}

function report(orders, from, through, product) {
  const products = new Map()
  const daily = new Map()
  let count = 0, units = 0n, revenue = 0n
  for (const {date, lines} of orders) {
    if (date < from || date > through) continue
    let matched = false
    for (const line of lines) {
      if (product && product !== line.product) continue
      matched = true
      const amount = line.quantity * line.price
      units += line.quantity
      revenue += amount
      products.set(line.product, (products.get(line.product) ?? 0n) + amount)
      daily.set(date, (daily.get(date) ?? 0n) + amount)
    }
    if (matched) count++
  }
  return {count, units, revenue, products, daily}
}

function trend(daily, from, through) {
  const day = 86400000
  const start = Date.parse(from)
  const days = (Date.parse(through) - start) / day + 1
  const interval = days <= 42 ? 1 : Math.max(7, Math.ceil(days / 52))
  const dateAt = i => new Date(start + i * day).toISOString().slice(0, 10)
  const series = []
  for (let i = 0; i < days; i += interval) {
    series.push({date: dateAt(i), last: dateAt(Math.min(i + interval, days) - 1), value: 0n})
  }
  for (const [date, amount] of daily) {
    series[Math.floor((Date.parse(date) - start) / day / interval)].value += amount
  }
  return {series, interval}
}

if (typeof module !== 'undefined') module.exports = {orderFrom, total, csv, report, trend, importSales}
