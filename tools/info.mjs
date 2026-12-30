const heading=(title,desc)=>`<h1>${title}</h1><p class="lead">${desc}</p>`
export function guide(articles,ui){
  const {grades,badge,methodLink,icon}=ui
  const byId=new Map(articles.map(x=>[x.id,x]))
  return heading('证据指南','有没有证据，首先看研究到底测了什么。活得更久、少生一次病和一次化验值的变化，是三个不同的问题。')+`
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
    <a class="outline" href="../">返回图鉴 ${icon('arrow')}</a>
    </div>`
}
export function about(articles){
  return heading('关于长生志','一本给普通人读的长寿科学图鉴。')+`
    <div class="reading">
      <h2>人能长生不老吗？</h2>
      <p>到目前为止，还没有可靠证据证明人能永生。很多方法的实际价值，是降低某种疾病风险、保留行动能力，或让我们有机会多过几年能照顾自己的生活。</p>
      <p>例如，<a href="https://pubmed.ncbi.nlm.nih.gov/35926549/" target="_blank" rel="noopener noreferrer">一项中国人群研究</a>结合约 49 万人的随访和其他人口数据，估算从 30 岁起，符合五项低风险生活习惯的人与只符合零至一项的人相比，男性平均预期余寿相差约 8.8 年，女性约 8.1 年。这是群体之间的关联，无法保证任何个人多活几年。</p>
      <h2>资料如何收录？</h2>
      <p>本版整理于 2026 年 12 月 30 日。收录 ${articles.length} 种做法与说法，覆盖生活习惯、饮食营养、疾病预防、药物补剂和前沿探索。资料由 AI 辅助检索与撰写，优先引用公共卫生机构、临床指南、系统综述、原始论文和试验登记。纳入一种做法不代表推荐使用。</p>
      <p>这是一份可增补的科普索引，尚未穷尽所有研究，也没有经过临床专家逐条审定。各地指南和适用年龄可能不同。请查看<a href="../guide/">证据指南</a>和<a href="../sources/">参考文献</a>，涉及用药、停药或治疗决定请咨询医生。</p>
      <h2>隐私与纠错</h2>
      <p>图鉴在浏览器里搜索和筛选，收藏只保存在本机。全站通过<a href="https://www.busuanzi.cc/doc.php" target="_blank" rel="noopener noreferrer">不蒜子</a>统计打开次数和估算访客数。打开或刷新页面会发出一次请求，使用固定的图鉴首页地址，不附带文章地址、搜索词、收藏或来源页面。服务提供方可以看到 IP 地址和浏览器请求信息。网络共享、刷新、自动访问或拦截请求都可能影响结果。</p>
      <p>发现引用错误或有新的研究，可以在 <a href="https://github.com/Iphsiibl/changsheng/issues" target="_blank" rel="noopener noreferrer">GitHub 提交更正建议</a>。讨论区对公众开放，请勿提供病历或身份信息。</p>
    </div>`
}
