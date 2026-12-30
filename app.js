'use strict';
(() => {
const $ = s => document.querySelector(s)
const $$ = s => [...document.querySelectorAll(s)]
const icons = {
  bookmark:'M6 4Q6 3 7 3H17Q18 3 18 4V21L12 17 6 21Z',
  search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0M16 16l5 5',
  close:'M6 6 18 18M6 18 18 6', menu:'M3 6H21M3 12H21M3 18H21',
  down:'M6 9 12 15 18 9', up:'M5 11 12 4 19 11M12 4V20', next:'M9 6 15 12 9 18', prev:'M15 6 9 12 15 18',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M3 5h2m4 0h12M3 12h2m4 0h12M3 19h2m4 0h12',
  filter:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  layers:'M2 7 12 2 22 7 12 12ZM2 12l10 5 10-5M2 17l10 5 10-5',
  leaf:'M20 3C16 6 6 2 4 12Q3 20 11 20C21 20 21 7 20 3ZM3 22Q7 14 15 10',
  bowl:'M2 11H22Q21 18 15 19L14 21H10L9 19Q3 18 2 11ZM5 11Q4 6 9 7M9 11Q8 7 13 7Q16 7 16 11M15 8Q19 5 20 11M10 6Q8 2 5 3Q6 7 10 6ZM14 7l5-5',
  heart:'M20 13q4-7-1-9-4-2-7 2Q9 2 5 4 0 6 4 13M6 16l6 5 6-5M2 12h6l2-4 3 8 2-4h7',
  pill:'M4 12 12 4A5.7 5.7 0 0 1 20 12L12 20A5.7 5.7 0 0 1 4 12ZM8 8l8 8',
  flask:'M8 3h8M10 3v6L3 19q-1 2 2 2h14q3 0 2-2L14 9V3M7 14h10',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  out:'M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M10 14 21 3m-8 0h8v8',
  book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  link:'M10 13a4 4 0 0 0 6 0l4-4a4.3 4.3 0 1 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4.3 4.3 0 1 0 6 6l2-2'
}
const icon = key => `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const categories = {'全部方法':'layers','生活习惯':'leaf','饮食营养':'bowl','疾病预防':'heart','药物补剂':'pill','前沿探索':'flask'}
const grades = {
  A:['证据较强','权威指南或较扎实的人体研究支持某种明确的健康收益。要看研究针对谁，获益可能是减少疾病、改善功能，也可能是降低死亡风险。'],
  B:['证据有限','一些人体研究发现有益的关联或局部效果，但研究之间有分歧，或难以排除其他因素。例如，爱走路的人也可能本来就更健康。'],
  C:['初步研究','主要依据来自动物实验、小型人体研究或化验指标。能否让人少生病、活得更久，还缺少可靠答案。'],
  D:['缺乏支持','没有可靠证据支持文中所说的延寿用途，或已有研究提示无效或有风险。某些药物用于治疗特定疾病时仍然有价值。']
}
const articles = window.CATALOG
const byId = new Map(articles.map(item=>[item.id,item]))
const references = new Map()
articles.forEach(item=>item.refs.forEach(([label,url])=>{
  if (!references.has(url)) references.set(url,{label,items:[]})
  references.get(url).items.push(item)
}))
const search=$('#search'), level=$('#level'), dialog=$('#detail')
const normalize=s=>s.toLowerCase().normalize('NFKC').replace(/[\s\-·]/g,'')
const words=s=>s.trim().split(/\s+/).map(normalize)
const index=articles.map(x=>[x.title,x.keywords,x.category,x.summary,x.evidence,x.advice].map(normalize))
let category='全部方法',page=1,route='',current='',view='cards',saved=new Set(),timer,previous=null
try {
  const list=JSON.parse(localStorage.getItem('cs-saved') || '[]')
  saved=new Set(list.filter(id=>byId.has(id)))
  if(localStorage.getItem('cs-view')==='list') view='list'
} catch {}
const updateCount=()=>$('#savedN').textContent=saved.size||''
function storeLocal(key,value){
  try{localStorage.setItem(key,value)}
  catch{notice('浏览器限制了存储，本次更改仅在此页有效')}
}
function notice(text){
  const el=$('#notice')
  el.textContent=text
  el.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>el.hidden=true,2200)
}
const badge=x=>`<span class="grade level${x.level}"><span></span>${grades[x.level][0]}</span>`
const art=x=>`<img class="art" alt="" src="assets/art/${x.art}.webp" loading="lazy">`
const saveLabel=id=>saved.has(id)?'取消收藏':'收藏'
const saveBtn=(id,full=false)=>`<button type="button" data-save="${id}" class="${full?'outline':'pin'}" aria-pressed="${saved.has(id)}" aria-label="${saveLabel(id)}${escape(byId.get(id).title)}" title="${saveLabel(id)}">${icon('bookmark')}${full?saveLabel(id):''}</button>`
function card(x){
  return `<article class="card">
    <div class="image">${art(x)}${badge(x)}</div>
    <div class="copy">
      <h2><a href="#method/${x.id}">${escape(x.title)}</a></h2>
      <p>${escape(x.summary)}</p>
      <div class="meta"><span>${icon(categories[x.category])}${x.category}</span><span>${icon('book')}${x.refs.length} 篇参考</span>${icon('arrow')}</div>
    </div>
    ${saveBtn(x.id)}
  </article>`
}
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
$('#toTop').onclick=()=>window.scrollTo(0,0)
function closeMenu(){
  $('#nav').classList.remove('show')
  $('#menu').setAttribute('aria-expanded','false')
}
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('show'))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') closeMenu()
})
function toggleSaved(id) {
  if(saved.has(id))saved.delete(id)
  else saved.add(id)
  storeLocal('cs-saved',JSON.stringify([...saved]))
  updateCount()
  if(route==='saved') renderSaved()
  for(const b of $$('[data-save]')) if(b.dataset.save===id) {
    b.setAttribute('aria-pressed',saved.has(id))
    b.setAttribute('aria-label',saveLabel(id)+byId.get(id).title)
    b.title=saveLabel(id)
    if(b.closest('dialog')) b.innerHTML=icon('bookmark')+saveLabel(id)
  }
}
document.addEventListener('click',e=>{
  if(!e.target.closest('#menu'))closeMenu()
  const target=e.target.closest('button, a')
  if(!target) return
  const {cat,save,view:mode,page:num,reset:clear}=target.dataset
  if(cat){category=cat;page=1;render();target.scrollIntoView({inline:'nearest',block:'nearest'})}
  if(save) toggleSaved(save)
  if(mode){view=mode;storeLocal('cs-view',mode);render()}
  if(num){page=Number(num);render();topCatalog()}
  if(clear!==undefined)reset()
  if(target.closest('.hot')){
    category='全部方法';level.value='';search.value=target.textContent;page=1;render()
    if(innerWidth<760) topCatalog()
  }
  if(target.hash==='#home'){reset();window.scrollTo(0,0)}
  if(target.hash?.startsWith('#method/'))previous=target
})
const refLink=([label,url])=>`<a class="reference" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ${icon('out')}</a>`
const methodLink=x=>`<a href="#method/${x.id}">${escape(x.title)}</a>`
function showArticle(x) {
  current=x.id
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
      <div class="detailActions">${saveBtn(x.id,true)}<button class="outline" id="share">${icon('link')}复制链接</button></div>
      <div id="shared" role="status"></div>
    </div>`
  if(!dialog.open) dialog.showModal()
  document.body.classList.add('noScroll')
  dialog.scrollTop=0
  $('#closeArticle').onclick=closeArticle
  $('#share').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(location.href)
      $('#shared').textContent='链接已复制'
    }catch{
      $('#shared').innerHTML='<label>复制这个网址 <input readonly></label>'
      const el=$('#shared input');el.value=location.href;el.select()
    }
  }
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
function sourcePage(){
  extra.innerHTML=heading('参考文献',`共整理 ${references.size} 个不同的资料链接。点击文献标题查看原文，点击方法名称回到相关解读。`)+`
    <label class="refSearch">${icon('search')}<input type="search" placeholder="搜索期刊、机构、方法或网址" aria-label="搜索参考文献"></label>
    <p id="refCount" role="status"></p><ol id="refList"></ol>`
  const input=$('.refSearch input')
  function findRefs(){
    const terms=words(input.value)
    const refs=[...references].filter(([url,{label,items}])=>{
      const str=normalize([url,label,...items.map(x=>x.title+' '+x.keywords)].join(' '))
      return terms.every(t=>str.includes(t))
    })
    $('#refCount').textContent=input.value?(refs.length?`找到 ${refs.length} 条参考资料`:'没有匹配的参考资料，试试更短的词。'):''
    $('#refList').innerHTML=refs.map(([url,{label,items}])=>`<li>${refLink([label,url])}<div class="related"><span>${new URL(url).hostname.replace(/^www\./,'')}</span>${items.map(methodLink).join('')}</div></li>`).join('')
  }
  input.oninput=findRefs
  findRefs()
}
function guidePage(){
  extra.innerHTML=heading('证据指南','有没有证据，首先看研究到底测了什么。活得更久、少生一次病和一次化验值的变化，是三个不同的问题。')+`
    <div class="reading">
    <h2>图鉴怎样分级？</h2>
    <p>这是本站为方便阅读制定的四档标记。每一档都针对条目描述的用途，不等于对一个人用药、运动或就医的推荐强度。</p>
    ${Object.entries(grades).map(([key,[,desc]])=>{
      const sample=byId.get(({A:'aerobic',B:'steps',C:'telomerase',D:'young-plasma'})[key])
      return `<section class="explain">${badge({level:key})}<div>${desc}<p>阅读示例 · ${methodLink(sample)}</p></div></section>`
    }).join('')}
    <h2>如何读懂“延寿”新闻？</h2>
    <h3>研究的对象是谁？</h3><p>小鼠、处在特定风险中的患者和健康成年人，能得到的好处与承担的风险可能完全不同。先找和自己情况相近的研究对象。</p>
    <h3>比较的两组人有什么不同？</h3><p>观察研究可以找到线索，但常运动的人可能也更少吸烟。随机分组能减少部分干扰，还得看人数、随访多久，以及研究结果是否一致。</p>
    <h3>“风险降低一半”实际差多少？</h3><p>举个假设的例子，同一段时间内每 100 人中原有 2 人发病，后来只有 1 人。相对风险降低了 50%，实际是每 100 人少 1 人发病。它不能换算成多活 50% 的时间。</p>
    <h3>指标变年轻，等于本人变年轻吗？</h3><p>未必。${methodLink(byId.get('epigenetic-clocks'))}用一组标记估算年龄。想知道一个人能否更久地生活自理，需要直接跟踪行动能力、疾病和生存等结果。</p>
    <a class="outline" href="#home">返回图鉴 ${icon('arrow')}</a>
    </div>`
}
function aboutPage(){
  extra.innerHTML=heading('关于长生志','一本给普通人读的长寿科学图鉴。')+`
    <div class="reading">
      <h2>人能长生不老吗？</h2>
      <p>到目前为止，还没有可靠证据证明人能永生。很多方法的实际价值，是降低某种疾病风险、保留行动能力，或让我们有机会多过几年能照顾自己的生活。</p>
      <p>例如，<a href="https://pubmed.ncbi.nlm.nih.gov/35926549/" target="_blank" rel="noopener noreferrer">一项中国人群研究</a>结合约 49 万人的随访和其他人口数据，估算从 30 岁起，符合五项低风险生活习惯的人与只符合零至一项的人相比，男性平均预期余寿相差约 8.8 年，女性约 8.1 年。这是群体之间的关联，无法保证任何个人多活几年。</p>
      <h2>资料如何收录？</h2>
      <p>本版整理于 2026 年 12 月 30 日。收录 ${articles.length} 种做法与说法，覆盖生活习惯、饮食营养、疾病预防、药物补剂和前沿探索。资料由 AI 辅助检索与撰写，优先引用公共卫生机构、临床指南、系统综述、原始论文和试验登记。纳入一种做法不代表推荐使用。</p>
      <p>这是一份可增补的科普索引，尚未穷尽所有研究，也没有经过临床专家逐条审定。各地指南和适用年龄可能不同。请查看<a href="#guide">证据指南</a>和<a href="#sources">参考文献</a>，涉及用药、停药或治疗决定请咨询医生。</p>
      <h2>隐私与纠错</h2>
      <p>图鉴在你的浏览器中进行搜索和筛选，收藏记录保存在本机。本站不设账户，也不接入分析脚本。访问外部资料时，适用相应网站的隐私规则。</p>
      <p>发现引用错误或有新的研究，可以在 <a href="https://github.com/Iphsiibl/changsheng/issues" target="_blank" rel="noopener noreferrer">GitHub 提交更正建议</a>。讨论区对公众开放，请勿提供病历或身份信息。</p>
    </div>`
}
function navigate(){
  let hash=location.hash.slice(1)||'home'
  const article=hash.startsWith('method/')?byId.get(hash.slice(7)):null
  if(article&&!route){route='home';render()}
  if(!article&&dialog.open){
    dialog.close();document.body.classList.remove('noScroll')
    current=''
    if(previous?.isConnected)previous.focus({preventScroll:true})
    previous=null
  }
  if(!article&&!['home','saved','guide','sources','about'].includes(hash)) hash='home'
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
    else ({saved:renderSaved,sources:sourcePage,guide:guidePage,about:aboutPage})[route]()
    window.scrollTo(0,0)
  }
  if(article) showArticle(article)
  else document.title=route==='home'?'长生志 · 长生方法图鉴':extra.querySelector('h1').textContent+' · 长生志'
}
updateCount()
window.addEventListener('hashchange',navigate)
navigate()
})();
