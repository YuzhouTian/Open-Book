import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createLexicon} from '../src/lexicon.ts'
import {createLexicon as old} from './baseline-021.ts'
const data=readFileSync('dist/cedict.txt','utf8')
const examples=[
'研究 生命 的 起源|yán jiū shēng mìng de qǐ yuán',
'他 是 研究生|tā shì yán jiū shēng',
'南京市 長江 大橋|nán jīng shì cháng jiāng dà qiáo',
'上海 市长 今天 讲话|shàng hǎi shì zhǎng jīn tiān jiǎng huà',
'北京 市场 价格 稳定|běi jīng shì chǎng jià gé wěn dìng',
'银行 行长 发表 声明|yín háng háng zhǎng fā biǎo shēng míng',
'他 得 去 医院|tā děi qù yī yuàn',
'你 跑 得 真 快|nǐ pǎo de zhēn kuài',
'她 慢慢 地 走|tā màn màn de zǒu',
'孩子 睡着 了|hái zi shuì zháo le',
'他 笑 著 說|tā xiào zhe shuō',
'請 把 錢 還給 他|qǐng bǎ qián huán gěi tā',
'他 還 要 買 書|tā hái yào mǎi shū',
'这 张 票 很 便宜|zhè zhāng piào hěn pián yi',
'今天 是 星期一|jīn tiān shì xīng qī yī',
'我 想 看看 这个|wǒ xiǎng kàn kan zhè ge',
'有 空 给 我 打电话|yǒu kòng gěi wǒ dǎ diàn huà',
'我 在 等 公交车|wǒ zài děng gōng jiāo chē',
'這 是 我 的 朋友|zhè shì wǒ de péng you',
'他 是 中国 人|tā shì zhōng guó rén',
'我们 明天 见面 吧|wǒ men míng tiān jiàn miàn ba',
'他 為 什麼 要 走|tā wèi shén me yào zǒu',
'她 的 頭髮 很 漂亮|tā de tóu fa hěn piào liang',
'这 是 一 家 公司|zhè shì yì jiā gōng sī',
'我 不 喜欢 下雨|wǒ bù xǐ huan xià yǔ',
'你 能 说 中文 吗|nǐ néng shuō zhōng wén ma',
'这个 项目 很 重要|zhè ge xiàng mù hěn zhòng yào',
'我 需要 一 杯 水|wǒ xū yào yì bēi shuǐ',
'老師 教 我們 中文|lǎo shī jiāo wǒ men zhōng wén',
'请 再 说 一 遍|qǐng zài shuō yí biàn'
]
const holdout=[
'台北 市長 宣布 新 政策|tái běi shì zhǎng xuān bù xīn zhèng cè',
'我 得 回家 了|wǒ děi huí jiā le',
'妹妹 唱 得 很 好|mèi mei chàng de hěn hǎo',
'她 高兴 地 笑 了|tā gāo xìng de xiào le',
'今天 下午 有 空 吗|jīn tiān xià wǔ yǒu kòng ma',
'他 在 研究 历史|tā zài yán jiū lì shǐ',
'他 正在 看 電視|tā zhèng zài kàn diàn shì',
'我 給 你 發 消息|wǒ gěi nǐ fā xiāo xi',
'请 在 这里 等 我|qǐng zài zhè lǐ děng wǒ',
'这 本 小说 很 有意思|zhè běn xiǎo shuō hěn yǒu yì si',
'我们 一起 坐 地铁|wǒ men yì qǐ zuò dì tiě',
'最近 房价 上涨|zuì jìn fáng jià shàng zhǎng',
'他 在 銀行 上班|tā zài yín háng shàng bān',
'北京 的 春天 很 短|běi jīng de chūn tiān hěn duǎn',
'你 明天 能 来 吗|nǐ míng tiān néng lái ma',
'她 是 小學 老師|tā shì xiǎo xué lǎo shī',
'家长 关心 孩子 的 成绩|jiā zhǎng guān xīn hái zi de chéng jì',
'他 打算 去 旅行|tā dǎ suàn qù lǚ xíng',
'你 可以 先 走|nǐ kě yǐ xiān zǒu',
'他們 都 愛 聽 音樂|tā men dōu ài tīng yīn yuè',
'我 正在 学习 汉语|wǒ zhèng zài xué xí hàn yǔ',
'请 给 我 一 张 地图|qǐng gěi wǒ yì zhāng dì tú',
'天气 变 冷 了|tiān qì biàn lěng le',
'我 不是 本地人|wǒ bú shì běn dì rén',
'謝謝 你 的 幫忙|xiè xie nǐ de bāng máng',
'中国 经济 继续 增长|zhōng guó jīng jì jì xù zēng zhǎng',
'你 最 喜歡 哪 個 城市|nǐ zuì xǐ huan nǎ ge chéng shì',
'明天 的 会议 取消 了|míng tiān de huì yì qǔ xiāo le',
'妹妹 在 家 写 作业|mèi mei zài jiā xiě zuò yè',
'我 想 买 一 双 鞋|wǒ xiǎng mǎi yì shuāng xié'
]
const longer=[
 '公司 表示 明年 将 继续 扩大 生产 规模|gōng sī biǎo shì míng nián jiāng jì xù kuò dà shēng chǎn guī mó',
 '如果 明天 下雨 我们 就 在 家 看 电影|rú guǒ míng tiān xià yǔ wǒ men jiù zài jiā kàn diàn yǐng',
 '銀行 宣布 下個 月 開始 調整 利率|yín háng xuān bù xià ge yuè kāi shǐ tiáo zhěng lì lǜ',
 '昨天 晚上 我 睡 得 不 太 好|zuó tiān wǎn shang wǒ shuì de bú tài hǎo',
 '他 得 先 去 車站 接 一 個 朋友|tā děi xiān qù chē zhàn jiē yí ge péng you',
 '医生 建议 他 每天 至少 走 半 个 小时|yī shēng jiàn yì tā měi tiān zhì shǎo zǒu bàn ge xiǎo shí',
 '這 家 餐廳 的 東西 又 好吃 又 便宜|zhè jiā cān tīng de dōng xi yòu hǎo chī yòu pián yi',
 '我 已经 把 借 来 的 书 还给 图书馆 了|wǒ yǐ jīng bǎ jiè lái de shū huán gěi tú shū guǎn le',
 '校長 說 學校 下 週 開始 放假|xiào zhǎng shuō xué xiào xià zhōu kāi shǐ fàng jià',
 '中国 科学家 正在 研究 生命 的 起源|zhōng guó kē xué jiā zhèng zài yán jiū shēng mìng de qǐ yuán',
 '明天 上午 九 点 我们 在 地铁站 见面|míng tiān shàng wǔ jiǔ diǎn wǒ men zài dì tiě zhàn jiàn miàn',
 '我 剛 收到 你 的 消息 現在 就 出發|wǒ gāng shōu dào nǐ de xiāo xi xiàn zài jiù chū fā',
 '重庆 市长 在 会议 上 发表 讲话|chóng qìng shì zhǎng zài huì yì shàng fā biǎo jiǎng huà',
 '他 一直 以為 自己 的 選擇 是 對 的|tā yì zhí yǐ wéi zì jǐ de xuǎn zé shì duì de',
 '这 条 新闻 在 网上 引起 广泛 讨论|zhè tiáo xīn wén zài wǎng shàng yǐn qǐ guǎng fàn tǎo lùn'
]
const key=process.argv.includes('--longer')?'longer':process.argv.includes('--holdout')?'holdout':'development'
const rows=key==='longer'?longer:key==='holdout'?holdout:examples
function cuts(words){let k=0;return words.slice(0,-1).map(w=>k+=w.length)}
function score(dict){
 const summary={total:0,assigned:0,errors:0,ambiguous:0,ambiguousErrors:0,extra:0,missing:0,gaps:0}
 const issues=[]
 for(const row of rows){
  const [gold,pron]=row.split('|'),text=gold.replaceAll(' ',''),ref=pron.split(' ')
  assert.equal(ref.length,text.length,text)
  const tokens=dict.analyze(text),words=tokens.map(t=>t.word),labels=tokens.flatMap(t=>Array.from(t.word,(_,i)=>t.labels[i]))
  assert.equal(words.join(''),text)
  const a=cuts(gold.split(' ')),b=cuts(words)
  summary.gaps+=text.length-1
  summary.extra+=b.filter(i=>!a.includes(i)).length
  summary.missing+=a.filter(i=>!b.includes(i)).length
  const wrong=[]
  ref.forEach((v,i)=>{
   const amb=new Set(dict.lookup(text[i]).map(e=>e.reading)).size>1
   summary.total++;if(amb)summary.ambiguous++
   if(labels[i])summary.assigned++
   if(v!==labels[i]){
    wrong.push(text[i]+' '+(labels[i]||'?')+' → '+v)
    summary.errors++;if(amb)summary.ambiguousErrors++
   }
  })
  if(wrong.length||a.join()!=b.join())issues.push([gold,words.join(' '),wrong.join(', ')])
 }
 return {summary,issues}
}
const lex=createLexicon(data)
const before=score(old(data)),after=score(lex)
const words=t=>lex.analyze(t).map(t=>t.word).join(' ')
const read=t=>lex.analyze(t).flatMap(t=>t.labels).join(' ')
assert.equal(words('研究生命的起源'),'研究 生命 的 起源')
assert.equal(words('研究生'),'研究生')
assert.equal(words('台北市長宣布新政策'),'台北 市長 宣布 新 政策')
assert.equal(words('北京市长'),'北京 市长')
assert.equal(words('南京市長江大橋'),'南京市 長江 大橋')
assert.equal(words('上海市長寧區'),'上海市 長寧區')
assert.equal(words('重慶市區'),'重慶 市區')
assert.equal(read('会议上'),'huì yì shàng')
assert.equal(read('上声'),'shǎng shēng')
assert.equal(words('写作业'),'写 作业')
assert.equal(read('你说得对'),'nǐ shuō de duì')
assert.equal(read('我得去医院'),'wǒ děi qù yī yuàn')
assert.equal(read('一行字'),'yì háng zì')
assert.equal(read('星期一晚上'),'xīng qī yī wǎn shang')
assert.equal(read('你跑得真快'),'nǐ pǎo de zhēn kuài')
assert.equal(read('笑著說'),'xiào zhe shuō')
assert.equal(read('慢慢地走'),'màn màn de zǒu')
assert.equal(lex.lookup('台灣')[0].senses[0],'Taiwan')
assert.equal(lex.lookup('着').filter(e=>e.reading==='zhe').length,1)
assert.equal(lex.lookup('垃圾')[0].taiwan,'lè sè')
assert.equal(lex.lookup('便宜')[0].reading,'pián yi')
assert.equal(lex.lookup('银行')[0].senses[0],'bank')
assert.ok(lex.lookup('银行')[0].notes[0].includes('jiā'))
assert.equal(lex.search('我得去医院')[1].entries[0].reading,'děi')
assert.equal(lex.search('我得去医院')[1].source,'character')
assert.equal(lex.search('𠀀')[0].source,'unknown')
assert.equal(lex.search('110')[0].source,'exact')
assert.deepEqual(lex.search('ABC123'),[])
assert.ok(after.summary.errors<=before.summary.errors)
assert.ok(after.summary.missing+after.summary.extra<=before.summary.missing+before.summary.extra)
console.log(JSON.stringify({before:before.summary,after:after.summary,issues:after.issues}))
writeFileSync('results/quality-'+key+'.json',JSON.stringify({before,after},null,2))




