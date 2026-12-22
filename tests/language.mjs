import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {pinyin,segment} from 'pinyin-pro'
import {createLexicon,tone} from '../src/lexicon.ts'
const dict=createLexicon(readFileSync('dist/cedict.txt','utf8'))
assert.deepEqual(['liu2','shui3','nu:3','ou3','ma5'].map(tone),['liú','shuǐ','nǚ','ǒu','ma'])
const say=s=>dict.analyze(s).flatMap(t=>t.labels).join(' ').trim()
for(const word of ['甚么','甚麼','什么','什麼']){
  const tokens=dict.analyze(word)
  assert.deepEqual(tokens.map(t=>t.word),[word])
  assert.equal(say(word),'shén me')
  assert.equal(dict.search(word)[0].source,'exact')
  assert.ok(dict.lookup(word).some(e=>e.meaning.includes('what')))
}
assert.equal(say('我们都知道甚么'),'wǒ men dōu zhī dào shén me')
assert.equal(say('為甚麼'),'wèi shén me')
assert.equal(say('甚么时候'),'shén me shí hou')
assert.equal(say('甚至'),'shèn zhì')
assert.equal(say('么'),'yāo')
for(const [s,gold] of Object.entries({'银行行长':'yín háng háng zhǎng','聽音樂':'tīng yīn yuè','他还钱了':'tā huán qián le','他還在':'tā hái zài','重庆':'chóng qìng','第一':'dì yī','不是':'bú shì','花兒':'huār','上海市场':'shàng hǎi shì chǎng'}))assert.equal(say(s),gold,s)
assert.equal(say('123 ABC'),'')
assert.equal(say('读大学'),'dú dà xué')
assert.equal(say('去吧'),'qù ba')
assert.equal(say('這個地方'),'zhè ge dì fang')
assert.equal(say('重慶2026ABC銀行'),'chóng qìng yín háng')
assert.equal(say('还钱'),'huán qián')
assert.equal(say('要去嗎'),'yào qù ma')
assert.equal(say('长身体'),'zhǎng shēn tǐ')
assert.equal(say('一个'),'yí ge')
assert.equal(dict.analyze('𰻞A中文').at(-1).start,3)
assert.ok(dict.lookup('軟體').some(e=>/software/i.test(e.meaning)))
assert.ok(dict.lookup('110').length)
for(const [word,term] of [['软件','software'],['計程車','taxi'],['垃圾','Taiwan pr.'],['北京大学','Peking University'],['联合国','United Nations']]){
  assert.ok(dict.lookup(word).some(e=>e.meaning.includes(term)),word)
}
assert.ok(dict.lookup('行').some(e=>e.reading==='háng'))
assert.equal(dict.analyze('我')[0].kind,'character')
assert.equal(dict.analyze('𠀀')[0].kind,'unknown')
// Separate evaluation examples. Word spaces are gold boundaries, never sent to engines.
const development=[
 ['杭州 的 交通 很 方便','háng zhōu de jiāo tōng hěn fāng biàn'],
 ['公司 计划 增加 投资','gōng sī jì huà zēng jiā tóu zī'],
 ['這家 銀行 提高 了 利率','zhè jiā yín háng tí gāo le lì lǜ'],
 ['王先生 明天 去 南京','wáng xiān sheng míng tiān qù nán jīng'],
 ['她 喜歡 古典 音樂','tā xǐ huan gǔ diǎn yīn yuè'],
 ['我 想 再 看 一 次','wǒ xiǎng zài kàn yí cì'],
 ['我们 都 要 努力 工作','wǒ men dōu yào nǔ lì gōng zuò'],
 ['這 條 路 很 長','zhè tiáo lù hěn cháng'],
 ['孩子 正在 长 身体','hái zi zhèng zài zhǎng shēn tǐ'],
 ['請 把 書 還 給 我','qǐng bǎ shū huán gěi wǒ'],
 ['明天 还 会 下雨 吗','míng tiān hái huì xià yǔ ma'],
 ['他 住 在 重慶 市區','tā zhù zài chóng qìng shì qū'],
 ['这 是 一个 重要 的 决定','zhè shì yí ge zhòng yào de jué dìng'],
 ['北京 的 空气 质量','běi jīng de kōng qì zhì liàng'],
 ['台灣 的 計程車 司機','tái wān de jì chéng chē sī jī'],
 ['大家 都 很 快乐','dà jiā dōu hěn kuài lè'],
 ['你 能 帮 我 买 东西 吗','nǐ néng bāng wǒ mǎi dōng xi ma'],
 ['學生 正在 閱讀 新聞','xué sheng zhèng zài yuè dú xīn wén'],
 ['他 要 去 出差','tā yào qù chū chāi'],
 ['銀行 的 業務 發展 很 快','yín háng de yè wù fā zhǎn hěn kuài']
]
const evaluation=[
 ['姐姐 去 上海 出差','jiě jie qù shàng hǎi chū chāi'],
 ['銀行 今天 不 開門','yín háng jīn tiān bù kāi mén'],
 ['今年 的 物价 上涨 了','jīn nián de wù jià shàng zhǎng le'],
 ['這個 地方 很 安靜','zhè ge dì fang hěn ān jìng'],
 ['成都 的 火锅 很 辣','chéng dū de huǒ guō hěn là'],
 ['他 從小 就 愛 唱歌','tā cóng xiǎo jiù ài chàng gē'],
 ['我 想 了解 这 件 事','wǒ xiǎng liǎo jiě zhè jiàn shì'],
 ['我們 坐 火車 去 香港','wǒ men zuò huǒ chē qù xiāng gǎng'],
 ['你 觉得 怎么样','nǐ jué de zěn me yàng'],
 ['這 裡 可以 刷卡 嗎','zhè lǐ kě yǐ shuā kǎ ma'],
 ['他 是 一 名 医生','tā shì yì míng yī shēng'],
 ['校長 正在 開會','xiào zhǎng zhèng zài kāi huì'],
 ['今天 天气 不错','jīn tiān tiān qì bú cuò'],
 ['這 首 歌 很 好聽','zhè shǒu gē hěn hǎo tīng'],
 ['他 在 上海 读 大学','tā zài shàng hǎi dú dà xué'],
 ['這 是 新 的 研究 報告','zhè shì xīn de yán jiū bào gào'],
 ['重庆 的 交通 很 方便','chóng qìng de jiāo tōng hěn fāng biàn'],
 ['我 還 沒有 吃飯','wǒ hái méi yǒu chī fàn'],
 ['这个 音乐节 很 热闹','zhè ge yīn yuè jié hěn rè nao'],
 ['明天 一起 去 公園 吧','míng tiān yì qǐ qù gōng yuán ba']
]
const cases=process.argv.includes('--development')?development:evaluation

