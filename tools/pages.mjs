import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {guide,about} from './info.mjs'
import '../shared.js'

const site='https://iphsiibl.github.io/changsheng/'
const brand='长生志'
const topics={
  '生活习惯':['habits','运动、睡眠与健康长寿','从快走、力量训练到午睡和社交，了解长期保持哪些习惯有助于降低疾病风险，哪些观察结果还不能说明因果。'],
  '饮食营养':['nutrition','长寿饮食与营养证据','地中海饮食怎么吃？间歇性禁食有什么风险？按食物和饮食模式查阅人体研究，看清适用人群和证据局限。'],
  '疾病预防':['prevention','疾病预防与健康寿命','从血压管理、疫苗和癌症筛查到防跌倒和家庭急救，了解哪些人有望受益，以及何时适合与医生讨论。'],
  '药物补剂':['supplements','抗衰老药物与营养补剂','从 NMN、雷帕霉素到维生素和草本产品，逐条区分治疗疾病、改善化验指标和延长寿命，了解潜在风险。'],
  '前沿探索':['research','延寿研究与永生设想','细胞重编程、端粒酶、人体冷冻和意识上传，哪些做过人体试验？哪些还停留在动物实验或设想阶段？']
}
const nameOverrides={
  nmn:'NMN 和 NR 能抗衰老吗？人体研究与补充风险',
  rapamycin:'雷帕霉素能延长人的寿命吗？现有研究和风险',
  metformin:'二甲双胍能让健康人更长寿吗？证据与风险',
  aerobic:'快走多久合适？有氧运动与长寿的研究证据',
  sleep:'成年人睡多久合适？睡眠质量与健康寿命',
  mediterranean:'地中海饮食怎么吃？心血管健康研究与日常搭配',
  'intermittent-fasting':'间歇性禁食能延寿吗？研究证据与注意事项',
  cryonics:'人体冷冻能让人复活吗？低温保存的科学局限',
  reprogramming:'细胞重编程能逆转衰老吗？动物实验与人体试验',
  'mind-upload':'意识上传能实现数字永生吗？技术现状与局限'
}
const {escape:esc,icon}=atlasUI()
const methodPath=x=>'methods/'+x.id+'/'
const topicPath=name=>'topics/'+topics[name][0]+'/'
const publicUrl=path=>site+path
const homeTemplate=readFileSync('tools/home.html','utf8')
const stats=`<div id="stats" hidden>
  <button id="statToggle" type="button" aria-expanded="false" aria-controls="statPanel" aria-label="访问统计">
    <svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12c5-9 15-9 20 0-5 9-15 9-20 0Z"/><circle cx="12" cy="12" r="3"/></svg>
    <span class="statCaption">累计打开</span><span id="statViews">访问统计</span><span class="statUnit">次</span>
  </button>
  <div id="statPanel" hidden>
    <strong>全站访问统计</strong>
    <p id="statLoading" role="status">正在获取访问统计…</p>
    <dl id="statTotals" hidden>
      <div><dt>累计打开次数</dt><dd id="fullViews"></dd></div>
      <div><dt>访客数（估算）</dt><dd id="statVisitors"></dd></div>
    </dl>
    <p>自 2026 年 12 月 31 日起统计。打开或刷新网页各记一次。共享网络、重复访问和拦截请求会影响访客估算。</p>
  </div>
</div>`

