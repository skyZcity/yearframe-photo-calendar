/* Yearframe / 岁映 4.0 H5 — offline, dependency-free photo calendar studio.
 * Rendering, calendar logic, color processing and print metadata use browser APIs.
 * No network requests, analytics, remote fonts, cloud accounts or official camera LUTs.
 */
'use strict';
(() => {
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));
const clone = obj => JSON.parse(JSON.stringify(obj));
const FONT_SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Noto Sans JP", "Malgun Gothic", sans-serif';
const FONT_SERIF = '"Songti SC", "Source Han Serif SC", "Noto Serif SC", "STSong", "Hiragino Mincho ProN", "Yu Mincho", "Nanum Myeongjo", "Times New Roman", Georgia, serif';
const FONT_KAITI = '"STKaiti", "KaiTi", "Kaiti SC", "BiauKai", "Hiragino Maru Gothic ProN", "YuKyokasho", "Nanum Pen Script", cursive';
const FONT_ROUNDED = '"Hiragino Maru Gothic ProN", "YuGothic", "PingFang SC", "Microsoft YaHei", "NanumSquareRound", sans-serif';
const FONT_MINCHO = '"Yu Mincho", "Hiragino Mincho ProN", "HiraMinProN-W3", "BIZ UDPMincho", "Songti SC", "Source Han Serif SC", serif';
const FONT_KOREAN = '"Apple SD Gothic Neo", "NanumSquare", "Noto Sans KR", "Malgun Gothic", "PingFang SC", sans-serif';
const FONT_CALLIGRAPHY = '"STXingkai", "Xingkai SC", "FZShuTi", "LiSu", "STKaiti", "YuKyokasho", cursive';
const FONT_TYPEWRITER = '"Courier New", Courier, "SF Mono", Menlo, Monaco, Consolas, monospace';
const FONT_EDITORIAL = 'Didot, "Bodoni MT", Cinzel, "Songti SC", "Source Han Serif SC", Georgia, serif';
const FONT_POSTER = 'Impact, "Arial Black", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
const FONT_POETIC = '"PingFang SC", "Helvetica Neue", "Hiragino Sans", "Segoe UI Light", sans-serif';
const FONT_DIARY = '"Chalkboard SE", "Comic Sans MS", "STKaiti", "Hiragino Maru Gothic ProN", "Nanum Pen Script", cursive';
const FONT_CLASSICAL = '"STSong", "Songti SC", "Source Han Serif", "YuMincho", "Times New Roman", serif';

