/* =========================================================
   幻想乡 NGU —— 静态配置数据（模块化拆分版）
   由原 data.js 原样拆分，内容与拆分前逐字节一致，仅按主题分文件。
   全部挂载在 window.GAME_DATA 上，供后续 js/*.js 读取。
   ========================================================= */
/* ==== data/core.js · 基础常量 / 修行 / 成就 / 商店 / 文案 ==== */
(function(){
  'use strict';
  window.GAME_DATA = window.GAME_DATA || {};

  /* ---- TRAINING_DEFS ---- */
  var TRAINING_DEFS = {
    /* —— 攻击修行（6 阶） —— */
    atk1: { id:'atk1', name:'基础灵弹',     kind:'atk', baseCost:200,    perLevel:1,    requires:null },
    atk2: { id:'atk2', name:'诱导御札',     kind:'atk', baseCost:800,    perLevel:5,    requires:{ id:'atk1', level:100 } },
    atk3: { id:'atk3', name:'阴阳宝玉',     kind:'atk', baseCost:3200,   perLevel:25,   requires:{ id:'atk2', level:500 } },
    atk4: { id:'atk4', name:'博丽二重结界', kind:'atk', baseCost:12800,  perLevel:120,  requires:{ id:'atk3', level:2000 } },
    atk5: { id:'atk5', name:'梦想封印',     kind:'atk', baseCost:50000,  perLevel:600,  requires:{ id:'atk4', level:5000 } },
    atk6: { id:'atk6', name:'梦想天生·破',  kind:'atk', baseCost:200000, perLevel:3000, requires:{ id:'atk5', level:15000 } },

    /* —— 防御修行（6 阶） —— */
    def1: { id:'def1', name:'基础擦弹',         kind:'def', baseCost:200,    perLevel:1,    requires:null },
    def2: { id:'def2', name:'阴阳结界',         kind:'def', baseCost:800,    perLevel:5,    requires:{ id:'def1', level:100 } },
    def3: { id:'def3', name:'退魔护符',         kind:'def', baseCost:3200,   perLevel:25,   requires:{ id:'def2', level:500 } },
    def4: { id:'def4', name:'博丽大结界',       kind:'def', baseCost:12800,  perLevel:120,  requires:{ id:'def3', level:2000 } },
    def5: { id:'def5', name:'梦想天生',         kind:'def', baseCost:50000,  perLevel:600,  requires:{ id:'def4', level:5000 } },
    def6: { id:'def6', name:'飘浮于空中的程度', kind:'def', baseCost:200000, perLevel:3000, requires:{ id:'def5', level:15000 } }
  };


/* ---- ACHIEVEMENTS ---- */
  var ACHIEVEMENTS = [
    { id:'first_blood',  name:'赛钱箱回声',     cond:'击败第 1 关「迷路毛玉」',
      flavor:'博丽神社本年度最大胜利。' },
    { id:'adventure_on', name:'后山捡破烂',     cond:'解锁「幻想乡冒险」',
      flavor:'捡垃圾是幻想乡最稳定的产业。' },
    { id:'first_rebirth',name:'红白穷鬼',       cond:'完成首次异变轮回（重生）',
      flavor:'清空一切，除了贫穷。' },
    { id:'ngu10',        name:'数字在涨！',     cond:'任意 1 条灵力 NGU 达到 Lv.10',
      flavor:'Numbers Going Up，名不虚传。' },
    { id:'magic_on',     name:'加了色素的红茶', cond:'解锁魔力与红雾仪式',
      flavor:'帕秋莉坚称这是红茶，颜色是滤镜调的。' },
    { id:'first_pill',   name:'丹药成瘾',       cond:'首次炼制「猩红灵丹」',
      flavor:'一天一粒，数值更美丽。' },
    { id:'stage10',      name:'红魔馆拆迁办',   cond:'击败第 28 关 · 芙兰朵露·禁忌「莱瓦汀」',
      flavor:'地下室的门是我们拆的，赔不起。' },
    { id:'titan1',       name:'书是我借的',     cond:'首次击败 1 号泰坦「雾雨魔理沙」',
      flavor:'归还日期那栏写着：死了以后。' },
    { id:'lv100',        name:'强迫症入门',     cond:'拥有任意 1 件 Lv.100 装备',
      flavor:'还差 23 件才能安心睡觉。' },
    { id:'graduated',    name:'绿字毕业生',     cond:'拥有 1 件 Lv.100 且力量与韧性灵石全部灌满的装备',
      flavor:'绿字写满的那一刻，你听见了天籁。' },
    { id:'ice_full',     name:'⑨的认可',        cond:'冰精套 4 件全满 Lv.100',
      flavor:'能获得她的认可，说明你也不太聪明。' },
    { id:'fruit5',       name:'冥界园丁',       cond:'累计收获 5 次西行妖果实',
      flavor:'妖梦终于可以少扫一次院子了。' },
    { id:'fruit_tier5',  name:'樱树大丰收',     cond:'将任意 1 种西行妖果实升至 5 阶以上',
      flavor:'等阶越高，收益越像指数函数。' },
    { id:'titan2',       name:'团子终结者',     cond:'首次击败 2 号泰坦「西行寺幽幽子」',
      flavor:'她吃完你的便当，你拿走她的樱枝。' },
    { id:'autokill',     name:'自动化摸鱼',     cond:'解锁任意 1 位泰坦的【自动退治】',
      flavor:'这游戏最伟大的功能是没有你在玩。' },
    { id:'stage20',      name:'蓝屏警告',       cond:'击败第 50 关「八云蓝·超算完全体」',
      flavor:'九尾的算力，终于被你的数值暴力打出了蓝屏。' },
    { id:'rebirth10',    name:'轮回老手',       cond:'累计完成 10 次异变轮回',
      flavor:'你已经开始怀疑时间是不是圆柱体。' },
    { id:'atk100m',      name:'异变破亿',       cond:'主线总攻击力首次突破 1 亿（100M）',
      flavor:'灵梦表示这钱够修一百次神社了。' },
    { id:'time_machine', name:'表针动了',       cond:'首次启动咲夜怀表（怀表流速 Lv.1）',
      flavor:'咲夜：我借你的表，你居然真拿去挂机。' },
    { id:'money_pit5',   name:'一掷百万',       cond:'向博丽赛钱箱单次投入至少 1 亿（100M）赛钱',
      flavor:'灵梦在神社里听见了硬币落下的声音，然后哭了。' },
    { id:'titan3',       name:'双子终结',       cond:'3 号泰坦击杀数达到 2（辉夜与妹红各 1 次）',
      flavor:'一个不死，一个不灭，最后都被你的数值按在地上。' },
    { id:'stage75',      name:'永夜终章',       cond:'击败第 75 关「蓬莱山辉夜·永夜返」',
      flavor:'天亮了。虽然只是从永远亭的角度看天亮。' },
    { id:'faith_on',  name:'第三根紫条',   cond:'击败第 102 关解锁「信仰」（地灵殿篇）',
      flavor:'灵力、魔力、信仰——现在你连香火都要算计。' },
    { id:'first_wish',name:'奇迹施工中',   cond:'完成任意 1 个守矢奇迹的升阶',
      flavor:'守矢神社：感谢这位香客的慷慨（虽然她一分钱没出）。' },
    { id:'hack_ms',   name:'第一次微调',   cond:'将任意 1 条隙间微调升到 Lv.5（触发里程碑）',
      flavor:'八云紫：改一点数值而已，别大惊小怪。' },
    { id:'titan4',    name:'土着终结',     cond:'首次击败 4 号泰坦「泄矢诹访子」',
      flavor:'青蛙帽底下藏着整座山的重量。' },
    { id:'stage100',  name:'风神录终章',   cond:'击败第 100 关 · 神奈子·神明与紫的分红账本',
      flavor:'账本翻到最后一页，钱已经烧进地下了。' },
    { id:'stage125',  name:'地灵殿终章',   cond:'击败第 125 关「灵乌路空·地狱极乐融解」',
      flavor:'地底太阳熄了，账本上又多了一行：宝船，去向不明。' },
    { id:'stage150',  name:'星莲船终章',   cond:'击败第 150 关「圣白莲 & 封兽鵺·星莲船终极法界」',
      flavor:'宝船落地了，账本翻到下一行：一座刚出土的古董大祀庙。' },
    { id:'backup',    name:'未雨绸缪',     cond:'首次导出存档备份（把存档攥在自己手里）',
      flavor:'清缓存、重装系统、换手机——丢档的理由有千百种，而备份只需要点一下。' },
    { id:'stage175',  name:'神灵庙终章',   cond:'击败第 175 关「丰聪耳神子 & 二岩猯藏·大祀庙终极变身阵」',
      flavor:'十七条宪法念完了，账本上写着：下一站，一座倒挂的城。' }
  ];

  /* 每个成就的永久加成 */
  var ACH_BONUS = { expPct:1.5, dropPct:1.0 };

  /* 成就的「揭晓关」（v0.16.0）：到达该关之前，卡片只显示占位文案。
     以前第 1 关就能在成就页读到「击败第 175 关·大祀庙终极变身阵」，
     等于把后面 170 关的地图、泰坦和终盘 Boss 全剧透了。
     值是「这个成就所在的剧情节点」：地图 / 泰坦 / 系统各自的开锁关。 */
  var ACH_REVEAL_AT = {
    first_blood: 1,   first_rebirth: 5,   rebirth10: 5,    backup: 5,
    adventure_on: 10, lv100: 10,
    graduated: 20,    ice_full: 20,
    magic_on: 25,     first_pill: 26,     stage10: 28,
    atk100m: 30,      titan1: 32,         ngu10: 38,
    fruit5: 45,       fruit_tier5: 45,
    titan2: 50,       autokill: 50,       stage20: 50,
    time_machine: 55, money_pit5: 65,
    titan3: 75,       stage75: 75,
    titan4: 95,       stage100: 100,
    faith_on: 102,    first_wish: 104,
    hack_ms: 115,     stage125: 125,
    stage150: 150,    stage175: 175
  };


  /* ---- DEFEAT_TAUNTS ---- */
  var DEFEAT_TAUNTS = [
    '「博丽灵梦战术性撤回神社喝茶。」',
    '「八云紫在隙间里发出了愉悦的笑声。」',
    '「提示：打不过就去挂机，这就是放置游戏的真谛。」',
    '「你的赛钱箱依然空空如也。」',
    '「灵梦：这一定是数值策划的错。」',
    '「魔理沙骑着扫帚路过，笑出了声。」'
  ];


  /* ---- SHOP_ITEMS ---- */
  var SHOP_ITEMS = [
    {
      /* v0.21.1：付丧灵气第 2 槽 · 50,000 EXP（第 178 关后可见） */
      id:'tsukuSlot2', group:'sys', name:'付丧灵气槽 · 二', unit:1, unitLabel:'槽', cost:50000,
      unlockStage:178, maxBought:1,
      fmt:function(v){ return String(v); },
      get:function(){ return tsukuSlots(); },
      apply:function(){ /* 槽位由购买记录派生（见 tsukuSlots），这里不额外写状态 */ }
    },
    {
      /* v0.21.1：付丧灵气第 4 槽 · 250,000 EXP（第 178 关后可见） */
      id:'tsukuSlot4', group:'sys', name:'付丧灵气槽 · 四', unit:1, unitLabel:'槽', cost:250000,
      unlockStage:178, maxBought:1,
      fmt:function(v){ return String(v); },
      get:function(){ return tsukuSlots(); },
      apply:function(){ /* 同上 */ }
    },
    {
      id:'cap', group:'energy', name:'灵力上限', unit:25, unitLabel:'上限 / 次', cost:2,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.energy.cap; },
      apply:function(){ gameState.energy.cap += 25; }
    },
    {
      id:'power', group:'energy', name:'灵力效率', unit:0.2, unitLabel:'效率 / 次', cost:10,
      fmt:function(v){ return v.toFixed(2); },
      get:function(){ return gameState.energy.power; },
      apply:function(){ gameState.energy.power += 0.2; }
    },
    {
      id:'bars', group:'energy', name:'灵力恢复', unit:1, unitLabel:'每秒 / 次', cost:4,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.energy.bars; },
      apply:function(){ gameState.energy.bars += 1; }
    },
    {
      id:'advPower', group:'adv', name:'基础力量', unit:2, unitLabel:'力量 / 次', cost:15,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.adventure.base.power; },
      apply:function(){ gameState.adventure.base.power += 2; }
    },
    {
      id:'advTough', group:'adv', name:'基础韧性', unit:2, unitLabel:'韧性 / 次', cost:15,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.adventure.base.toughness; },
      apply:function(){ gameState.adventure.base.toughness += 2; }
    },
    {
      id:'advHp', group:'adv', name:'基础最大生命', unit:20, unitLabel:'生命 / 次', cost:15,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.adventure.base.maxHp; },
      apply:function(){ gameState.adventure.base.maxHp += 20; }
    },
    {
      id:'mcap', group:'magic', name:'魔力上限', unit:25, unitLabel:'上限 / 次', cost:2,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.magic.cap; },
      apply:function(){ gameState.magic.cap += 25; }
    },
    {
      id:'mpower', group:'magic', name:'魔力效率', unit:0.2, unitLabel:'效率 / 次', cost:10,
      fmt:function(v){ return v.toFixed(2); },
      get:function(){ return gameState.magic.power; },
      apply:function(){ gameState.magic.power += 0.2; }
    },
    {
      id:'mbars', group:'magic', name:'魔力恢复', unit:1, unitLabel:'每秒 / 次', cost:4,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.magic.bars; },
      apply:function(){ gameState.magic.bars += 1; }
    },
    {
      /* 背包格 24 → 64（v0.17.0：24 档 → 40 档）：单价 5 + 已买×3（5 / 8 / 11 … 122，合计 2540 EXP） */
      id:'bagSlot', group:'misc', name:'背包格', unit:1, unitLabel:'格', cost:5,
      maxBought:40, step:3,
      costOf:function(bought){ return Math.floor(5 + bought * 3); },
      fmt:function(v){ return String(v); },
      get:function(){ return bagSize(); },
      apply:function(){
        gameState.inventory.bagSize = Math.min(bagSizeCap(), bagSize() + 1);
        invSigCache = '';
      }
    },
    {
      /* 后期背包扩板 +28 格（第 126 关开放）：单价 1500 + 已买×900（1500 … 25800，合计 382200 EXP） */
      id:'bagSlot2', group:'misc', name:'背包扩板（后期）', unit:1, unitLabel:'格', cost:1500,
      maxBought:28, unlockStage:126,
      costOf:function(bought){ return Math.floor(1500 + bought * 900); },
      fmt:function(v){ return String(v); },
      get:function(){ return bagSize(); },
      apply:function(){
        gameState.inventory.bagSize = Math.min(bagSizeCap(), bagSize() + 1);
        invSigCache = '';
      }
    },
    {
      /* 小神灵挂件槽 2 → 4：限购 2 次，8000 / 40000 EXP（第 153 关后出现） */
      id:'macSlot', group:'sys', name:'小神灵挂件槽', unit:1, unitLabel:'槽', cost:8000, unlockStage:153, single:true,
      maxBought:2, stepCosts:[8000, 40000],
      costOf:function(bought){ return bought <= 0 ? 8000 : 40000; },
      fmt:function(v){ return String(v); },
      get:function(){ return (gameState.expShop.purchased.macSlot | 0); },
      apply:function(){ /* purchased 由商店累加，槽位在 macguffinSlotsMax() 里汇总 */ }
    },
    {
      /* 寻宝队开工槽 2 → 4：限购 2 次，4000 / 20000 EXP（第 128 关后出现） */
      id:'diggerSlot', group:'sys', name:'寻宝队开工槽', unit:1, unitLabel:'槽', cost:4000, unlockStage:128, single:true,
      maxBought:2, stepCosts:[4000, 20000],
      costOf:function(bought){ return bought <= 0 ? 4000 : 20000; },
      fmt:function(v){ return String(v); },
      get:function(){ return (gameState.expShop.purchased.diggerSlot | 0); },
      apply:function(){ /* purchased 由商店自动累加，槽位在 diggerSlotsMax() 里汇总 */ }
    },
    {
      /* 额外饰品槽 1 → 3：限购 2 次，50 / 250 EXP */
      id:'trinketSlot', group:'misc', name:'额外饰品槽', unit:1, unitLabel:'槽', cost:50,
      maxBought:2, stepCosts:[50, 250],
      costOf:function(bought){ return bought <= 0 ? 50 : 250; },
      fmt:function(v){ return String(v); },
      /* v0.21.3：改用 inventory.trinketSlots 本身计数，否则 QP 商店解锁第 4 格后这里会显示成 4 */
      get:function(){ return Math.max(1, Math.min(3, gameState.inventory.trinketSlots | 0)); },
      apply:function(){
        gameState.inventory.trinketSlots = Math.min(3, gameState.inventory.trinketSlots + 1);
        invSigCache = '';
      }
    },
    {
      /* 信仰三项：击败第 102 关（地灵殿篇）后出现在经验商店 */
      id:'fcap', group:'faith', name:'信仰上限', unit:10, unitLabel:'上限 / 次', cost:50, unlockStage:102,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.faith.cap; },
      apply:function(){ gameState.faith.cap += 10; refreshFaithIdle(); }
    },
    {
      id:'fpower', group:'faith', name:'信仰效率', unit:0.1, unitLabel:'效率 / 次', cost:200, unlockStage:102,
      fmt:function(v){ return v.toFixed(2); },
      get:function(){ return gameState.faith.power; },
      apply:function(){ gameState.faith.power += 0.1; }
    },
    {
      id:'fbars', group:'faith', name:'信仰恢复', unit:1, unitLabel:'每秒 / 次', cost:100, unlockStage:102,
      fmt:function(v){ return fmt(v); },
      get:function(){ return gameState.faith.bars; },
      apply:function(){ gameState.faith.bars += 1; }
    },
    {
      /* 土豪系列：原版 NGU 经典——可无限购买，单价按 ×1.12 递增 */
      id:'wealth_atk', group:'special', name:'土豪攻击力加成', unit:10, unitLabel:'主线攻击 / 次', cost:30,
      costOf:function(bought){ return Math.max(30, Math.floor(30 * Math.pow(1.12, bought))); },
      fmt:function(v){ return fmt(v) + '%'; },
      get:function(){ return (gameState.expShop.wealthAtk | 0) * 10; },
      apply:function(){ gameState.expShop.wealthAtk = (gameState.expShop.wealthAtk | 0) + 1; }
    },
    {
      id:'wealth_def', group:'special', name:'土豪防御力加成', unit:10, unitLabel:'主线防御 / 次', cost:30,
      costOf:function(bought){ return Math.max(30, Math.floor(30 * Math.pow(1.12, bought))); },
      fmt:function(v){ return fmt(v) + '%'; },
      get:function(){ return (gameState.expShop.wealthDef | 0) * 10; },
      apply:function(){ gameState.expShop.wealthDef = (gameState.expShop.wealthDef | 0) + 1; }
    },

    /* =========================================================
       v0.20.5 新增 10 件
       —— 全部按 expShop.purchased 的等级实时派生（apply 留空），
          读档不会重复发放，也不往存档里写新的基础属性。
       ========================================================= */
    {
      /* 轮回初始灵力保底：floor(12 × 1.55^L)，满级合计 1,719 EXP */
      id:'rebirthEnergyStart', group:'energy', name:'轮回初始灵力保底',
      unit:1, unitLabel:'级', unlockStage:5, maxBought:10,
      desc:'每级：普通轮回开场 +25 灵力（满级 +250，最多到有效上限的 50%）',
      costOf:function(bought){ return Math.floor(12 * Math.pow(1.55, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('rebirthEnergyStart'); },
      apply:function(){ /* 派生加成：doRebirth 里按等级发放 */ }
    },
    {
      /* 轮回初始魔力保底：floor(35 × 1.58^L)，满级合计 ~5,790 EXP */
      id:'rebirthMagicStart', group:'magic', name:'轮回初始魔力保底',
      unit:1, unitLabel:'级', unlockStage:25, maxBought:10,
      desc:'每级：普通轮回开场 +20 魔力（满级 +200，最多到有效上限的 50%）',
      costOf:function(bought){ return Math.floor(35 * Math.pow(1.58, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('rebirthMagicStart'); },
      apply:function(){}
    },
    {
      /* 冒险基础生命恢复：20 + 2L，100 级合计 11,900 EXP */
      id:'advRegen', group:'adv', name:'冒险基础生命恢复',
      unit:1, unitLabel:'级', unlockStage:10, maxBought:100,
      desc:'每级：基础生命恢复 +0.25 / 秒（满级 +25 / 秒，装备百分比照常再乘）',
      costOf:function(bought){ return 20 + 2 * bought; },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('advRegen'); },
      apply:function(){}
    },
    {
      /* 普通装备寻宝专精：100 × 2^L，10 级合计 102,300 EXP */
      id:'advLootRate', group:'adv', name:'普通装备寻宝专精',
      unit:1, unitLabel:'级', unlockStage:10, maxBought:10,
      desc:'每级：普通冒险装备掉率 +5%（线性叠加，满级 ×1.50，照样吃 100% 封顶）',
      costOf:function(bought){ return 100 * Math.pow(2, bought); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('advLootRate'); },
      apply:function(){}
    },
    {
      /* 赛钱增产：floor(300 × 1.85^L)，8 级合计 ~48,070 EXP */
      id:'moneyIncome', group:'adv', name:'赛钱增产',
      unit:1, unitLabel:'级', unlockStage:55, maxBought:8,
      desc:'每级：怀表每秒赛钱 +8%（满级 ×1.64，怀表没转起来时仍然是 0）',
      costOf:function(bought){ return Math.floor(300 * Math.pow(1.85, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('moneyIncome'); },
      apply:function(){}
    },
    {
      /* 红雾仪式充能：floor(90 × 1.85^L)，8 级合计 ~14,420 EXP */
      id:'bloodRitualSpeed', group:'sys', name:'红雾仪式充能',
      unit:1, unitLabel:'级', unlockStage:25, maxBought:8,
      desc:'每级：仪式充能速度 +5%（满级 ×1.40，单次产出不变）',
      costOf:function(bought){ return Math.floor(90 * Math.pow(1.85, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('bloodRitualSpeed'); },
      apply:function(){}
    },
    {
      /* NGU 修行速度：floor(180 × 1.90^L)，10 级合计 ~122,400 EXP */
      id:'nguTrainSpeed', group:'sys', name:'NGU 修行速度',
      unit:1, unitLabel:'级', unlockStage:38, maxBought:10,
      desc:'每级：灵力 / 魔力 NGU 进度 +4%（满级 ×1.40，不影响怀表流速）',
      costOf:function(bought){ return Math.floor(180 * Math.pow(1.90, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('nguTrainSpeed'); },
      apply:function(){}
    },
    {
      /* 西行妖种子丰收：500 / 1,500 / 4,500，合计 6,500 EXP */
      id:'sakuraSeedYield', group:'sys', name:'西行妖种子丰收',
      unit:1, unitLabel:'级', unlockStage:45, maxBought:3,
      desc:'每级：每次收获额外 +1 颗种子（满级 +3，食用与转种子都吃）',
      costOf:function(bought){ return bought <= 0 ? 500 : (bought === 1 ? 1500 : 4500); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('sakuraSeedYield'); },
      apply:function(){}
    },
    {
      /* 西行妖催熟：floor(300 × 2.2^L)，5 级合计 12,633 EXP */
      id:'sakuraGrowSpeed', group:'sys', name:'西行妖催熟',
      unit:1, unitLabel:'级', unlockStage:45, maxBought:5,
      desc:'每级：生长速度 +4%（满级 ×1.20，成熟耗时缩短约 16.7%）',
      costOf:function(bought){ return Math.floor(300 * Math.pow(2.2, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('sakuraGrowSpeed'); },
      apply:function(){}
    },
    {
      /* 寻宝队设备调校：2,500 / 7,500 / 22,500 / 67,500 / 202,500 */
      id:'diggerEfficiency', group:'sys', name:'寻宝队设备调校',
      unit:1, unitLabel:'级', unlockStage:128, maxBought:5,
      desc:'每级：有效运行等级 +2%，单台最多 +2 级（原有效 20 级时满级变 22 级）',
      stepCosts:[2500, 7500, 22500, 67500, 202500],
      costOf:function(bought){
        var a = [2500, 7500, 22500, 67500, 202500];
        return a[Math.max(0, Math.min(a.length - 1, bought | 0))];
      },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('diggerEfficiency'); },
      apply:function(){}
    },
    {
      /* 四季卡牌凝聚加速（第 228 关解锁）：floor(400 × 2.0^L)，10 级合计 409,200 EXP
         配合装备 / misc9 的卡速词条，缩短四季卡牌凝聚间隔 */
      id:'cardSpeed', group:'sys', name:'四季卡牌凝聚加速',
      unit:1, unitLabel:'级', unlockStage:228, maxBought:10,
      desc:'每级：四季卡牌凝聚速度 +3%（满级 ×1.30，与装备 / misc9 卡速乘算）',
      costOf:function(bought){ return Math.floor(400 * Math.pow(2.0, bought)); },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return shopLevel('cardSpeed'); },
      apply:function(){}
    },
    {
      /* v0.22.1：四季卡组扩容（第 228 关解锁）：每买 1 次 +2 卡槽，12 → 18
         价格阶梯：60,000 / 180,000 / 600,000 EXP，3 次合计 840,000 EXP
         AP 圈钱小店 card_slot_a 再 +2、QP 商店 qp_card_slot 再 +4，合计最高 24 张 */
      id:'cardSlot', group:'sys', name:'四季卡组扩容',
      unit:2, unitLabel:'张', unlockStage:228, maxBought:3,
      desc:'每次：四季卡组暂存栏 +2 张卡槽（12 → 18；再配合圈钱小店「四季卡组扩容 · 三」与 QP 商店「四季卡组扩容」最高扩到 24 张）',
      stepCosts:[60000, 180000, 600000],
      costOf:function(bought){
        var a = [60000, 180000, 600000];
        return a[Math.max(0, Math.min(a.length - 1, bought | 0))];
      },
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){ return (typeof cardCapacity === 'function') ? cardCapacity() : 12; },
      apply:function(){ /* 派生：卡槽容量由 cardCapacity() 按购买次数实时汇总 */ }
    },
    {
      /* v0.22.1：四季魔尘增产（第 228 关解锁）：每级 +0.5 魔尘 / 分钟，1 → 3
         价格阶梯：30,000 / 80,000 / 200,000 / 500,000 EXP，4 级合计 810,000 EXP */
      id:'mayoRate', group:'sys', name:'四季魔尘增产',
      unit:0.5, unitLabel:'魔尘 / 分钟', unlockStage:228, maxBought:4,
      desc:'每级：四季魔尘基础产出 +0.5 / 分钟（1 → 3 / 分钟，满级后与 QP 商店「四季魔尘增产」乘算）',
      stepCosts:[30000, 80000, 200000, 500000],
      costOf:function(bought){
        var a = [30000, 80000, 200000, 500000];
        return a[Math.max(0, Math.min(a.length - 1, bought | 0))];
      },
      fmt:function(v){ return String(Math.round((Number(v) || 0) * 100) / 100); },
      get:function(){ return 1 + 0.5 * ((typeof shopLevel === 'function') ? shopLevel('mayoRate') : 0); },
      apply:function(){ /* 派生：cardDustPerMin() 读取 shopLevel('mayoRate') */ }
    },
    {
      /* v0.22.1：换装预设 · 四（初始 3 套，EXP 商店 +1、圈钱小店 loadout_slot_a +1，上限 5 套） */
      id:'loadoutSlot', group:'sys', name:'换装预设 · 四',
      unit:1, unitLabel:'套', cost:50000, maxBought:1,
      desc:'解锁第 4 套换装预设（圈钱小店可再解锁第 5 套，合计最多 5 套）',
      fmt:function(v){ return String(Math.max(0, v | 0)); },
      get:function(){
        if (typeof loadoutSlotCount === 'function') return loadoutSlotCount();
        var expLv = (typeof shopLevel === 'function') ? shopLevel('loadoutSlot') : 0;
        var apLv = (typeof selloutBought === 'function') ? selloutBought('loadout_slot_a') : 0;
        return Math.min(5, 3 + expLv + apLv);
      },
      apply:function(){ /* 派生：换装预设数量由 loadoutSlotCount() 按购买记录汇总 */ }
    }
  ];


  /* ---- SELLOUT_PERKS（八云紫的圈钱小店 · AP 永久特权） ---- */
  var SELLOUT_PERKS = [
    {
      /* v0.21.1：付丧灵气第 3 槽 */
      /* v0.21.3：4500 AP 明显超出同期其它权益，按新稿下调到 450 AP */
      id:'tsuku_slot_a', group:'adventure', unlockStage:178, name:'付丧灵气槽 · 三', cost:450, limit:1, tag:'灵气',
      desc:'付丧灵气激活槽 +1（第二个 AP 槽是「付丧灵气槽 · 六」）。',
      flavor:'八云紫：灵气这种东西，多开一扇窗就多一股风，风也是要收过路费的。'
    },
    {
      /* v0.21.1：付丧灵气第 6 槽 */
      /* v0.21.3：12000 → 900 AP */
      id:'tsuku_slot_b', group:'adventure', unlockStage:178, name:'付丧灵气槽 · 六', cost:900, limit:1, tag:'灵气',
      desc:'付丧灵气激活槽 +1，六槽全开的最后一格。',
      flavor:'八云紫：最后一格最贵，因为它凑齐的时候你会笑出来。'
    },
    {
      /* v0.22.1：换装预设第 5 套（初始 3 套，经验商店 loadoutSlot +1，这里 +1，上限 5 套） */
      id:'loadout_slot_a', group:'adventure', name:'换装预设 · 五', cost:600, limit:1, tag:'预设',
      desc:'换装预设 +1 套（第 5 套；配合经验商店「换装预设 · 四」最多 5 套）',
      flavor:'八云紫：衣服多备几套总没错，反正占的是隙间，不是我的地方。'
    },
    {
      /* v0.22.1：四季卡组扩容 · 三（第 228 关解锁，卡槽 +2，12 → 24 的 AP 来源） */
      id:'card_slot_a', group:'adventure', unlockStage:228, name:'四季卡组扩容 · 三', cost:1500, limit:1, tag:'卡牌',
      desc:'四季卡组暂存栏 +2 张卡槽（经验商店、QP 商店各有扩容，三处合计最高 24 张）',
      flavor:'八云紫：卡牌多了总得有个地方堆，隙间出租，按格收费。'
    },
    {
      id:'greed', group:'adventure', name:'灵梦的贪婪之心', cost:250, limit:1, tag:'掉率',
      desc:'全局冒险装备掉率永久 ×1.5（乘算，和词条、奇物志相乘叠加）',
      flavor:'灵梦：反正钱最后都会进赛钱箱，那不如先进我口袋。'
    },
    {
      id:'notes', group:'adventure', name:'帕秋莉的速成笔记', cost:300, limit:1, tag:'EXP',
      desc:'全局 EXP 获取永久 ×1.5（乘算，压在现有所有 EXP 加成之上）',
      flavor:'帕秋莉：抄一百遍就会了。至于抄的时候会不会喘，那是另一回事。'
    },
    {
      id:'macguffin_slot', group:'adventure', unlockStage:153, name:'小神灵供奉香炉', cost:280, limit:1, tag:'挂件',
      desc:'小神灵挂件槽位 +1（三路合计最多 6 槽）',
      flavor:'神子：欲望本身并不肮脏，肯为它点一炷香就行。'
    },
    {
      id:'digger_slot', group:'adventure', unlockStage:128, name:'娜兹玲的工头执照', cost:260, limit:1, tag:'寻宝',
      desc:'娜兹玲寻宝队同时开工槽位 +1（三路合计最多 6 槽）',
      flavor:'娜兹玲：有执照的老鼠才能当包工头，人类也一样。'
    },
    {
      id:'pocket', group:'resource', name:'八云紫的隙间口袋', cost:150, limit:2, tag:'背包',
      desc:'每次立即 +4 格背包容量（可买 2 次，全解锁后背包上限 116 格）',
      flavor:'八云紫：口袋里的空间和你的存款一样，看着空，其实很深。'
    },
    {
      id:'chip', group:'resource', name:'永远满速的修行芯片', cost:200, limit:1, tag:'修行',
      desc:'所有基础修行能耗永久 ×0.5（直接乘在能耗系数 capReduction 上）',
      flavor:'芯片上刻着一行小字：不要问原理，问就是量子。'
    },
    {
      id:'heart', group:'misc', name:'红色之心', cost:400, limit:1, tag:'饰品',
      desc:'立刻发放到背包的专属红色饰品（可合并、可用灵石强化）；升满 Lv.100 后永久激活「红雾产出 +30%」',
      flavor:'八云紫：这颗心原本标价 ¥648，现在只要 400 AP，划算吧？'
    },
    {
      id:'moriya_badge', group:'resource', name:'守矢神社赞助徽章', cost:350, limit:1, tag:'信仰',
      desc:'信仰恢复与上限永久 ×1.3，且守矢奇迹研发速度永久 +20%',
      flavor:'早苗：感谢您的赞助！这是收据……啊，收据用完了，下次补给您。'
    },
    {
      /* —— 便捷功能（QoL）分组 —— */
      id:'qol_batch', group:'qol', name:'间隙批量整理', cost:180, limit:1, tag:'便捷',
      desc:'物品栏解锁「一键全部合并」与「一键注入灵石」两个按钮，一次清掉一整包同名装备与灵石',
      flavor:'八云紫：整理这种事，交给隙间就好。反正你也记不清背包里有什么。'
    },
    {
      id:'inspect', group:'qol', name:'八云家的透视镜', cost:160, limit:1, tag:'便捷',
      desc:'背包装备悬停时，浮窗底部会列出与当前已穿戴同部位的属性差值（绿升红降）',
      flavor:'八云紫：看得见差距，才知道该刷哪张图。'
    },
    {
      id:'sakura_auto', group:'qol', name:'西行妖自动园丁', cost:200, limit:1, tag:'便捷',
      desc:'西行妖每颗果实可各自记住「直接吃掉 / 换取 3 倍种子」预设，页面顶部还会多一个「一键收割全部成熟果实」',
      flavor:'八云紫：园丁是要发工资的，所以这位是免费版本。'
    },
    {
      id:'blood_fill', group:'qol', name:'红雾一键献祭', cost:170, limit:1, tag:'便捷',
      desc:'血魔法页新增「一键分配最深仪式」：把闲置魔力全部灌进当前能维持的最深层仪式',
      flavor:'八云紫：反正你也不记得哪一层最划算。'
    },
    {
      id:'time_split', group:'qol', name:'咲夜的时间均分', cost:160, limit:1, tag:'便捷',
      desc:'咲夜怀表页新增「一键 1:1 均分」：把时间机器的速度投入与倍率投入调成相等',
      flavor:'咲夜：时间要平分，加班也要平分。'
    },
    {
      id:'ngu_target', group:'qol', name:'NGU 智能挂机芯片', cost:220, limit:1, tag:'便捷',
      desc:'每条 NGU 多一个「目标等级」输入框：达标后自动停投，把资源顺流给下一条还没达标的',
      flavor:'八云紫：芯片会自己算，你只要负责挂机。'
    },
    {
      id:'hack_milestone', group:'qol', name:'河童黑客脚本', cost:240, limit:1, tag:'便捷',
      desc:'隙间微调页新增「跑到下一里程碑」开关：某条微调顶到下一个里程碑就自动停手，把信仰挪给还没到的那条',
      flavor:'荷取：脚本免费送的，出问题别找我。'
    }
  ];


  /* ---- SELLOUT_GROUPS：圈钱小店分类（v0.20.3，顺序即页面顺序） ---- */
  var SELLOUT_GROUPS = [
    { id:'adventure', name:'冒险与掉落', sub:'掉率 / EXP / 槽位',            cls:'ap-g-adventure' },
    { id:'resource',  name:'资源与修行', sub:'上限 / 效率 / 修行 / 背包',     cls:'ap-g-resource' },
    { id:'qol',       name:'便捷功能',   sub:'纯手感升级，不影响数值平衡',     cls:'ap-g-qol' },
    { id:'misc',      name:'消耗品与整活', sub:'一次性道具 / 彩蛋',            cls:'ap-g-misc' }
  ];

  /* ---- HELP_TEXTS：各面板右上角 [?] 的实战口诀（不照抄 .ngu-note） ---- */
  var HELP_TEXTS = {
    training: { t: '基础修行 · 怎么玩', b: [
      '灵力分进去就每秒自动涨；「上限」能一口气调到单 tick 满速不浪费；每 0.1 秒 1 级就是硬上限，再投不会更快，点「攻防同步」会一起操作同阶防御，省得手酸。',
      '「全项拉满」+「自动推进」是懒人神器：挂稳当前项后开着自动推进，灵力会按瀑布流自动往后分流。',
      '修行等级轮回后会清空，但修过的条目会永久减耗——下一轮从头练会越来越快，别怕重生。'
    ] },
    incursion: { t: '异变推图 · 怎么玩', b: [
      '首杀给 EXP、AP 与永久解锁：看到某关「首杀 +EXP」，哪怕回去挂一分钟也要把它啃下来。',
      '推不动别硬刮：卡墙往往说明该去「异变轮回」结算一次倍率，或者去冒险刷件新衣服。',
      '邪恶难度共 50 关（《鬼形兽篇》1～25 +《虹龙洞篇》26～50）：邪恶第 30 关解锁能力卡黑市，第 32 / 40 / 50 关依次开放 Zone 34 妖怪之山·暗黑自由市场 / Zone 35 天狗财团·虹龙矿道 / Zone 36 虹龙洞最深矿坑，第 50 关解锁 12 号泰坦姬虫百百世。',
      '「核爆」专治重生后跑图慢：倍率够碾压时点一下，一路瞬秒推到推不动为止。'
    ] },
    rebirth: { t: '异变轮回 · 怎么玩', b: [
      '会重置：基础修行等级、当前关卡、本轮红雾、怀表等级与赛钱。',
      '永久保留：EXP 与经验商店、装备与图鉴、NGU 等级、挑战完成数、AP、红雾科技树、西行妖种子与果实等阶。',
      '别 30 秒就急着轮回：时间越长，轮回增长通常越高。以本轮预览为准，可把「增长 ×1.25」当作前期参考；轮回前看底部未收割提醒（灵丹 / 泰坦 / 果实）。'
    ] },
    challenge: { t: '东方挑战模式 · 怎么玩', b: [
      '进挑战会把异变倍率压回 ×1.00 并重开一轮，等于临时开个硬核小号；打完或放弃就原样还你。',
      '挑战内可以随时「轮內重生」把临时 Number 滚起来，走的是挑战专属加速曲线：1.5 分钟起涨，第 15~21 关挂 5 分钟约 ×2.7~3.0、挂 10 分钟约 ×5.3~5.9，20 分钟封顶约 ×9~10。挑战里滚出来的倍率不带出，结束一律恢复开战前的永久 Number。',
      '先做容易的 1 次：第 42 关解锁后先试前几档，永久加成跨轮回永远有效。',
      '挑准时机：限时类挑战等节奏熟练后再冲，没把握随时「放弃挑战」无损退回。'
    ] },
    expShop: { t: '花费经验 · 怎么玩', b: [
      '灵力前期配比：先把「灵力恢复」点到 30～60 秒能回满一整管，其余 EXP 按约 1 : 1 点「灵力上限」和「灵力效率」最稳。',
      '魔力（25 关）与信仰（102 关）的页签会在系统解锁后亮起，别一开始就把以后要攒的 EXP 全花在面板上。',
      '「背包格」「饰品槽」属于高性价比功能项，凑够 EXP 优先拿下很舒服。'
    ] },
    adventure: { t: '幻想乡冒险 · 怎么玩', b: [
      '快没血了回 0 号安全区：点 ‹ 切回「博丽神社境内」回血极快，勾上「挂机模式 + 满血自动返图」就能真正脱手刷装。',
      '对照「推荐无伤韧性」再换图：没达到推荐值硬挂只会反复暴毙浪费时间。',
      '快捷键：数字键 1~7 放技能、Q 切挂机、←/→ 切图；泰坦冷却好且面板达标后勾「自动退治」躺赢拿 AP。'
    ] },
    inventory: { t: '物品栏 · 怎么玩', b: [
      '同名装备合并到 Lv.100 才算毕业：整套全满会在「套装图鉴」点亮永久全局加成，别刚拿到低级重复件就丢。',
      '灵石优先喂给常用主力：强化进度跟装备绑定，建议开启「自动合并」与「自动注入」。',
      '快捷键：鼠标悬停装备按 D 合并 / A 注灵石 / L 锁定；「推图攻防 / 刷宝掉率 / 挂机速度」三套换装预设可一键切换（经验商店 / 圈钱小店还能各扩 1 套，最多 5 套）。'
    ] },
    ngu: { t: '幻想乡 NGU · 怎么玩', b: [
      'NGU 等级永久保留，绝不随轮回清零：前期涨得慢很正常，挂前 10～30 级换来的掉率/冒险/EXP 加成就开始滚雪球。',
      '越往后单级收益越平缓，多条均衡拉高比死磕单条划算得多。',
      '第 50 关还会开「魔力 NGU」页签：重生后用「闲置均分」把闲置灵/魔力全泡进去，别让资源条发呆。'
    ] },
    blood: { t: '红雾仪式 · 怎么玩', b: [
      '轮回会清除本轮血月与红雾寻宝加成。红雾存量通常清空，研究节流术后可保留一部分，最多 25%——快重生前先把用不掉的红雾花干净。',
      '两类用法别搞混：「血月增幅 / 红雾寻宝」只保本轮；「猩红灵丹」与下方「红雾科技树」永久保留，中后期优先吃灵丹。',
      '每个仪式的单次所需进度是固定的：点一次「上限」就能稳定保持每 0.1 秒完成 1 次，继续加点还会更快；攒够累计红雾会开放高阶仪式——单次更贵，但单位魔力产出的红雾更多，别在最低阶死点。'
    ] },
    sakura: { t: '西行妖 · 怎么玩', b: [
      '激活的果实离线也照长，且永久不清：每到 1 阶就能收，但放得越久、等阶越高收益涨得越夸张。',
      '吃果实 vs 转种子：缺战力/EXP/红雾就「食用」（也送少量种子）；长远看要把满阶果转成 3 倍种子去永久升阶。',
      '击败第 104 关和 4 号泰坦后，可在守矢奇迹研究「冥界自动园丁」。研究完成后，即可设置满阶自动食用或转种子。'
    ] },
    money: { t: '怀表与赛钱 · 怎么玩', b: [
      '先用怀表印钱再进赛钱箱：左侧灌灵力提流速、右侧灌魔力提倍率（都吃 NGU 速度），怀表等级与赛钱随重生清零。',
      '赛钱箱基础冷却 60 分钟，快速赛钱奇迹可缩短冷却（每级 -5 分钟）。冷却跨重生保留、离线也会推进——一定要趁本轮攒够高档位时先投再轮回，否则钱白印。',
      '高档位能抽出「八云紫的空白存单」和大量永久奖励，别刚凑到 1 万就乱投。'
    ] },
    pit: { t: '博丽赛钱箱 · 怎么玩', b: [
      '一次性把当前全部赛钱投进去，金额越高档位越高、奖池越肥；基础冷却 60 分钟（快速赛钱奇迹可缩短），跨重生保留。',
      '投完再去点异变轮回：赛钱本身会被轮回清零，投进箱子的奖励才是永久的。'
    ] },
    wish: { t: '信仰与奇迹 · 怎么玩', b: [
      '守矢奇迹靠三资源乘积提速：灵力^0.18 × 魔力^0.18 × 信仰^0.28，三池同投再 ×1.5——只堆灵魔效率极低，信仰才是主引擎。',
      '隙间微调只吃信仰：每 5 级（经验萃取每 10 级）触发一次里程碑乘法暴涨。',
      '邪恶第 15 关解锁「邪恶微调」（6 项，2000 级上限，每 100 级里程碑 ×1.25，可由邪恶奇迹缩到 75 级）：仅在邪恶难度可投信仰，但等级 / 进度 / 倍率永久保留且普通与邪恶双向生效；邪恶第 18 关解锁「邪恶奇迹」（10 项，公式改为 E^0.14 × M^0.14 × R3^0.24，与普通奇迹共享槽位，第 4 槽靠「第四奇迹神龛」解锁）。',
      '奇迹与微调的等级、进度全部永久保留，轮回只把投进去的资源退回池子。'
    ] },
    sellout: { t: '圈钱小店（AP） · 怎么玩', b: [
      '真·一分钱不花：AP 靠每日御神签、主线历史首杀（+5）、泰坦击杀（按目标 10～35 AP）和「假装充值」彩蛋白嫖。',
      '优先级推荐：「贪婪之心（掉率 ×1.5）」与「速成笔记（EXP ×1.5）」是永久独立乘区，性价比最高。',
      '连签能叠满签到加成，路过记得顺手点一下。'
    ] },
    achievements: { t: '成就与统计 · 怎么玩', b: [
      '成就不只是好看：每解锁 1 个，永久 EXP +1.5% 且冒险掉率 +1.0%，重生不清零。',
      '这里保留的是旧版 31 项历史成就；v0.25.0 新增的「幻想乡成就奖杯墙」在左侧「成就奖杯」页签（36 项 / 60 点 / 2,070 AP / 更强的三项全局被动），两套成就与奖励互不影响、旧档进度自动迁移保留。',
      '「全局统计」里有一张全乘区总览表：疑惑「攻击/EXP 怎么突然暴涨」或「还缺哪块乘区」时来这里一眼看穿。'
    ] },
    macguffins: { t: '小神灵挂件 · 怎么玩', b: [
      '8 种颜色的小神灵各管一项加成：赤=攻防、青=灵力、翠=魔力、紫=信仰、金=赛钱与寻宝队、白=冒险、橙=各种速度、虹=EXP 与掉率。',
      '只有装进槽位的才会把「本轮等级」算进倍率；没装进去的只吃永久等级。槽位初始 2 个：经验商店 +2、圈钱小店 +1、守矢奇迹 +1，最多 6 槽。',
      '本轮时长 ≥ 30 分钟再重生，已装备的小神灵会把本轮等级按 50% 固化进永久（misc6 毕业再 +10%）；不到 30 分钟不固化，专治秒重生刷等级。'
    ] },
    diggers: { t: '娜兹玲寻宝队 · 怎么玩', b: [
      '每台寻宝机有两种等级：先用赛钱「升级上限」，再把「运行等级」开起来；运行等级才是真正吃钱换属性的那一档。',
      '运行等级每 +1 级，每秒消耗 ×3.4——所以先用「一键匹配可持续上限」，让总消耗贴着每秒赛钱的 95%，别把自己烧干。',
      '赛钱不足时寻宝队暂停。轮回或进入挑战时暂停开工，保留机器升级上限和已解锁槽位。开工槽初始 2 个：经验商店 +2、圈钱小店 +1、守矢奇迹 +1，最多 6 槽。'
    ] },
    info: { t: '游戏信息 · 怎么玩', b: [
      '这里是总枢纽：作者的话、成就、杂项统计、设置与存档、玩法说明、异变日志、数值明细、特别鸣谢全在这一页。',
      '搞不清数值从哪来时点「数值明细」，它会按基础 / 装备 / NGU / 成就 / 西行妖 / 红雾 / 挑战 / 奇迹 / 微调 / 特殊 / 寻宝队逐项拆给你看。',
      '想回头看剧情点「异变日志」，已经打赢的关卡文案都存档在这里；设置与存档也在左边第三项。'
    ] },
    trophies: { t: '幻想乡成就奖杯墙 · 怎么玩', b: [
      '36 项成就分 6 大类（推图历程 / 轮回与修行 / 装备与泰坦 / 系统大师 / 邪恶征途 / 幻想乡彩蛋），每类 6 项；铜 1 点 +25 AP、银 2 点 +60 AP、金 3 点 +150 AP，合计 60 点、2,070 一次性 AP。',
      '每 1 成就点永久提供（普通 / 邪恶全难度生效）：主线与冒险全攻防 +2.0%、全局 EXP +1.5%、装备掉落率 +1.0%——60 点满分别为 ×2.20 / ×1.90 / ×1.60。',
      '达成即自动点亮并立刻补发 AP，右上角滑出 3.5 秒金色横幅；老存档首次载入会自动扫描历史数据追溯点亮，不用重打一遍。',
      '顶部可按 6 大分类筛选；6 项彩蛋为事件型（手动保存/导出、点绿色 [该怎么做?] 按钮、背包垃圾桶销毁、一键换装、单次离线 ≥1 小时、做出 100% 发光料理），旧档无法追溯的事件需重新触发一次（旧档已保存过换装预设 / 首次导出奖励等可自动推断）。'
    ] },
    market: { t: '能力卡黑市 · 怎么玩', b: [
      '邪恶难度历史击败第 30 关后开放（普通 / 邪恶双难度均可访问与配卡）；虹龙币（MC）、已买断卡牌、卡牌等级与卡槽在轮回 / 切换难度时 100% 永久保留。',
      'MC 来源：① 摊位挂机分红 = 1 + floor(max(0, 邪恶最高关 - 29) × 0.4) MC / 分钟（受装备、能力卡与 evil_misc2「彩虹市场永久股东」加成，离线按 Date.now 追赶）；② 邪恶第 30～50 关历史首杀一次性 50 + (关号 - 30) × 5 MC；③ 每次击败 11 号泰坦骊驹早鬼 +40 MC、12 号泰坦姬虫百百世 +100 MC。',
      '初始 3 个卡槽；可花 800 MC 扩第 4 槽、3,500 MC 扩第 5 槽。每张卡先花买断价解锁 Lv.1，再花 floor(买断价 × 1.65^当前等级) 强化到 Lv.10；只有已装备（激活）的卡才提供主动效果，最多同时激活 = 当前卡槽数。',
      '图鉴收藏被动（无需装备）：每买断 1 张卡，主线与冒险全攻防永久 +10%（10 张全买断 = 常驻 ×2.0）。',
      '无装挑战（装备失效）期间，能力卡主动效果、图鉴收藏被动与黑市套装加成一并失效；断网修行下 NGU 速度类卡效果随 NGU 一起锁 1；其他情况全难度双向永久生效。'
    ] },
    settings: { t: '设置与存档 · 怎么玩', b: [
      '默认每 10 秒自动存进浏览器 localStorage，但清理浏览器缓存会丢档。',
      '养成定期导出 Base64 备份的习惯：改版或换设备前点「导出并复制」存到记事本最稳。',
      '导入新档前，系统会自动把当前旧档备份到浏览器备用槽。'
    ] }
  };

  /* —— 导出 —— */
  window.GAME_DATA.TRAINING_DEFS = TRAINING_DEFS;
  window.GAME_DATA.ACHIEVEMENTS = ACHIEVEMENTS;
  /* v0.25.0：旧 31 项成就原样保留在 LEGACY_ACHIEVEMENTS；
     GAME_DATA.ACHIEVEMENTS 稍后由 data/systems.js 覆盖为新的 36 项「幻想乡成就奖杯墙」 */
  window.GAME_DATA.LEGACY_ACHIEVEMENTS = ACHIEVEMENTS;
  window.GAME_DATA.ACH_BONUS = ACH_BONUS;
  window.GAME_DATA.ACH_REVEAL_AT = ACH_REVEAL_AT;
  window.GAME_DATA.DEFEAT_TAUNTS = DEFEAT_TAUNTS;
  window.GAME_DATA.SHOP_ITEMS = SHOP_ITEMS;
  window.GAME_DATA.SELLOUT_PERKS = SELLOUT_PERKS;
  window.GAME_DATA.SELLOUT_GROUPS = SELLOUT_GROUPS;
  window.GAME_DATA.HELP_TEXTS = HELP_TEXTS;
})();
