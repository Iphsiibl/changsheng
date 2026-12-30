'use strict';
(() => {
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const {icon,escape,categories,grades,badge,art,saveBtn,card,refLink}=window.site.ui
const {saved,toggleSaved,copy,storeLocal}=window.site
const homeTitle=document.title
const articles = window.CATALOG
const byId = new Map(articles.map(item=>[item.id,item]))
for(const id of saved) if(!byId.has(id))saved.delete(id)
const search=$('#search'), level=$('#level'), dialog=$('#detail')
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/[\s\-·]/g,'')
const words=s=>s.trim().split(/\s+/).map(normalize)
const index=articles.map(x=>[x.title,x.keywords,x.category,x.summary,x.evidence,x.advice].map(normalize))
let category='全部方法',page=1,route='',view='cards',previous=null
try { if(localStorage.getItem('cs-view')==='list') view='list' } catch {}
function empty(title,lead,action){
  return `<div class="empty">${icon('search')}<h2>${title}</h2><p>${lead}</p>${action}</div>`
}
function matches(){
  const terms=words(search.value)
  return articles.map((item,i)=>{
    if(category!=='全部方法'&&category!==item.category || level.value&&level.value!==item.level) return null
    let score=0
    for(const term of terms){
      if(!term) continue
      const pos=index[i].findIndex(t=>t.includes(term))
      if(pos<0) return null
      score+=pos===0&&index[i][0]===term ? 15:8-pos
    }
    return {item,score}
  }).filter(Boolean).sort((a,b)=>b.score-a.score).map(e=>e.item)
}
function render(){
  const filtered=matches(), size=12, n=Math.ceil(filtered.length/size)
  if(page>n||page<1)page=1
  for(const b of $$('#cats button')) b.setAttribute('aria-pressed',b.textContent===category)
  for(const b of $$('[data-view]')) b.setAttribute('aria-pressed',b.dataset.view===view)
  $('#clear').hidden=!search.value
  $('#selectedLevel').textContent=level.value?grades[level.value][0]:'证据等级'
  $('.selectBox').classList.toggle('isSet',!!level.value)
  $('#matchLine').hidden=!level.value&&category==='全部方法'&&!search.value.trim()
  $('#match').textContent=(search.value.trim()?`“${search.value.trim()}” · `:'')+`找到 ${filtered.length} 种方法`
  $('#results').className='items '+view
  $('#results').innerHTML=filtered.slice((page-1)*size,page*size).map(card).join('')||
    empty('没有匹配的方法','试试更短的关键词，或清除分类和证据等级限制。','<button data-reset class="outline">查看全部方法</button>')
  const btn=(num,txt,label)=>`<button data-page="${num}" aria-label="${label}" ${num===page?'aria-current="page"':''} ${num<1||num>n?'disabled':''}>${txt}</button>`
  let pages=''
  for(let i=1;i<=n;i++){
    if(i===1||i===n||Math.abs(page-i)<=1) pages+=btn(i,i,'第 '+i+' 页')
    else if(i===page-2||i===page+2) pages+='<span>…</span>'
  }
  $('#pager').innerHTML=n<=1?'':btn(page-1,icon('prev'),'上一页')+pages+btn(page+1,icon('next'),'下一页')
}
function reset(){
  category='全部方法'
  level.value=search.value=''
  page=1
  render()
}
function topCatalog(){
  $('#catalog').focus({preventScroll:true})
  $('#catalog').scrollIntoView({block:'start'})
}
$('#total').textContent=articles.length
$('#cats').innerHTML=Object.entries(categories).map(([c,key])=>`<button data-cat="${c}">${icon(key)}${c}</button>`).join('')
for(const [id,[label]] of Object.entries(grades)) level.add(new Option(label,id))
level.onchange=search.oninput=()=>{page=1;render()}
$('#clear').onclick=()=>{search.value='';search.focus();page=1;render()}
$('#searchForm').onsubmit=e=>{e.preventDefault();page=1;render();search.blur();topCatalog()}
document.addEventListener('click',e=>{
  const target=e.target.closest('button, a')
  if(!target) return
  const {cat,save,view:mode,page:num,reset:clear}=target.dataset
  if(cat){category=cat;page=1;render();target.scrollIntoView({inline:'nearest',block:'nearest'})}
  if(save){
    toggleSaved(save)
    if(route==='saved')renderSaved()
  }
  if(mode){view=mode;storeLocal('cs-view',mode);render()}
  if(num){page=Number(num);render();topCatalog()}
  if(clear!==undefined)reset()
  if(target.closest('.hot')){
    category='全部方法';level.value='';search.value=target.textContent;page=1;render()
    if(innerWidth<760) topCatalog()
  }
  if(target.hash==='#home'){reset();window.scrollTo(0,0)}
  if(target.dataset.method&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){
    e.preventDefault()
    previous=target
    location.hash='method/'+target.dataset.method
  }
})
function showArticle(x) {
  document.title=x.title+' · 长生志'
  dialog.innerHTML=`<div class="detailPic">${art(x)}<button id="closeArticle" class="iconBtn" aria-label="关闭详情" autofocus>${icon('close')}</button></div>
    <div class="articleBody">
      <div class="detailTags">${badge(x)}<span>${x.category}</span></div>
      <h2 id="methodTitle">${escape(x.title)}</h2>
      <p class="intro">${escape(x.summary)}</p>
      <h3>研究发现了什么？</h3>
      <p>${escape(x.evidence)}</p>
      <h3>建议与提醒</h3>
      <p>${escape(x.advice)}</p>
      <h3>参考资料 <small>${x.refs.length}</small></h3>
      <ol>${x.refs.map(ref=>`<li>${refLink(ref)}</li>`).join('')}</ol>
      <p class="fine">证据等级只针对文中所述的健康效果。没有任何条目被证实能让人长生不老。请和医生讨论个人用药及治疗。${/120|119/.test(x.advice)?'文中急救电话适用于中国大陆，在其他地区请拨打当地急救电话。':''}</p>
      <div class="detailActions">${saveBtn(x,true)}<button class="outline" id="share">${icon('link')}复制链接</button></div>
      <div id="shared" role="status"></div>
    </div>`
  if(!dialog.open) dialog.showModal()
  document.body.classList.add('noScroll')
  dialog.scrollTop=0
  $('#closeArticle').onclick=closeArticle
  $('#share').onclick=()=>copy(new URL('methods/'+x.id+'/',$('link[rel=canonical]').href).href)
}
function closeArticle(){
  if(previous){history.back()}
  else{history.replaceState(null,'',location.pathname+location.search+'#home');navigate()}
}
dialog.oncancel=e=>{e.preventDefault();closeArticle()}
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) closeArticle()
}
const extra=$('#extra')
const heading=(title,desc)=>`<h1>${title}</h1><p class="lead">${desc}</p>`
function renderSaved(){
  extra.innerHTML=heading('我的收藏',`已收藏 ${saved.size} 种方法，收藏保存在当前浏览器中。`)+(saved.size?
    `<div class="items ${view}">${[...saved].reverse().map(id=>card(byId.get(id))).join('')}</div>`:
    empty('还没有收藏','点一下方法插画右上角的书签，就能在这里找到它。','<a class="outline" href="#home">浏览方法图鉴</a>'))
}
function navigate(){
  let hash=location.hash.slice(1)||'home'
  if(['guide','sources','about'].includes(hash)){
    location.replace(hash+'/'+(location.protocol==='file:'?'index.html':''));return
  }
  const article=hash.startsWith('method/')?byId.get(hash.slice(7)):null
  if(article&&!route){route='home';render()}
  if(!article&&dialog.open){
    dialog.close();document.body.classList.remove('noScroll')
    if(previous?.isConnected)previous.focus({preventScroll:true})
    previous=null
  }
  if(!article&&!['home','saved'].includes(hash)) hash='home'
  const changed=!article&&route!==hash
  if(!article) route=hash
  $('#landing').hidden=route!=='home'
  extra.hidden=route==='home'
  for(const a of $$('.topbar a')) {
    if(a.hash==='#'+route) a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
  if(changed){
    if(route==='home')render()
    else renderSaved()
    window.scrollTo(0,0)
  }
  if(article) showArticle(article)
  else document.title=route==='home'?homeTitle:extra.querySelector('h1').textContent+' · 长生志'
}
window.addEventListener('hashchange',navigate)
window.addEventListener('pageshow',event=>{if(event.persisted)route==='saved'?renderSaved():render()})
navigate()
window.site.enableControls()
})();