const FONT = FONT_SANS;
const SERIF = FONT_SERIF;
const HAND = FONT_KAITI;
const VERSION = 4;
const ACCENTS = ['#b25836','#aa624d','#c28935','#5e7a63','#446b82','#5b526d','#38322e'];
const MAX_FILE = 30 * 1024 * 1024;
const MAX_TOTAL = 100 * 1024 * 1024;
const MONTHS = ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'];
const EN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const PRESETS = [
 {id:'original',name:'原生 · 自然',short:'原生',description:'保留原片色彩',sat:1,con:1,lift:0,warm:0,tint:0,grain:0,vign:0},
 {id:'leica-classic',name:'徕卡风 · 经典',short:'徕卡经典',description:'较深黑位，克制色彩，温暖高光',sat:.9,con:1.17,lift:0,warm:4,tint:1,grain:0,vign:8},
 {id:'leica-vivid',name:'徕卡风 · 鲜艳',short:'徕卡鲜艳',description:'更通透的反差与更饱满的暖色',sat:1.12,con:1.18,lift:0,warm:6,tint:2,grain:1,vign:6},
 {id:'leica-agile',name:'徕卡风 · 灵动',short:'徕卡灵动',description:'清爽明快，肤色偏暖，阴影更轻盈',sat:1.02,con:1.12,lift:4,warm:5,tint:1,grain:1,vign:3},
 {id:'leica-mono',name:'徕卡风 · 黑白',short:'徕卡黑白',description:'高反差黑白，细微暗角',sat:0,con:1.22,lift:0,warm:0,tint:0,grain:3,vign:9,mono:true},
 {id:'fuji-chrome',name:'富士风 · 纪实',short:'富士纪实',description:'低饱和，冷调阴影与柔和暖光',sat:.72,con:1.08,lift:4,warm:2,tint:-2,grain:3,vign:3,chrome:true},
 {id:'fuji-negative',name:'富士风 · 负片',short:'富士负片',description:'青绿阴影，偏暖高光，略抬黑位',sat:.88,con:1.12,lift:6,warm:5,tint:-3,grain:5,vign:5,negative:true},
 {id:'fuji-soft',name:'富士风 · 柔彩',short:'富士柔彩',description:'轻柔反差，温暖低饱和色彩',sat:.83,con:.91,lift:5,warm:5,tint:2,grain:2,vign:0},
 {id:'hasselblad-clean',name:'哈苏风 · 清透',short:'哈苏清透',description:'中性偏暖、层次干净、绿色更柔和',sat:.95,con:1.1,lift:2,warm:3,tint:-1,grain:0,vign:2,clean:true},
 {id:'ins-airy',name:'Ins 风 · 清透',short:'Ins清透',description:'偏亮、低反差、白感更足',sat:.95,con:.93,lift:10,warm:2,tint:-1,grain:0,vign:0,airy:true},
 {id:'korean-cream',name:'韩系 · 奶油',short:'韩系奶油',description:'奶油肤色、柔和高光、轻暖调',sat:.9,con:.92,lift:8,warm:6,tint:1,grain:1,vign:0,airy:true},
 {id:'ccd-flash',name:'CCD · 闪光机',short:'CCD闪光',description:'高亮闪光、冷白肤感、微颗粒',sat:1.06,con:1.08,lift:6,warm:-2,tint:0,grain:4,vign:0,flash:true},
 {id:'y2k-pop',name:'Y2K · 千禧感',short:'Y2K',description:'高饱和、轻冷感、潮流自拍调',sat:1.22,con:1.16,lift:2,warm:-1,tint:4,grain:2,vign:4,pop:true},
 {id:'editorial-cool',name:'杂志 · 冷调',short:'冷调杂志',description:'轻冷灰、高级感、杂志大片风',sat:.86,con:1.06,lift:1,warm:-6,tint:-2,grain:0,vign:4,cool:true},
 {id:'cinema-tealorange',name:'电影 · 青橙',short:'电影青橙',description:'橙色高光与青色阴影的电影感',sat:1.02,con:1.18,lift:0,warm:2,tint:0,grain:3,vign:10,tealorange:true},
 {id:'hongkong-night',name:'港风 · 夜色',short:'港风夜色',description:'高反差霓虹夜景，蓝紫偏色',sat:1.1,con:1.24,lift:-2,warm:-6,tint:3,grain:4,vign:12,neon:true},
 {id:'coffee-moody',name:'复古 · 咖啡',short:'复古咖啡',description:'棕调暗部、低饱和、复古生活感',sat:.82,con:1.04,lift:4,warm:7,tint:1,grain:5,vign:8,coffee:true},
 {id:'morandi-soft',name:'莫兰迪 · 柔雾',short:'莫兰迪',description:'灰调降彩、柔雾感、安静留白',sat:.68,con:.9,lift:7,warm:1,tint:1,grain:1,vign:0,matte:true},
 {id:'seasalt-summer',name:'夏日 · 海盐',short:'海盐夏日',description:'海岛蓝绿、通透清凉、旅行热门风',sat:1.04,con:1.02,lift:3,warm:-2,tint:-1,grain:1,vign:2,seasalt:true},
 {id:'forest-breath',name:'森系 · 氧气',short:'森系氧气',description:'绿色柔和、肤色干净、自然呼吸感',sat:.92,con:1.01,lift:4,warm:2,tint:-2,grain:1,vign:2,forest:true},
 {id:'dreamy-mist',name:'梦核 · 雾感',short:'梦核雾感',description:'轻雾柔焦、低对比、氛围感强',sat:.88,con:.86,lift:10,warm:3,tint:2,grain:2,vign:0,dreamy:true}
];
const TEXT_STYLES = {
 modern:{label:'现代简约',titleFamily:FONT_SANS,titleWeight:600,captionFamily:FONT_SANS,captionWeight:400,metaFamily:FONT_SANS,desc:'清爽明朗'},
 serif:{label:'雅致宋体',titleFamily:FONT_SERIF,titleWeight:500,captionFamily:FONT_SERIF,captionWeight:400,metaFamily:FONT_SERIF,desc:'文艺书卷'},
 handwriting:{label:'手写温柔',titleFamily:FONT_KAITI,titleWeight:500,captionFamily:FONT_KAITI,captionWeight:400,metaFamily:FONT_SANS,desc:'手作温度'},
 rounded:{label:'柔和圆体',titleFamily:FONT_ROUNDED,titleWeight:600,captionFamily:FONT_ROUNDED,captionWeight:500,metaFamily:FONT_ROUNDED,desc:'治愈甜润'},
 wabi:{label:'日式和风',titleFamily:FONT_MINCHO,titleWeight:500,captionFamily:FONT_MINCHO,captionWeight:400,metaFamily:FONT_MINCHO,desc:'侘寂幽玄'},
 korean:{label:'韩系感性',titleFamily:FONT_KOREAN,titleWeight:600,captionFamily:FONT_KOREAN,captionWeight:400,metaFamily:FONT_KOREAN,desc:'画报叙事'},
 editorial:{label:'杂志画报',titleFamily:FONT_EDITORIAL,titleWeight:700,captionFamily:FONT_SANS,captionWeight:400,metaFamily:FONT_SANS,letterSpacing:1.2,desc:'时尚大片'},
 poem:{label:'空灵诗集',titleFamily:FONT_SERIF,titleWeight:400,captionFamily:FONT_POETIC,captionWeight:300,metaFamily:FONT_SERIF,desc:'呼吸留白'},
 typewriter:{label:'复古打字机',titleFamily:FONT_TYPEWRITER,titleWeight:500,captionFamily:FONT_TYPEWRITER,captionWeight:400,metaFamily:FONT_TYPEWRITER,desc:'胶片记忆'},
 calligraphy:{label:'墨香行云',titleFamily:FONT_CALLIGRAPHY,titleWeight:500,captionFamily:FONT_CALLIGRAPHY,captionWeight:400,metaFamily:FONT_SERIF,desc:'笔走龙蛇'},
 diary:{label:'手账随笔',titleFamily:FONT_DIARY,titleWeight:500,captionFamily:FONT_DIARY,captionWeight:400,metaFamily:FONT_SANS,desc:'日常松弛'},
 caps:{label:'标题海报',titleFamily:FONT_POSTER,titleWeight:700,captionFamily:FONT_SANS,captionWeight:500,metaFamily:FONT_SANS,letterSpacing:1.8,desc:'视觉冲击'},
 classical:{label:'宣纸古籍',titleFamily:FONT_CLASSICAL,titleWeight:600,captionFamily:FONT_CLASSICAL,captionWeight:400,metaFamily:FONT_CLASSICAL,desc:'古朴厚重'}
};
const CAL_LANGS = {
 zh: {
  name: '中文',
  months: ['一月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'],
  daysMon: ['一','二','三','四','五','六','日'],
  daysSun: ['日','一','二','三','四','五','六'],
  weekdays: ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'],
  kicker: 'MONTHLY CALENDAR',
  eventKicker: 'A DAY TO REMEMBER',
  defaultEventTitle: '我们的纪念日',
  anniversary: (d) => `${d.originYear} — ${d.year}  ·  ${d.year-d.originYear} 周年`,
  repeatNote: '从这一天起，值得每年纪念。',
  singleNote: '为这一天，单独留下一页。',
  futureNote: '所选日历年份早于最初纪念日期',
  leapNote: '本年无 2 月 29 日 · 保留纪念，不标入月历'
 },
 ja: {
  name: '日本語',
  months: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
  wafu: ['睦月','如月','弥生','卯月','皐月','水無月','文月','葉月','長月','神無月','霜月','師走'],
  daysMon: ['月','火','水','木','金','土','日'],
  daysSun: ['日','月','火','水','木','金','土'],
  weekdays: ['日曜日','月曜日','火曜日','水曜日','木曜日','金曜日','土曜日'],
  kicker: 'カレンダー · CALENDAR',
  eventKicker: '大切な日の記録 · MEMORY',
  defaultEventTitle: '記念日',
  anniversary: (d) => `${d.originYear} — ${d.year}  ·  ${d.year-d.originYear} 周年記念`,
  repeatNote: 'この日から、毎年大切な記念日に。',
  singleNote: 'この日のために、特別な一枚を。',
  futureNote: '選択した年は記念日より前です',
  leapNote: '今年は2月29日がありません'
 },
 ko: {
  name: '한국어',
  months: ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],
  daysMon: ['월','화','수','목','금','토','일'],
  daysSun: ['일','월','화','수','목','금','토'],
  weekdays: ['일요일','월요일','화요일','수요일','목요일','금요일','토요일'],
  kicker: '월간 캘린더 · CALENDAR',
  eventKicker: '소중한 날의 기억 · MEMORY',
  defaultEventTitle: '우리의 기념일',
  anniversary: (d) => `${d.originYear} — ${d.year}  ·  ${d.year-d.originYear} 주년`,
  repeatNote: '이 날부터, 매년 기억할 소중한 날.',
  singleNote: '이 날을 위해, 소중히 남기는 한 장.',
  futureNote: '선택한 연도가 원래 기념일보다 앞섭니다',
  leapNote: '올해는 2월 29일이 없습니다'
 },
 en: {
  name: 'English',
  months: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
  daysMon: ['M','T','W','T','F','S','S'],
  daysSun: ['S','M','T','W','T','F','S'],
  weekdays: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
  kicker: 'MONTHLY CALENDAR',
  eventKicker: 'A DAY TO REMEMBER',
  defaultEventTitle: 'Special Anniversary',
  anniversary: (d) => `${d.originYear} — ${d.year}  ·  ${d.year-d.originYear}th Anniversary`,
  repeatNote: 'A special day worth celebrating every year.',
  singleNote: 'A dedicated page for a moment in time.',
  futureNote: 'Selected year is earlier than the original date',
  leapNote: 'No February 29 this year · kept as memory'
 }
};
const JA_HOLIDAYS = {'01-01':'元日','01-14':'成人','02-11':'建国記念','02-14':'バレンタイン','02-23':'天皇誕生日','03-20':'春分','04-29':'昭和の日','05-03':'憲法記念','05-04':'みどりの日','05-05':'こどもの日','07-07':'七夕','07-20':'海の日','08-11':'山の日','08-15':'お盆','09-20':'敬老の日','09-23':'秋分','10-10':'スポーツ','11-03':'文化の日','11-15':'七五三','11-23':'勤労感謝','12-25':'クリスマス','12-31':'大晦日'};
const KO_HOLIDAYS = {'01-01':'신정','02-14':'발렌타인','03-01':'삼일절','05-05':'어린이날','05-08':'어버이날','06-06':'현충일','07-17':'제헌절','08-15':'광복절','10-03':'개천절','10-09':'한글날','12-25':'성탄절'};
const API_PRESETS = {
 openai: { endpoint: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
 deepseek: { endpoint: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
 siliconflow: { endpoint: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
 moonshot: { endpoint: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
 openrouter: { endpoint: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' },
 ollama: { endpoint: 'http://localhost:11434/v1', model: 'qwen2.5:7b' }
};
const DEFAULT_AI_PROMPT = '你是一位精通中、日、韩、英多语言的文艺日历翻译家与诗人。请将用户提供的日历寄语翻译成指定目标语言。要求：优美典雅、诗意温润、简练纯净、富有手作日历的情感与画面感，绝不要任何多余的解释、标点外废话或引言，仅直接输出翻译后的文字。';
const SEASONAL_QUOTES = {
 1: { zh: '新岁启程，愿所有美好如约而至。', ja: '新しい年、穏やかな日々と共にあらんことを。', ko: '새로운 시작, 따스한 햇살처럼 머물기를.', en: 'A fresh beginning, etched in quiet morning light.' },
 2: { zh: '风里有了春天的信，等待第一朵花开。', ja: '春の気配、風に揺れる小さな蕾のように。', ko: '봄을 기다리는 바람, 서서히 피어나는 온기.', en: 'Listening for spring in the gentle afternoon breeze.' },
 3: { zh: '三月的阳光很暖，适合把日子过得从容。', ja: '陽だまりの中で、ゆっくりと時が流れていく。', ko: '따스한 햇살 아래, 천천히 흘러가는 시간.', en: 'Bathed in tender light, savoring every slow moment.' },
 4: { zh: '人间四月天，芳菲与你皆是温柔。', ja: '咲き誇る花々と、かけがえのない笑顔。', ko: '꽃잎 흩날리는 길, 그대와 함께하는 계절.', en: 'Blossoms unfold, carrying the sweetness of laughter.' },
 5: { zh: '初夏的微风，吹过满目葱茏的记忆。', ja: '初夏の爽やかな風が、木漏れ日を揺らす。', ko: '싱그러운 초여름 바람, 푸른 추억의 시간.', en: 'Early summer breeze whispered through vibrant greens.' },
 6: { zh: '晴朗与雨露之间，写下一整个夏天的序章。', ja: '雨上がりの空に、夏の始まりを告げる光。', ko: '비 갠 뒤 푸른 하늘, 여름의 첫 페이지.', en: 'Golden sunshine and summer rain painting the horizon.' },
 7: { zh: '海浪的声音，是夏天最生动的独白。', ja: '波音に耳を傾け、眩しい季節を抱きしめて。', ko: '철썩이는 파도 소리, 가장 눈부신 여름날.', en: 'Waves kissing the shore under a radiant summer sky.' },
 8: { zh: '盛夏未央，蝉鸣与黄昏同样深长。', ja: '夕暮れのひぐらし、胸に染み入る夏の余韻。', ko: '노을빛 물드는 저녁, 깊어가는 여름의 여운.', en: 'Summer dusk lingers long with warm comforting hues.' },
 9: { zh: '秋风渐起，把思念揉进每一片落叶。', ja: '秋風がそっと吹き抜け、実りの秋を迎える。', ko: '스치는 가을바람, 마음 가득 채워지는 계절.', en: 'Crisp autumn air carrying whispers of golden memories.' },
 10: { zh: '十月秋意浓，每一寸光阴都像陈酿。', ja: '紅葉の彩りに包まれて、心穏やかに過ごす日々。', ko: '단풍 곱게 물든 날, 아름답게 익어가는 시간.', en: 'Amber leaves and honeyed warmth filling the golden hours.' },
 11: { zh: '初冬渐寒，幸好总有温暖的人与故事。', ja: '冬の足音、温かい温もりに寄り添って。', ko: '차가운 바람 속에, 곁에 머무는 따스한 온기.', en: 'Gentle chill outside, boundless warmth within.' },
 12: { zh: '岁末温存，敬这一年每一段珍贵的瞬间。', ja: '一年の終わりに、感謝と温もりを込めて。', ko: '한 해를 돌아보며, 소중했던 모든 순간에 감사를.', en: 'Closing another chapter, holding memories close to heart.' },
 event: { zh: '从这一天起，岁岁年年皆是风景。', ja: 'あの日から始まった、かけがえのない物語。', ko: '그날부터 시작된, 영원히 간직할 우리 이야기.', en: 'From this day forward, cherished in every heartbeat.' }
};
const OPENAI_STORAGE_KEY = 'yearframe_openai_config';
function getOpenAiConfig() {
 try {
  const raw = localStorage.getItem(OPENAI_STORAGE_KEY);
  if (raw) return JSON.parse(raw);
 } catch (_) {}
 return { endpoint: 'https://api.openai.com/v1', key: '', model: 'gpt-4o-mini', temp: 0.7, prompt: DEFAULT_AI_PROMPT };
}
function saveOpenAiConfig(cfg) {
 try {
  localStorage.setItem(OPENAI_STORAGE_KEY, JSON.stringify(cfg));
 } catch (e) {
  console.warn('Failed to save config to localStorage', e);
 }
}
const COLLAGE_STYLES = {
 clean:{label:'极简拼贴',bg:'#f7f5ef',gap:.028,frame:0,round:.02,shadow:false},
 polaroid:{label:'拍立得',bg:'#f0eee9',gap:.036,frame:.06,round:.012,shadow:true,polaroid:true},
 scrapbook:{label:'手账纸感',bg:'#f3ecdf',gap:.03,frame:.02,round:.016,shadow:true,scrapbook:true},
 editorial:{label:'杂志版式',bg:'#f7f6f1',gap:.018,frame:.012,round:0,shadow:false,editorial:true},
 film:{label:'胶片联络',bg:'#23211d',gap:.022,frame:.018,round:0,shadow:false,film:true},
 pastel:{label:'奶油糖纸',bg:'#f8efe8',gap:.03,frame:.02,round:.025,shadow:false,pastel:true}
};
const SOLAR_HOLIDAYS = {'01-01':'元旦','02-14':'情人节','03-08':'妇女节','05-01':'劳动节','06-01':'儿童节','10-01':'国庆节','12-25':'圣诞节'};
const LUNAR_HOLIDAYS = {'正月-1':'春节','正月-15':'元宵节','五月-5':'端午节','七月-7':'七夕','八月-15':'中秋节','九月-9':'重阳节','腊月-8':'腊八','腊月-23':'小年'};
const STATUTORY_SOLAR = new Set(['01-01','05-01','10-01','10-02','10-03']);
const STATUTORY_LUNAR = new Set(['正月-1','正月-2','正月-3','五月-5','八月-15']);
const CN_DAY = ['初一','初二','初三','初四','初五','初六','初七','初八','初九','初十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','廿一','廿二','廿三','廿四','廿五','廿六','廿七','廿八','廿九','三十'];
const EDIT_DEFAULT = {zoom:1,panX:0,panY:0,rotation:0,straighten:0,flipX:1,preset:'original',strength:100,exposure:0,contrast:0,saturation:0,temp:0,tint:0,highlights:0,shadows:0,grain:0,vignette:0};
const ADJUSTMENTS = [
 ['exposure','曝光',-2,2,.05,' EV'],['contrast','对比度',-50,50,1,''],['saturation','饱和度',-100,100,1,''],
 ['temp','色温',-50,50,1,''],['tint','色调',-50,50,1,''],['highlights','高光',-50,50,1,''],
 ['shadows','阴影',-50,50,1,''],['grain','胶片颗粒',0,50,1,''],['vignette','暗角',0,50,1,'']
];
function newPage(type, month) {
 return {id:type==='month' ? 'm-'+String(month).padStart(2,'0') : uid(),type,month:month||null,photoId:null,photoIds:[],mediaMode:'single',collageCount:4,collageStyle:'clean',template:'minimal',caption:'',textStyle:'modern',overlayOpacity:72,edit:{...EDIT_DEFAULT},...(type==='event'?{title:'我们的纪念日',date:`${state.year}-01-01`,repeat:true,markStyle:'sketch'}: {})};
}
let state = {version:VERSION,app:'Yearframe',year:clamp(new Date().getFullYear(),1900,2100),orientation:'portrait',weekStart:1,accent:ACCENTS[0],showLunar:true,showHolidays:true,calLang:'zh',showLangSwitch:true,bilingualMonthStyle:'sub',pages:[],photos:{},photoOrder:[]};
state.pages = Array.from({length:12},(_,i)=>newPage('month',i+1));
let selected = state.pages[0].id;
let imageCache = new Map();
let thumbCanvases = new Map();
let processingCache = new Map();
let compare = false, gridMode = 'thirds', safeGuide = true;
let exportBusy = false, cancelExportRequested = false, importing = false;
let importMode = 'current';
let undoStack = [], redoStack = [];
let previewScheduled = false, allThumbTimer, saveTimer, toastTimer, exportUrl;
let db = null, ready = false, dbFailed = false;
let lastPresetPhoto = '', drag = null, wheelTimer = null;
const current = () => state.pages.find(p=>p.id===selected) || state.pages[0];
const pagePhotoIds = page => page.mediaMode==='collage' ? (page.photoIds||[]).filter(id=>state.photos[id]).slice(0,Math.max(1,page.collageCount||4)) : (page.photoId && state.photos[page.photoId] ? [page.photoId] : []);
const pageHasPhoto = page => pagePhotoIds(page).length>0;
const pageComplete = page => page.mediaMode==='collage'?pagePhotoIds(page).length>=page.collageCount:pageHasPhoto(page);
const primaryPhotoId = page => pagePhotoIds(page)[0] || null;
function toast(message) { $('toast').textContent = message; $('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3400); }
function metadata() { const {photos,...rest}=state;return clone(rest); }
function checkpoint() { undoStack.push(metadata());if(undoStack.length>40)undoStack.shift();redoStack=[];updateUndo(); }
function updateUndo() { $('undoBtn').disabled=!undoStack.length;$('redoBtn').disabled=!redoStack.length; }
function historyMove(from,to) {
 if(!from.length || exportBusy || importing)return;
 to.push(metadata());let snap=from.pop();state={...snap,photos:state.photos,photoOrder:[...new Set([...(snap.photoOrder||[]),...(state.photoOrder||[]),...Object.keys(state.photos)])]};
 if(!state.pages.some(p=>p.id===selected))selected=state.pages[0].id;
 invalidate();syncAll();scheduleSave();
}
function invalidate() { for(const c of processingCache.values()){c.width=1;c.height=1;}processingCache.clear(); }
function cacheCanvas(key,c){
 let total=c.width*c.height;for(const v of processingCache.values())total+=v.width*v.height;
 const budget=mobileEnabled()?6000000:20000000;
 while(processingCache.size&&(total>budget||processingCache.size>=30)){
  const k=processingCache.keys().next().value,v=processingCache.get(k);total-=v.width*v.height;v.width=1;v.height=1;processingCache.delete(k);
 }
 processingCache.set(key,c);
}
function change(fn, options={}) { if(exportBusy||importing)return;checkpoint();fn();invalidate(); if(options.full)syncAll();else{syncControls();requestPreview();scheduleThumbs();}scheduleSave(); }
function getDays(year,month) { return new Date(Date.UTC(year,month,0)).getUTCDate(); }
function monthGrid(year,month,weekStart=1) {
 const first = new Date(Date.UTC(year,month-1,1)).getUTCDay();
 const offset=(first-weekStart+7)%7;
 return Array.from({length:42},(_,i)=>{const d=i-offset+1;return d>0 && d<=getDays(year,month)?d:null;});
}
function parseDate(value) {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const [year,month,day]=value.split('-').map(Number);
 if(year<1900||year>2100||month<1||month>12||day<1||day>getDays(year,month))return null;
 return {year,month,day};
}
function eventOccurrence(page,year=state.year) {
 const d=parseDate(page.date);if(!d)return null;
 const shownYear=page.repeat?year:d.year;
 return {...d,originYear:d.year,year:shownYear,exists:d.day<=getDays(shownYear,d.month),futureOrigin:page.repeat&&shownYear<d.year};
}
function monthEvents(month) {
 return state.pages.filter(p=>p.type==='event').map(p=>({page:p,date:eventOccurrence(p)})).filter(e=>e.date&&e.date.exists&&!e.date.futureOrigin&&e.date.year===state.year&&e.date.month===month);
}
function textStyle(page){return TEXT_STYLES[page.textStyle]||TEXT_STYLES.modern;}
let lunarFormatter=null;
const lunarCache=new Map();
function lunarInfo(year,month,day){
 const key=`${year}-${month}-${day}`;if(lunarCache.has(key))return lunarCache.get(key);
 try{
  if(!lunarFormatter)lunarFormatter=new Intl.DateTimeFormat('zh-Hans-CN-u-ca-chinese',{month:'long',day:'numeric',timeZone:'Asia/Shanghai'});
  if(lunarFormatter.resolvedOptions().calendar!=='chinese')return {text:'',holiday:''};
  const parts=lunarFormatter.formatToParts(new Date(Date.UTC(year,month-1,day,12)));
  let monthName=parts.find(p=>p.type==='month')?.value||'';
  if(monthName==='十二月')monthName='腊月';if(monthName==='一月')monthName='正月';
  const dayNum=Number(parts.find(p=>p.type==='day')?.value||0),dayName=CN_DAY[dayNum-1]||'';
  const holiday=LUNAR_HOLIDAYS[`${monthName}-${dayNum}`]||'';
  const result={monthName,dayNum,dayName,text:dayNum===1?monthName:dayName,holiday};
  if(lunarCache.size>1500)lunarCache.clear();lunarCache.set(key,result);return result;
 }catch(_){return {monthName:'',dayNum:0,dayName:'',text:'',holiday:''};}
}
function dateMeta(year,month,day){
 const key=`${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
 let specificHoliday = '';
 if (state.calLang === 'ja') specificHoliday = JA_HOLIDAYS[key] || '';
 else if (state.calLang === 'ko') specificHoliday = KO_HOLIDAYS[key] || '';
 const solarHoliday = specificHoliday || SOLAR_HOLIDAYS[key] || '';
 const lunar = (state.showLunar || state.showHolidays) ? lunarInfo(year,month,day) : {text:'',holiday:'',monthName:'',dayNum:0,dayName:''};
 const holiday = state.showHolidays ? (solarHoliday || (state.calLang === 'zh' ? lunar.holiday : '')) : '';
 const lunarText = (state.showLunar && state.calLang === 'zh') ? lunar.text : '';
 const isStatutory = state.showHolidays && (STATUTORY_SOLAR.has(key) || STATUTORY_LUNAR.has(`${lunar.monthName}-${lunar.dayNum}`) || !!specificHoliday);
 return {lunar:lunarText,holiday,isHoliday:!!holiday,isStatutory};
}
function sketchCircle(ctx,cx,cy,rx,ry,color,lineWidth,seed=1){
 ctx.save();ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.lineCap='round';
 for(let pass=0;pass<2;pass++){
  ctx.beginPath();
  for(let i=0;i<=48;i++){
   const t=i/48*Math.PI*2;
   const wobble=1+Math.sin(t*3+seed+pass*.9)*0.055+Math.cos(t*5+seed*.7+pass)*0.028;
   const x=cx+Math.cos(t)*rx*wobble+(pass?0.8:-0.6)*lineWidth;
   const y=cy+Math.sin(t)*ry*wobble+(pass?-0.4:0.5)*lineWidth;
   if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.stroke();
 }
 ctx.restore();
}
function dimensions(ppi=300) {return state.orientation==='portrait'?{w:4*ppi,h:6*ppi}:{w:6*ppi,h:4*ppi};}
function layout(page,w,h) {
 const portrait = h>w, s=Math.min(w,h)/1200, full=page.template==='full', film=page.template==='film', split=page.template==='split', postcard=page.template==='postcard';
 if(portrait){
  const photo = full?{x:0,y:0,w,h}:split?{x:72*s,y:72*s,w:w-144*s,h:(page.type==='month'?770:850)*s}:postcard?{x:118*s,y:110*s,w:w-236*s,h:(page.type==='month'?830:910)*s}:{x:72*s,y:72*s,w:w-144*s,h:(page.type==='month'?936:1030)*s};
  const cal = split?{x:88*s,y:938*s,w:w-176*s,h:660*s}:postcard?{x:108*s,y:1035*s,w:w-216*s,h:600*s}:{x:88*s,y:1080*s,w:w-176*s,h:606*s};
  const event = split?{x:100*s,y:1025*s,w:w-200*s,h:585*s}:postcard?{x:120*s,y:1115*s,w:w-240*s,h:540*s}:{x:100*s,y:1180*s,w:w-200*s,h:470*s};
  const caption = split?{x:90*s,y:1704*s,w:w-180*s}:postcard?{x:126*s,y:1686*s,w:w-252*s}:{x:90*s,y:1717*s,w:w-180*s};
  return {photo,cal,event,caption,s,portrait,full,film,split,postcard};
 }
 const photo = full?{x:0,y:0,w,h}:split?{x:60*s,y:60*s,w:870*s,h:h-120*s}:postcard?{x:95*s,y:88*s,w:890*s,h:h-176*s}:{x:60*s,y:60*s,w:950*s,h:h-(film?160:120)*s};
 const cal = split?{x:980*s,y:135*s,w:730*s,h:830*s}:postcard?{x:1040*s,y:155*s,w:680*s,h:790*s}:{x:1060*s,y:155*s,w:670*s,h:790*s};
 const event = split?{x:980*s,y:260*s,w:730*s,h:620*s}:postcard?{x:1040*s,y:295*s,w:680*s,h:560*s}:{x:1060*s,y:290*s,w:670*s,h:580*s};
 const caption = split?{x:980*s,y:1068*s,w:730*s}:postcard?{x:1040*s,y:1060*s,w:680*s}:{x:1060*s,y:1075*s,w:670*s};
 return {photo,cal,event,caption,s,portrait,full,film,split,postcard};
}
/* The rotated photo must cover all four frame corners. Pan is represented in
 * image-local axes and limited by the projected half-extents of the frame. */
function cropGeometry(iw,ih,w,h,edit) {
 const angle=(edit.rotation+edit.straighten)*Math.PI/180,c=Math.cos(angle),sn=Math.sin(angle);
 const projectedW=Math.abs(c)*w+Math.abs(sn)*h,projectedH=Math.abs(sn)*w+Math.abs(c)*h;
 const base=Math.max(projectedW/iw,projectedH/ih),scale=base*edit.zoom;
 const availableU=Math.max(0,(iw*scale-projectedW)/2),availableV=Math.max(0,(ih*scale-projectedH)/2);
 const u=edit.panX*availableU,v=edit.panY*availableV;
 return {angle,c,sn,base,scale,availableU,availableV,dx:c*u-sn*v,dy:sn*u+c*v};
}
function qualityPpi(page) {
 const ids=pagePhotoIds(page);if(!ids.length)return null;
 const d=dimensions(),frame=layout(page,d.w,d.h).photo;
 if(page.mediaMode==='collage'){
  const rects=collageRects(page.collageCount||ids.length,frame.w,frame.h,d.h>d.w);
  const values=ids.slice(0,rects.length).map((id,i)=>{
   const photo=state.photos[id],rect=rects[i]||rects[0];if(!photo||!rect)return null;
   return Math.round(300/Math.max(rect.w/photo.width,rect.h/photo.height));
  }).filter(Boolean);
  return values.length?Math.min(...values):null;
 }
 const photo=state.photos[ids[0]];const g=cropGeometry(photo.width,photo.height,frame.w,frame.h,page.edit);
 return Math.round(300/g.scale);
}
function makeCanvas(w,h,read=false) {
 const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
 c.getContext('2d',{colorSpace:'srgb',willReadFrequently:read});return c;
}
function font(ctx,size,weight=400,family=FONT){ctx.font=`${weight} ${Math.max(1,size)}px ${family}`;}
function fitText(ctx,str,maxWidth,size,weight=400,family=FONT,minSize=size*.65){
 let fs=size;font(ctx,fs,weight,family);
 while(fs>minSize && ctx.measureText(str).width>maxWidth){fs-=.5;font(ctx,fs,weight,family);}
 if(ctx.measureText(str).width<=maxWidth)return str;
 let chars=Array.from(str);while(chars.length&&ctx.measureText(chars.join('')+'…').width>maxWidth)chars.pop();return chars.join('')+'…';
}
function textLine(ctx,str,x,y,maxWidth,size,color,weight=400,align='left',family=FONT){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';
 const content=fitText(ctx,str,maxWidth,size,weight,family);ctx.fillText(content,x,y);
}
function wrappedText(ctx,str,x,y,maxWidth,size,color,lines=2,align='left',lineHeight=1.65,family=FONT,weight=400){
 ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';font(ctx,size,weight,family);
 const chars=Array.from(str.replace(/\r/g,''));let rows=[],line='';
 for(let i=0;i<chars.length;i++){
  const ch=chars[i];if(ch==='\n'||ctx.measureText(line+ch).width>maxWidth){rows.push(line);line=ch==='\n'?'':ch;}else line+=ch;
 }
 if(line)rows.push(line);
 if(rows.length>lines){rows=rows.slice(0,lines);let a=Array.from(rows[lines-1]);while(a.length&&ctx.measureText(a.join('')+'…').width>maxWidth)a.pop();rows[lines-1]=a.join('')+'…';}
 rows.forEach((row,i)=>ctx.fillText(row,x,y+i*size*lineHeight));
}
function hexRgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function placeholder(ctx,w,h) {
 const grad=ctx.createLinearGradient(0,0,w*.25,h);grad.addColorStop(0,'#dfe7d8');grad.addColorStop(.54,'#d6dec9');grad.addColorStop(1,'#a5b899');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#f8f5db';ctx.beginPath();ctx.arc(w*.72,h*.27,Math.min(w,h)*.067,0,Math.PI*2);ctx.fill();
 const hills=[['#c1d0b2',.64,.10],['#9bb390',.82,.13],['#6f9275',1.02,.15]];
 hills.forEach(([color,level,amp],i)=>{ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,h*level);ctx.bezierCurveTo(w*.29,h*(level-amp),w*.28,h*(level-.29),w*.52,h*(level-.1));ctx.bezierCurveTo(w*.78,h*(level+.12),w*.89,h*(level-.32),w,h*(level-.11));ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=color;ctx.fill();});
 ctx.fillStyle='#ffffffba';ctx.fillRect(0,0,w,h);
 const small=Math.min(w,h);
 if(small>150){
  ctx.strokeStyle='#8c9f80';ctx.lineWidth=Math.max(1,small/400);const x=w/2,y=h*.41,z=small*.025;
  ctx.strokeRect(x-z*1.5,y-z,z*3,z*2);ctx.beginPath();ctx.arc(x,y,z*.57,0,Math.PI*2);ctx.stroke();ctx.strokeRect(x-z*.65,y-z*1.3,z*1.3,z*.3);
  textLine(ctx,'让照片，成为时间的一部分',w/2,h*.52,w*.8,small*.035,'#819574',400,'center');
  textLine(ctx,'点击添加照片 · 拖动调整构图',w/2,h*.52+small*.06,w*.8,small*.020,'#9aa98e',400,'center');
  textLine(ctx,'占位示意 · 请替换为你的照片',w/2,h*.91,w*.8,small*.016,'#a7b09c',400,'center');
 }
}
/* Independent approximations, not camera profiles. The filter is rendered into
 * pixels (not CSS), so exported photos and previews share the same pipeline. */
function applyColor(canvas,edit,seed=17,grainScale=1) {
 const p=PRESETS.find(p=>p.id===edit.preset)||PRESETS[0];
 const amount=edit.strength/100;
 if((p.id==='original'||!amount)&&!ADJUSTMENTS.some(([k])=>edit[k]))return;
 const ctx=canvas.getContext('2d'),image=ctx.getImageData(0,0,canvas.width,canvas.height),d=image.data;
 const w=canvas.width,h=canvas.height,sat=p.sat,con=p.con,lift=p.lift;
 const exposure=Math.pow(2,edit.exposure),userCon=1+edit.contrast/100,userSat=1+edit.saturation/100;
 const grain=(p.grain*amount+edit.grain*.32),vign=(p.vign*amount+edit.vignette*.62)/100;
 const invW=1/w,invH=1/h,grid=80*grainScale;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
  let r=d[k],g=d[k+1],b=d[k+2],rr=r,gg=g,bb=b;
  if(p.id!=='original'&&amount){
   const l=.2126*r+.7152*g+.0722*b;
   rr=l+(r-l)*sat;gg=l+(g-l)*sat;bb=l+(b-l)*sat;
   rr=(rr-127.5)*con+127.5+lift;gg=(gg-127.5)*con+127.5+lift;bb=(bb-127.5)*con+127.5+lift;
   const hi=clamp(l/255,0,1),shadow=1-hi;
   rr+=p.warm*(.4+.6*hi)+p.tint*.4;gg-=p.tint*.45;bb-=p.warm*.7;
   if(p.chrome){rr-=shadow*4;gg+=shadow*2;bb+=shadow*6;}
   if(p.negative){rr-=shadow*7;gg+=shadow*5;bb+=shadow*3;rr+=hi*3;bb-=hi*4;}
   if(p.clean){gg+=2*hi;bb+=1.5*hi;}
   if(p.airy){rr+=6*hi;gg+=6*hi;bb+=7*hi;rr+=shadow*2;gg+=shadow*2;bb+=shadow*2;}
   if(p.flash){rr+=14*hi+5;gg+=12*hi+4;bb+=14*hi+6;}
   if(p.pop){rr+=4;bb+=3;gg+=1;}
   if(p.cool){rr-=5*shadow;gg+=1*hi;bb+=8*hi+3;}
   if(p.tealorange){rr+=hi*8-shadow*3;gg+=shadow*2;bb+=shadow*9-hi*2;}
   if(p.neon){rr+=shadow*6;gg-=shadow*1;bb+=hi*4+shadow*10;}
   if(p.coffee){rr+=6;gg+=2;bb-=10;rr-=shadow*2;bb-=shadow*2;}
   if(p.matte){rr+=8;gg+=8;bb+=8;}
   if(p.seasalt){gg+=shadow*5+hi*3;bb+=shadow*8+hi*4;rr+=hi*3;}
   if(p.forest){gg+=shadow*6+2;bb+=shadow*2;rr-=shadow*2;}
   if(p.dreamy){rr+=8*hi;gg+=6*hi;bb+=8*hi;}
   r+=(rr-r)*amount;g+=(gg-g)*amount;b+=(bb-b)*amount;
  }
  r*=exposure;g*=exposure;b*=exposure;
  let lum=clamp((.2126*r+.7152*g+.0722*b)/255,0,1);
  let delta=edit.highlights*lum*lum*.8+edit.shadows*(1-lum)*(1-lum)*.8;
  if(p.dreamy)delta+=4*amount;if(p.matte)delta+=2*amount;
  r+=delta;g+=delta;b+=delta;
  r+=edit.temp*.55+edit.tint*.18;g-=edit.tint*.28;b-=edit.temp*.55-edit.tint*.1;
  r=(r-127.5)*userCon+127.5;g=(g-127.5)*userCon+127.5;b=(b-127.5)*userCon+127.5;
  lum=.2126*r+.7152*g+.0722*b;r=lum+(r-lum)*userSat;g=lum+(g-lum)*userSat;b=lum+(b-lum)*userSat;
  
  let noise=0;
  if(grain){let hash=(Math.floor(x*invW*grid)*374761393+Math.floor(y*invH*grid*h/w)*668265263+seed*144269) | 0;hash=Math.imul(hash^(hash>>>13),1274126177);noise=(((hash^(hash>>>16))>>>0)/4294967295-.5)*grain*2;}
  const nx=2*x*invW-1,ny=2*y*invH-1,dark=1-vign*clamp((nx*nx+ny*ny-.25)/1.4,0,1);
  d[k]=(r+noise)*dark;d[k+1]=(g+noise)*dark;d[k+2]=(b+noise)*dark;
 }
 ctx.putImageData(image,0,0);
}
function roundedRectPath(ctx,x,y,w,h,r){const rr=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+rr,y);ctx.arcTo(x+w,y,x+w,y+h,rr);ctx.arcTo(x+w,y+h,x,y+h,rr);ctx.arcTo(x,y+h,x,y,rr);ctx.arcTo(x,y,x+w,y,rr);ctx.closePath();}
function drawSingleImageCover(ctx,img,rect){const scale=Math.max(rect.w/img.width,rect.h/img.height),dw=img.width*scale,dh=img.height*scale;ctx.drawImage(img,rect.x+(rect.w-dw)/2,rect.y+(rect.h-dh)/2,dw,dh);}
function collageRects(count,w,h,portrait=true){
 const gapRatio=.03;const g=Math.min(w,h)*gapRatio;const rect=(x,y,ww,hh)=>({x,y,w:ww,h:hh});
 const full=rect(0,0,w,h);
 if(count<=1)return [full];
 if(count===2)return portrait?[rect(0,0,w,(h-g)/2),rect(0,(h+g)/2,w,(h-g)/2)]:[rect(0,0,(w-g)/2,h),rect((w+g)/2,0,(w-g)/2,h)];
 if(count===3)return portrait?[rect(0,0,w,(h-g)*.56),rect(0,(h-g)*.56+g,(w-g)/2,h-(h-g)*.56-g),rect((w+g)/2,(h-g)*.56+g,(w-g)/2,h-(h-g)*.56-g)]:[rect(0,0,(w-g)*.56,h),rect((w-g)*.56+g,0,w-(w-g)*.56-g,(h-g)/2),rect((w-g)*.56+g,(h+g)/2,w-(w-g)*.56-g,(h-g)/2)];
 if(count===4){const cw=(w-g)/2,ch=(h-g)/2;return [rect(0,0,cw,ch),rect(cw+g,0,cw,ch),rect(0,ch+g,cw,ch),rect(cw+g,ch+g,cw,ch)];}
 if(count===5){const topH=(h-g)*.52,bottomH=h-topH-g,topW=(w-g)/2,cw=(w-2*g)/3;return [rect(0,0,topW,topH),rect(topW+g,0,topW,topH),rect(0,topH+g,cw,bottomH),rect(cw+g,topH+g,cw,bottomH),rect((cw+g)*2,topH+g,cw,bottomH)];} 
 if(count===6){const cw=(w-2*g)/3,ch=(h-g)/2;return Array.from({length:6},(_,i)=>rect((i%3)*(cw+g),Math.floor(i/3)*(ch+g),cw,ch));}
 const cols=3,rows=3,cw=(w-2*g)/3,ch=(h-2*g)/3,items=[];for(let i=0;i<Math.min(9,count);i++)items.push(rect((i%3)*(cw+g),Math.floor(i/3)*(ch+g),cw,ch));return items;
}
function singlePhotoCanvas(page,w,h,original=false,cache=true) {
 w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
 const photoId=primaryPhotoId(page);const key=['single',photoId||'empty',w,h,original,JSON.stringify(page.edit)].join('|');
 if(cache&&processingCache.has(key))return processingCache.get(key);
 const c=makeCanvas(w,h,true),ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const img=imageCache.get(photoId);
 if(img){
  const info=state.photos[photoId],geo=cropGeometry(info.width,info.height,w,h,page.edit);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2+geo.dx,h/2+geo.dy);ctx.rotate(geo.angle);ctx.scale(geo.scale*page.edit.flipX,geo.scale);ctx.drawImage(img,-info.width/2,-info.height/2,info.width,info.height);ctx.restore();
  if(!original)applyColor(c,page.edit,19,Math.min(w,h)/240);
 } else placeholder(ctx,w,h);
 if(cache)cacheCanvas(key,c);return c;
}
function collageCanvas(page,w,h,original=false,cache=true){
 w=Math.max(1,Math.round(w));h=Math.max(1,Math.round(h));
 const ids=pagePhotoIds(page).slice(0,Math.max(1,page.collageCount||4));const key=['collage',ids.join(','),page.collageCount,page.collageStyle,w,h,original,JSON.stringify(page.edit)].join('|');
 if(cache&&processingCache.has(key))return processingCache.get(key);
 const c=makeCanvas(w,h,true),ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 const style=COLLAGE_STYLES[page.collageStyle]||COLLAGE_STYLES.clean;ctx.fillStyle=style.bg;ctx.fillRect(0,0,w,h);
 const rects=collageRects(Math.max(1,page.collageCount||ids.length||4),w,h,h>w);const gap=Math.min(w,h)*(style.gap||.03);const radius=Math.min(w,h)*(style.round||0);
 if(!ids.length){placeholder(ctx,w,h);} else {
  rects.slice(0,ids.length).forEach((r,i)=>{
   const img=imageCache.get(ids[i]);if(!img)return;const frame=style.frame?Math.min(r.w,r.h)*Math.min(.15,style.frame*2):0;let x=r.x,y=r.y,rw=r.w,rh=r.h;
   if(style.polaroid){ctx.save();ctx.translate(x+rw/2,y+rh/2);ctx.rotate(((i%2)?1:-1)*(0.02+i*0.003));ctx.fillStyle='#fffefb';ctx.shadowColor='rgba(0,0,0,.16)';ctx.shadowBlur=18;ctx.shadowOffsetY=6;ctx.fillRect(-rw/2,-rh/2,rw,rh);ctx.shadowColor='transparent';const inner={x:-rw/2+frame,y:-rh/2+frame,w:rw-frame*2,h:rh-frame*2-frame*1.4};ctx.beginPath();ctx.rect(inner.x,inner.y,inner.w,inner.h);ctx.clip();drawSingleImageCover(ctx,img,inner);ctx.restore();return;}
   if(style.scrapbook){ctx.save();ctx.translate(x+rw/2,y+rh/2);ctx.rotate(((i%3)-1)*0.028);ctx.fillStyle='#fffdfa';ctx.shadowColor='rgba(0,0,0,.13)';ctx.shadowBlur=14;ctx.shadowOffsetY=5;roundedRectPath(ctx,-rw/2,-rh/2,rw,rh,radius);ctx.fill();ctx.shadowColor='transparent';ctx.save();roundedRectPath(ctx,-rw/2+frame,-rh/2+frame,rw-frame*2,rh-frame*2,radius*.8);ctx.clip();drawSingleImageCover(ctx,img,{x:-rw/2+frame,y:-rh/2+frame,w:rw-frame*2,h:rh-frame*2});ctx.restore();ctx.fillStyle=i%2?'#f7d7b6':'#ced8ed';ctx.fillRect(-rw*.18,-rh/2-6,rw*.36,12);ctx.restore();return;}
   if(style.film){ctx.fillStyle='#1f1d1a';ctx.fillRect(x,y,rw,rh);ctx.fillStyle='#fff';for(let n=0;n<3;n++){ctx.fillRect(x+rw*.06+n*rw*.28,y+4,rw*.1,5);ctx.fillRect(x+rw*.06+n*rw*.28,y+rh-9,rw*.1,5);}x+=frame;y+=frame;rw-=frame*2;rh-=frame*2;}
   if(style.editorial){ctx.fillStyle='#fff';ctx.fillRect(x,y,rw,rh);ctx.fillStyle='#222';font(ctx,Math.min(w,h)*.04,600,FONT);ctx.fillText(String(i+1).padStart(2,'0'),x+rw-12,y+rh-12);x+=frame;y+=frame;rw-=frame*2;rh-=frame*2;}
   if(style.pastel){const mats=['#fff8f2','#f7f0ff','#eef8ff','#fff4dc','#f2f8ef'];ctx.fillStyle=mats[i%mats.length];roundedRectPath(ctx,x,y,rw,rh,radius);ctx.fill();x+=frame;y+=frame;rw-=frame*2;rh-=frame*2;}
   if(style.shadow){ctx.save();ctx.shadowColor='rgba(0,0,0,.14)';ctx.shadowBlur=12;ctx.shadowOffsetY=5;ctx.fillStyle='#fff';roundedRectPath(ctx,x,y,rw,rh,radius);ctx.fill();ctx.restore();x+=frame;y+=frame;rw-=frame*2;rh-=frame*2;} else if(frame){ctx.fillStyle='#fff';roundedRectPath(ctx,x,y,rw,rh,radius);ctx.fill();x+=frame;y+=frame;rw-=frame*2;rh-=frame*2;}
   ctx.save();roundedRectPath(ctx,x,y,rw,rh,radius);ctx.clip();drawSingleImageCover(ctx,img,{x,y,w:rw,h:rh});ctx.restore();
  });
  if(!original)applyColor(c,page.edit,23,Math.min(w,h)/240);
 }
 if(cache)cacheCanvas(key,c);return c;
}
function mediaCanvas(page,w,h,original=false,cache=true){return page.mediaMode==='collage'?collageCanvas(page,w,h,original,cache):singlePhotoCanvas(page,w,h,original,cache);}
function drawCalendar(ctx,page,l,w,h) {
 const style=textStyle(page),s=l.s,{x,y,w:cw,h:ch}=l.cal,full=l.full;
 const ink=full?'#fffef8':'#2d332e',soft=full?'#dce1d5':'#7d877a',accent=full?'#f5d5b8':state.accent,holidayInk=full?'#ffb49e':'#c83f32';
 const weekendColor=full?'#f2caa0':'#aa5638';
 const lunarMuted=full?'#c2cbbe':'#8c9589';
 const lunarWeekend=full?'#d5dcd0':'#858e82';
 const lang=CAL_LANGS[state.calLang]||CAL_LANGS.zh;
 const m=String(page.month).padStart(2,'0');

 textLine(ctx,m,x,y+78*s,cw*.42,92*s,ink,400,'left',style.titleFamily||SERIF);

 let topSub=EN[page.month-1].toUpperCase();
 if(state.calLang==='ja')topSub=state.bilingualMonthStyle==='none'?lang.months[page.month-1]:`${lang.months[page.month-1]} · ${lang.wafu[page.month-1]}`;
 else if(state.calLang==='ko')topSub=state.bilingualMonthStyle==='none'?lang.months[page.month-1]:`${lang.months[page.month-1]} · ${EN[page.month-1].toUpperCase()}`;
 else if(state.calLang==='zh')topSub=state.bilingualMonthStyle==='none'?lang.months[page.month-1]:`${lang.months[page.month-1]} · ${EN[page.month-1].toUpperCase()}`;
 else if(state.bilingualMonthStyle==='none')topSub=lang.months[page.month-1];
 textLine(ctx,topSub,x+cw,y+32*s,cw*.65,20*s,ink,500,'right',style.metaFamily||FONT);
 textLine(ctx,String(state.year),x+cw,y+64*s,cw*.5,22*s,soft,400,'right',style.metaFamily||SERIF);

 ctx.strokeStyle=full?'#e8eddf55':'#d8ded2';ctx.lineWidth=1*s;ctx.beginPath();ctx.moveTo(x,y+104*s);ctx.lineTo(x+cw,y+104*s);ctx.stroke();

 const days=state.weekStart===1?lang.daysMon:lang.daysSun;
 const cellW=cw/7,headY=y+146*s,gridY=y+212*s,rowH=l.portrait?66*s:86*s;
 days.forEach((t,i)=>{
  const wd=(i+state.weekStart)%7,isWk=wd===0||wd===6;
  textLine(ctx,t,x+cellW*(i+.5),headY,cellW,19*s,isWk?weekendColor:soft,isWk?500:400,'center',style.metaFamily||FONT);
 });

 const events=monthEvents(page.month),eventMap=new Map();
 events.forEach(e=>{const key=e.date.day;const item=eventMap.get(key)||{styles:new Set(),titles:[]};item.styles.add(e.page.markStyle||'sketch');item.titles.push(e.page.title);eventMap.set(key,item);});
 monthGrid(state.year,page.month,state.weekStart).forEach((day,i)=>{
  if(!day)return;const col=i%7,row=Math.floor(i/7),wd=(col+state.weekStart)%7,cx=x+cellW*(col+.5),cy=gridY+row*rowH;
  const meta=dateMeta(state.year,page.month,day),special=eventMap.get(day),isWk=wd===0||wd===6;
  const mainColor=special?holidayInk:(meta.isStatutory?holidayInk:(isWk?weekendColor:ink));
  const numWeight=(special||meta.isStatutory)?500:(isWk?500:400);
  if(special){
   if(special.styles.has('filled')){ctx.beginPath();ctx.arc(cx,cy-14*s,24*s,0,Math.PI*2);ctx.fillStyle=accent;ctx.fill();textLine(ctx,String(day),cx,cy-3*s,cellW,32*s,full?'#342e28':'#fffdf5',500,'center',style.titleFamily||FONT);} 
   else {sketchCircle(ctx,cx,cy-14*s,24*s,20*s,holidayInk,2.4*s,day);textLine(ctx,String(day),cx,cy-3*s,cellW,32*s,mainColor,500,'center',style.titleFamily||FONT);} 
  }else textLine(ctx,String(day),cx,cy-3*s,cellW,32*s,mainColor,numWeight,'center',style.titleFamily||FONT);
  const sub=(meta.holiday||meta.lunar||'').slice(0,4);
  if(sub){
   const metaColor=meta.holiday?holidayInk:(isWk?lunarWeekend:lunarMuted);
   textLine(ctx,sub,cx,cy+22*s,cellW*.94,13*s,metaColor,meta.holiday?500:400,'center',style.metaFamily||FONT);
  }
 });
 const summary=[];
 if(events.length)summary.push(events.map(e=>`${e.date.day}日 ${e.page.title}`).join('  ·  '));
 if(summary.length)textLine(ctx,'●  '+summary.join('  ·  '),x,y+(l.portrait?608:780)*s,cw,17*s,events.length?accent:soft,400,'left',style.metaFamily||FONT);
}
function drawEvent(ctx,page,l) {
 const style=textStyle(page),{x,y,w,h}=l.event,s=l.s,center=l.portrait,tx=center?x+w/2:x,align=center?'center':'left';
 const ink=l.full?'#fffef8':'#354038',soft=l.full?'#e6e9dc':'#8e988b',accent=l.full?'#f0d4b4':state.accent,holidayInk=l.full?'#ffd8c7':'#c44b3c';
 const lang=CAL_LANGS[state.calLang]||CAL_LANGS.zh;
 const d=eventOccurrence(page);
 textLine(ctx,lang.eventKicker||'A DAY TO REMEMBER',tx,y,w,19*s,accent,500,align,style.metaFamily||FONT);
 textLine(ctx,page.title||lang.defaultEventTitle,tx,y+82*s,w,53*s,ink,style.titleWeight||500,align,style.titleFamily||FONT);
 if(d){
  const mmdd=`${String(d.month).padStart(2,'0')} . ${String(d.day).padStart(2,'0')}`;
  textLine(ctx,mmdd,tx,y+206*s,w,105*s,ink,400,align,style.titleFamily||SERIF);
  if(page.markStyle==='sketch'){const cx=center?tx:tx+95*s;sketchCircle(ctx,cx,y+182*s,88*s,58*s,holidayInk,2.8*s,d.day+d.month*10);}
  const weekday=d.exists&&!d.futureOrigin?lang.weekdays[new Date(Date.UTC(d.year,d.month-1,d.day)).getUTCDay()]:'';
  const meta=d.exists?dateMeta(d.year,d.month,d.day):{lunar:'',holiday:''};
  textLine(ctx,`${d.year}  /  ${weekday||'SPECIAL MEMORY'}`,tx,y+260*s,w,24*s,soft,400,align,style.metaFamily||FONT);
  const lunarNote=[meta.holiday,meta.lunar].filter(Boolean).join(' · ');
  if(lunarNote)textLine(ctx,lunarNote,tx,y+296*s,w,21*s,meta.holiday?holidayInk:accent,400,align,style.metaFamily||FONT);
  let note='';
  if(d.futureOrigin)note=lang.futureNote;
  else if(!d.exists)note=lang.leapNote;
  else if(page.repeat && d.year>d.originYear)note=lang.anniversary(d);
  else note=page.repeat?lang.repeatNote:lang.singleNote;
  textLine(ctx,note,tx,y+338*s,w,22*s,accent,400,align,style.metaFamily||FONT);
 }
 ctx.strokeStyle=l.full?'#e4e8dc55':'#dce1d5';ctx.lineWidth=s;ctx.beginPath();
 if(center){ctx.moveTo(tx-50*s,y+381*s);ctx.lineTo(tx+50*s,y+381*s);}else{ctx.moveTo(tx,y+381*s);ctx.lineTo(tx+100*s,y+381*s);}ctx.stroke();
}
function renderPage(page,canvas,{guides=false,original=false,cache=true}={}) {
 const ctx=canvas.getContext('2d',{colorSpace:'srgb'}),w=canvas.width,h=canvas.height,l=layout(page,w,h),s=l.s,style=textStyle(page);
 ctx.clearRect(0,0,w,h);
 ctx.fillStyle=l.film?'#eeeadd':l.postcard?'#f7f2e7':l.split?'#f7f6f1':'#fbfaf5';ctx.fillRect(0,0,w,h);
 if(l.postcard){ctx.strokeStyle='#d8ccb7';ctx.lineWidth=3*s;ctx.strokeRect(56*s,56*s,w-112*s,h-112*s);ctx.strokeStyle='#efe7d8';ctx.lineWidth=18*s;ctx.strokeRect(82*s,82*s,w-164*s,h-164*s);}
 if(l.split){ctx.fillStyle='#f0eee5';if(l.portrait){ctx.fillRect(42*s,870*s,w-84*s,h-918*s);ctx.fillStyle='#fbfaf6';ctx.fillRect(72*s,904*s,w-144*s,46*s);ctx.strokeStyle='#d8d4c8';ctx.lineWidth=1.5*s;ctx.beginPath();ctx.moveTo(86*s,927*s);ctx.lineTo(w-86*s,927*s);ctx.stroke();}else{ctx.fillRect(950*s,40*s,w-990*s,h-80*s);ctx.fillStyle='#fbfaf6';ctx.fillRect(980*s,78*s,w-1050*s,52*s);ctx.strokeStyle='#d8d4c8';ctx.lineWidth=1.5*s;ctx.beginPath();ctx.moveTo(1000*s,104*s);ctx.lineTo(w-68*s,104*s);ctx.stroke();}}
 const pc=mediaCanvas(page,l.photo.w,l.photo.h,original,cache);
 ctx.drawImage(pc,l.photo.x,l.photo.y,l.photo.w,l.photo.h);if(!cache){pc.width=1;pc.height=1;}
 if(l.film){
  ctx.strokeStyle='#343a30';ctx.lineWidth=12*s;ctx.strokeRect(l.photo.x-6*s,l.photo.y-6*s,l.photo.w+12*s,l.photo.h+12*s);
  textLine(ctx,`FRAME ${page.type==='month'?String(page.month).padStart(2,'0'):'S'}   /   MEMORIES ${state.year}`,l.photo.x,l.photo.y+l.photo.h+38*s,l.photo.w,16*s,'#8d947e',400,'left',FONT);
 }
 if(l.full){
  const alpha=clamp(page.overlayOpacity??72,0,100)/100,stop1=Math.round(alpha*.55*255).toString(16).padStart(2,'0'),stop2=Math.round(alpha*.82*255).toString(16).padStart(2,'0'),stop3=Math.round(alpha*255).toString(16).padStart(2,'0');
  const grad=l.portrait?ctx.createLinearGradient(0,h*.34,0,h):ctx.createLinearGradient(w*.38,0,w,0);
  grad.addColorStop(0,'#0e211300');grad.addColorStop(.33,`#0e2113${stop1}`);grad.addColorStop(.67,`#102319${stop2}`);grad.addColorStop(1,`#0b1d14${stop3}`);ctx.fillStyle=grad;
  if(l.full)ctx.fillRect(0,0,w,h); else if(l.portrait)ctx.fillRect(42*s,855*s,w-84*s,h-897*s); else ctx.fillRect(940*s,42*s,w-982*s,h-84*s);
 }
 if(page.type==='month')drawCalendar(ctx,page,l,w,h);else drawEvent(ctx,page,l);
 if(page.caption){
  const cc=l.full?'#e0e7d8':l.postcard?'#846e55':'#9aa18e',align=l.portrait?'center':'left',tx=l.portrait?w/2:l.caption.x;
  wrappedText(ctx,page.caption,tx,l.caption.y,l.caption.w,21*s,cc,page.caption.includes('\n')?3:2,align,1.55,style.captionFamily||FONT,style.captionWeight||400);
 }
 if(guides){
  ctx.save();const r=l.photo;
  if(gridMode!=='off'){
   const ratios=gridMode==='thirds'?[1/3,2/3]:gridMode==='golden'?[.382,.618]:[1/6,2/6,3/6,4/6,5/6];
   ctx.lineWidth=Math.max(.8,s*1.25);ctx.strokeStyle='#ffffffb3';ctx.shadowColor='#102a1255';ctx.shadowBlur=1;ctx.setLineDash([]);
   ratios.forEach(v=>{ctx.beginPath();ctx.moveTo(r.x+r.w*v,r.y);ctx.lineTo(r.x+r.w*v,r.y+r.h);ctx.stroke();ctx.beginPath();ctx.moveTo(r.x,r.y+r.h*v);ctx.lineTo(r.x+r.w,r.y+r.h*v);ctx.stroke();});
  }
  if(safeGuide){const m=3/25.4*300*s;ctx.strokeStyle=l.full||l.split?'#e6c797bf':'#ad947480';ctx.shadowBlur=0;ctx.lineWidth=Math.max(.7,s);ctx.setLineDash([5*s,5*s]);ctx.strokeRect(m,m,w-2*m,h-2*m);}
  ctx.restore();
 }
 return l;
}
function requestPreview() {
 if(previewScheduled)return;previewScheduled=true;
 requestAnimationFrame(()=>{previewScheduled=false;try{const c=$('preview'),d=dimensions(mobileEnabled()?100:150);if(c.width!==d.w||c.height!==d.h){c.width=d.w;c.height=d.h;}renderPage(current(),c,{guides:true,original:compare});resizePreview();updateQuality();updateCurrentThumb();}catch(e){console.error(e);toast('预览未能绘制，请尝试换一张照片或重新打开项目。');}});
}
function resizePreview() {
 const box=$('canvasStage').getBoundingClientRect();if(!box.width||!box.height)return;
 const d=dimensions(),mobile=mobileEnabled(),availableW=Math.max(12,box.width-(mobile?20:85)),availableH=Math.max(12,box.height-(mobile?12:50));
 const scale=Math.min(availableW/d.w,availableH/d.h,.68);
 $('preview').style.width=Math.round(d.w*scale)+'px';$('preview').style.height=Math.round(d.h*scale)+'px';
 $('sizeTop').textContent=state.orientation==='portrait'?'101.6 mm':'152.4 mm';$('sizeSide').textContent=state.orientation==='portrait'?'152.4 mm':'101.6 mm';
}
function updateQuality() {
 const p=current(),q=qualityPpi(p),el=$('qualityStatus');el.className='';
 if(q===null){el.textContent='上传照片后，可检查裁剪后的打印清晰度';return;}
 const level=q>=300?'适合 300 PPI 打印':q>=200?'低于 300 PPI，建议检查实印效果':'清晰度偏低，建议换更大原图或减少放大';
 el.textContent=`当前裁剪约 ${q} PPI · ${level}`;if(q<300)el.className='warning';
}
function scheduleThumbs() {clearTimeout(allThumbTimer);allThumbTimer=setTimeout(()=>{for(const p of state.pages)drawThumb(p);},160);}
function drawThumb(page) {const c=thumbCanvases.get(page.id);if(!c)return;const d=dimensions(22);c.width=d.w;c.height=d.h;renderPage(page,c);}
function updateCurrentThumb(){const p=current();drawThumb(p);}
function pageButton(page){
 const b=document.createElement('button');b.className='page-card'+(page.id===selected?' active':'');b.dataset.page=page.id;b.setAttribute('aria-label',page.type==='month'?`${state.year}年${page.month}月`:page.title);
 b.setAttribute('aria-pressed',String(page.id===selected));const wrap=document.createElement('div');wrap.className='thumb-wrap';const c=makeCanvas(88,132);wrap.append(c);b.append(wrap);thumbCanvases.set(page.id,c);
 const label=document.createElement('div');label.className='card-label';const t=document.createElement('span');
 const lang=CAL_LANGS[state.calLang]||CAL_LANGS.zh;
 t.textContent=page.type==='month'?String(page.month).padStart(2,'0')+'  '+(lang.wafu?lang.months[page.month-1]+'·'+lang.wafu[page.month-1]:lang.months[page.month-1]):page.title;label.append(t);
 if(page.type==='month'){const dot=document.createElement('i');dot.className=pageHasPhoto(page)?'filled':'';label.append(dot);}else{const sub=document.createElement('small');sub.textContent=page.date.slice(5).replace('-',' / ');label.append(sub);}
 b.append(label);b.onclick=()=>selectPage(page.id);return b;
}
function renderSidebar(){
 thumbCanvases.clear();$('monthPages').replaceChildren();$('eventPages').replaceChildren();
 state.pages.filter(p=>p.type==='month').forEach(p=>$('monthPages').append(pageButton(p)));
 state.pages.filter(p=>p.type==='event').forEach(p=>$('eventPages').append(pageButton(p)));
 $('pageCount').textContent=state.pages.length;$('eventCount').textContent=state.pages.length-12;
 $('addEventEmpty').textContent=state.pages.length>12?'＋ 再添加一个纪念日':'＋ 为特别的一天，单独留一页';
 $('readiness').textContent=`已添加照片 ${state.pages.filter(pageHasPhoto).length} / ${state.pages.length} 页`;
 $('batchApplyImportOrder').disabled=!state.photoOrder.length;
 scheduleThumbs();
}
function setPagePhoto(page,id){
 page.mediaMode='single';page.photoId=id;page.photoIds=[];Object.assign(page.edit,{zoom:1,panX:0,panY:0,rotation:0,straighten:0,flipX:1});
}
function fillCollageForPage(page,sourceIds=null){
 const ids=(sourceIds||state.photoOrder).filter(id=>state.photos[id]);
 const count=Math.max(2,Math.min(9,page.collageCount||4));
 const first=!sourceIds&&page.photoId&&state.photos[page.photoId]?[page.photoId]:[];
 const merged=[...first,...ids.filter(id=>!first.includes(id))].slice(0,count);
 page.mediaMode='collage';page.photoIds=merged;page.photoId=merged[0]||null;
}
function renderLibrary(){
 $('photoCount').textContent=Object.keys(state.photos).length;$('photoLibrary').replaceChildren();
 const ordered=(state.photoOrder||Object.keys(state.photos)).map(id=>state.photos[id]).filter(Boolean);
 ordered.forEach((p,index)=>{
  const card=document.createElement('div');card.className='library-card';
  const b=document.createElement('button');b.className='library-item';b.title=p.name+' · 点击用于当前页';
  const img=document.createElement('img');img.src=p.data;img.alt=p.name;img.loading='lazy';const label=document.createElement('small');label.textContent=p.name;b.append(img,label);
  b.onclick=()=>{change(()=>{const page=current();if(page.mediaMode==='collage'){const ids=pagePhotoIds(page);if(ids.includes(p.id))return;page.photoIds=[...ids,p.id].slice(-Math.max(2,Math.min(9,page.collageCount||4)));page.photoId=page.photoIds[0]||null;}else setPagePhoto(page,p.id);},{full:true});toast(current().mediaMode==='collage'?'照片已加入当前拼图':'照片已用于当前页');};
  const controls=document.createElement('div');controls.className='library-order';const no=document.createElement('small');no.textContent=String(index+1).padStart(2,'0');controls.append(no);
  for(const [step,symbol,title]of[[-1,'‹','前移'],[1,'›','后移']]){
   const btn=document.createElement('button');btn.type='button';btn.textContent=symbol;btn.setAttribute('aria-label',title+'素材 '+p.name);btn.disabled=index+step<0||index+step>=ordered.length;
   btn.onclick=()=>change(()=>{const a=state.photoOrder,i=a.indexOf(p.id);[a[i],a[i+step]]=[a[i+step],a[i]];},{full:true});controls.append(btn);
  }
  card.append(b,controls);$('photoLibrary').append(card);
 });
}
function selectPage(id){if(exportBusy||importing)return;if(mobileEnabled()&&mobilePane==='pages')setMobilePane('none');selected=id;compare=false;document.querySelectorAll('[data-page]').forEach(b=>{const active=b.dataset.page===id;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});syncControls();requestPreview();}
function formatEdit(key,value){if(key==='zoom')return Math.round(value*100)+'%';if(key==='strength')return Math.round(value)+'%';if(key==='straighten')return Number(value).toFixed(1)+'°';if(key==='exposure')return (value>0?'+':'')+Number(value).toFixed(2)+' EV';return (value>0?'+':'')+Math.round(value);}
function syncControls(){
 const p=current();$('yearInput').value=state.year;$('weekStart').value=state.weekStart;$('showLunar').checked=!!state.showLunar;$('showHolidays').checked=!!state.showHolidays;
 document.querySelectorAll('[data-orientation]').forEach(b=>b.classList.toggle('active',b.dataset.orientation===state.orientation));
 const lang=CAL_LANGS[state.calLang]||CAL_LANGS.zh;
 $('pageKicker').textContent=p.type==='month'?lang.kicker:lang.eventKicker;
 $('currentTitle').replaceChildren();
 if(p.type==='month'){
  const mTitle=lang.wafu?`${lang.months[p.month-1]} ${lang.wafu[p.month-1]}`:lang.months[p.month-1];
  $('currentTitle').append(document.createTextNode(mTitle));
  const s=document.createElement('span');s.textContent='/ '+EN[p.month-1];$('currentTitle').append(s);
 }else $('currentTitle').textContent=p.title;
 $('pagePosition').textContent=String(state.pages.findIndex(x=>x.id===p.id)+1).padStart(2,'0')+' / '+state.pages.length;
 document.querySelectorAll('[data-edit]').forEach(el=>{el.value=p.edit[el.dataset.edit];const out=$(el.id+'Value');if(out)out.textContent=formatEdit(el.dataset.edit,p.edit[el.dataset.edit]);});
 document.querySelectorAll('[data-preset]').forEach(b=>b.classList.toggle('active',b.dataset.preset===p.edit.preset));
 document.querySelectorAll('[data-template]').forEach(b=>b.classList.toggle('active',b.dataset.template===p.template));
 document.querySelectorAll('[data-accent]').forEach(b=>b.classList.toggle('active',b.dataset.accent===state.accent));

 document.querySelectorAll('[data-cal-lang]').forEach(b=>{
  const active=b.dataset.calLang===(state.calLang||'zh');b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));
 });
 if($('calLang'))$('calLang').value=state.calLang||'zh';
 if($('showLangSwitch'))$('showLangSwitch').checked=state.showLangSwitch!==false;
 if($('editorLangSwitch'))$('editorLangSwitch').classList.toggle('hidden',state.showLangSwitch===false);
 if($('calLangSettingsRow'))$('calLangSettingsRow').classList.toggle('hidden',state.showLangSwitch===false);
 if($('bilingualMonthStyle'))$('bilingualMonthStyle').value=state.bilingualMonthStyle||'sub';
 document.querySelectorAll('[data-text-style]').forEach(chip=>{
  const active=chip.dataset.textStyle===(p.textStyle||'modern');chip.classList.toggle('active',active);chip.setAttribute('aria-pressed',String(active));
 });

 $('caption').value=p.caption;$('textStyle').value=p.textStyle||'modern';$('overlayOpacity').value=p.overlayOpacity??72;$('overlayOpacityValue').textContent=Math.round(p.overlayOpacity??72)+'%';$('eventFields').classList.toggle('hidden',p.type!=='event');$('mediaMode').value=p.mediaMode||'single';$('collageSettings').classList.toggle('hidden',(p.mediaMode||'single')!=='collage');$('collageCount').value=String(Math.max(2,Math.min(9,p.collageCount||4)));$('collageStyle').value=p.collageStyle||'clean';
 if(p.type==='event'){$('eventTitle').value=p.title;$('eventDate').value=p.date;$('eventRepeat').checked=p.repeat;$('eventMarkStyle').value=p.markStyle||'sketch';const o=eventOccurrence(p);$('eventDateNote').textContent=o?(o.futureOrigin?'此年份早于最初日期，不会标入月历。':!o.exists?'此年没有 2 月 29 日；不会自动改到 2 月 28 日或 3 月 1 日。':!p.repeat&&o.year!==state.year?'该页保留实际日期，不标入当前年份月历。':`此页显示 ${o.year} 年 ${o.month} 月 ${o.day} 日。`):'';}
 const ids=pagePhotoIds(p),photo=state.photos[primaryPhotoId(p)];$('photoLabel').textContent=p.mediaMode==='collage'?(ids.length?`拼图 ${ids.length} / ${p.collageCount||4}`:'为这一页添加拼图照片'):(photo?photo.name:'为这一页添加照片');$('photoInfo').textContent=p.mediaMode==='collage'?(ids.length?'点击选择，可一次替换当前拼图所需照片':'点击选择多张照片，自动组成拼图'):(photo?`${photo.width} × ${photo.height} px · 点击替换`:'点击选择，或拖入照片');$('choosePhoto').classList.toggle('has-photo',!!ids.length);$('fillCollage').disabled=!state.photoOrder.length;$('fillCollage').textContent=`按导入顺序填充拼图（最多 ${p.collageCount||4} 张）`;['rotateLeft','rotateRight','flipPhoto','centerPhoto','zoom','straighten'].forEach(id=>$(id).disabled=p.mediaMode==='collage'); 
 $('compareBtn').classList.toggle('active',compare);$('compareBtn').setAttribute('aria-pressed',String(compare));$('compareBtn').textContent=compare?'◐ 返回调色效果':'◐ 查看原图';
 updateUndo();renderPresetSamples();syncMobileControls();
}
function syncAll(){renderSidebar();renderLibrary();syncControls();requestPreview();}
function renderPresetSamples(){
 if(mobileEnabled()&&mobilePane!=='tone')return;
 const p=current(),photo=state.photos[primaryPhotoId(p)];const key=(photo?photo.id:'empty')+'|'+(p.mediaMode||'single')+'|'+(p.photoIds||[]).join(',')+'|'+p.edit.zoom+'|'+p.edit.panX+'|'+p.edit.panY+'|'+p.edit.rotation+'|'+p.edit.straighten+'|'+p.edit.flipX;
 if(lastPresetPhoto===key)return;lastPresetPhoto=key;
 PRESETS.forEach(preset=>{const c=$('preset-'+preset.id),ctx=c.getContext('2d');const demo={...p,edit:{...EDIT_DEFAULT,zoom:p.edit.zoom,panX:p.edit.panX,panY:p.edit.panY,rotation:p.edit.rotation,straighten:p.edit.straighten,flipX:p.edit.flipX,preset:preset.id}};const src=mediaCanvas({...demo,mediaMode:'single'},180,120,false,false);ctx.drawImage(src,0,0,c.width,c.height);src.width=1;src.height=1;
  if(!photo)applyColor(c,demo.edit,17,1);
 });
}
function buildControls(){
 PRESETS.forEach(p=>{const b=document.createElement('button');b.className='preset';b.dataset.preset=p.id;b.title=p.name+'：'+p.description;b.setAttribute('aria-label',p.name);const sample=document.createElement('div');sample.className='preset-sample';const c=makeCanvas(180,120);c.id='preset-'+p.id;sample.append(c);const label=document.createElement('label');label.textContent=p.short;b.append(sample,label);b.onclick=()=>change(()=>{current().edit.preset=p.id;});$('presets').append(b);});
 ADJUSTMENTS.forEach(([key,name,min,max,step])=>{const div=document.createElement('div');div.className='range-field';const lab=document.createElement('label');lab.htmlFor=key;lab.textContent=name;const out=document.createElement('output');out.id=key+'Value';lab.append(out);const input=document.createElement('input');Object.assign(input,{type:'range',id:key,min,max,step});input.dataset.edit=key;div.append(lab,input);$('adjustments').append(div);});
 ACCENTS.forEach(color=>{const b=document.createElement('button');b.className='swatch';b.dataset.accent=color;b.style.background=color;b.title='强调色 '+color;b.setAttribute('aria-label','强调色 '+color);b.onclick=()=>change(()=>state.accent=color,{full:true});$('accentChoices').append(b);});
}
function setYear(value){const n=Number(value);if(!Number.isInteger(n)||n<1900||n>2100){$('yearInput').value=state.year;toast('年份需为 1900–2100 之间的整数');return;}if(n===state.year)return;change(()=>state.year=n,{full:true});}
function addEvent(){if(state.pages.length>=72){toast('单个项目最多 60 张纪念日页，请另存新项目。');return;}change(()=>{const p=newPage('event');p.date=`${state.year}-${String(new Date().getMonth()+1).padStart(2,'0')}-01`;state.pages.push(p);selected=p.id;},{full:true});if(mobileEnabled())setMobilePane('layout');$('eventTitle').focus();$('eventTitle').select();toast('已添加独立纪念日页，可设置照片、名称和日期');}
function tab(which){const pages=which==='pages';$('pagePanel').classList.toggle('hidden',!pages);$('photoPanel').classList.toggle('hidden',pages);$('pagesTab').classList.toggle('active',pages);$('photosTab').classList.toggle('active',!pages);$('pagesTab').setAttribute('aria-selected',String(pages));$('photosTab').setAttribute('aria-selected',String(!pages));}
function choosePhotos(mode='current'){if(importing){toast('照片正在读取，请勿重复导入');return;}if(exportBusy)return;if(mode==='batch-calendar'&&state.pages.some(p=>p.type==='month'&&pageHasPhoto(p))&&!confirm('这次批量导入会从 1 月开始替换月历照片，纪念日保持不变。是否继续？'))return;importMode=mode;$('photoInput').value='';$('photoInput').click();}
function readDataURL(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error('文件读取失败'));r.readAsDataURL(file);});}
async function decodeImage(data){
 return new Promise((resolve,reject)=>{const img=new Image();img.decoding='async';img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('图片无法解码，请检查文件是否完整或转成标准 JPEG 后重试'));img.src=data;});
}
async function isHeicFile(file){
 if(!file)return false;
 if(/^image\/(heic|heif)/i.test(file.type))return true;
 if(/\.(heic|heif)$/i.test(file.name))return true;
 if(!file.type||file.type==='application/octet-stream'){
  try{
   const slice=await file.slice(0,16).arrayBuffer();
   const view=new DataView(slice);
   if(view.byteLength>=12){
    const brand=String.fromCharCode(view.getUint8(8),view.getUint8(9),view.getUint8(10),view.getUint8(11)).toLowerCase();
    if(['heic','heix','heim','heis','hevc','hevx','mif1','msf1'].includes(brand))return true;
   }
  }catch(_){}
 }
 return false;
}
async function convertHeicToJpegDataUrl(file){
 try{
  const blobUrl=URL.createObjectURL(file);
  const img=new Image();
  img.decoding='async';
  await new Promise((resolve,reject)=>{
   img.onload=resolve;
   img.onerror=reject;
   img.src=blobUrl;
  });
  URL.revokeObjectURL(blobUrl);
  if(img.naturalWidth&&img.naturalHeight){
   let w=img.naturalWidth,h=img.naturalHeight;
   if(w*h>16e6){
    const s=Math.sqrt(16e6/(w*h));
    w=Math.round(w*s);
    h=Math.round(h*s);
   }
   const canvas=document.createElement('canvas');
   canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(img,0,0,w,h);
   return canvas.toDataURL('image/jpeg',0.95);
  }
 }catch(_){}
 const fn=typeof heic2any==='function'?heic2any:(typeof window!=='undefined'&&typeof window.heic2any==='function'?window.heic2any:null);
 if(fn){
  const res=await fn({blob:file,toType:'image/jpeg',quality:0.95});
  const jpegBlob=Array.isArray(res)?res[0]:res;
  return await readDataURL(jpegBlob);
 }
 throw new Error('当前浏览器不支持此 HEIC 照片直接解码，请转换格式后重试');
}
async function importPhotos(files,mode='current'){
 if(importing||exportBusy)return;const list=Array.from(files||[]);if(!list.length)return;
 importing=true;setWorkBusy(true);const selectedAtStart=selected;let imported=[],errors=[];
 try{
  let total=Object.values(state.photos).reduce((s,p)=>s+p.data.length*.75,0);
  for(let i=0;i<list.length;i++){
   const f=list[i];if(Object.keys(state.photos).length>=150){errors.push('素材库最多 150 张照片，请另存一个新项目。');break;}
   const isHeic=await isHeicFile(f);
   $('saveState').textContent=isHeic?(list.length>1?`转码 HEIC 照片 ${i+1} / ${list.length}`:'正在转码 HEIC 照片…'):`读取照片 ${i+1} / ${list.length}`;
   const isStandard=/^image\/(jpeg|png|webp)$/i.test(f.type)||(/\.(jpe?g|png|webp)$/i.test(f.name)&&(!f.type||f.type==='application/octet-stream'));
   if(!isHeic&&!isStandard){errors.push(`${f.name}：仅支持 JPG、PNG、WebP、HEIC/HEIF`);continue;}
   if(f.size>MAX_FILE){errors.push(`${f.name}：超过单张 30 MB`);continue;}
   if(total+f.size>MAX_TOTAL){errors.push(`${f.name}：素材累计超过 100 MB`);continue;}
   try{
    let data;
    if(isHeic){
     data=await convertHeicToJpegDataUrl(f);
    }else{
     data=await readDataURL(f);
     if(data.startsWith('data:;')){const ext=f.name.split('.').pop().toLowerCase();data=data.replace('data:;','data:image/'+(ext==='jpg'?'jpeg':ext)+';');}
    }
    const img=await decodeImage(data),width=img.naturalWidth,height=img.naturalHeight;
    if(width*height>40e6||!width||!height)throw new Error('单张图片需小于 4000 万像素');
    const id=uid(),p={id,name:f.name.slice(0,200),data,width,height};state.photos[id]=p;imageCache.set(id,img);imported.push(id);total+=(data.length*.75);
   }catch(e){errors.push(`${f.name}：${e.message}`);}
   await nextFrame();
  }
  if(imported.length){checkpoint();state.photoOrder.push(...imported);const page=state.pages.find(p=>p.id===selectedAtStart);if(mode==='current'&&page){if(page.mediaMode==='collage')fillCollageForPage(page,imported);else setPagePhoto(page,imported[0]);}else if(mode==='batch-calendar'){const months=state.pages.filter(p=>p.type==='month');const count=Math.min(months.length,imported.length);for(let i=0;i<count;i++)setPagePhoto(months[i],imported[i]);}invalidate();lastPresetPhoto='';syncAll();scheduleSave();toast(mode==='batch-calendar'?`已按导入顺序批量放入 ${Math.min(12,imported.length)} 张月历页`:`已导入 ${imported.length} 张照片${mode==='current'&&imported.length>1?'，其余可从素材库选择':''}`);}
  if(errors.length){console.warn(errors);alert('部分照片未导入：\n'+errors.slice(0,8).join('\n')+(errors.length>8?`\n另有 ${errors.length-8} 项`:''));}
 }finally{importing=false;setWorkBusy(false);if(!imported.length)$('saveState').textContent=db?'未导入新照片':'请手动保存项目';}
}
function autoAssign(){
 const used=new Set(state.pages.flatMap(pagePhotoIds));
 const ids=Object.values(state.photos).filter(p=>!used.has(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'zh-CN',{numeric:true})).map(p=>p.id);
 const empty=state.pages.filter(p=>p.type==='month'&&!pageHasPhoto(p));if(!ids.length||!empty.length){toast(!empty.length?'所有月历页都已有照片':'没有未使用的照片，请先导入素材');return;}
 const count=Math.min(ids.length,empty.length);change(()=>{for(let i=0;i<count;i++)setPagePhoto(empty[i],ids[i]);},{full:true});toast(`已按文件名顺序填充 ${count} 张月历页`);
}
function batchAssignByImportOrder(){
 if(!state.photoOrder.length){toast('请先导入照片');return;}
 if(state.pages.some(p=>p.type==='month'&&pageHasPhoto(p))&&!confirm('将按素材顺序重排月历并替换已有照片，纪念日保持不变。是否继续？'))return;
 const ids=state.photoOrder.filter(id=>state.photos[id]);const months=state.pages.filter(p=>p.type==='month');const count=Math.min(months.length,ids.length);
 change(()=>{for(let i=0;i<count;i++)setPagePhoto(months[i],ids[i]);},{full:true});toast(`已按导入顺序批量放入 ${count} 张月历页`);
}
function pointOnCanvas(e){const r=$('preview').getBoundingClientRect();return {x:(e.clientX-r.left)*$('preview').width/r.width,y:(e.clientY-r.top)*$('preview').height/r.height};}
function hitPhoto(pt){const l=layout(current(),$('preview').width,$('preview').height).photo;return pt.x>=l.x&&pt.x<=l.x+l.w&&pt.y>=l.y&&pt.y<=l.y+l.h;}
let currentTargetLang = 'ja';
let translateBusy = false;

