// Small, hand-keyed layout sample. No guesses for unknown characters.
const sample = `
中 zhōng 国國 guó 人 rén 民 mín 共 gòng 华華 huá 北 běi 京 jīng 上 shàng 海 hǎi
新 xīn 闻聞 wén 今 jīn 天 tiān 日 rì 月 yuè 年 nián 时時 shí 间間 jiān
世 shì 界 jiè 大 dà 学學 xué 生 shēng 文 wén 字 zì 汉漢 hàn 语語 yǔ
我 wǒ 你 nǐ 他 tā 她 tā 们們 men 来來 lái 去 qù 在 zài 是 shì 有 yǒu
看 kàn 书書 shū 读讀 dú 明 míng 晚 wǎn 早 zǎo 安 ān 下 xià 午 wǔ
您 nín 谢謝 xiè 请請 qǐng 问問 wèn 吗嗎 ma 再 zài 见見 jiàn
经經 jīng 济濟 jì 市 shì 场場 chǎng 发發 fā 展 zhǎn 科 kē 技 jì
教 jiào 育 yù 社 shè 会會 huì 网網 wǎng 站 zhàn 公 gōng 司 sī
政 zhèng 府 fǔ 报報 bào 道 dào 消 xiāo 息 xī 最 zuì 近 jìn
全 quán 球 qiú 东東 dōng 南 nán 西 xī 台臺 tái 湾灣 wān 香 xiāng 港 gǎng
维維 wéi 基 jī 百 bǎi 科 kē 自 zì 由 yóu 编編 biān 辑輯 jí
历歷 lì 史 shǐ 地 dì 理 lǐ 区區 qū 城 chéng 工 gōng 作 zuò 产產 chǎn
开開 kāi 门門 mén 家 jiā 水 shuǐ 火 huǒ 山 shān 风風 fēng 雨 yǔ
气氣 qì 空 kōng 电電 diàn 影 yǐng 视視 shì 频頻 pín 音 yīn
小 xiǎo 红紅 hóng 美 měi 食 shí 图圖 tú 片 piàn 爱愛 ài 心 xīn
二 èr 三 sān 四 sì 五 wǔ 六 liù 七 qī 八 bā 九 jiǔ 十 shí
`.trim().split(/\s+/)
export const readings=new Map<string,string>()
for(let i=0;i<sample.length;i+=2) for(const char of sample[i]) readings.set(char,sample[i+1])
