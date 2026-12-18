const $ = selector => document.querySelector(selector)
let orders = []
let editing = null
let dirty = false
let nextId = 1001

function money(value) {
  return '$' + decimal(value).replace(/\B(?=(\d{3})+\.)/g, ',')
}

function readLine(row) {
  return {
    product: row.querySelector('textarea').value,
    quantity: row.querySelector('.qty').value,
    price: row.querySelector('.price input').value
  }
}

function update() {
  $('#error').textContent = ''
  let sum = 0n
  for (const row of $('#lines').children) {
    const {quantity, price} = readLine(row)
    const amount = /^\d+$/.test(quantity) ? BigInt(quantity) * (cents(price) ?? 0n) : 0n
    row.querySelector('strong').textContent = money(amount)
    row.querySelector('button').disabled = $('#lines').childElementCount === 1
    sum += amount
  }
  $('#total').textContent = money(sum)
}

function addLine(line) {
  const row = $('#row').content.firstElementChild.cloneNode(true)
  if (line) {
    row.querySelector('textarea').value = line.product
    row.querySelector('.qty').value = line.quantity
    row.querySelector('.price input').value = decimal(line.price)
  }
  row.querySelector('button').onclick = () => {
    row.remove()
    dirty = true
    update()
  }
  $('#lines').append(row)
}

function start(order = null) {
  editing = order
  dirty = false
  $('#title').textContent = order ? 'Edit order' : 'New order'
  $('#save').textContent = order ? 'Save changes' : 'Save order'
  $('#cancel').hidden = !order
  while (orders.some(item => item.id === String(nextId))) nextId++
  $('#orderId').value = order?.id ?? nextId
  const now = new Date()
  $('#date').value = order?.date ?? new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
  $('#lines').replaceChildren()
  if (order) order.lines.forEach(addLine)
  else addLine()
  update()
}

function render() {
  $('#list').replaceChildren()
  $('#empty').hidden = !!orders.length
  $('#export').disabled = !orders.length
  const revenue = orders.reduce((sum, order) => sum + total(order), 0n)
  $('#summary').textContent = `${orders.length} order${orders.length === 1 ? '' : 's'} · ${money(revenue)}`
  resetFilters()
  for (const order of orders) {
    const article = document.createElement('article')
    article.innerHTML = `<div class="bar"><b></b><strong></strong></div>
      <div class="items"></div><button>Edit</button><button class="remove">Delete</button>`
    article.querySelector('b').textContent = `#${order.id} · ${order.date}`
    article.querySelector('strong').textContent = money(total(order))
    for (const line of order.lines) {
      const item = document.createElement('div')
      item.textContent = `${line.product} — ${line.quantity} × ${money(line.price)}`
      article.querySelector('.items').append(item)
    }
    article.querySelector('button').onclick = () => {
      if (dirty && !confirm('Discard unsaved changes?')) return
      start(order)
      $('#orderId').focus()
    }
    article.querySelector('.remove').onclick = () => {
      if (!confirm(`Delete order ${order.id} and all its products?`)) return
      orders.splice(orders.indexOf(order), 1)
      if (editing === order) start()
      render()
    }
    $('#list').append(article)
  }
}

$('#orderForm').oninput = () => {
  dirty = true
  update()
}
$('#add').onclick = () => {
  addLine()
  update()
  $('#lines').lastElementChild.querySelector('textarea').focus()
}
$('#cancel').onclick = () => start()
$('#orderForm').onsubmit = event => {
  event.preventDefault()
  const draft = { id: $('#orderId').value, date: $('#date').value,
    lines: Array.from($('#lines').children, readLine) }
  let order
  try {
    order = orderFrom(draft, orders.filter(item => item !== editing))
  } catch (error) {
    $('#error').textContent = error.message
    return
  }
  if (editing) orders[orders.indexOf(editing)] = order
  else orders.unshift(order)
  start()
  render()
}
$('#import').onclick = () => $('#file').click()
$('#file').onchange = async event => {
  const file = event.target.files[0]
  if (!file) return
  event.target.value = ''
  $('#importError').textContent = ''
  try {
    const imported = importSales(await file.text())
    if ((orders.length || dirty || editing) &&
        !confirm(`Replace all current orders and drafts with ${imported.length} imported orders?`)) return
    orders = imported
    start()
    render()
  } catch (error) {
    $('#importError').textContent = error.message
  }
}
$('#export').onclick = () => {
  if (dirty && !confirm('Only saved orders will be exported. Continue without your unsaved changes?')) return
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([csv(orders)], {type:'text/csv;charset=utf-8'}))
  link.download = 'sales.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
window.onbeforeunload = event => {
  if (orders.length || dirty) {
    event.preventDefault()
    event.returnValue = true
  }
}
