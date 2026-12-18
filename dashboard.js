function resetFilters() {
  const dates = orders.map(order => order.date).sort()
  $('#from').value = dates[0] ?? ''
  $('#through').value = dates.at(-1) ?? ''
  const names = new Set(orders.flatMap(order => order.lines.map(line => line.product)))
  $('#product').replaceChildren(new Option('All products', ''))
  for (const name of [...names].sort()) $('#product').add(new Option(name, name))
  $('#filters').hidden = !orders.length
}

function percent(amount, total) {
  return total ? `${Number(amount * 10000n / total) / 100}%` : '0%'
}

function showReport() {
  const from = $('#from').value, through = $('#through').value
  const invalid = !$('#filters').checkValidity() || from > through
  $('#results').hidden = invalid || !orders.length
  if (!orders.length) {
    $('#notice').textContent = 'Save an order in Sales Entry to see your sales here.'
    return
  }
  if (invalid) {
    $('#notice').textContent = 'Choose a start date on or before the end date.'
    return
  }

  const {count, units, revenue, products, daily} = report(orders, from, through, $('#product').value)
  $('#notice').textContent = count ? '' : 'No orders match these filters.'
  $('#revenue').textContent = money(revenue)
  $('#count').textContent = count.toLocaleString()
  $('#units').textContent = units.toLocaleString()
  const n = BigInt(count)
  $('#average').textContent = count ? money((revenue + n / 2n) / n) : '—'
  $('.panels').hidden = !count
  if (!count) return

  const {series, interval} = trend(daily, from, through)
  const period = interval === 1 ? 'Daily' : interval === 7 ? 'Weekly' : `${interval}-day`
  $('#interval').textContent = `${period} revenue · USD`
  const peak = series.reduce((max, item) => item.value > max ? item.value : max, 0n)
  const bars = [], rows = []
  for (const {date, last, value} of series) {
    const label = date === last ? date : `${date} to ${last}`
    bars.push(`<i style="height:${percent(value, peak)}" title="${label}: ${money(value)}"></i>`)
    rows.push(`<div class="bar"><span>${label}</span><strong>${money(value)}</strong></div>`)
  }
  $('#chart').innerHTML = `<small>${money(peak)}</small>
    <div class="plot" role="img" aria-label="Revenue trend, values below">${bars.join('')}</div>
    <div class="bar"><small>${from}</small><small>${from === through ? '' : through}</small></div>`
  $('#values').innerHTML = rows.join('')
  $('#mix').replaceChildren()
  for (const [name, value] of [...products].sort((a, b) => Number(b[1] - a[1]))) {
    const row = document.createElement('div')
    row.innerHTML = `<div class="bar"><span></span><strong>${money(value)}</strong></div>
      <div class="track"><i style="width:${percent(value, revenue)}"></i></div>`
    row.querySelector('span').textContent = name
    $('#mix').append(row)
  }
}

function switchView() {
  const dashboard = location.hash === '#dashboard'
  $('#entryView').hidden = dashboard
  $('#dashboardView').hidden = !dashboard
  for (const link of document.querySelectorAll('nav a')) {
    link.setAttribute('aria-current', link.hash === (dashboard ? '#dashboard' : '#entry') ? 'page' : 'false')
  }
  if (dashboard) showReport()
}

$('#filters').oninput = showReport
$('#filters').onsubmit = event => event.preventDefault()
$('#filters').onreset = event => {
  event.preventDefault()
  resetFilters()
  showReport()
}
window.addEventListener('hashchange', switchView)
start()
render()
switchView()