function setTranslateStatus(msg, type = '') {
 const el = $('translateStatus');
 if (!el) return;
 if (!msg) {
  el.classList.add('hidden');
  el.textContent = '';
  el.className = 'translate-status hidden';
  return;
 }
 el.classList.remove('hidden');
 el.textContent = msg;
 el.className = 'translate-status ' + type;
}

function cleanAiOutput(text) {
 if (!text) return '';
 let s = String(text).trim();
 s = s.replace(/^```[a-zA-Z]*\n?([\s\S]*?)\n?```$/g, '$1').trim();
 s = s.replace(/^["'「『](.*)["'」』]$/s, '$1').trim();
 s = s.replace(/^(翻译|译文|日文|日语|中文|韩文|韩语|英文|英语|Translation|Result)\s*[:：]\s*/i, '').trim();
 return s;
}

async function requestOpenAiChat(messages, cfg) {
 let endpoint = (cfg.endpoint || 'https://api.openai.com/v1').trim();
 endpoint = endpoint.replace(/\/+$/, '');
 if (!endpoint.endsWith('/chat/completions')) {
  endpoint += '/chat/completions';
 }
 const headers = { 'Content-Type': 'application/json' };
 if (cfg.key) {
  headers['Authorization'] = `Bearer ${cfg.key.trim()}`;
 }
 const payload = {
  model: cfg.model || 'gpt-4o-mini',
  messages,
  temperature: typeof cfg.temp === 'number' ? cfg.temp : 0.7
 };
 const res = await fetch(endpoint, {
  method: 'POST',
  headers,
  body: JSON.stringify(payload)
 });
 if (!res.ok) {
  let errDetail = `${res.status} ${res.statusText}`;
  try {
   const errJson = await res.json();
   if (errJson && errJson.error && errJson.error.message) {
    errDetail += `: ${errJson.error.message}`;
   }
  } catch (_) {}
  throw new Error(errDetail);
 }
 const data = await res.json();
 const choice = data.choices && data.choices[0];
 const content = choice && choice.message && choice.message.content;
 if (!content) throw new Error('API 返回内容为空');
 return cleanAiOutput(content);
}

const TARGET_LANG_NAMES = {
 zh: '简体中文 (自然、优美的相册文字)',
 ja: '日本語 (美しく情緒豊かな和文カレンダーの言葉)',
 ko: '한국어 (따뜻하고 감성적인 달력 포토 캘린더 문구)',
 en: 'English (poetic, warm, aesthetic photo calendar caption)'
};

async function translateCaptionText(text, targetLang) {
 const cfg = getOpenAiConfig();
 if (!cfg.key && !cfg.endpoint.includes('localhost') && !cfg.endpoint.includes('127.0.0.1')) {
  openOpenaiModal();
  throw new Error('请先在设置中填写 API Key (密钥)');
 }
 const targetDesc = TARGET_LANG_NAMES[targetLang] || targetLang;
 const sysPrompt = cfg.prompt || DEFAULT_AI_PROMPT;
 const messages = [
  { role: 'system', content: sysPrompt },
  { role: 'user', content: `请将以下日历短句翻译或转译为 ${targetDesc}。只需输出翻译结果：\n\n${text}` }
 ];
 return await requestOpenAiChat(messages, cfg);
}

async function doTranslateCurrent() {
 if (translateBusy) return;
 const p = current();
 const source = (p.caption || '').trim();
 if (!source) {
  setRandomInspiration(currentTargetLang);
  toast('当前页无寄语，已自动填入应季灵感文案');
  return;
 }
 translateBusy = true;
 setTranslateStatus('正在翻译当前页寄语…', 'loading');
 try {
  const translated = await translateCaptionText(source, currentTargetLang);
  const mode = $('translateMode') ? $('translateMode').value : 'replace';
  change(() => {
   if (mode === 'bilingual') {
    const firstLine = source.split('\n')[0].slice(0, 44);
    p.caption = `${firstLine}\n${translated}`.slice(0, 90);
   } else {
    p.caption = translated.slice(0, 90);
   }
  }, { full: true });
  setTranslateStatus('✅ 翻译完成并已应用到当前页', 'success');
  toast('寄语翻译完成');
 } catch (e) {
  console.error('Translation failed:', e);
  setTranslateStatus(`❌ 翻译失败：${e.message}`, 'error');
 } finally {
  translateBusy = false;
 }
}

async function doBatchTranslate() {
 if (translateBusy) return;
 const pagesWithCaptions = state.pages.filter(p => (p.caption || '').trim().length > 0);
 if (!pagesWithCaptions.length) {
  toast('全册尚无寄语，可使用“🎲 灵感寄语”快速生成');
  return;
 }
 if (!confirm(`将对全册 ${pagesWithCaptions.length} 个已有寄语的页面执行翻译。是否继续？`)) return;
 translateBusy = true;
 const mode = $('translateMode') ? $('translateMode').value : 'replace';
 let successCount = 0;
 checkpoint();
 try {
  for (let i = 0; i < pagesWithCaptions.length; i++) {
   const p = pagesWithCaptions[i];
   setTranslateStatus(`正在全册翻译 ${i + 1} / ${pagesWithCaptions.length}…`, 'loading');
   await nextFrame();
   try {
    const source = p.caption.trim();
    const translated = await translateCaptionText(source, currentTargetLang);
    if (mode === 'bilingual') {
     const firstLine = source.split('\n')[0].slice(0, 44);
     p.caption = `${firstLine}\n${translated}`.slice(0, 90);
    } else {
     p.caption = translated.slice(0, 90);
    }
    successCount++;
   } catch (err) {
    console.warn(`Page ${p.id} translation error:`, err);
   }
  }
  invalidate();
  syncControls();
  requestPreview();
  scheduleSave();
  setTranslateStatus(`✅ 全册翻译完成，共更新 ${successCount} 页`, 'success');
  toast(`全册翻译完成，成功 ${successCount} 页`);
 } catch (e) {
  setTranslateStatus(`❌ 批处理中断：${e.message}`, 'error');
 } finally {
  translateBusy = false;
 }
}

function setRandomInspiration(lang) {
 const p = current();
 const l = lang || currentTargetLang || state.calLang || 'zh';
 let quote = '';
 if (p.type === 'month' && SEASONAL_QUOTES[p.month]) {
  quote = SEASONAL_QUOTES[p.month][l] || SEASONAL_QUOTES[p.month].zh;
 } else if (SEASONAL_QUOTES.event) {
  quote = SEASONAL_QUOTES.event[l] || SEASONAL_QUOTES.event.zh;
 }
 if (quote) {
  change(() => {
   p.caption = quote.slice(0, 90);
  }, { full: true });
  setTranslateStatus(`已填充 ${l.toUpperCase()} 灵感寄语`, 'success');
 }
}

function openOpenaiModal() {
 const cfg = getOpenAiConfig();
 if ($('apiEndpoint')) $('apiEndpoint').value = cfg.endpoint || 'https://api.openai.com/v1';
 if ($('apiKey')) $('apiKey').value = cfg.key || '';
 if ($('apiModel')) $('apiModel').value = cfg.model || 'gpt-4o-mini';
 if ($('apiTemp')) $('apiTemp').value = cfg.temp !== undefined ? cfg.temp : 0.7;
 if ($('apiPrompt')) $('apiPrompt').value = cfg.prompt || DEFAULT_AI_PROMPT;
 if ($('apiTestResult')) {
  $('apiTestResult').textContent = '';
  $('apiTestResult').className = 'api-test-result';
 }
 if ($('openaiDialog')) $('openaiDialog').showModal();
}

function saveOpenaiFromModal() {
 const endpoint = ($('apiEndpoint') ? $('apiEndpoint').value : '').trim();
 const key = ($('apiKey') ? $('apiKey').value : '').trim();
 const model = ($('apiModel') ? $('apiModel').value : '').trim() || 'gpt-4o-mini';
 const temp = clamp($('apiTemp') ? Number($('apiTemp').value) : 0.7, 0, 2);
 const prompt = ($('apiPrompt') ? $('apiPrompt').value : '').trim() || DEFAULT_AI_PROMPT;

 saveOpenAiConfig({ endpoint, key, model, temp, prompt });
 if ($('openaiDialog')) $('openaiDialog').close();
 toast('AI 接口配置已保存至本机');
}

async function testOpenAiConnection() {
 const resSpan = $('apiTestResult');
 if (resSpan) {
  resSpan.textContent = '正在测试连接…';
  resSpan.className = 'api-test-result testing';
 }
 const testCfg = {
  endpoint: ($('apiEndpoint') ? $('apiEndpoint').value : '').trim(),
  key: ($('apiKey') ? $('apiKey').value : '').trim(),
  model: ($('apiModel') ? $('apiModel').value : '').trim() || 'gpt-4o-mini',
  temp: 0.5,
  prompt: 'You are a test assistant.'
 };
 try {
  const reply = await requestOpenAiChat([
   { role: 'user', content: 'Say "OK"' }
  ], testCfg);
  if (resSpan) {
   resSpan.textContent = `✅ 连通成功！模型响应: ${reply.slice(0, 30)}`;
   resSpan.className = 'api-test-result success';
  }
 } catch (err) {
  if (resSpan) {
   resSpan.textContent = `❌ 连接失败: ${err.message}`;
   resSpan.className = 'api-test-result error';
  }
 }
}

function applyApiPreset(presetKey) {
 if (!API_PRESETS[presetKey]) return;
 const p = API_PRESETS[presetKey];
 if ($('apiEndpoint')) $('apiEndpoint').value = p.endpoint;
 if ($('apiModel')) $('apiModel').value = p.model;
}

function bindUI(){
 $('yearInput').onchange=e=>setYear(e.target.value);$('prevYear').onclick=()=>setYear(state.year-1);$('nextYear').onclick=()=>setYear(state.year+1);
 document.querySelectorAll('[data-orientation]').forEach(b=>b.onclick=()=>{if(b.dataset.orientation===state.orientation)return;change(()=>{state.orientation=b.dataset.orientation;state.pages.forEach(p=>Object.assign(p.edit,{panX:0,panY:0}));},{full:true});toast('已切换全册方向，请检查不同相框比例下的构图');});
 $('pagesTab').onclick=()=>tab('pages');$('photosTab').onclick=()=>tab('photos');$('addEvent').onclick=addEvent;$('addEventEmpty').onclick=addEvent;
 $('importPhotos').onclick=()=>choosePhotos('library');$('batchAssign').onclick=()=>choosePhotos('batch-calendar');$('choosePhoto').onclick=()=>choosePhotos('current');$('photoInput').onchange=e=>importPhotos(e.target.files,importMode);$('autoAssign').onclick=autoAssign;
 $('undoBtn').onclick=()=>historyMove(undoStack,redoStack);$('redoBtn').onclick=()=>historyMove(redoStack,undoStack);
 $('prevPage').onclick=()=>{const n=state.pages.findIndex(p=>p.id===selected);selectPage(state.pages[(n-1+state.pages.length)%state.pages.length].id);};
 $('nextPage').onclick=()=>{const n=state.pages.findIndex(p=>p.id===selected);selectPage(state.pages[(n+1)%state.pages.length].id);};
 $('gridMode').onchange=e=>{gridMode=e.target.value;requestPreview();};$('safeGuide').onchange=e=>{safeGuide=e.target.checked;requestPreview();};$('compareBtn').onclick=()=>{compare=!compare;syncControls();requestPreview();};
 $('rotateLeft').onclick=()=>change(()=>{current().edit.rotation=(current().edit.rotation+270)%360;current().edit.panX=0;current().edit.panY=0;});
 $('rotateRight').onclick=()=>change(()=>{current().edit.rotation=(current().edit.rotation+90)%360;current().edit.panX=0;current().edit.panY=0;});
 $('flipPhoto').onclick=()=>change(()=>current().edit.flipX*=-1);$('centerPhoto').onclick=()=>change(()=>{current().edit.panX=0;current().edit.panY=0;});
 $('resetCrop').onclick=()=>change(()=>Object.assign(current().edit,{zoom:1,panX:0,panY:0,rotation:0,straighten:0,flipX:1}));
 $('mediaMode').onchange=e=>change(()=>{const page=current();page.mediaMode=e.target.value;if(page.mediaMode==='collage'){page.collageCount=Math.max(2,Math.min(9,page.collageCount||4));fillCollageForPage(page);}else if(page.photoIds?.length){setPagePhoto(page,page.photoIds[0]);}},{full:true});
 $('collageCount').onchange=e=>change(()=>{const page=current();page.collageCount=clamp(Number(e.target.value),2,9);if(page.mediaMode==='collage')fillCollageForPage(page,[...new Set([...(page.photoIds||[]),...state.photoOrder])]);},{full:true});
 $('collageStyle').onchange=e=>change(()=>current().collageStyle=e.target.value,{full:true});
 $('fillCollage').onclick=()=>change(()=>fillCollageForPage(current()),{full:true});
 $('batchApplyImportOrder').onclick=batchAssignByImportOrder;
 document.querySelectorAll('[data-edit]').forEach(el=>{let active=false;
  const start=()=>{if(!active){checkpoint();active=true;}};el.addEventListener('pointerdown',start);el.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')||e.key==='Home'||e.key==='End')start();});
  el.addEventListener('input',()=>{start();const key=el.dataset.edit;current().edit[key]=Number(el.value);$(el.id+'Value').textContent=formatEdit(key,Number(el.value));invalidate();requestPreview();});
  const end=()=>{if(!active)return;active=false;scheduleSave();renderPresetSamples();};el.addEventListener('change',end);el.addEventListener('pointerup',end);el.addEventListener('blur',end);
 });
 $('applyStyleAll').onclick=()=>{change(()=>{const {preset,strength}=current().edit;state.pages.forEach(p=>Object.assign(p.edit,{preset,strength}));});toast('已应用全册；各页构图和手动调色保持不变');};
 $('textStyle').onchange=e=>change(()=>current().textStyle=e.target.value,{full:true});
 document.querySelectorAll('[data-text-style]').forEach(chip=>{
  chip.onclick=()=>change(()=>{current().textStyle=chip.dataset.textStyle;},{full:true});
 });
 document.querySelectorAll('[data-cal-lang]').forEach(btn=>{
  btn.onclick=()=>change(()=>{state.calLang=btn.dataset.calLang;},{full:true});
 });
 if($('calLang'))$('calLang').onchange=e=>change(()=>{state.calLang=e.target.value;},{full:true});
 if($('showLangSwitch'))$('showLangSwitch').onchange=e=>change(()=>{state.showLangSwitch=e.target.checked;},{full:true});
 if($('bilingualMonthStyle'))$('bilingualMonthStyle').onchange=e=>change(()=>{state.bilingualMonthStyle=e.target.value;},{full:true});
 if($('translateToggleBtn'))$('translateToggleBtn').onclick=()=>{if($('aiTranslateBox'))$('aiTranslateBox').classList.toggle('open');};
 document.querySelectorAll('[data-target-lang]').forEach(chip=>{
  chip.onclick=()=>{
   currentTargetLang=chip.dataset.targetLang;
   document.querySelectorAll('[data-target-lang]').forEach(c=>c.classList.toggle('active',c.dataset.targetLang===currentTargetLang));
  };
 });
 if($('doTranslateBtn'))$('doTranslateBtn').onclick=doTranslateCurrent;
 if($('doBatchTranslateBtn'))$('doBatchTranslateBtn').onclick=doBatchTranslate;
 if($('randomInspirationBtn'))$('randomInspirationBtn').onclick=()=>setRandomInspiration();
 if($('openAiSettingsBtn'))$('openAiSettingsBtn').onclick=openOpenaiModal;
 if($('aiConfigHeaderBtn'))$('aiConfigHeaderBtn').onclick=openOpenaiModal;
 if($('closeOpenaiDialog'))$('closeOpenaiDialog').onclick=()=>$('openaiDialog').close();
 if($('cancelOpenaiBtn'))$('cancelOpenaiBtn').onclick=()=>$('openaiDialog').close();
 if($('saveOpenaiBtn'))$('saveOpenaiBtn').onclick=saveOpenaiFromModal;
 if($('testApiBtn'))$('testApiBtn').onclick=testOpenAiConnection;
 if($('apiPresetSelect'))$('apiPresetSelect').onchange=e=>applyApiPreset(e.target.value);
 if($('toggleKeyVisibility'))$('toggleKeyVisibility').onclick=()=>{
  const input=$('apiKey');if(input)input.type=input.type==='password'?'text':'password';
 };
 let opacityActive=false;
 $('overlayOpacity').oninput=e=>{if(exportBusy||importing)return;if(!opacityActive){checkpoint();opacityActive=true;}current().overlayOpacity=clamp(e.target.value,0,100);$('overlayOpacityValue').textContent=current().overlayOpacity+'%';requestPreview();};
 $('overlayOpacity').onchange=()=>{opacityActive=false;scheduleSave();scheduleThumbs();};
 $('overlayOpacity').onblur=()=>{opacityActive=false;scheduleSave();};
 $('resetTone').onclick=()=>change(()=>{const edit=current().edit;Object.assign(edit,{preset:'original',strength:100});ADJUSTMENTS.forEach(([key])=>edit[key]=0);});
 document.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>change(()=>current().template=b.dataset.template,{full:true}));
 $('applyLayoutAll').onclick=()=>{change(()=>{const ref=current();state.pages.forEach(p=>{p.template=ref.template;p.textStyle=ref.textStyle;p.overlayOpacity=ref.overlayOpacity;});},{full:true});toast('版式、文字与叠印透明度已应用全册，请逐页检查裁剪');};
 $('caption').onchange=e=>change(()=>current().caption=e.target.value.slice(0,90));
 $('eventTitle').onchange=e=>change(()=>{current().title=e.target.value.trim().slice(0,28)||'我们的纪念日';},{full:true});
 $('eventDate').onchange=e=>{if(!parseDate(e.target.value)){toast('请输入 1900–2100 年内有效的公历日期');syncControls();return;}change(()=>current().date=e.target.value,{full:true});};
 $('eventRepeat').onchange=e=>change(()=>current().repeat=e.target.checked,{full:true});
 $('eventMarkStyle').onchange=e=>change(()=>current().markStyle=e.target.value,{full:true});
 $('deleteEvent').onclick=()=>{if(current().type!=='event')return;change(()=>{state.pages=state.pages.filter(p=>p.id!==selected);selected=state.pages[0].id;},{full:true});toast('已删除纪念日页，可通过撤销恢复');};
 $('weekStart').onchange=e=>change(()=>state.weekStart=Number(e.target.value),{full:true});
 $('showLunar').onchange=e=>change(()=>state.showLunar=e.target.checked,{full:true});
 $('showHolidays').onchange=e=>change(()=>state.showHolidays=e.target.checked,{full:true});
 $('newProject').onclick=()=>{if(importing||exportBusy)return;if(!confirm('新建项目会替换当前工作区及本机自动保存。请先保存当前项目文件；确定继续吗？'))return;const year=state.year;state={version:VERSION,app:'Yearframe',year,orientation:'portrait',weekStart:1,accent:ACCENTS[0],showLunar:true,showHolidays:true,calLang:'zh',showLangSwitch:true,bilingualMonthStyle:'sub',pages:[],photos:{},photoOrder:[]};state.pages=Array.from({length:12},(_,i)=>newPage('month',i+1));selected=state.pages[0].id;imageCache.clear();undoStack=[];redoStack=[];lastPresetPhoto='';invalidate();syncAll();scheduleSave();toast('已新建空白相册日历');};
 $('helpBtn').onclick=()=>$('helpDialog').showModal();$('saveProject').onclick=saveProjectFile;$('openProject').onclick=()=>{$('projectInput').value='';$('projectInput').click();};$('projectInput').onchange=e=>{if(e.target.files[0])openProjectFile(e.target.files[0]);};
 $('exportBtn').onclick=()=>{if(importing){toast('照片尚在读取，请读取完成后导出');return;}compare=false;syncControls();requestPreview();updateExportDialog();$('exportStatus').textContent='';$('exportProgress').classList.add('hidden');$('exportDialog').showModal();};
 ['exportScope','exportFormat','exportPpi','allowEmpty'].forEach(id=>$(id).onchange=updateExportDialog);
 $('startExport').onclick=performExport;$('cancelExport').onclick=()=>{if(exportBusy){cancelExportRequested=true;$('exportStatus').textContent='正在取消…';}else $('exportDialog').close();};
 $('exportDialog').addEventListener('cancel',e=>{if(exportBusy){e.preventDefault();cancelExportRequested=true;}});
 $('closeExport').onclick=e=>{if(exportBusy){e.preventDefault();cancelExportRequested=true;}};
 document.addEventListener('keydown',e=>{const input=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!input){e.preventDefault();if(e.shiftKey)historyMove(redoStack,undoStack);else historyMove(undoStack,redoStack);}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();saveProjectFile();}});
 window.addEventListener('resize',resizePreview);if(window.ResizeObserver)new ResizeObserver(resizePreview).observe($('canvasStage'));
 bindH5Crop();
 bindMobileUI();
}
/* Persistence is optional. The explicit project file is the portable backup. */
async function openDatabase(){return new Promise((resolve,reject)=>{if(!window.indexedDB){reject(new Error('IndexedDB unavailable'));return;}const req=indexedDB.open('yearframe-local-v3',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('存储被其他页面占用'));});}
function dbRead(){return new Promise((resolve,reject)=>{const tx=db.transaction('projects','readonly'),r=tx.objectStore('projects').get('latest');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function dbWrite(value){return new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(value,'latest');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('save aborted'));});}
function scheduleSave(){
 if(!ready)return;clearTimeout(saveTimer);$('saveState').textContent=db?'有更改 · 正在保存':'请手动保存项目';$('saveState').className='save-state'+(db?'':' warn');
 saveTimer=setTimeout(async()=>{if(!db)return;try{await dbWrite(state);$('saveState').textContent='已自动保存到本机';$('saveState').className='save-state ok';}catch(e){dbFailed=true;console.warn(e);$('saveState').textContent='自动保存失败 · 请保存项目';$('saveState').className='save-state warn';}},900);
}
function downloadBlobDirect(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function saveProjectFile(){if(importing||exportBusy){toast('照片正在读取，读取完成后才能保存完整项目');return;}downloadBlob(new Blob([JSON.stringify(state)],{type:'application/json'}),`岁映_${state.year}_相册项目.yearframe.json`);toast('项目文件已生成，内含照片和编辑参数，请妥善保存');}
function cleanEdit(edit={}){edit=edit&&typeof edit==='object'?edit:{};const e={...EDIT_DEFAULT};const ranges={zoom:[1,4],panX:[-1,1],panY:[-1,1],straighten:[-30,30],strength:[0,100],exposure:[-2,2],contrast:[-50,50],saturation:[-100,100],temp:[-50,50],tint:[-50,50],highlights:[-50,50],shadows:[-50,50],grain:[0,50],vignette:[0,50]};for(const[k,[a,b]]of Object.entries(ranges))if(Number.isFinite(edit[k]))e[k]=clamp(edit[k],a,b);e.rotation=[0,90,180,270].includes(edit.rotation)?edit.rotation:0;e.flipX=edit.flipX===-1?-1:1;e.preset=PRESETS.some(p=>p.id===edit.preset)?edit.preset:'original';return e;}
async function validateProject(raw){
 if(!raw||![1,2,3,4,5].includes(raw.version)||raw.app!=='Yearframe'||!Array.isArray(raw.pages)||raw.pages.length<12||raw.pages.length>72||!raw.photos||typeof raw.photos!=='object'||Array.isArray(raw.photos))throw new Error('不是支持的岁映项目文件');
 if(!Number.isInteger(raw.year)||raw.year<1900||raw.year>2100)throw new Error('项目年份无效');
 const result={version:VERSION,app:'Yearframe',year:raw.year,orientation:raw.orientation==='landscape'?'landscape':'portrait',weekStart:raw.weekStart===0?0:1,accent:ACCENTS.includes(raw.accent)?raw.accent:ACCENTS[0],showLunar:raw.showLunar!==false,showHolidays:raw.showHolidays!==false,calLang:['zh','ja','ko','en'].includes(raw.calLang)?raw.calLang:'zh',showLangSwitch:raw.showLangSwitch!==false,bilingualMonthStyle:['sub','none'].includes(raw.bilingualMonthStyle)?raw.bilingualMonthStyle:'sub',pages:[],photos:{},photoOrder:[]};
 const seen=new Set(),months=new Set(),loaded=new Map();let total=0;
 for(const p of raw.pages){
  if(!p||!['month','event'].includes(p.type)||typeof p.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)||seen.has(p.id))throw new Error('页面标识或类型无效');seen.add(p.id);
  if(p.type==='month'){if(!Number.isInteger(p.month)||p.month<1||p.month>12||months.has(p.month))throw new Error('月份页缺失或重复');months.add(p.month);}else if(!parseDate(p.date))throw new Error('纪念日期无效');
  result.pages.push({id:p.id,type:p.type,month:p.type==='month'?p.month:null,photoId:typeof p.photoId==='string'?p.photoId:null,photoIds:Array.isArray(p.photoIds)?p.photoIds.filter(id=>typeof id==='string').slice(0,9):[],mediaMode:p.mediaMode==='collage'?'collage':'single',collageCount:Number.isFinite(p.collageCount)?Math.round(clamp(p.collageCount,2,9)):4,collageStyle:Object.hasOwn(COLLAGE_STYLES,p.collageStyle)?p.collageStyle:'clean',template:['minimal','film','full','split','postcard'].includes(p.template)?p.template:'minimal',caption:typeof p.caption==='string'?p.caption.slice(0,90):'',textStyle:Object.hasOwn(TEXT_STYLES,p.textStyle)?p.textStyle:'modern',overlayOpacity:Number.isFinite(p.overlayOpacity)?clamp(p.overlayOpacity,0,100):72,edit:cleanEdit(p.edit),...(p.type==='event'?{title:typeof p.title==='string'?p.title.slice(0,28)||'我们的纪念日':'我们的纪念日',date:p.date,repeat:!!p.repeat,markStyle:['sketch','filled'].includes(p.markStyle)?p.markStyle:'sketch'}: {})});
 }
 if(months.size!==12)throw new Error('项目必须恰好包含 12 个月份页');
 const entries=Object.entries(raw.photos);if(entries.length>150)throw new Error('项目照片数量超过 150 张');
 for(const [id,p]of entries){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||id==='__proto__'||id==='constructor'||id==='prototype'||!p||typeof p.data!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(p.data))throw new Error('包含无效或不受支持的图片数据');
  const size=p.data.length*.75;total+=size;if(size>MAX_FILE+200||total>MAX_TOTAL+1000)throw new Error('项目照片数据超过限制');
  const img=await decodeImage(p.data);if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>40e6)throw new Error('图片像素尺寸超过限制');
  result.photos[id]={id,name:typeof p.name==='string'?p.name.slice(0,200):'照片',data:p.data,width:img.naturalWidth,height:img.naturalHeight};loaded.set(id,img);await nextFrame();
 }
 result.photoOrder=[...new Set([...(Array.isArray(raw.photoOrder)?raw.photoOrder.filter(id=>typeof id==='string'&&Object.hasOwn(result.photos,id)):[]),...entries.map(([id])=>id)])];
 for(const p of result.pages){if(p.photoId&&!Object.hasOwn(result.photos,p.photoId))throw new Error('页面引用的照片丢失');if((p.photoIds||[]).some(id=>!Object.hasOwn(result.photos,id)))throw new Error('拼图页面引用的照片丢失');if(p.mediaMode==='collage'&&!(p.photoIds||[]).length&&p.photoId&&Object.hasOwn(result.photos,p.photoId))p.photoIds=[p.photoId];}
 result.pages.sort((a,b)=>a.type===b.type?(a.type==='month'?a.month-b.month:0):a.type==='month'?-1:1);
 return {state:result,loaded};
}
async function openProjectFile(file){
 if(importing||exportBusy)return;
 if(file.size>145*1024*1024){toast('项目文件超过 145 MB，请使用较小的项目');return;}
 if((Object.keys(state.photos).length||state.pages.length>12)&&!confirm('打开项目将替换当前工作区。请先保存当前项目；是否继续？'))return;
 importing=true;setWorkBusy(true);$('saveState').textContent='正在读取项目…';
 try{const parsed=JSON.parse(await file.text());const v=await validateProject(parsed);state=v.state;imageCache=v.loaded;selected=state.pages[0].id;undoStack=[];redoStack=[];invalidate();lastPresetPhoto='';syncAll();scheduleSave();toast('项目已打开，可以继续编辑');}catch(e){console.error(e);toast('打开失败：'+e.message);$('saveState').textContent='项目未更改';}finally{importing=false;setWorkBusy(false);}
}
/* Binary encoders: no dependency or CDN required. ZIP entries use STORE; images
 * are already compressed. UTF-8 filenames, CRC32 and central directory included. */
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(bytes){let c=0xffffffff;for(let i=0;i<bytes.length;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function chunk(type,data){const name=encoder.encode(type),out=new Uint8Array(data.length+12),dv=new DataView(out.buffer);dv.setUint32(0,data.length);out.set(name,4);out.set(data,8);dv.setUint32(data.length+8,crc32(out.subarray(4,data.length+8)));return out;}
function pngDensity(bytes,ppi){
 if(bytes[0]!==137||bytes[1]!==80)throw new Error('PNG 编码异常');const parts=[bytes.subarray(0,8)];
 const phys=new Uint8Array(9),dv=new DataView(phys.buffer);dv.setUint32(0,Math.round(ppi/0.0254));dv.setUint32(4,Math.round(ppi/0.0254));phys[8]=1;
 let inserted=false;
 for(let pos=8;pos+12<=bytes.length;){const len=new DataView(bytes.buffer,bytes.byteOffset+pos,4).getUint32(0),type=String.fromCharCode(...bytes.subarray(pos+4,pos+8));if(pos+12+len>bytes.length)throw new Error('PNG chunk truncated');if(type!=='pHYs'&&type!=='sRGB'&&type!=='iCCP')parts.push(bytes.subarray(pos,pos+12+len));if(type==='IHDR'){parts.push(chunk('pHYs',phys),chunk('sRGB',new Uint8Array([0])));inserted=true;}pos+=len+12;}
 if(!inserted)throw new Error('PNG 缺少 IHDR');return new Blob(parts,{type:'image/png'});
}
function jpegDensity(input,ppi){
 if(input[0]!==255||input[1]!==216)throw new Error('JPEG 编码异常');const bytes=input.slice();
 for(let p=2;p+4<bytes.length;){if(bytes[p]!==255)break;const marker=bytes[p+1];if(marker===0xda||marker===0xd9)break;const len=(bytes[p+2]<<8)|bytes[p+3];if(len<2||p+2+len>bytes.length)break;
  if(marker===0xe0&&len>=16&&String.fromCharCode(...bytes.subarray(p+4,p+9))==='JFIF\0'){bytes[p+11]=1;bytes[p+12]=(ppi>>>8)&255;bytes[p+13]=ppi&255;bytes[p+14]=(ppi>>>8)&255;bytes[p+15]=ppi&255;return new Blob([bytes],{type:'image/jpeg'});}p+=2+len;
 }
 const jfif=new Uint8Array([255,224,0,16,74,70,73,70,0,1,2,1,(ppi>>>8)&255,ppi&255,(ppi>>>8)&255,ppi&255,0,0]);
 return new Blob([bytes.subarray(0,2),jfif,bytes.subarray(2)],{type:'image/jpeg'});
}
async function imageBlob(canvas,format,ppi){
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('图片编码失败')),'image/'+format,.96));
 if(blob.type!=='image/'+format)throw new Error('浏览器不支持所选导出格式');const bytes=new Uint8Array(await blob.arrayBuffer());return format==='png'?pngDensity(bytes,ppi):jpegDensity(bytes,ppi);
}
async function zipStore(entries){
 const parts=[],central=[];let offset=0;const now=new Date(),dosTime=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),dosDate=((Math.max(1980,now.getFullYear())-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate();
 for(const entry of entries){
  const name=encoder.encode(entry.name),bytes=entry.data instanceof Blob?new Uint8Array(await entry.data.arrayBuffer()):typeof entry.data==='string'?encoder.encode(entry.data):entry.data;
  const crc=crc32(bytes),head=new Uint8Array(30+name.length),d=new DataView(head.buffer);
  d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,0x800,true);d.setUint16(8,0,true);d.setUint16(10,dosTime,true);d.setUint16(12,dosDate,true);d.setUint32(14,crc,true);d.setUint32(18,bytes.length,true);d.setUint32(22,bytes.length,true);d.setUint16(26,name.length,true);head.set(name,30);parts.push(head,bytes);
  const cen=new Uint8Array(46+name.length),v=new DataView(cen.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint16(12,dosTime,true);v.setUint16(14,dosDate,true);v.setUint32(16,crc,true);v.setUint32(20,bytes.length,true);v.setUint32(24,bytes.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);cen.set(name,46);central.push(cen);offset+=head.length+bytes.length;
  if(offset>1024*1024*1024)throw new Error('导出超过 1 GB，请分成多个项目或使用 JPEG');
 }
 const centralSize=central.reduce((s,p)=>s+p.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,centralSize,true);v.setUint32(16,offset,true);
 return new Blob([...parts,...central,end],{type:'application/zip'});
}
function exportPages(){const scope=$('exportScope').value;return scope==='current'?[current()]:scope==='ready'?state.pages.filter(pageComplete):state.pages;}
function updateExportDialog(){
 const ppi=Number($('exportPpi').value),d=dimensions(ppi),portrait=state.orientation==='portrait';$('exportSize').textContent=portrait?'4 × 6 英寸 · 101.6 × 152.4 mm':'6 × 4 英寸 · 152.4 × 101.6 mm';$('exportPixels').textContent=`${d.w} × ${d.h} px · ${ppi} PPI`;
 const pages=exportPages(),missing=pages.filter(p=>!pageComplete(p)).length,low=pages.filter(p=>pageHasPhoto(p)&&qualityPpi(p)<ppi).length;
 $('exportCheck').classList.toggle('good',!missing&&!low);$('exportCheck').textContent=`本次导出 ${pages.length} 页。`+(missing?` ${missing} 页照片或拼图格子尚未补齐，请补齐，或明确允许导出占位示意。`:' 所有页面均已添加照片。')+(low?` ${low} 页当前裁剪低于 ${ppi} PPI；导出不会增加原始细节。`:'');
 $('startExport').disabled=exportBusy||!pages.length||!!(missing&&!$('allowEmpty').checked);$('startExport').textContent=exportBusy?'正在生成…':$('exportScope').value!=='current'?'生成相册 ZIP':'导出当前图片';
}
function filename(page,index,format){const ext=format==='jpeg'?'jpg':'png';const stem=page.type==='month'?`month-${String(page.month).padStart(2,'0')}`:`memory-${page.date.slice(5)}-${(page.title||'special').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_').slice(0,28)}`;return `${state.year}_${String(index+1).padStart(2,'0')}_${stem}.${ext}`;}
async function performExport(){
 if(exportBusy||importing)return;const pages=exportPages().slice(),format=$('exportFormat').value,ppi=Number($('exportPpi').value);if(!pages.length)return;if(pages.some(p=>!pageComplete(p))&&!$('allowEmpty').checked)return;
 exportBusy=true;setWorkBusy(true);cancelExportRequested=false;invalidate();updateExportDialog();$('cancelExport').textContent='取消生成';['exportScope','exportFormat','exportPpi','allowEmpty'].forEach(id=>$(id).disabled=true);$('exportProgress').classList.remove('hidden');$('exportProgress').value=0;
 try{
  await document.fonts.ready;const entries=[],d=dimensions(ppi),manifest=[];
  for(let i=0;i<pages.length;i++){
   if(cancelExportRequested)throw new Error('已取消导出');const p=pages[i];$('exportStatus').textContent=`正在生成 ${i+1} / ${pages.length}：${p.type==='month'?(CAL_LANGS[state.calLang]||CAL_LANGS.zh).months[p.month-1]:p.title}`;await nextFrame();
   const canvas=makeCanvas(d.w,d.h);renderPage(p,canvas,{guides:false,cache:false});const blob=await imageBlob(canvas,format,ppi);canvas.width=1;canvas.height=1;
   const name=filename(p,state.pages.findIndex(x=>x.id===p.id),format);entries.push({name,data:blob});manifest.push({file:name,type:p.type,month:p.month,title:p.title||null,date:p.type==='event'?eventOccurrence(p):null,width:d.w,height:d.h,ppi,photoEffectivePpi:qualityPpi(p),hasPhoto:pageHasPhoto(p),mediaMode:p.mediaMode,collageCount:p.collageCount,collageStyle:p.collageStyle,template:p.template,textStyle:p.textStyle,overlayOpacity:p.overlayOpacity,preset:p.edit.preset});$('exportProgress').value=(i+1)/pages.length*90;
  }
  if(cancelExportRequested)throw new Error('已取消导出');$('exportStatus').textContent='正在整理导出文件…';await nextFrame();
  if($('exportScope').value==='current')downloadBlob(entries[0].data,entries[0].name);
  else{
   entries.push({name:'打印说明.txt',data:`岁映 Yearframe — ${state.year} 相册日历\n\n本册共 ${pages.length} 张独立照片：${pages.filter(p=>p.type==='month').length} 个月历 + ${pages.filter(p=>p.type==='event').length} 张纪念日。部分页面可使用单图或最多 9 张的拼图版式。\n每张 ${d.w}×${d.h} 像素，${ppi} PPI，${state.orientation==='portrait'?'4×6':'6×4'} 英寸。\n图像使用浏览器 sRGB 画布渲染。JPEG 包含 JFIF 密度；PNG 包含 pHYs 与 sRGB 标记。\n辅助网格、安全线均不包含在输出中。\n\n请使用 4×6 英寸（101.6×152.4 mm）相纸，选择正确纸张类型、方向和缩放。无边距驱动可能略微裁切边缘。\n安全线距成品边缘 3 mm；它不是额外出血，也不保证所有驱动都不裁切。\n请先试印一张；不要把 300 PPI 与打印机墨滴 DPI 混淆。低清原图放大不能增加细节。\n风格是独立近似调色，含徕卡/富士/哈苏取向参考，非官方预设。\n如已开启，可在图片中导出农历、小型节假日标注与红圈手写风特殊日期。节假日为常见公历/农历节日提示，不包含国务院调休排班。\n原始照片与参数不在本 ZIP 内，请另行保存项目文件。\n`});
   entries.push({name:'导出清单.json',data:JSON.stringify({app:'Yearframe',version:VERSION,year:state.year,orientation:state.orientation,calLang:state.calLang,showLunar:state.showLunar,showHolidays:state.showHolidays,ppi,pages:manifest},null,2)});
   const zip=await zipStore(entries);if(cancelExportRequested)throw new Error('已取消导出');downloadBlob(zip,`岁映_${state.year}_${pages.length}页_6寸_${ppi}PPI.zip`);
  }
  $('exportProgress').value=100;$('exportStatus').textContent='导出文件已生成。';toast('导出完成，图片中不含辅助线');
 }catch(e){console.error(e);$('exportStatus').textContent=e.message||'导出失败，建议改用 300 PPI JPEG 或减少页面';toast(e.message||'导出失败');}
 finally{exportBusy=false;setWorkBusy(false);['exportScope','exportFormat','exportPpi','allowEmpty'].forEach(id=>$(id).disabled=false);$('cancelExport').textContent='关闭';updateExportDialog();}
}
/*__MOBILE__*/
async function initialize(){
 buildControls();bindUI();syncAll();if(mobileEnabled())$('exportScope').value='current';
 document.querySelector('.workspace').inert=true;document.querySelector('.header-actions').inert=true;$('saveState').textContent='正在准备工作区…';
 try{db=await openDatabase();const saved=await dbRead();if(saved){const v=await validateProject(saved);state=v.state;if(state.pages[0]&&state.pages[0].template!=='minimal'&&state.pages.slice(1).every(p=>p.template==='minimal')){state.pages[0].template='minimal';}imageCache=v.loaded;selected=state.pages[0].id;invalidate();lastPresetPhoto='';syncAll();$('saveState').textContent='已恢复本机项目';}else $('saveState').textContent='仅在本机处理';$('saveState').className='save-state ok';}
 catch(e){console.warn('Local persistence unavailable:',e);db=null;$('saveState').textContent='请手动保存项目';$('saveState').className='save-state warn';}
 ready=true;setWorkBusy(false);refreshMobileViewport();
}
// Small, read-only-oriented developer surface for deterministic regression tests.
window.Yearframe={version:VERSION,lunarInfo,dateMeta,collageRects,pagePhotoIds,pageComplete,layout,monthGrid,getDays,parseDate,cropGeometry,pngDensity,jpegDensity,crc32,zipStore,dimensions,qualityPpi,renderPage,cleanEdit,validateProject,getState:()=>state,getCurrent:()=>current(),renderForTest:(page,w,h)=>{const c=makeCanvas(w,h);renderPage(page,c,{guides:false,cache:false});return c;},imageBlob,isHeicFile,convertHeicToJpegDataUrl};
initialize().catch(e=>{console.error(e);toast('启动失败：'+e.message);});
})();
