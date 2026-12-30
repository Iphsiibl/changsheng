'use strict'
;(() => {
  const $ = selector => document.querySelector(selector)
  const root = document.body.dataset.root
  const saved = new Set()
  const ui = atlasUI(root,saved)
  const {icon,saveLabel}=ui
  function sync() {
    try {
      const ids = JSON.parse(localStorage.getItem('cs-saved') || '[]')
      if (Array.isArray(ids)) {
        saved.clear()
        for (const id of ids) if(typeof id==='string'&&/^[a-z0-9-]+$/.test(id)) saved.add(id)
      }
    } catch {}
    update()
  }
  function update() {
    $('#savedN').textContent=saved.size||''
    for(const b of document.querySelectorAll('[data-save]')){
      const id=b.dataset.save
      b.setAttribute('aria-pressed',saved.has(id))
      const title=b.closest('.card')?.querySelector('h2')?.textContent || $('#methodTitle')?.textContent || ''
      b.setAttribute('aria-label',saveLabel(id)+title)
      b.title=saveLabel(id)
      if(!b.classList.contains('pin')) b.innerHTML=icon('bookmark')+saveLabel(id)
    }
  }
  function storeLocal(key,value){
    try{ localStorage.setItem(key,value) }
    catch {
      const msg=$('#notice')
      msg.textContent='浏览器限制了存储，本次更改仅在此页有效'
      msg.hidden=false
      setTimeout(()=>msg.hidden=true,3000)
    }
  }
  function toggleSaved(id){
    if(saved.has(id))saved.delete(id)
    else saved.add(id)
    storeLocal('cs-saved',JSON.stringify([...saved]))
    update()
  }
  async function copy(url){
    const shared=$('#shared')
    try{
      await navigator.clipboard.writeText(url)
      shared.textContent='链接已复制'
    } catch {
      shared.innerHTML='<label>复制这个网址 <input readonly></label>'
      const el=$('#shared input');el.value=url;el.select()
    }
  }
  function closeMenu(){
    $('#nav').classList.remove('show')
    $('#menu').setAttribute('aria-expanded','false')
  }
  $('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('show'))
  $('#toTop').onclick=()=>window.scrollTo(0,0)
  document.addEventListener('click',e=>{
    if(!e.target.closest('#menu'))closeMenu()
    const button=e.target.closest('[data-save]')
    if(button&&!$('#landing'))toggleSaved(button.dataset.save)
    if(location.protocol==='file:'&&!e.defaultPrevented){
      const a=e.target.closest('a[href]')
      if(a?.href.startsWith('file:')&&new URL(a.href).pathname.endsWith('/')&&!(a.dataset.method&&$('#landing'))){
        const dest=new URL(a.href);dest.pathname+='index.html';a.href=dest.href
      }
    }
  })
  document.addEventListener('keydown',e=>{if(e.key==='Escape') closeMenu()})
  if($('#share')) $('#share').onclick=()=>copy($('link[rel=canonical]').href)
  const search=$('.refSearch input')
  if(search){
    const entries=[...document.querySelectorAll('#refList li')]
    const texts=entries.map(e=>(e.textContent+' '+e.dataset.terms+' '+e.querySelector('.reference').href).normalize('NFKC').toLowerCase())
    function filter(){
      const terms=search.value.trim().normalize('NFKC').toLowerCase().split(/\s+/)
      let matches=0
      entries.forEach((entry,i)=>{
        entry.hidden=!terms.every(t=>texts[i].includes(t))
        if(!entry.hidden)matches++
      })
      $('#refCount').textContent=!search.value?'':matches?'找到 '+matches+' 条参考资料':'没有匹配的参考资料，试试更短的词。'
    }
    search.oninput=filter
    window.addEventListener('pageshow',filter)
  }
  sync()
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
  window.addEventListener('storage',e=>{if(e.key==='cs-saved')sync()})
  function enableControls(){
    for (const el of document.querySelectorAll('[data-await-js]')){
      el.disabled=false
      el.removeAttribute('data-await-js')
    }
  }
  window.site={ui,saved,toggleSaved,storeLocal,copy,enableControls}
  if(!$('#landing'))enableControls()
})()
