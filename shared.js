'use strict'
// Pure HTML shared by the build and the interactive catalogue.
globalThis.atlasUI = (root='',saved=new Set())=>{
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
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const categories = {'全部方法':'layers','生活习惯':'leaf','饮食营养':'bowl','疾病预防':'heart','药物补剂':'pill','前沿探索':'flask'}
const grades = {
  A:['证据较强','权威指南或较扎实的人体研究支持某种明确的健康收益。要看研究针对谁，获益可能是减少疾病、改善功能，也可能是降低死亡风险。'],
  B:['证据有限','一些人体研究发现有益的关联或局部效果，但研究之间有分歧，或难以排除其他因素。例如，爱走路的人也可能本来就更健康。'],
  C:['初步研究','主要依据来自动物实验、小型人体研究或化验指标。能否让人少生病、活得更久，还缺少可靠答案。'],
  D:['缺乏支持','没有可靠证据支持文中所说的延寿用途，或已有研究提示无效或有风险。某些药物用于治疗特定疾病时仍然有价值。']
}
const badge=x=>`<span class="grade level${x.level}"><span></span>${grades[x.level][0]}</span>`
const art=x=>`<img class="art" alt="" src="${root}assets/art/${x.art}.webp" loading="lazy">`
const saveLabel=id=>saved.has(id)?'取消收藏':'收藏'
const saveBtn=(x,full=false)=>{const {id}=x;return `<button type="button" data-save="${id}" class="${full?'outline':'pin'}" aria-pressed="${saved.has(id)}" aria-label="${saveLabel(id)}${escape(x.title)}" title="${saveLabel(id)}">${icon('bookmark')}${full?saveLabel(id):''}</button>`}
function card(x){
  return `<article class="card">
    <div class="image">${art(x)}${badge(x)}</div>
    <div class="copy">
      <h2>${methodLink(x)}</h2>
      <p>${escape(x.summary)}</p>
      <div class="meta"><span>${icon(categories[x.category])}${x.category}</span><span>${icon('book')}${x.refs.length} 篇参考</span>${icon('arrow')}</div>
    </div>
    ${saveBtn(x)}
  </article>`
}
const refLink=([label,url])=>`<a class="reference" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)} ${icon('out')}</a>`
const methodLink=x=>`<a href="${root}methods/${x.id}/" data-method="${x.id}">${escape(x.title)}</a>`
return {icon,escape,categories,grades,badge,art,saveBtn,saveLabel,card,refLink,methodLink}
}
