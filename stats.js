'use strict'
;(() => {
  const site = 'https://iphsiibl.github.io/changsheng/'
  // Only production loads count. All public pages share one project-specific key.
  if (!location.href.startsWith(site) || window.atlasCounter ||
      (/^#(guide|sources|about)$/.test(location.hash) && document.querySelector('#landing'))) return
  window.atlasCounter = true
  const toggle = document.querySelector('#statToggle')
  const panel = document.querySelector('#statPanel')
  const views = document.querySelector('#statViews')
  const show = open => {
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
  }
  document.querySelector('#stats').hidden = false
  toggle.onclick = () => show(panel.hidden)
  document.addEventListener('click', event => {
    if (!event.target.closest('#stats')) show(false)
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) {show(false); toggle.focus()}
  })
  document.addEventListener('focusin', event => {
    if (!event.target.closest('#stats')) show(false)
  })
  const format = count => count.toLocaleString('zh-CN')
  const compact = count => new Intl.NumberFormat('zh-CN', {notation:'compact', maximumFractionDigits:1}).format(count)
  async function countLoad() {
    const controller = new AbortController()
    const timer = setTimeout(()=>controller.abort(), 12000)
    try {
      // Never send the current URL, referrer, article or searches. Do not retry a write.
      const request = await fetch('https://cdn.busuanzi.cc/api.php', {
        method:'POST', credentials:'omit', referrerPolicy:'origin', cache:'no-store',
        body:JSON.stringify({url:site,referrer:''}), signal:controller.signal
      })
      if (!request.ok) throw Error('Counter offline')
      const data = await request.json()
      const pv = Number(data.busuanzi_page_pv), uv = Number(data.busuanzi_page_uv)
      if (![pv,uv].every(n=>Number.isSafeInteger(n)&&n>0) || uv>pv) throw Error('Invalid totals')
      views.textContent = pv<10000 ? format(pv) : compact(pv)
      toggle.setAttribute('aria-label','累计打开 '+format(pv)+' 次，查看访问统计')
      document.querySelector('#fullViews').textContent = format(pv)
      document.querySelector('#statVisitors').textContent = format(uv)
      document.querySelector('#statLoading').hidden = true
      document.querySelector('#statTotals').hidden = false
      toggle.classList.add('counted')
    } catch {
      document.querySelector('#statLoading').textContent = '暂时无法获取访问统计，请稍后再看。'
    } finally {
      clearTimeout(timer)
    }
  }
  if (document.prerendering) document.addEventListener('prerenderingchange',countLoad,{once:true})
  else countLoad()
})()
