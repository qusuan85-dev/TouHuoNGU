/* =========================================================
   幻想乡 NGU —— 静态配置数据（模块化拆分版）
   由原 data.js 原样拆分，内容与拆分前逐字节一致，仅按主题分文件。
   全部挂载在 window.GAME_DATA 上，供后续 js/*.js 读取。
   ========================================================= */
/* ==== data/adventure.js · 地图 / 装备 / 灵石 / 泰坦 ==== */
(function(){
  'use strict';
  window.GAME_DATA = window.GAME_DATA || {};

  /* ---- BOOST_TIERS ---- */
  var BOOST_TIERS = [
    null,
    { tier:1, base:1,  name:'Ⅰ级灵石', desc:'后山捡来的劣质鹅卵石，上面勉强沾了一点灵气。拿它往装备上拍居然真的能加属性，科学已经解释不了幻想乡了。' },
    { tier:2, base:3,  name:'Ⅱ级灵石', desc:'雾之湖底捞出来的冻石头，冰冰凉凉的，拿来给装备“物理抛光”效果拔群。' },
    { tier:3, base:10, name:'Ⅲ级灵石', desc:'从红魔馆墙角抠下来的魔力结晶。趁咲夜发现墙少了一块之前，赶紧把它塞进你的装备里销毁证据。' },
    { tier:4, base:30, name:'Ⅳ级灵石', desc:'白玉楼庭院里吸收了千年樱气的灵石——妖梦刚扫干净的鹅卵石路就是被你抠秃的。' },
    { tier:5, base:100, name:'Ⅴ级灵石', desc:'永远亭药房里溢出来的月光结晶，摸上去像一块冻住的月亮。永琳说这是废料，但废料在她那儿向来是另一个词。' },
    { tier:6, base:300, name:'Ⅵ级灵石', desc:'御柱祭坛底下挖出来的神代矿石，据说压过一整座山。拿它往装备上一拍，你会听见远处有神明在抱怨。' },
    { tier:7, base:1000, name:'Ⅶ级灵石', desc:'灼热地狱迹冷却后留下的核聚变残渣，摸上去还是烫的。八云紫说这是“新能源副产品”，你只想确认它会不会炸。' },
    { tier:8, base:3000, name:'Ⅷ级灵石', desc:'从魔界法界裂缝里捡回来的星尘结晶，摸上去像一块冻住的星空。法界的物理常数在这里不太管事，反正拍上去就是能加属性。' },
    { tier:9, base:10000, name:'Ⅸ级灵石', desc:'大祀庙地基里挖出来的十七条宪法碎石，每一块都刻着“以肝为贵”。灵梦拿它砸装备时，隐约听见有人在念条文。' },
    { tier:10, base:30000, name:'Ⅹ级灵石', desc:'雷鼓把和太鼓敲裂时崩出来的雷灵石，握在手里还在按 4/4 拍发抖。外世界电源供的电，确实比万宝槌稳当多了。' },
    { tier:11, base:100000, name:'Ⅺ级灵石', desc:'赫卡提亚把地球、月球与异界三颗星球摆成三角时压出来的界外灵石，握在手里能听见三种地狱同时回声。她说这是“欢迎光临”的伴手礼，你决定不追问价格。' },
    { tier:12, base:300000, name:'Ⅻ级灵石', desc:'摩多罗隐岐奈打开后户之门时从四季夹缝里掉出来的秘神结晶，四种季节在石头里同时流转。她说这是通关普通难度的终极伴手礼——至于邪恶难度能拍出什么颜色，得你自己去问。' },
    { tier:13, base:1000000, name:'ⅩⅢ级灵石', desc:'灵长园地底压了几百年的万灵结晶，埴轮、偶像和野猪的执念在里面排队打转。造形神袿姬说这是“畜生界土特产”，你掂了掂，发现它比整座灵长园的陶土还沉。' },
    { tier:14, base:3000000, name:'ⅩⅣ级灵石', desc:'劲牙组演武场的地脉被骊驹早鬼的无双脚力踩了千百遍，终于凝成这颗马鬃色的极灵石。握紧它，你能听见整座畜生界在蹄声里发抖——拍上去会怎样？早鬼说：试试就知道了。' },
    { tier:15, base:10000000, name:'ⅩⅤ级灵石', desc:'天狗财团虹龙矿道深处挖出的虹色原矿，每一颗都像把一小段霓虹灯管封进了石头里。饭纲丸龙说这是“上市公司级别的固定资产”，菅牧典说这是“姐姐大人赏你的零花钱”——反正拍进装备里，攻防数字会替她们把话说完。' },
    { tier:16, base:30000000, name:'ⅩⅥ级灵石', desc:'虹龙洞最底层、食龙大蜈蚣啃剩下的龙珠矿脉结晶。整块石头里流转着七色虹光，握久了甚至能听见百百世在耳边喊“这矿是老娘的”。把它拍进装备，你就是虹龙洞矿权的另一位联合持有人。' }
  ];

/* v0.20.14：所有定时泰坦的「自动退治」前置手动击杀次数统一为 2 杀（攻防门槛不变）
   判定见 js/adventure.js → titanAutoKillsOf() / titanAutoUnlocked()；
   老档不需要迁移：kills 本来就在存档里，读档即按新门槛重新判定 */
var TITAN_AUTO_KILLS = 2;

var TITANS = [
    {
      id:'marisa', zone:4, name:'雾雨魔理沙', title:'普通的魔法使',
      hp:12000, power:950, toughness:600,
      cooldown:15 * 60,
      skillEvery:4, skillMult:1.6, skillHeal:0,
      skillLog:'「魔理沙轰出了一发极限火花！你的发际线后退了 1 厘米。」',
      autoKills:TITAN_AUTO_KILLS, autoPower:1500, autoTough:900,
      expBase:25, expStep:2, expCap:25,
      dropRate:0.25, setKey:'titan',
      awayText:'魔理沙骑着扫帚溜回魔法森林整理赃物了'
    },
    {
      id:'yuyuko', zone:6, name:'西行寺幽幽子', title:'幽冥楼阁的亡灵少女',
      hp:85000, power:3800, toughness:2600,
      cooldown:20 * 60,
      skillEvery:4, skillMult:1.8, skillHeal:0.05,
      skillLog:'「幽幽子顺手吃掉了你的便当，并吹出了一片反魂蝶！」',
      autoKills:TITAN_AUTO_KILLS, autoPower:5500, autoTough:3800,
      expBase:60, expStep:4, expCap:60,
      dropRate:0.25, setKey:'meikai',
      awayText:'幽幽子端着茶回白玉楼吃点心去了'
    },
    {
      /* 3 号泰坦：共用 1 个槽位与冷却，按 kills 交替现身（偶数辉夜 / 奇数妹红） */
      id:'eternity', zone:9, name:'蓬莱山辉夜 / 藤原妹红', title:'永夜的双子宿敌',
      hp:2600000, power:38000, toughness:32000,
      cooldown:30 * 60,
      skillEvery:4, skillMult:1.8, skillHeal:0.08,
      skillLog:'「永夜返·蓬莱玉枝」——五色弹幕与玉枝一起砸下。',
      autoKills:TITAN_AUTO_KILLS, autoPower:68000, autoTough:48000,
      expBase:140, expStep:8, expCap:120,
      dropRate:0.25, setKey:'eternity', ap:15,
      forms:[
        {
          key:'kaguya', name:'蓬莱山辉夜', kind:'持久回复型',
          hp:2600000, power:38000, toughness:32000,
          skillEvery:4, skillMult:1.8, skillHeal:0.08,
          skillLog:'「永夜返·蓬莱玉枝！」辉夜抬手，五色弹幕与一颗蓬松的玉枝同时砸下。',
          dropIds:['eternity_weapon', 'eternity_body']
        },
        {
          key:'mokou', name:'藤原妹红', kind:'狂暴爆发型',
          hp:2200000, power:46000, toughness:24000,
          skillEvery:3, skillMult:2.2, skillHeal:0,
          skillLog:'「凯风快晴·不死鸟爆炎！」妹红整个人烧了起来，连空气都在掉血。',
          dropIds:['eternity_head', 'eternity_trinket']
        }
      ],
      awayText:'双子宿敌暂时停手，回永远亭吵最后一锅药去了'
    },
    {
      id:'suwako', zone:12, name:'泄矢诹访子', title:'土着神 · 御柱祭坛的主人',
      hp:90000000, power:680000, toughness:520000,
      cooldown:40 * 60,
      skillEvery:4, skillMult:1.9, skillHeal:0.05,
      skillLog:'「土著神·手长足长大人！」诹访子抬手，祭坛的地面整个翻了起来。',
      autoKills:TITAN_AUTO_KILLS, autoPower:1100000, autoTough:850000,
      expBase:260, expStep:15, expCap:240,
      dropRate:0.25, setKey:'suwako', ap:20,
      awayText:'诹访子抱着青蛙帽回祭坛底下睡觉去了'
    },
    {
      id:'koishi', zone:15, name:'古明地恋', title:'无意识的蔷薇少女',
      hp:1.5e17, power:5e16, toughness:3e16,
      cooldown:60 * 60,
      skillEvery:4, skillMult:2.1, skillHeal:0.04,
      skillLog:'「蔷薇弹幕·无意识的妄想！」恋恋哼着歌甩出满屏花雨，你根本不知道它从哪个方向来。',
      autoKills:TITAN_AUTO_KILLS, autoPower:8e16, autoTough:6e16,
      expBase:340, expStep:18, expCap:320,
      dropRate:0.25, setKey:'koishi', ap:25,
      awayText:'恋恋哼着不成调的歌，飘回熔炉室的看台上去了'
    },
    {
      id:'nue', zone:18, name:'封兽鵺', title:'正体不明的未确认妖怪',
      hp:3e21, power:1e21, toughness:6e20,
      cooldown:75 * 60,
      skillEvery:4, skillMult:2.2, skillHeal:0.04,
      skillLog:'「正体不明·紫色的噩梦！」鵺的弹幕忽然变成了一团看不懂的马赛克。',
      autoKills:TITAN_AUTO_KILLS, autoPower:1.6e21, autoTough:1.2e21,
      expBase:420, expStep:22, expCap:400,
      dropRate:0.25, setKey:'nue', ap:30,
      awayText:'鵺钻进法界的裂缝里，顺手把你的 UI 也扭曲了一下'
    },
    {
      id:'mamizou', zone:21, name:'二岩猯藏', title:'佐渡的化狸 · 十变十化',
      hp:1.5e27, power:5e26, toughness:3e26,
      cooldown:85 * 60,
      skillEvery:4, skillMult:2.3, skillHeal:0.04,
      skillLog:'「变化·分福茶釜！」猯藏吐出一口烟，你手里的装备好像变成了茶壶。',
      autoKills:TITAN_AUTO_KILLS, autoPower:8e26, autoTough:6e26,
      expBase:520, expStep:26, expCap:480,
      dropRate:0.25, setKey:'tanuki', ap:35,
      awayText:'猯藏叼着烟斗回佐渡喝茶去了'
    },
    {
      id:'raiko', zone:24, name:'堀川雷鼓', title:'和太鼓的付丧神 · 外世界电源',
      hp:3.2e30, power:8.0e29, toughness:6.5e29,
      cooldown:90 * 60,
      skillEvery:4, skillMult:2.3, skillHeal:0.04,
      skillLog:'「雷符·蓝色雷霆的原始节拍！」四拍砸下来，连你的界面边框都跟着抖。',
      autoKills:TITAN_AUTO_KILLS, autoPower:1.44e30, autoTough:1.17e30,
      expBase:620, expStep:30, expCap:560,
      dropRate:0.12, setKey:'raiko', ap:40,
      awayText:'雷鼓甩了甩鼓槌回和太鼓异空间调音去了'
    },
    {
      id:'hecatia', zone:27, name:'赫卡提亚·拉碧斯拉祖利', title:'三界地狱的女神',
      hp:5.5e34, power:1.4e34, toughness:1.1e34,
      cooldown:95 * 60,
      skillEvery:4, skillMult:2.3, skillHeal:0.04,
      skillLog:'「Welcome Hell！」三颗星球同时照亮了月面。',
      autoKills:TITAN_AUTO_KILLS, autoPower:2.52e34, autoTough:1.98e34,
      expBase:720, expStep:35, expCap:660,
      dropRate:0.12, setKey:'hecatia', ap:45,
      awayText:'赫卡提亚回三界地狱换演出服去了'
    },
    {
      id:'okina', zone:30, name:'摩多罗隐岐奈', title:'绝对秘神 · 后户之国的支配者',
      hp:3.2e40, power:8.5e39, toughness:6.8e39,
      cooldown:100 * 60,
      skillEvery:4, skillMult:2.35, skillHeal:0.04,
      skillLog:'「后符·秘神的绝对领域！」四季星辰与无数后门同时压了下来。',
      autoKills:TITAN_AUTO_KILLS, autoPower:1.53e40, autoTough:1.22e40,
      expBase:900, expStep:45, expCap:850,
      dropRate:0.12, setKey:'okina', ap:50,
      awayText:'隐岐奈坐回黄金轮椅，回秘神之门后翻四季的下一页去了'
    },
    {
      /* v0.23.0：11 号泰坦（邪恶难度篇 · 第 33 号泰坦图「劲牙组演武场」）
         解锁按邪恶关卡判定：unlockEvilStage 与 ZONES[33].unlockEvilStage 同为 25，见 js/adventure.js → zoneUnlocked */
      id:'saki', zone:33, name:'骊驹早鬼', title:'劲牙组组长 · 畜生界最强',
      hp:2.5e46, power:6.5e45, toughness:5.2e45,
      cooldown:105 * 60,
      skillEvery:4, skillMult:2.4, skillHeal:0.04,
      skillLog:'「蹴弹·无双脚力！」早鬼的马靴破空而来，整座演武场都跟着震了三震。',
      autoKills:TITAN_AUTO_KILLS, autoPower:1.17e46, autoTough:9.36e45,
      expBase:1200, expStep:60, expCap:1200,
      dropRate:0.12, setKey:'saki', ap:55, unlockEvilStage:25, mcReward:40,
      awayText:'骊驹早鬼收起套索，回劲牙组演武场调教烈马去了'
    },
    {
      /* v0.26.0：12 号泰坦（虹龙洞篇 · 第 36 号泰坦图「虹龙洞最深矿坑」）
         设计稿只给了 HP 2.0e53 / 攻 5.50e52 / 韧 4.40e52 / CD 110 分钟 / 自动门槛 9.90e52 & 7.92e52 / 2 杀 / 掉率 12% / +100 MC；
         经验与 AP 沿用 11 号泰坦同阶梯自定（expBase 1500 / expStep 80 / expCap 1500 / ap 65），见实装记录。 */
      id:'momoyo', zone:36, name:'姬虫百百世', title:'食龙大蜈蚣 · 虹龙洞最深矿坑霸主',
      hp:2.0e53, power:5.50e52, toughness:4.40e52,
      cooldown:110 * 60,
      skillEvery:4, skillMult:2.4, skillHeal:0.04,
      skillLog:'「大蜈蚣的贪婪吞噬！」漆黑蜈蚣虚影张开巨颚，碎石与紫红毒雾一起压了下来。',
      autoKills:TITAN_AUTO_KILLS, autoPower:9.90e52, autoTough:7.92e52,
      expBase:1500, expStep:80, expCap:1500,
      dropRate:0.12, setKey:'momoyo', ap:65, unlockEvilStage:50, mcReward:100,
      awayText:'姬虫百百世扛着矿镐回最深矿坑继续啃龙珠去了'
    }
  ];

  /* ---- EQUIP_SLOTS ---- */
  var EQUIP_SLOTS = [
    { id:'head',    name:'头部' },
    { id:'body',    name:'防具' },
    { id:'weapon',  name:'武器' },
    { id:'trinket', name:'饰品' }
  ];


  /* ---- EQUIP_SETS ---- */
  var EQUIP_SETS = {
    shrine: {
      name:'神社新手套', zone:1,
      items:[
        { id:'shrine_weapon',  name:'破旧御币',   short:'御币',   slot:'weapon',  base:{ power:12, toughness:6 },  gb:{ mainAtkPct:3.0 },  desc:'博丽神社祖传退治工具，木柄上全是咬痕——不是妖怪咬的，是月底没钱买米时灵梦自己啃的。你把 101 根这种破木棍硬生生粘在一起，它居然真的变强了。' },
        { id:'shrine_body',    name:'巫女服',     short:'巫女服', slot:'body',    base:{ power:8,  toughness:12 }, gb:{ mainDefPct:3.0 },  desc:'经典红白腋巫女装。虽然布料薄得挡不住任何物理攻击，但按东方世界的潜规则，露得越离谱防御力反而越高。' },
        { id:'shrine_head',    name:'褪色蝴蝶结', short:'蝴蝶结', slot:'head',    base:{ power:7,  toughness:9 },  gb:{ powerPct:4.0 },    desc:'幻想乡公认的博丽灵梦本体，底下的巫女只是负责帮它走路的支架。洗了八百遍已经掉色了，但只要戴着它，你就能理直气壮地收保护费。' },
        { id:'shrine_trinket', name:'空赛钱箱',   short:'赛钱箱', slot:'trinket', base:{ power:6,  toughness:10 }, gb:{ capPct:4.0 },     desc:'里面连一枚一円硬币都没有，摇起来只有悲伤的回声。至于为什么揣着个空箱子能加灵力上限——大概是因为贫穷激发了人类最原始的怨念吧。' }
      ]
    },
    ice: {
      name:'冰精套', zone:2,
      items:[
        { id:'ice_weapon',  name:'冰柱短剑',   short:'冰柱剑', slot:'weapon',  base:{ power:50, toughness:28 }, gb:{ mainAtkPct:6.0 }, desc:'琪露诺费劲心思冻出来的“神兵利器”，握在手里冻得直哆嗦。唯一的问题是如果你挂机太久，它可能会直接化在你背包里。' },
        { id:'ice_body',    name:'蓝白连衣裙', short:'连衣裙', slot:'body',    base:{ power:32, toughness:46 }, gb:{ mainDefPct:6.0 }, desc:'雾之湖爆款童装，穿上去莫名有种“老娘天下第一”的蜜汁自信。顺带一提，穿上后你的算术能力不会下降，因为本来也没多高。' },
        { id:'ice_head',    name:'冰晶发带',   short:'冰发带', slot:'head',    base:{ power:36, toughness:34 }, gb:{ powerPct:7.0 },   desc:'戴在头上能让大脑保持绝对零度，非常适合一边盯着进度条发呆、一边思考“我到底为什么在玩这个游戏”的贤者时间。' },
        { id:'ice_trinket', name:'⑨号勋章',    short:'⑨勋章',  slot:'trinket', base:{ power:30, toughness:40 }, gb:{ capPct:7.0, barsPct:6.0 }, desc:'幻想乡最高荣誉（自称）的象征。背面刻着一行歪歪扭扭的小字：“如果 1 + 1 = ⑨，那我叠 100 级是不是就等于 ⑨⑨⑨？”' }
      ]
    },
    red: {
      name:'红魔套', zone:3,
      items:[
        { id:'red_weapon',  name:'银质飞刀', short:'飞刀',   slot:'weapon',  base:{ power:200, toughness:120 }, gb:{ mainAtkPct:12.0 }, desc:'咲夜在时停时随手甩出来的批量消耗品。刀身上刻着一行警告：“禁止讨论女仆长的胸部尺寸，否则下一把插在你眉心。”' },
        { id:'red_body',    name:'女仆围裙', short:'围裙',   slot:'body',    base:{ power:130, toughness:190 }, gb:{ mainDefPct:12.0 }, desc:'红魔馆标准制服，防尘、防红茶渍、防大小姐突发奇想甩出来的弹幕。穿上后你会产生一种想把背包里所有装备按颜色排整齐的强迫症。' },
        { id:'red_head',    name:'蝙蝠发饰', short:'蝙蝠饰', slot:'head',    base:{ power:150, toughness:160 }, gb:{ magicCapPct:12.0, magicPowerPct:10.0 }, desc:'蕾米莉亚同款威严增幅器。虽然戴上后身高并不会增加，但能让你在被 Boss 一巴掌拍死时，至少死得很有贵族气派。' },
        { id:'red_trinket', name:'红魔怀表', short:'怀表',   slot:'trinket', base:{ power:140, toughness:170 }, gb:{ capPct:12.0, dropPct:6.0 }, desc:'咲夜的怀表高仿品，并不能真正暂停时间——但它能让你在切出去摸鱼两小时后，回来假装自己一直在认真推图。' }
      ]
    },
    titan: {
      name:'魔法森林藏品', zone:4,
      items:[
        { id:'titan_furnace', name:'迷你八卦炉', short:'八卦炉', slot:'trinket', base:{ power:180, toughness:180 }, gb:{ capPct:8.0, nguSpeedPct:6.0 }, desc:'香霖堂出品的便携核反应堆。魔理沙拿它放极限火花，灵梦拿它烤地瓜，而你拿它塞进饰品栏只为了多涨点灵力上限——暴殄天物。' },
        { id:'titan_hat',     name:'黑白魔女帽', short:'魔女帽', slot:'head',    base:{ power:220, toughness:260 }, gb:{ bossAtkPct:10.0, bossDefPct:10.0, dropPct:6.0 }, desc:'掀开帽檐一看，里面塞着三本红魔馆的魔导书、两块偷来的蛋糕，以及一张写着“反正死了会还的”的免责声明。' },
        { id:'titan_card',    name:'永久借书证', short:'借书证', slot:'trinket', base:{ power:150, toughness:150 }, gb:{ expPct:8.0 }, desc:'魔理沙亲手伪造的红魔馆大图书馆通行证，归还日期那一栏用粗黑笔写着：“等这个挂机游戏关服那天”。' }
      ]
    },
    youmu: {
      name:'白玉楼庭师套', zone:5,
      items:[
        { id:'youmu_weapon',  name:'楼观剑',       short:'楼观剑', slot:'weapon',  base:{ power:520, toughness:260 }, gb:{ mainAtkPct:20.0, nguSpeedPct:6.0 }, desc:'长到根本塞不进任何正常刀鞘的妖刀。据说一剑能斩断十只幽灵的迷惘，但遗憾的是，它斩不断你为了凑齐 100 级而反复刷图的执念。' },
        { id:'youmu_body',    name:'半灵羽织',     short:'羽织',   slot:'body',    base:{ power:240, toughness:560 }, gb:{ mainDefPct:20.0, magicCapPct:18.0 }, desc:'穿在身上自带天然制冷效果，背后还会跟着一团软乎乎的白色棉花糖。唯一的缺点是半夜照镜子时容易把自己吓出心脏病。' },
        { id:'youmu_head',    name:'白玉发带',     short:'发带',   slot:'head',    base:{ power:360, toughness:420 }, gb:{ powerPct:18.0, magicPowerPct:15.0 }, desc:'妖梦同款黑色发带。戴上它之后，你的大脑会自动开启“十人份团子备菜模式”，顺便让手速和灵力效率莫名提升了一大截。' },
        { id:'youmu_trinket', name:'幽灵提灯',     short:'提灯',   slot:'trinket', base:{ power:320, toughness:380 }, gb:{ capPct:20.0, dropPct:10.0 }, desc:'里面关着一只迷路的胆小幽灵，只要怪物掉装备它就会激动得一闪一闪。别问把幽灵当手电筒用算不算虐待，问就是冥界合法劳务派遣。' }
      ]
    },
    meikai: {
      name:'冥界秘宝', zone:6,
      items:[
        { id:'meikai_branch', name:'西行妖的樱枝',     short:'樱枝',   slot:'trinket', base:{ power:650, toughness:650 }, gb:{ nguSpeedPct:12.0, capPct:15.0 }, desc:'冥界最危险的妖怪樱树折下来的一小枝。据说插进西行妖脚下的土里，能催熟一整个季节的樱花——冥界的果实系统就是这么被种出来的，白玉楼对此概不负责。' },
        { id:'meikai_scarf',  name:'亡灵三角巾',       short:'三角巾', slot:'head',    base:{ power:780, toughness:860 }, gb:{ bossAtkPct:18.0, bossDefPct:18.0, magicCapPct:16.0 }, desc:'幽幽子同款冥界高定配饰。戴上后虽然不会变成亡灵，但胃口会指数级暴涨，总觉得屏幕里的数字看着像一排排红豆团子。' },
        { id:'meikai_bento',  name:'空空如也的便当盒', short:'便当盒', slot:'trinket', base:{ power:580, toughness:620 }, gb:{ expPct:12.0, bloodPct:15.0 }, desc:'妖梦辛辛苦苦做了三小时的豪华十层便当，现在里面干净得像刚出厂一样。幽幽子擦擦嘴表示：“嗯，餐前小点心还不错，正餐什么时候上？”' }
      ]
    },

    /* ---- 幻想乡奇物志：8 件功能特化散件 ----
       不属于任何地区套装，zone 决定它混进哪张图的掉落池；
       八件全部 Lv.100 时按「套装图鉴」规则永久激活（掉率 +20% / NGU 速度 +15% / 一次性 300 EXP） */
    misc: {
      name:'幻想乡奇物志', zone:0,
      items:[
        { id:'misc_bowl',      name:'灵梦的空泡面碗',     short:'泡面碗', slot:'head',    zone:1, base:{ power:3,   toughness:4   }, gb:{ capPct:9.0, barsPct:8.0 }, desc:'戴在头上既不防弹幕也不体面，但碗底残留的那股穷酸味能让灵力恢复速度飙升。' },
        { id:'misc_fuzzball',  name:'后山大毛玉的实心毛球', short:'毛球',   slot:'trinket', zone:1, base:{ power:16,  toughness:18  }, gb:{},                     desc:'硬得像一块实心铅球，除了拿来砸人之外毫无用处。' },
        { id:'misc_frog',      name:'琪露诺的冻青蛙',     short:'冻青蛙', slot:'trinket', zone:2, base:{ power:12,  toughness:12  }, gb:{ dropPct:14.0, expPct:5.0 }, desc:'冰块里的青蛙正用怨恨的眼神盯着每一个宝箱，据说能把怪物口袋里的装备都瞪出来。' },
        { id:'misc_bandaid',   name:'大妖精的创可贴',     short:'创可贴', slot:'body',    zone:2, base:{ power:15,  toughness:65  }, gb:{ hpRegenPct:25.0 },    desc:'专门给被琪露诺冻伤的笨蛋准备的，贴满全身就能在雾之湖站着挨打不掉血。' },
        { id:'misc_inhaler',   name:'帕秋莉的哮喘吸入器', short:'吸入器', slot:'trinket', zone:3, base:{ power:60,  toughness:60  }, gb:{ magicCapPct:22.0, magicPowerPct:18.0, bloodPct:20.0 }, desc:'吸一口魔力暴涨，吸两口开始写魔导书，吸三口就会像帕秋莉一样拒绝下床。' },
        { id:'misc_watch',     name:'咲夜的怀表（真品）', short:'真怀表', slot:'trinket', zone:3, base:{ power:75,  toughness:75  }, gb:{ capPct:20.0, nguSpeedPct:15.0 }, desc:'趁女仆长没注意顺出来的真货。虽然按不下暂停键，但挂 NGU 时表针转得比平时快了一大截。' },
        { id:'misc_whetstone', name:'妖梦的祖传磨刀石',   short:'磨刀石', slot:'weapon',  zone:5, base:{ power:880, toughness:320 }, gb:{},                     desc:'把楼观剑磨到能劈开空气的秘密武器——缺点是重得像块墓碑，揣着它根本没空刷掉率。' },
        { id:'misc_ladle',     name:'白玉楼的捞团子漏勺', short:'漏勺',   slot:'trinket', zone:5, base:{ power:180, toughness:200 }, gb:{ dropPct:22.0, sakuraSeedPct:20.0 }, desc:'幽幽子用来从汤锅里捞团子的神器，现在被你拿来捞装备和樱花种子，居然意外地好用。' }
      ]
    },

    /* ---- 迷途竹林 / 永远亭 / 永夜蓬莱（第 51~75 关） ---- */
    zhu: {
      name:'竹林夜行套', zone:7,
      items:[
        { id:'zhu_weapon',  name:'夜雀竹枪',   short:'竹枪',   slot:'weapon',  base:{ power:900,  toughness:420 }, gb:{ mainAtkPct:22.0, moneyPct:10.0 }, desc:'从竹林里随手砍下来的一根竹子，被米斯蒂娅削尖了当枪使。她说这玩意能捅穿存单的防伪水印——虽然听起来完全不相关。' },
        { id:'zhu_body',    name:'夜雀羽织',   short:'夜羽织', slot:'body',    base:{ power:320,  toughness:900 }, gb:{ mainDefPct:20.0, capPct:15.0 }, desc:'黑色羽毛织成的外衣，穿上去会本能地压低声音。缺点是会让队友听不见你报点，优点是敌人也听不见。' },
        { id:'zhu_head',    name:'竹叶斗笠',   short:'竹斗笠', slot:'head',    base:{ power:420,  toughness:520 }, gb:{ powerPct:14.0, moneyPct:8.0 }, desc:'慧音亲手编的，据说戴上就能在竹林里不迷路。实测还是会迷路，但至少迷得比较有仪式感。' },
        { id:'zhu_trinket', name:'烤鳗鱼钎子', short:'鳗鱼钎', slot:'trinket', base:{ power:380,  toughness:460 }, gb:{ capPct:18.0, moneyPct:12.0 }, desc:'米斯蒂娅摊位上最值钱的东西。舔一口还能尝到酱汁味，据说过一段时间就会自己生钱——那不叫生钱，那叫发霉。' }
      ]
    },
    eien: {
      name:'永远亭月兔套', zone:8,
      items:[
        { id:'eien_weapon',  name:'月兔长枪',   short:'月兔枪', slot:'weapon',  base:{ power:2600, toughness:1200 }, gb:{ mainAtkPct:18.0, bossAtkPct:12.0 }, desc:'铃仙的正规军配枪，枪身上刻着编号。她借给你的时候特意强调：“记得还，不然要扣我工资。”' },
        { id:'eien_body',    name:'月面制服',   short:'月制服', slot:'body',    base:{ power:1100, toughness:2800 }, gb:{ mainDefPct:18.0, magicCapPct:20.0 }, desc:'永远亭统一发放的制服，防弹、防咒、防月兔同事甩锅。下摆还留着上一任主人的名字，已经洗不掉了。' },
        { id:'eien_head',    name:'兔耳发箍',   short:'兔耳箍', slot:'head',    base:{ power:1500, toughness:1600 }, gb:{ magicPowerPct:16.0, moneyPct:10.0 }, desc:'戴上之后听觉会变得极其灵敏，能听见赛钱掉进箱子的声音——哪怕箱子在另一个存档里。' },
        { id:'eien_trinket', name:'月之碎片',   short:'月碎片', slot:'trinket', base:{ power:1300, toughness:1400 }, gb:{ magicCapPct:18.0, bossDefPct:12.0 }, desc:'一块从月亮表面掉下来的碎片，会自己缓慢转动。永琳说这是“科研废弃物”，意思是“可以拿去卖”。' }
      ]
    },
    eternity: {
      name:'永夜蓬莱藏品', zone:9,
      items:[
        { id:'eternity_weapon',  name:'蓬莱玉枝',     short:'玉枝',   slot:'weapon',  base:{ power:6000, toughness:3000 }, gb:{ nguSpeedPct:10.0, moneyPct:12.0 }, desc:'辉夜手里的那根玉枝，据说插在土里会开出永不凋谢的花。拿它当武器略显不敬，但效果确实好。' },
        { id:'eternity_body',    name:'佛御石之钵',   short:'石钵',   slot:'body',    base:{ power:4200, toughness:6000 }, gb:{ hpRegenPct:25.0, moneyPct:10.0 }, desc:'辉夜带来的五件宝物之一。本来是拿来盛水的，现在被你当护甲穿在身上——它沉得像一段永远过不完的夜。' },
        { id:'eternity_head',    name:'火鼠的皮裘',   short:'火裘',   slot:'head',    base:{ power:5600, toughness:4800 }, gb:{ expPct:14.0, nguSpeedPct:8.0 }, desc:'妹红同款，烧不掉也洗不干净。穿久了会梦见自己在灰烬里一遍遍站起来。' },
        { id:'eternity_trinket', name:'不死鸟尾羽',   short:'尾羽',   slot:'trinket', base:{ power:4800, toughness:5200 }, gb:{ expPct:12.0, moneyPct:15.0 }, desc:'从妹红的火焰里掉出来的一根羽毛，永远是温的。揣着它挂机，你会觉得时间过得快了一点。' }
      ]
    },
    misc2: {
      name:'永夜奇物志', zone:0,
      items:[
        { id:'misc2_eel',    name:'夜雀烤鳗鱼串',     short:'鳗鱼串', slot:'trinket', zone:7, base:{ power:220, toughness:300 }, gb:{ hpRegenPct:30.0, mainAtkPct:8.0 }, desc:'米斯蒂娅的招牌。据说吃下去能回血，但代价是你会一直听见鸟叫。' },
        { id:'misc2_lesson', name:'慧音的红笔教案',   short:'红教案', slot:'head',    zone:7, base:{ power:260, toughness:340 }, gb:{ expPct:12.0, watchPct:10.0 }, desc:'写满批注的历史教案，红笔字迹会自己蠕动。盯着看久了，你会突然明白时间是怎么流过去的。' },
        { id:'misc2_foot',   name:'因幡帝的幸运兔脚', short:'兔脚',   slot:'trinket', zone:7, base:{ power:240, toughness:280 }, gb:{ dropPct:12.0, moneyPct:10.0 }, desc:'帝坚称这是“正版开光道具”。你不太敢问原来的主人去哪了。' },
        { id:'misc2_elixir', name:'永琳的试做型蓬莱药', short:'蓬莱药', slot:'body',  zone:8, base:{ power:300, toughness:420 }, gb:{ mainDefPct:10.0, bloodPct:12.0 }, desc:'标签上写着“临床前”，副作用写在背面，背面被撕掉了。' }
      ]
    },
    pit: {
      name:'赛钱箱秘宝', zone:0,
      items:[
        { id:'pit_receipt', name:'八云紫的空白存单', short:'空白存单', slot:'trinket', zone:0,
          base:{ power:800, toughness:800 },
          gb:{ moneyPct:20.0, dropPct:10.0 },
          desc:'从博丽赛钱箱最深处捞出来的一张存单，户名一栏是空的、金额一栏也是空的。八云紫说这叫“留白”，你怀疑这叫“根本没存”。' }
      ]
    },

    /* ---- 八云紫的收藏：圈钱小店 AP 专属（不参与任何地图掉落） ----
       只靠 AP 兑换，升满 Lv.100 后永久激活「红雾产出 +30%」 */
    sellout: {
      name:'八云紫的收藏', zone:0,
      items:[
        { id:'sellout_heart', name:'红色之心', short:'红心', slot:'trinket', zone:0,
          base:{ power:300, toughness:300 },
          gb:{ capPct:25.0, powerPct:15.0, magicCapPct:25.0, magicPowerPct:15.0 },
          desc:'八云紫从隙间里随手摸出来的一颗还在跳动的红心，摸上去微微发烫。据说这是某个平行世界里，你为了买下整个幻想乡而抵押掉的那颗——现在它归你了，附带一点点利息。' }
      ]
    },
    kappa: {
      name:'河童重工套', zone:10,
      items:[
        { id:'kappa_weapon', name:'水力锻锤',   short:'水锻锤', slot:'weapon',  base:{ power:26000, toughness:12000 }, gb:{ mainAtkPct:20.0, faithCapPct:12.0 }, desc:'荷取用整条溪流驱动的锻造锤，锤头还在滴水。她说这叫“清洁能源”，你只觉得手麻。' },
        { id:'kappa_body',   name:'防水工装',   short:'工装',   slot:'body',    base:{ power:11000, toughness:28000 }, gb:{ mainDefPct:18.0, faithPowerPct:12.0 }, desc:'河童工坊的制式工作服，防水、防油、防同事甩锅。口袋多得能塞下三台仪器和一份午饭。' },
        { id:'kappa_head',   name:'多镜头护目镜', short:'护目镜', slot:'head',  base:{ power:14000, toughness:16000 }, gb:{ nguSpeedPct:12.0, faithCapPct:10.0 }, desc:'六个镜片分别对应六个工种，戴上之后你会同时想拧螺丝、写报告和摸鱼。' },
        { id:'kappa_trinket',name:'信仰流量计', short:'流量计', slot:'trinket', base:{ power:13000, toughness:15000 }, gb:{ moneyPct:15.0, faithPowerPct:10.0 }, desc:'荷取用来计量香火流量的仪器，指针滴溜溜地转。她说信仰能换算成钱，钱也能换算成信仰。' }
      ]
    },
    moriya: {
      name:'守矢风祝套', zone:11,
      items:[
        { id:'moriya_weapon', name:'御柱长枪',   short:'御柱枪', slot:'weapon',  base:{ power:180000, toughness:90000 }, gb:{ mainAtkPct:20.0, faithCapPct:14.0 }, desc:'从御柱上削下来的一截，重得像半座山。早苗说这叫“便携式神德”。' },
        { id:'moriya_body',   name:'风祝巫女服', short:'风祝服', slot:'body',    base:{ power:80000, toughness:200000 }, gb:{ mainDefPct:18.0, faithBarsPct:14.0 }, desc:'守矢神社的正式制服，裙摆缝着防风的注连绳。穿上之后你会莫名其妙地想发传单。' },
        { id:'moriya_head',   name:'星屑发饰',   short:'星发饰', slot:'head',    base:{ power:120000, toughness:140000 }, gb:{ mainAtkPct:16.0, wishPct:12.0, faithCapPct:10.0 }, desc:'早苗用一颗小星星捏成的发饰，晚上会自己发光。她说这是神迹，你怀疑是电池。' },
        { id:'moriya_trinket',name:'香火钱箱',   short:'香火箱', slot:'trinket', base:{ power:110000, toughness:130000 }, gb:{ faithPowerPct:14.0, hpRegenPct:20.0 }, desc:'守矢神社的香火箱，比你那只塞满空气的赛钱箱沉多了。摇一摇能听见信仰的声音。' }
      ]
    },
    suwako: {
      name:'土著神秘宝', zone:12,
      items:[
        { id:'suwako_ring', name:'洩矢的铁轮',   short:'铁轮',   slot:'weapon',  base:{ power:600000, toughness:300000 }, gb:{ mainAtkPct:25.0, bossAtkPct:18.0, faithPowerPct:16.0, hackPct:12.0 }, desc:'祭坛底下那枚古老的铁轮，边缘磨得发亮。诹访子说这东西比神明还老，你信。' },
        { id:'suwako_hat',  name:'青蛙神帽',     short:'蛙帽',   slot:'head',    base:{ power:520000, toughness:560000 }, gb:{ mainDefPct:25.0, bossDefPct:18.0, wishPct:14.0, faithCapPct:15.0 }, desc:'诹访子头上那顶帽子的复制品，戴上之后会莫名其妙地想蹲在田埂上。' },
        { id:'suwako_core', name:'土着之核',     short:'土核',   slot:'trinket', base:{ power:480000, toughness:620000 }, gb:{ expPct:18.0, nguSpeedPct:15.0, faithPowerPct:15.0, wishPct:10.0 }, desc:'一小块从祭坛地基里挖出的土核，摸上去是温的，像还留着地脉的心跳。' }
      ]
    },
    jigoku: {
      name:'旧地狱街道套', zone:13,
      items:[
        { id:'tome_bucket', name:'琪斯美的吊桶', short:'吊桶', slot:'trinket', base:{ power: 5e12, toughness: 8e12 }, gb:{ mainDefPct:22.0, hpRegenPct:18.0, faithCapPct:10.0 }, desc:'琪斯美整天住在里面的那口木桶。抱着它你能隐约闻到温泉硫磺味，防御力高得离谱——毕竟木头箍得够紧。' },
        { id:'web_armor', name:'山女的蛛丝战衣', short:'蛛丝衣', slot:'body', base:{ power: 3e12, toughness: 1.2e13 }, gb:{ mainDefPct:24.0, dropPct:10.0, hpRegenPct:15.0 }, desc:'黑谷山女亲手织的防具，穿上之后衣服会自己修补破洞。缺点是走到哪儿都会不小心粘住路过的妖精。' }
      ]
    },
    chireiden: {
      name:'地灵殿套', zone:14,
      items:[
        { id:'orin_cart', name:'阿燐的猫车', short:'猫车', slot:'trinket', base:{ power: 2e14, toughness: 1.5e14 }, gb:{ watchPct:15.0, hpRegenPct:20.0, moneyPct:18.0 }, desc:'阿燐用来拉怨灵的手推车，轮子被她自己点过火。坐在上面时间会跑得快一点，钱包也鼓得快一点。' },
        { id:'satori_third_eye', name:'觉的第三只眼', short:'第三眼', slot:'head', base:{ power: 1.6e14, toughness: 1.2e14 }, gb:{ nguSpeedPct:18.0, hackPct:12.0, expPct:12.0 }, desc:'觉戴在胸前的第三只眼（复刻版）。戴上它你会莫名其妙地知道对面妖怪在想什么，多半是“这巫女怎么又来了”。' }
      ]
    },
    graveyard: {
      name:'命莲寺墓地套', zone:19,
      items:[
        { id:'kyouko_broom', name:'响子的早课扫把', short:'早课扫把', slot:'weapon', base:{ power: 2.4e22, toughness: 8e21 }, gb:{ mainAtkPct:30.0, bossAtkPct:20.0, macPct:12.0 }, desc:'幽谷响子每天用来扫墓地的那把扫把，喊一声“早上好”它还会跟着共振一下。' },
        { id:'yoshika_talisman', name:'芳香的防呆符咒', short:'防呆符', slot:'head', base:{ power: 1.2e22, toughness: 2.6e22 }, gb:{ mainDefPct:32.0, hpRegenPct:24.0, capPct:14.0 }, desc:'贴在芳香脑门上的那张黄纸，被青娥用红笔加了“防暴毙护甲 +5000%”。管用，就是看着有点寒酸。' }
      ]
    },
    mausoleum: {
      name:'梦殿大祀庙套', zone:20,
      items:[
        { id:'tojiko_thunder', name:'屠自古的雷云足环', short:'雷云足环', slot:'trinket', base:{ power: 6e23, toughness: 3e23 }, gb:{ mainAtkPct:28.0, mainDefPct:28.0, nguSpeedPct:18.0, faithCapPct:16.0 }, desc:'苏我屠自古脚下那圈幽灵雷云凝成的足环，戴久了头发会自己竖起来。' },
        { id:'futo_plate', name:'布都的防碎陶盘甲', short:'陶盘甲', slot:'body', base:{ power: 3e23, toughness: 8e23 }, gb:{ mainDefPct:36.0, hpRegenPct:20.0, diggerPct:16.0 }, desc:'物部布都那十个宝贝陶盘熔铸成的护甲。她自己穿的时候总担心会摔碎。' }
      ]
    },
    misc6: {
      name:'神灵庙收集套装', zone:0,
      items:[
        { id:'seiga_hairpin', name:'青娥的穿墙发簪', short:'穿墙簪', slot:'trinket', zone:19, base:{ power: 3e22, toughness: 2e22 }, gb:{ hackPct:18.0, wishPct:16.0, capPct:14.0 }, desc:'霍青娥用来穿墙的那根发簪。别在头发上时，你会觉得自己随时能穿出浏览器窗口。' },
        { id:'graveyard_lantern', name:'墓地引魂灯笼', short:'引魂灯', slot:'trinket', zone:19, base:{ power: 2e22, toughness: 3e22 }, gb:{ macPct:18.0, dropPct:14.0, magicCapPct:14.0 }, desc:'挂在墓地里引路的老灯笼，火苗是青色的。小神灵似乎挺喜欢往这儿凑。' },
        { id:'miko_earmuffs', name:'神子的十耳听写器', short:'十耳听写', slot:'head', zone:20, base:{ power: 5e23, toughness: 5e23 }, gb:{ powerPct:12.0, barsPct:12.0, wishPct:18.0, expPct:18.0 }, desc:'丰聪耳神子的耳罩，戴上能同时听十个人说话——包括你自己心里的碎碎念。' },
        { id:'seven_star_sword', name:'七星剑', short:'七星剑', slot:'weapon', zone:20, base:{ power: 2e24, toughness: 4e23 }, gb:{ mainAtkPct:38.0, mainDefPct:18.0, hackPct:16.0 }, desc:'神子腰间那柄刻着北斗七星的宝剑。挥出去时七颗星会依次亮起，像在报数。' }
      ]
    },
    tanuki: {
      name:'狸猫变化套', zone:21,
      items:[
        { id:'mamizou_leaf', name:'变身用的大橡树叶', short:'变身叶', slot:'trinket', base:{ power: 8e24, toughness: 6e24 }, gb:{ macPct:24.0, capPct:18.0, magicCapPct:18.0, faithCapPct:18.0, dropPct:16.0 }, desc:'二岩猯藏用来变身的大橡树叶。捏在手里时，你偶尔会想把自己变成一只茶壶。' },
        { id:'tanuki_pipe', name:'猯藏的烟斗', short:'狸猫烟斗', slot:'weapon', base:{ power: 2.4e25, toughness: 6e24 }, gb:{ mainAtkPct:42.0, bossAtkPct:24.0, hackPct:20.0 }, desc:'老狸猫叼了几百年的烟斗，烟圈会自己变成小狸猫绕着你转圈。' },
        { id:'chagama_armor', name:'分福茶釜战甲', short:'茶釜战甲', slot:'body', base:{ power: 1e25, toughness: 2.4e25 }, gb:{ mainDefPct:44.0, moneyPct:26.0, capPct:20.0 }, desc:'把传说里的分福茶釜直接熔成护甲。敲一下会“嗡”地响，据说那是福气的声音。' },
        { id:'sado_glasses', name:'佐渡老狸猫的圆框眼镜', short:'狸猫眼镜', slot:'head', base:{ power: 1.2e25, toughness: 1e25 }, gb:{ expPct:24.0, nguSpeedPct:22.0, wishPct:20.0 }, desc:'猯藏那副圆框眼镜。戴上之后看数值特别清楚，看欠条尤其清楚。' }
      ]
    },
    myouren: {
      name:'命莲寺套', zone:16,
      items:[
        { id:'nazrin_rod', name:'娜兹玲的寻宝探测棒', short:'探测棒', slot:'weapon', base:{ power: 1.2e18, toughness: 4e17 }, gb:{ mainAtkPct:28.0, moneyPct:16.0, diggerPct:12.0 }, desc:'两根铁丝拧成的探测棒，遇到宝塔会疯狂打转。娜兹玲说这宝贝能闻到赛钱的味道，你信。' },
        { id:'kogasa_umbrella', name:'小伞的惊吓破伞', short:'惊吓伞', slot:'trinket', base:{ power: 6e17, toughness: 9e17 }, gb:{ mainDefPct:26.0, hpRegenPct:22.0, dropPct:14.0 }, desc:'一把破得很有性格的紫色唐伞。撑开时偶尔会自己跳起来吓你一下，掉率就是这么上去的。' }
      ]
    },
    senjin: {
      name:'圣辇船套', zone:17,
      items:[
        { id:'murasa_anchor', name:'村纱的沉船铁锚', short:'沉船锚', slot:'weapon', base:{ power: 2.4e19, toughness: 8e18 }, gb:{ mainAtkPct:32.0, bossAtkPct:20.0, mainDefPct:10.0 }, desc:'能拖着整艘船沉进海底的铁锚。现在它用来拖着你往上爬。' },
        { id:'palanquin_rudder', name:'圣辇船黄金船舵', short:'金船舵', slot:'trinket', base:{ power: 1.2e19, toughness: 1.6e19 }, gb:{ diggerPct:18.0, wishPct:16.0, hackPct:14.0 }, desc:'纯金打造的船舵，转起来会发出很好听的钱声。船长说这是全船最值钱的零件。' }
      ]
    },
    misc5: {
      name:'星莲船收集套装', zone:0,
      items:[
        { id:'ichirin_ring', name:'一轮与云山的铁拳护符', short:'铁拳符', slot:'trinket', zone:16, base:{ power: 8e17, toughness: 5e17 }, gb:{ mainAtkPct:20.0, capPct:16.0, magicCapPct:16.0 }, desc:'云山撸起袖子时掉下来的一小撮云絮，被一轮系成了护符。捏一捏能听见老拳挥出的风声。' },
        { id:'myouren_robe', name:'命莲寺青色法衣', short:'青色法衣', slot:'body', zone:16, base:{ power: 5e17, toughness: 1.4e18 }, gb:{ mainDefPct:24.0, faithCapPct:18.0, nguSpeedPct:14.0 }, desc:'命莲寺僧侣的标准法衣。穿上之后你会不由自主地想盘腿坐下来念经。' },
        { id:'shou_pagoda', name:'寅丸星的聚宝塔', short:'聚宝塔', slot:'trinket', zone:17, base:{ power: 1.6e19, toughness: 1.2e19 }, gb:{ moneyPct:24.0, dropPct:16.0, expPct:16.0 }, desc:'毗沙门天的宝塔复刻品，塔尖永远在发光。它确实会聚宝，只是聚来的都是别人家的。' },
        { id:'byakuren_scroll', name:'超人僧侣的魔导经卷', short:'魔导经卷', slot:'body', zone:17, base:{ power: 2e19, toughness: 3e19 }, gb:{ mainAtkPct:22.0, mainDefPct:22.0, magicPowerPct:18.0, faithBarsPct:18.0 }, desc:'圣白莲亲手抄的卷轴，字迹工整得像印刷体。上面写满了“身体强化”的咒文，看着看着就想撸铁。' }
      ]
    },
    nue: {
      name:'正体不明套', zone:18,
      items:[
        { id:'nue_wings', name:'正体不明的恶魔羽翼', short:'不明羽翼', slot:'body', base:{ power: 6e20, toughness: 9e20 }, gb:{ mainAtkPct:34.0, mainDefPct:34.0, hackPct:20.0 }, desc:'三对红蓝相间的怪异翅膀。装上之后你的屏幕边缘会时不时扭曲一下，习惯就好。' },
        { id:'ufo_core', name:'红蓝绿三色飞碟核心', short:'飞碟核心', slot:'trinket', base:{ power: 4e20, toughness: 4e20 }, gb:{ capPct:22.0, magicCapPct:22.0, faithCapPct:22.0, diggerPct:22.0 }, desc:'凑不齐三个同色的遗憾，被压缩成了一颗还在嗡嗡转的核心。拿去喂寻宝队正好。' },
        { id:'trident_of_nue', name:'封兽鵺的暗黑三叉戟', short:'暗黑三叉戟', slot:'weapon', base:{ power: 1.2e21, toughness: 3e20 }, gb:{ mainAtkPct:40.0, bossAtkPct:26.0, nguSpeedPct:22.0 }, desc:'鵺随手捏出来的三叉戟，到底存在不存在没人说得清——但你的攻击力确实涨了。' },
        { id:'heian_hairpin', name:'平安京的幻惑发饰', short:'幻惑发饰', slot:'head', base:{ power: 5e20, toughness: 5e20 }, gb:{ dropPct:20.0, expPct:20.0, powerPct:10.0, barsPct:10.0 }, desc:'刻着平安京纹样的发饰，戴上后会有种“这局我已经赢过很多次了”的错觉。' }
      ]
    },
    misc4: {
      name:'地灵殿收集套装', zone:0,
      items:[
        { id:'jealous_eye', name:'帕露西的绿眼挂坠', short:'绿眼坠', slot:'trinket', zone:13, base:{ power: 4e12, toughness: 2e12 }, gb:{ mainAtkPct:15.0, wishPct:12.0 }, desc:'桥姬嫉妒心的结晶，挂坠里的绿眼会一直盯着比你更强的东西看。你决定不告诉它那是镜子。' },
        { id:'ibuki_gourd_ex', name:'勇仪的星熊杯', short:'星熊杯', slot:'weapon', zone:13, base:{ power: 1e13, toughness: 4e12 }, gb:{ mainAtkPct:18.0, capPct:12.0, bossAtkPct:10.0 }, desc:'勇仪那只能装下一整坛酒的巨大酒碟。抡起来当武器时，她强调过“一滴都不能洒”。' },
        { id:'hell_raven_cape', name:'八咫乌的聚变斗篷', short:'聚变氅', slot:'body', zone:14, base:{ power: 1.2e14, toughness: 2e14 }, gb:{ mainAtkPct:16.0, mainDefPct:16.0, capPct:14.0, magicCapPct:14.0, faithCapPct:14.0 }, desc:'阿空身上那对漆黑羽翼的织法复刻品。穿上后背后微微发烫，像随身带了一座小型反应堆。' },
        { id:'nuclear_rod', name:'阿空的核控制棒', short:'控制棒', slot:'weapon', zone:14, base:{ power: 3e14, toughness: 1e14 }, gb:{ mainAtkPct:26.0, bossAtkPct:20.0, hackPct:14.0 }, desc:'阿空右臂上那根控制棒。她再三强调过使用前要读说明书，而那本说明书已经被她当燃料烧了。' }
      ]
    },
    koishi: {
      name:'无意识套', zone:15,
      items:[
        { id:'koishi_hat', name:'恋恋的黑色礼帽', short:'黑礼帽', slot:'head', base:{ power: 6e15, toughness: 4e15 }, gb:{ dropPct:18.0, wishPct:16.0, expPct:15.0 }, desc:'恋恋头上那顶礼帽，帽檐下藏着一整套没人看得懂的弹幕美学。' },
        { id:'subconscious_heart', name:'封闭的本我之心', short:'本我心', slot:'trinket', base:{ power: 8e15, toughness: 6e15 }, gb:{ mainAtkPct:30.0, mainDefPct:30.0, hackPct:20.0, nguSpeedPct:20.0 }, desc:'一颗不再对外界敞开的心。装备它的瞬间，你会短暂地忘记自己正在挂机。' },
        { id:'rose_ribbon', name:'蔷薇弹幕礼服', short:'蔷薇礼服', slot:'body', base:{ power: 5e15, toughness: 1.2e16 }, gb:{ mainDefPct:32.0, expPct:20.0, hpRegenPct:25.0 }, desc:'缀满蔷薇的礼服，花瓣会在你挨打时替你挡一下。恋恋说这是“随手做的”，你不太敢问花了多久。' },
        { id:'super_ego_blade', name:'无意识的哲学之刃', short:'哲学刃', slot:'weapon', base:{ power: 2.4e16, toughness: 5e15 }, gb:{ mainAtkPct:36.0, capPct:20.0, magicCapPct:20.0, faithCapPct:20.0 }, desc:'握在手里会怀疑“这把剑到底存不存在”。它确实存在，因为你的攻击力涨了。' }
      ]
    },
    misc3: {
      name:'风神奇物志', zone:0,
      items:[
        { id:'misc3_sweet', name:'秋姐妹的烤红薯',   short:'烤红薯', slot:'trinket', zone:10, base:{ power:52000, toughness:60000 }, gb:{ hpRegenPct:28.0, mainAtkPct:8.0 }, desc:'秋姐妹路边摊的招牌，捧在手里能从指尖暖到面板数值。' },
        { id:'misc3_doll',  name:'键山雏的厄运人偶', short:'厄运偶', slot:'head',    zone:10, base:{ power:60000, toughness:58000 }, gb:{ dropPct:12.0, hackPct:10.0 }, desc:'会自己转动的小人偶，据说能把你的霉运换成掉率。到底换没换，你不太敢验证。' },
        { id:'misc3_optics',name:'荷取的光学迷彩服', short:'迷彩服', slot:'body',    zone:10, base:{ power:48000, toughness:76000 }, gb:{ faithCapPct:15.0, nguSpeedPct:10.0 }, desc:'穿上之后你会和背景融为一体，包括和背景里的显卡风扇融为一体。' },
        { id:'misc3_film',  name:'文文的相机胶卷',   short:'胶卷',   slot:'trinket', zone:11, base:{ power:90000, toughness:88000 }, gb:{ expPct:14.0, moneyPct:12.0 }, desc:'一卷还没冲洗的胶卷，透过光能看见你被打飞的那张照片。' }
      ]
    },
    wakai: {
      name:'逆转溪流套', zone:22,
      items:[
        { id:'wakasagi_scale', name:'若鹭姬的闪亮鱼鳞', short:'鱼鳞', slot:'trinket', base:{ power: 1.3e26, toughness: 1.05e26 }, gb:{ capPct:16.0, hpRegenPct:13.0, tsukuSpeedPct:11.0 }, desc:'若鹭姬拼命装凶时甩下来的鳞片，擦干净还能照见自己的脸。她反复强调这不是换皮钱，是灵气结晶。' },
        { id:'sekibanki_cape', name:'赤蛮奇的飞头斗篷', short:'飞头氅', slot:'head', base:{ power: 9.5e25, toughness: 1.4e26 }, gb:{ mainDefPct:18.0, hpRegenPct:13.0, magicCapPct:11.0 }, desc:'赤蛮奇那件永远挂在肩上的红白格子斗篷。风一大就只剩斗篷在原地飘，脑袋在别处开弹幕会议。' }
      ]
    },
    keijou: {
      name:'倒悬辉针城套', zone:23,
      items:[
        { id:'benben_koto', name:'破音的九十九古筝', short:'古筝', slot:'trinket', base:{ power: 9.0e27, toughness: 7.5e27 }, gb:{ faithCapPct:22.0, wishPct:18.0, hackPct:16.0 }, desc:'弁弁那把古筝，一弹起来整条街的音准都归她管。你说音稍微有点破，她说那叫“手工温度”。' },
        { id:'seija_arrow', name:'正邪的逆转箭头', short:'逆转箭', slot:'weapon', base:{ power: 1.15e28, toughness: 6.5e27 }, gb:{ mainAtkPct:24.0, bossAtkPct:18.0, moneyPct:16.0 }, desc:'正邪随手折的逆转箭头，指哪儿反哪儿。拿去捅怪时，它先把你自己的士气反了一遍。' }
      ]
    },
    misc7: {
      name:'辉针城收集套装', zone:0,
      items:[
        { id:'kagerou_fur', name:'影狼的满月狼毛披肩', short:'狼毛氅', slot:'body', zone:22, base:{ power: 8.5e25, toughness: 1.55e26 }, gb:{ mainDefPct:18.0, capPct:13.0, dropPct:9.0 }, desc:'影狼在满月夜梳理了三个小时才攒下的狼毛。披上之后，你也会忍不住想对着月亮梳理点什么。' },
        { id:'tsukumogami_lute', name:'暴走的九十九琵琶', short:'琵琶', slot:'weapon', zone:22, base:{ power: 1.55e26, toughness: 8.5e25 }, gb:{ mainAtkPct:17.0, nguSpeedPct:14.0, tsukuSpeedPct:11.0 }, desc:'没人弹也能自己开演唱会的琵琶，音量大到隔壁存档都听得见。它坚称这叫“按需伴奏”。' },
        { id:'shinmyoumaru_bowl', name:'针妙丸的御椀头盔', short:'御椀盔', slot:'head', zone:23, base:{ power: 7.0e27, toughness: 1.15e28 }, gb:{ allCapPct:16.0, mainAtkPct:14.0, mainDefPct:14.0, expPct:12.0 }, desc:'针妙丸那顶御椀头盔的复刻品，扣上去之后看谁都得仰头。小人族公主管这叫“视角压制”。' },
        { id:'miracle_mallet_replica', name:'万宝槌仿制品（残魔版）', short:'残魔槌', slot:'trinket', zone:23, base:{ power: 6.5e27, toughness: 6.5e27 }, gb:{ tsukuSpeedPct:20.0, macGrowPct:18.0, hackPct:14.0 }, desc:'辉针城量贩版万宝槌，敲一下能把钱包变大、魔力变小。“残魔版”的意思是余韵归你，债也归你。' }
      ]
    },
    raiko: {
      name:'和太鼓至尊套', zone:24,
      items:[
        { id:'raiko_drumstick', name:'雷霆和太鼓槌', short:'雷鼓槌', slot:'weapon', base:{ power: 7.2e29, toughness: 3.8e29 }, gb:{ mainAtkPct:32.0, bossAtkPct:26.0, tsukuSpeedPct:22.0 }, desc:'雷鼓双手那对鼓槌，槌头上缠着还在跳电的雷。她说节奏感比力度重要，你觉得两样都很要命。' },
        { id:'raiko_taiko', name:'梦幻和太鼓战甲', short:'和太鼓甲', slot:'body', base:{ power: 3.9e29, toughness: 7.3e29 }, gb:{ mainDefPct:32.0, capPct:26.0, hpRegenPct:22.0 }, desc:'八面发光和太鼓熔成的战甲。挨打时它会自己“咚”一声回敬，物理意义上的回声护甲。' },
        { id:'raiko_tie', name:'雷红西装领带', short:'雷红领带', slot:'trinket', base:{ power: 4.5e29, toughness: 4.0e29 }, gb:{ allCapPct:30.0, expPct:22.0, dropPct:18.0 }, desc:'雷鼓那条雷红色西装领带，系紧了会自动打拍子。开会时它负责踩点，你负责走神。' },
        { id:'pristine_beat_amp', name:'原始节拍音箱', short:'音响', slot:'head', base:{ power: 4.2e29, toughness: 5.6e29 }, gb:{ nguSpeedPct:24.0, wishPct:22.0, hackPct:20.0, diggerPct:18.0 }, desc:'把 Pristine Beat 整个装进箱子里的音箱。一开机，全幻想乡的付丧神都跟着点头——包括你的装备。' }
      ]
    }
  };

  /* ---- 绀珠传（第 25~27 号冒险图）：dream / lunar / misc8 / hecatia ----
     不改动上面 misc ~ misc7 的任何条目；misc8 是第 8 套独立收集套装，
     四件散件靠各自 zone 混进 25 / 26 两张图的掉落池（见 zoneDropPool）。 */
  Object.assign(EQUIP_SETS, {
    dream: {
      name:'梦境世界套', zone:25,
      items:[
        { id:'seiran_mallet', name:'清兰的捣年糕杵', short:'年糕杵', slot:'weapon', base:{ power: 2.5e30, toughness: 1.2e30 }, gb:{ mainAtkPct:65.0, bossAtkPct:45.0, tsukuSpeedPct:50.0, qpPct:55.0 }, desc:'月兔先遣队的制式年糕杵，杵身上还粘着一层没擦干净的糯米。清兰坚称这是“月都高科技”，你看了看那根木头，决定不追问。' },
        { id:'ringo_dango', name:'铃瑚的月面三色团子', short:'三色团子', slot:'trinket', base:{ power: 1.4e30, toughness: 1.8e30 }, gb:{ capPct:60.0, hpRegenPct:55.0, questDropPct:45.0 }, desc:'铃瑚的午饭兼弹药，红白黄三色按“税、税、还是税”排列。揣着它在梦境世界里走两圈，会有成群月兔主动凑过来问你要不要接委托。' }
      ]
    },
    lunar: {
      name:'静海月都套', zone:26,
      items:[
        { id:'sagume_wing', name:'探女的单翼礼服', short:'单翼礼服', slot:'body', base:{ power: 1.0e32, toughness: 2.0e32 }, gb:{ mainDefPct:85.0, faithCapPct:65.0, wishPct:60.0, hackPct:60.0 }, desc:'只缝了一片翅膀的礼服，缝线处写着“说出口就会反转”。所以这件衣服到底强不强，你最好别问——问了它也不答。' },
        { id:'pure_elixir', name:'绀珠之药试用装', short:'绀珠试药', slot:'trinket', base:{ power: 1.3e32, toughness: 1.5e32 }, gb:{ allCapPct:60.0, diggerPct:70.0, qpPct:60.0 }, desc:'永琳放在静海诊所柜台的试用品，瓶身贴着“摇匀后服用，副作用见背面”。背面被撕掉了，撕口整齐得像有人特意撕的。' }
      ]
    },
    misc8: {
      name:'绀珠传收集套装', zone:0,
      items:[
        { id:'doremy_nightcap', name:'哆来咪的梦境睡帽', short:'梦境睡帽', slot:'head', zone:25, base:{ power: 1.3e30, toughness: 1.9e30 }, gb:{ mainDefPct:65.0, tsukuSpeedPct:55.0, macGrowPct:45.0 }, desc:'哆来咪值夜班时戴的睡帽，帽尖会自己卷成一团梦。戴着它睡觉，梦里也会有一队月兔举着年糕杵排队找你签收。' },
        { id:'dream_pillow', name:'噩梦吸收枕头甲', short:'枕头甲', slot:'body', zone:25, base:{ power: 1.2e30, toughness: 2.5e30 }, gb:{ mainDefPct:70.0, hpMaxPct:60.0, magicCapPct:50.0 }, desc:'把整条噩梦消化链缝进一件枕头甲里。挨打时它会先“噗”地吸走一半痛感，另一半按租赁条款原样还给你的脊椎。' },
        { id:'clownpiece_torch', name:'星条旗的狂气火把', short:'狂气火把', slot:'weapon', zone:26, base:{ power: 2.0e32, toughness: 1.0e32 }, gb:{ mainAtkPct:90.0, dropPct:75.0, bossAtkPct:60.0 }, desc:'克劳恩皮丝举着的那根火把，火苗会自己哼外世界国歌。在静海点亮它，等于给整个月球都市报了一次火警，顺便把掉落率也烤出来了。' },
        { id:'junko_halo', name:'纯粹无瑕的光环', short:'纯粹光环', slot:'head', zone:26, base:{ power: 1.7e32, toughness: 1.7e32 }, gb:{ mainAtkPct:70.0, mainDefPct:70.0, expPct:65.0, nguSpeedPct:60.0 }, desc:'纯狐的光环，干净得能当镜子照。凑近看，里面只装着一件事：把月之都烧了。别的杂质一概没有，所以数值也纯粹得离谱。' }
      ]
    },
    hecatia: {
      name:'三界地狱至尊套', zone:27,
      items:[
        { id:'hecatia_tshirt', name:'“Welcome Hell”潮牌T恤', short:'地狱T恤', slot:'body', base:{ power: 6.5e33, toughness: 1.3e34 }, gb:{ mainDefPct:120.0, advToughPct:100.0, hpRegenPct:85.0 }, desc:'赫卡提亚的巡演周边，胸口印着 Welcome Hell，尺码表只有“三界通用”一档。洗标写着：不可漂白，可用地狱火烘干。' },
        { id:'hecatia_moon_crown', name:'三界行星冠冕', short:'行星冠', slot:'head', base:{ power: 8.0e33, toughness: 1.0e34 }, gb:{ allCapPct:80.0, wishPct:90.0, hackPct:90.0, expPct:80.0 }, desc:'地球、月球、异界三颗小行星绕着脑袋转。戴上之后走两步自带公转，撞到门框属于天文现象，不算操作失误。' },
        { id:'hecatia_chain', name:'异界锁链吊坠', short:'异界锁链', slot:'trinket', base:{ power: 7.5e33, toughness: 8.0e33 }, gb:{ tsukuSpeedPct:100.0, macGrowPct:90.0, qpPct:80.0 }, desc:'把三个世界的坐标串成一串的小锁链。挂在脖子上，走到哪儿都有人问你是不是刚从地狱出差回来，付丧神和小神灵尤其热情。' },
        { id:'hecatia_orb', name:'异界三球权杖', short:'三球权杖', slot:'weapon', base:{ power: 1.3e34, toughness: 6.5e33 }, gb:{ mainAtkPct:120.0, advPowerPct:100.0, bossAtkPct:85.0 }, desc:'杖头三颗迷你星球各走各的轨道，挥起来像在给整座地狱打拍子。赫卡提亚强调打人只是副业，主要是好看。' }
      ]
    }
  });

  /* ---- 天空璋（第 28~30 号冒险图）：seasons / backdoor / okina / misc9 ----
     不改动 misc ~ misc8；misc9 是第 9 套独立收集套装，四件散件靠各自 zone 混进 28 / 29 两张图的掉落池。 */
  Object.assign(EQUIP_SETS, {
    seasons: {
      name:'四季狂乱之森套', zone:28,
      items:[
        { id:'larva_wing', name:'拉尔瓦的凤蝶之翼', short:'凤蝶之翼', slot:'trinket', base:{ power: 8.0e34, toughness: 1.1e35 }, gb:{ capPct:30.0, cardSpeedPct:40.0, hpRegenPct:30.0 }, desc:'拉尔瓦暴走后抖落的那对蓝色凤蝶翅膀，翅脉里还残着盛夏魔力。别在背后能自动把周围的季节魔力吸过来凝成卡牌，顺便让你挨打时回血回得飞快。' },
        { id:'nemuno_cleaver', name:'山姥磨亮的菜刀', short:'山姥菜刀', slot:'weapon', base:{ power: 1.6e35, toughness: 8.5e34 }, gb:{ mainAtkPct:48.0, advPowerPct:32.0, qpPct:25.0 }, desc:'坂田合欢扛在肩上那把雪亮大菜刀，刀刃上全是“再靠近一步就切片”的物理劝退。拿去砍怪时，连委托板上的委托物都会自己掉出来。' }
      ]
    },
    backdoor: {
      name:'后户之国套', zone:29,
      items:[
        { id:'mai_bamboo', name:'舞的疯狂竹枝', short:'狂舞竹枝', slot:'weapon', base:{ power: 1.3e37, toughness: 6.5e36 }, gb:{ mainAtkPct:55.0, nguSpeedPct:40.0, cardDustPct:35.0 }, desc:'丁礼田舞转圈跳舞时挥的那两根绿色竹枝，敲在敌人身上会留下“生命力暴走”的节奏。拿在手里，四季魔尘也跟着你的舞步往外冒。' },
        { id:'satono_fan', name:'里乃的秘仪折扇', short:'秘仪折扇', slot:'trinket', base:{ power: 7.5e36, toughness: 9.5e36 }, gb:{ faithCapPct:35.0, wishPct:30.0, hackPct:30.0, dropPct:35.0 }, desc:'尔子田里乃用来抽取精神力的红白折扇，扇面上画着看不懂的秘仪纹路。扇一下，信仰、奇迹与微调的研究进度都跟着轻飘飘地涨。' }
      ]
    },
    okina: {
      name:'秘神之门套', zone:30,
      items:[
        { id:'okina_wheelchair', name:'秘神的黄金轮椅', short:'黄金轮椅', slot:'body', base:{ power: 4.2e39, toughness: 8.5e39 }, gb:{ mainDefPct:70.0, advToughPct:55.0, hpMaxPct:50.0 }, desc:'摩多罗隐岐奈端坐的那把华丽黄金轮椅，椅背上刻着四扇季节之门。把它当防具穿在身上之后，你挨打时的气场像极了一位坐着不动就能压场的大贤者。' },
        { id:'okina_hat', name:'摩多罗的星辰乌帽', short:'星辰乌帽', slot:'head', base:{ power: 4.5e39, toughness: 5.0e39 }, gb:{ allCapPct:55.0, wishPct:40.0, hackPct:40.0, expPct:40.0 }, desc:'那顶缀满星辰的乌帽，帽檐下装着整个后户之国的星空。戴上它，灵魔信上限一起变宽，连看别人研究奇迹都像在看慢动作。' },
        { id:'okina_fan', name:'绝对秘神之扇', short:'秘神之扇', slot:'weapon', base:{ power: 8.5e39, toughness: 4.2e39 }, gb:{ mainAtkPct:70.0, advPowerPct:45.0, tsukuSpeedPct:35.0, macGrowPct:30.0 }, desc:'隐岐奈轻轻一挥就能调动四季魔力的折扇，扇骨是后户之门的门轴做的。挥出去时，围在你身边的付丧神和小神灵都像被按了加速键。' },
        { id:'okina_key', name:'后户万能钥匙', short:'后户钥匙', slot:'trinket', base:{ power: 4.8e39, toughness: 5.6e39 }, gb:{ cardSpeedPct:45.0, cardDustPct:45.0, qpPct:40.0, dropPct:40.0 }, desc:'能打开后户之国任意一扇门的万能钥匙，钥匙齿上缠着春夏秋冬四色细线。挂在身上，四季卡牌凝聚得又快又密，连委托点数都像被后门偷偷送来。' }
      ]
    },
    misc9: {
      name:'天空璋收集套装', zone:0,
      items:[
        { id:'aunn_stone', name:'阿吽的狛犬护符', short:'狛犬护符', slot:'head', zone:28, base:{ power: 8.5e34, toughness: 1.2e35 }, gb:{ mainDefPct:40.0, tsukuSpeedPct:30.0, macGrowPct:25.0 }, desc:'高丽野阿吽脖子上那枚狛犬护符的复刻品，挂着它连石头都愿意多看你两眼。付丧灵气和小神灵尤其喜欢凑到护符边上蹭灵气。' },
        { id:'narumi_hat', name:'成美的地藏斗笠', short:'地藏斗笠', slot:'body', zone:28, base:{ power: 8.0e34, toughness: 1.6e35 }, gb:{ mainDefPct:48.0, hpMaxPct:35.0, magicCapPct:25.0 }, desc:'矢田寺成美那顶宽大的地藏斗笠，边缘还沾着魔法森林的雪。披在肩上像背了一座会移动的雪地地藏，连魔力上限都被冻得更厚实了。' },
        { id:'backdoor_cloak', name:'后户之门披风', short:'后门披风', slot:'body', zone:29, base:{ power: 6.5e36, toughness: 1.3e37 }, gb:{ mainDefPct:50.0, allCapPct:40.0, diggerPct:38.0 }, desc:'用后户之国里那些一直没关上的木门帘缝成的披风。披上之后，灵力魔力信仰都像背后多开了一扇门一样涨得更宽，连寻宝队都学会走后门了。' },
        { id:'four_seasons_crown', name:'四季错乱之冠', short:'四季之冠', slot:'head', zone:29, base:{ power: 8.0e36, toughness: 1.1e37 }, gb:{ mainAtkPct:30.0, mainDefPct:30.0, expPct:40.0, cardSpeedPct:30.0 }, desc:'把春樱、夏阳、秋枫、冬雪四顶小王冠错位叠在一起的奇怪头饰。戴上之后季节彻底乱套，但卡牌凝聚速度与 EXP 却因此意外地顺畅。' }
      ]
    }
  });

  /* ---- 邪恶难度篇（第 31~33 号冒险图）：sanzu / primate / saki / evil_misc1 ----
     不改动 misc ~ misc9 与任何既有套装；evil_misc1 是第 10 套独立收集套装（key 独立），
     四件散件靠各自 zone 混进 31 / 32 两张图的掉落池（见 js/adventure.js → zoneDropPool）。
     词条只用 equipBonus() 已有分支 + 新增 evilNguPct（邪恶 NGU 速度 +%，100 = ×2.0）。 */
  Object.assign(EQUIP_SETS, {
    sanzu: {
      name:'赛之河原套', zone:31,
      items:[
        { id:'eika_stone', name:'戎璎花的叠石堆', short:'叠石堆', slot:'trinket', base:{ power: 4.2e40, toughness: 6.0e40 }, gb:{ evilNguPct:38.0, dropPct:42.0, expPct:36.0, hpMaxPct:30.0 }, desc:'戎璎花堆在水子地藏旁的那一堆小石头，每一颗都写着“别踹”。把它们摞成饰品挂在身上后，路过的亡灵都会自觉绕道——邪恶 NGU、掉率和经验也就这么被石头堆出来了。' },
        { id:'urumi_stonebaby', name:'牛崎润美的石婴盾', short:'石婴盾', slot:'body', base:{ power: 4.0e40, toughness: 6.6e40 }, gb:{ mainDefPct:46.0, advToughPct:38.0, hpRegenPct:32.0, qpPct:30.0 }, desc:'牛崎润美平时抱在怀里的石婴……的同款复刻盾。沉得能把人压进三途川底，挡弹幕却意外地好使。据说抱着它去接委托，连委托板都会多吐几滴委托点数出来。' }
      ]
    },
    primate: {
      name:'灵长园套', zone:32,
      items:[
        { id:'mayumi_haniwa', name:'磨弓的埴轮长弓', short:'埴轮弓', slot:'weapon', base:{ power: 5.6e42, toughness: 3.6e42 }, gb:{ mainAtkPct:56.0, advPowerPct:42.0, dropPct:40.0, nguSpeedPct:36.0 }, desc:'埴轮兵长磨弓亲手捏的埴轮长弓，拉满时弓身会掉下一点陶土渣。别嫌它糙，从畜生界射出去的每一箭都自带“灵长园出品”的加持，连敌人的掉落物都能顺手勾回来。' },
        { id:'keiki_chisel', name:'袿姬的偶像雕刻刀', short:'雕刻刀', slot:'trinket', base:{ power: 4.4e42, toughness: 5.4e42 }, gb:{ evilNguPct:52.0, tsukuSpeedPct:46.0, macGrowPct:44.0, qpPct:40.0 }, desc:'造形神袿姬雕偶像用的那套刻刀，刀尖永远带着刚削下来的陶粉。拿着它，你身边的付丧神和小神灵都像被重新修过一遍似的疯长——造形神的手艺，连邪恶 NGU 的速度都能雕出来。' }
      ]
    },
    saki: {
      name:'劲牙组套', zone:33,
      items:[
        { id:'saki_hat', name:'黑驹组长的牛仔帽', short:'牛仔帽', slot:'head', base:{ power: 5.2e45, toughness: 4.0e45 }, gb:{ evilNguPct:64.0, dropPct:56.0, expPct:52.0, wishPct:46.0 }, desc:'劲牙组组长骊驹早鬼那顶压得低低的牛仔帽，帽檐上还留着演武场扬起的土。戴上它你会不自觉地把帽子往下按——然后邪恶 NGU、掉落和经验就像受惊的马群一样狂奔。' },
        { id:'saki_boots', name:'无双脚力马靴', short:'烈马靴', slot:'body', base:{ power: 4.6e45, toughness: 5.8e45 }, gb:{ mainDefPct:62.0, advToughPct:54.0, hpMaxPct:50.0, hackPct:46.0 }, desc:'骊驹早鬼“无双脚力”名号的同款马靴，靴底厚得能直接踩碎弹幕。穿上它你站着不动都像在冲锋，血条厚实得连自己都想踹自己一脚试试；顺手连隙间微调都跑得更快了。' },
        { id:'saki_lasso', name:'劲牙组烈马套索', short:'烈马套索', slot:'weapon', base:{ power: 6.3e45, toughness: 4.2e45 }, gb:{ mainAtkPct:64.0, advPowerPct:56.0, cardSpeedPct:48.0, cardDustPct:46.0 }, desc:'劲牙组用来驯服烈马的套索，绳结上浸过畜生界最烈的汗与酒。甩出去既能套住敌人的脖子，也能把你身边慢吞吞的四季卡牌和魔尘抽得飞快。' },
        { id:'saki_medal', name:'畜生界最强徽章', short:'最强徽章', slot:'trinket', base:{ power: 4.4e45, toughness: 5.0e45 }, gb:{ qpPct:60.0, tsukuSpeedPct:54.0, macGrowPct:54.0, allCapPct:56.0 }, desc:'刻着“畜生界最强”五个大字的徽章，是劲牙组组长身份的证明（自封，但没人敢反对）。别在胸口，付丧神与小神灵见了都得立正，连委托板都抢着多给你派活儿。' }
      ]
    },
    evil_misc1: {
      name:'畜生界收集套装', zone:0,
      items:[
        { id:'kutaka_feather', name:'久侘歌的关所羽衣', short:'关所羽衣', slot:'head', zone:31, base:{ power: 3.8e40, toughness: 5.8e40 }, gb:{ evilNguPct:44.0, cardSpeedPct:34.0, qpPct:30.0, tsukuSpeedPct:28.0 }, desc:'鸡神久侘歌披在肩上的那件关所羽衣，羽尖还沾着隔川传来的鸡鸣。披上之后你连打瞌睡都像在守关，邪恶难度的 NGU 转得比鸡打鸣还准时，连卡牌和付丧神都跟着早起。' },
        { id:'yachie_shell', name:'八千慧的龟甲折扇', short:'龟甲扇', slot:'weapon', zone:31, base:{ power: 6.4e40, toughness: 4.4e40 }, gb:{ mainAtkPct:44.0, cardDustPct:36.0, dropPct:34.0, macGrowPct:28.0 }, desc:'吉吊八千慧用来“以和为贵”的龟甲折扇，扇骨上刻满了让人乖乖听话的畜生界条文。扇一下，敌人的骨头先软三分，你身边的四季魔尘和小神灵倒是精神了起来。' },
        { id:'keiki_apron', name:'造形神的工作围裙', short:'工作围裙', slot:'body', zone:32, base:{ power: 4.2e42, toughness: 5.8e42 }, gb:{ mainDefPct:58.0, hpMaxPct:46.0, advToughPct:40.0, allCapPct:38.0 }, desc:'袿姬做偶像时系的那条工作围裙，口袋里塞满半成品埴轮和吃剩的午饭。系上它你就成了造形神的下手，挨打时围裙会先替你挡一下，顺便把血线和资源上限都撑得鼓鼓的。' },
        { id:'idol_crown', name:'灵长园守护冠', short:'守护冠', slot:'head', zone:32, base:{ power: 4.8e42, toughness: 4.6e42 }, gb:{ cardSpeedPct:48.0, cardDustPct:48.0, expPct:44.0, wishPct:38.0 }, desc:'灵长园里供着的守护冠，冠沿一圈全是小动物形状的埴轮。戴上它就像被整座园子罩着：卡牌凝聚得飞快，四季魔尘自己往兜里掉，连守矢的奇迹都来凑热闹。' }
      ]
    },
    /* ---- v0.26.0：虹龙洞篇（Zone 34~36）· 市场套 / 天狗财团套 / 百百世矿工套 / evil_misc2 收集套 ----
       不改动 misc ~ misc9 与 evil_misc1；evil_misc2 是独立收集套装（四件靠 zone 34 / 35 混入掉落池）。
       新词条：mcPct（黑市 MC 产速 +%）、allAtkPct（全攻防 +%，主攻/主防/冒险力量/韧性同吃）、cookCpPct（夜雀食堂 CP +%）。 */
    market: {
      name:'暗黑自由市场套', zone:34,
      items:[
        { id:'mike_koban', name:'三花的开运大判', short:'开运大判', slot:'trinket', base:{ power: 2.8e47, toughness: 4.6e47 }, gb:{ dropPct:60.0, mcPct:45.0, capPct:40.0 }, desc:'豪德寺三花挂在摊位最显眼处的那枚巨大金色小判，边缘被摸得发亮。据说只要带着它，连毛玉都会忍不住多掉两件装备，黑市摊位上的虹龙币也会自己往你兜里滚。' },
        { id:'takane_backpack', name:'山童的迷彩工具包', short:'迷彩工具包', slot:'body', base:{ power: 2.6e47, toughness: 5.0e47 }, gb:{ mainDefPct:70.0, hpMaxPct:55.0, hackPct:50.0 }, desc:'山城高岭跑业务时背的迷彩工具包，里面塞满了算盘、收款码和备用迷彩服。背在背上像多了一层山童工事，防御与血线一起厚实起来，连隙间微调都像拨算盘一样噼啪加速。' }
      ]
    },
    tengu: {
      name:'天狗财团套', zone:35,
      items:[
        { id:'tsukasa_tube', name:'菅牧典的挑拨竹筒', short:'挑拨竹筒', slot:'trinket', base:{ power: 2.2e49, toughness: 3.8e49 }, gb:{ evilNguPct:60.0, cardDustPct:55.0, magicCapPct:50.0 }, desc:'菅牧典凑在饭纲丸龙耳边吹风时攥着的那根竹筒。筒口还残留着挑拨离间的妖气——戴上它，邪恶 NGU 转得飞快，四季魔尘像被吹了耳边风一样往兜里落，连魔力上限都跟着胀了一圈。' },
        { id:'megumu_wings', name:'大天狗的垄断羽翼', short:'垄断羽翼', slot:'body', base:{ power: 2.1e49, toughness: 4.0e49 }, gb:{ mainDefPct:85.0, faithCapPct:65.0, wishPct:60.0 }, desc:'饭纲丸龙披在肩上的那对华贵天狗羽翼，每一根羽毛都写着“虹龙矿道独家开采权”。披上它，防御高得像上市公司资产负债表，信仰上限与守矢奇迹研究速度也一起被资本推高。' }
      ]
    },
    momoyo: {
      name:'百百世矿工套', zone:36,
      items:[
        { id:'momoyo_helmet', name:'虹龙矿工安全帽', short:'矿工安全帽', slot:'head', base:{ power: 2.9e52, toughness: 5.4e52 }, gb:{ allCapPct:70.0, hackPct:65.0, expPct:65.0 }, desc:'姬虫百百世下矿时扣在头上的安全帽，帽檐上还卡着半截没啃完的龙珠。戴上它，灵力 / 魔力 / 信仰上限一起被矿灯照亮，邪恶微调与 EXP 加成也像矿车一样沿着铁轨狂飙。' },
        { id:'momoyo_shell', name:'食龙蜈蚣漆黑甲壳', short:'漆黑甲壳', slot:'body', base:{ power: 2.8e52, toughness: 5.6e52 }, gb:{ mainDefPct:100.0, advToughPct:80.0, hpMaxPct:75.0 }, desc:'百百世蜕下来的漆黑甲壳，硬到连龙牙都咬不出印子。披在身上就像把虹龙洞最深矿坑搬来当护甲，防御、冒险韧性与血量上限全都厚得离谱。' },
        { id:'momoyo_pickaxe', name:'百百世的碎龙神镐', short:'碎龙神镐', slot:'weapon', base:{ power: 5.6e52, toughness: 3.2e52 }, gb:{ mainAtkPct:110.0, advPowerPct:85.0, evilNguPct:80.0 }, desc:'百百世用来挖龙珠、顺便砸龙的那把巨型矿镐，镐尖永远带着新鲜龙鳞。挥起来连市场之神的彩虹弹幕都能凿穿，主线攻击、冒险力量与邪恶 NGU 速度一起暴涨。' },
        { id:'momoyo_gem', name:'七彩虹龙珠原石', short:'虹龙珠原石', slot:'trinket', base:{ power: 3.2e52, toughness: 5.0e52 }, gb:{ allAtkPct:70.0, mcPct:70.0, cardDustPct:65.0, qpPct:65.0 }, desc:'虹龙洞最底层矿脉里凝结出的七色龙珠原石，百百世本来打算拿它当饭后甜点。握在手里，全攻防、黑市虹龙币、四季魔尘与委托 QP 会同时泛起虹光。' }
      ]
    },
    evil_misc2: {
      name:'虹龙洞收集套装', zone:0,
      items:[
        { id:'sannyo_pipe', name:'山如的紫烟长烟斗', short:'紫烟长烟斗', slot:'weapon', zone:34, base:{ power: 5.0e47, toughness: 3.0e47 }, gb:{ mainAtkPct:65.0, qpPct:55.0, cookCpPct:50.0 }, desc:'驹草山如坐镇高山地下赌场时从不离手的长烟斗，烟锅里还残留着能把人熏进赌局的紫烟。挥舞它既能砸人，也能让委托板多吐 QP、让夜雀食堂的锅气更旺。' },
        { id:'misumaru_magatama', name:'魅须丸的原厂勾玉冠', short:'原厂勾玉冠', slot:'head', zone:34, base:{ power: 2.7e47, toughness: 4.8e47 }, gb:{ mainDefPct:55.0, advPowerPct:50.0, evilNguPct:50.0 }, desc:'玉造魅须丸亲手打磨的原厂正品勾玉冠，六颗勾玉呈环形缓缓转动，还附赠一万年终身质保。戴上它，防御与冒险力量获得原厂质检认证，邪恶 NGU 也像上了润滑油。' },
        { id:'chimata_cloak', name:'千亦的彩虹斗篷', short:'彩虹斗篷', slot:'head', zone:35, base:{ power: 2.2e49, toughness: 3.9e49 }, gb:{ allAtkPct:55.0, mcPct:55.0, expPct:55.0 }, desc:'天弓千亦披在肩上的七彩虹光斗篷，每一道褶子都代表一条市场法则。披上它，全攻防与 EXP 一起被市场繁荣抬升，黑市摊位上的虹龙币也会像流水一样涌来。' },
        { id:'chimata_ring', name:'市场之神的虹光权杖', short:'虹光权杖', slot:'weapon', zone:35, base:{ power: 4.0e49, toughness: 2.4e49 }, gb:{ mainAtkPct:100.0, advPowerPct:65.0, dropPct:65.0 }, desc:'千亦用来标定万物所有权的虹光权杖，杖头嵌着一枚不断旋转的七色光环。它既是海量攻击的源头，也能替你把敌人掉落的战利品“合法征收”回来。' }
      ]
    }
  });

  /* ---- ITEM_MAP ---- */
  var ITEM_MAP = {};
  (function(){
    for (var key in EQUIP_SETS){
      var set = EQUIP_SETS[key];
      set.key = key;
      for (var i = 0; i < set.items.length; i++){
        var it = set.items[i];
        it.setKey = key;
        ITEM_MAP[it.id] = it;
      }
    }
  })();


  /* ---- ZONES ---- */
  var ZONES = [
    { id:0, name:'博丽神社境内', sub:'安全区 · 每秒恢复 10% 生命', safe:true, monsters:[], setKey:null, dropRate:0, unlockStage:0 },
    { id:1, name:'博丽神社后山', sub:'毛玉与迷路妖精的聚集地', safe:false,
      hp:[45, 85], power:[9, 15], tough:[4, 8],
      monsters:['毛玉', '野妖精', '迷路幽灵', '后山大毛玉'],
      setKey:'shrine', dropRate:0.08, unlockStage:0, stoneTier:1 },
    { id:2, name:'雾之湖', sub:'结冰的湖面，脚下要小心', safe:false,
      hp:[240, 420], power:[45, 75], tough:[25, 45],
      monsters:['冰晶妖精', '冻青蛙', '湖畔妖精', '琪露诺'],
      setKey:'ice', dropRate:0.06, unlockStage:15, stoneTier:2 },
    { id:3, name:'红魔馆大厅', sub:'永远鲜红的洋馆内部', safe:false,
      hp:[1300, 2200], power:[220, 360], tough:[140, 220],
      monsters:['妖精女仆', '哥布林管家', '魔导书偶', '打盹的红美铃'],
      setKey:'red', dropRate:0.05, unlockStage:25, stoneTier:3 },
    { id:4, name:'魔法森林 · 泰坦', sub:'雾雨魔理沙的借物现场', safe:false, titan:true,
      hp:[12000, 12000], power:[950, 950], tough:[600, 600],
      monsters:['雾雨魔理沙'],
      setKey:'titan', dropRate:0.25, unlockStage:32, stoneTier:3 },
    { id:5, name:'冥界·白玉楼阶梯', sub:'长到看不见尽头的石阶', safe:false,
      hp:[14000, 24000], power:[1100, 1600], tough:[750, 1100],
      monsters:['迷路幽灵群', '樱花怨灵', '人偶巡逻兵', '暴走妖梦'],
      setKey:'youmu', dropRate:0.028, unlockStage:45, stoneTier:4 },
    { id:6, name:'白玉楼正殿 · 泰坦', sub:'西行寺幽幽子的茶会', safe:false, titan:true,
      hp:[85000, 85000], power:[3800, 3800], tough:[2600, 2600],
      monsters:['西行寺幽幽子'],
      setKey:'meikai', dropRate:0.25, unlockStage:50, stoneTier:4 },
    { id:7, name:'迷途竹林', sub:'永远走不出去的竹林小路', safe:false,
      hp:[110000, 180000], power:[4500, 6800], tough:[3100, 4600],
      monsters:['迷途竹妖', '夜雀幼鸟', '竹林兔群', '夜雀摊的常客'],
      setKey:'zhu', dropRate:0.016, unlockStage:58, stoneTier:5 },
    { id:8, name:'永远亭', sub:'月之都风格的诊疗所', safe:false,
      hp:[650000, 1050000], power:[18000, 26000], tough:[12000, 17500],
      monsters:['月兔见习兵', '药房自动人偶', '偷药的妖精', '永远亭的门卫'],
      setKey:'eien', dropRate:0.014, unlockStage:68, stoneTier:5 },
    { id:9, name:'永远亭奥殿 · 泰坦', sub:'双子宿敌的庭院', safe:false, titan:true,
      hp:[2600000, 2600000], power:[38000, 38000], tough:[32000, 32000],
      monsters:['蓬莱山辉夜 / 藤原妹红'],
      setKey:'eternity', dropRate:0.25, unlockStage:75, stoneTier:5 },
    { id:10, name:'妖怪之山', sub:'河童与天狗的工业山道', safe:false,
      hp:[3500000, 5800000], power:[60000, 88000], tough:[42000, 62000],
      monsters:['山道河童', '白狼哨兵', '红叶小妖', '扛着管线的河童'],
      setKey:'kappa', dropRate:0.008, unlockStage:82, stoneTier:5 },
    { id:11, name:'守矢神社境内', sub:'信仰与香火汇聚之地', safe:false,
      hp:[18000000, 28000000], power:[220000, 320000], tough:[150000, 220000],
      monsters:['守矢巫女', '御柱守卫', '信仰妖精', '大社的看门人'],
      setKey:'moriya', dropRate:0.007, unlockStage:90, stoneTier:6 },
    { id:12, name:'御柱祭坛 · 泰坦', sub:'土着神的古老祭坛', safe:false, titan:true,
      hp:[90000000, 90000000], power:[680000, 680000], tough:[520000, 520000],
      monsters:['泄矢诹访子'],
      setKey:'suwako', dropRate:0.25, unlockStage:95, stoneTier:6 },
    { id:13, name:'旧地狱街道', sub:'灯火通明又吵闹无比的地下街市', safe:false,
      hp:[6e13, 1.2e14], power:[1.5e13, 4e13], tough:[1e13, 2e13],
      monsters:['桶装琪斯美', '织网山女', '嫉妒桥姬', '醉酒鬼族'],
      setKey:'jigoku', dropRate:0.0040, unlockStage:108, stoneTier:6 },
    { id:14, name:'地灵殿', sub:'读心妖怪的洋馆与地下室', safe:false,
      hp:[3e15, 6e15], power:[8e14, 2e15], tough:[5e14, 1e15],
      monsters:['地灵殿宠物', '读心觉', '猫车阿燐', '地底怨灵'],
      setKey:'chireiden', dropRate:0.0035, unlockStage:116, stoneTier:6 },
    { id:15, name:'灼热地狱迹 · 泰坦', sub:'地底核聚变炉心的最深处', safe:false, titan:true,
      hp:[1.5e17, 1.5e17], power:[5e16, 5e16], tough:[3e16, 3e16],
      monsters:['古明地恋'],
      setKey:'koishi', dropRate:0.25, unlockStage:125, stoneTier:7 },
    { id:16, name:'命莲寺境内', sub:'刚开张就被踢门的寺庙前院', safe:false,
      hp:[6e18, 1.2e19], power:[2e17, 4e18], tough:[1.2e17, 2.4e18],
      monsters:['修行僧', '惊吓唐伞', '云山铁拳', '鼠群工兵'],
      setKey:'myouren', dropRate:0.0026, unlockStage:132, stoneTier:7 },
    { id:17, name:'圣辇船甲板', sub:'飞在云海之上的木质巨舰', safe:false,
      hp:[4.5e20, 9e20], power:[1.5e19, 3e20], tough:[1e19, 2e20],
      monsters:['幽灵水手', '念缚灵', '船舵守卫', '引擎室巡查'],
      setKey:'senjin', dropRate:0.0022, unlockStage:140, stoneTier:7 },
    { id:18, name:'魔界 · 法界 · 泰坦', sub:'封印松动后的法界最深处', safe:false, titan:true,
      hp:[3e21, 3e21], power:[1e21, 1e21], tough:[6e20, 6e20],
      monsters:['封兽鵺'],
      setKey:'nue', dropRate:0.25, unlockStage:150, stoneTier:8 },
    { id:19, name:'命莲寺墓地', sub:'钟声与回声交错的墓碑群', safe:false,
      hp:[3e23, 6e23], power:[1e22, 2e23], tough:[6e21, 1.2e23],
      monsters:['山彦回声', '僵尸芳香', '穿墙仙符', '游荡小神灵'],
      setKey:'graveyard', dropRate:0.0018, unlockStage:157, stoneTier:8 },
    { id:20, name:'梦殿大祀庙', sub:'地下千年的金碧殿堂', safe:false,
      hp:[2.4e25, 5e25], power:[8e23, 1.5e25], tough:[5e23, 1e25],
      monsters:['雷云亡灵', '飞盘道士', '石狮机关', '十七条条文'],
      setKey:'mausoleum', dropRate:0.0015, unlockStage:166, stoneTier:8 },
    { id:21, name:'狸猫之森 · 泰坦', sub:'佐渡老狸猫的地盘', safe:false, titan:true,
      hp:[1.5e27, 1.5e27], power:[5e26, 5e26], tough:[3e26, 3e26],
      monsters:['二岩猯藏'],
      setKey:'tanuki', dropRate:0.25, unlockStage:175, stoneTier:9 },
    { id:22, name:'逆转溪流', sub:'水往高处流、鱼往上游摔的怪溪谷', safe:false,
      hp:[4.5e26, 9.0e27], power:[1.5e26, 3.0e27], tough:[1.5e26, 3.0e27],
      monsters:['逆流人鱼', '满月狼影', '湿透的九十九琴', '溪谷辘轳首'],
      setKey:'wakai', dropRate:0.0015, unlockStage:182, stoneTier:9 },
    { id:23, name:'倒悬辉针城', sub:'地板长在天花板上的和风巨城', safe:false,
      hp:[3.5e28, 7.5e29], power:[1.2e28, 2.5e29], tough:[1.2e28, 2.5e29],
      monsters:['茶碗护卫兵', '缝衣针哨兵', '倒挂瓦片妖', '反重力人偶'],
      setKey:'keijou', dropRate:0.0012, unlockStage:191, stoneTier:9 },
    { id:24, name:'和太鼓异空间 · 泰坦', sub:'雷鼓专属的摇滚鼓房，隔 90 分钟开一场', safe:false, titan:true,
      hp:[3.2e30, 3.2e30], power:[8.0e29, 8.0e29], tough:[6.5e29, 6.5e29],
      monsters:['堀川雷鼓'],
      setKey:'raiko', dropRate:0.12, unlockStage:200, stoneTier:10 }
  ];


  /* v0.21.3：第 25~27 号冒险图（绀珠传 / 静海月都 / 三界地狱），接在 24 号泰坦图之后 */
  ZONES.push.apply(ZONES, [
    { id:25, name:'梦境世界', sub:'哆来咪把梦的入口开在了月亮背面', safe:false,
      hp:[7.5e30, 1.5e32], power:[2.5e30, 5.0e31], tough:[2.5e30, 5.0e31],
      monsters:['梦境泡泡', '月兔后勤兵', '噩梦守卫', '梦境管理员'],
      setKey:'dream', dropRate:0.0012, unlockStage:207, stoneTier:10 },
    { id:26, name:'静海·月球都市', sub:'狂气火光与纯白月都交错的静海', safe:false,
      hp:[6.0e32, 1.2e34], power:[2.0e32, 4.0e33], tough:[2.0e32, 4.0e33],
      monsters:['星条旗火精', '月都哨卫', '纯光使者', '静海守门人'],
      setKey:'lunar', dropRate:0.0010, unlockStage:216, stoneTier:10 },
    { id:27, name:'地狱三界月 · 泰坦', sub:'赫卡提亚的三界演出场，每 95 分钟开场', safe:false, titan:true,
      hp:[5.5e34, 5.5e34], power:[1.4e34, 1.4e34], tough:[1.1e34, 1.1e34],
      monsters:['赫卡提亚·拉碧斯拉祖利'],
      setKey:'hecatia', dropRate:0.12, unlockStage:225, stoneTier:11 }
  ]);

  /* v0.22.0：第 28~30 号冒险图（天空璋 / 四季狂乱之森 / 后户之国 / 秘神之门），接在 27 号泰坦图之后 */
  ZONES.push.apply(ZONES, [
    { id:28, name:'四季狂乱之森', sub:'春樱与夏阳、秋枫与冬雪挤在同一片林子里', safe:false,
      hp:[4.5e35, 9.0e36], power:[1.5e35, 3.0e36], tough:[1.5e35, 3.0e36],
      monsters:['暴走樱妖', '盛夏蝶群', '红叶山姥', '雪地地藏'],
      setKey:'seasons', dropRate:0.0010, unlockStage:232, stoneTier:11, stoneTiers:[10, 11] },
    { id:29, name:'后户之国', sub:'漂着无数扇神秘木门的四季异空间', safe:false,
      hp:[3.5e37, 7.5e38], power:[1.2e37, 2.5e38], tough:[1.2e37, 2.5e38],
      monsters:['绿衣舞童', '粉扇童子', '后门守卫', '四季魔力团'],
      setKey:'backdoor', dropRate:0.0009, unlockStage:241, stoneTier:11 },
    { id:30, name:'秘神之门 · 泰坦', sub:'摩多罗隐岐奈的后户至深之门，每 100 分钟开启', safe:false, titan:true,
      hp:[3.2e40, 3.2e40], power:[8.5e39, 8.5e39], tough:[6.8e39, 6.8e39],
      monsters:['摩多罗隐岐奈'],
      setKey:'okina', dropRate:0.12, unlockStage:250, stoneTier:12 }
  ]);

  /* v0.23.0：第 31~33 号冒险图（邪恶难度篇 · 鬼形兽：赛之河原 / 灵长园 / 劲牙组演武场），接在 30 号泰坦图之后
     解锁按「邪恶关卡」判定：unlockEvilStage = 7 / 16 / 25，读 gameState.evil.bestStage（见 js/adventure.js → zoneUnlocked）。
     普通难度下这三张图一律不可进入；unlockStage:250 只作为旧代码（state.js 读档校验等）的兜底普通关号。 */
  ZONES.push.apply(ZONES, [
    { id:31, name:'赛之河原·三途川岸', sub:'亡者垒石过三途的河岸，石头堆到一半总会被踹翻', safe:false,
      hp:[1.8e41, 3.6e42], power:[6.0e40, 1.2e42], tough:[6.0e40, 1.2e42],
      monsters:['河原叠石童', '三途川渡守', '搬石亡魂', '戎璎花'],
      setKey:'sanzu', dropRate:0.0010, unlockStage:250, unlockEvilStage:7, stoneTier:12 },
    { id:32, name:'灵长园·畜生界', sub:'被畜生界生灵占满的灵长园旧址，埴轮比游客还多', safe:false,
      hp:[1.5e43, 3.0e44], power:[5.0e42, 1.0e44], tough:[5.0e42, 1.0e44],
      monsters:['埴轮巡逻兵', '灵长园记者', '畜生界守卫', '吉吊八千慧'],
      setKey:'primate', dropRate:0.0009, unlockStage:250, unlockEvilStage:16, stoneTier:13 },
    { id:33, name:'劲牙组演武场 · 泰坦', sub:'骊驹早鬼的劲牙组演武场，每 105 分钟开一场', safe:false, titan:true,
      hp:[2.5e46, 2.5e46], power:[6.5e45, 6.5e45], tough:[5.2e45, 5.2e45],
      monsters:['骊驹早鬼'],
      setKey:'saki', dropRate:0.12, unlockStage:250, unlockEvilStage:25, stoneTier:14 }
  ]);

  /* v0.26.0：第 34~36 号冒险图（虹龙洞篇：暗黑自由市场 / 虹龙矿道 / 虹龙洞最深矿坑），接在 33 号泰坦图之后
     解锁按邪恶关卡：unlockEvilStage = 32 / 40 / 50；普通难度一律不可进入；unlockStage:250 仅作旧代码兜底。 */
  ZONES.push.apply(ZONES, [
    { id:34, name:'妖怪之山·暗黑自由市场', sub:'山腰洞窟里灯火通明的黑市，能力卡与假货齐飞', safe:false,
      hp:[1.2e48, 2.4e49], power:[4.0e47, 8.0e48], tough:[4.0e47, 8.0e48],
      monsters:['地推广告毛玉', '招财猫推销员', '黑市山童', '紫烟赌徒'],
      setKey:'market', dropRate:0.0009, unlockStage:250, unlockEvilStage:32, stoneTier:14 },
    { id:35, name:'天狗财团·虹龙矿道', sub:'铺着铁轨、霓虹闪烁的天狗财团核心矿道', safe:false,
      hp:[1.0e50, 2.0e51], power:[3.5e49, 7.0e50], tough:[3.5e49, 7.0e50],
      monsters:['武装安保无人机', '天狗矿工', '管狐监工', '虹龙矿车'],
      setKey:'tengu', dropRate:0.0008, unlockStage:250, unlockEvilStage:40, stoneTier:15 },
    { id:36, name:'虹龙洞最深矿坑 · 泰坦', sub:'食龙大蜈蚣姬虫百百世的矿坑，每 110 分钟开一场', safe:false, titan:true,
      hp:[2.0e53, 2.0e53], power:[5.50e52, 5.50e52], tough:[4.40e52, 4.40e52],
      monsters:['姬虫百百世'],
      setKey:'momoyo', dropRate:0.12, unlockStage:250, unlockEvilStage:50, stoneTier:16 }
  ]);

  /* ---- ADV_SKILLS ---- */
  var ADV_SKILLS = [
    { id:'basic',  name:'普通攻击', mult:1.0, cd:1.2,  kind:'dmg',    desc:'1.0x 伤害' },
    { id:'strong', name:'强力弹幕', mult:1.8, cd:3.5,  kind:'dmg',    desc:'1.8x 伤害' },
    { id:'pierce', name:'破防穿刺', mult:1.4, cd:5.0,  kind:'dmg',    pierce:0.8, desc:'1.4x · 无视 80% 韧性' },
    { id:'charge', name:'蓄力',     mult:0,   cd:7.0,  kind:'charge', desc:'下次攻击 ×2' },
    { id:'guard',  name:'结界格挡', mult:0,   cd:6.0,  kind:'guard',  desc:'3 秒减伤 50%' },
    { id:'heal',   name:'灵力回复', mult:0,   cd:8.0,  kind:'heal',   desc:'回复 15% 生命' },
    { id:'final',  name:'终极符卡', mult:3.2, cd:14.0, kind:'dmg',    unlockStage:15, desc:'3.2x 爆发' }
  ];


  /* —— 导出 —— */
  window.GAME_DATA.BOOST_TIERS = BOOST_TIERS;
  window.GAME_DATA.TITANS = TITANS;
  window.GAME_DATA.TITAN_AUTO_KILLS = TITAN_AUTO_KILLS;
  window.GAME_DATA.EQUIP_SLOTS = EQUIP_SLOTS;
  window.GAME_DATA.EQUIP_SETS = EQUIP_SETS;
  window.GAME_DATA.ITEM_MAP = ITEM_MAP;
  window.GAME_DATA.ZONES = ZONES;
  window.GAME_DATA.ADV_SKILLS = ADV_SKILLS;
})();