function layout({path,title,description,content,type='WebPage',image='assets/mountains.webp',schema={},trail=[]}){
  const home=path===''
  const root='../'.repeat(path.split('/').length-1)
  const url=publicUrl(path)
  const heading=title+'｜'+brand
  const picture=publicUrl(home?'assets/preview.jpg':image)
  const graph=[{'@type':type,'@id':url+'#content',url,name:title,description,image:picture,
    inLanguage:'zh-CN',isPartOf:{'@type':'WebSite',name:brand,url:site},...schema}]
  if(home)graph.push({'@type':'WebSite',name:brand,url:site,inLanguage:'zh-CN'})
  else graph.push({'@type':'BreadcrumbList',itemListElement:[[brand,''],...trail,[title,path]].map(([name,p],i)=>({
    '@type':'ListItem',position:i+1,name,item:publicUrl(p)
  }))})
  const structured=JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')
  const brandLink=home?'#home':root
  const navigation=[['方法图鉴',''],['证据指南','guide/'],['参考文献','sources/'],['关于本站','about/']]
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#fcfaf4">
  <title>${esc(heading)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta property="og:type" content="${type==='Article'?'article':'website'}">
  <meta property="og:site_name" content="${brand}">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:title" content="${esc(heading)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="${picture}">
  <meta property="og:url" content="${url}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(heading)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${picture}">
  <link rel="icon" href="${root}assets/logo.svg" type="image/svg+xml">
  <link rel="sitemap" type="application/xml" href="${site}sitemap.xml">
  ${home?'<link rel="preload" href="assets/mountains.webp" as="image" fetchpriority="high">':''}
  <link rel="stylesheet" href="${root}styles.css?v=2">
  <script type="application/ld+json">${structured}</script>
  <script defer src="${root}shared.js"></script>
  <script defer src="${root}site.js?v=2"></script>
  ${home?'<script defer src="assets/catalog.js"></script>\n  <script defer src="app.js?v=2"></script>':''}
  <script defer src="${root}stats.js"></script>
  <noscript><style>.filters,.pin,.savedLink,#menu,#searchForm,.hot,.detailActions,.refSearch,#toTop{display:none} @media(max-width:760px){.topbar{flex-wrap:wrap;height:auto;padding-block:10px}#nav{display:flex;position:static;padding:0;box-shadow:none;width:100%;justify-content:space-between;gap:3px}}</style></noscript>
</head>
<body data-root="${root}">
<a class="skip" href="#${home?'catalog':'main'}">跳到正文</a>
<header class="mast">
  <div class="wrap topbar">
    <a class="brand" href="${brandLink}" aria-label="长生志首页"><img src="${root}assets/logo.svg" width="42" height="42" alt="">长生志</a>
    <nav id="nav" aria-label="主导航">
      ${navigation.map(([name,p])=>`<a href="${p?root+p:brandLink}"${p===path?' aria-current="page"':''}>${name}</a>`).join('')}
    </nav>
    ${stats}
    <a class="savedLink" href="${root}#saved" aria-label="我的收藏">${icon('bookmark')}<span class="savedText">我的收藏</span><span id="savedN"></span></a>
    <button id="menu" class="iconBtn" aria-label="导航菜单" aria-controls="nav" aria-expanded="false">${icon('menu')}</button>
  </div>
</header>
${content}
<footer>
  <div class="wrap directories"><strong>按主题浏览</strong>
    ${Object.keys(topics).map(name=>`<a href="${root+topicPath(name)}">${name}</a>`).join('')}
    <a href="${root}sitemap.xml">网站地图</a>
  </div>
  <div class="wrap">
    <span>长生志 <span class="sep">·</span> 科普资料仅供参考，不能替代医生的诊断和治疗。</span>
    <a href="${root}guide/">证据指南</a><a href="${root}sources/">参考文献</a>
    <button id="toTop">回到顶部 ${icon('up')}</button>
  </div>
</footer>
<div id="notice" role="status" hidden></div>
</body>
</html>
`.replace(/<i data-icon="(\w+)"><\/i>/g,(_,key)=>icon(key))
}

const itemList=list=>({'@type':'ItemList',itemListElement:list.map((x,i)=>({
  '@type':'ListItem',position:i+1,name:x.title,url:publicUrl(methodPath(x))
}))})
function articlePage(x,siblings,ui){
  const path=methodPath(x)
  const image='assets/art/'+x.art+'.webp'
  const i=siblings.indexOf(x)
  const others=[1,2,3].map(offset=>siblings[(i+offset)%siblings.length])
  const title=nameOverrides[x.id]||x.title+' · '+x.category+'的研究证据与注意事项'
  const description=x.title+' · '+ui.grades[x.level][0]+'。'+x.summary
  const content=`<main id="main" class="paper wrap">
  <div class="crumbs"><a href="../../">长生志</a>${icon('next')}<a href="../../${topicPath(x.category)}">${x.category}</a>${icon('next')}<span>${esc(x.title)}</span></div>
  <article class="story">
    <div class="storyHeader">
      <div><a href="../../guide/" aria-label="查看证据等级说明">${ui.badge(x)}</a>
        <h1 id="methodTitle">${esc(x.title)}</h1>
        <p>${esc(x.summary)}</p>
      </div>
      <img src="../../${image}" fetchpriority="high" alt="">
    </div>
    <div class="storyBody">
      <h2>研究发现了什么？</h2>
      <p>${esc(x.evidence)}</p>
      <h2>建议与提醒</h2>
      <p>${esc(x.advice)}</p>
      <h2 id="references">参考资料</h2>
      <ol>${x.refs.map(ref=>`<li>${ui.refLink(ref)}</li>`).join('')}</ol>
      <p class="editorial">长生志 · 资料整理于 <time datetime="2026-12-30">2026 年 12 月 30 日</time>，由 AI 辅助撰写，未经过临床专家逐条审定。证据等级仅针对文中所述的健康效果。${/120|119/.test(x.advice)?'文中急救电话适用于中国大陆。':''}<a href="../../about/">资料收录与纠错</a></p>
      <div class="detailActions">${ui.saveBtn(x,true)}<button class="outline" id="share">${icon('link')}复制链接</button></div>
      <div id="shared" role="status"></div>
    </div>
  </article>
  <section class="further">
    <h2>继续了解${x.category}</h2>
    <div>${others.map(m=>`<a href="../../${methodPath(m)}"><img width="86" height="50" loading="lazy" src="../../assets/art/${m.art}.webp" alt="">${esc(m.title)} ${icon('arrow')}</a>`).join('')}</div>
    <a href="../../" class="outline">浏览全部方法 ${icon('arrow')}</a>
  </section>
</main>`
  return {path,title,description,content,image,trail:[[x.category,topicPath(x.category)]],type:'Article',
    schema:{headline:x.title,articleSection:x.category,mainEntityOfPage:publicUrl(path),datePublished:'2026-12-31',
      author:{'@type':'Organization',name:brand,url:site+'about/'},citation:x.refs.map(([name,url])=>({'@type':'CreativeWork',name,url}))}}
}

function bibliography(articles,ui){
  const refs=new Map()
  for(const item of articles)for(const [label,url] of item.refs){
    if(!refs.has(url))refs.set(url,{label,items:[]})
    refs.get(url).items.push(item)
  }
  return `<h1>参考文献</h1>
    <p class="lead">共整理 ${refs.size} 个不同的资料链接。点击文献标题查看原文，点击方法名称回到相关解读。</p>
    <label class="refSearch">${icon('search')}<input type="search" placeholder="搜索期刊、机构、方法或网址" aria-label="搜索参考文献"></label>
    <p id="refCount" role="status"></p>
    <ol id="refList">${[...refs].map(([url,{label,items}])=>`
      <li data-terms="${esc(items.map(x=>x.keywords).join(' '))}">${ui.refLink([label,url])}<div class="related"><span>${new URL(url).hostname.replace(/^www\./,'')}</span>${items.map(ui.methodLink).join('')}</div></li>`).join('')}
    </ol>`
}

export function buildPages(articles){
  const paths=[]
  function write(page){
    const dir=page.path||'.'
    mkdirSync(dir,{recursive:true})
    // Static links work immediately. Controls wait for their event handlers.
    const html=layout(page).replace(/^[ \t]+$/gm,'')
      .replace(/<(button|input|select)\b/g,'<$1 disabled data-await-js')
    writeFileSync(dir+'/index.html',html)
    paths.push(page.path)
  }
  const featured=articles.slice(0,12)
  write({path:'',title:'长生方法图鉴，'+articles.length+' 种延寿与抗衰老方法的科学证据',
    description:'从运动、饮食、睡眠到 NMN、雷帕霉素与细胞重编程，查阅 '+articles.length+' 种长寿方法的研究证据、适用人群和风险，每条附原始论文、试验登记或权威指南。',
    type:'CollectionPage',schema:{mainEntity:itemList(featured)},
    content:homeTemplate.replace('{{total}}',articles.length)
      .replace('{{cards}}',featured.map(atlasUI().card).join('\n')).trim()+
      '\n<dialog id="detail" aria-labelledby="methodTitle"></dialog>'})
  const ui=atlasUI('../../')
  for(const [name,[,label,description]] of Object.entries(topics)){
    const list=articles.filter(x=>x.category===name)
    const title=label+'，'+list.length+' 篇科普解读'
    write({path:topicPath(name),title,description,type:'CollectionPage',schema:{mainEntity:itemList(list)},
      content:`<main class="wrap topic" id="main">
        <div class="crumbs"><a href="../../">长生志</a>${icon('next')}${name}</div>
        <h1>${label}</h1><p class="lead">${description}</p>
        <div class="items cards">${list.map(ui.card).join('\n')}</div>
      </main>`})
    for(const item of list)write(articlePage(item,list,ui))
  }
  const infoUI=atlasUI('../')
  for(const [path,title,description,type,html] of [
    ['guide/','怎么看抗衰老研究？长寿科学证据分级指南','看懂延寿新闻的关键。分辨动物实验、人体研究、疾病风险和化验指标，了解图鉴的四档证据等级。','WebPage',guide(articles,infoUI)],
    ['sources/','长寿与衰老研究参考文献索引','从研究机构、指南、期刊或方法名称查找长寿科学原始资料，核对具体研究的人群、结论和适用范围。','CollectionPage',bibliography(articles,infoUI)],
    ['about/','关于长生志与资料收录原则','了解这本长寿科学图鉴的整理方式、研究局限、访问统计与隐私说明，提交内容纠错和新的研究。','AboutPage',about(articles)]
  ])write({path,title,description,type,content:`<main id="main" class="wrap"><div id="extra">${html}</div></main>`})
  const urls=paths.map(p=>'  <url><loc>'+publicUrl(p)+'</loc></url>').join('\n')
  writeFileSync('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`)
  console.log(paths.length+' static pages and sitemap.xml')
}