function cuts(words){
 let n=0
 return words.slice(0,-1).map(w=>n+=Array.from(w).length)
}
const reports=[]
for(const engine of ['Open Book','pinyin-pro']){
 const result={engine,total:0,resolved:0,correct:0,ambiguous:0,ambiguousCorrect:0,gaps:0,extra:0,missed:0,errors:[],splits:[]}
 for(const [key,gold] of cases){
  const text=key.replaceAll(' ',''),expected=gold.split(' ')
  assert.equal(text.length,expected.length,key)
  const tokens=dict.analyze(text)
  const words=engine==='Open Book'?tokens.map(t=>t.word):segment(text).map(t=>t.origin)
  assert.equal(words.join(''),text)
  const actual=engine==='Open Book'?tokens.flatMap(t=>Array.from(t.word,(_,i)=>t.labels[i]??'')):pinyin(text,{type:'array'})
  const a=cuts(key.split(' ')),b=cuts(words)
  result.gaps+=text.length-1
  result.extra+=b.filter(i=>!a.includes(i)).length
  result.missed+=a.filter(i=>!b.includes(i)).length
  if(a.join()!==b.join())result.splits.push({key,actual:words.join(' ')})
  expected.forEach((sound,i)=>{
   const ok=actual[i]===sound
   result.total++
   if(actual[i]&&actual[i]!==text[i])result.resolved++
   if(ok)result.correct++
   else result.errors.push({text,character:text[i],sound,got:actual[i]||'unresolved'})
   if(new Set(dict.lookup(text[i]).map(e=>e.reading)).size>1){result.ambiguous++;if(ok)result.ambiguousCorrect++}
  })
 }
 reports.push(result)
 console.log({...result,splits:result.splits.length})
}
mkdirSync('results',{recursive:true})
writeFileSync(cases===development?'results/development.json':'results/language.json',JSON.stringify(reports,null,2))




