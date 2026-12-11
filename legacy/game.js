/* =========================================================
   幻想乡 NGU —— 游戏逻辑与界面渲染
   依赖同目录的 data.js（window.GAME_DATA）先加载
   ========================================================= */
var GAME_DATA = window.GAME_DATA;
var TRAINING_DEFS = GAME_DATA.TRAINING_DEFS;
var NGU_DEFS      = GAME_DATA.NGU_DEFS;
var TITANS        = GAME_DATA.TITANS;
var BLOOD_RITUALS = GAME_DATA.BLOOD_RITUALS;
var BLOOD_PERKS   = GAME_DATA.BLOOD_PERKS;
var BOSSES        = GAME_DATA.BOSSES;
var DEFEAT_TAUNTS = GAME_DATA.DEFEAT_TAUNTS;
var SHOP_ITEMS    = GAME_DATA.SHOP_ITEMS;
var SELLOUT_PERKS = GAME_DATA.SELLOUT_PERKS;
var WISH_DEFS    = GAME_DATA.WISH_DEFS;
var HACK_DEFS    = GAME_DATA.HACK_DEFS;
var EQUIP_SLOTS   = GAME_DATA.EQUIP_SLOTS;
var EQUIP_SETS    = GAME_DATA.EQUIP_SETS;
var ITEM_MAP      = GAME_DATA.ITEM_MAP;
var ZONES         = GAME_DATA.ZONES;
var ADV_SKILLS    = GAME_DATA.ADV_SKILLS;
var HELP_TEXTS    = GAME_DATA.HELP_TEXTS;
var NGU_MAGIC_DEFS = GAME_DATA.NGU_MAGIC_DEFS;
var BOOST_TIERS    = GAME_DATA.BOOST_TIERS;
var SAKURA_FRUITS  = GAME_DATA.SAKURA_FRUITS;
var SAKURA_GROWTH  = GAME_DATA.SAKURA_GROWTH;
var SAKURA_MAX_TIER = GAME_DATA.SAKURA_MAX_TIER;
var ACHIEVEMENTS  = GAME_DATA.ACHIEVEMENTS;
var ACH_BONUS     = GAME_DATA.ACH_BONUS;
var CHALLENGES    = GAME_DATA.CHALLENGES;
var VOLUMES       = GAME_DATA.VOLUMES;

/* =========================================================
   幻想乡 NGU —— 第一轮
   基础框架 + 灵力系统 + 基础修行 + 存档
   主循环固定 100ms（10 TPS），deltaTime 由 Date.now() 计算
   ========================================================= */

/* ---------------------------------------------------------
   1. 常量与静态定义
   --------------------------------------------------------- */

var VERSION = 4;
var SAVE_KEY = 'gensokyo-ngu.save.v1';
var BACKUP_KEY = 'gensokyo-ngu.save.backup.v1';
var TICK_MS = 100;      // 主循环固定 100ms
var MAX_DT = 1;         // 单帧最大补偿秒数，防止切后台回来瞬间暴走
var AUTOSAVE_SEC = 10;  // 自动保存间隔

var COMBAT_INTERVAL = 0.5;   // 战斗中每 0.5 秒互攻一次
var HP_REGEN_RATE = 0.2;     // 非战斗状态每秒恢复最大血量的 20%
var REBIRTH_UNLOCK_STAGE = 5;// 历史击败第 5 关后永久解锁异变轮回

var STEP_MODES = ['1', '10', '25%', '50%', 'MAX'];


var ATK_IDS = ['atk1', 'atk2', 'atk3', 'atk4', 'atk5', 'atk6'];
var DEF_IDS = ['def1', 'def2', 'def3', 'def4', 'def5', 'def6'];
var ALL_IDS = ATK_IDS.concat(DEF_IDS);

/* ---------------------------------------------------------
   永久 NGU：消耗灵力挂机，重生不清空等级
   --------------------------------------------------------- */



var BLOOD_PILL_CD = 10 * 60;   // 猩红灵丹冷却（秒）

/* ---- 掉率常量（本轮收紧） ---- */
var BOSS_DROP_MULT    = 1.5;    // 区域头目装备掉率倍率
var STONE_DROP_NORMAL = 0.10;   // 普通小怪强化石掉率
var STONE_DROP_BOSS   = 0.25;   // 区域头目强化石掉率

/* 图鉴「幻想乡奇物志」全满（8 件散件全 Lv.100）的永久奖励 */
var MISC_SET_DROP = 20;         // 全局掉率 +20%
var MISC_SET_NGU  = 15;         // 全 NGU 速度 +15%
var MISC_SET_EXP  = 300;        // 一次性 300 EXP

/* 背包容量 / 装备槽（放在 defaultState 之前，避免初始化顺序问题） */
var BAG_MIN     = 16;   // 新档初始背包格（4×4）
var BAG_MAX     = 40;   // 最高 40 格（8×5）
var TRINKET_MAX = 3;    // 饰品槽上限
var BAG_ARRAY_MAX = 48; // 背包内部数组长度：40（经验商店）+ 8（隙间口袋）

/* 圈钱小店（AP / Arbitrary Points）——全部白嫖，不接任何支付 */
var AP_BOSS_FIRST = 5;   // 每关历史首杀
var AP_TITAN      = 10;  // 每次击败泰坦
var AP_FAKE_PAY   = 100; // 「假装充值」彩蛋
var AP_SPIN_MIN   = 30;  // 抽签 AP 下限
var AP_SPIN_MAX   = 120; // 抽签 AP 上限

/* 第三资源：信仰（第 102 关解锁，《地灵殿篇》前期） */
var FAITH_UNLOCK_STAGE = 102;
var WISH_UNLOCK_STAGE  = 104;
var HACK_UNLOCK_STAGE  = 115;
/* 装备槽的固定 id 顺序：头 / 防具 / 武器 / 饰品1~3 */
var EQUIP_SLOT_IDS = ['head', 'body', 'weapon', 'trinket', 'trinket2', 'trinket3'];
var MAGIC_UNLOCK_STAGE  = 25;   // 魔力 + 红雾仪式 + 红魔馆
var NGU_UNLOCK_STAGE    = 38;   // 灵力 NGU（白玉楼前期）
var MNGU_UNLOCK_STAGE   = 50;   // 魔力 NGU（击败第 50 关八云蓝）
var CHAL_UNLOCK_STAGE   = 42;   // 东方挑战模式
var SAKURA_UNLOCK_STAGE = 45;   // 西行妖（击败幽幽子）

/* 顶部快捷条的自定义按钮默认值（可改、写进存档） */
var DEFAULT_CUSTOM_INPUTS = [500, 2000, 10000, 50000];

var BOSS_COUNT = BOSSES.length;



/* 中间导航栏：locked 由 isNavLocked() 动态判定
   （异变轮回 / 经验商店不再占用导航位，改由左栏常驻按钮进入） */
var NAV_ITEMS = [
  { id:'training',  label:'基础修行',   hint:'' },
  { id:'incursion', label:'异变推图',   hint:'' },
  { id:'ngu',       label:'NGU',        hint:'历史击败第 38 关后解锁' },
  { id:'blood',     label:'红雾仪式',   hint:'历史击败第 25 关「红魔馆」后解锁' },
  { id:'sakura', label:'西行妖', hint:'历史击败第 45 关「西行寺幽幽子」后解锁' },
  { id:'money', label:'怀表与赛钱', hint:'历史击败第 55 关后解锁' },
  { id:'wish', label:'信仰与奇迹', hint:'通关第 100 关 · 进入《地灵殿篇》第 102 关后解锁信仰' },
  { id:'adventure', label:'幻想乡冒险', hint:'历史击败第 10 关「琪露诺·完美冻结」后解锁' },
  { id:'inventory', label:'物品栏',     hint:'历史击败第 10 关「琪露诺·完美冻结」后解锁' }
  /* 成就 / 统计 / 设置 已并入「游戏信息」枢纽（左栏底部入口） */
];

/* 视图仍然保留，轮回 / 商店从左侧按钮进入，冒险与物品栏在导航栏 */
var VIEW_IDS = ['training', 'incursion', 'ngu', 'blood', 'adventure', 'sakura', 'money', 'wish', 'inventory', 'rebirth', 'expShop', 'sellout', 'info', 'achievements', 'settings'];

/* 左上角快捷分配：预设值 */
var PRESETS = ['max', 'half', 'quarter', 'spareHalf'];

/* ---------------------------------------------------------
   2. 全局状态
   --------------------------------------------------------- */

/**
 * 所有游戏数据都集中在全局对象 gameState 中。
 * 后续阶段（异变推图 / 异变轮回 / 经验商店 / 幻想乡冒险与装备）
 * 的数据结构已在此预留，届时只需填充逻辑。
 */
function defaultState(){
  var training = {};
  ALL_IDS.forEach(function(id){
    training[id] = { level:0, progress:0, alloc:0, capReduction:1 };
  });

  return {
    version: VERSION,
    createdAt: Date.now(),

    meta: {
      lastSave: 0,     // 上次保存时间戳
      lastSaveTime: 0, // 离线收益结算用的保存时间戳
      autoSavedAt: 0,  // 上次自动保存时间戳
      playTime: 0      // 累计游玩秒数
    },

    /* —— 灵力系统 —— */
    energy: {
      cap: 100,      // 上限
      current: 100,  // 当前总量（= 闲置 + 已分配）
      idle: 100,     // 闲置可分配
      power: 1,      // 效率倍率
      bars: 5        // 每秒恢复量
    },

    /* —— 魔力（击败第 25 关 · 红魔馆后解锁） —— */
    magic: {
      cap: 100,
      current: 0,
      idle: 0,
      power: 1,
      bars: 5
    },

    /* —— 红雾仪式（随魔力解锁） —— */
    blood: {
      total: 0,        // 当前红雾存量
      ever: 0,         // 累计产出（用于仪式解锁）
      numberMult: 1,   // 血月增幅：本轮 Number 倍率
      dropBonus: 0,    // 红雾寻宝：本轮掉率加成（百分点）
      pillCd: 0,       // 猩红灵丹冷却
      rituals: (function(){
        var o = {};
        for (var i = 0; i < BLOOD_RITUALS.length; i++){
          o[BLOOD_RITUALS[i].id] = { level:0, progress:0, alloc:0 };
        }
        return o;
      })(),
      perks: (function(){
        var o = {};
        for (var i = 0; i < BLOOD_PERKS.length; i++) o[BLOOD_PERKS[i].id] = 0;
        return o;
      })()
    },

    /* 兼容保留：全局修行减耗（第二轮起改用每项自身的 capReduction） */
    trainingCostReduction: 1,

    /* —— 基础修行 —— */
    training: training,

    /* —— 异变推图 —— */
    incursion: {
      unlocked: true,
      stage: 1,                  // 当前关卡 1..10
      bestStageThisRebirth: 0,   // 本轮最高击败
      bestStageEver: 0,          // 历史最高击败（跨重生）
      rebirthUnlocked: false,    // 轮回是否已永久解锁
      numberMult: 1,             // 预留：推图提供的额外倍率
      cleared: false,            // 本轮是否通关
      killsEver: {},             // 历史首杀记录 stage -> true
      killsThisRebirth: {},      // 本轮首杀记录 stage -> true
      log: []                    // 战报
    },

    /* —— 战斗运行态 —— */
    combat: {
      fighting: false,
      auto: false,
      playerHp: 100,
      bossHp: Math.floor(100 * Math.pow(2.8, 0)),
      bossStage: 1,
      atkAcc: 0,
      taunt: 0
    },

    /* —— 异变轮回 —— */
    rebirth: {
      unlocked: false,
      count: 0,          // 累计轮回次数
      points: 0,         // 预留
      number: 1,         // 当前异变倍率 Number
      elapsed: 0         // 本轮已持续秒数
    },

    /* —— 经验 —— */
    exp: {
      current: 0,
      total: 0
    },

    /* —— 经验商店 —— */
    expShop: {
      unlocked: true,
      purchased: {},     // id -> 购买次数
      wealthAtk: 0,      // 土豪攻击力加成已买次数（每次 +10% 主线攻击）
      wealthDef: 0       // 土豪防御力加成已买次数（每次 +10% 主线防御）
    },

    /* —— 圈钱小店（AP）：重生保留 —— */
    sellout: {
      ap: 0,             // 任意点数
      spinDate: '',      // 上次抽签日期 YYYY-MM-DD
      streak: 0,         // 连续签到天数
      fakePaid: false,   // 「假装充值」是否领过
      bought: {}         // perkId -> 购买次数
    },

    /* —— 咲夜怀表 / 博丽赛钱箱（第 52 / 58 关解锁） —— */
    money: {
      current: 0,        // 当前赛钱（重生清零）
      speedLv: 0, speedProg: 0, speedAlloc: 0,   // 怀表流速（投灵力，重生清零）
      multLv: 0,  multProg: 0,  multAlloc: 0,    // 怀表倍率（投魔力，重生清零）
      pitCd: 0,          // 赛钱箱冷却（秒，跨重生保留，离线递减）
      pitThrows: 0,      // 累计投币次数
      pitBestTier: 0,    // 历史最高档位
      pitLooted: false   // 专属饰品是否已出过
    },

    /* —— 第三资源：信仰（紫条） —— */
    faith: { cap: 50, current: 0, idle: 0, power: 1, bars: 2 },

    /* —— 守矢神社奇迹：研究池 + 已激活奇迹 + 等级/进度（重生保留等级进度） —— */
    wish: {
      active: {},        // id -> true
      lv: {},            // id -> 等级
      prog: {},          // id -> 当前进度
      eAlloc: 0, mAlloc: 0, fAlloc: 0   // 研究池三资源分配
    },

    /* —— 隙间微调：等级与进度跨重生永久保留 —— */
    hack: {
      lv: {},            // id -> 等级
      prog: {},          // id -> 当前进度
      alloc: {}          // id -> 已分配信仰（重生回收）
    },

    /* —— 幻想乡冒险 —— */
    adventure: {
      unlocked: false,
      base: { power: 10, toughness: 10, maxHp: 100, regen: 2 },  // 基础四维
      zone: 0,            // 当前区域 0..4（0 = 安全区，4 = 泰坦）
      lastZone: 1,        // 上次战斗区域（满血自动返图用）
      hp: 100,            // 当前冒险生命
      idle: true,         // 挂机模式
      autoReturn: true,   // 满血自动返图
      monster: null,      // 当前怪物
      respawn: 0,         // 刷新倒计时
      atkCd: 0,           // 普攻冷却
      guardTimer: 0,      // 结界格挡剩余秒数
      charge: 0,          // 蓄力状态：下次攻击 ×2
      cd: { basic: 0, strong: 0, pierce: 0, charge: 0, guard: 0, heal: 0, final: 0 },
      titans: {          // 定时泰坦：每个 Boss 一套状态（累计击杀 / 冷却秒数 / 自动退治）
        marisa: { kills: 0, cooldown: 0, autoKill: false },
        yuyuko: { kills: 0, cooldown: 0, autoKill: false }
      },
      log: []
    },

    /* —— 永久 NGU（重生不清空等级；按定义表生成，新增条目自动生效） —— */
    ngu: (function(){
      var o = {};
      for (var i = 0; i < NGU_DEFS.length; i++){
        o[NGU_DEFS[i].id] = { level: 0, progress: 0, alloc: 0, target: 0 };
      }
      return o;
    })(),

    /* —— 魔力 NGU（重生只回收魔力） —— */
    nguMagic: (function(){
      var o = {};
      for (var i = 0; i < NGU_MAGIC_DEFS.length; i++){
        o[NGU_MAGIC_DEFS[i].id] = { level: 0, progress: 0, alloc: 0, target: 0 };
      }
      return o;
    })(),

    /* —— 西行妖（果实 / 樱之种子） —— */
    sakura: {
      seeds: 0,
      luckPct: 0,       // 幸运之果的永久掉率（百分点）
      voidMult: 1,      // 虚数之果本轮 Number 倍率（重生重置）
      fruits: {},       // 每个果实：{ maxTier, maturity, active }
      autoMode: 'eat',   // 奇迹自动园丁：'eat' 自动食用 / 'seed' 自动转种子
      fruitMode: {}      // AP「西行妖自动园丁」：每颗果实的预设 'eat' / 'seed'
    },

    /* —— 物品栏与装备 —— */
    inventory: {
      equipped: { head:null, body:null, weapon:null, trinket:null, trinket2:null, trinket3:null },
      bag: (function(){ var b = []; for (var i = 0; i < BAG_ARRAY_MAX; i++) b.push(null); return b; })(),
      bagSize: BAG_MIN,     /* 已购买的背包格：16 → 40 */
      trinketSlots: 1,      /* 已解锁的饰品槽：1 → 3 */
      selected: null,     // { where:'bag'|'equip', key }
      autoMerge: true,    // 自动合并新掉落
      autoBoost: true,    // 自动注入新灵石
      newDrops: false,    // 背包里有未处理的新掉落（导航黄点）
      loadouts: [null, null, null],  // 三套换装预设
      loadoutNames: ['方案 1', '方案 2', '方案 3']   // 配装自定义名称
    },

    /* —— 自动推进：解锁下一阶时自动分流 —— */
    trainingAuto: false,

  /* —— 生涯统计 —— */
    stats: {
      totalPlaySeconds: 0,
      totalMonstersKilled: 0,
      totalFruitsHarvested: 0,
      totalExpSpent: 0,
      totalPills: 0
    },

    /* —— 东方挑战模式 —— */
    challenge: {
      active: null,          // { id, target, startedAt, runIndex }
      done: {},              // id -> 已完成次数
      savedNumber: 1         // 挑战前备份的 Number
    },


    /* —— 成就：id -> 解锁时间戳 —— */
    achievements: {},


    /* —— 套装图鉴：每件装备历史最高等级 —— */
    collection: {},
    setBonus: {
      shrine:false, ice:false, red:false, titan:false, youmu:false, meikai:false,
      misc:false, sellout:false,
      zhu:false, eien:false, eternity:false, misc2:false, pit:false,
      kappa:false, moriya:false, suwako:false, misc3:false,
      jigoku:false, chireiden:false, misc4:false, koishi:false
    },

    /* —— 界面状态（一并存入存档） —— */
    ui: {
      view: 'training',
      stepIndex: 0,
      shopTab: 'energy',     // 经验商店分类：energy / magic / faith / adv / misc / special
      shopQty: 0,            // 自定义购买数量（0 = 未启用）
      shopSyncAdv: false,    // 力量 / 韧性同步购买
      shopSyncAtkDef: false, // 土豪攻防同步购买
      numFmt: 'suffix'       // 数字格式：'suffix' 字母缩写 / 'sci' 科学计数法
    },

    /* —— 顶部快捷条的自定义按钮（4 个，可改） —— */
    customInputs: [500, 2000, 10000, 50000],
    trainSync: false,        // 基础修行「攻防同步」
    claimedFreeInfoAp: false,   // 「游戏信息 → 作者的话」里的 200 AP 见面礼是否已领

    /* —— 新手引导状态（跨重生与挑战保留，仅硬重置清空） —— */
    tutorial: {
      checklistDismissed: false,   // 点过 [不再显示] 或 4 步毕业
      checklistCollapsed: false,   // 折叠清单（只剩顶部一行）
      checklistManual: false,      // 玩家在设置里主动「重新显示」过（优先于兜底隐藏）
      seenUnlockTips: {}           // 已读的关键节点横幅 key -> true
    }
  };
}

var gameState = defaultState();

/* ---------------------------------------------------------
   3. 小工具：数字、文本、时间、提示
   --------------------------------------------------------- */

/* 字母缩写表：K / M / B / T / Qa / Qi / Sx / Sp / Oc / No / Dc / Udс … */
var SUFFIX = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc'];
var SCI_THRESHOLD = 1e15;   // 仅当缩写表用尽时才回退科学计数法

function trimZero(s){
  return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

/** 数字格式：'suffix' 字母缩写 / 'sci' 科学计数法（设置页可切） */
function numFmtMode(){
  var m = gameState && gameState.ui ? gameState.ui.numFmt : 'suffix';
  return (m === 'sci') ? 'sci' : 'suffix';
}

function sciStr(v){
  return v.toExponential(2).toUpperCase();   // 1.23E+15
}

/** 紧凑数字格式化：整数显示，≥10000 按当前格式缩写（默认 K / M / B / T / Qa…） */
function fmt(n){
  if (typeof n !== 'number' || !isFinite(n)) return '0';

  var v = Math.round(n);
  var neg = v < 0;
  v = Math.abs(v);
  var out;

  if (v < 10000){
    out = groupInt(v);
  } else if (numFmtMode() === 'sci'){
    out = sciStr(v);
  } else if (v >= Math.pow(1000, SUFFIX.length)){
    out = sciStr(v);
  } else {
    var tier = Math.floor(Math.log10(v) / 3);
    var scaled = v / Math.pow(1000, tier);
    if (scaled >= 999.995){
      tier += 1;
      scaled = v / Math.pow(1000, tier);
    }
    if (tier >= SUFFIX.length){
      out = sciStr(v);
    } else {
      out = scaled.toFixed(2) + SUFFIX[tier];
    }
  }

  return (neg ? '-' : '') + out;
}

/** 三位一组加逗号 */
function groupInt(n){
  var s = String(n);
  var out = '';
  var c = 0;
  for (var i = s.length - 1; i >= 0; i--){
    out = s.charAt(i) + out;
    c++;
    if (c % 3 === 0 && i > 0) out = ',' + out;
  }
  return out;
}

/** 速率类数值：整数不带小数点，否则最多两位 */
function fmtRate(n){
  if (typeof n !== 'number' || !isFinite(n)) return '0';
  if (Math.abs(n - Math.round(n)) < 1e-9) return groupInt(Math.round(n));
  return trimZero(n.toFixed(2));
}

/** 倍率类数值：小于 1000 固定两位小数 */
function fmtMult(n){
  if (typeof n !== 'number' || !isFinite(n)) return '0.00';
  if (Math.abs(n) < 1000) return n.toFixed(2);
  return fmt(n);
}

/** 兼容旧调用（第一轮的写法） */
function fmtEnergy(n){ return fmt(n); }

function timeStr(ts){
  try {
    return new Date(ts).toLocaleTimeString('zh-CN', { hour12:false });
  } catch (e) {
    var d = new Date(ts);
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
  }
}

function fullTime(ts){
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString('zh-CN', { hour12:false });
  } catch (e) {
    return new Date(ts).toString();
  }
}

function durStr(sec){
  sec = Math.max(0, Math.floor(sec));
  var h = Math.floor(sec / 3600);
  var m = Math.floor((sec % 3600) / 60);
  var s = sec % 60;
  if (h > 0) return h + ' 小时 ' + ('0' + m).slice(-2) + ' 分';
  if (m > 0) return m + ' 分 ' + ('0' + s).slice(-2) + ' 秒';
  return s + ' 秒';
}

function E(id){ return document.getElementById(id); }

/* 只在数值真正变化时写 DOM，避免每帧重排 */
function setText(node, value){
  if (!node) return;
  if (node.__v === value) return;
  node.__v = value;
  node.textContent = value;
}

function setWidth(node, pct){
  if (!node) return;
  var w = (isFinite(pct) ? Math.max(0, Math.min(100, pct)) : 0);
  var s = w.toFixed(2) + '%';
  if (node.__w === s) return;
  node.__w = s;
  node.style.width = s;
}

/* 提示条：最多同时 2 条；同文案只刷新倒计时，不重复生成 */
var TOAST_MAX = 2;

function toast(msg){
  var host = E('toasts');
  if (!host) return;

  var text = String(msg);
  var list = host.querySelectorAll('.toast');

  /* 已有完全相同的文案 → 刷新它的倒计时，不重复生成 */
  for (var i = 0; i < list.length; i++){
    if (list[i].dataset.msg === text){
      startToast(list[i]);
      return;
    }
  }

  /* 超过上限：先撤掉最旧的一条 */
  while (host.children.length >= TOAST_MAX){
    clearToastTimers(host.firstChild);
    host.removeChild(host.firstChild);
  }

  var n = document.createElement('div');
  n.className = 'toast';
  n.dataset.msg = text;
  n.textContent = text;
  host.appendChild(n);
  startToast(n);
}

function startToast(n){
  n.classList.remove('out');
  clearToastTimers(n);
  n.__tOut = setTimeout(function(){ n.classList.add('out'); }, 1500);
  n.__tKill = setTimeout(function(){
    if (n.parentNode) n.parentNode.removeChild(n);
  }, 1950);
}

function clearToastTimers(n){
  if (!n) return;
  if (n.__tOut) clearTimeout(n.__tOut);
  if (n.__tKill) clearTimeout(n.__tKill);
}

/* ---------------------------------------------------------
   4. 派生计算
   --------------------------------------------------------- */

/** 单级所需进度点 = max(1, floor(baseCost × capReduction))，与等级无关（NGU 原版匀速） */
function levelCost(id){
  var def = TRAINING_DEFS[id];
  var t = gameState.training[id];
  var reduce = (t.capReduction > 0 ? t.capReduction : 1) * (gameState.trainingCostReduction > 0 ? gameState.trainingCostReduction : 1);
  reduce *= challengeBonus().trainCostMul;   // 无装挑战：永久减耗
  reduce *= selloutTrainMul();               // 圈钱小店：修行芯片 -50%
  return Math.max(1, Math.floor(def.baseCost * reduce));
}

function isUnlocked(id){
  var req = TRAINING_DEFS[id].requires;
  if (!req) return true;
  return gameState.training[req.id].level >= req.level;
}

/* ---------------------------------------------------------
   单 tick（TICK_SEC = 0.1 秒）满速所需分配
   主循环：progress += alloc × 每秒单点产出 × dt
   要在 1 个 tick 内升满 1 级：alloc ≥ cost / (rate × TICK_SEC) = cost × 10 / rate
   --------------------------------------------------------- */
var TICK_SEC = TICK_MS / 1000;

/** 每秒「单点已分配」产出的进度：基础修行（含 NGU 修行悟性） */
function trainSecRate(){
  return Math.max(0.0001, energyPowerEff() * (1 + nguEffects().trainPct / 100));
}

/** 每秒单点产出：灵力 NGU（含 NGU 速度） */
function nguSecRate(){
  return Math.max(0.0001, energyPowerEff() * (1 + nguSpeedBonus()));
}

/** 每秒单点产出：魔力 NGU（含 NGU 速度） */
function magicNguSecRate(){
  return Math.max(0.0001, magicPowerEff() * (1 + nguSpeedBonus()));
}

/** 每秒单点产出：红雾仪式 */
function ritualSecRate(){
  return Math.max(0.0001, magicPowerEff());
}

/** 单 tick 满速所需分配量：need = ceil(cost / (secRate × TICK_SEC)) */
function tickNeed(cost, secRate){
  var perTick = Math.max(0.0001, secRate || 0) * TICK_SEC;
  return Math.max(1, Math.ceil((cost || 0) / perTick));
}

function calcUsed(){
  var used = 0;
  for (var i = 0; i < ALL_IDS.length; i++){
    used += gameState.training[ALL_IDS[i]].alloc;
  }
  if (gameState.ngu){
    for (var k in gameState.ngu){
      used += gameState.ngu[k].alloc || 0;
    }
  }
  if (gameState.money) used += gameState.money.speedAlloc || 0;
  if (gameState.wish) used += gameState.wish.eAlloc || 0;
  return used;
}

/* ---------------------------------------------------------
   永久 NGU：消耗灵力挂机，重生保留等级
   --------------------------------------------------------- */

function nguUnlocked(){
  return gameState.incursion.bestStageEver >= NGU_UNLOCK_STAGE;
}

/** 魔力 NGU 单独解锁（第 50 关），与灵力 NGU 错开节奏 */
function nguMagicUnlocked(){
  return gameState.incursion.bestStageEver >= MNGU_UNLOCK_STAGE;
}

/** NGU 单级所需进度 = floor(baseCost × (level + 1)) */
function nguCost(id){
  var def = null;
  for (var i = 0; i < NGU_DEFS.length; i++){
    if (NGU_DEFS[i].id === id) def = NGU_DEFS[i];
  }
  if (!def || !gameState.ngu[id]) return 1;
  return Math.floor(def.baseCost * ((gameState.ngu[id].level | 0) + 1));
}

/** 全部 NGU 加成（百分比） */
function nguEffects(){
  /* 注意：这里必须把「所有会被读到的字段」都初始化成 0，
     否则未解锁 / 挑战中被提前 return 时字段是 undefined，
     1 + undefined/100 会算出 NaN（异变轮回预览曾被它算成 ×0.00） */
  var e = { atkPct:0, advPct:0, luckPct:0, trainPct:0, spawnPct:0, resonatePct:0 };
  if (challengeBonus().nguDisabled) return e;   // 智商挑战：NGU 全部失效
  if (!nguUnlocked()) return e;                 // 第 38 关之前 NGU 未开通
  if (!gameState.ngu) return e;
  e.atkPct     = nguPctOf('atk');
  e.advPct     = nguPctOf('adv');
  e.luckPct    = nguPctOf('luck');
  e.trainPct   = nguPctOf('train');
  e.spawnPct   = nguPctOf('spawn');   // 双曲渐近，天然封顶 75%
  e.resonatePct= nguPctOf('resonate');   // 异变共鸣
  return e;
}

/** NGU 速度加成（装备词条 + 魔法森林藏品满级 +25%） */
function nguSpeedBonus(){
  if (challengeBonus().nguDisabled) return 0;
  var b = equipBonus().nguSpeedPct || 0;
  if (gameState.setBonus.titan) b += 25;
  if (gameState.setBonus.misc) b += MISC_SET_NGU;   // 奇物志全满
  if (gameState.setBonus.misc2) b += 10;            // 永夜奇物志全满
  b += challengeBonus().nguSpeedPct;
  b += bloodPerkEffects().nguSpeedPct;   // 红雾科技：血雾反哺 NGU
  b += wishNguPct();                     // 祈愿增幅 NGU
  b += (hackMul('h_ngu') - 1) * 100;     // 境界·数值加速
  return b / 100;
}

/** 每帧推进 NGU 进度 */
function nguProgressStep(dt){
  if (!nguUnlocked()) return;
  var power = energyPowerEff();
  var speed = 1 + nguSpeedBonus();

  for (var i = 0; i < NGU_DEFS.length; i++){
    var id = NGU_DEFS[i].id;
    var t = gameState.ngu[id];
    if (!t || t.alloc <= 0) continue;

    t.progress += t.alloc * power * speed * dt;

    var guard = 0;
    while (t.progress >= nguCost(id) && guard++ < 5000){
      t.progress -= nguCost(id);
      t.level += 1;
    }
  }
}

/** 怪物刷新时间（受刷怪提速影响，2.0s → 最低 0.4s） */
function respawnTime(){
  var e = nguEffects();
  return Math.max(0.4, 2.0 * (1 - e.spawnPct / 100));
}

/* ---------------------------------------------------------
   魔力 & 红雾仪式（击败第 25 关 · 红魔馆后解锁）
   --------------------------------------------------------- */

function magicUnlocked(){
  return gameState.incursion.bestStageEver >= MAGIC_UNLOCK_STAGE;
}

function calcMagicUsed(){
  var used = 0;
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var t = gameState.blood.rituals[BLOOD_RITUALS[i].id];
    if (t) used += t.alloc || 0;
  }
  /* 魔力 NGU 与怀表倍率同样占用闲置魔力 */
  if (gameState.nguMagic){
    for (var k in gameState.nguMagic){
      used += gameState.nguMagic[k].alloc || 0;
    }
  }
  if (gameState.money) used += gameState.money.multAlloc || 0;
  if (gameState.wish) used += gameState.wish.mAlloc || 0;
  return used;
}

/** 闲置魔力 = 当前魔力 - 仪式与魔力 NGU 已分配 - 怀表倍率 */
function refreshMagicIdle(){
  gameState.magic.idle = Math.max(0, gameState.magic.current - calcMagicUsed());
}

/* =========================================================
   咲夜怀表（Time Machine）与博丽赛钱箱（Money Pit）
   —— 第 51~75 关《永夜抄篇》
   ========================================================= */
var MONEY_UNLOCK_STAGE = 55;
var PIT_UNLOCK_STAGE   = 65;
var PIT_COOLDOWN       = 3600;      // 60 分钟，离线照走，重生不清
var PIT_BASE           = 10000;     // 1e4 起步
var PIT_MAX_TIER       = 9;

function moneyState(){
  if (!gameState.money || typeof gameState.money !== 'object') gameState.money = {};
  var m = gameState.money;
  var numKeys = ['current','speedLv','speedProg','speedAlloc','multLv','multProg','multAlloc',
                 'pitCd','pitThrows','pitBestTier'];
  for (var i = 0; i < numKeys.length; i++){
    var k = numKeys[i];
    if (typeof m[k] !== 'number' || !isFinite(m[k])) m[k] = 0;
  }
  if (typeof m.pitLooted !== 'boolean') m.pitLooted = false;
  return m;
}

function moneyUnlocked(){ return gameState.incursion.bestStageEver >= MONEY_UNLOCK_STAGE; }
function pitUnlocked(){ return gameState.incursion.bestStageEver >= PIT_UNLOCK_STAGE; }

function moneySpeedCost(){ return Math.floor(50000 * (moneyState().speedLv + 1)); }
function moneyMultCost(){ return Math.floor(40000 * (moneyState().multLv + 1)); }

/** 每秒单点产出：怀表流速（投灵力，吃灵力效率与 NGU 速度） */
function moneySpeedSecRate(){ return Math.max(0.0001, energyPowerEff() * (1 + nguSpeedBonus())); }
/** 每秒单点产出：怀表倍率（投魔力，吃魔力效率与 NGU 速度） */
function moneyMultSecRate(){ return Math.max(0.0001, magicPowerEff() * (1 + nguSpeedBonus())); }

/** 赛钱倍率（装备 / 套装 / 空白存单词条） */
function equipMoneyMul(){ return 1 + (equipBonus().moneyPct || 0) / 100; }
/** 怀表流速加成（「怀表流速」词条，如慧音的红笔教案） */
function watchSpeedMul(){ return 1 + (equipBonus().watchPct || 0) / 100; }

/** 每秒赛钱产出 */
function moneyPerSec(){
  if (!moneyUnlocked()) return 0;
  var m = moneyState();
  if (m.speedLv <= 0) return 0;
  var best = gameState.incursion.bestStageThisRebirth || 0;
  var num = Math.max(1, getNumberMult());
  return m.speedLv * watchSpeedMul() * (1 + 0.25 * m.multLv) *
         (1 + 0.5 * Math.pow(best, 1.3)) *
         Math.pow(num, 0.22) * equipMoneyMul() * hackMul('h_money');
}

/** 每帧：怀表升级 + 赛钱积累 + 赛钱箱冷却 */
function stepMoney(dt){
  var m = moneyState();
  if (m.pitCd > 0) m.pitCd = Math.max(0, m.pitCd - dt);
  if (!moneyUnlocked()) return;

  if (m.speedAlloc > 0){
    m.speedProg += m.speedAlloc * moneySpeedSecRate() * dt;
    var g1 = 0;
    while (m.speedProg >= moneySpeedCost() && g1++ < 5000){
      m.speedProg -= moneySpeedCost();
      m.speedLv += 1;
    }
  }
  if (m.multAlloc > 0){
    m.multProg += m.multAlloc * moneyMultSecRate() * dt;
    var g2 = 0;
    while (m.multProg >= moneyMultCost() && g2++ < 5000){
      m.multProg -= moneyMultCost();
      m.multLv += 1;
    }
  }

  var rate = moneyPerSec();
  if (rate > 0) m.current += rate * dt;
}

/* ---------- 博丽赛钱箱 ---------- */
function pitTierOf(amount){
  if (!(amount >= PIT_BASE)) return 0;
  var t = 1 + Math.floor(Math.log10(amount / PIT_BASE));
  return Math.max(1, Math.min(PIT_MAX_TIER, t));
}

/**
 * 赛钱箱档位 → 灵力/魔力上限加成
 * 1~4 档线性（10 / 20 / 30 / 40），5 档起指数放大（150 / 540 / 1890 / 6480 / 21870）
 * —— 高档位投入的是亿级赛钱，线性 10×tier 在后期完全不够看。
 */
function pitCapGain(tier){
  if (tier <= 4) return 10 * tier;
  return Math.floor(10 * tier * Math.pow(3, tier - 4));
}

/**
 * 赛钱箱档位 → EXP 大礼包
 * 1~4 档按 (5 + 6×tier) 线性，5 档起乘 2.5^(tier-4)，再吃全局 EXP 加成。
 */
function pitExpGain(tier){
  var base = 5 + tier * 6;
  if (tier <= 4) return Math.max(1, Math.floor(base * expGainMul()));
  return Math.max(1, Math.floor(base * Math.pow(2.5, tier - 4) * expGainMul()));
}

/** 档位奖池：返回 { label, apply } */
function pitRollLoot(tier){
  var m = moneyState();

  /* 专属稀有（2%），首次投到 5 档以上保底 */
  if ((tier >= 5 && !m.pitLooted) || Math.random() < 0.02){
    m.pitLooted = true;
    return {
      label:'专属饰品「八云紫的空白存单」',
      apply:function(){
        return addItem({ id:'pit_receipt', level:0, boostPower:0, boostToughness:0 });
      }
    };
  }

  var roll = Math.random() * 100;

  /* 1) 28%：灵力 / 魔力永久基底 */
  if (roll < 28){
    var pick = Math.floor(Math.random() * 3);
    var capGain = pitCapGain(tier);
    if (pick === 0){
      return { label:'灵力上限 +' + fmt(capGain), apply:function(){
        gameState.energy.cap += capGain; refreshIdle(); return true;
      } };
    }
    if (pick === 1){
      return { label:'魔力上限 +' + fmt(capGain), apply:function(){
        gameState.magic.cap += capGain; refreshMagicIdle(); return true;
      } };
    }
    var addPow = 0.05 * tier;
    return { label:'灵力 / 魔力效率 +' + addPow.toFixed(2), apply:function(){
      gameState.energy.power += addPow;
      gameState.magic.power += addPow;
      return true;
    } };
  }

  /* 2) 24%：冒险四维 */
  if (roll < 52){
    var v = Math.max(1, Math.floor(5 * Math.pow(tier, 1.4)));
    return { label:'冒险力量 / 韧性 +' + fmt(v), apply:function(){
      gameState.adventure.base.power += v;
      gameState.adventure.base.toughness += v;
      return true;
    } };
  }

  /* 3) 22%：EXP 大礼包 */
  if (roll < 74){
    var exp = pitExpGain(tier);
    return { label:'EXP +' + fmt(exp), apply:function(){
      gameState.exp.current += exp;
      gameState.exp.total += exp;
      return true;
    } };
  }

  /* 4) 16%：西行妖种子 / 红雾 */
  if (roll < 90){
    if (Math.random() < 0.5){
      var seed = Math.max(1, Math.floor(15 * Math.pow(tier, 1.3)));
      return { label:'樱之种子 +' + fmt(seed), apply:function(){
        gameState.sakura.seeds += seed; return true;
      } };
    }
    var blood = Math.floor(500 * Math.pow(3, tier));
    return { label:'红雾 +' + fmt(blood), apply:function(){
      gameState.blood.total += blood;
      gameState.blood.ever += blood;
      return true;
    } };
  }

  /* 5) 8%：AP */
  var ap = 5 + tier * 3;
  return { label:'AP +' + ap, apply:function(){ addAp(ap); return true; } };
}

function throwPit(){
  if (!pitUnlocked()){
    toast('历史击败第 ' + PIT_UNLOCK_STAGE + ' 关后解锁博丽赛钱箱');
    return;
  }
  var m = moneyState();
  if (m.pitCd > 0){ toast('赛钱箱冷却中：' + mmss(m.pitCd)); return; }

  var amount = Math.floor(m.current);
  if (amount < PIT_BASE){
    toast('至少投入 ' + fmt(PIT_BASE) + ' 赛钱（当前 ' + fmt(amount) + '）');
    return;
  }

  var tier = pitTierOf(amount);
  m.current = 0;
  m.pitCd = pitCdEff();
  m.pitThrows = (m.pitThrows | 0) + 1;
  if (tier > m.pitBestTier) m.pitBestTier = tier;

  var loot = pitRollLoot(tier);
  var ok = loot.apply();
  if (!ok){
    /* 背包满导致专属饰品放不进去：折算成 EXP 补偿，不让玩家白投 */
    var comp = pitExpGain(tier);
    gameState.exp.current += comp;
    gameState.exp.total += comp;
    loot.label += '（背包已满，折算 ' + fmt(comp) + ' EXP）';
  }

  pushLog('赛钱箱：投入 ' + fmt(amount) + ' 赛钱（' + tier + ' 档）→ ' + loot.label, 'good');
  toast('赛钱箱 · ' + tier + ' 档：' + loot.label);
  invSigCache = '';
  saveGame(true);
  updateUI();
}

/** 怀表行：分配 / 回收 */
function moneyAllocAmount(dir, pool){
  if (allocPreset === 'input') return Math.max(1, Math.floor(inputAmount));
  if (allocPreset === 'max') return Math.max(1, Math.floor(pool));
  if (allocPreset === 'half') return Math.max(1, Math.floor(pool / 2));
  if (allocPreset === 'quarter') return Math.max(1, Math.floor(pool / 4));
  return 1;
}

function moneyAlloc(kind, dir){
  if (!moneyUnlocked()){ toast('历史击败第 ' + MONEY_UNLOCK_STAGE + ' 关后解锁咲夜怀表'); return; }
  var m = moneyState();
  var isSpeed = (kind === 'speed');
  var poolField = isSpeed ? 'speedAlloc' : 'multAlloc';
  var idle = Math.floor(isSpeed ? gameState.energy.idle : gameState.magic.idle);

  if (dir > 0){
    if (idle < 1){ toast(isSpeed ? '没有闲置灵力可分配' : '没有闲置魔力可分配'); return; }
    var add = Math.min(Math.max(1, moneyAllocAmount(dir, idle)), idle);
    m[poolField] += add;
  } else {
    if (m[poolField] < 1) return;
    m[poolField] = Math.max(0, m[poolField] - Math.min(Math.max(1, moneyAllocAmount(dir, m[poolField])), m[poolField]));
  }
  if (isSpeed) refreshIdle(); else refreshMagicIdle();
}

/** 怀表行：拉到单 tick 满速 */
function moneyCap(kind){
  if (!moneyUnlocked()){ toast('历史击败第 ' + MONEY_UNLOCK_STAGE + ' 关后解锁咲夜怀表'); return; }
  var m = moneyState();
  var isSpeed = (kind === 'speed');
  var cost = isSpeed ? moneySpeedCost() : moneyMultCost();
  var rate = isSpeed ? moneySpeedSecRate() : moneyMultSecRate();
  var need = tickNeed(cost, rate);
  var cur = isSpeed ? m.speedAlloc : m.multAlloc;

  if (cur > need){
    var back = cur - need;
    if (isSpeed){ m.speedAlloc = need; refreshIdle(); }
    else { m.multAlloc = need; refreshMagicIdle(); }
    toast('「' + (isSpeed ? '怀表流速' : '怀表倍率') + '」已裁剪多余分配，回收 ' + fmt(back) + ' 点');
    return;
  }
  var idle = Math.floor(isSpeed ? gameState.energy.idle : gameState.magic.idle);
  if (idle < 1){ toast('闲置资源不足，无法补足 ' + fmt(need - cur) + ' 点'); return; }
  var give = Math.min(need - cur, idle);
  if (isSpeed){ m.speedAlloc = cur + give; refreshIdle(); }
  else { m.multAlloc = cur + give; refreshMagicIdle(); }
  toast(give > 0
    ? ('「' + (isSpeed ? '怀表流速' : '怀表倍率') + '」补入 ' + fmt(give) + ' 点')
    : ('「' + (isSpeed ? '怀表流速' : '怀表倍率') + '」已满速'));
}

function ritualDef(id){
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    if (BLOOD_RITUALS[i].id === id) return BLOOD_RITUALS[i];
  }
  return null;
}

function ritualUnlocked(id){
  var def = ritualDef(id);
  if (!def) return false;
  return (gameState.blood.ever | 0) >= def.reqBlood;
}

/** 仪式单次成本 = floor(baseCost × (level + 1)) */
function ritualCost(id){
  var def = ritualDef(id);
  var t = gameState.blood.rituals[id];
  if (!def || !t) return 1;
  return Math.floor(def.baseCost * ((t.level | 0) + 1));
}

/** 红雾产出加成（白玉楼庭师套 / 便当盒等） */
function bloodYieldMul(){
  /* 装备/套装红雾词条 + 魔力 NGU「红雾浓缩」 */
  var pct = (equipBonus().bloodPct || 0) + (nguMagicEffects().bloodPct || 0);
  return 1 + pct / 100;
}

/** 预估每秒红雾产量 */
function bloodRate(){
  if (!magicUnlocked()) return 0;
  if (challengeBonus().bloodDisabled) return 0;
  var rate = 0;
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var def = BLOOD_RITUALS[i];
    var t = gameState.blood.rituals[def.id];
    if (!t || t.alloc <= 0 || !ritualUnlocked(def.id)) continue;
    var cost = ritualCost(def.id);
    if (cost <= 0) continue;
    rate += (t.alloc * magicPowerEff() * def.yield * bloodYieldMul()) / cost;
  }
  return rate;
}

/** 魔力恢复与闲置刷新 */
function stepMagic(dt){
  if (!magicUnlocked()) return;
  var m = gameState.magic;
  m.current = Math.min(magicCapEff(), m.current + m.bars * magicPowerEff() * dt);

  /* 已分配魔力超过当前存量（读档异常 / 上限变化）→ 与灵力一样从后往前裁剪 */
  var mused = calcMagicUsed();
  if (mused > m.current){
    var over = mused - m.current;
    for (var ri = BLOOD_RITUALS.length - 1; ri >= 0 && over > 0; ri--){
      var rt = gameState.blood.rituals[BLOOD_RITUALS[ri].id];
      if (!rt) continue;
      var take = Math.min(rt.alloc, Math.ceil(over));
      rt.alloc -= take;
      over -= take;
    }
    for (var mi = NGU_MAGIC_DEFS.length - 1; mi >= 0 && over > 0; mi--){
      var mt = gameState.nguMagic[NGU_MAGIC_DEFS[mi].id];
      if (!mt) continue;
      var mtake = Math.min(mt.alloc, Math.ceil(over));
      mt.alloc -= mtake;
      over -= mtake;
    }
    if (over > 0 && gameState.money){
      var mMult = Math.min(gameState.money.multAlloc || 0, Math.ceil(over));
      gameState.money.multAlloc = Math.max(0, (gameState.money.multAlloc || 0) - mMult);
      over -= mMult;
    }
    if (over > 0 && gameState.wish){
      var wishM = Math.min(gameState.wish.mAlloc || 0, Math.ceil(over));
      gameState.wish.mAlloc = Math.max(0, (gameState.wish.mAlloc || 0) - wishM);
      over -= wishM;
    }
  }

  refreshMagicIdle();
}

/** 红雾仪式推进 */
function stepBlood(dt){
  var b = gameState.blood;

  /* 猩红灵丹冷却：和红雾产出无关，挑战里 / 魔力没解锁时也要照常走 */
  if (b && b.pillCd > 0) b.pillCd = Math.max(0, b.pillCd - dt);

  if (!magicUnlocked()) return;
  if (challengeBonus().bloodDisabled) return;   // 无红雾挑战：仪式停摆
  var power = magicPowerEff();

  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var def = BLOOD_RITUALS[i];
    var t = b.rituals[def.id];
    if (!t || t.alloc <= 0) continue;
    if (!ritualUnlocked(def.id)){ t.alloc = 0; continue; }

    t.progress += t.alloc * power * dt;

    var guard = 0;
    while (t.progress >= ritualCost(def.id) && guard++ < 5000){
      t.progress -= ritualCost(def.id);
      t.level += 1;
      b.total += def.yield * bloodYieldMul();
      b.ever  += def.yield * bloodYieldMul();
    }
  }
}

/** 闲置灵力 = 当前总量 - 已分配（分配变化后必须调用） */
function refreshIdle(){
  gameState.energy.idle = Math.max(0, gameState.energy.current - calcUsed());
}

/** 异变倍率 Number */
function getNumberMult(){
  var n = 1;
  if (gameState.rebirth && isFinite(gameState.rebirth.number)) n *= Math.max(0, gameState.rebirth.number);
  if (gameState.incursion && isFinite(gameState.incursion.numberMult)) n *= Math.max(0, gameState.incursion.numberMult);
  if (gameState.blood && isFinite(gameState.blood.numberMult)) n *= Math.max(1, gameState.blood.numberMult);
  if (gameState.sakura && isFinite(gameState.sakura.voidMult)) n *= Math.max(1, gameState.sakura.voidMult);
  return n;
}

function getTotals(){
  var rawAtk = 0;
  var rawDef = 0;
  var i;

  for (i = 0; i < ATK_IDS.length; i++){
    rawAtk += gameState.training[ATK_IDS[i]].level * TRAINING_DEFS[ATK_IDS[i]].perLevel;
  }
  for (i = 0; i < DEF_IDS.length; i++){
    rawDef += gameState.training[DEF_IDS[i]].level * TRAINING_DEFS[DEF_IDS[i]].perLevel;
  }

  var num = getNumberMult();
  var ngu = nguEffects();
  var eq = equipBonus();
  var cb = challengeBonus();
  var wishA = wishAtkMul() * hackMul('h_atk');   // 神德加护 × 境界攻防篡改
  var coreMul = gameState.setBonus.misc4 ? 2.5 : 1;   // 地底核能红利：全攻防 ×2.5
  var atkMul = (1 + ngu.atkPct / 100) * (1 + (eq.mainAtkPct + cb.mainAtkPct) / 100) * wishA *
               (1 + wealthAtkPct() / 100) * coreMul;
  var defMul = (1 + ngu.atkPct / 100) * (1 + (eq.mainDefPct + cb.mainDefPct) / 100) * wishA *
               (1 + wealthDefPct() / 100) * coreMul;
  return {
    rawAtk: rawAtk,
    rawDef: rawDef,
    atk: rawAtk * num * atkMul,
    def: rawDef * num * defMul,
    number: num
  };
}

/* ---------------------------------------------------------
   4.5 异变推图 / 异变轮回 / 经验商店
   --------------------------------------------------------- */

/* ---------- Boss 数值：分章节累乘（1~50 关保持原版平滑，51 / 76 / 101 各有一道跨章硬墙） ---------- */
var BOSS_HP_CACHE  = [];
var BOSS_ATK_CACHE = [];

function buildBossTables(){
  BOSS_HP_CACHE  = [0];
  BOSS_ATK_CACHE = [0];
  var hp = 100;
  var atk = 12;
  for (var s = 1; s <= BOSS_COUNT; s++){
    if (s > 1){
      if (s === 51){ hp *= 4;   atk *= 3.5; }   // 永夜抄入门跨章盾
      if (s === 76){ hp *= 8;   atk *= 6;   }   // 风神录爬山跨章盾
      if (s === 101){ hp *= 50; atk *= 30;  }   // 地灵殿里世界跳档
      var hpStep  = s <= 50 ? 1.85 : s <= 75 ? 1.92 : s <= 100 ? 2.02 : 2.15;
      var atkStep = s <= 50 ? 1.80 : s <= 75 ? 1.86 : s <= 100 ? 1.95 : 2.08;
      hp  *= hpStep;
      atk *= atkStep;
    }
    BOSS_HP_CACHE[s]  = Math.floor(hp);
    BOSS_ATK_CACHE[s] = Math.floor(atk);
  }
}

function bossMaxHp(stage){
  if (!BOSS_HP_CACHE.length) buildBossTables();
  var n = Math.max(1, Math.min(BOSS_COUNT, stage | 0));
  return BOSS_HP_CACHE[n];
}

function bossAtk(stage){
  if (!BOSS_ATK_CACHE.length) buildBossTables();
  var n = Math.max(1, Math.min(BOSS_COUNT, stage | 0));
  return BOSS_ATK_CACHE[n];
}

function bossAt(stage){
  var i = Math.max(0, Math.min(BOSS_COUNT - 1, (stage | 0) - 1));
  return BOSSES[i];
}

function currentBoss(){
  return bossAt(gameState.incursion.stage);
}

/** 玩家最大血量 = (100 + 总防御 × 10) × (1 + Boss 战防御加成) */
function playerMaxHp(){
  var eq = equipBonus();
  return Math.floor((100 + getTotals().def * 10) * (1 + eq.bossDefPct / 100));
}

/** Boss 战里的玩家攻击（含装备加成） */
function bossFightAtk(){
  var eq = equipBonus();
  return getTotals().atk * (1 + eq.bossAtkPct / 100);
}

/* ---------- 战斗日志 ---------- */
var logDirty = true;

function pushLog(text, kind){
  var inc = gameState.incursion;
  if (!inc.log) inc.log = [];
  inc.log.unshift({ t: Date.now(), text: String(text), kind: kind || '' });
  if (inc.log.length > 60) inc.log.length = 60;
  logDirty = true;
}

function escapeHtml(s){
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ---------- 战斗流程 ---------- */
function bossHpOfCurrent(){
  return bossMaxHp(gameState.incursion.stage);
}

/** 保证 combat.bossHp / bossStage 与当前关卡一致 */
function syncBossState(){
  var c = gameState.combat;
  var stage = gameState.incursion.stage;
  if (c.bossStage !== stage || !(c.bossHp > 0)){
    c.bossStage = stage;
    c.bossHp = bossMaxHp(stage);
  }
}

function startFight(silent){
  var c = gameState.combat;
  var inc = gameState.incursion;

  if (c.fighting) return;

  if (c.playerHp <= 0){
    if (!silent){ toast('血量不足，等待灵力恢复'); return; }
    c.playerHp = 1;
  }

  syncBossState();

  c.fighting = true;
  c.atkAcc = 0;
  c.taunt = Math.floor(Math.random() * (currentBoss().taunts.length || 1));

  if (!silent) pushLog('与「' + currentBoss().name + '」开战', '');
}

function stopFight(){
  var c = gameState.combat;
  if (!c.fighting) return;
  c.fighting = false;
  c.auto = false;
  c.atkAcc = 0;
  pushLog('战斗已停止', '');
}

function toggleAuto(){
  var c = gameState.combat;
  c.auto = !c.auto;
  pushLog(c.auto ? '自动连战：开启' : '自动连战：关闭', '');
  if (c.auto && !c.fighting && c.playerHp > 0) startFight(true);
}

/** 一次互攻 */
function combatExchange(){
  var c = gameState.combat;
  var stage = gameState.incursion.stage;

  var pAtk = Math.max(1, Math.floor(bossFightAtk()));
  var bAtk = Math.max(1, bossAtk(stage));

  c.bossHp = Math.max(0, c.bossHp - pAtk);
  if (c.bossHp <= 0){ onBossDefeated(); return; }

  c.playerHp = Math.max(0, c.playerHp - bAtk);
  if (c.playerHp <= 0){ onPlayerDefeated(); }
}

/** 历史首杀奖励：1~3 关 1 EXP；4~10 关 n-2 */
function bossExpFirst(stage){
  var n = Math.max(1, stage | 0);
  return n <= 4 ? 1 : Math.max(1, Math.floor(n * 0.6));
}

/** 本轮重打奖励：1~3 关 0 EXP；4~10 关 max(1, floor((n-3)/2)) */
function bossExpRebirth(stage){
  var n = Math.max(1, stage | 0);
  return n <= 4 ? 0 : Math.max(1, Math.floor((n - 4) / 4));
}

/** 结算一关击杀奖励，返回获得的 EXP */
function awardBossKill(stage){
  var inc = gameState.incursion;
  var gain = 0;
  var firstEver = !inc.killsEver[stage];
  var firstThis = !inc.killsThisRebirth[stage];

  inc.killsEver[stage] = true;
  inc.killsThisRebirth[stage] = true;

  /* 历史首杀额外送 AP（每关只有一次） */
  if (firstEver){
    addAp(AP_BOSS_FIRST);
    pushLog('第 ' + stage + ' 关历史首杀：+' + AP_BOSS_FIRST + ' AP', 'good');
  }

  if (firstEver) gain = bossExpFirst(stage);
  else if (firstThis) gain = bossExpRebirth(stage);
  else gain = 0;

  if (gain > 0){
    gain = Math.max(1, Math.floor(gain * expGainMul()));
    gameState.exp.current += gain;
    gameState.exp.total += gain;
  }

  if (stage > inc.bestStageThisRebirth) inc.bestStageThisRebirth = stage;

  challengeCheckProgress(stage);

  if (stage > inc.bestStageEver){
    var prevBest = inc.bestStageEver;
    inc.bestStageEver = stage;

    if (inc.bestStageEver >= 10 && !gameState.adventure.unlocked){
      gameState.adventure.unlocked = true;
      pushLog('幻想乡冒险与物品栏已解锁', 'good');
      toast('幻想乡冒险已解锁');
    }
    if (inc.bestStageEver >= MAGIC_UNLOCK_STAGE && prevBest < MAGIC_UNLOCK_STAGE){
      gameState.magic.current = magicCapEff();
      refreshMagicIdle();
      pushLog('魔力 / 红雾仪式 / 红魔馆已解锁', 'good');
      toast('魔力与红雾仪式已解锁');
    }
    if (inc.bestStageEver >= 32 && prevBest < 32){
      pushLog('魔法森林 · 泰坦「雾雨魔理沙」已解锁', 'good');
      toast('泰坦地图已解锁');
    }
    if (inc.bestStageEver >= NGU_UNLOCK_STAGE && prevBest < NGU_UNLOCK_STAGE){
      pushLog('永久 NGU（灵力线）已解锁——重生也不会清空的地方', 'good');
      toast('永久 NGU 已解锁');
    }
    if (inc.bestStageEver >= CHAL_UNLOCK_STAGE && prevBest < CHAL_UNLOCK_STAGE){
      pushLog('东方挑战模式已解锁', 'good');
      toast('挑战模式已解锁');
    }
    if (inc.bestStageEver >= SAKURA_UNLOCK_STAGE && prevBest < SAKURA_UNLOCK_STAGE){
      pushLog('白玉楼 · 西行妖已解锁（果实 45 / 49 / 53 / 57 / 61 / 65 逐颗开放）', 'good');
      toast('西行妖已解锁');
    }
    if (inc.bestStageEver >= MNGU_UNLOCK_STAGE && prevBest < MNGU_UNLOCK_STAGE){
      pushLog('魔力 NGU 已解锁 · 泰坦「西行寺幽幽子」出现', 'good');
      toast('魔力 NGU 已解锁');
    }
    if (inc.bestStageEver >= MONEY_UNLOCK_STAGE && prevBest < MONEY_UNLOCK_STAGE){
      pushLog('咲夜怀表 · Time Machine 已解锁', 'good');
      toast('怀表已解锁');
    }
    if (inc.bestStageEver >= 58 && prevBest < 58){
      pushLog('迷途竹林已开放', 'good');
      toast('迷途竹林已开放');
    }
    if (inc.bestStageEver >= PIT_UNLOCK_STAGE && prevBest < PIT_UNLOCK_STAGE){
      pushLog('博丽赛钱箱 · Money Pit 已解锁', 'good');
      toast('赛钱箱已解锁');
    }
    if (inc.bestStageEver >= 68 && prevBest < 68){
      pushLog('永远亭已开放', 'good');
      toast('永远亭已开放');
    }
    if (inc.bestStageEver >= 75 && prevBest < 75){
      pushLog('永夜异变 · 泰坦「辉夜 / 妹红」已解锁', 'good');
      toast('泰坦地图已解锁');
    }
    if (inc.bestStageEver >= REBIRTH_UNLOCK_STAGE && !inc.rebirthUnlocked){
      inc.rebirthUnlocked = true;
      gameState.rebirth.unlocked = true;
      pushLog('异变轮回已解锁', 'good');
      toast('异变轮回已解锁');
    }

    /* —— 风神录篇（82 / 90 / 95 / 100） —— */
    if (inc.bestStageEver >= 82 && prevBest < 82){
      pushLog('妖怪之山已开放（冒险地图 · 河童工程套）', 'good');
      toast('妖怪之山已开放');
    }
    if (inc.bestStageEver >= 90 && prevBest < 90){
      pushLog('守矢神社已开放（冒险地图 · 守矢套）', 'good');
      toast('守矢神社已开放');
    }
    if (inc.bestStageEver >= 95 && prevBest < 95){
      pushLog('泰坦 4 号「泄矢诹访子」已解锁（每 40 分钟一次）', 'good');
      toast('泰坦地图已解锁');
    }
    if (inc.bestStageEver >= 100 && prevBest < 100){
      pushLog('《风神录篇》通关：前 100 关贯通——地底深处还有一本账没算', 'good');
      toast('风神录篇通关');
    }
    if (inc.bestStageEver >= 108 && prevBest < 108){
      pushLog('旧地狱街道已开放（13 号冒险地图 · 旧地狱街道套）', 'good');
      toast('旧地狱街道已开放');
    }
    if (inc.bestStageEver >= 116 && prevBest < 116){
      pushLog('地灵殿已开放（14 号冒险地图 · 地灵殿套）', 'good');
      toast('地灵殿已开放');
    }
    if (inc.bestStageEver >= BOSS_COUNT && prevBest < BOSS_COUNT){
      pushLog('《地灵殿篇》通关：全 ' + BOSS_COUNT + ' 关贯通——地底太阳熄了，宝船升空了', 'good');
      toast('地灵殿篇通关');
    }

    /* —— 第三阶段《地灵殿篇》预留：102 信仰 / 110 奇迹 / 120 微调 ——
       BOSS_COUNT 目前为 100，这三个分支要等 101 关以后才会真正触发 */
    if (inc.bestStageEver >= FAITH_UNLOCK_STAGE && prevBest < FAITH_UNLOCK_STAGE){
      gameState.faith.current = faithCapEff();
      refreshFaithIdle();
      pushLog('信仰已解锁——左栏紫条开始跳动（信仰已回满）', 'good');
      toast('信仰已解锁');
    }
    if (inc.bestStageEver >= WISH_UNLOCK_STAGE && prevBest < WISH_UNLOCK_STAGE){
      pushLog('守矢奇迹已解锁：把灵力 / 魔力 / 信仰投进研究池', 'good');
      toast('守矢奇迹已解锁');
    }
    if (inc.bestStageEver >= HACK_UNLOCK_STAGE && prevBest < HACK_UNLOCK_STAGE){
      pushLog('隙间微调已解锁：信仰可以直接换成永久倍率', 'good');
      toast('隙间微调已解锁');
    }
  }

  storyDirty = true;
  return gain;
}

/** 进入下一关（通关第 10 关后回到第 1 关） */
function advanceStage(){
  var inc = gameState.incursion;
  var c = gameState.combat;

  if (inc.stage >= BOSS_COUNT){
    inc.cleared = true;
    inc.stage = 1;
    pushLog('全 ' + BOSS_COUNT + ' 关贯通，异变重临——自第 1 关重新开始', 'good');
  } else {
    inc.stage += 1;
  }

  c.bossStage = inc.stage;
  c.bossHp = bossMaxHp(inc.stage);
  c.atkAcc = 0;
  c.taunt = Math.floor(Math.random() * (currentBoss().taunts.length || 1));

  pushLog('第 ' + inc.stage + ' 关：「' + currentBoss().name + '」出现', '');
}

function onBossDefeated(){
  var inc = gameState.incursion;
  var stage = inc.stage;
  var boss = bossAt(stage);
  var gain = awardBossKill(stage);

  pushLog('击败「' + boss.name + '」' + (gain > 0 ? '，获得 ' + gain + ' EXP' : '（本轮奖励已领取）'), gain > 0 ? 'good' : '');

  advanceStage();
}

/**
 * 核爆：连续瞬秒满足「攻击 ≥ 血量×1.5 且 防御 ≥ 攻击×1.5」的关卡，
 * 正常结算首杀与本轮 EXP，直到遇到打不过的 Boss 停下。
 */
function nukeRun(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用核爆'); return; }
  var inc = gameState.incursion;
  var c = gameState.combat;
  var atk = bossFightAtk();
  var def = getTotals().def * (1 + equipBonus().bossDefPct / 100);

  var broke = 0;
  var gain = 0;
  var guard = 0;

  while (guard++ < 200){
    var stage = inc.stage;
    var hp = bossMaxHp(stage);
    var bAtk = bossAtk(stage);

    if (!(atk >= hp * 1.5 && def >= bAtk * 1.5)) break;

    gain += awardBossKill(stage);
    broke++;
    advanceStage();
  }

  c.playerHp = playerMaxHp();

  if (broke > 0){
    pushLog('核爆连破 ' + broke + ' 关，获得 ' + gain + ' EXP', 'good');
    toast('核爆连破 ' + broke + ' 关，+' + gain + ' EXP');
  } else {
    var need = bossMaxHp(inc.stage);
    pushLog('核爆失败：需要攻击 ≥ ' + fmt(Math.ceil(need * 1.5)) + ' 且防御 ≥ ' + fmt(Math.ceil(bossAtk(inc.stage) * 1.5)), 'bad');
    toast('数值不足，无法核爆第 ' + inc.stage + ' 关');
  }
  return broke;
}

function onPlayerDefeated(){
  var c = gameState.combat;
  c.fighting = false;
  c.playerHp = 0;
  c.atkAcc = 0;
  pushLog('被「' + currentBoss().name + '」击败，退出战斗等待恢复', 'bad');

  /* 40% 概率追加一句战败吐槽 */
  if (Math.random() < 0.4){
    pushLog(DEFEAT_TAUNTS[Math.floor(Math.random() * DEFEAT_TAUNTS.length)], 'bad');
  }
}

function stepCombat(dt){
  var c = gameState.combat;
  var maxHp = playerMaxHp();

  if (c.playerHp > maxHp) c.playerHp = maxHp;
  if (c.playerHp < 0) c.playerHp = 0;

  /* Boss 自然回血：战斗中与脱战后都按 2%/秒 恢复，防止反复复活磨血 */
  syncBossState();
  var bMax = bossMaxHp(c.bossStage);
  if (c.bossHp > 0 && c.bossHp < bMax){
    c.bossHp = Math.min(bMax, c.bossHp + bMax * 0.02 * dt);
  }

  if (c.fighting){
    syncBossState();
    c.atkAcc += dt;

    var guard = 0;
    while (c.atkAcc >= COMBAT_INTERVAL && c.fighting && guard++ < 200){
      c.atkAcc -= COMBAT_INTERVAL;
      combatExchange();
    }
  } else {
    c.atkAcc = 0;
    if (c.playerHp < maxHp){
      c.playerHp = Math.min(maxHp, c.playerHp + maxHp * HP_REGEN_RATE * dt);
    }
    if (c.auto && maxHp > 0 && c.playerHp >= maxHp - 0.001){
      startFight(true);
    }
  }

  if (c.playerHp > playerMaxHp()) c.playerHp = playerMaxHp();
}

/* ---------- 异变轮回 ---------- */
function rebirthMinutes(){
  return Math.max(0, gameState.rebirth.elapsed) / 60;
}

/** 时间系数：0~3 分钟 0 → 0.1；3~30 分钟 0.1 → 0.75；30~60 分钟 0.75 → 1.0 封顶 */
/**
 * 轮回时间系数（0 ~ 1）
 * 前 5 分钟直接为 0：3 分钟刷一次的「短轮回套利」曾让每小时收益远超挂满 1 小时，
 * 现在改为 5 → 60 分钟的二次曲线，60 分钟封顶 1.0，
 * 让「挂满一小时」始终是单位时间收益最高、也最省心的玩法。
 */
function rebirthTimeFactor(minutes){
  minutes = Math.max(0, minutes || 0);
  if (minutes <= 5) return 0;
  if (minutes >= 60) return 1;
  var x = (minutes - 5) / 55;
  return x * x;
}

function rebirthMult(){
  var tf = rebirthTimeFactor(rebirthMinutes());
  var best = gameState.incursion.bestStageThisRebirth;
  var bossBonus = 0.08 * Math.pow(best, 1.05);
  var reso = 1 + nguEffects().resonatePct / 100;   // 异变共鸣 NGU
  return Math.max(1, (1 + bossBonus * tf) * reso);
}

function rebirthNewNumber(){
  return gameState.rebirth.number * rebirthMult();
}

/** 轮回减耗倍率：本轮该修行项等级越高，永久能耗越低（预览与实际结算共用） */
function rebirthReduceMul(level){
  var lv = level | 0;
  if (lv >= 2000) return 0.75;
  if (lv >= 500) return 0.82;
  if (lv >= 50) return 0.88;
  return 1;
}

/** 本轮升过级的修行项数量（等级重置后 >0 即代表本轮升过级） */
function upgradedCount(){
  var n = 0;
  for (var i = 0; i < ALL_IDS.length; i++){
    if (gameState.training[ALL_IDS[i]].level > 0) n++;
  }
  return n;
}

function doRebirth(){
  if (challengeActiveChallenge()){ toast('挑战进行中，请先完成或放弃挑战'); return; }
  var inc = gameState.incursion;
  var reb = gameState.rebirth;
  var mult = rebirthMult();
  var oldNumber = reb.number;
  var newNumber = oldNumber * mult;

  if (mult <= 1.0001){
    toast('增长倍数不足，先推进更多关卡或延长本轮时间');
    return;
  }

  reb.number = newNumber;
  reb.count += 1;
  reb.elapsed = 0;

  /* 修行重置 + 减耗 */
  for (var i = 0; i < ALL_IDS.length; i++){
    var t = gameState.training[ALL_IDS[i]];
    if (t.level > 0){
      /* 本轮等级越高，永久减耗越猛：50 / 500 / 2000 级三档（与预览共用 rebirthReduceMul） */
      var mul = rebirthReduceMul(t.level);
      if (mul < 1) t.capReduction = Math.max(0.0001, t.capReduction * mul);
    }
    t.level = 0;
    t.progress = 0;
    t.alloc = 0;
  }

  gameState.energy.current = 0;

  /* NGU：只回收已分配灵力，等级与进度永久保留 */
  for (var nk in gameState.ngu){
    gameState.ngu[nk].alloc = 0;
  }
  for (var mk in gameState.nguMagic){
    gameState.nguMagic[mk].alloc = 0;
  }

  /* 魔力与红雾：回收已分配魔力，重置仪式等级与红雾存量 */
  gameState.magic.current = 0;
  for (var bk in gameState.blood.rituals){
    gameState.blood.rituals[bk].level = 0;
    gameState.blood.rituals[bk].progress = 0;
    gameState.blood.rituals[bk].alloc = 0;
  }
  gameState.blood.total = Math.floor(gameState.blood.total * bloodPerkEffects().thriftPct / 100);   // 红雾节流术保留
  gameState.blood.numberMult = 1;
  gameState.sakura.voidMult = 1;   // 虚数之果：本轮有效，重生重置
  gameState.blood.dropBonus = 0;

  /* 怀表：等级与赛钱清零，赛钱箱冷却/投币记录跨重生保留 */
  var ms = moneyState();
  ms.current = 0;
  ms.speedLv = 0; ms.speedProg = 0; ms.speedAlloc = 0;
  ms.multLv = 0; ms.multProg = 0; ms.multAlloc = 0;

  /* 信仰：清空存量与所有分配；奇迹/微调的等级与进度永久保留 */
  gameState.faith.current = 0;
  if (gameState.wish){ gameState.wish.eAlloc = 0; gameState.wish.mAlloc = 0; gameState.wish.fAlloc = 0; }
  if (gameState.hack){ for (var hk in gameState.hack.alloc) gameState.hack.alloc[hk] = 0; }
  refreshFaithIdle();
  refreshMagicIdle();

  refreshIdle();

  /* 推图重置 */
  inc.stage = 1;
  inc.bestStageThisRebirth = 0;
  inc.killsThisRebirth = {};
  inc.cleared = false;

  /* 战斗重置 */
  var c = gameState.combat;
  c.fighting = false;
  c.auto = false;
  c.atkAcc = 0;
  c.bossStage = 1;
  c.bossHp = bossMaxHp(1);
  c.playerHp = Math.min(c.playerHp, playerMaxHp());

  pushLog('异变轮回：Number ×' + fmtMult(oldNumber) + ' → ×' + fmtMult(newNumber), 'good');

  updateUI();
  saveGame(true);
  toast('轮回完成，Number 增长 ×' + fmtMult(mult));
}

/* ---------- 经验商店：单价 / 限购 ---------- */
function shopBought(id){
  var n = gameState.expShop.purchased[id];
  return (typeof n === 'number' && isFinite(n)) ? Math.max(0, Math.floor(n)) : 0;
}

/** 第（已买 + offset + 1）次的单价：支持阶梯价 */
function shopUnitCost(item, offset){
  var b = shopBought(item.id) + (offset || 0);
  if (typeof item.costOf === 'function') return Math.max(1, Math.floor(item.costOf(b)));
  return item.cost;
}

/** 还能买几次（无上限时返回 Infinity） */
function shopRemaining(item){
  if (!item.maxBought) return Infinity;
  return Math.max(0, item.maxBought - shopBought(item.id));
}

/** count 次的总价（自动按阶梯累加，并裁到剩余次数） */
function shopTotalCost(item, count){
  var sum = 0;
  var left = shopRemaining(item);
  for (var i = 0; i < count && i < left; i++) sum += shopUnitCost(item, i);
  return sum;
}

/** 当前 EXP 最多能买几次 */
function shopMaxAffordable(item){
  var exp = gameState.exp.current;
  var left = shopRemaining(item);
  var n = 0;
  while (n < left && n < 999){
    var c = shopUnitCost(item, n);
    if (c > exp) break;
    exp -= c;
    n++;
  }
  return n;
}

function buyShop(id, count){
  var item = null;
  for (var i = 0; i < SHOP_ITEMS.length; i++){
    if (SHOP_ITEMS[i].id === id) item = SHOP_ITEMS[i];
  }
  if (!item) return;

  count = Math.max(1, Math.floor(count || 1));

  var left = shopRemaining(item);
  if (left <= 0){
    toast('「' + item.name + '」已经买满了');
    return;
  }
  if (count > left) count = left;

  var cost = shopTotalCost(item, count);
  if (gameState.exp.current < cost){
    toast('EXP 不足（需要 ' + fmt(cost) + '）');
    return;
  }

  gameState.exp.current -= cost;
  gameState.stats.totalExpSpent = (gameState.stats.totalExpSpent || 0) + cost;
  for (var k = 0; k < count; k++) item.apply();
  gameState.expShop.purchased[id] = shopBought(id) + count;

  invSigCache = '';
  invShellSig = '';
  refreshIdle();
  updateUI();
  toast('已购买「' + item.name + '」×' + count);
}

/* ---------------------------------------------------------
   4.6 幻想乡冒险 / 物品栏与 Lv.100 装备
   --------------------------------------------------------- */

var EQUIP_MAX_LEVEL = 100;

/* ---------- 背包容量 / 饰品槽 ---------- */

/** 当前背包格数（16 ~ 40） */
function bagSize(){
  var n = (gameState && gameState.inventory) ? gameState.inventory.bagSize : BAG_MIN;
  if (typeof n !== 'number' || !isFinite(n)) n = BAG_MIN;
  return Math.max(BAG_MIN, Math.min(bagSizeCap(), Math.floor(n)));
}

/** 当前饰品槽数（1 ~ 3） */
function trinketSlotCount(){
  var n = (gameState && gameState.inventory) ? gameState.inventory.trinketSlots : 1;
  if (typeof n !== 'number' || !isFinite(n)) n = 1;
  return Math.max(1, Math.min(TRINKET_MAX, Math.floor(n)));
}

/** 指定数量时的饰品槽 id 列表 */
function trinketIdsFor(count){
  var n = Math.floor(Number(count));
  if (!isFinite(n)) n = 1;
  n = Math.max(1, Math.min(TRINKET_MAX, n));
  var out = [];
  for (var i = 0; i < n; i++) out.push(i === 0 ? 'trinket' : 'trinket' + (i + 1));
  return out;
}

/** 已解锁的饰品槽 id 列表 */
function trinketSlotIds(){
  return trinketIdsFor(trinketSlotCount());
}

/** 槽位 id → 基础部位（trinket2 / trinket3 都算饰品） */
function slotBase(id){
  return (id === 'trinket' || id === 'trinket2' || id === 'trinket3') ? 'trinket' : id;
}

/** 按已解锁饰品槽数生成的装备槽定义 */
function equipSlotDefs(){
  var out = [];
  var ids = trinketSlotIds();
  for (var i = 0; i < EQUIP_SLOTS.length; i++){
    var sl = EQUIP_SLOTS[i];
    if (sl.id !== 'trinket'){ out.push(sl); continue; }
    for (var t = 0; t < ids.length; t++){
      out.push({
        id: ids[t],
        base: 'trinket',
        name: ids.length > 1 ? ('饰品 ' + (t + 1)) : '饰品'
      });
    }
  }
  return out;
}

/** 同名饰品是否已戴在别的饰品槽：返回冲突槽位 id 或 null */
function trinketConflictSlot(itemId, skipSlot){
  var ids = trinketSlotIds();
  var eq = gameState.inventory.equipped;
  for (var i = 0; i < ids.length; i++){
    if (skipSlot && ids[i] === skipSlot) continue;
    var it = eq[ids[i]];
    if (it && it.id === itemId) return ids[i];
  }
  return null;
}

/** 这件装备该进哪个槽：饰品优先空槽；返回 null 表示同名饰品已穿戴 */
function pickSlotFor(base, itemId){
  if (base !== 'trinket') return base;
  if (trinketConflictSlot(itemId, null)) return null;
  var ids = trinketSlotIds();
  for (var i = 0; i < ids.length; i++){
    if (!gameState.inventory.equipped[ids[i]]) return ids[i];
  }
  return ids[0];
}


/* 三套东方装备
   gb = 词条的 Lv.0 基础百分比，实际值 = gb × (1 + level × 0.01)
   （神社套约 +2% 起步、冰精套约 +4% 起步、红魔套约 +8% 起步） */




/* ---------- 装备属性 ---------- */
function itemStat(base, level){
  return Math.floor(base * (1 + Math.max(0, Math.min(EQUIP_MAX_LEVEL, level)) * 0.01));
}

/** 已穿戴装备提供的全局加成（百分比按等级线性缩放） */
function equipBonus(){
  /* 红白无装挑战：装备属性与词条全部失效 */
  if (challengeBonus().gearDisabled){
    return {
      power:0, toughness:0,
      mainAtkPct:0, mainDefPct:0,
      capPct:0, powerPct:0, barsPct:0,
      magicCapPct:0, magicPowerPct:0,
      bossAtkPct:0, bossDefPct:0, dropPct:0,
      nguSpeedPct:0, expPct:0, bloodPct:0,
      hpRegenPct:0, sakuraSeedPct:0, moneyPct:0, watchPct:0,
      faithCapPct:0, faithPowerPct:0, faithBarsPct:0, wishPct:0, hackPct:0
    };
  }
  var out = {
    power:0, toughness:0,
    mainAtkPct:0, mainDefPct:0,
    capPct:0, powerPct:0, barsPct:0,
    magicCapPct:0, magicPowerPct:0,
    bossAtkPct:0, bossDefPct:0, dropPct:0,
    nguSpeedPct:0, expPct:0, bloodPct:0,
    hpRegenPct:0, sakuraSeedPct:0, moneyPct:0, watchPct:0,
    faithCapPct:0, faithPowerPct:0, faithBarsPct:0, wishPct:0, hackPct:0
  };
  var eq = gameState.inventory.equipped;

  for (var slot in eq){
    var item = eq[slot];
    if (!item) continue;
    var def = ITEM_MAP[item.id];
    if (!def) continue;

    var lv = Math.max(0, Math.min(EQUIP_MAX_LEVEL, item.level | 0));
    out.power += itemStat(def.base.power, lv) + itemBoostP(item);
    out.toughness += itemStat(def.base.toughness, lv) + itemBoostT(item);

    var g = def.gb || {};
    var k = 1 + lv * 0.01;   // 词条 = 基础值 × (1 + 等级 × 1%)，Lv.0 也保证为正
    out.mainAtkPct    += (g.mainAtkPct || 0) * k;
    out.mainDefPct    += (g.mainDefPct || 0) * k;
    out.capPct        += (g.capPct || 0) * k;
    out.powerPct      += (g.powerPct || 0) * k;
    out.barsPct       += (g.barsPct || 0) * k;
    out.magicCapPct   += (g.magicCapPct || 0) * k;
    out.magicPowerPct += (g.magicPowerPct || 0) * k;
    out.bossAtkPct    += (g.bossAtkPct || 0) * k;
    out.bossDefPct    += (g.bossDefPct || 0) * k;
    out.dropPct       += (g.dropPct || 0) * k;
    out.nguSpeedPct   += (g.nguSpeedPct || 0) * k;
    out.expPct        += (g.expPct || 0) * k;
    out.bloodPct      += (g.bloodPct || 0) * k;
    out.hpRegenPct    += (g.hpRegenPct || 0) * k;
    out.sakuraSeedPct += (g.sakuraSeedPct || 0) * k;
    out.moneyPct      += (g.moneyPct || 0) * k;
    out.watchPct      += (g.watchPct || 0) * k;
    out.faithCapPct   += (g.faithCapPct || 0) * k;
    out.faithPowerPct += (g.faithPowerPct || 0) * k;
    out.faithBarsPct  += (g.faithBarsPct || 0) * k;
    out.wishPct       += (g.wishPct || 0) * k;
    out.hackPct       += (g.hackPct || 0) * k;
  }

  /* 套装满级永久加成 */
  if (gameState.setBonus.shrine) out.capPct += 20;
  if (gameState.setBonus.red){
    out.bossAtkPct += 30;
    out.bossDefPct += 30;
  }
  if (gameState.setBonus.titan) out.nguSpeedPct += 25;
  if (gameState.setBonus.youmu) out.bloodPct += 50;
  if (gameState.setBonus.meikai) out.expPct += 25;
  if (gameState.setBonus.sellout) out.bloodPct += 30;   // 红色之心 Lv.100 图鉴被动
  if (gameState.setBonus.eternity){                      // 永夜蓬莱藏品：赛钱 +50% / EXP +25%
    out.moneyPct += 50;
    out.expPct += 25;
  }
  if (gameState.setBonus.suwako){                        // 土著神秘宝：信仰效率 +40% / 微调 +25% / Boss 攻防 +35%
    out.faithPowerPct += 40;
    out.hackPct += 25;
    out.bossAtkPct += 35;
    out.bossDefPct += 35;
  }
  if (gameState.setBonus.misc3){                         // 风神奇物志：信仰恢复 +30% / 奇迹 +20% / EXP +25%
    out.faithBarsPct += 30;
    out.wishPct += 20;
    out.expPct += 25;
  }
  if (gameState.setBonus.jigoku){                        // 旧地狱街道套：掉率 +12% / 冒险生命回复 +20%
    out.dropPct += 12;
    out.hpRegenPct += 20;
  }
  if (gameState.setBonus.chireiden){                     // 地灵殿套：EXP +15% / NGU 速度 +12%
    out.expPct += 15;
    out.nguSpeedPct += 12;
  }
  if (gameState.setBonus.misc4){                         // 地灵殿收集套装：地底核能红利（EXP +25%，乘区在 getTotals）
    out.expPct += 25;
  }
  if (gameState.setBonus.koishi){                        // 无意识套：Boss 攻防 +40% / NGU +30% / 掉率 +20%
    out.bossAtkPct += 40;
    out.bossDefPct += 40;
    out.nguSpeedPct += 30;
    out.dropPct += 20;
  }

  return out;
}

/** 冒险四维：韧性直接换算血量上限与回血（NGU 原版） */
/** 冒险生命回复倍率（装备「冒险生命回复%」词条：自然回复与灵力回复共享） */
function advHpRegenMul(){
  return 1 + (equipBonus().hpRegenPct || 0) / 100;
}

/** 全来源 EXP 倍率（装备词条 + 魔力 NGU 境界洞察） */
function expGainMul(){
  return (1 + (((equipBonus().expPct || 0) + nguMagicEffects().expPct + achBonus().expPct +
    challengeBonus().expPct + bloodPerkEffects().expPct) / 100)) * selloutExpMul() * hackMul('h_exp');
}

function adventureStats(){
  var eq = equipBonus();
  var b = gameState.adventure.base;
  var m = (gameState.setBonus.ice ? 1.2 : 1) * (gameState.setBonus.youmu ? 1.25 : 1);
  var nguMul = 1 + nguEffects().advPct / 100;

  var wMul = wishAdvMul() * hackMul('h_adv');   // 御柱体魄 × 境界肉体调律
  var power = Math.floor((b.power + eq.power) * m * nguMul * wMul);
  var tough = Math.floor((b.toughness + eq.toughness) * m * nguMul * wMul);

  return {
    power: power,
    toughness: tough,
    maxHp: Math.floor(b.maxHp * m) + Math.floor(tough * 5),
    regen: ((b.regen * m) + Number((tough * 0.15).toFixed(1))) * (1 + (eq.hpRegenPct || 0) / 100)
  };
}

/** 装备后的有效灵力上限 / 效率 */
function energyCapEff(){
  var cb = challengeBonus();
  if (cb.cirnoLock) return 99;   // ⑨⑨！
  return gameState.energy.cap * (1 + (equipBonus().capPct + cb.capPct) / 100);
}

function energyPowerEff(){
  return gameState.energy.power * (1 + equipBonus().powerPct / 100);
}

/** 灵力恢复（含 ⑨号勋章 等恢复词条） */
function energyBarsEff(){
  return gameState.energy.bars * (1 + equipBonus().barsPct / 100);
}

/** 魔力上限 / 效率（含红魔套词条） */
function magicCapEff(){
  var cb = challengeBonus();
  if (cb.cirnoLock) return 99;   // ⑨⑨！
  return gameState.magic.cap * (1 + (equipBonus().magicCapPct + cb.magicCapPct) / 100);
}

function magicPowerEff(){
  return gameState.magic.power * (1 + equipBonus().magicPowerPct / 100);
}

/* ---------- 冒险：地图 ---------- */
function zoneUnlocked(z){
  var def = ZONES[z];
  if (!def) return false;
  return gameState.incursion.bestStageEver >= (def.unlockStage || 0);
}

/** 推荐无伤挂机韧性 = 该区域最强怪物 Power × 2 */
function zoneRecommendedTough(zone){
  if (!zone || zone.safe) return 0;
  if (zone.titan){
    var t = titanByZone(zone.id);
    if (!t) return 0;
    /* 双子宿敌按「最凶形态」算：妹红攻高，无伤需求以最高 power 为准 */
    var maxPow = t.power || 0;
    if (t.forms){
      for (var fi = 0; fi < t.forms.length; fi++){
        if ((t.forms[fi].power || 0) > maxPow) maxPow = t.forms[fi].power;
      }
    }
    return maxPow * 2;
  }
  var maxPower = zone.power ? zone.power[1] : 0;
  return maxPower * 2;
}

/** 泰坦大招受击反馈：战斗框震动 + 血条淡红闪烁 */
var advShakeTimer = null;

function advHitShake(){
  var box = document.querySelector('#view-adventure .battle-card');
  var hpBar = document.querySelector('#view-adventure .fighter .hpbar');
  if (!box && !hpBar) return;

  var targets = [];
  if (box) targets.push(box);
  if (hpBar) targets.push(hpBar);

  for (var i = 0; i < targets.length; i++){
    targets[i].classList.remove('hit-shake');
    void targets[i].offsetWidth;   // 强制回流，动画才能重播
    targets[i].classList.add('hit-shake');
  }

  if (advShakeTimer) clearTimeout(advShakeTimer);
  advShakeTimer = setTimeout(function(){
    for (var j = 0; j < targets.length; j++) targets[j].classList.remove('hit-shake');
    advShakeTimer = null;
  }, 400);
}

function goZone(z){
  var a = gameState.adventure;
  z = Math.max(0, Math.min(ZONES.length - 1, z | 0));
  if (!zoneUnlocked(z)){
    toast('「' + ZONES[z].name + '」尚未解锁');
    return;
  }
  a.zone = z;
  a.monster = null;
  a.respawn = 0;
  a.monsterAtkCd = 0;
  if (z > 0) a.lastZone = z;
  var st = adventureStats();
  if (a.hp > st.maxHp) a.hp = st.maxHp;
}

function switchZone(dir){
  var a = gameState.adventure;
  var z = a.zone + dir;
  while (z >= 0 && z < ZONES.length && !zoneUnlocked(z)) z += dir;
  if (z < 0 || z >= ZONES.length) return;
  goZone(z);
}

function randRange(pair){
  return pair[0] + Math.floor(Math.random() * (pair[1] - pair[0] + 1));
}

/* ---------- 定时泰坦：查找与状态 ---------- */
function titanByZone(zoneId){
  for (var i = 0; i < TITANS.length; i++){
    if (TITANS[i].zone === zoneId) return TITANS[i];
  }
  return null;
}

function titanById(id){
  for (var i = 0; i < TITANS.length; i++){
    if (TITANS[i].id === id) return TITANS[i];
  }
  return null;
}

/** 双子宿敌：按累计击杀数交替现身（偶数辉夜 / 奇数妹红） */
function titanForm(def){
  if (!def || !def.forms || !def.forms.length) return null;
  var kills = (titanState(def).kills | 0);
  return def.forms[kills % def.forms.length];
}

function titanState(def){
  var list = gameState.adventure.titans;
  if (!list) list = gameState.adventure.titans = {};
  if (!list[def.id]) list[def.id] = { kills:0, cooldown:0, autoKill:false };
  return list[def.id];
}

function spawnMonster(){
  var a = gameState.adventure;
  var z = ZONES[a.zone];
  if (!z || z.safe) return;

  /* 泰坦：固定数值，不随机 */
  if (z.titan){
    var tdef = titanByZone(z.id);
    if (!tdef) return;
    if (titanState(tdef).cooldown > 0) return;   // 冷却期间不出场

    var form = titanForm(tdef);
    var src = form || tdef;
    a.monster = {
      name: src.name,
      hp: src.hp,
      maxHp: src.hp,
      power: src.power,
      toughness: src.toughness,
      isTitan: true,
      titanId: tdef.id,
      formKey: form ? form.key : '',
      atkCount: 0,
      skillEvery: src.skillEvery,
      skillMult: src.skillMult,
      skillHeal: src.skillHeal,
      skillLog: src.skillLog
    };
    a.monsterAtkCd = 1.5;
    a.atkCd = 0.4;
    pushAdvLog('「' + src.name + '」挡在了面前。' + (form ? '（' + form.kind + '）' : ''), 'bad');
    return;
  }

  var name = z.monsters[Math.floor(Math.random() * z.monsters.length)];
  var hp = randRange(z.hp);
  a.monster = {
    name: name,
    hp: hp,
    maxHp: hp,
    power: randRange(z.power),
    toughness: randRange(z.tough)
  };
  a.monsterAtkCd = 1.2;
  a.atkCd = 0.3;
}

/* ---------- 冒险：日志 ---------- */
function pushAdvLog(text, kind){
  var a = gameState.adventure;
  if (!a.log) a.log = [];
  a.log.unshift({ t: Date.now(), text: String(text), kind: kind || '' });
  if (a.log.length > 40) a.log.length = 40;
  advLogDirty = true;
}

var advLogDirty = true;

/* ---------- 冒险：伤害公式（NGU 原版） ---------- */
function advDamage(power, toughness){
  return Math.max(1, Math.floor(power * (0.85 + Math.random() * 0.3) - toughness * 0.5));
}

/* ---------- 冒险：技能 ---------- */
function skillReady(id){
  var a = gameState.adventure;
  return (a.cd[id] || 0) <= 0;
}

function useSkill(id){
  var a = gameState.adventure;
  var st = adventureStats();
  var sk = null;
  for (var i = 0; i < ADV_SKILLS.length; i++) if (ADV_SKILLS[i].id === id) sk = ADV_SKILLS[i];
  if (!sk) return false;

  /* 终极符卡等有解锁门槛的技能 */
  if (sk.unlockStage && gameState.incursion.bestStageEver < sk.unlockStage) return false;
  if (!skillReady(id)) return false;
  if (!a.monster && (sk.kind === 'dmg' || sk.kind === 'charge')) return false;

  if (sk.kind === 'dmg'){
    var tough = a.monster.toughness || 0;
    if (sk.pierce) tough = tough * (1 - sk.pierce);   // 破防穿刺：无视部分韧性
    var dmg = Math.floor(advDamage(st.power, tough) * sk.mult);

    if (a.charge){                                    // 蓄力：这一击翻倍
      dmg = Math.floor(dmg * 2);
      a.charge = 0;
      pushAdvLog('蓄力释放——「' + sk.name + '」伤害 ×2！', 'good');
    }

    a.monster.hp -= dmg;
    a.cd[id] = sk.cd;
    a.atkCd = 0.35;

    /* 战报可见性：挂机时也能看出 AI 在放招（同技能 6 秒内只记一条） */
    if (!a.logT) a.logT = {};
    var nowT = Date.now();
    if (!a.logT[id] || nowT - a.logT[id] > 6000){
      a.logT[id] = nowT;
      pushAdvLog('「' + sk.name + '」造成 ' + fmt(dmg) + ' 伤害', '');
    }

    if (a.monster.hp <= 0){
      a.monster.hp = 0;
      onMonsterKilled();
    }
  } else if (sk.kind === 'charge'){
    a.charge = 1;
    a.cd[id] = sk.cd;
    a.atkCd = 0.35;
    pushAdvLog('进入【蓄力】状态：下一次攻击技能伤害 ×2', 'good');
  } else if (sk.kind === 'guard'){
    a.guardTimer = 3;
    a.cd[id] = sk.cd;
    a.atkCd = 0.35;
    pushAdvLog('展开结界，3 秒内受到伤害减半', '');
  } else if (sk.kind === 'heal'){
    var heal = Math.floor(st.maxHp * 0.15 * advHpRegenMul());
    a.hp = Math.min(st.maxHp, a.hp + heal);
    a.cd[id] = sk.cd;
    a.atkCd = 0.35;
    pushAdvLog('灵力回复，恢复 ' + fmt(heal) + ' 点生命', 'good');
  }
  flashSkill(id);
  return true;
}

/** 技能按钮闪一下，让「到底放没放」一目了然 */
function flashSkill(id){
  var host = E('skill-grid');
  if (!host) return;
  var btn = host.querySelector('button[data-skill="' + id + '"]');
  if (!btn) return;
  btn.classList.add('cast');
  setTimeout(function(){ btn.classList.remove('cast'); }, 280);
}

/* ---------- 冒险：击杀与掉落 ---------- */

/** 地图掉落池：本图套装全部件 + 同区域的「幻想乡奇物志」散件（各占 1 份，等概率） */
var DROP_POOL_CACHE = {};
function zoneDropPool(z){
  if (!z || !z.setKey) return [];
  var cached = DROP_POOL_CACHE[z.id];
  if (cached) return cached;

  var pool = [];
  var set = EQUIP_SETS[z.setKey];
  var i;
  if (set){
    for (i = 0; i < set.items.length; i++) pool.push(set.items[i]);
  }

  /* 散件池：幻想乡奇物志(misc) + 永夜奇物志(misc2) 都按 zone 混入 */
  var miscSets = ['misc', 'misc2', 'misc3', 'misc4'];
  for (var s = 0; s < miscSets.length; s++){
    var miscSet = EQUIP_SETS[miscSets[s]];
    if (!miscSet) continue;
    for (i = 0; i < miscSet.items.length; i++){
      if (miscSet.items[i].zone === z.id) pool.push(miscSet.items[i]);
    }
  }

  DROP_POOL_CACHE[z.id] = pool;
  return pool;
}

function onMonsterKilled(){
  var a = gameState.adventure;
  var m = a.monster;
  var z = ZONES[a.zone];
  if (!m || !z) return;

  gameState.stats.totalMonstersKilled = (gameState.stats.totalMonstersKilled || 0) + 1;
  pushAdvLog('击败「' + m.name + '」', 'good');

  /* 泰坦走专属结算 */
  if (m.isTitan){
    onTitanKilled(titanById(m.titanId), false);
    a.monster = null;
    a.respawn = 0;
    return;
  }

  var eq = equipBonus();
  var ngu = nguEffects();

  /* 区域头目（每图最后一只）判定：装备掉落享受 1.5 倍基础掉率 */
  var isBossMob = z.monsters.length > 0 && z.monsters[z.monsters.length - 1] === m.name;
  var baseDrop = (z.dropRate || 0) * (isBossMob ? BOSS_DROP_MULT : 1);

  /* 掉率：基础 × (1 + NGU 寻宝直觉) × (1 + 装备掉率词条 + 奇物志) + 各来源加算 */
  var setDropPct = (gameState.setBonus.misc ? MISC_SET_DROP : 0) +
                   (gameState.setBonus.misc2 ? 15 : 0);
  var rate = baseDrop * (1 + ngu.luckPct / 100) * (1 + (eq.dropPct + setDropPct) / 100)
             * selloutDropMul()
             + (gameState.blood.dropBonus || 0) / 100 + (gameState.sakura.luckPct || 0) / 100
             + achBonus().dropPct / 100;
  if (rate > 1) rate = 1;

  if (z.setKey && Math.random() < rate){
    var pool = zoneDropPool(z);
    var def = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (def){
      var ok = addItem({ id: def.id, level: 0 });
      if (ok) pushAdvLog('掉落「' + def.name + '」Lv.0', (def.setKey === 'misc' || def.setKey === 'misc2' || def.setKey === 'misc3') ? 'lucky' : 'good');
      else pushAdvLog('背包已满，丢弃「' + def.name + '」', 'bad');
    }
  }

  /* 小概率 EXP：普通小怪 3%，区域头目（每图第 4 只）15% */
  var expTable = isBossMob
    ? { 1:1, 2:3, 3:6, 5:15, 7:30, 8:50, 10:90, 11:160, 13:260, 14:420 }
    : { 1:1, 2:2, 3:4, 5:8, 7:16, 8:28, 10:50, 11:90, 13:150, 14:240 };
  var baseExp = expTable[z.id] || 0;

  if (baseExp > 0 && Math.random() < (isBossMob ? 0.15 : 0.03)){
    var lucky = Math.max(1, Math.floor(baseExp * expGainMul()));
    gameState.exp.current += lucky;
    gameState.exp.total += lucky;
    pushAdvLog('【幸运！】击败 ' + m.name + ' 额外获得 +' + lucky + ' EXP！', 'lucky');
  }

  /* 强化石：普通 22% / 区域头目 50%（独立掉率，不挤占装备） */
  if (Math.random() < (isBossMob ? STONE_DROP_BOSS : STONE_DROP_NORMAL)){
    dropStone(z.stoneTier || 1);
  }

  a.monster = null;
  a.respawn = respawnTime();
}

/* ---------- 泰坦：结算 / 自动退治 ---------- */
function titanAutoUnlocked(def){
  var st = adventureStats();
  var t = titanState(def);
  return (t.kills | 0) >= def.autoKills &&
         st.power >= def.autoPower &&
         st.toughness >= def.autoTough;
}

function onTitanKilled(def, isAuto){
  if (!def) return;
  var t = titanState(def);

  /* 先按击杀前的计数判定形态，再累加 */
  var form = titanForm(def);
  var tName = form ? form.name : def.name;

  t.kills = (t.kills | 0) + 1;
  t.cooldown = titanCooldownEff(def);

  var eq = equipBonus();
  var baseExp = def.expBase + Math.min(def.expCap, t.kills * def.expStep);
  var exp = Math.floor(baseExp * expGainMul());
  gameState.exp.current += exp;
  gameState.exp.total += exp;

  pushAdvLog((isAuto ? '自动退治' : '击败') + '泰坦「' + tName + '」，获得 ' + exp + ' EXP', 'good');

  var apGain = def.ap || AP_TITAN;
  addAp(apGain);
  pushAdvLog('泰坦掉落了 ' + apGain + ' AP', 'lucky');

  var set = EQUIP_SETS[def.setKey];
  var titanDrop = Math.min(1, (def.dropRate || 0) * selloutDropMul());
  if (set && Math.random() < titanDrop){
    var dropId = null;
    if (form && form.dropIds && form.dropIds.length){
      dropId = form.dropIds[Math.floor(Math.random() * form.dropIds.length)];
    } else {
      dropId = set.items[Math.floor(Math.random() * set.items.length)].id;
    }
    var item = { id: dropId, level: 0, boostPower: 0, boostToughness: 0 };
    var dropName = ITEM_MAP[item.id].name;
    if (addItem(item)) pushAdvLog('泰坦掉落「' + dropName + '」Lv.0', 'good');
    else pushAdvLog('背包已满，丢弃「' + dropName + '」', 'bad');
  }


  /* 泰坦必掉 1 颗灵石 */
  var stoneTier = (ZONES[def.zone] && ZONES[def.zone].stoneTier) || 3;
  var stoneCount = 1;   // 泰坦必掉 1 颗
  for (var si = 0; si < stoneCount; si++) dropStone(stoneTier);
  pushAdvLog(def.awayText + '，' + Math.round(def.cooldown / 60) + ' 分钟后才会再来。', '');
}

function onAdventureDeath(){
  var a = gameState.adventure;
  a.hp = 0;
  a.monster = null;
  a.guardTimer = 0;
  pushAdvLog('倒下了，撤回安全区疗伤', 'bad');
  goZone(0);
}

/* ---------- 冒险：每帧推进 ---------- */
function stepAdventure(dt){
  var a = gameState.adventure;
  if (!a.unlocked) return;

  var st = adventureStats();
  if (a.hp > st.maxHp) a.hp = st.maxHp;
  if (a.hp < 0) a.hp = 0;

  for (var k in a.cd){
    if (a.cd[k] > 0) a.cd[k] = Math.max(0, a.cd[k] - dt);
  }
  if (a.guardTimer > 0) a.guardTimer = Math.max(0, a.guardTimer - dt);

  /* 泰坦冷却计时 + 自动退治（1 号 / 2 号各自独立） */
  for (var ti = 0; ti < TITANS.length; ti++){
    var tdef = TITANS[ti];
    var tst = titanState(tdef);
    if (tst.cooldown > 0) tst.cooldown = Math.max(0, tst.cooldown - dt);

    if (tst.cooldown <= 0 && tst.autoKill && zoneUnlocked(tdef.zone) && titanAutoUnlocked(tdef) &&
        !(a.monster && a.monster.isTitan && a.monster.titanId === tdef.id)){
      onTitanKilled(tdef, true);
      if (a.zone === tdef.zone){ a.monster = null; a.respawn = 0; }
    }
  }

  var zone = ZONES[a.zone] || ZONES[0];

  /* 安全区：不遇怪，每秒回 10% */
  if (zone.safe){
    a.monster = null;
    a.respawn = 0;
    a.hp = Math.min(st.maxHp, a.hp + st.maxHp * 0.10 * dt);
    if (a.autoReturn && a.lastZone > 0 && a.hp >= st.maxHp - 0.01){
      goZone(a.lastZone);
    }
    return;
  }

  /* 刷怪 */
  if (!a.monster){
    /* 泰坦冷却期间不刷怪 */
    if (zone.titan){
      var zt = titanByZone(zone.id);
      if (zt && titanState(zt).cooldown > 0){
        a.respawn = 0;
        return;
      }
    }
    a.respawn -= dt;
    if (a.respawn <= 0) spawnMonster();
    return;
  }

  /* 玩家行动 */
  a.atkCd -= dt;
  if (a.atkCd <= 0){
    if (a.idle){
      var acted = false;
      /* 智能优先级：回复 → 格挡 → 蓄力 → 终极/强力/破防 → 普攻 */
      if (skillReady('heal') && a.hp < st.maxHp * 0.60) acted = useSkill('heal');
      else if (skillReady('guard') && a.hp < st.maxHp * 0.45) acted = useSkill('guard');
      else if (!a.charge && skillReady('charge')) acted = useSkill('charge');
      else if (a.charge && skillReady('final')) acted = useSkill('final');
      else if (a.charge && skillReady('strong')) acted = useSkill('strong');
      else if (a.charge && skillReady('pierce')) acted = useSkill('pierce');
      else if (skillReady('final')) acted = useSkill('final');
      else if (skillReady('strong')) acted = useSkill('strong');
      else if (skillReady('pierce')) acted = useSkill('pierce');
      else if (skillReady('basic')) acted = useSkill('basic');
      if (!acted) a.atkCd = 0.2;
    } else {
      a.atkCd = 0.2;
    }
  }

  if (!a.monster) return;

  /* 怪物行动 */
  a.monsterAtkCd = (a.monsterAtkCd || 0) - dt;
  if (a.monsterAtkCd <= 0){
    a.monsterAtkCd = 1.5;
    var dmg = advDamage(a.monster.power, st.toughness);

    /* 泰坦特色技能：每 N 次攻击加强伤害，部分会自我治疗 */
    if (a.monster.isTitan){
      a.monster.atkCount = (a.monster.atkCount || 0) + 1;
      var every = a.monster.skillEvery || 4;
      if (a.monster.atkCount % every === 0){
        dmg = Math.floor(dmg * (a.monster.skillMult || 1.6));
        if (a.monster.skillHeal > 0){
          a.monster.hp = Math.min(a.monster.maxHp, a.monster.hp + a.monster.maxHp * a.monster.skillHeal);
        }
        if (a.monster.skillLog) pushAdvLog(a.monster.skillLog, 'bad');
        advHitShake();
      }
    }

    if (a.guardTimer > 0) dmg = Math.max(1, Math.floor(dmg * 0.5));
    a.hp -= dmg;
    if (a.hp <= 0){ onAdventureDeath(); return; }
  }

  /* 脱战自然回复 */
  if (a.hp < st.maxHp && st.regen > 0){
    a.hp = Math.min(st.maxHp, a.hp + st.regen * dt);
  }
}

/* ---------- 物品栏 ---------- */
function findWorn(id){
  var eq = gameState.inventory.equipped;
  for (var slot in eq){
    var it = eq[slot];
    if (it && it.id === id) return it;
  }
  return null;
}

function findWornSlot(id){
  var eq = gameState.inventory.equipped;
  for (var slot in eq){
    var it = eq[slot];
    if (it && it.id === id) return slot;
  }
  return null;
}

function mergeLevels(main, sub){
  main.level = Math.min(EQUIP_MAX_LEVEL, (main.level | 0) + (sub.level | 0) + 1);
  var capM = boostCapOf(main);
  main.boostPower = Math.min(capM.power, itemBoostP(main) + itemBoostP(sub));
  main.boostToughness = Math.min(capM.toughness, itemBoostT(main) + itemBoostT(sub));
  trackCollection(main);
}

function trackCollection(item){
  if (!item) return;
  var cur = gameState.collection[item.id] || 0;
  if ((item.level | 0) > cur) gameState.collection[item.id] = item.level | 0;
  checkSetBonus();
}

function checkSetBonus(){
  for (var key in EQUIP_SETS){
    if (gameState.setBonus[key]) continue;
    var items = EQUIP_SETS[key].items;
    var all = true;
    for (var i = 0; i < items.length; i++){
      if ((gameState.collection[items[i].id] || 0) < EQUIP_MAX_LEVEL){ all = false; break; }
    }
    if (!all) continue;

    gameState.setBonus[key] = true;
    var reward = key === 'shrine' ? 10 :
                 key === 'ice' ? 25 :
                 key === 'red' ? 60 :
                 key === 'titan' ? 100 :
                 key === 'youmu' ? 200 :
                 key === 'meikai' ? 250 :
                 key === 'misc' ? MISC_SET_EXP :
                 key === 'sellout' ? 0 :
                 key === 'zhu' ? 150 :
                 key === 'eien' ? 250 :
                 key === 'eternity' ? 400 :
                 key === 'misc2' ? 300 :
                 key === 'kappa' ? 300 :
                 key === 'moriya' ? 500 :
                 key === 'suwako' ? 600 :
                 key === 'misc3' ? 500 :
                 key === 'jigoku' ? 350 :
                 key === 'chireiden' ? 450 :
                 key === 'misc4' ? 800 :
                 key === 'koishi' ? 900 :
                 key === 'pit' ? 0 : 60;
    gameState.exp.current += reward;
    gameState.exp.total += reward;
    var extra = key === 'misc' ? '（掉率 +' + MISC_SET_DROP + '% · NGU 速度 +' + MISC_SET_NGU + '%）' : '';
    if (key === 'sellout'){
      pushAdvLog('图鉴完成：八云紫的收藏 · 红雾产出 +30% 永久激活', 'good');
      toast('红色之心满级！红雾产出 +30% 永久激活');
      continue;
    }
    if (key === 'misc4'){
      pushAdvLog('图鉴完成：地灵殿收集套装 · 「地底核能红利」永久激活（攻防 ×2.5 · 奇迹与微调 ×1.5 · EXP +25%）', 'good');
      toast('地底核能红利激活！攻防 ×2.5');
      continue;
    }
    if (key === 'koishi'){
      pushAdvLog('图鉴完成：无意识套 · Boss 攻防 +40% / NGU +30% / 掉率 +20%', 'good');
      toast('无意识套全满级！');
      continue;
    }
    if (key === 'eternity'){
      pushAdvLog('图鉴完成：永夜蓬莱藏品 · 赛钱 +50% / EXP +25% 永久激活（+' + reward + ' EXP）', 'good');
      toast('永夜蓬莱藏品全满级！赛钱 +50% · EXP +25%');
      continue;
    }
    if (key === 'misc2'){
      pushAdvLog('图鉴完成：永夜奇物志 · 掉率 +15% / NGU 速度 +10% 永久激活', 'good');
      toast('永夜奇物志全满级！掉率 +15% · NGU +10%');
      continue;
    }
    if (key === 'pit'){
      pushAdvLog('图鉴完成：赛钱箱秘宝 · 空白存单已满级', 'good');
      toast('八云紫的空白存单 Lv.100');
      continue;
    }
    if (key === 'suwako'){
      pushAdvLog('图鉴完成：土著神秘宝 · 信仰效率 +40% / 微调速度 +25% 永久激活', 'good');
      toast('土著神秘宝全满级！信仰效率 +40% · 微调 +25%');
      continue;
    }
    if (key === 'misc3'){
      pushAdvLog('图鉴完成：风神奇物志 · 信仰恢复 +30% / 奇迹速度 +20% 永久激活', 'good');
      toast('风神奇物志全满级！信仰恢复 +30% · 奇迹 +20%');
      continue;
    }
    pushAdvLog('套装图鉴完成：' + EQUIP_SETS[key].name + ' 全 Lv.100，获得 ' + reward + ' EXP' + extra, 'good');
    toast(EQUIP_SETS[key].name + ' 全满级！+' + reward + ' EXP');
  }
}

/** 放入背包；返回 false 表示背包已满 */
/** 灵石入包；自动注入开启时优先给已穿戴装备 */
function addStone(stone){
  var inv = gameState.inventory;
  var left = stoneCount(stone);
  var i;

  /* 自动注入：逐颗喂给已穿戴装备 */
  if (inv.autoBoost){
    var guard = 0;
    while (left > 0 && guard++ < 999){
      stone.count = left;
      if (!autoInjectStone(stone)) break;
      left = stoneCount(stone);
    }
    if (left <= 0) return true;
  }

  /* 同类同阶堆叠 */
  for (i = 0; i < bagSize(); i++){
    var b = inv.bag[i];
    if (b && isStone(b) && stoneKey(b) === stoneKey(stone)){
      b.count = stoneCount(b) + left;
      inv.newDrops = true;
      return true;
    }
  }

  /* 空位 */
  for (i = 0; i < bagSize(); i++){
    if (!inv.bag[i]){
      stone.count = left;
      inv.bag[i] = stone;
      inv.newDrops = true;
      return true;
    }
  }
  return false;
}

function addItem(item){
  if (isStone(item)) return addStone(item);

  var inv = gameState.inventory;

  if (inv.autoMerge){
    var worn = findWorn(item.id);
    if (worn){
      mergeLevels(worn, item);
      return true;
    }
  }

  for (var i = 0; i < bagSize(); i++){
    if (!inv.bag[i]){
      inv.bag[i] = item;
      inv.newDrops = true;
      trackCollection(item);
      return true;
    }
  }

  if (mergeIntoBag(item)) return true;
  return false;
}

/** 把 item 合并进背包里同名的最高级装备 */
function mergeIntoBag(item){
  var inv = gameState.inventory;
  var best = -1;
  for (var i = 0; i < bagSize(); i++){
    var it = inv.bag[i];
    if (isStone(it)) continue;
    if (!it || it.id !== item.id) continue;
    if (best < 0 || it.level > inv.bag[best].level) best = i;
  }
  if (best < 0) return false;
  mergeLevels(inv.bag[best], item);
  return true;
}

function equipFromBag(index){
  var inv = gameState.inventory;
  if (isStone(inv.bag[index])) return;
  var item = inv.bag[index];
  if (!item) return;
  var def = ITEM_MAP[item.id];
  if (!def) return;

  var slot = pickSlotFor(def.slot, item.id);
  if (!slot){
    toast('不能同时装备两件相同名称的饰品');
    return;
  }

  var old = inv.equipped[slot];
  inv.equipped[slot] = item;
  inv.bag[index] = old || null;
  trackCollection(item);
  inv.selected = { where:'equip', key:slot };
}

function unequipSlot(slot){
  var inv = gameState.inventory;
  var item = inv.equipped[slot];
  if (!item) return;
  var idx = -1;
  for (var i = 0; i < bagSize(); i++){
    if (!inv.bag[i]){ idx = i; break; }
  }
  if (idx < 0){ toast('背包已满，无法卸下'); return; }
  inv.bag[idx] = item;
  inv.equipped[slot] = null;
  inv.selected = { where:'bag', key:idx };
}

/** 合并同类：把其它同名装备并入选中这件 */
function mergeSameAt(where, key){
  if (isStone(where === 'bag' ? gameState.inventory.bag[key] : gameState.inventory.equipped[key])) return 0;
  var inv = gameState.inventory;
  var target = where === 'bag' ? inv.bag[key] : inv.equipped[key];
  if (!target) return 0;

  var merged = 0;

  if (where === 'bag'){
    for (var i = 0; i < bagSize(); i++){
      if (i === key) continue;
      var it = inv.bag[i];
      if (!it || it.id !== target.id) continue;
      if (it.locked) continue;                 // 锁定的装备不被吃掉
      mergeLevels(target, it);
      inv.bag[i] = null;
      merged++;
    }
  }

  /* 已穿戴的同名装备也能并进来（若选中的是背包件，先并入穿戴件更划算） */
  var wornSlot = findWornSlot(target.id);
  if (wornSlot && inv.equipped[wornSlot] !== target){
    mergeLevels(inv.equipped[wornSlot], target);
    if (where === 'bag') inv.bag[key] = null;
    else inv.equipped[key] = null;
    merged++;
  }

  return merged;
}

/** 一键全部合并 */
function mergeAllItems(){
  var inv = gameState.inventory;
  var merged = 0;

  /* 1) 背包同名 -> 已穿戴 */
  for (var i = 0; i < bagSize(); i++){
    var it = inv.bag[i];
    if (isStone(it)) continue;
    if (!it) continue;
    if (it.locked) continue;
    var worn = findWorn(it.id);
    if (!worn) continue;
    mergeLevels(worn, it);
    inv.bag[i] = null;
    merged++;
  }

  /* 2) 背包内同名 -> 最高级那件 */
  for (var a = 0; a < bagSize(); a++){
    var main = inv.bag[a];
    if (isStone(main)) continue;
    if (!main) continue;
    for (var b = a + 1; b < bagSize(); b++){
      var sub = inv.bag[b];
      if (!sub || sub.id !== main.id) continue;
      if (isStone(sub)) continue;
      if (sub.locked) continue;                // 锁定的装备不被吃掉
      if (sub.level > main.level){
        inv.bag[a] = sub;
        inv.bag[b] = main;
        main = sub;
      }
      mergeLevels(inv.bag[a], inv.bag[b]);
      inv.bag[b] = null;
      merged++;
    }
  }

  if (merged > 0) toast('已合并 ' + merged + ' 件装备');
  else toast('没有可合并的同名装备');
  return merged;
}

/** 丢弃：仅腾出格子，不产出 EXP（NGU 原版行为） */
function salvageItem(where, key){
  var inv = gameState.inventory;
  var item = where === 'bag' ? inv.bag[key] : inv.equipped[key];
  if (!item) return;

  if (item.locked){
    toast('「' + itemLabel(item) + '」已锁定，先解锁才能丢弃');
    return;
  }

  if (where === 'bag') inv.bag[key] = null;
  else inv.equipped[key] = null;

  inv.selected = null;
  toast('已丢弃「' + itemLabel(item) + '」');
}

/* ---------------------------------------------------------
   5. 主循环（10 TPS）
   --------------------------------------------------------- */

var lastTick = Date.now();
var saveAcc = 0;

function stepGame(dt){
  gameState.stats.totalPlaySeconds = (gameState.stats.totalPlaySeconds || 0) + dt;
  challengeStep();
  var e = gameState.energy;
  var capEff = energyCapEff();
  var powEff = energyPowerEff();

  /* 灵力自然恢复 */
  var regen = energyBarsEff() * powEff;
  if (regen > 0 && e.current < capEff){
    e.current = Math.min(capEff, e.current + regen * dt);
  }

  /* 若已分配超过当前总量（读档异常 / 上限变化），按比例回收 */
  var used = calcUsed();
  if (used > e.current){
    var over = used - e.current;
    for (var i = ALL_IDS.length - 1; i >= 0 && over > 0; i--){
      var t0 = gameState.training[ALL_IDS[i]];
      var take = Math.min(t0.alloc, Math.ceil(over));
      t0.alloc -= take;
      over -= take;
    }
    for (var ni = NGU_DEFS.length - 1; ni >= 0 && over > 0; ni--){
      var n0 = gameState.ngu[NGU_DEFS[ni].id];
      var ntake = Math.min(n0.alloc, Math.ceil(over));
      n0.alloc -= ntake;
      over -= ntake;
    }
    if (over > 0 && gameState.money){
      var mSpeed = Math.min(gameState.money.speedAlloc || 0, Math.ceil(over));
      gameState.money.speedAlloc = Math.max(0, (gameState.money.speedAlloc || 0) - mSpeed);
      over -= mSpeed;
    }
    if (over > 0 && gameState.wish){
      var wishE = Math.min(gameState.wish.eAlloc || 0, Math.ceil(over));
      gameState.wish.eAlloc = Math.max(0, (gameState.wish.eAlloc || 0) - wishE);
      over -= wishE;
    }
  }

  refreshIdle();

  /* 每秒进度增加量 = 已分配灵力 × 有效效率 × (1 + NGU 修行悟性) */
  var trainMul = 1 + nguEffects().trainPct / 100;
  for (var j = 0; j < ALL_IDS.length; j++){
    var id = ALL_IDS[j];
    var t = gameState.training[id];
    if (t.alloc <= 0) continue;
    if (!isUnlocked(id)){ t.alloc = 0; continue; }
    addProgress(id, t.alloc * powEff * trainMul * dt);
  }

  /* 自动推进（瀑布溢出）：把超过单 tick 满速的灵力顺流交给下一阶 */
  stepTrainWaterfall();

  /* 永久 NGU 推进 */
  nguProgressStep(dt);
  nguMagicProgressStep(dt);
  stepNguTargets();
  sakuraStep(dt);

  /* 魔力与红雾仪式 */
  stepMagic(dt);
  stepBlood(dt);

  /* 咲夜怀表 / 博丽赛钱箱 */
  stepMoney(dt);

  /* 信仰（紫条）/ 守矢奇迹 / 隙间微调 */
  stepFaith(dt);
  stepWishes(dt);
  stepHacks(dt);
  if (wishAutoMergeOn() && (gameState.stats.totalPlaySeconds % 3) < dt) mergeAllItemsSilent();

  /* 本轮计时 + 战斗推进 + 冒险推进 */
  gameState.rebirth.elapsed += dt;
  stepCombat(dt);
  stepAdventure(dt);
}

/** 累计进度并结算等级；溢出可连续升级 */
function addProgress(id, amount){
  if (!(amount > 0)) return;
  var t = gameState.training[id];
  var lvBefore = t.level | 0;
  t.progress += amount;

  var guard = 0;
  var cost = levelCost(id);
  while (t.progress >= cost){
    t.progress -= cost;
    t.level += 1;
    cost = levelCost(id);
    if (++guard > 5000) break; // 匀速机制下单帧可连升多级，给足上限
  }

  if (t.level > lvBefore) autoAdvanceAfter(id, lvBefore);
}

/**
 * 自动推进：某项刚跨过下一阶的解锁门槛时，把该项 50% 的已分配灵力分流给下一项。
 * 只在「刚刚解锁」的那一帧触发一次，不会反复抽血。
 */
function autoAdvanceAfter(id, lvBefore){
  /* v0.5.6：升级时不再一次性分流 50%，改由 stepTrainWaterfall() 每 tick 瀑布顺流 */
  return;
}

/**
 * 切后台补偿：分块重放离开期间的时间，单次最多 OFFLINE_CAP 秒。
 * 分块而不是一次大 dt，保证升级结算与正常游玩一致。
 */
var OFFLINE_CAP = 300;

function catchUp(seconds){
  var remain = Math.min(Math.max(0, seconds), OFFLINE_CAP);
  if (remain < 0.5) return 0;

  var applied = 0;
  while (remain > 0){
    var d = Math.min(1, remain);
    stepGame(d);
    remain -= d;
    applied += d;
  }
  gameState.meta.playTime += applied;
  return applied;
}

function loop(){
  var now = Date.now();
  var dt = (now - lastTick) / 1000;
  lastTick = now;

  if (!isFinite(dt) || dt < 0) dt = 0;
  if (dt > MAX_DT) dt = MAX_DT;

  gameState.meta.playTime += dt;

  stepGame(dt);

  saveAcc += dt;
  if (saveAcc >= AUTOSAVE_SEC){
    saveAcc = 0;
    saveGame(true);
  }

  updateUI();
}

/* ---------------------------------------------------------
   6. 界面构建
   --------------------------------------------------------- */

var CARD_REFS = {};

/** 导航解锁判定：10 冒险/物品栏、25 红雾、38 NGU、42 挑战、45 西行妖、55 怀表、102 信仰 */
function isNavLocked(id){
  if (id === 'adventure' || id === 'inventory') return gameState.incursion.bestStageEver < 10;
  if (id === 'ngu') return gameState.incursion.bestStageEver < NGU_UNLOCK_STAGE;
  if (id === 'blood') return gameState.incursion.bestStageEver < MAGIC_UNLOCK_STAGE;
  if (id === 'sakura') return gameState.incursion.bestStageEver < SAKURA_UNLOCK_STAGE;
  if (id === 'wish') return !faithUnlocked();
  if (id === 'money') return gameState.incursion.bestStageEver < MONEY_UNLOCK_STAGE;
  return false;
}

var navLockSig = '';

function navLockSignature(){
  var s = '';
  for (var i = 0; i < NAV_ITEMS.length; i++){
    s += isNavLocked(NAV_ITEMS[i].id) ? '1' : '0';
  }
  return s;
}

function applyNavActive(){
  var items = E('nav').querySelectorAll('.nav-item');
  for (var i = 0; i < items.length; i++){
    items[i].classList.toggle('active', items[i].dataset.id === gameState.ui.view);
  }
}

function buildNav(){
  var host = E('nav');
  host.innerHTML = '';

  NAV_ITEMS.forEach(function(item){
    var locked = isNavLocked(item.id);
    var node = document.createElement('div');
    node.className = 'nav-item' + (locked ? ' locked' : '');
    node.dataset.id = item.id;
    node.setAttribute('data-tip', 'nav');
    node.setAttribute('data-tip-key', item.id);

    var label = document.createElement('span');
    label.textContent = item.label;
    node.appendChild(label);

    /* 右上角动态提醒点（红=泰坦苏醒 / 绿=果实成熟 / 黄=新掉落） */
    var dot = document.createElement('i');
    dot.className = 'nav-dot';
    node.appendChild(dot);

    if (locked){
      var tag = document.createElement('span');
      tag.className = 'nav-tag';
      tag.textContent = '未解锁';
      node.appendChild(tag);
    }

    node.addEventListener('click', function(){
      if (isNavLocked(item.id)){
        toast(item.hint ? item.hint : '尚未解锁');
        return;
      }
      showView(item.id);
    });

    host.appendChild(node);
  });

  navLockSig = navLockSignature();
  applyNavActive();
}

/** 解锁状态变化时重建导航 */
function updateNavLock(){
  if (navLockSignature() !== navLockSig) buildNav();
}

/** 导航提醒点 */
function titanDotOn(){
  for (var i = 0; i < TITANS.length; i++){
    var def = TITANS[i];
    if (!zoneUnlocked(def.zone)) continue;
    if (titanState(def).cooldown <= 0) return true;
  }
  return false;
}

function sakuraDotOn(){
  if (!sakuraUnlocked()) return false;
  return sakuraHarvestable() > 0;
}

function invDotOn(){
  if (gameState.ui.view === 'inventory') return false;
  return !!gameState.inventory.newDrops;
}

function updateNavDots(){
  var nav = E('nav');
  if (!nav) return;

  var state = {
    adventure: titanDotOn() ? 'green' : '',
    sakura: sakuraDotOn() ? 'green' : '',
    inventory: invDotOn() ? 'amber' : ''
  };

  var items = nav.querySelectorAll('.nav-item');
  for (var i = 0; i < items.length; i++){
    var dot = items[i].querySelector('.nav-dot');
    if (!dot) continue;
    var kind = state[items[i].dataset.id] || '';
    var cls = 'nav-dot' + (kind ? ' on ' + kind : '');
    if (dot.className !== cls) dot.className = cls;
  }
}

/* 顶部快捷条：数字输入 / 快捷数字 / 分配预设 / 全部回收
   输入框是唯一权威：点任何预设按钮都会把算好的整数写回输入框 */
var allocPreset = 'input';   // 恒为 input：+/- 一律按输入框的数值分配
var inputAmount = 1;

function markPresetButtons(){
  var btns = document.querySelectorAll('[data-preset]');
  for (var i = 0; i < btns.length; i++){
    btns[i].classList.toggle('on', allocPreset !== 'input' && btns[i].dataset.preset === allocPreset);
  }
}

function setPreset(preset){
  allocPreset = preset;
  markPresetButtons();
}

/** 当前上下文可用的池子：红雾仪式页用魔力、信仰与奇迹页用信仰，其余页面用灵力 */
function quickPool(){
  var view = gameState.ui.view;
  if (view === 'blood'){
    return { cap: magicCapEff(), idle: Math.floor(gameState.magic.idle), name: '魔力' };
  }
  if (view === 'wish'){
    return { cap: faithCapEff(), idle: Math.floor(gameState.faith.idle), name: '信仰' };
  }
  return { cap: energyCapEff(), idle: Math.floor(gameState.energy.idle), name: '灵力' };
}

/** 点预设按钮：算出整数并写进输入框，之后 +/- 严格按这个数 */
function applyPresetToInput(preset){
  var pool = quickPool();
  var v;

  if (preset === 'max') v = Math.floor(pool.cap);
  else if (preset === 'half') v = Math.floor(pool.cap / 2);
  else if (preset === 'quarter') v = Math.floor(pool.cap / 4);
  else if (preset === 'spareHalf') v = Math.floor(pool.idle / 2);
  else v = 1;

  if (!isFinite(v) || v < 1) v = 1;

  var box = E('quick-input');
  if (box) box.value = String(v);

  inputAmount = v;
  allocPreset = 'input';
  markPresetButtons();
  return v;
}

function readInputAmount(){
  var box = E('quick-input');
  var v = box ? parseInt(box.value, 10) : 1;
  if (!isFinite(v) || v < 1) v = 1;
  inputAmount = v;
  if (box && String(v) !== box.value) box.value = String(v);
  return v;
}

/* ---------- 顶部快捷条：4 个可自定义数字按钮 ---------- */

function renderQuickCustom(){
  var host = E('quick-custom');
  if (!host) return;
  var arr = (gameState.customInputs && gameState.customInputs.length === 4)
    ? gameState.customInputs : DEFAULT_CUSTOM_INPUTS;
  var html = '';
  for (var i = 0; i < 4; i++){
    var v = Math.max(1, Math.floor(arr[i] || DEFAULT_CUSTOM_INPUTS[i]));
    html += '<span class="qc-wrap">' +
              '<button class="btn btn-mini qc" data-custom="' + i + '"' +
                ' title="左键填入 ' + v + ' · 右键修改">' + v + '</button>' +
              '<button class="btn btn-mini qc-edit" data-custom-edit="' + i + '" title="修改这个数字">改</button>' +
            '</span>';
  }
  host.innerHTML = html;
}

function useCustomInput(i){
  var arr = (gameState.customInputs && gameState.customInputs.length === 4)
    ? gameState.customInputs : DEFAULT_CUSTOM_INPUTS;
  var n = Math.max(1, Math.floor(arr[i] || 1));
  var box = E('quick-input');
  if (box) box.value = String(n);
  inputAmount = n;
  allocPreset = 'input';
  markPresetButtons();
}

function editCustomInput(i){
  if (!gameState.customInputs || gameState.customInputs.length !== 4){
    gameState.customInputs = DEFAULT_CUSTOM_INPUTS.slice();
  }
  var cur = Math.max(1, Math.floor(gameState.customInputs[i] || 1));
  var s = window.prompt('设置自定义按钮 ' + (i + 1) + ' 的数值（正整数）', String(cur));
  if (s === null) return;
  var n = Math.floor(parseFloat(s));
  if (!isFinite(n) || n < 1){ toast('请输入大于 0 的整数'); return; }
  gameState.customInputs[i] = Math.min(1e15, n);
  renderQuickCustom();
  saveGame(true);
  toast('按钮 ' + (i + 1) + ' 已改为 ' + fmt(n));
}

function buildQuickBar(){
  var host = document.querySelector('.quickbar');
  if (!host) return;

  host.addEventListener('click', function(ev){
    var cq = ev.target.closest('button[data-custom]');
    if (cq){
      useCustomInput(parseInt(cq.dataset.custom, 10) || 0);
      return;
    }

    var ce = ev.target.closest('button[data-custom-edit]');
    if (ce){
      editCustomInput(parseInt(ce.dataset.customEdit, 10) || 0);
      return;
    }

    var q = ev.target.closest('button[data-quick]');
    if (q){
      var n = parseInt(q.dataset.quick, 10) || 1;
      var box = E('quick-input');
      if (box) box.value = String(n);
      inputAmount = n;
      allocPreset = 'input';
      markPresetButtons();
      return;
    }

    var p = ev.target.closest('button[data-preset]');
    if (p){
      applyPresetToInput(p.dataset.preset);
      return;
    }

    if (ev.target.closest('#btn-reclaim-quick')){
      reclaimAll();
      updateUI();
    }

    if (ev.target.closest('#btn-reclaim-magic')){
      reclaimMagic();
      updateUI();
    }
  });

  var box = E('quick-input');
  if (box){
    box.addEventListener('input', function(){
      allocPreset = 'input';
      markPresetButtons();
      readInputAmount();
    });
    box.addEventListener('change', readInputAmount);
  }

  /* 自定义按钮：右键也能改 */
  host.addEventListener('contextmenu', function(ev){
    var cq = ev.target.closest('button[data-custom]');
    if (!cq) return;
    ev.preventDefault();
    editCustomInput(parseInt(cq.dataset.custom, 10) || 0);
  });

  renderQuickCustom();
  markPresetButtons();
}

function buildCard(id){
  var def = TRAINING_DEFS[id];
  var host = E(def.kind === 'atk' ? 'list-atk' : 'list-def');

  var node = document.createElement('div');
  node.className = 'trow ' + def.kind;
  node.dataset.id = id;
  node.setAttribute('data-tip', 'train-row');
  node.setAttribute('data-tip-key', id);

  node.innerHTML =
    '<div class="pbar">' +
      '<i data-f="fill"></i>' +
      '<span class="plabel"><span data-f="label">' + def.name + '</span></span>' +
    '</div>' +
    '<div class="tcell" data-f="lvbox"><b data-f="lv">Lv.0</b><br><span class="tiny" data-f="cost">能耗 100%</span></div>' +
    '<div class="tcell" data-f="allocbox"><b data-f="alloc">0</b><br><span class="tiny">已分配</span></div>' +
    '<button class="btn btn-sq" data-act="add" title="分配灵力">+</button>' +
    '<button class="btn btn-sq" data-act="sub" title="回收灵力">−</button>' +
    '<button class="btn btn-cap" data-act="cap" data-tip="cap-btn" title="补足到单 tick 满速所需的差额">上限</button>' +
    '<div class="tcell lock" data-f="lock" hidden></div>';

  host.appendChild(node);

  CARD_REFS[id] = {
    node: node,
    fill: node.querySelector('[data-f="fill"]'),
    label: node.querySelector('[data-f="label"]'),
    lvbox: node.querySelector('[data-f="lvbox"]'),
    lv: node.querySelector('[data-f="lv"]'),
    cost: node.querySelector('[data-f="cost"]'),
    allocbox: node.querySelector('[data-f="allocbox"]'),
    alloc: node.querySelector('[data-f="alloc"]'),
    lock: node.querySelector('[data-f="lock"]'),
    sub: node.querySelector('[data-act="sub"]'),
    add: node.querySelector('[data-act="add"]'),
    cap: node.querySelector('[data-act="cap"]'),
    unlocked: null
  };
}

function buildCards(){
  for (var i = 0; i < ALL_IDS.length; i++){
    buildCard(ALL_IDS[i]);
  }

  var handler = function(ev){
    var btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    var card = btn.closest('.trow');
    if (!card) return;
    var id = card.dataset.id;
    var act = btn.dataset.act;
    if (act === 'add') doAlloc(id, 1);
    else if (act === 'sub') doAlloc(id, -1);
    else if (act === 'cap') capAlloc(id);
    updateUI();
  };

  E('list-atk').addEventListener('click', handler);
  E('list-def').addEventListener('click', handler);
}

/** 当前 [+]/[-] 一次投入（或回收）的数量 */
function allocAmountFor(id, dir){
  var t = gameState.training[id];
  var e = gameState.energy;
  var pool = dir > 0 ? Math.floor(e.idle) : t.alloc;

  if (allocPreset === 'input') return Math.max(1, Math.floor(inputAmount));
  if (allocPreset === 'max') return pool;
  if (allocPreset === 'half') return Math.max(1, Math.floor(pool / 2));
  if (allocPreset === 'quarter') return Math.max(1, Math.floor(pool / 4));
  if (allocPreset === 'spareHalf'){
    var need = tickNeed(levelCost(id), trainSecRate()) - t.alloc;
    return Math.max(1, Math.ceil(need / 2));
  }
  return 1;
}

/** 同阶的另一半：atk1 ↔ def1 … atk6 ↔ def6 */
function mirrorTrainId(id){
  var m = /^(atk|def)([1-6])$/.exec(String(id));
  if (!m) return null;
  return (m[1] === 'atk' ? 'def' : 'atk') + m[2];
}

/** 分配 / 回收灵力（数量由顶部快捷条决定）——攻防同步时两边一起动 */
function doAlloc(id, dir){
  if (gameState.trainSync && mirrorTrainId(id)){
    doAllocSync(id, dir);
    return;
  }
  doAllocOne(id, dir);
}

function doAllocSync(id, dir){
  var mid = mirrorTrainId(id);
  if (!mid || !isUnlocked(id) || !isUnlocked(mid)){ doAllocOne(id, dir); return; }

  var a = gameState.training[id];
  var b = gameState.training[mid];
  var e = gameState.energy;

  if (dir > 0){
    var idle = Math.floor(e.idle);
    if (idle < 1){ toast('没有闲置灵力可分配'); return; }

    /* 本次额度（受顶部预设决定），不会超过闲置总量 */
    var want = Math.max(1, Math.min(allocAmountFor(id, 1), idle));

    /* ① 先把落后的一边补平，避免越加越歪 */
    var gap = Math.abs(a.alloc - b.alloc);
    if (gap > 0){
      var lag = (a.alloc < b.alloc) ? a : b;
      var fix = Math.min(gap, want);
      lag.alloc += fix;
      want -= fix;
    }

    /* ② 剩下的再两边平分，奇数多出的 1 点给仍然落后的那边 */
    if (want > 0){
      var each = Math.floor(want / 2);
      var rest = want - each * 2;
      a.alloc += each;
      b.alloc += each;
      if (rest > 0){
        var lag2 = (a.alloc <= b.alloc) ? a : b;
        lag2.alloc += rest;
      }
    }
  } else {
    if (a.alloc < 1 && b.alloc < 1) return;

    /* 两边各自按步长减：即使另一边已经是 0，也能把有灵力那侧顺利取出来 */
    var step = Math.max(1, allocAmountFor(id, -1));
    if (a.alloc > 0) a.alloc = Math.max(0, a.alloc - Math.min(step, a.alloc));
    if (b.alloc > 0) b.alloc = Math.max(0, b.alloc - Math.min(step, b.alloc));
  }

  refreshIdle();
}

function doAllocOne(id, dir){
  if (!isUnlocked(id)) return;

  var t = gameState.training[id];
  var e = gameState.energy;

  if (dir > 0){
    var idle = Math.floor(e.idle);
    if (idle < 1){
      toast('没有闲置灵力可分配');
      return;
    }
    var add = Math.min(allocAmountFor(id, 1), idle);
    if (add < 1) add = Math.min(1, idle);
    t.alloc += add;
  } else {
    if (t.alloc < 1) return;
    var sub = Math.min(allocAmountFor(id, -1), t.alloc);
    t.alloc = Math.max(0, t.alloc - sub);
  }

  refreshIdle();
}

/**
 * Cap：只补足到「单 tick 满速」所需的差额，避免灵力溢出浪费。
 * 所需灵力 = ceil(当前单级所需进度 / (10 × 灵力效率))；闲置不足则全投。
 */
/**
 * 上限：把已分配精准调到「单 tick 满速所需」
 *   已分配 > need → 裁剪多余的，退回闲置池
 *   已分配 < need → 从闲置池补足（不足则全投）
 */
function applyCapExact(t, need, poolIdle, label, refresh){
  if (t.alloc > need){
    var back = t.alloc - need;
    t.alloc = need;
    refresh();
    toast('「' + label + '」已裁剪多余分配，回收 ' + fmt(back) + ' 点');
    return;
  }
  if (t.alloc === need){
    toast('「' + label + '」已精准达到单 tick 满速');
    return;
  }

  var diff = need - t.alloc;
  var idle = Math.floor(poolIdle);
  if (idle < 1){
    toast('闲置资源不足，无法补足 ' + fmt(diff) + ' 点');
    return;
  }

  var give = Math.min(diff, idle);
  t.alloc += give;
  refresh();
  toast(t.alloc >= need
    ? ('「' + label + '」已精准达到单 tick 满速')
    : ('「' + label + '」补入 ' + fmt(give) + ' 点（闲置不足）'));
}

function capAlloc(id){
  if (!isUnlocked(id)) return;

  if (gameState.trainSync && mirrorTrainId(id)){ capAllocSync(id); return; }

  var t = gameState.training[id];
  var need = tickNeed(levelCost(id), trainSecRate());

  applyCapExact(t, need, gameState.energy.idle, TRAINING_DEFS[id].name, refreshIdle);
}

/** 攻防同步版「上限」：两侧都对齐到单 tick 满速，闲置不够则均分 */
function capAllocSync(id){
  var mid = mirrorTrainId(id);
  if (!mid || !isUnlocked(mid)){ 
    var t0 = gameState.training[id];
    applyCapExact(t0, tickNeed(levelCost(id), trainSecRate()), gameState.energy.idle,
      TRAINING_DEFS[id].name, refreshIdle);
    return;
  }

  var a = gameState.training[id];
  var b = gameState.training[mid];
  var needA = tickNeed(levelCost(id), trainSecRate());
  var needB = tickNeed(levelCost(mid), trainSecRate());

  var over = 0;
  if (a.alloc > needA){ over += a.alloc - needA; a.alloc = needA; }
  if (b.alloc > needB){ over += b.alloc - needB; b.alloc = needB; }
  refreshIdle();

  var diffA = Math.max(0, needA - a.alloc);
  var diffB = Math.max(0, needB - b.alloc);
  var total = diffA + diffB;
  if (total <= 0){
    toast('攻防两侧都已达到单 tick 满速' + (over > 0 ? ('，回收 ' + fmt(over) + ' 点') : ''));
    return;
  }

  var idle = Math.floor(gameState.energy.idle);
  if (idle >= total){
    a.alloc = needA;
    b.alloc = needB;
  } else {
    var half = Math.floor(idle / 2);
    var gA = Math.min(diffA, half);
    a.alloc += gA;
    var rest = idle - gA;
    var gB = Math.min(diffB, rest);
    b.alloc += gB;
    rest -= gB;
    if (rest > 0) a.alloc += Math.min(diffA - gA, rest);
  }

  refreshIdle();
  toast('攻防同步：「' + TRAINING_DEFS[id].name + '」/「' + TRAINING_DEFS[mid].name + '」已按闲置均分补足');
}

/** 自动推进（原版瀑布）：超过「单 tick 满速」的灵力顺着链条流向下一阶 */
function stepTrainWaterfall(){
  if (!gameState.trainingAuto) return;

  var chains = [ATK_IDS, DEF_IDS];
  var moved = 0;

  /* 多轮级联：A 溢出的部分灌给 B，B 再溢出就继续往 C 流，直到没有可流动的为止 */
  for (var pass = 0; pass < 8; pass++){
    var passMoved = 0;

    for (var c = 0; c < chains.length; c++){
      var chain = chains[c];
      for (var i = 0; i < chain.length - 1; i++){
        var id = chain[i];
        var t = gameState.training[id];
        if (!t || t.alloc <= 0) continue;

        var need = tickNeed(levelCost(id), trainSecRate());
        if (need <= 0 || t.alloc <= need) continue;

        var over = t.alloc - need;

        /* 找下一个「已解锁且还没满速」的条目，已满速的跳过继续往后流 */
        var target = null;
        for (var j = i + 1; j < chain.length; j++){
          var nid = chain[j];
          if (!isUnlocked(nid)) continue;
          var nt = gameState.training[nid];
          if (!nt) continue;
          var nNeed = tickNeed(levelCost(nid), trainSecRate());
          if (nNeed > 0 && nt.alloc >= nNeed) continue;   // 已经满速，继续往后找
          target = nt;
          break;
        }
        if (!target) break;        // 后面全满速：溢出就先留在原地（等解锁）

        t.alloc = need;
        target.alloc += over;
        passMoved += over;
      }
    }

    moved += passMoved;
    if (!passMoved) break;
  }

  if (moved > 0) refreshIdle();
}

function reclaimAll(){
  var refund = 0;
  for (var i = 0; i < ALL_IDS.length; i++){
    var t = gameState.training[ALL_IDS[i]];
    refund += t.alloc;
    t.alloc = 0;
  }
  /* 永久 NGU 也吃灵力：一并回收，避免「回收了却还占着闲置」 */
  if (gameState.ngu){
    for (var nk in gameState.ngu){
      refund += gameState.ngu[nk].alloc || 0;
      gameState.ngu[nk].alloc = 0;
    }
  }
  if (gameState.money){
    refund += gameState.money.speedAlloc || 0;
    gameState.money.speedAlloc = 0;
  }
  if (gameState.wish){
    refund += gameState.wish.eAlloc || 0;
    gameState.wish.eAlloc = 0;
  }
  refreshIdle();
  if (refund > 0) toast('已回收 ' + fmt(refund) + ' 点灵力');
  else toast('当前没有已分配的灵力');
}

/* ---------------------------------------------------------
   7. 界面刷新
   --------------------------------------------------------- */

function updateCards(){
  var e = gameState.energy;
  var idle = Math.floor(e.idle);

  for (var i = 0; i < ALL_IDS.length; i++){
    var id = ALL_IDS[i];
    var def = TRAINING_DEFS[id];
    var t = gameState.training[id];
    var refs = CARD_REFS[id];
    if (!refs) continue;

    var unlocked = isUnlocked(id);

    if (refs.unlocked !== unlocked){
      refs.unlocked = unlocked;
      refs.node.classList.toggle('locked', !unlocked);
      refs.lvbox.hidden = !unlocked;
      refs.allocbox.hidden = !unlocked;
      refs.sub.hidden = !unlocked;
      refs.add.hidden = !unlocked;
      refs.cap.hidden = !unlocked;
      refs.lock.hidden = unlocked;
    }

    if (!unlocked){
      var req = def.requires;
      var reqDef = TRAINING_DEFS[req.id];
      var reqLv = gameState.training[req.id].level;
      setText(refs.label, def.name);
      setText(refs.lock, '需「' + reqDef.name + '」Lv.' + req.level + ' 解锁（当前 Lv.' + reqLv + '）');
      setWidth(refs.fill, 0);
      continue;
    }

    var cost = levelCost(id);
    var pct = cost > 0 ? Math.min(100, (t.progress / cost) * 100) : 0;

    /* 满速锁满条：单 tick 能升 1 级以上时固定 100%，别让余数百分比乱闪 */
    var need = tickNeed(cost, trainSecRate());
    var fullSpeed = need > 0 && t.alloc >= need;
    if (fullSpeed) pct = 100;

    var tag = '+' + def.perLevel + (def.kind === 'atk' ? ' 攻/级' : ' 防/级');
    setText(refs.label, def.name + '　' + tag + '　' + (fullSpeed ? '满速' : pct.toFixed(1) + '%'));
    refs.node.classList.toggle('fullspeed', fullSpeed);
    setText(refs.lv, 'Lv.' + t.level);
    setText(refs.cost, '能耗 ' + Math.round((t.capReduction || 1) * 100) + '%');
    setText(refs.alloc, String(t.alloc));
    setWidth(refs.fill, pct);

    refs.sub.disabled = t.alloc < 1;
    refs.add.disabled = idle < 1;
    refs.cap.disabled = idle < 1;
  }
}

function updateUI(){
  var e = gameState.energy;
  var totals = getTotals();
  var c = gameState.combat;
  var maxHp = playerMaxHp();

  /* 最左栏：灵力（双层：已恢复 / 闲置） */
  setText(E('e-idle'), fmt(e.idle));
  setText(E('e-cur'), fmt(e.current));
  setText(E('e-cap'), fmt(energyCapEff()));
  setText(E('e-capbar'), fmt(energyCapEff()));
  setText(E('e-rate'), '+' + fmtRate(energyBarsEff() * energyPowerEff()) + ' / 秒');
  var eCapBar = energyCapEff();
  setWidth(E('e-fill-total'), eCapBar > 0 ? (Math.min(e.current, eCapBar) / eCapBar) * 100 : 0);
  setWidth(E('e-fill-idle'), eCapBar > 0 ? (Math.min(e.idle, eCapBar) / eCapBar) * 100 : 0);

  /* 最左栏：魔力（双层，解锁后点亮） */
  var magicOn = magicUnlocked();
  var mBar = E('magic-bar');
  if (mBar) mBar.classList.toggle('locked', !magicOn);
  var mRateLine = E('magic-rate-line');
  if (mRateLine) mRateLine.classList.toggle('locked', !magicOn);
  if (!magicOn){
    setText(E('m-idle'), '0');
    setText(E('m-capbar'), '0');
  }
  if (magicOn){
    var mg = gameState.magic;
    var mCap = magicCapEff();
    setText(E('m-idle'), fmt(mg.idle));
    setText(E('m-cur'), fmt(mg.current));
    setText(E('m-cap'), fmt(mCap));
    setText(E('m-capbar'), fmt(mCap));
    setText(E('m-rate'), '+' + fmtRate(mg.bars * magicPowerEff()) + ' / 秒');
    setWidth(E('m-fill-total'), mCap > 0 ? (mg.current / mCap) * 100 : 0);
    setWidth(E('m-fill-idle'), mCap > 0 ? (mg.idle / mCap) * 100 : 0);
  }

  /* 最左栏：信仰（紫条，第 102 关解锁 · 地灵殿篇）
     未解锁时也显示基础上限与理论恢复速率，别让人以为是坏掉的 0 */
  var faithOn = faithUnlocked();
  var fBar = E('faith-bar');
  if (fBar) fBar.classList.toggle('locked', !faithOn);
  var fRateLine = E('faith-rate-line');
  if (fRateLine) fRateLine.classList.toggle('locked', !faithOn);
  var fa = gameState.faith;
  var fCap = faithCapEff();
  setText(E('f-idle'), fmt(fa.idle));
  setText(E('f-cur'), fmt(fa.current));
  setText(E('f-cap'), fmt(fCap));
  setText(E('f-capbar'), fmt(fCap));
  setText(E('f-rate'), '+' + fmtRate(faithBarsEff() * faithPowerEff()) + ' / 秒');
  setWidth(E('f-fill-total'), fCap > 0 ? (Math.min(fa.current, fCap) / fCap) * 100 : 0);
  setWidth(E('f-fill-idle'), fCap > 0 ? (Math.min(fa.idle, fCap) / fCap) * 100 : 0);

  /* 最左栏：生命 / 核心数值 */
  setText(E('hp-text'), fmt(c.playerHp) + ' / ' + fmt(maxHp));
  setWidth(E('hp-fill'), maxHp > 0 ? (c.playerHp / maxHp) * 100 : 0);
  setText(E('l-atk'), fmt(totals.atk));
  setText(E('l-def'), fmt(totals.def));
  setText(E('l-num'), '×' + fmtMult(totals.number));
  setText(E('l-exp'), fmt(gameState.exp.current));

  /* 最左栏：计时 */
  setText(E('l-rebirth-time'), mmss(gameState.rebirth.elapsed));
  setText(E('l-autosave'), Math.max(0, Math.ceil(AUTOSAVE_SEC - saveAcc)) + 's');

  /* 最左栏：轮回入口 */
  var rbBtn = E('btn-open-rebirth');
  if (rbBtn){
    var unlocked = !!gameState.incursion.rebirthUnlocked;
    var rbLabel = unlocked ? '异变轮回（重生）' : '异变轮回（未解锁）';
    if (rbBtn.textContent !== rbLabel) rbBtn.textContent = rbLabel;
    if (rbBtn.disabled !== !unlocked) rbBtn.disabled = !unlocked;
    rbBtn.classList.toggle('page-on', unlocked && gameState.ui.view === 'rebirth');
    rbBtn.title = unlocked ? '进入异变轮回页面' : '历史击败第 5 关「红美铃」后解锁';
  }

  /* 左栏常驻按钮：当前所在页高亮 */
  var shopBtn = E('btn-open-shop');
  if (shopBtn) shopBtn.classList.toggle('page-on', gameState.ui.view === 'expShop');

  /* 左栏底部：游戏信息入口高亮 */
  var infoOn = (gameState.ui.view === 'info');
  var infoBtn = E('btn-open-info');
  if (infoBtn) infoBtn.classList.toggle('page-on', infoOn);
  var gearBtn = E('btn-open-info-gear');
  if (gearBtn) gearBtn.classList.toggle('page-on', infoOn && infoPage === 'settings');

  /* 左栏底部：圈钱小店（AP 常驻显示） */
  var apBtn = E('btn-open-sellout');
  if (apBtn){
    apBtn.classList.toggle('page-on', gameState.ui.view === 'sellout');
    setText(E('sellout-ap'), String(apNow()));
  }

  /* 左右栏总加成 */
  setText(E('sum-atk'), fmt(totals.rawAtk));
  setText(E('sum-def'), fmt(totals.rawDef));

  /* 当前视图的专项刷新 */
  var view = gameState.ui.view;

  /* 修行条目：只在修行页刷新，别的页不用每 tick 写 12 行 DOM */
  if (view === 'training') updateCards();

  /* 导航解锁状态 */
  updateNavLock();
  if (view === 'incursion') updateBattleView();
  else if (view === 'ngu') updateNGUView();
  else if (view === 'blood') updateBloodView();
  else if (view === 'sakura') updateSakuraView();
  else if (view === 'adventure') updateAdventureView();
  else if (view === 'inventory') updateInventoryView();
  else if (view === 'rebirth') updateRebirthView();
  else if (view === 'expShop') updateShopView();
  else if (view === 'sellout') updateSelloutView();
  else if (view === 'money') updateMoneyView();
  else if (view === 'wish') updateWishView();
  else if (view === 'info') updateInfoView();

  /* 左栏推图信息块 + 泰坦状态 */
  updateIncursionInfo();
  updateTitanStatus();
  updateSakuraStatus();
  updateNavDots();
  updateChallengeBanner();
  refreshTutorial();

  /* 成就检测：每秒最多一次 */
  if (Date.now() - achCheckAt > 1000){
    achCheckAt = Date.now();
    checkAchievements(false);
  }

  /* 悬停浮窗实时刷新 */
  tickTooltip();
}

/** 秒数 -> mm:ss（超过 99 分钟直接显示分钟数） */
function mmss(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  var m = Math.floor(sec / 60);
  var s = sec % 60;
  return (m < 10 ? '0' + m : String(m)) + ':' + ('0' + s).slice(-2);
}

/* ---------- 异变推图界面 ---------- */
/** 当前所处的章节（10 关一章） */
function stageChapter(stage){
  var n = Math.max(1, stage | 0);
  for (var i = 0; i < VOLUMES.length; i++){
    if (n >= VOLUMES[i].start && n <= VOLUMES[i].end) return VOLUMES[i].id;
  }
  return VOLUMES.length;
}
function volumeOf(ch){
  for (var i = 0; i < VOLUMES.length; i++) if (VOLUMES[i].id === ch) return VOLUMES[i];
  return null;
}

function stageChapterName(ch){
  for (var i = 0; i < VOLUMES.length; i++){
    if (VOLUMES[i].id === ch) return VOLUMES[i].name;
  }
  return '第 ' + ch + ' 卷';
}

function renderStageStrip(){
  var host = E('stage-strip');
  if (!host) return;

  var inc = gameState.incursion;
  var ch = stageChapter(inc.stage);
  var vol = volumeOf(ch);
  var start = vol ? vol.start : (ch - 1) * 10 + 1;
  var end = vol ? vol.end : (start + 9);

  var sig = ch + '|' + inc.stage + '|';
  for (var i = start; i <= end; i++) sig += inc.killsThisRebirth[i] ? '1' : '0';
  if (host.__sig === sig) return;
  host.__sig = sig;

  var html = '';
  for (var n = start; n <= end; n++){
    if (n > BOSS_COUNT) break;                 // 末卷不满 10 关时不能越界
    if (!BOSSES[n - 1]) break;
    var cls = 'cell';
    if (inc.killsThisRebirth[n]) cls += ' done';
    if (n === inc.stage) cls += ' cur';
    html += '<span class="' + cls + '" title="第 ' + n + ' 关 · ' + BOSSES[n - 1].name + '"></span>';
  }
  host.innerHTML = html;

  var capNode = E('stage-chapter');
  if (capNode) setText(capNode, stageChapterName(ch) + '　·　第 ' + start + '–' + Math.min(BOSS_COUNT, end) + ' 关');
}

function renderLog(){
  var host = E('log-list');
  if (!host) return;

  var log = gameState.incursion.log || [];
  var html = '';

  for (var i = 0; i < log.length; i++){
    var it = log[i];
    html += '<div class="log-item ' + escapeHtml(it.kind || '') + '">' +
              '<span class="log-time">' + timeStr(it.t) + '</span>' +
              escapeHtml(it.text) +
            '</div>';
  }

  if (!html) html = '<div class="log-empty">暂无战报。击败 Boss 后，战况会记录在这里。</div>';

  host.innerHTML = html;
  logDirty = false;
}

/* ---------- 幻想乡 NGU 界面 ---------- */
var NGU_REFS = {};

/* =========================================================
   魔力 NGU（消耗闲置魔力，重生只回收魔力）
   ========================================================= */
function nguMagicDef(id){
  for (var i = 0; i < NGU_MAGIC_DEFS.length; i++){
    if (NGU_MAGIC_DEFS[i].id === id) return NGU_MAGIC_DEFS[i];
  }
  return null;
}

function nguMagicCost(id){
  var def = nguMagicDef(id);
  var t = gameState.nguMagic ? gameState.nguMagic[id] : null;
  if (!def || !t) return 1;
  return Math.floor(def.baseCost * ((t.level | 0) + 1));
}

function nguMagicEffects(){
  var out = { bloodPct:0, expPct:0, cdPct:0, sakuraPct:0, boostPct:0 };
  if (challengeBonus().nguDisabled) return out;   // 琪露诺智商挑战：NGU 全线停摆
  if (!nguMagicUnlocked()) return out;            // 第 50 关之前魔力 NGU 未开通
  var g = gameState.nguMagic;
  if (!g) return out;
  out.bloodPct = nguPctOf('mBlood');
  out.expPct   = nguPctOf('mExp');
  out.cdPct    = nguPctOf('mCd');   // 双曲渐近，天然封顶 50%
  out.sakuraPct= nguPctOf('mSakura');   // 樱花催熟
  out.boostPct = nguPctOf('mBoost');
  return out;
}

function nguMagicProgressStep(dt){
  if (!nguMagicUnlocked()) return;
  var power = magicPowerEff();
  var speed = 1 + nguSpeedBonus();

  for (var i = 0; i < NGU_MAGIC_DEFS.length; i++){
    var id = NGU_MAGIC_DEFS[i].id;
    var t = gameState.nguMagic[id];
    if (!t || t.alloc <= 0) continue;

    t.progress += t.alloc * power * speed * dt;

    var guard = 0;
    while (t.progress >= nguMagicCost(id) && guard++ < 5000){
      t.progress -= nguMagicCost(id);
      t.level += 1;
    }
  }
}

/** 泰坦冷却实际值（受时间褶皱减免） */
function titanCooldownEff(def){
  if (!def) return 0;
  return def.cooldown * (1 - nguMagicEffects().cdPct / 100) * (1 - challengeBonus().titanCdPct / 100);
}

/* =========================================================
   强化石（Boosts）：装备的绿字强化
   ========================================================= */
function isStone(it){ return !!it && it.kind === 'stone'; }

function stoneTierDef(tier){
  var t = Math.max(1, Math.min(BOOST_TIERS.length - 1, tier | 0));
  return BOOST_TIERS[t] || BOOST_TIERS[1];
}

function boostGainMul(){
  return 1 + nguMagicEffects().boostPct / 100;
}

function stoneValue(st){
  if (!st) return 0;
  return Math.floor(stoneTierDef(st.tier).base * boostGainMul());
}

function stoneLabel(st){
  if (!st) return '';
  var roman = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ'][stoneTierDef(st.tier).tier] || '?';
  return (st.type === 'tough' ? '韧' : '力') + roman;
}

function stoneNew(type, tier, count){
  return {
    kind:'stone',
    type:(type === 'tough' ? 'tough' : 'power'),
    tier:Math.max(1, Math.min(BOOST_TIERS.length - 1, tier | 0)),
    count:Math.max(1, count | 0)
  };
}
/** 灵石堆叠数量：count 缺失（旧档）视为 1，耗尽后为 0 */
function stoneCount(st){
  if (!st) return 0;
  if (typeof st.count !== 'number' || !isFinite(st.count)) return 1;
  return Math.max(0, Math.floor(st.count));
}

/** 堆叠键：同类型 + 同品阶才能合并 */
function stoneKey(st){
  if (!st) return '';
  return (st.type === 'tough' ? 't' : 'p') + stoneTierDef(st.tier).tier;
}

/** 在一组格子中把同类灵石合并（纯函数，sanitize 也会调用） */
function mergeStoneStacksInBag(bag){
  if (!bag) return 0;
  var merged = 0;
  for (var i = 0; i < bag.length; i++){
    var a = bag[i];
    if (!a || !isStone(a)) continue;
    for (var j = i + 1; j < bag.length; j++){
      var b = bag[j];
      if (!b || !isStone(b)) continue;
      if (stoneKey(a) !== stoneKey(b)) continue;
      a.count = stoneCount(a) + stoneCount(b);
      bag[j] = null;
      merged++;
    }
  }
  return merged;
}

/** 强化上限 = 该装备当前等级自身的属性值 */
function boostCapOf(item){
  var def = item && ITEM_MAP[item.id];
  if (!def) return { power:0, toughness:0 };
  var lv = item.level | 0;
  return {
    power: itemStat(def.base.power, lv),
    toughness: itemStat(def.base.toughness, lv)
  };
}

function itemBoostP(item){ return Math.max(0, (item && item.boostPower) | 0); }
function itemBoostT(item){ return Math.max(0, (item && item.boostToughness) | 0); }

function itemPower(item){
  var def = item && ITEM_MAP[item.id];
  if (!def) return 0;
  return itemStat(def.base.power, item.level | 0) + itemBoostP(item);
}

function itemToughness(item){
  var def = item && ITEM_MAP[item.id];
  if (!def) return 0;
  return itemStat(def.base.toughness, item.level | 0) + itemBoostT(item);
}

function boostFull(item){
  var cap = boostCapOf(item);
  return itemBoostP(item) >= cap.power && itemBoostT(item) >= cap.toughness;
}

/** 毕业态：Lv.100 且双属性强化满 */
function graduated(item){
  return !!item && !isStone(item) && (item.level | 0) >= EQUIP_MAX_LEVEL && boostFull(item);
}

/** 把一颗灵石注入装备；返回是否成功 */
/** 注入 1 颗灵石；成功则 stone.count -= 1 */
function injectStone(item, stone){
  if (!item || isStone(item) || !stone) return false;
  var def = ITEM_MAP[item.id];
  if (!def) return false;
  if (stoneCount(stone) < 1) return false;

  var cap = boostCapOf(item);
  var gain = stoneValue(stone);
  if (gain <= 0) return false;

  if (stone.type === 'tough'){
    if (itemBoostT(item) >= cap.toughness) return false;
    item.boostToughness = Math.min(cap.toughness, itemBoostT(item) + gain);
  } else {
    if (itemBoostP(item) >= cap.power) return false;
    item.boostPower = Math.min(cap.power, itemBoostP(item) + gain);
  }
  stone.count = stoneCount(stone) - 1;
  return true;
}

/** 自动注入：优先给已穿戴的未满装备 */
function autoInjectStone(stone){
  var eq = gameState.inventory.equipped;
  for (var slot in eq){
    if (eq[slot] && injectStone(eq[slot], stone)) return true;
  }
  return false;
}

/** 一键注入：先身上，再背包里最高级的未满装备 */
/** 整理背包：装备（等级降序）→ 强化石（品阶降序），先合并同类灵石再重排 */
function sortBag(){
  var inv = gameState.inventory;
  var items = [];
  var i;

  mergeStoneStacksInBag(inv.bag);

  for (i = 0; i < bagSize(); i++){
    if (inv.bag[i]) items.push(inv.bag[i]);
  }

  var equip = [];
  var stones = [];
  for (i = 0; i < items.length; i++){
    if (isStone(items[i])) stones.push(items[i]);
    else equip.push(items[i]);
  }

  equip.sort(function(a, b){
    var d = (b.level | 0) - (a.level | 0);
    if (d !== 0) return d;
    return (a.id || '') < (b.id || '') ? -1 : 1;
  });

  stones.sort(function(a, b){
    var d = stoneTierDef(b.tier).tier - stoneTierDef(a.tier).tier;
    if (d !== 0) return d;
    return a.type === 'power' ? -1 : 1;
  });

  var out = equip.concat(stones);
  for (i = 0; i < bagSize(); i++) inv.bag[i] = out[i] || null;

  inv.selected = null;
  invSigCache = ''
  return out.length;
}

/** 一键注入：身上未满优先 → 背包里等级最高的未满装备顺延 → 全满则不动 */
function injectAllStones(){
  var inv = gameState.inventory;
  var used = 0;
  var guard = 0;

  while (guard++ < 20000){
    /* 取第一堆还有存货的灵石 */
    var si = -1;
    for (var i = 0; i < bagSize(); i++){
      if (isStone(inv.bag[i]) && stoneCount(inv.bag[i]) > 0){ si = i; break; }
    }
    if (si < 0) break;

    var stone = inv.bag[si];
    var done = false;
    var slot;

    /* 0) 当前选中的那件（背包或已穿戴）优先喂满 */
    if (inv.selected){
      var selItem = (inv.selected.where === 'bag')
        ? inv.bag[inv.selected.key]
        : inv.equipped[inv.selected.key];
      if (selItem && !isStone(selItem) && injectStone(selItem, stone)){ used++; done = true; }
    }

    /* 1) 已穿戴的未满装备 */
    if (!done){
      for (slot in inv.equipped){
        var eq = inv.equipped[slot];
        if (eq && injectStone(eq, stone)){ used++; done = true; break; }
      }
    }

    /* 2) 背包里等级最高的未满装备（逐个试，跳过已满的） */
    if (!done){
      var cand = [];
      for (var k = 0; k < bagSize(); k++){
        var it = inv.bag[k];
        if (it && !isStone(it)) cand.push(it);
      }
      cand.sort(function(a, b){ return (b.level | 0) - (a.level | 0); });

      for (var c = 0; c < cand.length; c++){
        if (injectStone(cand[c], stone)){ used++; done = true; break; }
      }
    }

    if (!done) break;                        /* 身上与背包都注不进去了 */
    if (stoneCount(stone) <= 0) inv.bag[si] = null;
  }

  return used;
}

/* ---------- 触屏强化：点选灵石后直接注入 ---------- */
/** 当前选中的灵石（只可能来自背包） */
function currentSelectedStone(){
  var inv = gameState.inventory;
  var sel = inv.selected;
  if (!sel || sel.where !== 'bag') return null;
  return isStone(inv.bag[sel.key]) ? inv.bag[sel.key] : null;
}

/** 把选中的灵石注入到指定部位（触屏快捷按钮） */
function injectSelectedStoneToSlot(slot){
  var inv = gameState.inventory;
  var stone = currentSelectedStone();
  if (!stone){ toast('请先在背包里点选强化石'); return; }

  var target = inv.equipped[slot];
  var slotName = '该部位';
  var defs = equipSlotDefs();
  for (var i = 0; i < defs.length; i++){
    if (defs[i].id === slot) slotName = defs[i].name;
  }
  if (slotName === '该部位' && slotBase(slot) === 'trinket'){
    slotName = (slot === 'trinket') ? '饰品' : ('饰品 ' + slot.slice(7));
  }
  if (!target){ toast(slotName + '还没有装备'); return; }

  if (!injectStone(target, stone)){
    toast('「' + itemLabel(target) + '」的' + (stone.type === 'tough' ? '韧性' : '力量') + '已经强化满了');
    return;
  }

  var label = stoneLabel(stone);
  var left = stoneCount(stone);
  if (left <= 0) inv.bag[inv.selected.key] = null;
  inv.selected = left > 0 ? { where:'bag', key:inv.selected.key } : null;
  invSigCache = '';
  hideTooltip();
  toast('已把「' + label + '」注入' + slotName + (left > 0 ? ('（剩 ' + left + ' 颗）') : ''));
  updateUI();
}

/** 自动注入到身上未满的装备（触屏快捷按钮） */
function injectSelectedStoneAuto(){
  var inv = gameState.inventory;
  var stone = currentSelectedStone();
  if (!stone){ toast('请先在背包里点选强化石'); return; }

  if (!autoInjectStone(stone)){
    toast('身上没有可强化的未满装备，可试试「一键注入灵石」顺延到背包');
    return;
  }

  var label = stoneLabel(stone);
  var left = stoneCount(stone);
  if (left <= 0) inv.bag[inv.selected.key] = null;
  inv.selected = left > 0 ? { where:'bag', key:inv.selected.key } : null;
  invSigCache = '';
  hideTooltip();
  toast('已把「' + label + '」注入已穿戴装备' + (left > 0 ? ('（剩 ' + left + ' 颗）') : ''));
  updateUI();
}

/** 掉落一颗灵石（独立掉率，不挤占装备） */
function dropStone(tier){
  var stone = stoneNew(Math.random() < 0.5 ? 'power' : 'tough', tier);
  var label = stoneLabel(stone);
  var val = stoneValue(stone);

  if (addItem(stone)) pushAdvLog('获得强化石「' + label + '」（+' + val + '）', 'good');
  else pushAdvLog('背包已满，强化石「' + label + '」丢失', 'bad');
}
var nguTab = 'energy';

function switchNguTab(mode){
  nguTab = (mode === 'magic') ? 'magic' : 'energy';

  var tabs = document.querySelectorAll('.ngu-tab');
  for (var i = 0; i < tabs.length; i++){
    tabs[i].classList.toggle('on', tabs[i].dataset.nguTab === nguTab);
  }
  var eList = E('ngu-list');
  if (eList) eList.hidden = (nguTab !== 'energy');
  var mList = E('ngu-magic-list');
  if (mList) mList.hidden = (nguTab !== 'magic');
}

function buildNGUUI(){
  buildNguList('ngu-list', NGU_DEFS, 'energy');
  buildNguList('ngu-magic-list', NGU_MAGIC_DEFS, 'magic');
  switchNguTab(nguTab);
}

/** AP「NGU 智能挂机芯片」：达标后停投并顺流给下一条 */
function qolNguTarget(){ return selloutHas('ngu_target'); }

function nguTargetOf(id, mode){
  var store = (mode === 'magic') ? gameState.nguMagic : gameState.ngu;
  var t = store ? store[id] : null;
  var v = t ? (t.target | 0) : 0;
  return (isFinite(v) && v > 0) ? v : 0;
}

function setNguTarget(id, mode, v){
  if (!qolNguTarget()){ toast('「NGU 智能挂机芯片」未解锁：去八云紫的圈钱小店购买'); return; }
  var store = (mode === 'magic') ? gameState.nguMagic : gameState.ngu;
  var t = store ? store[id] : null;
  if (!t) return;
  var n = Math.floor(parseFloat(v));
  if (!isFinite(n) || n < 0) n = 0;
  t.target = Math.min(999999, n);
  toast(t.target > 0
    ? ('目标等级：Lv.' + t.target + '（达标后自动顺延）')
    : '已取消目标等级');
  updateUI();
  saveGame(true);
}

/** 每 tick：达标的 NGU 把分配顺流给下一条没达标的 */
function stepNguTargets(){
  if (!qolNguTarget()) return;
  var chains = [
    { defs: NGU_DEFS, store: gameState.ngu, refresh: refreshIdle },
    { defs: NGU_MAGIC_DEFS, store: gameState.nguMagic, refresh: refreshMagicIdle }
  ];

  for (var c = 0; c < chains.length; c++){
    var defs = chains[c].defs;
    var store = chains[c].store;
    var moved = false;

    for (var i = 0; i < defs.length; i++){
      var id = defs[i].id;
      var cur = store[id];
      if (!cur) continue;
      if (!cur.target || (cur.alloc | 0) <= 0) continue;
      if ((cur.level | 0) < cur.target) continue;

      var give = cur.alloc;
      cur.alloc = 0;

      /* 先往后找，再从头找 */
      var targets = [];
      for (var j = i + 1; j < defs.length; j++) targets.push(defs[j].id);
      for (var k = 0; k < i; k++) targets.push(defs[k].id);

      for (var x = 0; x < targets.length; x++){
        var nt = store[targets[x]];
        if (!nt) continue;
        if (nt.target && (nt.level | 0) >= nt.target) continue;
        nt.alloc = (nt.alloc || 0) + give;
        moved = true;
        break;
      }
    }

    if (moved) chains[c].refresh();
  }
}

function buildNguList(hostId, defs, mode){
  var host = E(hostId);
  if (!host) return;
  host.innerHTML = '';

  var resName = (mode === 'magic') ? '魔力' : '灵力';

  defs.forEach(function(def){
    var node = document.createElement('div');
    node.className = 'trow ' + (mode === 'magic' ? 'nguMagic' : 'ngu');
    node.dataset.id = def.id;
    node.dataset.nguMode = mode;
    node.setAttribute('data-tip', 'ngu-row');
    node.title = def.effect;
    node.innerHTML =
      '<div class="pbar">' +
        '<i data-f="fill"></i>' +
        '<span class="plabel"><span data-f="label">' + def.name + '</span></span>' +
      '</div>' +
      '<div class="tcell" data-f="lvbox"><b data-f="lv">Lv.0</b><i class="soft-tag" data-f="tag" hidden></i><br><span class="tiny" data-f="effect">+0%</span>' +
        '<span class="ngu-target-wrap" data-f="targetwrap" hidden>' +
          '<input class="ngu-target" type="number" min="0" step="1" data-f="target" value="0" title="目标等级（0 = 不设目标）">' +
        '</span>' +
      '</div>' +
      '<div class="tcell" data-f="allocbox"><b data-f="alloc">0</b><br><span class="tiny">已分配</span></div>' +
      '<button class="btn btn-sq" data-act="add" title="分配' + resName + '">+</button>' +
      '<button class="btn btn-sq" data-act="sub" title="回收' + resName + '">−</button>' +
      '<button class="btn btn-cap" data-act="cap" data-tip="cap-btn" title="补足到单 tick 满速">上限</button>';
    host.appendChild(node);

    NGU_REFS[def.id] = {
      node: node,
      fill: node.querySelector('[data-f="fill"]'),
      label: node.querySelector('[data-f="label"]'),
      lv: node.querySelector('[data-f="lv"]'),
      tag: node.querySelector('[data-f="tag"]'),
      targetWrap: node.querySelector('[data-f="targetwrap"]'),
      targetInput: node.querySelector('[data-f="target"]'),
      effect: node.querySelector('[data-f="effect"]'),
      alloc: node.querySelector('[data-f="alloc"]'),
      add: node.querySelector('[data-act="add"]'),
      sub: node.querySelector('[data-act="sub"]'),
      cap: node.querySelector('[data-act="cap"]')
    };
  });

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    var row = btn.closest('.trow');
    if (!row) return;
    var id = row.dataset.id;
    var act = btn.dataset.act;

    if (mode === 'magic'){
      if (act === 'add') nguMagicAlloc(id, 1);
      else if (act === 'sub') nguMagicAlloc(id, -1);
      else if (act === 'cap') nguMagicCap(id);
    } else {
      if (act === 'add') nguAlloc(id, 1);
      else if (act === 'sub') nguAlloc(id, -1);
      else if (act === 'cap') nguCap(id);
    }
    updateUI();
  });
}

function nguEffectText(id, level){
  var def = nguDefAny(id);
  if (!def) return '';
  var lv = (level === undefined) ? nguCurrentLevel(id) : (level | 0);
  var pct = nguBonusOfDef(def, lv) * 100;
  var sign = (def.mode === 'cd') ? '-' : '+';
  return sign + (Math.round(pct * 10) / 10).toFixed(1) + '% ' + (def.label || '');
}

/* ---------- 魔力 NGU：分配 ---------- */
function nguMagicAmountFor(id, dir){
  var t = gameState.nguMagic[id];
  var pool = dir > 0 ? Math.floor(gameState.magic.idle) : t.alloc;

  if (allocPreset === 'input') return Math.max(1, Math.floor(inputAmount));
  if (allocPreset === 'max') return pool;
  if (allocPreset === 'half') return Math.max(1, Math.floor(pool / 2));
  if (allocPreset === 'quarter') return Math.max(1, Math.floor(pool / 4));
  if (allocPreset === 'spareHalf'){
    var need = tickNeed(nguMagicCost(id), magicNguSecRate()) - t.alloc;
    return Math.max(1, Math.ceil(need / 2));
  }
  return 1;
}

function nguMagicAlloc(id, dir){
  if (!nguMagicUnlocked()) return;
  var t = gameState.nguMagic[id];
  if (!t) return;

  if (dir > 0){
    var idle = Math.floor(gameState.magic.idle);
    if (idle < 1){ toast('没有闲置魔力'); return; }
    var add = Math.min(nguMagicAmountFor(id, 1), idle);
    if (add < 1) add = Math.min(1, idle);
    t.alloc += add;
  } else {
    if (t.alloc < 1) return;
    t.alloc = Math.max(0, t.alloc - Math.min(nguMagicAmountFor(id, -1), t.alloc));
  }
  refreshMagicIdle();
}

function nguMagicCap(id){
  if (!nguMagicUnlocked()) return;
  var t = gameState.nguMagic[id];
  if (!t) return;

  var need = tickNeed(nguMagicCost(id), magicNguSecRate());
  var def = nguDefAny(id);

  applyCapExact(t, need, gameState.magic.idle, def ? def.name : '魔力 NGU', refreshMagicIdle);
}

function nguAmountFor(id, dir){
  var t = gameState.ngu[id];
  var e = gameState.energy;
  var pool = dir > 0 ? Math.floor(e.idle) : t.alloc;

  if (allocPreset === 'input') return Math.max(1, Math.floor(inputAmount));
  if (allocPreset === 'max') return pool;
  if (allocPreset === 'half') return Math.max(1, Math.floor(pool / 2));
  if (allocPreset === 'quarter') return Math.max(1, Math.floor(pool / 4));
  if (allocPreset === 'spareHalf'){
    var need = tickNeed(nguCost(id), nguSecRate()) - t.alloc;
    return Math.max(1, Math.ceil(need / 2));
  }
  return 1;
}

function nguAlloc(id, dir){
  if (!nguUnlocked()) return;

  var t = gameState.ngu[id];
  var e = gameState.energy;

  if (dir > 0){
    var idle = Math.floor(e.idle);
    if (idle < 1){ toast('没有闲置灵力可分配'); return; }
    var add = Math.min(nguAmountFor(id, 1), idle);
    if (add < 1) add = Math.min(1, idle);
    t.alloc += add;
  } else {
    if (t.alloc < 1) return;
    var sub = Math.min(nguAmountFor(id, -1), t.alloc);
    t.alloc = Math.max(0, t.alloc - sub);
  }

  refreshIdle();
}

function nguCap(id){
  if (!nguUnlocked()) return;
  var t = gameState.ngu[id];
  if (!t) return;

  var need = tickNeed(nguCost(id), nguSecRate());
  var def = nguDefAny(id);

  applyCapExact(t, need, gameState.energy.idle, def ? def.name : 'NGU', refreshIdle);
}

function updateNGUView(){
  setText(E('ngu-speed'), '+' + fmtRate(nguSpeedBonus() * 100) + '%');

  var magicOn = nguMagicUnlocked();
  var tabMagic = E('ngu-tab-magic');
  if (tabMagic) tabMagic.disabled = !magicOn;
  if (!magicOn && nguTab === 'magic') switchNguTab('energy');

  var spreadE = E('btn-ngu-spread-energy');
  if (spreadE) spreadE.disabled = !nguUnlocked();
  var spreadM = E('btn-ngu-spread-magic');
  if (spreadM) spreadM.disabled = !magicOn;

  updateNguList(NGU_DEFS, 'energy');
  updateNguList(NGU_MAGIC_DEFS, 'magic');
}

function updateNguList(defs, mode){
  var isMagic = (mode === 'magic');
  var idle = Math.floor(isMagic ? gameState.magic.idle : gameState.energy.idle);
  var state = isMagic ? gameState.nguMagic : gameState.ngu;

  var qolTarget = qolNguTarget();

  for (var i = 0; i < defs.length; i++){
    var def = defs[i];
    var t = state[def.id];
    var refs = NGU_REFS[def.id];
    if (!t || !refs) continue;

    if (refs.targetWrap){
      refs.targetWrap.hidden = !qolTarget;
      if (qolTarget && refs.targetInput){
        var tv = String(t.target | 0);
        if (refs.targetInput.value !== tv && document.activeElement !== refs.targetInput){
          refs.targetInput.value = tv;
        }
        refs.node.classList.toggle('tgt-done', !!(t.target && (t.level | 0) >= t.target));
      }
    }

    var cost = isMagic ? nguMagicCost(def.id) : nguCost(def.id);
    var pct = cost > 0 ? Math.min(100, (t.progress / cost) * 100) : 0;

    /* 满速锁满条（与修行同一套判定） */
    var nguNeed = tickNeed(cost, isMagic ? magicNguSecRate() : nguSecRate());
    var nguFull = nguNeed > 0 && t.alloc >= nguNeed;
    if (nguFull) pct = 100;

    setText(refs.label, def.name + '　' + def.short + '　' + (nguFull ? '满速' : pct.toFixed(1) + '%'));
    refs.node.classList.toggle('fullspeed', nguFull);
    setText(refs.lv, 'Lv.' + t.level);
    setText(refs.effect, nguEffectText(def.id, t.level));

    /* 软上限标识：>100 橙色一阶，>1000 红金二阶 */
    var tier = nguSoftTier(t.level);
    if (refs.tag){
      refs.tag.hidden = (tier === 0);
      if (tier > 0){
        setText(refs.tag, tier === 2 ? '二阶软上限' : '一阶软上限');
        refs.tag.className = 'soft-tag' + (tier === 2 ? ' tier2' : '');
      }
    }
    setText(refs.alloc, String(t.alloc));
    setWidth(refs.fill, pct);

    refs.add.disabled = idle < 1;
    refs.sub.disabled = t.alloc < 1;
    refs.cap.disabled = idle < 1;
  }
}

/* ---------- 红雾仪式界面 ---------- */
var BLOOD_REFS = {};

/* =========================================================
   西行妖（Sakura Tree）
   ========================================================= */
function sakuraUnlocked(){
  return gameState.incursion.bestStageEver >= SAKURA_UNLOCK_STAGE;
}

function fruitDef(id){
  for (var i = 0; i < SAKURA_FRUITS.length; i++){
    if (SAKURA_FRUITS[i].id === id) return SAKURA_FRUITS[i];
  }
  return null;
}

function fruitState(id){
  var f = gameState.sakura.fruits;
  if (!f[id]) f[id] = { maxTier: 1, maturity: 0, active: true };
  return f[id];
}

function fruitUnlocked(def){
  return gameState.incursion.bestStageEver >= def.unlockStage;
}

function fruitTier(id){
  return Math.floor(fruitState(id).maturity);
}

function fruitScale(t){
  return Math.pow(Math.max(0, t), 1.5);
}

/** 樱之种子产出倍率（装备「西行妖种子产出%」词条：食用附赠与转种子共享） */
function sakuraSeedMul(){
  return 1 + (equipBonus().sakuraSeedPct || 0) / 100;
}

function fruitUpgradeCost(def, st){
  return Math.floor(def.baseSeedCost * Math.pow(2.2, st.maxTier - 1));
}

/** 每帧生长 */
function sakuraStep(dt){
  if (!sakuraUnlocked()) return;
  /* 奇迹「冥界自动园丁」：满阶自动收获（模式取 gameState.sakura.autoMode，默认食用） */
  if (wishAutoSakuraOn()){
    for (var ai = 0; ai < SAKURA_FRUITS.length; ai++){
      var ad = SAKURA_FRUITS[ai];
      if (!fruitUnlocked(ad)) continue;
      var ast = fruitState(ad.id);
      if (ast.active && ast.maturity >= ast.maxTier && ast.maxTier >= 1){
        harvestFruit(ad.id, fruitModeOf(ad.id));
      }
    }
  }
  var rate = dt / SAKURA_GROWTH * sakuraSpeedMul();

  for (var i = 0; i < SAKURA_FRUITS.length; i++){
    var def = SAKURA_FRUITS[i];
    var st = fruitState(def.id);
    if (!st.active) continue;
    if (!fruitUnlocked(def)) continue;
    if (st.maturity >= st.maxTier) continue;
    st.maturity = Math.min(st.maxTier, st.maturity + rate);
  }
}

function sakuraHarvestable(){
  var n = 0;
  for (var i = 0; i < SAKURA_FRUITS.length; i++){
    var def = SAKURA_FRUITS[i];
    if (!fruitUnlocked(def)) continue;
    if (fruitTier(def.id) >= 1) n++;
  }
  return n;
}

/** 当前最高已解锁区域的灵石档位 */
function highestStoneTier(){
  var best = 1;
  for (var i = 0; i < ZONES.length; i++){
    var z = ZONES[i];
    if (!z || z.safe || !z.stoneTier) continue;
    if (zoneUnlocked(z.id) && z.stoneTier > best) best = z.stoneTier;
  }
  return best;
}

/** 食用收益预览（不应用） */
function fruitRewardInfo(def, t){
  var s = fruitScale(t);

  if (def.type === 'energy') return { label:'灵力上限', value:'+' + fmt(Math.floor(15 * s)) };
  if (def.type === 'exp')    return { label:'EXP', value:'+' + fmt(Math.floor(8 * s * expGainMul())) };
  if (def.type === 'body'){
    var v = Math.floor(6 * s);
    return { label:'冒险力量 / 韧性', value:'+' + fmt(v) + ' / +' + fmt(v) };
  }
  if (def.type === 'blood')  return { label:'红雾', value:'+' + fmt(Math.floor(300 * s * bloodYieldMul())) };
  if (def.type === 'luck')   return { label:'永久掉率', value:'+' + (0.5 * t).toFixed(1) + '% · +1 颗' + stoneTierDef(highestStoneTier()).name };
  if (def.type === 'void')   return { label:'本轮 Number', value:'×' + fmtMult(1 + 0.15 * s) };
  return { label:'', value:'' };
}

function applyFruitReward(def, t){
  var s = fruitScale(t);

  if (def.type === 'energy'){
    gameState.energy.cap += Math.floor(15 * s);
  } else if (def.type === 'exp'){
    var exp = Math.floor(8 * s * expGainMul());
    gameState.exp.current += exp;
    gameState.exp.total += exp;
  } else if (def.type === 'body'){
    var v = Math.floor(6 * s);
    gameState.adventure.base.power += v;
    gameState.adventure.base.toughness += v;
  } else if (def.type === 'blood'){
    var b = Math.floor(300 * s * bloodYieldMul());
    gameState.blood.total += b;
    gameState.blood.ever += b;
  } else if (def.type === 'luck'){
    gameState.sakura.luckPct += 0.5 * t;
    dropStone(highestStoneTier());
  } else if (def.type === 'void'){
    gameState.sakura.voidMult *= (1 + 0.15 * s);
  }

  return fruitRewardInfo(def, t);
}

/** 收割：mode = 'eat' | 'seed' */
function harvestFruit(id, mode){
  var def = fruitDef(id);
  if (!def || !fruitUnlocked(def)) return false;

  var st = fruitState(id);
  var t = Math.floor(st.maturity);
  if (t < 1) return false;

  gameState.stats.totalFruitsHarvested = (gameState.stats.totalFruitsHarvested || 0) + 1;

  var s = fruitScale(t);
  var gained;

  if (mode === 'seed'){
    gained = Math.floor(10 * s * sakuraSeedMul());
    gameState.sakura.seeds += gained;
    st.maturity = 0;
    pushAdvLog('西行妖：' + def.name + ' 转成 ' + gained + ' 颗种子', 'good');
  } else {
    var info = applyFruitReward(def, t);
    gained = Math.floor(3 * s * sakuraSeedMul());
    gameState.sakura.seeds += gained;
    st.maturity = 0;
    pushAdvLog('西行妖：食用 ' + def.name + '（' + info.label + ' ' + info.value + '），+' + gained + ' 颗种子', 'good');
  }

  return true;
}

/** AP「西行妖自动园丁」：每颗果实各自的预设 */
function qolSakuraAuto(){ return selloutHas('sakura_auto'); }

function fruitModeOf(id){
  if (qolSakuraAuto() && gameState.sakura.fruitMode && gameState.sakura.fruitMode[id]){
    return gameState.sakura.fruitMode[id] === 'seed' ? 'seed' : 'eat';
  }
  return (gameState.sakura.autoMode === 'seed') ? 'seed' : 'eat';
}

function setFruitMode(id, mode){
  if (!qolSakuraAuto()){ toast('「西行妖自动园丁」未解锁：去八云紫的圈钱小店购买'); return; }
  if (!gameState.sakura.fruitMode || typeof gameState.sakura.fruitMode !== 'object') gameState.sakura.fruitMode = {};
  gameState.sakura.fruitMode[id] = (mode === 'seed') ? 'seed' : 'eat';
  updateSakuraView();
  saveGame(true);
  var d = fruitDef(id);
  toast('「' + (d ? d.name : id) + '」预设已设为：' + (mode === 'seed' ? '换 3× 种子' : '直接吃掉'));
}

/** AP 一键收割：按各自预设收掉所有成熟果实 */
function harvestAllPreset(){
  if (!qolSakuraAuto()){ toast('「西行妖自动园丁」未解锁：去八云紫的圈钱小店购买'); return; }
  if (!sakuraUnlocked()){ toast('西行妖尚未解锁'); return; }

  var n = 0;
  var eat = 0;
  var seed = 0;
  for (var i = 0; i < SAKURA_FRUITS.length; i++){
    var def = SAKURA_FRUITS[i];
    if (!fruitUnlocked(def)) continue;
    if (fruitTier(def.id) < 1) continue;
    var m = fruitModeOf(def.id);
    if (harvestFruit(def.id, m)){
      n++;
      if (m === 'seed') seed++; else eat++;
    }
  }

  invSigCache = '';
  updateUI();
  toast(n > 0 ? ('已收割 ' + n + ' 颗（食用 ' + eat + ' · 转种子 ' + seed + '）') : '当前没有成熟的果实');
}

/** 一键收获 */
function harvestAll(mode){
  if (!sakuraUnlocked()){ toast('西行妖尚未解锁'); return; }

  var n = 0;
  for (var i = 0; i < SAKURA_FRUITS.length; i++){
    var def = SAKURA_FRUITS[i];
    if (!fruitUnlocked(def)) continue;
    if (fruitTier(def.id) < 1) continue;
    if (harvestFruit(def.id, mode)) n++;
  }

  toast(n > 0 ? ('已收获 ' + n + ' 颗果实') : '当前没有成熟的果实');
}

/** 用种子升阶 */
function upgradeFruit(id){
  var def = fruitDef(id);
  var st = fruitState(id);
  if (!def || !fruitUnlocked(def)) return;

  if (st.maxTier >= SAKURA_MAX_TIER){
    toast('已达最高 ' + SAKURA_MAX_TIER + ' 阶');
    return;
  }

  var cost = fruitUpgradeCost(def, st);
  if (gameState.sakura.seeds < cost){
    toast('樱之种子不足（需要 ' + fmt(cost) + ' 颗）');
    return;
  }

  gameState.sakura.seeds -= cost;
  st.maxTier += 1;
  toast(def.name + ' 升到 ' + st.maxTier + ' 阶');
}

/* ---------- 西行妖界面 ---------- */
var SAKURA_REFS = {};

function buildSakuraUI(){
  var host = E('sakura-grid');
  if (!host) return;
  host.innerHTML = '';
  SAKURA_REFS = {};

  SAKURA_FRUITS.forEach(function(def){
    var card = document.createElement('div');
    card.className = 'sakura-card';
    card.dataset.id = def.id;
    card.setAttribute('data-tip', 'sakura-card');
    card.innerHTML =
      '<div class="sk-head">' +
        '<span class="sk-name">' + def.name + '</span>' +
        '<label class="sk-toggle"><input type="checkbox" data-f="active" checked> 激活</label>' +
      '</div>' +
      '<div class="sk-tier">成熟 <b data-f="tier">0</b> / <b data-f="max">1</b> 阶</div>' +
      '<div class="bar sk-bar"><i data-f="fill"></i></div>' +
      '<div class="sk-time" data-f="time">生长中</div>' +
      '<div class="sk-mode" data-f="modewrap" hidden>' +
        '<button class="btn btn-mini" data-mode="eat">直接吃掉</button>' +
        '<button class="btn btn-mini" data-mode="seed">换 3× 种子</button>' +
      '</div>' +
      '<div class="sk-acts">' +
        '<button class="btn btn-mini" data-act="eat" data-tip="sakura-eat">食用</button>' +
        '<button class="btn btn-mini" data-act="seed" data-tip="sakura-seed">转种子</button>' +
        '<button class="btn btn-mini" data-act="up" data-tip="sakura-up">升阶</button>' +
      '</div>' +
      '<div class="sk-lock" data-f="lock" hidden></div>';
    host.appendChild(card);

    SAKURA_REFS[def.id] = {
      card: card,
      tier: card.querySelector('[data-f="tier"]'),
      max: card.querySelector('[data-f="max"]'),
      fill: card.querySelector('[data-f="fill"]'),
      time: card.querySelector('[data-f="time"]'),
      lock: card.querySelector('[data-f="lock"]'),
      acts: card.querySelector('.sk-acts'),
      modeWrap: card.querySelector('[data-f="modewrap"]'),
      active: card.querySelector('[data-f="active"]'),
      eat: card.querySelector('[data-act="eat"]'),
      seed: card.querySelector('[data-act="seed"]'),
      up: card.querySelector('[data-act="up"]')
    };
  });

  host.addEventListener('click', function(ev){
    var modeBtn = ev.target.closest('button[data-mode]');
    if (modeBtn){
      var mcard = modeBtn.closest('.sakura-card');
      if (mcard) setFruitMode(mcard.dataset.id, modeBtn.dataset.mode);
      return;
    }

    var btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    var card = btn.closest('.sakura-card');
    if (!card) return;

    var id = card.dataset.id;
    var act = btn.dataset.act;

    if (act === 'eat') harvestFruit(id, 'eat');
    else if (act === 'seed') harvestFruit(id, 'seed');
    else if (act === 'up') upgradeFruit(id);

    invSigCache = '';
    updateUI();
  });

  host.addEventListener('change', function(ev){
    var cb = ev.target.closest('input[data-f="active"]');
    if (!cb) return;
    var card = cb.closest('.sakura-card');
    if (!card) return;
    fruitState(card.dataset.id).active = !!cb.checked;
    updateUI();
  });
}

function updateSakuraView(){
  setText(E('sakura-seeds'), fmt(gameState.sakura.seeds));

  var qh = E('btn-sakura-harvest-preset');
  if (qh){
    var canHarvest = qolSakuraAuto() && sakuraUnlocked();
    qh.hidden = !canHarvest;
    qh.disabled = !canHarvest || sakuraHarvestable() < 1;
  }
  setText(E('sakura-hint'), '成熟 ' + sakuraHarvestable() + ' 颗 · 最高 ' + SAKURA_MAX_TIER + ' 阶');

  /* 自动园丁模式（守矢奇迹「冥界自动园丁」） */
  var autoOn = wishAutoSakuraOn();
  var mode = (gameState.sakura.autoMode === 'seed') ? 'seed' : 'eat';
  var btnEat = E('btn-sakura-auto-eat');
  var btnSeed = E('btn-sakura-auto-seed');
  if (btnEat){
    btnEat.disabled = !autoOn;
    btnEat.classList.toggle('on', autoOn && mode === 'eat');
  }
  if (btnSeed){
    btnSeed.disabled = !autoOn;
    btnSeed.classList.toggle('on', autoOn && mode === 'seed');
  }
  var note = E('sakura-auto-note');
  if (note){
    note.classList.toggle('off', !autoOn);
    setText(note, autoOn
      ? ('自动园丁已启用：果实长到当前满阶时自动' + (mode === 'seed' ? '转成种子（放弃属性，种子 ×3）' : '食用（拿属性与 EXP）'))
      : '自动园丁未启用：研究守矢奇迹「冥界自动园丁」（第 104 关解锁）后可在此切换模式');
  }

  for (var i = 0; i < SAKURA_FRUITS.length; i++){
    var def = SAKURA_FRUITS[i];
    var st = fruitState(def.id);
    var refs = SAKURA_REFS[def.id];
    if (!refs) continue;

    var unlocked = fruitUnlocked(def);
    var t = Math.floor(st.maturity);

    refs.card.classList.toggle('locked', !unlocked);
    refs.card.classList.toggle('ripe', unlocked && t >= 1);

    if (!unlocked){
      refs.lock.hidden = false;
      setText(refs.lock, '需历史击败第 ' + def.unlockStage + ' 关解锁');
      refs.acts.hidden = true;
      refs.time.hidden = true;
      setWidth(refs.fill, 0);
      continue;
    }

    refs.lock.hidden = true;
    refs.acts.hidden = false;
    refs.time.hidden = false;

    /* AP「西行妖自动园丁」：每颗果实独立预设 */
    if (refs.modeWrap){
      var qolMode = qolSakuraAuto();
      refs.modeWrap.hidden = !qolMode;
      if (qolMode){
        var fm = fruitModeOf(def.id);
        var mBtns = refs.modeWrap.querySelectorAll('button[data-mode]');
        for (var mb = 0; mb < mBtns.length; mb++){
          mBtns[mb].classList.toggle('on', mBtns[mb].dataset.mode === fm);
        }
      }
    }

    setText(refs.tier, String(t));
    setText(refs.max, String(st.maxTier));
    setWidth(refs.fill, st.maxTier > 0 ? Math.min(100, (st.maturity / st.maxTier) * 100) : 0);

    if (st.maturity >= st.maxTier){
      setText(refs.time, '已完全成熟' + (st.active ? '' : '（已暂停）'));
    } else if (!st.active){
      setText(refs.time, '已暂停生长');
    } else {
      var next = Math.floor(st.maturity) + 1;
      var remain = (next - st.maturity) * SAKURA_GROWTH;
      setText(refs.time, '距下一阶 ' + mmss(remain));
    }

    if (refs.active && refs.active.checked !== !!st.active) refs.active.checked = !!st.active;

    refs.eat.disabled = t < 1;
    refs.seed.disabled = t < 1;

    var maxed = st.maxTier >= SAKURA_MAX_TIER;
    var cost = maxed ? 0 : fruitUpgradeCost(def, st);
    refs.up.disabled = maxed || gameState.sakura.seeds < cost;
    setText(refs.up, maxed ? '已满阶' : ('升阶 (' + fmt(cost) + ')'));
  }
}

/** 左栏状态 */
function updateSakuraStatus(){
  var node = E('sakura-status');
  if (!node) return;

  if (!sakuraUnlocked()){
    node.className = 'sakura-status locked';
    setText(node, '未解锁 · 击败第 ' + SAKURA_UNLOCK_STAGE + ' 关');
    return;
  }

  var n = sakuraHarvestable();
  node.className = 'sakura-status' + (n > 0 ? ' ready' : '');
  setText(node, n > 0 ? ('西行妖：' + n + ' 颗果实可收获') : '西行妖：生长中…');
}

/* ---------- 西行妖悬停提示 ---------- */
function sakuraIdOf(el){
  var card = el.closest('.sakura-card');
  return card ? card.dataset.id : '';
}

function tipSakuraCard(el){
  var id = sakuraIdOf(el);
  var def = fruitDef(id);
  if (!def) return '';

  var st = fruitState(id);
  var t = Math.floor(st.maturity);
  var s = fruitScale(t);

  var h = tipHeader(def.name, '西行妖 · 成熟 ' + t + ' / ' + st.maxTier + ' 阶');
  if (!fruitUnlocked(def)){
    return h + tipLine('解锁条件', '历史击败第 ' + def.unlockStage + ' 关');
  }

  var info = fruitRewardInfo(def, t);
  h += tipLine('食用收益', info.label + ' ' + info.value);
  h += tipLine('食用附赠', '+' + fmt(Math.floor(3 * s * sakuraSeedMul())) + ' 颗种子');
  h += tipLine('转种子', '+' + fmt(Math.floor(10 * s * sakuraSeedMul())) + ' 颗种子');
  h += tipLine('生长', st.maturity >= st.maxTier ? '已完全成熟' : '每阶 ' + Math.round(SAKURA_GROWTH / 60) + ' 分钟');
  h += tipNote('「' + def.desc + '」');
  return h;
}

function tipSakuraEat(el){
  var id = sakuraIdOf(el);
  var def = fruitDef(id);
  if (!def) return '';

  var st = fruitState(id);
  var t = Math.floor(st.maturity);
  var s = fruitScale(t);
  var info = fruitRewardInfo(def, t);

  var h = tipHeader('直接食用', def.name + (t >= 1 ? ' · ' + t + ' 阶' : ' · 尚未成熟'));
  if (t < 1) return h + tipNote('至少成熟 1 阶才能食用。');

  h += tipLine('获得', info.label + ' ' + info.value);
  h += tipLine('附赠种子', '+' + fmt(Math.floor(3 * s * sakuraSeedMul())) + ' 颗');
  h += tipNote('吃完成熟度归零，重新开始生长。');
  return h;
}

function tipSakuraSeed(el){
  var id = sakuraIdOf(el);
  var def = fruitDef(id);
  if (!def) return '';

  var t = Math.floor(fruitState(id).maturity);
  var s = fruitScale(t);

  var h = tipHeader('转成种子', def.name + (t >= 1 ? ' · ' + t + ' 阶' : ' · 尚未成熟'));
  if (t < 1) return h + tipNote('至少成熟 1 阶才能转化。');

  h += tipLine('获得种子', '+' + fmt(Math.floor(10 * s * sakuraSeedMul())) + ' 颗');
  h += tipLine('放弃收益', fruitRewardInfo(def, t).label);
  h += tipNote('种子是 3 倍收益，专门用来把果实堆到 10 阶。');
  return h;
}

function tipSakuraUp(el){
  var id = sakuraIdOf(el);
  var def = fruitDef(id);
  if (!def) return '';

  var st = fruitState(id);
  var h = tipHeader('果实升阶', def.name + ' · ' + st.maxTier + ' / ' + SAKURA_MAX_TIER + ' 阶');

  if (!fruitUnlocked(def)){
    return h + tipLine('解锁条件', '历史击败第 ' + def.unlockStage + ' 关');
  }
  if (st.maxTier >= SAKURA_MAX_TIER){
    return h + tipNote('已经是满阶了，剩下的交给时间。');
  }

  var cost = fruitUpgradeCost(def, st);
  h += tipLine('消耗种子', fmt(cost) + ' 颗');
  h += tipLine('持有种子', fmt(gameState.sakura.seeds) + ' 颗');
  h += tipLine('升阶后上限', (st.maxTier + 1) + ' 阶');
  h += tipNote(gameState.sakura.seeds >= cost ? '种子够了，可以升。' : '种子不够，先去把果实转成种子。');
  return h;
}
/* =========================================================
   NGU 软上限 + 红雾永久科技树
   ========================================================= */
var NGU_SOFT_CAP  = 100;    // 一阶软上限
var NGU_SOFT_CAP2 = 1000;   // 二阶软上限

/**
 * 成长倍率类总加成（返回小数：0.015 → 1.5%/级）
 *   L <= 100  ：线性
 *   L <= 1000 ：100 级之后按 0.65 次方（系数 2.2）
 *   L > 1000  ：1000 级之后按 0.40 次方（系数 1.5）
 */
function getNguBonus(level, rate){
  var L = Math.max(0, Math.floor(level || 0));
  var r = rate || 0;
  if (L <= NGU_SOFT_CAP) return L * r;
  if (L <= NGU_SOFT_CAP2){
    return NGU_SOFT_CAP * r + 2.2 * r * Math.pow(L - NGU_SOFT_CAP, 0.65);
  }
  var at1000 = NGU_SOFT_CAP * r + 2.2 * r * Math.pow(NGU_SOFT_CAP2 - NGU_SOFT_CAP, 0.65);
  return at1000 + 1.5 * r * Math.pow(L - NGU_SOFT_CAP2, 0.40);
}

/** 冷却缩减类（双曲渐近）：maxRed × L / (L + k)，返回小数 */
function getNguCooldown(level, maxRed, k){
  var L = Math.max(0, Math.floor(level || 0));
  if (L <= 0) return 0;
  var kk = (k && k > 0) ? k : 1;
  return (maxRed || 0) * (L / (L + kk));
}

/** 按 def 取当前加成（小数）：growth 用 rate，cd 用 maxRed/k */
function nguBonusOfDef(def, level){
  if (!def) return 0;
  if (def.mode === 'cd') return getNguCooldown(level, def.maxRed, def.k);
  return getNguBonus(level, def.rate || 0);
}

/** 在两组 NGU 定义里找 id */
function nguDefAny(id){
  var i;
  for (i = 0; i < NGU_DEFS.length; i++) if (NGU_DEFS[i].id === id) return NGU_DEFS[i];
  for (i = 0; i < NGU_MAGIC_DEFS.length; i++) if (NGU_MAGIC_DEFS[i].id === id) return NGU_MAGIC_DEFS[i];
  return null;
}

/** 某条 NGU 的当前等级（灵力 / 魔力共用） */
function nguCurrentLevel(id){
  if (gameState.ngu && gameState.ngu[id]) return gameState.ngu[id].level | 0;
  if (gameState.nguMagic && gameState.nguMagic[id]) return gameState.nguMagic[id].level | 0;
  return 0;
}

/** 某条 NGU 的当前总加成，百分数形式（45.3 表示 +45.3%） */
function nguPctOf(id, level){
  var def = nguDefAny(id);
  if (!def) return 0;
  var lv = (level === undefined) ? nguCurrentLevel(id) : level;
  return nguBonusOfDef(def, lv) * 100;
}

/** 软上限档位：0 = 无，1 = 一阶(>100)，2 = 二阶(>1000) */
function nguSoftTier(level){
  var L = level | 0;
  if (L > NGU_SOFT_CAP2) return 2;
  if (L > NGU_SOFT_CAP) return 1;
  return 0;
}

function nguLevelOf(id){
  var st = gameState.ngu && gameState.ngu[id];
  return st ? (st.level | 0) : 0;
}

function nguMagicLevelOf(id){
  var st = gameState.nguMagic && gameState.nguMagic[id];
  return st ? (st.level | 0) : 0;
}

/* ---------- 红雾科技树 ---------- */
function bloodPerkDef(id){
  for (var i = 0; i < BLOOD_PERKS.length; i++){
    if (BLOOD_PERKS[i].id === id) return BLOOD_PERKS[i];
  }
  return null;
}

function bloodPerkLv(id){
  var p = gameState.blood.perks;
  if (!p) return 0;
  return Math.max(0, p[id] | 0);
}

function bloodPerkCost(id){
  var d = bloodPerkDef(id);
  if (!d) return 0;
  return Math.floor(d.base * Math.pow(d.mul, bloodPerkLv(id)));
}

function bloodPerkEffects(){
  var out = {
    pillCd: BLOOD_PILL_CD,
    pillGain: 1,
    nguSpeedPct: 0,
    thriftPct: 0,
    expPct: 0,
    sakuraPct: 0
  };
  if (!gameState.blood || !gameState.blood.perks) return out;

  var a = bloodPerkLv('alchemy');
  out.pillCd = Math.max(5 * 60, BLOOD_PILL_CD - a * 60);   // 最低 5 分钟
  out.pillGain = 1 + a * 0.15;

  out.nguSpeedPct = bloodPerkLv('nguFeed') * 12;
  out.thriftPct = Math.min(25, bloodPerkLv('thrift') * 5);
  out.expPct = bloodPerkLv('wisdom') * 4;
  out.sakuraPct = bloodPerkLv('sakuraFert') * 5;
  return out;
}

function buyBloodPerk(id){
  var d = bloodPerkDef(id);
  if (!d) return;

  var lv = bloodPerkLv(id);
  if (lv >= d.maxLv){ toast('「' + d.name + '」已满级'); return; }

  var cost = bloodPerkCost(id);
  if (gameState.blood.total < cost){
    toast('红雾不足（需要 ' + fmt(cost) + '）');
    return;
  }

  gameState.blood.total -= cost;
  gameState.blood.perks[id] = lv + 1;
  pushLog('红雾科技：「' + d.name + '」Lv.' + (lv + 1), 'good');
  toast('「' + d.name + '」升到 Lv.' + (lv + 1));
  updateUI();
  saveGame(true);
}

/** 西行妖生长/种子倍率（樱花催熟 NGU + 樱树血肥科技） */
function sakuraSpeedMul(){
  var pct = (nguMagicEffects().sakuraPct || 0) + bloodPerkEffects().sakuraPct;
  return 1 + pct / 100;
}

/* ---------- 科技树界面 ---------- */
var PERK_REFS = {};

function buildPerkUI(){
  var host = E('perk-grid');
  if (!host) return;
  host.innerHTML = '';
  PERK_REFS = {};

  BLOOD_PERKS.forEach(function(def){
    var card = document.createElement('div');
    card.className = 'perk-card';
    card.dataset.perk = def.id;
    card.innerHTML =
      '<div class="perk-head">' +
        '<b class="perk-name">' + def.name + '</b>' +
        '<span class="perk-lv" data-f="lv">Lv.0 / ' + def.maxLv + '</span>' +
      '</div>' +
      '<div class="perk-desc">' + def.effect + '</div>' +
      '<div class="perk-foot">' +
        '<span class="perk-cost" data-f="cost">0 红雾</span>' +
        '<button class="btn btn-mini" data-perk-up="' + def.id + '">升级</button>' +
      '</div>';
    host.appendChild(card);

    PERK_REFS[def.id] = {
      card: card,
      lv: card.querySelector('[data-f="lv"]'),
      cost: card.querySelector('[data-f="cost"]'),
      btn: card.querySelector('[data-perk-up]')
    };
  });

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-perk-up]');
    if (!btn) return;
    buyBloodPerk(btn.dataset.perkUp);
  });
}

function updatePerkUI(){
  for (var i = 0; i < BLOOD_PERKS.length; i++){
    var def = BLOOD_PERKS[i];
    var refs = PERK_REFS[def.id];
    if (!refs) continue;

    var lv = bloodPerkLv(def.id);
    var maxed = lv >= def.maxLv;
    var cost = bloodPerkCost(def.id);

    setText(refs.lv, 'Lv.' + lv + ' / ' + def.maxLv);
    refs.card.classList.toggle('maxed', maxed);

    if (maxed){
      setText(refs.cost, '已满级');
      refs.btn.disabled = true;
      refs.btn.textContent = '满级';
    } else {
      setText(refs.cost, fmt(cost) + ' 红雾');
      refs.btn.disabled = gameState.blood.total < cost;
      refs.btn.textContent = '升级';
    }
  }
}

function buildBloodUI(){
  var host = E('blood-list');
  if (!host) return;
  host.innerHTML = '';
  BLOOD_REFS = {};

  BLOOD_RITUALS.forEach(function(def){
    var node = document.createElement('div');
    node.className = 'trow blood';
    node.dataset.id = def.id;
    node.setAttribute('data-tip', 'blood-row');
    node.title = '每次完成产出 ' + def.yield + ' 红雾';
    node.innerHTML =
      '<div class="pbar">' +
        '<i data-f="fill"></i>' +
        '<span class="plabel"><span data-f="label">' + def.name + '</span></span>' +
      '</div>' +
      '<div class="tcell" data-f="lvbox"><b data-f="lv">Lv.0</b><br><span class="tiny">+' + def.yield + ' / 次</span></div>' +
      '<div class="tcell" data-f="allocbox"><b data-f="alloc">0</b><br><span class="tiny">已分配</span></div>' +
      '<button class="btn btn-sq" data-act="add" title="分配魔力">+</button>' +
      '<button class="btn btn-sq" data-act="sub" title="回收魔力">−</button>' +
      '<button class="btn btn-cap" data-act="cap" data-tip="cap-btn" title="补足到单 tick 满速">上限</button>';
    host.appendChild(node);

    BLOOD_REFS[def.id] = {
      node: node,
      fill: node.querySelector('[data-f="fill"]'),
      label: node.querySelector('[data-f="label"]'),
      lvbox: node.querySelector('[data-f="lvbox"]'),
      lv: node.querySelector('[data-f="lv"]'),
      allocbox: node.querySelector('[data-f="allocbox"]'),
      alloc: node.querySelector('[data-f="alloc"]'),
      add: node.querySelector('[data-act="add"]'),
      sub: node.querySelector('[data-act="sub"]'),
      cap: node.querySelector('[data-act="cap"]')
    };
  });

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-act]');
    if (!btn) return;
    var row = btn.closest('.trow');
    if (!row) return;
    var id = row.dataset.id;
    if (!ritualUnlocked(id)){ toast('该仪式尚未解锁'); return; }
    if (btn.dataset.act === 'add') ritualAlloc(id, 1);
    else if (btn.dataset.act === 'sub') ritualAlloc(id, -1);
    else ritualCap(id);
    updateUI();
  });
}

function ritualAmountFor(id, dir){
  var t = gameState.blood.rituals[id];
  var pool = dir > 0 ? Math.floor(gameState.magic.idle) : t.alloc;

  if (allocPreset === 'input') return Math.max(1, Math.floor(inputAmount));
  if (allocPreset === 'max') return pool;
  if (allocPreset === 'half') return Math.max(1, Math.floor(pool / 2));
  if (allocPreset === 'quarter') return Math.max(1, Math.floor(pool / 4));
  if (allocPreset === 'spareHalf'){
    var need = tickNeed(ritualCost(id), ritualSecRate()) - t.alloc;
    return Math.max(1, Math.ceil(need / 2));
  }
  return 1;
}

function ritualAlloc(id, dir){
  if (!magicUnlocked()) return;
  var t = gameState.blood.rituals[id];
  if (!ritualUnlocked(id)) return;

  if (dir > 0){
    var idle = Math.floor(gameState.magic.idle);
    if (idle < 1){ toast('没有闲置魔力'); return; }
    var add = Math.min(ritualAmountFor(id, 1), idle);
    if (add < 1) add = Math.min(1, idle);
    t.alloc += add;
  } else {
    if (t.alloc < 1) return;
    t.alloc = Math.max(0, t.alloc - Math.min(ritualAmountFor(id, -1), t.alloc));
  }
  refreshMagicIdle();
}

function ritualCap(id){
  if (!magicUnlocked()) return;
  var t = gameState.blood.rituals[id];
  var need = tickNeed(ritualCost(id), ritualSecRate());
  var diff = need - t.alloc;

  if (diff <= 0){ toast('已达到单 tick 满速'); return; }
  var idle = Math.floor(gameState.magic.idle);
  if (idle < 1){ toast('没有闲置魔力'); return; }

  t.alloc += Math.min(diff, idle);
  refreshMagicIdle();
}

function reclaimMagic(){
  var refund = 0;
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var t = gameState.blood.rituals[BLOOD_RITUALS[i].id];
    refund += t.alloc;
    t.alloc = 0;
  }
  /* 魔力 NGU 与怀表倍率的分配一并回收，避免「回收了却还占着闲置」 */
  if (gameState.nguMagic){
    for (var k in gameState.nguMagic){
      refund += gameState.nguMagic[k].alloc || 0;
      gameState.nguMagic[k].alloc = 0;
    }
  }
  if (gameState.money){
    refund += gameState.money.multAlloc || 0;
    gameState.money.multAlloc = 0;
  }
  if (gameState.wish){
    refund += gameState.wish.mAlloc || 0;
    gameState.wish.mAlloc = 0;
  }
  refreshMagicIdle();
  toast(refund > 0 ? ('已回收 ' + fmt(refund) + ' 点魔力') : '当前没有已分配的魔力');
}

function syncBloodQol(){
  var btn = E('btn-blood-fill-deepest');
  var hint = E('blood-tools-hint');
  if (!btn) return;
  var on = qolBloodFill() && magicUnlocked();
  btn.hidden = !on;
  if (hint) hint.hidden = true;

  if (on){
    var deep = deepestRitual();
    btn.disabled = !deep;
    if (deep){
      var need = tickNeed(ritualCost(deep.id), ritualSecRate());
      btn.title = '把闲置魔力灌进「' + deep.name + '」（单 tick 满速需 ' + fmt(need) + '）';
    } else {
      btn.title = '还没有解锁任何仪式';
    }
  }
}

function updateBloodView(){
  syncBloodQol();
  var b = gameState.blood;
  var magicOn = magicUnlocked();
  var idle = Math.floor(gameState.magic.idle);

  setText(E('blood-total'), fmt(b.total));
  setText(E('blood-rate'), fmtRate(bloodRate()));

  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var def = BLOOD_RITUALS[i];
    var t = b.rituals[def.id];
    var refs = BLOOD_REFS[def.id];
    if (!refs) continue;

    var unlocked = ritualUnlocked(def.id);
    var isLocked = refs.node.classList.contains('locked');
    if (isLocked === unlocked){
      refs.node.classList.toggle('locked', !unlocked);
      refs.lvbox.hidden = !unlocked;
      refs.allocbox.hidden = !unlocked;
      refs.add.hidden = !unlocked;
      refs.sub.hidden = !unlocked;
      refs.cap.hidden = !unlocked;
    }

    if (!unlocked){
      setText(refs.label, def.name + '　需累计红雾 ' + fmt(def.reqBlood));
      setWidth(refs.fill, 0);
      continue;
    }

    var cost = ritualCost(def.id);
    var pct = cost > 0 ? Math.min(100, (t.progress / cost) * 100) : 0;

    var rNeed = tickNeed(cost, ritualSecRate());
    var rFull = rNeed > 0 && t.alloc >= rNeed;
    if (rFull) pct = 100;

    setText(refs.label, def.name + '　成本 ' + fmt(cost) + '　' + (rFull ? '满速' : pct.toFixed(1) + '%'));
    refs.node.classList.toggle('fullspeed', rFull);
    setText(refs.lv, 'Lv.' + t.level);
    setText(refs.alloc, String(t.alloc));
    setWidth(refs.fill, pct);

    refs.add.disabled = !magicOn || idle < 1;
    refs.sub.disabled = t.alloc < 1;
    refs.cap.disabled = !magicOn || idle < 1;
  }

  /* 秘术信息 */
  var numNode = E('sp-number-info');
  if (numNode){
    var next = b.total >= 10 ? (1 + Math.log10(1 + b.total) * 0.35) : 0;
    setText(numNode, '当前 ×' + fmtMult(b.numberMult) + (next ? '　本次 ×' + fmtMult(next) : '　红雾不足 10'));
  }
  var pillNode = E('sp-pill-info');
  if (pillNode){
    if (b.pillCd > 0) setText(pillNode, '冷却中 ' + mmss(b.pillCd));
    else if (b.total < 500) setText(pillNode, '红雾不足 500（当前 ' + fmt(b.total) + '）');
    else setText(pillNode, '可炼成 +' + fmt(Math.floor(Math.pow(b.total, 0.35) * bloodPerkEffects().pillGain)));
  }
  var findNode = E('sp-find-info');
  if (findNode) setText(findNode, '当前 +' + b.dropBonus + '%');

  var bn = E('btn-spell-number');
  if (bn) bn.disabled = b.total < 10;
  var bp = E('btn-spell-pill');
  if (bp) bp.disabled = b.pillCd > 0 || b.total < 500;
  var bf = E('btn-spell-find');
  if (bf) bf.disabled = b.total < 100 || b.dropBonus >= 100;

  updatePerkUI();
}

/** AP「红雾一键献祭」：把闲置魔力灌进当前能维持的最深层仪式 */
function qolBloodFill(){ return selloutHas('blood_fill'); }

function deepestRitual(){
  var best = null;
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    if (ritualUnlocked(BLOOD_RITUALS[i].id)) best = BLOOD_RITUALS[i];
  }
  return best;
}

function fillDeepestRitual(){
  if (!qolBloodFill()){ toast('「红雾一键献祭」未解锁：去八云紫的圈钱小店购买'); return; }
  if (!magicUnlocked()){ toast('魔力尚未解锁（第 25 关）'); return; }

  var def = deepestRitual();
  if (!def){ toast('还没有解锁任何红雾仪式'); return; }

  /* 先把其它仪式的分配收回，再全部灌进最深那层 */
  var recovered = 0;
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var rid = BLOOD_RITUALS[i].id;
    var rt = gameState.blood.rituals[rid];
    if (!rt) continue;
    if (rid === def.id) continue;
    recovered += rt.alloc || 0;
    rt.alloc = 0;
  }
  var target = gameState.blood.rituals[def.id];
  if (!target){ toast('仪式状态异常'); return; }

  refreshMagicIdle();
  var idle = Math.floor(gameState.magic.idle);
  var need = tickNeed(ritualCost(def.id), ritualSecRate());
  var give = Math.min(need, idle + (target.alloc || 0));
  if (give < 1){ toast('没有闲置魔力可投入'); return; }

  target.alloc = give;
  refreshMagicIdle();
  updateUI();
  toast('已把 ' + fmt(give) + ' 点魔力灌进「' + def.name + '」' +
        (give >= need ? '（已达单 tick 满速）' : '（闲置不足，已全投）'));
}

/* ---------- 红雾秘术 ---------- */
function spellBloodNumber(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用红雾仪式'); return; }
  var b = gameState.blood;
  if (b.total < 10){ toast('红雾不足 10 点'); return; }
  var blood = b.total;
  b.total = 0;
  var mult = 1 + Math.log10(1 + blood) * 0.35;
  if (mult > b.numberMult) b.numberMult = mult;
  toast('血月增幅：Number ×' + fmtMult(b.numberMult));
  updateUI();
}

function spellIronPill(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用红雾仪式'); return; }
  var b = gameState.blood;
  if (b.pillCd > 0){ toast('猩红灵丹冷却中：' + mmss(b.pillCd)); return; }
  if (b.total < 500){ toast('红雾不足 500 点'); return; }

  var perk = bloodPerkEffects();
  var pts = Math.floor(Math.pow(b.total, 0.35) * perk.pillGain);
  b.total = 0;
  b.pillCd = perk.pillCd;
  gameState.stats.totalPills = (gameState.stats.totalPills | 0) + 1;
  gameState.adventure.base.power += pts;
  gameState.adventure.base.toughness += pts;
  toast('猩红灵丹：永久 +' + pts + ' 力量 / 韧性');
  updateUI();
}

function spellBloodFind(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用红雾仪式'); return; }
  var b = gameState.blood;
  if (b.dropBonus >= 100){ toast('红雾寻宝已达上限 +100%'); return; }
  if (b.total < 100){ toast('红雾不足 100 点'); return; }
  b.total -= 100;
  b.dropBonus = Math.min(100, b.dropBonus + 10);
  toast('红雾寻宝：本轮掉率 +' + b.dropBonus + '%');
  updateUI();
}

/* ---------- 左栏泰坦状态 ---------- */
function updateTitanStatus(){
  var best = gameState.incursion.bestStageEver;

  var labels = { marisa:'1号·魔理沙', yuyuko:'2号·幽幽子', eternity:'3号·辉夜/妹红', suwako:'4号·诹访子', koishi:'5号·恋恋' };
  var readyText = { marisa:'魔理沙：上门借东西了！', yuyuko:'幽幽子：茶会开始了！' };

  for (var i = 0; i < TITANS.length; i++){
    var def = TITANS[i];
    var node = E('titan-status-' + (i + 1));
    if (!node) continue;

    var unlocked = zoneUnlocked(def.zone);
    if (!unlocked){
      node.className = 'titan-status locked';
      setText(node, labels[def.id] + ' · 未解锁（击败第 ' + ZONES[def.zone].unlockStage + ' 关）');
      continue;
    }

    var st = titanState(def);
    var nextForm = titanForm(def);
    var formTag = nextForm ? ('（下一个：' + nextForm.name + ' · ' + nextForm.kind + '）') : '';
    if (st.cooldown > 0){
      node.className = 'titan-status cooling';
      setText(node, labels[def.id] + ' 冷却：' + mmss(st.cooldown) + formTag);
    } else {
      node.className = 'titan-status ready';
      setText(node, nextForm ? (labels[def.id] + '：' + nextForm.name + ' 等着你 · ' + nextForm.kind)
                             : (readyText[def.id] || (def.name + ' 已现身')));
    }
  }

  /* 兼容旧版单行节点（若存在） */
  var legacy = E('titan-status');
  if (legacy && !E('titan-status-1')){
    var t0 = titanState(TITANS[0]);
    var unlocked0 = best >= ZONES[TITANS[0].zone].unlockStage;
    legacy.className = 'titan-status ' + (!unlocked0 ? 'locked' : t0.cooldown > 0 ? 'cooling' : 'ready');
    setText(legacy, !unlocked0 ? '未解锁' : t0.cooldown > 0 ? '冷却：' + mmss(t0.cooldown) : '已现身');
  }
}

/* ---------- 异变档案（吐槽剧情） ---------- */
var storyStage = 1;
var storyLastStage = -1;
var storyDirty = true;

/** 已解锁（遇到过）的最大关卡：历史最高击败的下一关，或当前关卡 */
function storySeenMax(){
  var inc = gameState.incursion;
  return Math.min(BOSS_COUNT, Math.max(1, inc.bestStageEver + 1, inc.stage));
}

function renderStory(){
  var stage = Math.max(1, Math.min(BOSS_COUNT, storyStage));
  var b = BOSSES[stage - 1];
  var inc = gameState.incursion;

  setText(E('story-title'), '异变档案 · 第 ' + stage + ' 关（' + b.name + '）');
  setText(E('b-taunt'), b.quote);
  setText(E('story-text'), b.story);

  var afterNode = E('story-after');
  if (afterNode){
    var done = !!inc.killsEver[stage];
    afterNode.className = 'story-after ' + (done ? 'done' : 'locked');
    setText(afterNode, done ? b.after : '[ 击败该目标后解锁退治后记 ]');
  }

  var prev = E('story-prev');
  if (prev) prev.disabled = (stage <= 1);
  var next = E('story-next');
  if (next) next.disabled = (stage >= storySeenMax());

  storyDirty = false;
}

function turnStory(dir){
  var target = storyStage + dir;
  if (target < 1 || target > storySeenMax()){
    toast(dir < 0 ? '已经是第一章了' : '还没有解锁更多档案');
    return;
  }
  storyStage = target;
  renderStory();
}

function updateBattleView(){
  var inc = gameState.incursion;
  var c = gameState.combat;
  var totals = getTotals();
  var maxHp = playerMaxHp();
  var boss = currentBoss();
  var bossMax = bossMaxHp(inc.stage);

  syncBossState();

  setText(E('inc-stage'), '第 ' + inc.stage + ' / ' + BOSS_COUNT + ' 关');

  setText(E('p-hp'), fmt(c.playerHp) + ' / ' + fmt(maxHp));
  setWidth(E('p-fill'), maxHp > 0 ? (c.playerHp / maxHp) * 100 : 0);
  setText(E('p-atk'), fmt(totals.atk));
  setText(E('p-def'), fmt(totals.def));

  setText(E('b-name'), boss.name);
  setText(E('b-title'), boss.title);
  setText(E('b-hp'), fmt(c.bossHp) + ' / ' + fmt(bossMax));
  setWidth(E('b-fill'), bossMax > 0 ? (c.bossHp / bossMax) * 100 : 0);
  setText(E('b-atk'), fmt(bossAtk(inc.stage)));
  setText(E('b-sub'), '第 ' + inc.stage + ' 关');

  /* 推进到新关卡时，档案自动翻到最新一关 */
  if (storyLastStage !== inc.stage){
    storyLastStage = inc.stage;
    storyStage = inc.stage;
    storyDirty = true;
  }
  if (storyDirty) renderStory();

  var stateText = c.fighting ? '战斗中' : (c.playerHp <= 0 ? '倒下了' : (c.auto ? '待机 · 自动' : '待机'));
  var stateNode = E('battle-state');
  setText(stateNode, stateText);
  if (stateNode) stateNode.classList.toggle('on', !!c.fighting);

  setText(E('btn-fight'), c.fighting ? '停止战斗' : '开始战斗');
  setText(E('btn-auto'), '自动连战：' + (c.auto ? '开' : '关'));
  var autoBtn = E('btn-auto');
  if (autoBtn) autoBtn.classList.toggle('btn-accent', !!c.auto);

  renderStageStrip();
  if (logDirty) renderLog();
}

/* ---------- 异变轮回界面 ---------- */
var rebirthArmedUntil = 0;
var rebirthTimer = null;

function armRebirth(){
  if (Date.now() < rebirthArmedUntil){
    rebirthArmedUntil = 0;
    if (rebirthTimer){ clearTimeout(rebirthTimer); rebirthTimer = null; }
    doRebirth();
    updateUI();
    return;
  }

  if (rebirthMult() <= 1.0001){
    toast('增长倍数不足 ×1.00，先推进关卡');
    return;
  }

  rebirthArmedUntil = Date.now() + 4000;
  if (rebirthTimer) clearTimeout(rebirthTimer);
  rebirthTimer = setTimeout(function(){
    rebirthArmedUntil = 0;
    rebirthTimer = null;
  }, 4100);

  toast('再次点击「开启新一轮异变」确认轮回');
  updateUI();
}

function renderReductionPreview(){
  var host = E('r-reduction');
  if (!host) return;

  var html = '';
  var any = false;

  for (var i = 0; i < ALL_IDS.length; i++){
    var id = ALL_IDS[i];
    var t = gameState.training[id];
    if (t.level <= 0) continue;
    var before = Math.round((t.capReduction || 1) * 100);
    var after = Math.round(Math.max(0.0001, (t.capReduction || 1) * rebirthReduceMul(t.level)) * 100);
    html += '<div class="reduce-item"><span>' + TRAINING_DEFS[id].name + '</span>' +
              '<span>能耗 <b>' + before + '%</b><span class="arrow">→</span><b>' + after + '%</b></span>' +
            '</div>';
    any = true;
  }

  if (!any) html = '<div class="reduce-empty">本轮还没有升级过任何修行项，轮回后不会有减耗变化。</div>';
  if (host.__html === html) return;
  host.__html = html;
  host.innerHTML = html;
}

function updateRebirthView(){
  var inc = gameState.incursion;
  var reb = gameState.rebirth;

  var sec = Math.max(0, Math.floor(reb.elapsed));
  var mm = Math.floor(sec / 60);
  var ss = sec % 60;
  var timeText = (mm < 10 ? '0' + mm : String(mm)) + ':' + ('0' + ss).slice(-2);

  var tf = rebirthTimeFactor(rebirthMinutes());
  var mult = rebirthMult();
  var newNum = reb.number * mult;

  setText(E('r-time'), timeText);
  setText(E('r-best'), inc.bestStageThisRebirth + ' / ' + BOSS_COUNT);
  setText(E('r-count'), String(reb.count));
  setText(E('r-num'), '×' + fmtMult(reb.number));
  setText(E('r-tf'), tf.toFixed(3));
  setText(E('r-newnum'), '×' + fmtMult(newNum));
  setText(E('r-mult'), '×' + fmtMult(mult));
  setText(E('r-upgraded'), String(upgradedCount()));

  renderReductionPreview();

  var ok = mult > 1.0001;
  var armed = Date.now() < rebirthArmedUntil;
  var btn = E('btn-rebirth');
  if (btn){
    btn.disabled = !ok;
    setText(btn, armed ? '再次点击确认轮回' : '开启新一轮异变');
  }

  setText(E('r-hint'), ok
    ? '确认后将清空本轮修行等级、进度、已分配灵力与推图进度；Number、EXP 与经验商店强化保留。'
    : '当前增长倍数不足 ×1.00，先推进更多关卡或延长本轮时间。');

  refreshRebirthWarn();
}

function tipFaith(){
  var fa = gameState.faith;
  if (!faithUnlocked()){
    return tipHeader('信仰', '未解锁') +
           tipLine('解锁条件', '历史击败第 ' + FAITH_UNLOCK_STAGE + ' 关（地灵殿篇）') +
           tipNote('守矢神社的香火，第三种可以分配的資源；先打完风神录 100 关与地灵殿前期。');
  }
  var h = tipHeader('信仰 · 紫条', '闲置 ' + fmt(fa.idle) + ' / 总量 ' + fmt(fa.current));
  h += tipLine('基础上限', fmt(fa.cap));
  h += tipLine('装备上限加成', tipPct(equipBonus().faithCapPct));
  h += tipLine('实际上限', fmt(faithCapEff()));
  h += tipLine('基础效率', '×' + fa.power.toFixed(2));
  h += tipLine('装备效率加成', tipPct(equipBonus().faithPowerPct));
  h += tipLine('每秒恢复', fmtRate(faithBarsEff() * faithPowerEff()) + ' / 秒');
  h += tipLine('已分配', fmt(calcFaithUsed()) + '（隙间微调 + 奇迹研究池）');
  h += tipNote('琪露诺智商挑战期间：灵力 / 魔力 / 信仰上限全部锁死 99，隙间微调加成也会被屏蔽。');
  return h;
}

/* =========================================================
   信仰与奇迹（Wishes + Hacks）界面
   ========================================================= */
var WISH_REFS = { research:{}, rows:{}, hackRows:{} };
var wishTab = 'wish';

function wishTabSwitch(tab){
  wishTab = (tab === 'hack') ? 'hack' : 'wish';
  var a = E('wish-panel-wish'), b = E('wish-panel-hack');
  if (a) a.hidden = (wishTab !== 'wish');
  if (b) b.hidden = (wishTab !== 'hack');
  var tabs = document.querySelectorAll('[data-wish-tab]');
  for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.wishTab === wishTab);
  updateWishView();
}

function buildWishUI(){
  /* 研究池三行 */
  var pool = E('wish-pool');
  if (pool){
    pool.innerHTML = '';
    WISH_REFS.research = {};
    var defs = [
      { key:'e', name:'灵力投入', pool:'灵力' },
      { key:'m', name:'魔力投入', pool:'魔力' },
      { key:'f', name:'信仰投入', pool:'信仰', mul:3 }
    ];
    for (var i = 0; i < defs.length; i++){
      (function(d){
        var node = document.createElement('div');
        node.className = 'money-row';
        node.dataset.pool = d.key;
        node.innerHTML =
          '<div class="money-row-head"><b>' + d.name + '</b><span data-f="info">0 点</span></div>' +
          '<div class="money-row-foot">' +
            '<span data-f="hint">—</span>' +
            '<span class="money-acts">' +
              '<button class="btn btn-mini" data-pool-act="sub">−</button>' +
              '<button class="btn btn-mini" data-pool-act="add">+</button>' +
              '<button class="btn btn-mini" data-pool-act="cap">上限</button>' +
            '</span>' +
          '</div>';
        pool.appendChild(node);
        WISH_REFS.research[d.key] = {
          node: node,
          info: node.querySelector('[data-f="info"]'),
          hint: node.querySelector('[data-f="hint"]'),
          btns: node.querySelectorAll('[data-pool-act]')
        };
      })(defs[i]);
    }
  }

  /* 奇迹列表 */
  var host = E('wish-list');
  if (host){
    host.innerHTML = '';
    WISH_REFS.rows = {};
    for (var w = 0; w < WISH_DEFS.length; w++){
      (function(def){
        var node = document.createElement('div');
        node.className = 'wish-row';
        node.dataset.wish = def.id;
        node.innerHTML =
          '<div class="wish-head"><b>' + def.name + '</b>' +
            '<span class="wish-lv" data-f="lv">Lv.0 / ' + def.maxLv + '</span></div>' +
          '<div class="wish-desc">' + def.desc + '</div>' +
          '<div class="money-bar"><i data-f="fill" style="width:0%"></i></div>' +
          '<div class="wish-foot">' +
            '<span data-f="cost">—</span>' +
            '<button class="btn btn-mini" data-wish-toggle="' + def.id + '">激活研究</button>' +
          '</div>';
        host.appendChild(node);
        WISH_REFS.rows[def.id] = {
          node: node,
          lv: node.querySelector('[data-f="lv"]'),
          fill: node.querySelector('[data-f="fill"]'),
          cost: node.querySelector('[data-f="cost"]'),
          btn: node.querySelector('[data-wish-toggle]')
        };
      })(WISH_DEFS[w]);
    }
  }

  /* 微调列表 */
  var hHost = E('hack-list');
  if (hHost){
    hHost.innerHTML = '';
    WISH_REFS.hackRows = {};
    for (var k = 0; k < HACK_DEFS.length; k++){
      (function(def){
        var node = document.createElement('div');
        node.className = 'wish-row';
        node.dataset.hack = def.id;
        node.innerHTML =
          '<div class="wish-head"><b>' + def.name + '</b><span class="wish-lv" data-f="lv">Lv.0</span></div>' +
          '<div class="wish-desc">' + def.desc + '</div>' +
          '<div class="money-bar"><i data-f="fill" style="width:0%"></i></div>' +
          '<div class="wish-foot">' +
            '<span data-f="cost">—</span>' +
            '<span class="money-acts">' +
              '<button class="btn btn-mini" data-hack-act="sub">−</button>' +
              '<button class="btn btn-mini" data-hack-act="add">+</button>' +
              '<button class="btn btn-mini" data-hack-act="cap">上限</button>' +
            '</span>' +
          '</div>';
        hHost.appendChild(node);
        WISH_REFS.hackRows[def.id] = {
          node: node,
          lv: node.querySelector('[data-f="lv"]'),
          fill: node.querySelector('[data-f="fill"]'),
          cost: node.querySelector('[data-f="cost"]'),
          btns: node.querySelectorAll('[data-hack-act]')
        };
      })(HACK_DEFS[k]);
    }
  }
}

function wishPoolValue(key){
  var w = gameState.wish;
  return key === 'e' ? (w.eAlloc || 0) : key === 'm' ? (w.mAlloc || 0) : (w.fAlloc || 0);
}

function wishPoolSet(key, v){
  var w = gameState.wish;
  v = Math.max(0, Math.floor(v));
  if (key === 'e'){ w.eAlloc = v; refreshIdle(); }
  else if (key === 'm'){ w.mAlloc = v; refreshMagicIdle(); }
  else { w.fAlloc = v; refreshFaithIdle(); }
}

function wishPoolAct(key, act){
  if (!wishUnlocked()){ toast(wishLockHint()); return; }
  var cur = wishPoolValue(key);
  var idle = Math.floor(key === 'e' ? gameState.energy.idle : key === 'm' ? gameState.magic.idle : gameState.faith.idle);
  if (act === 'add'){
    if (idle < 1){ toast('没有闲置資源可投入'); return; }
    wishPoolSet(key, cur + Math.max(1, Math.min(idle, moneyAllocAmount(1, idle))));
  } else if (act === 'sub'){
    wishPoolSet(key, cur - Math.max(1, Math.min(cur, moneyAllocAmount(-1, cur))));
  } else if (act === 'cap'){
    wishPoolSet(key, cur + idle);
  }
  updateUI();
}

function updateWishView(){
  if (!E('view-wish')) return;
  var on = wishUnlocked();
  var hk = hackUnlocked();
  setText(E('wish-faith'), fmt(gameState.faith.current) + ' / ' + fmt(faithCapEff()));
  setText(E('wish-slots'), wishActiveIds().length + ' / ' + wishSlots());
  setText(E('wish-rate'), fmtRate(wishSecRate()) + ' / 秒（均分给 ' + Math.max(1, wishActiveIds().length) + ' 条）');

  var poolNames = { e:'灵力', m:'魔力', f:'信仰' };
  for (var k in WISH_REFS.research){
    var r = WISH_REFS.research[k];
    if (!r) continue;
    var v = wishPoolValue(k);
    setText(r.info, fmt(v) + ' 点' + poolNames[k]);
    setText(r.hint, !on ? wishLockHint()
      : (k === 'f' ? '信仰权重最高：开方指数 0.28' : '开方指数 0.18'));
    r.node.classList.toggle('locked', !on);
    if (r.btns){
      for (var bi = 0; bi < r.btns.length; bi++){
        var bEl = r.btns[bi];
        var subtract = (bEl.dataset.poolAct === 'sub');
        bEl.disabled = !on || (subtract && wishPoolValue(k) < 1);
      }
    }
  }

  for (var i = 0; i < WISH_DEFS.length; i++){
    var def = WISH_DEFS[i];
    var refs = WISH_REFS.rows[def.id];
    if (!refs) continue;
    var lv = wishLv(def.id);
    var maxed = lv >= def.maxLv;
    var cost = wishCost(def);
    var pct = maxed ? 100 : Math.min(100, (wishProg(def.id) / cost) * 100);
    setText(refs.lv, 'Lv.' + lv + ' / ' + def.maxLv);
    setText(refs.cost, maxed ? '已满级' : ('下一级 ' + fmt(cost) + ' 进度'));
    setWidth(refs.fill, pct);
    refs.node.classList.toggle('active', !!gameState.wish.active[def.id]);
    refs.node.classList.toggle('maxed', maxed);
    refs.btn.disabled = !on || maxed;
    refs.btn.textContent = gameState.wish.active[def.id] ? '研究中（点击停研）' : (maxed ? '已满级' : '激活研究');
  }

  var msWrap = E('hack-ms-wrap');
  if (msWrap) msWrap.hidden = !(qolHackMs() && hk);
  var msBox = E('hack-ms-mode');
  if (msBox){
    var want = !!gameState.hack.milestoneMode;
    if (msBox.checked !== want) msBox.checked = want;
  }
  if (msWrap && !msWrap.hidden){
    var msHint = msWrap.querySelector('.hack-ms-note');
    if (!msHint){
      msHint = document.createElement('span');
      msHint.className = 'hack-ms-note';
      msWrap.appendChild(msHint);
    }
    var cur = '';
    for (var mi3 = 0; mi3 < HACK_DEFS.length; mi3++){
      if (hackAtMilestone(HACK_DEFS[mi3].id)) cur += HACK_DEFS[mi3].name + '（Lv.' + hackLv(HACK_DEFS[mi3].id) + '） ';
    }
    msHint.textContent = cur ? ('· 已在里程碑：' + cur) : '';
  }

  for (var j = 0; j < HACK_DEFS.length; j++){
    var hdef = HACK_DEFS[j];
    var hr = WISH_REFS.hackRows[hdef.id];
    if (!hr) continue;
    var lv2 = hackLv(hdef.id);
    var cost2 = hackCost(hdef.id);
    var alloc2 = hackAllocLv(hdef.id);
    var need = tickNeed(cost2, hackSecRate());
    setText(hr.lv, 'Lv.' + lv2 + ' · 已分配 ' + alloc2 + (hk ? (' / 满速 ' + fmt(need)) : ''));
    setText(hr.cost, hk
      ? ('成本 ' + fmt(cost2) + ' 信仰 · 当前加成 ×' + hackMul(hdef.id).toFixed(2))
      : hackLockHint());
    setWidth(hr.fill, Math.min(100, (hackProg(hdef.id) / cost2) * 100));
    hr.node.classList.toggle('maxed', false);
    hr.node.classList.toggle('locked', !hk);
    if (hr.btns){
      for (var hi = 0; hi < hr.btns.length; hi++){
        var hb = hr.btns[hi];
        var hSub = (hb.dataset.hackAct === 'sub');
        hb.disabled = !hk || (hSub && alloc2 < 1);
      }
    }
  }
}

/* =========================================================
   咲夜怀表 / 博丽赛钱箱界面
   ========================================================= */
var MONEY_REFS = {};

function buildMoneyUI(){
  var host = E('money-rows');
  if (!host) return;
  host.innerHTML = '';
  MONEY_REFS = {};

  var rows = [
    { kind:'speed', name:'怀表流速', pool:'灵力' },
    { kind:'mult',  name:'怀表倍率', pool:'魔力' }
  ];

  for (var i = 0; i < rows.length; i++){
    (function(r){
      var node = document.createElement('div');
      node.className = 'money-row';
      node.dataset.kind = r.kind;
      node.innerHTML =
        '<div class="money-row-head"><b>' + r.name + '</b><span data-f="lv">Lv.0</span></div>' +
        '<div class="money-bar"><i data-f="fill" style="width:0%"></i></div>' +
        '<div class="money-row-foot">' +
          '<span data-f="info">—</span>' +
          '<span class="money-acts">' +
            '<button class="btn btn-mini" data-money-act="sub">−</button>' +
            '<button class="btn btn-mini" data-money-act="add">+</button>' +
            '<button class="btn btn-mini" data-money-act="cap">上限</button>' +
          '</span>' +
        '</div>';
      host.appendChild(node);

      MONEY_REFS[r.kind] = {
        node: node,
        lv: node.querySelector('[data-f="lv"]'),
        fill: node.querySelector('[data-f="fill"]'),
        info: node.querySelector('[data-f="info"]'),
        add: node.querySelector('[data-money-act="add"]'),
        sub: node.querySelector('[data-money-act="sub"]'),
        cap: node.querySelector('[data-money-act="cap"]')
      };
    })(rows[i]);
  }
}

/** AP「咲夜的时间均分」：把速度与倍率的投入调成 1:1 */
function qolTimeSplit(){ return selloutHas('time_split'); }

function timeSplitEven(){
  if (!qolTimeSplit()){ toast('「咲夜的时间均分」未解锁：去八云紫的圈钱小店购买'); return; }
  if (!moneyUnlocked()){ toast('咲夜怀表尚未解锁（第 55 关）'); return; }

  var m = moneyState();
  var s = Math.max(0, m.speedAlloc | 0);
  var u = Math.max(0, m.multAlloc | 0);
  if (s === u){ toast('速度与倍率已经是 1:1 了'); return; }

  refreshIdle();
  refreshMagicIdle();
  var idleE = Math.floor(gameState.energy.idle);
  var idleM = Math.floor(gameState.magic.idle);
  if (idleE < 1 && idleM < 1 && s !== u){
    toast('两侧都没有闲置资源，先把灵力 / 魔力空出来再均分');
    return;
  }

  var target = Math.floor((s + u) / 2);
  var newS = Math.min(target, s + idleE);
  var newU = Math.min(target, u + idleM);
  var even = Math.min(newS, newU);      // 只减不加也能对齐，避免把资源卡死

  m.speedAlloc = even;
  m.multAlloc = even;
  refreshIdle();
  refreshMagicIdle();
  updateUI();
  toast('已 1:1 均分：速度 ' + fmt(even) + ' · 倍率 ' + fmt(even));
}

function syncMoneyQol(){
  var btn = E('btn-money-split');
  if (!btn) return;
  var on = qolTimeSplit() && moneyUnlocked();
  btn.hidden = !on;
  btn.disabled = !on;
}

function updateMoneyView(){
  syncMoneyQol();
  var m = moneyState();
  var on = moneyUnlocked();
  var idleE = Math.floor(gameState.energy.idle);
  var idleM = Math.floor(gameState.magic.idle);

  setText(E('money-current'), fmt(m.current));
  setText(E('money-rate'), fmt(moneyPerSec()));

  /* 怀表流速 */
  var s = MONEY_REFS.speed;
  if (s){
    var costS = moneySpeedCost();
    setText(s.lv, 'Lv.' + m.speedLv);
    setWidth(s.fill, costS > 0 ? Math.min(100, (m.speedProg / costS) * 100) : 0);
    setText(s.info, m.speedAlloc + ' 点灵力 · 成本 ' + fmt(costS) +
      ' · 满速 ' + fmt(tickNeed(costS, moneySpeedSecRate())));
    s.add.disabled = !on || idleE < 1;
    s.sub.disabled = m.speedAlloc < 1;
    s.cap.disabled = !on;
  }

  /* 怀表倍率 */
  var u = MONEY_REFS.mult;
  if (u){
    var costM = moneyMultCost();
    setText(u.lv, 'Lv.' + m.multLv);
    setWidth(u.fill, costM > 0 ? Math.min(100, (m.multProg / costM) * 100) : 0);
    setText(u.info, m.multAlloc + ' 点魔力 · 成本 ' + fmt(costM) +
      ' · 满速 ' + fmt(tickNeed(costM, moneyMultSecRate())));
    u.add.disabled = !on || idleM < 1;
    u.sub.disabled = m.multAlloc < 1;
    u.cap.disabled = !on;
  }

  /* 赛钱箱 */
  setText(E('pit-amount'), fmt(m.current));
  var amount = Math.floor(m.current);
  var tier = pitTierOf(amount);
  setText(E('pit-tier'), tier > 0
    ? (tier + ' 档 · 保底 ' + fmt(Math.pow(10, 3 + tier)))
    : ('不足 1 档（需 ' + fmt(PIT_BASE) + '）'));
  setText(E('pit-cd'), m.pitCd > 0 ? mmss(m.pitCd) : '就绪');
  setText(E('pit-best'), (m.pitBestTier || 0) + ' 档');

  var btn = E('btn-pit-throw');
  if (btn) btn.disabled = !pitUnlocked() || m.pitCd > 0 || amount < PIT_BASE;

  setText(E('pit-note'), pitUnlocked()
    ? ('将投入 ' + fmt(amount) + ' 赛钱 · 冷却 ' + Math.round(pitCdEff() / 60) + ' 分钟（离线照走，重生不清）')
    : ('历史击败第 ' + PIT_UNLOCK_STAGE + ' 关后解锁'));
}

/* =========================================================
   第三资源：信仰（紫条）
   —— 与灵力 / 魔力对称；琪露诺智商挑战只锁灵力/魔力上限，信仰不受影响
   ========================================================= */
function faithUnlocked(){ return gameState.incursion.bestStageEver >= FAITH_UNLOCK_STAGE; }

/** 信仰上限：基础 × (1 + 装备上限%) × 赞助徽章 ×1.3；琪露诺挑战中锁死 99 */
function faithCapEff(){
  var f = gameState.faith;
  if (challengeBonus().cirnoLock) return 99;   // ⑨⑨！
  var mul = 1 + (equipBonus().faithCapPct || 0) / 100;
  if (selloutHas('moriya_badge')) mul *= 1.3;
  return f.cap * mul;
}

/** 信仰效率：基础 × (1 + 装备效率%) × 香火鼎盛 */
function faithPowerEff(){
  var f = gameState.faith;
  return f.power * (1 + (equipBonus().faithPowerPct || 0) / 100) * wishFaithMul();
}

/** 信仰恢复：基础 × (1 + 装备恢复%) × 香火鼎盛 × 徽章 ×1.3 */
function faithBarsEff(){
  var f = gameState.faith;
  var mul = (1 + (equipBonus().faithBarsPct || 0) / 100) * wishFaithMul();
  if (selloutHas('moriya_badge')) mul *= 1.3;
  return f.bars * mul;
}

function wishFaithMul(){ return 1 + wishLv('wish_faith') * 0.25; }

/** 已分配的信仰总量 = 隙间微调 + 奇迹研究池 */
function calcFaithUsed(){
  var used = gameState.wish ? (gameState.wish.fAlloc || 0) : 0;
  if (gameState.hack && gameState.hack.alloc){
    for (var k in gameState.hack.alloc) used += gameState.hack.alloc[k] || 0;
  }
  return used;
}

function refreshFaithIdle(){
  gameState.faith.idle = Math.max(0, gameState.faith.current - calcFaithUsed());
}

/** 每秒信仰恢复 + 超限裁剪 */
function stepFaith(dt){
  if (!faithUnlocked()) return;
  var f = gameState.faith;
  var cap = faithCapEff();
  f.current = Math.min(cap, f.current + faithBarsEff() * faithPowerEff() * dt);

  var used = calcFaithUsed();
  if (used > f.current){
    var over = used - f.current;
    if (gameState.hack && gameState.hack.alloc){
      for (var k in gameState.hack.alloc){
        if (over <= 0) break;
        var take = Math.min(gameState.hack.alloc[k] || 0, Math.ceil(over));
        gameState.hack.alloc[k] = Math.max(0, (gameState.hack.alloc[k] || 0) - take);
        over -= take;
      }
    }
    if (over > 0 && gameState.wish){
      var take2 = Math.min(gameState.wish.fAlloc || 0, Math.ceil(over));
      gameState.wish.fAlloc = Math.max(0, (gameState.wish.fAlloc || 0) - take2);
      over -= take2;
    }
  }
  refreshFaithIdle();
}

function reclaimFaith(){
  gameState.wish.fAlloc = 0;
  for (var k in gameState.hack.alloc) gameState.hack.alloc[k] = 0;
  refreshFaithIdle();
}

function wishLevelSum(){
  var n = 0;
  for (var i = 0; i < WISH_DEFS.length; i++) n += wishLv(WISH_DEFS[i].id);
  return n;
}
function hackLevelSum(){
  var n = 0;
  for (var i = 0; i < HACK_DEFS.length; i++) n += hackLv(HACK_DEFS[i].id);
  return n;
}
/** 静默合并（奇迹「隙间自动合装」用）：不弹 toast */
function mergeAllItemsSilent(){
  var inv = gameState.inventory;
  for (var i = 0; i < bagSize(); i++){
    var it = inv.bag[i];
    if (!it || isStone(it)) continue;
    if (it.locked) continue;
    var worn = findWorn(it.id);
    if (worn){ mergeLevels(worn, it); inv.bag[i] = null; }
  }
  for (var a = 0; a < bagSize(); a++){
    var main = inv.bag[a];
    if (!main || isStone(main)) continue;
    for (var b = a + 1; b < bagSize(); b++){
      var sub = inv.bag[b];
      if (!sub || isStone(sub) || sub.id !== main.id) continue;
      if (sub.locked) continue;
      if ((main.level | 0) >= EQUIP_MAX_LEVEL) break;
      if ((sub.level | 0) > (main.level | 0)){
        var tmp = inv.bag[a]; inv.bag[a] = sub; inv.bag[b] = tmp;
        main = inv.bag[a];
      }
      mergeLevels(inv.bag[a], inv.bag[b]);
      inv.bag[b] = null;
    }
  }
}

/* =========================================================
   守矢神社奇迹（Wishes）
   ========================================================= */
function wishUnlocked(){
  if (gameState.incursion.bestStageEver < WISH_UNLOCK_STAGE) return false;
  var t4 = TITANS[3];
  if (!t4) return true;
  return (titanState(t4).kills | 0) >= 1;   // 必须先打赢 4 号泰坦
}
function wishDef(id){
  for (var i = 0; i < WISH_DEFS.length; i++) if (WISH_DEFS[i].id === id) return WISH_DEFS[i];
  return null;
}
function wishLv(id){
  var v = gameState.wish && gameState.wish.lv ? gameState.wish.lv[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : 0;
}
function wishProg(id){
  var v = gameState.wish && gameState.wish.prog ? gameState.wish.prog[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, v) : 0;
}
function wishCost(def){
  if (!def) return 1;
  var lv = wishLv(def.id);
  if (typeof def.costAt === 'function') return Math.max(1, Math.floor(def.costAt(lv)));
  return Math.max(1, Math.floor(def.baseCost));
}
function wishMaxed(def){ return !!def && wishLv(def.id) >= def.maxLv; }

/** 可同时激活的奇迹数量：1 + 双倍愿望位等级 */
function wishSlots(){ return 1 + wishLv('wish_slot'); }

function wishActiveIds(){
  var out = [];
  for (var i = 0; i < WISH_DEFS.length; i++){
    if (gameState.wish.active[WISH_DEFS[i].id]) out.push(WISH_DEFS[i].id);
  }
  return out;
}

/** 三资源研究池的每秒基础进度：三资源乘积开方（信仰权重更高，防老资源秒杀奇迹） */
function wishBaseRate(){
  var w = gameState.wish;
  var e = Math.max(0, Math.floor(w.eAlloc || 0));
  var m = Math.max(0, Math.floor(w.mAlloc || 0));
  var f = Math.max(0, Math.floor(w.fAlloc || 0));
  return Math.pow(1 + e * energyPowerEff(), 0.18) *
         Math.pow(1 + m * magicPowerEff(), 0.18) *
         Math.pow(1 + f * faithPowerEff(), 0.28) *
         3;
}

/** 研究速度倍率：装备/套装/徽章/隙间微调 */
function wishSpeedMul(){
  var pct = (equipBonus().wishPct || 0);   // 含风神奇物志 +20%
  if (gameState.setBonus.suwako) pct += 25;
  if (selloutHas('moriya_badge')) pct += 20;
  pct += (hackMul('h_wish') - 1) * 100;
  return (1 + pct / 100) * (gameState.setBonus.misc4 ? 1.5 : 1);
}

/** 每秒分给每条激活奇迹的进度（先算总速率，再按激活数均分） */
function wishSecRate(){
  var w = gameState.wish;
  var all = (w.eAlloc > 0) && (w.mAlloc > 0) && (w.fAlloc > 0);
  return wishBaseRate() * (all ? 1.5 : 1.0) * wishSpeedMul();
}

function stepWishes(dt){
  if (!wishUnlocked()) return;
  var ids = wishActiveIds();
  if (!ids.length) return;
  var rate = wishSecRate() / ids.length;
  if (rate <= 0) return;

  for (var i = 0; i < ids.length; i++){
    var def = wishDef(ids[i]);
    if (!def) continue;
    if ((gameState.wish.lv[def.id] | 0) >= def.maxLv){
      gameState.wish.prog[def.id] = 0;
      gameState.wish.active[def.id] = false;   // 满级自动停研，释放槽位与速度
      continue;
    }
    var p = wishProg(def.id) + rate * dt;
    var guard = 0;
    while (p >= wishCost(def) && (gameState.wish.lv[def.id] | 0) < def.maxLv && guard++ < 5000){
      p -= wishCost(def);
      gameState.wish.lv[def.id] = (gameState.wish.lv[def.id] | 0) + 1;
      pushLog('守矢奇迹：「' + def.name + '」升到 Lv.' + gameState.wish.lv[def.id], 'good');
      toast('奇迹升阶：' + def.name + ' Lv.' + gameState.wish.lv[def.id]);
    }
    gameState.wish.prog[def.id] = p;
  }
}

/** 激活 / 取消激活（受槽位限制） */
function wishToggle(id){
  if (!wishUnlocked()){ toast(wishLockHint()); return; }
  var w = gameState.wish;
  if (w.active[id]){
    w.active[id] = false;
    updateUI();
    return;
  }
  if (wishMaxed(wishDef(id))){ toast('「' + wishDef(id).name + '」已经满级'); return; }
  if (wishActiveIds().length >= wishSlots()){
    toast('奇迹槽位已满（' + wishSlots() + ' 个），升「双倍愿望位」可扩容');
    return;
  }
  w.active[id] = true;
  updateUI();
}

/* ---------- 奇迹效果（全部接进主公式） ---------- */
function wishAtkMul(){ return Math.pow(1.15, wishLv('wish_atk')); }
function wishAdvMul(){ return Math.pow(1.15, wishLv('wish_adv')); }
function wishNguPct(){ return wishLv('wish_ngu') * 20; }
function wishAutoSakuraOn(){ return wishLv('auto_sakura') > 0; }
function wishAutoMergeOn(){ return wishLv('wish_automerge') > 0; }

/** 赛钱箱实际冷却：快速赛钱每级 -5 分钟，最低 10 分钟 */
function pitCdEff(){
  return Math.max(600, PIT_COOLDOWN - wishLv('pit_cd') * 300);
}

/* =========================================================
   隙间微调（Hacks）
   ========================================================= */
function hackUnlocked(){
  return gameState.incursion.bestStageEver >= HACK_UNLOCK_STAGE && wishLevelSum() >= 3;
}

/** 未解锁时的具体原因（提示用） */
function wishLockHint(){
  if (gameState.incursion.bestStageEver < WISH_UNLOCK_STAGE){
    return '守矢奇迹要通关第 ' + WISH_UNLOCK_STAGE + ' 关才通电（地灵殿篇）';
  }
  return '还要先打赢 4 号泰坦「泄矢诹访子」至少 1 次，才能许愿';
}

function hackLockHint(){
  if (gameState.incursion.bestStageEver < HACK_UNLOCK_STAGE){
    return '隙间微调要通关第 ' + HACK_UNLOCK_STAGE + ' 关才开机（地灵殿篇）';
  }
  return '隙间微调要守矢奇迹总等级 ≥ 3 才开放（当前 ' + wishLevelSum() + '）';
}
function hackDef(id){
  for (var i = 0; i < HACK_DEFS.length; i++) if (HACK_DEFS[i].id === id) return HACK_DEFS[i];
  return null;
}
function hackLv(id){
  var v = gameState.hack && gameState.hack.lv ? gameState.hack.lv[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : 0;
}
function hackProg(id){
  var v = gameState.hack && gameState.hack.prog ? gameState.hack.prog[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, v) : 0;
}
function hackAllocLv(id){
  var v = gameState.hack && gameState.hack.alloc ? gameState.hack.alloc[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : 0;
}
function hackCost(id){
  var d = hackDef(id);
  if (!d) return 1;
  return Math.max(1, Math.floor(d.baseCost * Math.pow(1.18, hackLv(id))));
}

/** 微调总倍率 = (1 + L×线性) × 里程碑^(L/步长)；琪露诺挑战中禁用加成 */
function hackMul(id){
  if (challengeBonus().cirnoLock) return 1;   // ⑨ 挑战：微调加成整体屏蔽
  var d = hackDef(id);
  if (!d) return 1;
  var lv = hackLv(id);
  return (1 + lv * d.lin) * Math.pow(d.msMul, Math.floor(lv / d.msStep));
}

/** 某条微调是否刚好停在里程碑上 */
function hackAtMilestone(id){
  var d = hackDef(id);
  var lv = hackLv(id);
  if (!d || d.msStep <= 0 || lv <= 0) return false;
  return (lv % d.msStep) === 0;
}

/** AP「河童黑客脚本」：到点停手，把信仰挪给还没到里程碑的那条 */
function stepHackMilestones(){
  if (!gameState.hack || !gameState.hack.milestoneMode) return;
  if (!hackUnlocked()) return;

  var movedTo = '';
  for (var i = 0; i < HACK_DEFS.length; i++){
    var id = HACK_DEFS[i].id;
    var alloc = hackAllocLv(id);
    if (alloc <= 0) continue;
    if (!hackAtMilestone(id)) continue;

    var give = alloc;
    gameState.hack.alloc[id] = 0;

    for (var j = 0; j < HACK_DEFS.length; j++){
      var nid = HACK_DEFS[j].id;
      if (nid === id) continue;
      if (hackAtMilestone(nid)) continue;
      gameState.hack.alloc[nid] = hackAllocLv(nid) + give;
      movedTo = HACK_DEFS[j].name;
      break;
    }
    if (movedTo) break;
  }

  refreshFaithIdle();
}

function stepHacks(dt){
  if (!hackUnlocked()) return;
  for (var i = 0; i < HACK_DEFS.length; i++){
    var d = HACK_DEFS[i];
    var alloc = hackAllocLv(d.id);
    if (alloc <= 0) continue;
    var p = hackProg(d.id) + alloc * hackSecRate() * dt;
    var guard = 0;
    while (p >= hackCost(d.id) && guard++ < 5000){
      p -= hackCost(d.id);
      gameState.hack.lv[d.id] = (gameState.hack.lv[d.id] | 0) + 1;
      var lvNow = gameState.hack.lv[d.id];
      if (lvNow % d.msStep === 0){
        pushLog('隙间微调：「' + d.name + '」Lv.' + lvNow + ' 触发里程碑 ×' + d.msMul, 'good');
        toast('隙间微调里程碑：' + d.name + ' ×' + d.msMul);
      }
    }
    gameState.hack.prog[d.id] = p;
  }

  /* 河童黑客脚本：到点收手 */
  stepHackMilestones();
}

/* 便捷：信仰投放速率（1 点信仰每秒产出的进度） */
function hackSpeedMul(){
  var m = 1 + (equipBonus().hackPct || 0) / 100;
  return m * (gameState.setBonus.misc4 ? 1.5 : 1);   // 地底核能红利：微调速度 ×1.5
}
/** 隙间微调每秒单点进度：信仰效率 × 微调速度词条/套装 */
function hackSecRate(){ return Math.max(0.0001, faithPowerEff() * hackSpeedMul()); }
function faithSecRate(){ return hackSecRate(); }

function hackAllocAdd(id, dir){
  if (!hackUnlocked()){ toast(hackLockHint()); return; }
  var cur = hackAllocLv(id);
  var idle = Math.floor(gameState.faith.idle);
  if (dir > 0){
    if (idle < 1){ toast('没有闲置信仰可分配'); return; }
    gameState.hack.alloc[id] = cur + Math.max(1, Math.min(idle, moneyAllocAmount(1, idle)));
  } else {
    if (cur < 1) return;
    gameState.hack.alloc[id] = Math.max(0, cur - Math.max(1, Math.min(cur, moneyAllocAmount(-1, cur))));
  }
  refreshFaithIdle();
}

function hackCap(id){
  if (!hackUnlocked()){ toast(hackLockHint()); return; }
  var need = tickNeed(hackCost(id), hackSecRate());
  var cur = hackAllocLv(id);
  var idle = Math.floor(gameState.faith.idle);
  if (cur > need){
    gameState.hack.alloc[id] = need;
    refreshFaithIdle();
    toast('「' + hackDef(id).name + '」已裁剪多余分配');
    return;
  }
  if (idle < 1){ toast('闲置信仰不足，无法补足 ' + fmt(need - cur) + ' 点'); return; }
  gameState.hack.alloc[id] = cur + Math.min(need - cur, idle);
  refreshFaithIdle();
}

/* ---------- 经验商店界面 ---------- */
var SHOP_REFS = {};

/* ---------- 经验商店：分类 / 自定义数量 / 同步购买 ---------- */

function shopItemById(id){
  for (var i = 0; i < SHOP_ITEMS.length; i++) if (SHOP_ITEMS[i].id === id) return SHOP_ITEMS[i];
  return null;
}

function shopItemsInTab(tab){
  var out = [];
  for (var i = 0; i < SHOP_ITEMS.length; i++){
    if ((SHOP_ITEMS[i].group || 'misc') === tab) out.push(SHOP_ITEMS[i]);
  }
  return out;
}

/** 土豪加成（百分比）：每次 +10%，可无限买 */
function wealthAtkPct(){ return Math.max(0, gameState.expShop.wealthAtk | 0) * 10; }
function wealthDefPct(){ return Math.max(0, gameState.expShop.wealthDef | 0) * 10; }

/** 同步购买的配对：返回同伴 item 或 null */
function shopSyncPartner(item){
  if (!item) return null;
  if (gameState.ui.shopSyncAdv){
    if (item.id === 'advPower') return shopItemById('advTough');
    if (item.id === 'advTough') return shopItemById('advPower');
  }
  if (gameState.ui.shopSyncAtkDef){
    if (item.id === 'wealth_atk') return shopItemById('wealth_def');
    if (item.id === 'wealth_def') return shopItemById('wealth_atk');
  }
  return null;
}

/** 一次「购买」实际会买几次（受顶部倍率 / 自定义数量影响） */
function shopEffectiveCount(item){
  var left = shopRemaining(item);
  if (shopMultMode === 'max') return Math.max(0, Math.min(left, shopMaxAffordable(item)));
  var want = (shopMultMode === 'custom') ? Math.max(1, gameState.ui.shopQty | 0)
           : (shopMultMode === 10 ? 10 : 1);
  return Math.max(1, Math.min(left, want));
}

/** 成对购买时最多能买几对（两边同时扣 EXP） */
function shopPairCount(a, b, want){
  var exp = gameState.exp.current;
  var limit = Math.min(shopRemaining(a), shopRemaining(b), want, 1000);
  var n = 0;
  while (n < limit){
    var c = shopUnitCost(a, n) + shopUnitCost(b, n);
    if (c > exp) break;
    exp -= c;
    n++;
  }
  return n;
}

/** 只扣 EXP + 应用，不做检查（供单个 / 成对购买共用） */
function shopSpendApply(item, count){
  var cost = shopTotalCost(item, count);
  gameState.exp.current -= cost;
  gameState.stats.totalExpSpent = (gameState.stats.totalExpSpent || 0) + cost;
  for (var k = 0; k < count; k++) item.apply();
  gameState.expShop.purchased[item.id] = shopBought(item.id) + count;
  return cost;
}

function buyShopPair(a, b, want){
  var n = shopPairCount(a, b, Math.max(1, Math.floor(want || 1)));
  if (n < 1){ toast('EXP 不足，一对也买不了'); return 0; }
  var ca = shopSpendApply(a, n);
  var cb = shopSpendApply(b, n);
  invSigCache = '';
  invShellSig = '';
  refreshIdle();
  updateUI();
  toast('同步购买「' + a.name + '」+「' + b.name + '」×' + n + '（共 ' + fmt(ca + cb) + ' EXP）');
  return n;
}

/** 分类标签：魔力 / 信仰未解锁时整页隐藏，自动回退到灵力页 */
function markShopTabs(){
  var btns = document.querySelectorAll('[data-shop-tab]');
  var cur = gameState.ui.shopTab;
  var curOk = false;

  for (var i = 0; i < btns.length; i++){
    var tab = btns[i].dataset.shopTab;
    var locked = (tab === 'magic' && !magicUnlocked()) ||
                 (tab === 'faith' && !faithUnlocked());
    btns[i].hidden = locked;
    if (tab === cur && !locked) curOk = true;
  }
  if (!curOk){
    gameState.ui.shopTab = 'energy';
    cur = 'energy';
  }

  for (var j = 0; j < btns.length; j++){
    btns[j].classList.toggle('on', btns[j].dataset.shopTab === cur);
  }

  /* 同步购买行：只在对应分类里出现 */
  var advWrap = E('shop-sync-adv-wrap');
  var adkWrap = E('shop-sync-atkdef-wrap');
  var syncRow = E('shop-sync');
  if (advWrap) advWrap.hidden = (cur !== 'adv');
  if (adkWrap) adkWrap.hidden = (cur !== 'special');
  if (syncRow) syncRow.hidden = !(cur === 'adv' || cur === 'special');
  var hint = E('shop-sync-hint');
  if (hint){
    hint.textContent = (cur === 'adv')
      ? '勾选后买力量会同时买等量韧性（EXP 够才成对扣）'
      : '勾选后买攻击会同时买等量防御（EXP 够才成对扣）';
  }

  /* 卡片显隐 */
  for (var id in SHOP_REFS){
    var card = SHOP_REFS[id] && SHOP_REFS[id].card;
    if (!card) continue;
    card.hidden = (shopSyncTabOf(id) !== cur);
  }
}

function shopSyncTabOf(itemId){
  var it = shopItemById(itemId);
  return it ? (it.group || 'misc') : 'misc';
}

function setShopTab(tab){
  gameState.ui.shopTab = tab;
  markShopTabs();
  updateShopView();
}

function buildShop(){
  var host = E('shop-grid');
  if (!host) return;
  host.innerHTML = '';
  SHOP_REFS = {};

  SHOP_ITEMS.forEach(function(item){
    var card = document.createElement('div');
    card.className = 'card shop-card';
    card.dataset.id = item.id;
    card.dataset.group = (item.group || 'misc');

    card.innerHTML =
      '<h2 class="card-title">' + item.name + '</h2>' +
      '<div class="shop-val"><span class="num" data-f="val">0</span>' +
        '<span class="shop-unit">' + item.unitLabel + '</span></div>' +
      '<div class="kv"><span>已购买</span><b data-f="bought">0 次</b></div>' +
      '<div class="shop-preview">' +
        '<span>单价 <b data-f="unit">—</b></span>' +
        '<span data-f="note">—</span>' +
      '</div>' +
      '<div class="shop-preview"><span>买完变成 <b data-f="next">—</b></span></div>' +
      '<div class="row-actions">' +
        '<button class="btn btn-mini" data-buy="one">购买</button>' +
        '<button class="btn btn-mini" data-buy="max">买到上限</button>' +
      '</div>';
    host.appendChild(card);

    SHOP_REFS[item.id] = {
      card: card,
      item: item,
      val: card.querySelector('[data-f="val"]'),
      bought: card.querySelector('[data-f="bought"]'),
      unit: card.querySelector('[data-f="unit"]'),
      note: card.querySelector('[data-f="note"]'),
      next: card.querySelector('[data-f="next"]'),
      b1: card.querySelector('[data-buy="one"]'),
      bMax: card.querySelector('[data-buy="max"]')
    };
  });

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-buy]');
    if (!btn) return;
    var card = btn.closest('.shop-card');
    if (!card) return;
    var item = shopItemById(card.dataset.id);
    if (!item) return;

    var partner = shopSyncPartner(item);
    if (partner){
      buyShopPair(item, partner, shopEffectiveCount(item));
      return;
    }

    var count = (btn.dataset.buy === 'max')
      ? Math.max(0, Math.min(shopRemaining(item), shopMaxAffordable(item)))
      : shopEffectiveCount(item);
    count = Math.min(count, shopRemaining(item));
    if (count < 1){
      toast(shopRemaining(item) <= 0 ? '已经买满了'
        : (shopMultMode === 'max' ? 'EXP 不足，一次也买不了' : 'EXP 不足'));
      return;
    }
    buyShop(item.id, count);
  });

  markShopTabs();
}

function updateShopView(){
  var exp = gameState.exp.current;
  setText(E('shop-exp'), fmt(exp));

  var sAdvBox = E('shop-sync-adv');
  if (sAdvBox && sAdvBox.checked !== !!gameState.ui.shopSyncAdv) sAdvBox.checked = !!gameState.ui.shopSyncAdv;
  var sAtkBox = E('shop-sync-atkdef');
  if (sAtkBox && sAtkBox.checked !== !!gameState.ui.shopSyncAtkDef) sAtkBox.checked = !!gameState.ui.shopSyncAtkDef;

  markShopTabs();

  SHOP_ITEMS.forEach(function(item){
    var refs = SHOP_REFS[item.id];
    if (!refs) return;

    /* 需要解锁关数的商品：未达成时整卡灰掉 */
    if (item.unlockStage && gameState.incursion.bestStageEver < item.unlockStage){
      setText(refs.val, '未解锁');
      setText(refs.bought, '击败第 ' + item.unlockStage + ' 关' +
        (item.unlockStage > BOSS_COUNT ? '（地灵殿篇）' : '') + '后开放');
      setText(refs.unit, '—');
      setText(refs.note, '—');
      setText(refs.next, '—');
      if (refs.b1) refs.b1.disabled = true;
      if (refs.bMax) refs.bMax.disabled = true;
      return;
    }

    var cur = item.get();
    var bought = shopBought(item.id);
    var left = shopRemaining(item);
    var unitCost = (left > 0) ? shopUnitCost(item) : 0;
    var want = (shopMultMode === 'max') ? Math.min(left, shopMaxAffordable(item))
             : Math.min(left, shopMultMode === 'custom' ? Math.max(1, gameState.ui.shopQty | 0)
             : (shopMultMode === 10 ? 10 : 1));

    setText(refs.val, item.fmt(cur));
    setText(refs.bought, item.maxBought ? (bought + ' / ' + item.maxBought + ' 次') : (bought + ' 次'));
    setText(refs.unit, left > 0 ? (fmt(unitCost) + ' EXP') : '—');
    setText(refs.note, left > 0
      ? ('本次 ' + Math.max(1, want) + ' 次 · 需 ' + fmt(shopTotalCost(item, Math.max(1, want))) + ' EXP')
      : '已达上限');
    setText(refs.next, left > 0 ? (item.fmt(item.get() + item.unit * Math.max(1, want)) + ' ' + item.unitLabel) : '—');

    var total = shopTotalCost(item, Math.max(1, want));
    if (refs.b1){
      refs.b1.disabled = (left <= 0 || exp < total);
      refs.b1.textContent = '购买 ×' + Math.max(1, want);
    }
    if (refs.bMax) refs.bMax.disabled = (left <= 0 || !item.maxBought || exp < unitCost);
  });
}

/* =========================================================
   八云紫的圈钱小店（AP / Arbitrary Points）
   —— 纯白嫖：不接任何支付接口，AP 全部靠玩
   ========================================================= */

function sellout(){
  if (!gameState.sellout || typeof gameState.sellout !== 'object') gameState.sellout = {};
  var s = gameState.sellout;
  if (typeof s.ap !== 'number' || !isFinite(s.ap)) s.ap = 0;
  if (typeof s.spinDate !== 'string') s.spinDate = '';
  if (typeof s.streak !== 'number' || !isFinite(s.streak)) s.streak = 0;
  if (s.fakePaid !== true) s.fakePaid = false;
  if (!s.bought || typeof s.bought !== 'object') s.bought = {};
  return s;
}

function apNow(){
  var s = gameState.sellout;
  var n = s ? s.ap : 0;
  return (typeof n === 'number' && isFinite(n)) ? Math.max(0, Math.floor(n)) : 0;
}

function addAp(n){
  n = Math.floor(n || 0);
  if (n <= 0) return 0;
  var s = sellout();
  s.ap = apNow() + n;
  return n;
}

function perkDef(id){
  for (var i = 0; i < SELLOUT_PERKS.length; i++){
    if (SELLOUT_PERKS[i].id === id) return SELLOUT_PERKS[i];
  }
  return null;
}

function selloutBought(id){
  var s = gameState.sellout;
  var b = (s && s.bought) ? s.bought[id] : 0;
  return (typeof b === 'number' && isFinite(b)) ? Math.max(0, Math.floor(b)) : 0;
}

function selloutHas(id){ return selloutBought(id) > 0; }

/* 三个乘区：全部真实参与公式 */
function selloutDropMul(){ return selloutHas('greed') ? 1.5 : 1; }
function selloutExpMul(){ return selloutHas('notes') ? 1.5 : 1; }
function selloutTrainMul(){ return selloutHas('chip') ? 0.5 : 1; }
function selloutPocketBonus(){ return selloutBought('pocket') * 4; }

/** 背包容量上限：经验商店买到 40，隙间口袋再 +8 */
function bagSizeCap(){ return BAG_MAX + selloutPocketBonus(); }

/* ---------- 每日抽签 ---------- */
function localDateStr(d){
  d = d || new Date();
  var m = d.getMonth() + 1;
  var day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' + m : m) + '-' + (day < 10 ? '0' + day : day);
}

function spunToday(){ return sellout().spinDate === localDateStr(); }

/** 今天抽的话是连续第几天 */
function spinStreakNext(){
  var s = sellout();
  var y = new Date();
  y.setDate(y.getDate() - 1);
  return (s.spinDate === localDateStr(y)) ? ((s.streak || 0) + 1) : 1;
}

function doDailySpin(){
  var s = sellout();
  var today = localDateStr();

  if (s.spinDate === today){
    toast('今天已经抽过了，明天再来');
    return;
  }

  s.streak = spinStreakNext();
  s.spinDate = today;

  var mult = 1 + Math.min(s.streak - 1, 7) * 0.15;   // 连签每天 +15%，最多 +105%
  var roll = Math.random();
  var title = '御神签 · 连续第 ' + s.streak + ' 天';
  var body;

  if (roll < 0.5){
    var ap = Math.max(AP_SPIN_MIN,
      Math.round((AP_SPIN_MIN + Math.random() * (AP_SPIN_MAX - AP_SPIN_MIN)) * mult));
    addAp(ap);
    body = '<b class="ap-good">大吉 · 赛钱</b><br>签筒里哗啦掉出一把灵梦还没收走的硬币。<br>' +
           '<span class="ap-reward">+' + ap + ' AP</span>' +
           '<div class="modal-hint">连签加成 ×' + mult.toFixed(2) + '</div>';
  } else if (roll < 0.8){
    var exp = Math.max(20, Math.floor((60 + 40 * Math.min(s.streak, 10)) * mult * expGainMul()));
    gameState.exp.current += exp;
    gameState.exp.total += exp;
    body = '<b class="ap-good">中吉 · 顿悟</b><br>签文只有四个字：「去修行吧」。你居然真的变强了。<br>' +
           '<span class="ap-reward">+' + fmt(exp) + ' EXP</span>' +
           '<div class="modal-hint">已计入 EXP 总加成 ×' + expGainMul().toFixed(2) + '</div>';
  } else {
    var bl = Math.round(1000 * mult);
    gameState.blood.total += bl;
    gameState.blood.ever += bl;
    body = '<b class="ap-good">大凶 · 破财</b><br>签筒底下压着一小瓶红雾，闻起来像帕秋莉的红茶。<br>' +
           '<span class="ap-reward">+' + fmt(bl) + ' 红雾</span>' +
           '<div class="modal-hint">凶也是福，明天继续。</div>';
  }

  showSelloutModal(title, body);
  pushLog('御神签：连续签到第 ' + s.streak + ' 天', 'good');
  saveGame(true);
}

/* ---------- 购买永久特权 ---------- */
function buyPerk(id){
  var def = perkDef(id);
  if (!def) return;

  var bought = selloutBought(id);
  if (bought >= def.limit){
    toast('「' + def.name + '」已经买满了');
    return;
  }
  if (apNow() < def.cost){
    toast('AP 不足（需要 ' + def.cost + '）');
    return;
  }

  /* 红色之心要占背包格：先确认有空位，别扣了 AP 拿不到东西 */
  if (id === 'heart'){
    var free = -1;
    for (var i = 0; i < bagSize(); i++){
      if (!gameState.inventory.bag[i]){ free = i; break; }
    }
    if (free < 0){ toast('背包已满，先腾一格再来领心脏'); return; }
  }

  var s = sellout();
  s.ap = apNow() - def.cost;
  s.bought[id] = bought + 1;

  if (id === 'pocket'){
    gameState.inventory.bagSize = Math.min(bagSizeCap(), bagSize() + 4);
  } else if (id === 'heart'){
    addItem({ id:'sellout_heart', level:0, boostPower:0, boostToughness:0 });
  }

  invSigCache = '';
  invShellSig = '';
  pushLog('圈钱小店：「' + def.name + '」已入手（-' + def.cost + ' AP）', 'good');
  toast('已购买「' + def.name + '」');
  saveGame(true);
  updateUI();
}

/* ---------- 假装充值（彩蛋，每档一次） ---------- */
function fakePay(){
  var s = sellout();
  if (s.fakePaid){
    toast('每份存档只能假装充值一次，八云紫已经记住你了');
    return;
  }
  s.fakePaid = true;
  addAp(AP_FAKE_PAY);
  showSelloutModal('¥648 支付中……',
    '<b>想什么呢？</b>这破游戏连服务器都没有哪来的支付接口！<br>' +
    '看你这么有诚意，白送 100 AP，拿去花吧！' +
    '<div class="modal-hint">交易流水：¥0.00 · 已到账 ' + AP_FAKE_PAY + ' AP</div>');
  pushLog('假装充值 ¥648：到账 ' + AP_FAKE_PAY + ' AP（并没有花钱）', 'good');
  saveGame(true);
}

/* ---------- 小店界面 ---------- */
var SELLOUT_REFS = {};

function showSelloutModal(title, bodyHtml){
  var mask = E('sellout-modal');
  if (!mask){ toast(title); return; }
  setText(E('sellout-modal-title'), title);
  var body = E('sellout-modal-body');
  if (body) body.innerHTML = bodyHtml;
  mask.hidden = false;
}

function closeSelloutModal(){
  var mask = E('sellout-modal');
  if (mask) mask.hidden = true;
  updateSelloutView();
}

function buildSelloutUI(){
  var host = E('sellout-grid');
  if (!host) return;
  host.innerHTML = '';
  SELLOUT_REFS = {};

  var qolGroupShown = false;
  SELLOUT_PERKS.forEach(function(def){
    if (def.group === 'qol' && !qolGroupShown){
      qolGroupShown = true;
      var gh = document.createElement('div');
      gh.className = 'ap-group-title';
      gh.innerHTML = '便捷功能 (QoL)<span class="ap-group-sub">纯手感升级，不影响数值平衡</span>';
      host.appendChild(gh);
    }
    var card = document.createElement('div');
    card.className = 'card ap-card' + (def.group === 'qol' ? ' ap-card-qol' : '');
    card.dataset.perk = def.id;
    card.innerHTML =
      '<h2 class="card-title">' + def.name + '<span class="ap-tag">' + def.tag + '</span></h2>' +
      '<div class="ap-desc">' + def.desc + '</div>' +
      '<div class="ap-flavor">「' + def.flavor + '」</div>' +
      '<div class="ap-foot">' +
        '<span class="ap-cost" data-f="cost">' + def.cost + ' AP</span>' +
        '<span class="ap-owned" data-f="owned">未购买</span>' +
      '</div>' +
      '<div class="row-actions">' +
        '<button class="btn btn-mini btn-ap" data-buy-perk="' + def.id + '">购买</button>' +
      '</div>';
    host.appendChild(card);

    SELLOUT_REFS[def.id] = {
      card: card,
      cost: card.querySelector('[data-f="cost"]'),
      owned: card.querySelector('[data-f="owned"]'),
      btn: card.querySelector('[data-buy-perk]')
    };
  });
}

function updateSelloutView(){
  var ap = apNow();
  setText(E('sellout-ap'), String(ap));
  setText(E('sellout-ap-view'), fmt(ap));

  var spun = spunToday();
  var spinBtn = E('btn-sellout-spin');
  if (spinBtn){
    spinBtn.disabled = spun;
    spinBtn.textContent = spun ? '今天已抽签' : '免费抽签';
  }
  setText(E('sellout-spin-sub'), spun
    ? ('已连续签到 ' + (sellout().streak || 0) + ' 天 · 明天再来')
    : ('今日可抽 · 连签将达第 ' + spinStreakNext() + ' 天（越连越肥，最多 +105%）'));

  var fakeBtn = E('btn-fake-pay');
  if (fakeBtn){
    fakeBtn.disabled = !!sellout().fakePaid;
    fakeBtn.textContent = sellout().fakePaid ? '已假装充值（¥0.00）' : '假装充值 ¥648';
  }

  SELLOUT_PERKS.forEach(function(def){
    var refs = SELLOUT_REFS[def.id];
    if (!refs) return;

    var bought = selloutBought(def.id);
    var maxed = bought >= def.limit;

    setText(refs.owned, def.limit > 1
      ? (bought + ' / ' + def.limit + ' 次')
      : (bought > 0 ? (def.group === 'qol' ? '已解锁' : '已拥有') : '未购买'));
    refs.card.classList.toggle('owned', bought > 0);
    refs.card.classList.toggle('maxed', maxed);

    if (refs.btn){
      refs.btn.disabled = maxed || ap < def.cost;
      refs.btn.textContent = maxed ? '已买满' : (ap < def.cost ? 'AP 不足' : '购买');
    }
  });
}

function renderSaveStamp(){
  var stamp = E('save-stamp');
  if (!stamp) return;
  var auto = gameState.meta.autoSavedAt;
  var last = gameState.meta.lastSave;
  if (auto) stamp.textContent = '已自动保存 ' + timeStr(auto);
  else if (last) stamp.textContent = '已保存 ' + timeStr(last);
  else stamp.textContent = '尚未保存';
}

function refreshSettings(){
  var m = gameState.meta;

  setText(E('s-auto'), '每 ' + AUTOSAVE_SEC + ' 秒');
  setText(E('s-last'), m.lastSave ? fullTime(m.lastSave) : '—');
  setText(E('s-created'), fullTime(gameState.createdAt));
  setText(E('s-play'), durStr(m.playTime));
  setText(E('s-cap'), fmt(gameState.energy.cap));
  setText(E('s-num'), '×' + fmtMult(getNumberMult()));
  setText(E('s-exp'), fmt(gameState.exp.total));
  setText(E('s-rebirth'), String(gameState.rebirth.count));

  var str = '';
  try { str = encodeSave(gameState); } catch (err) { str = ''; }
  setText(E('s-size'), str ? (str.length / 1024).toFixed(1) + ' KB' : '—');

  var box = E('exportBox');
  if (box && str) box.value = str;

  markNumFmt();
}

/* ---------- 幻想乡冒险界面 ---------- */
function buildAdventureUI(){
  var host = E('skill-grid');
  if (!host) return;
  host.innerHTML = '';

  ADV_SKILLS.forEach(function(sk){
    var b = document.createElement('button');
    b.className = 'skill';
    b.dataset.skill = sk.id;
    b.setAttribute('data-tip', 'skill');
    b.innerHTML = '<span class="skill-name">' + sk.name + '</span>' +
                  '<span class="skill-desc">' + sk.desc + ' · ' + sk.cd + 's</span>' +
                  '<i class="skill-fill" data-f="fill"></i>';
    if (sk.pierce) b.classList.add('pierce');
    if (sk.kind === 'charge') b.classList.add('charge');
    if (sk.id === 'final') b.classList.add('final');
    host.appendChild(b);
  });

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-skill]');
    if (!btn) return;
    if (gameState.adventure.idle){
      toast('挂机模式下技能会自动释放，取消勾选可手动操作');
      return;
    }
    if (useSkill(btn.dataset.skill)) updateUI();
  });
}

function renderAdvLog(){
  var host = E('adv-log');
  if (!host) return;
  var list = gameState.adventure.log || [];
  var html = '';
  for (var i = 0; i < list.length; i++){
    html += '<div class="log-item ' + escapeHtml(list[i].kind || '') + '">' +
              '<span class="log-time">' + timeStr(list[i].t) + '</span>' +
              escapeHtml(list[i].text) +
            '</div>';
  }
  if (!html) html = '<div class="log-empty">暂无战报。进入战斗区域后，掉落与击杀会记录在这里。</div>';
  host.innerHTML = html;
  advLogDirty = false;
}

function updateAdventureView(){
  var a = gameState.adventure;
  var st = adventureStats();
  var zone = ZONES[a.zone] || ZONES[0];

  setText(E('adv-zone-title'), zone.name);

  /* 区域图鉴毕业进度 */
  var masteryNode = E('adv-zone-mastery');
  if (masteryNode){
    var mset = zone.setKey ? EQUIP_SETS[zone.setKey] : null;
    if (!mset){
      masteryNode.hidden = true;
    } else {
      var done = 0;
      for (var mi2 = 0; mi2 < mset.items.length; mi2++){
        if ((gameState.collection[mset.items[mi2].id] | 0) >= EQUIP_MAX_LEVEL) done++;
      }
      masteryNode.hidden = false;
      masteryNode.textContent = '[满级图鉴: ' + done + ' / ' + mset.items.length + ']';
      masteryNode.classList.toggle('done', done >= mset.items.length);
    }
  }
  setText(E('adv-zone-sub'), zone.sub);
  setText(E('adv-zone-name'), '区域 ' + a.zone + ' / ' + (ZONES.length - 1));

  /* 推荐无伤挂机韧性：该区域最强怪物 Power × 2（安全区不显示） */
  var recNode = E('adv-zone-rec');
  if (recNode){
    var recVal = zoneRecommendedTough(zone);
    if (recVal > 0){
      recNode.hidden = false;
      setText(E('adv-rec-tough'), fmt(recVal));
      var ok = st.toughness >= recVal;
      recNode.classList.toggle('ok', ok);
      recNode.classList.toggle('low', !ok);
    } else {
      recNode.hidden = true;
    }
  }

  setText(E('adv-hp'), fmt(a.hp) + ' / ' + fmt(st.maxHp));
  setWidth(E('adv-hp-fill'), st.maxHp > 0 ? (a.hp / st.maxHp) * 100 : 0);
  setText(E('adv-power'), fmt(st.power));
  setText(E('adv-tough'), fmt(st.toughness));
  setText(E('adv-regen'), fmtRate(st.regen));

  var chBadge = E('adv-charge');
  if (chBadge) chBadge.hidden = !a.charge;

  var m = a.monster;
  var zoneTitan = zone.titan ? titanByZone(zone.id) : null;
  var zoneTitanState = zoneTitan ? titanState(zoneTitan) : null;
  var titanCooling = !!(zoneTitan && zoneTitanState.cooldown > 0);

  if (titanCooling){
    setText(E('adv-mob-name'), zoneTitan.name);
    setText(E('adv-mob-sub'), zoneTitan.awayText + '，距离下次现身还有 ' + mmss(zoneTitanState.cooldown));
    setText(E('adv-mob-hp'), '—');
    setWidth(E('adv-mob-fill'), 0);
    setText(E('adv-mob-power'), '—');
    setText(E('adv-mob-tough'), '—');
  } else {
    setText(E('adv-mob-name'), m ? m.name : (zone.safe ? '安全区' : '—'));
    setText(E('adv-mob-sub'), m ? zone.name : (zone.safe ? '不会遇敌 · 用上方 ‹ › 切到后山等战斗区域，挂机才有怪打' : '刷新中…'));
    setText(E('adv-mob-hp'), m ? (fmt(Math.max(0, m.hp)) + ' / ' + fmt(m.maxHp)) : '0 / 0');
    setWidth(E('adv-mob-fill'), m && m.maxHp > 0 ? (Math.max(0, m.hp) / m.maxHp) * 100 : 0);
    setText(E('adv-mob-power'), m ? fmt(m.power) : '—');
    setText(E('adv-mob-tough'), m ? fmt(m.toughness) : '—');
  }

  var stateText = zone.safe ? '安全区'
    : titanCooling ? '冷却中'
    : (m ? (m.isTitan ? '泰坦战' : '战斗中') : '刷新中 ' + Math.max(0, a.respawn).toFixed(1) + 's');
  var stateNode = E('adv-state');
  setText(stateNode, stateText);
  if (stateNode) stateNode.classList.toggle('on', !zone.safe && !titanCooling && !!m);

  var idleBox = E('adv-idle');
  if (idleBox && idleBox.checked !== !!a.idle) idleBox.checked = !!a.idle;
  var retBox = E('adv-return');
  if (retBox && retBox.checked !== !!a.autoReturn) retBox.checked = !!a.autoReturn;

  /* 自动退治泰坦：每个泰坦独立勾选框，满足条件才出现 */
  var wrap1 = E('auto-kill-wrap');
  if (wrap1){
    var t1 = TITANS[0];
    wrap1.hidden = !(zoneUnlocked(t1.zone) && titanAutoUnlocked(t1));
    var box1 = E('adv-autokill');
    if (box1 && box1.checked !== !!titanState(t1).autoKill) box1.checked = !!titanState(t1).autoKill;
  }
  var wrap2 = E('auto-kill-wrap2');
  if (wrap2 && TITANS[1]){
    var t2 = TITANS[1];
    wrap2.hidden = !(zoneUnlocked(t2.zone) && titanAutoUnlocked(t2));
    var box2 = E('adv-autokill2');
    if (box2 && box2.checked !== !!titanState(t2).autoKill) box2.checked = !!titanState(t2).autoKill;
  }
  var wrap3 = E('auto-kill-wrap3');
  if (wrap3 && TITANS[2]){
    var t3 = TITANS[2];
    wrap3.hidden = !(zoneUnlocked(t3.zone) && titanAutoUnlocked(t3));
    var box3 = E('adv-autokill3');
    if (box3 && box3.checked !== !!titanState(t3).autoKill) box3.checked = !!titanState(t3).autoKill;
  }

  var wrap4 = E('auto-kill-wrap4');
  if (wrap4 && TITANS[3]){
    var t4 = TITANS[3];
    wrap4.hidden = !(zoneUnlocked(t4.zone) && titanAutoUnlocked(t4));
    var box4 = E('adv-autokill4');
    if (box4 && box4.checked !== !!titanState(t4).autoKill) box4.checked = !!titanState(t4).autoKill;
  }

  /* 5 号泰坦（古明地恋） */
  var wrap5 = E('auto-kill-wrap5');
  if (wrap5 && TITANS[4]){
    var t5 = TITANS[4];
    wrap5.hidden = !(zoneUnlocked(t5.zone) && titanAutoUnlocked(t5));
    var box5 = E('adv-autokill5');
    if (box5 && box5.checked !== !!titanState(t5).autoKill) box5.checked = !!titanState(t5).autoKill;
  }

  /* 技能冷却条 */
  var btns = document.querySelectorAll('#skill-grid .skill');
  for (var i = 0; i < btns.length; i++){
    var id = btns[i].dataset.skill;
    var sk = null;
    for (var j = 0; j < ADV_SKILLS.length; j++) if (ADV_SKILLS[j].id === id) sk = ADV_SKILLS[j];
    if (!sk) continue;
    var remain = Math.max(0, a.cd[id] || 0);
    var pct = sk.cd > 0 ? (remain / sk.cd) * 100 : 0;
    var fill = btns[i].querySelector('[data-f="fill"]');
    if (fill) fill.style.width = pct.toFixed(1) + '%';
    btns[i].classList.toggle('cooling', remain > 0);
    var locked = !!(sk.unlockStage && gameState.incursion.bestStageEver < sk.unlockStage);
    btns[i].classList.toggle('locked', locked);
    var desc = btns[i].querySelector('.skill-desc');
    if (desc){
      setText(desc, locked ? ('需击败第 ' + sk.unlockStage + ' 关') : (sk.desc + ' · ' + sk.cd + 's'));
    }
  }

  if (advLogDirty) renderAdvLog();
}

/* ---------- 物品栏界面 ---------- */
function itemLabel(item){
  if (isStone(item)) return stoneLabel(item);
  if (!item) return '';
  var def = ITEM_MAP[item.id];
  if (!def) return '?';
  return def.short;
}

function itemSig(){
  var inv = gameState.inventory;
  var s = '';

  function sigOf(it){
    if (!it) return '-';
    if (isStone(it)) return 'S' + it.type + it.tier + 'x' + stoneCount(it);
    return it.id + '@' + (it.level | 0) + '+' + itemBoostP(it) + '/' + itemBoostT(it);
  }

  s += 'cap:' + bagSize() + '/' + trinketSlotCount() + '|';
  for (var slot in inv.equipped){
    var it = inv.equipped[slot];
    s += slot + ':' + sigOf(it) + '|';
  }
  for (var i = 0; i < bagSize(); i++){
    var b = inv.bag[i];
    s += sigOf(b);
    s += ',';
  }
  s += 'sel:' + (inv.selected ? inv.selected.where + ':' + inv.selected.key : 'none');
  for (var k in gameState.collection) s += k + '=' + gameState.collection[k] + ';';
  return s;
}

var invSigCache = '';

/* ---------------------------------------------------------
   物品栏交互：拖拽 / 双击 / 悬停浮窗
   --------------------------------------------------------- */
var dragSrc = null;
var dragOverCell = null;
var tooltipNode = null;
var tooltipKey = '';

function cellPos(node){
  if (!node || !node.classList) return null;
  if (node.classList.contains('slot')) return { where:'equip', key:node.dataset.slot };
  if (node.classList.contains('bag-cell')) return { where:'bag', key:parseInt(node.dataset.index, 10) };
  return null;
}

function itemAt(pos){
  if (!pos) return null;
  var inv = gameState.inventory;
  return pos.where === 'bag' ? (inv.bag[pos.key] || null) : (inv.equipped[pos.key] || null);
}

function samePos(a, b){
  return !!a && !!b && a.where === b.where && String(a.key) === String(b.key);
}

/** 该次拖拽能否放到目标格 */
function canDropAt(src, dst){
  if (!src || !dst || samePos(src, dst)) return false;
  var a = itemAt(src);
  if (!a) return false;

  /* 灵石：可以扔到任意装备上 */
  if (isStone(a)){
    var tgt = itemAt(dst);
    return !!tgt && !isStone(tgt);
  }

  var aDef = ITEM_MAP[a.id];
  if (!aDef) return false;

  if (src.where === 'bag' && dst.where === 'bag') return true;

  if (src.where === 'bag' && dst.where === 'equip'){
    if (aDef.slot !== slotBase(dst.key)) return false;
    /* 饰品：不能与其它饰品槽同名重复 */
    if (aDef.slot === 'trinket' && trinketConflictSlot(a.id, dst.key)) return false;
    return true;
  }

  if (src.where === 'equip' && dst.where === 'bag'){
    var b = itemAt(dst);
    if (!b) return true;
    var bDef = ITEM_MAP[b.id];
    if (!bDef || bDef.slot !== slotBase(src.key)) return false;
    if (slotBase(src.key) === 'trinket' && trinketConflictSlot(b.id, src.key)) return false;
    return true;
  }
  return false;
}

/** 执行放置，返回是否真的改动了数据 */
function handleItemDrop(src, dst){
  if (!canDropAt(src, dst)) return false;

  var inv = gameState.inventory;
  var a = itemAt(src);
  var b = itemAt(dst);

  /* 灵石 → 装备：直接注入强化 */
  if (isStone(a)){
    if (!b || isStone(b)) return false;
    if (!injectStone(b, a)) return false;
    if (stoneCount(a) <= 0 && src.where === 'bag') inv.bag[src.key] = null;
    inv.selected = null;
    return true;
  }

  /* 背包 → 背包 */
  if (src.where === 'bag' && dst.where === 'bag'){
    if (!b){
      inv.bag[dst.key] = a;
      inv.bag[src.key] = null;
    } else if (b.id === a.id && b.level < EQUIP_MAX_LEVEL){
      if (a.locked){ toast('「' + itemLabel(a) + '」已锁定，不能当作材料'); return false; }
      mergeLevels(b, a);
      inv.bag[src.key] = null;
    } else {
      inv.bag[dst.key] = a;
      inv.bag[src.key] = b;
    }
    return true;
  }

  /* 背包 → 装备槽 */
  if (src.where === 'bag' && dst.where === 'equip'){
    if (slotBase(dst.key) === 'trinket' && trinketConflictSlot(a.id, dst.key)){
      toast('不能同时装备两件相同名称的饰品');
      return false;
    }
    var worn = inv.equipped[dst.key];
    if (worn && worn.id === a.id && worn.level < EQUIP_MAX_LEVEL){
      if (a.locked){ toast('「' + itemLabel(a) + '」已锁定，不能当作材料'); return false; }
      mergeLevels(worn, a);
      inv.bag[src.key] = null;
    } else {
      inv.equipped[dst.key] = a;
      inv.bag[src.key] = worn || null;
      trackCollection(a);
    }
    return true;
  }

  /* 装备槽 → 背包 */
  if (src.where === 'equip' && dst.where === 'bag'){
    if (!b){
      inv.equipped[src.key] = null;
      inv.bag[dst.key] = a;
    } else if (b.id === a.id && a.level < EQUIP_MAX_LEVEL){
      if (b.locked){ toast('「' + itemLabel(b) + '」已锁定，不能当作材料'); return false; }
      mergeLevels(a, b);
      inv.bag[dst.key] = null;
    } else {
      if (slotBase(src.key) === 'trinket' && trinketConflictSlot(b.id, src.key)){
        toast('不能同时装备两件相同名称的饰品');
        return false;
      }
      inv.equipped[src.key] = b;
      inv.bag[dst.key] = a;
      trackCollection(b);
    }
    return true;
  }

  return false;
}

function clearDragHighlights(){
  if (dragOverCell){
    dragOverCell.classList.remove('drop-ok');
    dragOverCell = null;
  }
  var nodes = document.querySelectorAll('.dragging');
  for (var i = 0; i < nodes.length; i++) nodes[i].classList.remove('dragging');
}

function endDrag(){
  dragSrc = null;
  clearDragHighlights();
}

function onDragStart(ev){
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell) return;
  var pos = cellPos(cell);
  var item = itemAt(pos);
  if (!item){ ev.preventDefault(); return; }

  dragSrc = pos;
  hideTooltip();
  cell.classList.add('dragging');

  if (ev.dataTransfer){
    ev.dataTransfer.effectAllowed = 'move';
    try { ev.dataTransfer.setData('text/plain', pos.where + ':' + pos.key); } catch(e){ /* 忽略 */ }
  }
}

function onDragOver(ev){
  if (!dragSrc) return;
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell) return;

  if (!canDropAt(dragSrc, cellPos(cell))){
    if (dragOverCell && dragOverCell !== cell){
      dragOverCell.classList.remove('drop-ok');
      dragOverCell = null;
    }
    return;
  }

  ev.preventDefault();
  if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';

  if (dragOverCell !== cell){
    if (dragOverCell) dragOverCell.classList.remove('drop-ok');
    dragOverCell = cell;
    cell.classList.add('drop-ok');
  }
}

function onDragLeave(ev){
  if (!dragOverCell) return;
  if (ev.relatedTarget && dragOverCell.contains(ev.relatedTarget)) return;
  dragOverCell.classList.remove('drop-ok');
  dragOverCell = null;
}

function onDrop(ev){
  if (!dragSrc) return;
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell){ endDrag(); return; }

  ev.preventDefault();
  var src = dragSrc;
  var dst = cellPos(cell);
  endDrag();

  if (!canDropAt(src, dst)){
    /* 只对饰品重复给出明确原因，其余无效放置保持静默 */
    var ra = itemAt(src);
    var rb = itemAt(dst);
    if (ra && !isStone(ra) && dst.where === 'equip' && slotBase(dst.key) === 'trinket' &&
        trinketConflictSlot(ra.id, dst.key)){
      toast('不能同时装备两件相同名称的饰品');
    } else if (rb && !isStone(rb) && src.where === 'equip' && dst.where === 'bag' &&
               slotBase(src.key) === 'trinket' && trinketConflictSlot(rb.id, src.key)){
      toast('不能同时装备两件相同名称的饰品');
    }
    return;
  }

  if (handleItemDrop(src, dst)){
    invSigCache = '';
    updateUI();
  }
}

function onItemDblClick(ev){
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell) return;
  var pos = cellPos(cell);
  var item = itemAt(pos);
  if (!item) return;

  if (isStone(item)){
    if (pos.where === 'bag'){
      if (autoInjectStone(item)){
        gameState.inventory.bag[pos.key] = null;
        toast('已注入「' + stoneLabel(item) + '」');
      } else {
        toast('没有可强化的已穿戴装备');
      }
    }
  } else if (pos.where === 'bag'){
    equipFromBag(pos.key);
  } else {
    unequipSlot(pos.key);
  }

  hideTooltip();
  invSigCache = '';
  updateUI();
}

/* ---------- 悬停浮窗 ---------- */
function ensureTooltip(){
  if (tooltipNode && tooltipNode.parentNode) return tooltipNode;
  tooltipNode = document.createElement('div');
  tooltipNode.id = 'item-tooltip';
  tooltipNode.className = 'item-tooltip';
  tooltipNode.hidden = true;
  document.body.appendChild(tooltipNode);
  return tooltipNode;
}

function hideTooltip(){
  tooltipKey = '';
  tipState.el = null;
  tipState.key = '';
  if (tooltipNode) tooltipNode.hidden = true;
}

function moveTooltip(ev){
  if (!tooltipNode || tooltipNode.hidden) return;

  var pad = 16;
  var w = tooltipNode.offsetWidth;
  var h = tooltipNode.offsetHeight;
  var x = ev.clientX + pad;
  var y = ev.clientY + pad;

  if (x + w > window.innerWidth - 8) x = ev.clientX - w - pad;
  if (y + h > window.innerHeight - 8) y = ev.clientY - h - pad;
  if (x < 8) x = 8;
  if (y < 8) y = 8;

  tooltipNode.style.left = x + 'px';
  tooltipNode.style.top = y + 'px';
}

/** 背包件对比目标：同部位已穿戴里力量最低的那件（多饰品槽时取最弱的一件） */
function compareWornFor(def, skipId){
  if (!def) return null;
  var eq = gameState.inventory.equipped;
  var best = null;
  for (var i = 0; i < EQUIP_SLOT_IDS.length; i++){
    var slot = EQUIP_SLOT_IDS[i];
    if (slotBase(slot) !== def.slot) continue;
    var it = eq[slot];
    if (!it || it.id === skipId) continue;
    if (!best || itemPower(it) < itemPower(best)) best = it;
  }
  return best;
}

/** 透视镜用：该部位已穿戴的那件（同 id 也算，方便比较同名升级） */
function wornInSameSlot(def){
  if (!def) return null;
  var eq = gameState.inventory.equipped;
  var best = null;
  for (var i = 0; i < EQUIP_SLOT_IDS.length; i++){
    var slot = EQUIP_SLOT_IDS[i];
    if (slotBase(slot) !== def.slot) continue;
    var it = eq[slot];
    if (!it) continue;
    if (!best || itemPower(it) < itemPower(best)) best = it;
  }
  return best;
}

function tooltipHtml(item, pos){
  var def = ITEM_MAP[item.id];
  if (!def) return '';
  var set = EQUIP_SETS[def.setKey];
  var lv = item.level | 0;
  var gk = 1 + lv * 0.01;

  var power = itemPower(item);
  var tough = itemToughness(item);
  var capB = boostCapOf(item);
  var bp = itemBoostP(item);
  var bt = itemBoostT(item);
  var dPower = null;
  var dTough = null;
  var wornItem = null;

  /* 背包里的装备：与已穿戴同部位对比（需 AP「八云家的透视镜」） */
  if (pos.where === 'bag' && qolInspectUnlocked()){
    var worn = wornInSameSlot(def);
    if (worn){
      var wdef = ITEM_MAP[worn.id];
      if (wdef){
        wornItem = worn;
        dPower = power - itemPower(worn);
        dTough = tough - itemToughness(worn);
      }
    }
  }

  function diffTag(d){
    if (d === null || d === 0) return '';
    return '<i class="tt-diff ' + (d > 0 ? 'up' : 'down') + '">(' + (d > 0 ? '+' : '') + d + ')</i>';
  }

  var html = '';
  html += '<div class="tt-name">' + def.name + '</div>';
  html += '<div class="tt-set">' + set.name + ' · ' + (lv >= EQUIP_MAX_LEVEL ? 'Lv.100 MAX' : 'Lv.' + lv + ' / 100') + '</div>';
  html += '<div class="tt-stat"><span>力量</span><b>' + fmt(power) + '</b>' +
          '<i class="tt-boost">(+' + fmt(bp) + ' / ' + fmt(capB.power) + ')</i>' + diffTag(dPower) + '</div>';
  html += '<div class="tt-stat"><span>韧性</span><b>' + fmt(tough) + '</b>' +
          '<i class="tt-boost">(+' + fmt(bt) + ' / ' + fmt(capB.toughness) + ')</i>' + diffTag(dTough) + '</div>';
  if (graduated(item)){
    html += '<div class="tt-grad">已毕业 · 强化满值</div>';
  }

  var g = def.gb || {};
  var parts = [];
  if (g.mainAtkPct) parts.push('主线攻击 +' + (g.mainAtkPct * gk).toFixed(1) + '%');
  if (g.mainDefPct) parts.push('主线防御 +' + (g.mainDefPct * gk).toFixed(1) + '%');
  if (g.capPct) parts.push('灵力上限 +' + (g.capPct * gk).toFixed(1) + '%');
  if (g.powerPct) parts.push('灵力效率 +' + (g.powerPct * gk).toFixed(1) + '%');
  if (g.barsPct) parts.push('灵力恢复 +' + (g.barsPct * gk).toFixed(1) + '%');
  if (g.magicCapPct) parts.push('魔力上限 +' + (g.magicCapPct * gk).toFixed(1) + '%');
  if (g.magicPowerPct) parts.push('魔力效率 +' + (g.magicPowerPct * gk).toFixed(1) + '%');
  if (g.bossAtkPct) parts.push('Boss 攻击 +' + (g.bossAtkPct * gk).toFixed(1) + '%');
  if (g.bossDefPct) parts.push('Boss 防御 +' + (g.bossDefPct * gk).toFixed(1) + '%');
  if (g.dropPct) parts.push('掉落率 +' + (g.dropPct * gk).toFixed(1) + '%');
  if (g.nguSpeedPct) parts.push('NGU 速度 +' + (g.nguSpeedPct * gk).toFixed(1) + '%');
  if (g.expPct) parts.push('EXP 获取 +' + (g.expPct * gk).toFixed(1) + '%');
  if (g.bloodPct) parts.push('红雾产出 +' + (g.bloodPct * gk).toFixed(1) + '%');
  if (g.hpRegenPct) parts.push('冒险生命回复 +' + (g.hpRegenPct * gk).toFixed(1) + '%');
  if (g.sakuraSeedPct) parts.push('西行妖种子 +' + (g.sakuraSeedPct * gk).toFixed(1) + '%');
  if (g.moneyPct) parts.push('赛钱倍率 +' + (g.moneyPct * gk).toFixed(1) + '%');
  if (g.watchPct) parts.push('怀表流速 +' + (g.watchPct * gk).toFixed(1) + '%');
  if (g.faithCapPct) parts.push('信仰上限 +' + (g.faithCapPct * gk).toFixed(1) + '%');
  if (g.faithPowerPct) parts.push('信仰效率 +' + (g.faithPowerPct * gk).toFixed(1) + '%');
  if (g.faithBarsPct) parts.push('信仰恢复 +' + (g.faithBarsPct * gk).toFixed(1) + '%');
  if (g.wishPct) parts.push('奇迹速度 +' + (g.wishPct * gk).toFixed(1) + '%');
  if (g.hackPct) parts.push('微调速度 +' + (g.hackPct * gk).toFixed(1) + '%');

  if (parts.length) html += '<div class="tt-attr">' + parts.join('　') + '</div>';

  /* 透视镜：底部对比当前穿戴 */
  if (wornItem && qolInspectUnlocked()){
    var wdef2 = ITEM_MAP[wornItem.id];
    var wl = wornItem.level | 0;
    function cmpRow(label, diff){
      var cls = diff > 0 ? 'up' : (diff < 0 ? 'down' : 'flat');
      var sign = diff > 0 ? '+' : '';
      return '<div class="tt-cmp-row"><span>' + label + '</span>' +
             '<b class="' + cls + '">' + sign + fmt(diff) + '</b></div>';
    }
    html += '<div class="tt-cmp">' +
              '<div class="tt-cmp-head">对比已穿戴：' + wdef2.name + ' Lv.' + wl + '</div>' +
              cmpRow('力量', dPower === null ? 0 : dPower) +
              cmpRow('韧性', dTough === null ? 0 : dTough) +
            '</div>';
  }

  html += '<div class="tt-desc">' + def.desc + '</div>';
  return html;
}

function showTooltip(ev, pos){
  var item = itemAt(pos);
  if (!item){ hideTooltip(); return; }

  var node = ensureTooltip();
  var key = pos.where + ':' + pos.key + ':' + item.id + ':' + item.level + ':' +
            itemBoostP(item) + '/' + itemBoostT(item);
  if (key !== tooltipKey){
    tooltipKey = key;
    node.innerHTML = tooltipHtml(item, pos);
  }
  node.hidden = false;
  moveTooltip(ev);
}

/** 给装备槽 / 背包容器挂上拖拽与双击（悬停由全局提示系统统一处理） */
function bindItemContainer(host){
  if (!host) return;

  host.addEventListener('dragstart', onDragStart);
  host.addEventListener('dragover', onDragOver);
  host.addEventListener('dragleave', onDragLeave);
  host.addEventListener('drop', onDrop);
  host.addEventListener('dragend', endDrag);
  host.addEventListener('dblclick', onItemDblClick);
  host.addEventListener('dragover', function(){ hideTooltip(); });
}

/* =========================================================
   全局悬停提示系统（Universal Hover Tooltips）
   元素只需带 data-tip=键名，内容由 tipHtmlFor 现场生成
   ========================================================= */
var tipState = { el:null, key:'', html:'', at:0 };

var TIP_NAV = {
  training:  { desc:'把灵力注入六项修行，稳定抬高总攻击 / 总防御。', joke:'修行是这游戏最诚实的地方：投多少，产多少。' },
  incursion: { desc:'挑战 ' + BOSS_COUNT + ' 关异变 Boss，拿 EXP 与异变倍率。', joke:'打得过叫解决异变，打不过叫异变解决了你。' },
  ngu:       { desc:'永久挂机强化，重生也不会清空等级。', joke:'这游戏叫 NGU，不是因为缩写好听。' },
  blood:     { desc:'把魔力熬成红雾，换本轮的爆发与永久属性。', joke:'帕秋莉坚称那只是红茶，颜色是滤镜调的。' },
  adventure: { desc:'在幻想乡各处刷怪捡装备，反哺主线数值。', joke:'冒险的本质是捡垃圾，捡得够多就叫毕业。' },
  money:     { desc:'咲夜怀表把时间换成赛钱，博丽赛钱箱把赛钱换成永久收益。', joke:'灵梦终于找到了一种不用扫地也能收到钱的方法。' },
  inventory: { desc:function(){ return '管理 ' + equipSlotDefs().length + ' 个装备槽与 ' + bagSize() + ' / ' + bagSizeCap() + ' 格背包：合并、穿戴、丢弃。'; }, joke:'背包格数要靠买，就像工资永远不够花。' },
  settings:  { desc:'存档、导入导出与硬重置。', joke:'在这里点重置的人，通常五分钟后又会回来。' }
};

var TIP_SET_BONUS = {
  shrine: '全满激活：灵力上限 +20% · 一次性 10 EXP',
  ice:    '全满激活：冒险全属性 +20% · 一次性 25 EXP',
  red:    '全满激活：Boss 攻防 +30% · 一次性 60 EXP',
  titan:  '全满激活：NGU 速度 +25% · 一次性 100 EXP',
  youmu:  '全满激活：红雾产出 +50% · 冒险全属性 +25% · 一次性 200 EXP',
  meikai: '全满激活：EXP 获取 +25% · 一次性 250 EXP',
  misc:   '全满激活：全局掉率 +20% · 全 NGU 速度 +15% · 一次性 300 EXP',
  sellout:'全满激活：红雾产出 +30%（红色之心升满 Lv.100 触发）',
  zhu:    '全满奖励：一次性 150 EXP',
  eien:   '全满奖励：一次性 250 EXP',
  eternity:'全满激活：赛钱产出 +50% · EXP 获取 +25% · 一次性 400 EXP',
  misc2:  '全满激活：全局掉率 +15% · 全 NGU 速度 +10% · 一次性 300 EXP',
  pit:    '全满不额外加成：这张存单本身就是奖励',
  kappa:  '全满奖励：一次性 300 EXP',
  moriya: '全满奖励：一次性 500 EXP',
  suwako: '全满激活：Boss 攻防 +35% · 信仰效率 +40% · 隙间微调速度 +25% · 一次性 600 EXP',
  misc3:  '全满激活：EXP 获取 +25% · 信仰恢复 +30% · 奇迹速度 +20% · 一次性 500 EXP',
  jigoku: '全满激活：掉落率 +12% · 冒险生命回复 +20% · 一次性 350 EXP',
  chireiden:'全满激活：EXP 获取 +15% · NGU 速度 +12% · 一次性 450 EXP',
  misc4:  '全满激活「地底核能红利」：全攻防 ×2.5 · 奇迹与微调速度 ×1.5 · EXP +25% · 一次性 800 EXP',
  koishi: '全满激活：Boss 攻防 +40% · NGU 速度 +30% · 掉落率 +20% · 一次性 900 EXP'
};

function tipLine(label, value){
  return '<div class="tt-line"><span>' + label + '</span><b>' + value + '</b></div>';
}
function tipHeader(name, sub){
  return '<div class="tt-name">' + name + '</div>' +
         (sub ? '<div class="tt-set">' + sub + '</div>' : '');
}
function tipNote(text){
  return '<div class="tt-note">' + text + '</div>';
}
function tipPct(v){
  return (v >= 0 ? '+' : '') + (Math.round(v * 10) / 10) + '%';
}
function tipSec(sec){
  if (!isFinite(sec) || sec <= 0) return '—';
  if (sec < 60) return sec.toFixed(1) + ' 秒';
  if (sec < 3600) return Math.floor(sec / 60) + ' 分 ' + Math.round(sec % 60) + ' 秒';
  return (sec / 3600).toFixed(1) + ' 小时';
}

/* ---------- 左栏：资源与核心数值 ---------- */
function tipEnergy(){
  var e = gameState.energy;
  var eq = equipBonus();
  var cap = energyCapEff();
  var pow = energyPowerEff();
  var bars = energyBarsEff();
  var regen = bars * pow;

  var h = tipHeader('灵力', '闲置 ' + fmt(e.idle) + ' / 总量 ' + fmt(e.current));
  h += tipLine('基础上限', fmt(e.cap));
  h += tipLine('装备上限加成', tipPct(eq.capPct));
  h += tipLine('实际上限', fmt(cap));
  h += tipLine('基础效率', '×' + e.power.toFixed(2));
  h += tipLine('装备效率加成', tipPct(eq.powerPct));
  h += tipLine('每秒恢复', fmtRate(bars * pow) + ' / 秒');
  h += tipLine('从 0 回满', regen > 0 ? tipSec(cap / regen) : '—');
  h += tipNote('上限和恢复都吃装备词条，换一身衣服，灵力也跟着换气。');
  return h;
}

function tipMagic(){
  if (!magicUnlocked()){
    return tipHeader('魔力', '未解锁') +
           tipLine('解锁条件', '历史击败第 ' + MAGIC_UNLOCK_STAGE + ' 关「帕秋莉」') +
           tipNote('她说只要你打得过她，就分你一点红茶。');
  }
  var m = gameState.magic;
  var eq = equipBonus();
  var cap = magicCapEff();
  var pow = magicPowerEff();
  var regen = m.bars * pow;

  var h = tipHeader('魔力', '闲置 ' + fmt(m.idle) + ' / 总量 ' + fmt(m.current));
  h += tipLine('基础上限', fmt(m.cap));
  h += tipLine('装备上限加成', tipPct(eq.magicCapPct));
  h += tipLine('实际上限', fmt(cap));
  h += tipLine('基础效率', '×' + m.power.toFixed(2));
  h += tipLine('装备效率加成', tipPct(eq.magicPowerPct));
  h += tipLine('每秒恢复', fmtRate(regen) + ' / 秒');
  h += tipLine('从 0 回满', regen > 0 ? tipSec(cap / regen) : '—');
  h += tipNote('魔力喂红雾仪式与魔力 NGU，不参与基础修行分配。');
  return h;
}

function tipAtk(){
  var t = getTotals();
  var eq = equipBonus();
  var ngu = nguEffects();
  var num = getNumberMult();
  var eqMul = 1 + eq.mainAtkPct / 100;
  var nguMul = 1 + ngu.atkPct / 100;

  var h = tipHeader('总攻击', '当前 ' + fmt(t.atk));
  h += tipLine('基础修行', fmt(t.rawAtk));
  h += tipLine('异变倍率', '×' + fmtMult(num));
  h += tipLine('装备主线加成', '×' + eqMul.toFixed(2) + '（' + tipPct(eq.mainAtkPct) + '）');
  h += tipLine('NGU 符卡增幅', '×' + nguMul.toFixed(2) + '（' + tipPct(ngu.atkPct) + '）');
  h += tipNote(fmt(t.rawAtk) + ' × ' + fmtMult(num) + ' × ' + eqMul.toFixed(2) +
               ' × ' + nguMul.toFixed(2) + ' = ' + fmt(t.atk));
  return h;
}

function tipDef(){
  var t = getTotals();
  var eq = equipBonus();
  var ngu = nguEffects();
  var num = getNumberMult();
  var eqMul = 1 + eq.mainDefPct / 100;
  var nguMul = 1 + ngu.atkPct / 100;

  var h = tipHeader('总防御', '当前 ' + fmt(t.def));
  h += tipLine('基础修行', fmt(t.rawDef));
  h += tipLine('异变倍率', '×' + fmtMult(num));
  h += tipLine('装备主线加成', '×' + eqMul.toFixed(2) + '（' + tipPct(eq.mainDefPct) + '）');
  h += tipLine('NGU 符卡增幅', '×' + nguMul.toFixed(2) + '（' + tipPct(ngu.atkPct) + '）');
  h += tipNote(fmt(t.rawDef) + ' × ' + fmtMult(num) + ' × ' + eqMul.toFixed(2) +
               ' × ' + nguMul.toFixed(2) + ' = ' + fmt(t.def));
  return h;
}

function tipNumberStat(){
  var base = gameState.rebirth.number || 1;
  var bm = (gameState.blood && gameState.blood.numberMult) || 1;
  var total = getNumberMult();

  var h = tipHeader('异变倍率 Number', '当前 ×' + fmtMult(total));
  h += tipLine('轮回基础', '×' + fmtMult(base));
  h += tipLine('血月增幅', '×' + fmtMult(bm));
  h += tipLine('虚数之果', '×' + fmtMult((gameState.sakura && gameState.sakura.voidMult) || 1));
  h += tipLine('总倍率', '×' + fmtMult(total));
  h += tipNote('数字越大，快乐越大。');
  return h;
}

function tipRebirthBtn(){
  if (!gameState.incursion.rebirthUnlocked){
    return tipHeader('异变轮回（重生）', '未解锁') +
           tipLine('解锁条件', '历史击败第 5 关') +
           tipNote('先把红美铃叫醒，她会顺手帮你开门。');
  }

  var reb = gameState.rebirth;
  var mult = rebirthMult();
  var tf = rebirthTimeFactor(rebirthMinutes());

  var h = tipHeader('异变轮回（重生）', '本轮 ' + mmss(reb.elapsed));
  h += tipLine('本轮最高击败', gameState.incursion.bestStageThisRebirth + ' / ' + BOSS_COUNT);
  h += tipLine('时间系数', tf.toFixed(3));
  h += tipLine('预计新 Number', '×' + fmtMult(reb.number * mult));
  h += tipLine('增长倍数', '×' + fmtMult(mult));
  h += tipNote(mult > 1.0001 ? '点一下，清空这一轮，换一个更大的数字。'
                             : '增长不足 ×1.00，先去推图或挂久一点。');
  return h;
}

function tipShopBtn(){
  return tipHeader('花费经验', '持有 ' + fmt(gameState.exp.current) + ' EXP') +
         tipLine('当前 EXP', fmt(gameState.exp.current)) +
         tipNote('永久强化灵力、魔力与冒险四维，轮回也不会清空。');
}

function tipTitanRow(idx){
  var def = TITANS[idx];
  if (!def) return '';

  var h = tipHeader((idx + 1) + ' 号泰坦 · ' + def.name, def.title);
  if (!zoneUnlocked(def.zone)){
    h += tipLine('解锁条件', '历史击败第 ' + ZONES[def.zone].unlockStage + ' 关');
    return h + tipNote('它甚至还没听说你要来。');
  }

  var st = titanState(def);
  var stt = adventureStats();
  var ok = titanAutoUnlocked(def);

  h += tipLine('刷新状态', st.cooldown > 0 ? '冷却 ' + mmss(st.cooldown) : '可以挑战');
  if (def.forms && def.forms.length){
    var nf = titanForm(def);
    h += tipLine('下一次现身', nf ? (nf.name + ' · ' + nf.kind) : '—');
    h += tipLine('形态轮换', def.forms.map(function(x){ return x.name; }).join(' → ') + '（第 ' +
                 (((st.kills | 0) % def.forms.length) + 1) + ' 轮）');
  }
  h += tipLine('累计击杀', fmt(st.kills));
  h += tipLine('自动退治门槛', def.autoKills + ' 杀 · 力量 ' + fmt(def.autoPower) + ' · 韧性 ' + fmt(def.autoTough));
  h += tipLine('当前力量', fmt(stt.power) + (stt.power >= def.autoPower ? '（达标）' : '（未达标）'));
  h += tipLine('当前韧性', fmt(stt.toughness) + (stt.toughness >= def.autoTough ? '（达标）' : '（未达标）'));
  h += tipNote(ok ? '条件已满足，可以在冒险页勾选自动退治。' : '去穿装备、升 NGU，把这两个数字顶上去。');
  return h;
}

/* ---------- 导航 / 快捷条 ---------- */
function tipNav(id){
  var item = null;
  for (var i = 0; i < NAV_ITEMS.length; i++){
    if (NAV_ITEMS[i].id === id) item = NAV_ITEMS[i];
  }
  if (!item) return '';

  var info = TIP_NAV[id] || { desc:'', joke:'' };
  var locked = isNavLocked(id);
  var desc = (typeof info.desc === 'function') ? info.desc() : info.desc;

  var h = tipHeader(item.label, locked ? '未解锁' : '已开放');
  if (desc) h += '<div class="tt-desc">' + desc + '</div>';
  if (locked && item.hint) h += tipLine('解锁条件', item.hint);
  if (info.joke) h += tipNote('「' + info.joke + '」');
  return h;
}

function presetPreview(preset){
  var pool = quickPool();
  var v;
  if (preset === 'max') v = Math.floor(pool.cap);
  else if (preset === 'half') v = Math.floor(pool.cap / 2);
  else if (preset === 'quarter') v = Math.floor(pool.cap / 4);
  else if (preset === 'spareHalf') v = Math.floor(pool.idle / 2);
  else v = 1;
  if (!isFinite(v) || v < 1) v = 1;
  return v;
}

function tipPreset(preset){
  var labels = { max:'上限', half:'1/2', quarter:'1/4', spareHalf:'空余 1/2' };
  var pool = quickPool();

  var h = tipHeader('快捷分配 · ' + (labels[preset] || preset), pool.name ? ('按' + pool.name + '计算') : '按灵力计算');
  h += tipLine('当前上限', fmt(pool.cap));
  h += tipLine('当前闲置', fmt(pool.idle));
  h += tipLine('点击后填入', String(presetPreview(preset)));
  h += tipNote('点一下输入框就会变成这个数，之后的 +/- 都按它来。');
  return h;
}

function tipReclaimEnergy(){
  var n = calcUsed();
  return tipHeader('全部回收', '灵力') +
         tipLine('当前已分配', fmt(n)) +
         tipLine('将回收', fmt(n)) +
         tipNote('只回收灵力，修行进度与等级都保留。');
}

function tipReclaimMagic(){
  var n = calcMagicUsed();
  return tipHeader('回收魔力', '魔力') +
         tipLine('当前已分配', fmt(n)) +
         tipNote('红雾仪式的进度保留，只把魔力抽回来。');
}

/** 快捷条「回收信仰」：奇迹研究池 + 隙间微调里的分配一起抽回 */
function tipReclaimFaith(){
  if (!faithUnlocked()){
    return tipHeader('回收信仰', '未解锁') +
           tipLine('解锁条件', '历史击败第 ' + FAITH_UNLOCK_STAGE + ' 关') +
           tipNote('解锁后才能分配信仰，也就不存在回收。');
  }
  var pool = gameState.wish ? (gameState.wish.fAlloc || 0) : 0;
  var hack = 0;
  if (gameState.hack && gameState.hack.alloc){
    for (var k in gameState.hack.alloc) hack += gameState.hack.alloc[k] || 0;
  }
  return tipHeader('回收信仰', '闲置 ' + fmt(gameState.faith.idle)) +
         tipLine('奇迹研究池', fmt(pool) + ' 点') +
         tipLine('隙间微调', fmt(hack) + ' 点') +
         tipLine('将全部回收', fmt(pool + hack) + ' 点') +
         tipNote('只清空分配，奇迹与微调的等级、进度都保留。');
}

/* ---------- 修行 / NGU / 红雾仪式 ---------- */
function tipTrainRow(id){
  var def = TRAINING_DEFS[id];
  if (!def) return '';

  var t = gameState.training[id];
  var unlocked = isUnlocked(id);
  var h = tipHeader(def.name, '基础修行 · Lv.' + t.level);

  if (!unlocked){
    var req = def.requires;
    h += tipLine('解锁条件', TRAINING_DEFS[req.id].name + ' Lv.' + req.level);
    h += tipLine('当前', 'Lv.' + gameState.training[req.id].level);
    return h + tipNote('把上一阶练到 ' + req.level + ' 级，它就会自己醒过来。');
  }

  var cost = levelCost(id);
  var mul = 1 + nguEffects().trainPct / 100;
  var perSec = t.alloc * energyPowerEff() * mul;
  var sec = perSec > 0 ? cost / perSec : Infinity;

  h += tipLine('单级所需进度', fmt(cost));
  h += tipLine('已分配灵力', fmt(t.alloc));
  h += tipLine('每秒进度', fmtRate(perSec) + ' / 秒');
  h += tipLine('升级耗时', perSec > 0 ? tipSec(sec) + ' / 级' : '未分配灵力');
  h += tipLine('当前总加成', '+' + fmt(t.level * def.perLevel) + (def.kind === 'atk' ? ' 攻击' : ' 防御'));
  h += tipLine('能耗系数', Math.round((t.capReduction || 1) * 100) + '%');
  h += tipNote('分配越多越快，但灵力是和大家共用的。');
  return h;
}

function tipNguRow(id){
  var def = null;
  var isMagic = false;

  for (var i = 0; i < NGU_DEFS.length; i++){
    if (NGU_DEFS[i].id === id) def = NGU_DEFS[i];
  }
  if (!def){
    for (var j = 0; j < NGU_MAGIC_DEFS.length; j++){
      if (NGU_MAGIC_DEFS[j].id === id){ def = NGU_MAGIC_DEFS[j]; isMagic = true; }
    }
  }
  if (!def) return '';

  var t = isMagic ? gameState.nguMagic[id] : gameState.ngu[id];
  var cost = isMagic ? nguMagicCost(id) : nguCost(id);
  var power = isMagic ? magicPowerEff() : energyPowerEff();
  var perSec = t.alloc * power * (1 + nguSpeedBonus());
  var sec = perSec > 0 ? cost / perSec : Infinity;

  var tier = nguSoftTier(t.level);
  var tierLabel = tier === 2 ? '[二阶软上限]' : (tier === 1 ? '[一阶软上限]' : '');

  var cur = nguBonusOfDef(def, t.level) * 100;
  var next = nguBonusOfDef(def, t.level + 1) * 100;
  var delta = next - cur;
  var sign = (def.mode === 'cd') ? '-' : '+';

  var h = tipHeader(def.name,
    (isMagic ? '魔力 NGU' : '永久 NGU') + ' · Lv.' + t.level + (tierLabel ? ' ' + tierLabel : ''));

  h += tipLine('单级所需进度', fmt(cost));
  h += tipLine(isMagic ? '已分配魔力' : '已分配灵力', fmt(t.alloc));
  h += tipLine('每秒进度', fmtRate(perSec) + ' / 秒');
  h += tipLine('升级耗时', perSec > 0 ? tipSec(sec) + ' / 级' : (isMagic ? '未分配魔力' : '未分配灵力'));

  h += tipLine('当前 ' + t.level + ' 级收益', sign + (Math.round(cur * 10) / 10).toFixed(1) + '%');
  h += tipLine('下一级增量', sign + (Math.round(delta * 1000) / 1000).toFixed(3) + '%');
  h += tipLine('说明', def.short || '');

  if (tier === 2){
    h += tipNote('已超过 1000 级二阶软上限：继续升级仍有效，但每级增量按 0.40 次方继续衰减。');
  } else if (tier === 1){
    h += tipNote('已超过 100 级一阶软上限：继续升级仍有效但边际收益递减，建议均衡分配。');
  }
  h += tipNote('重生只回收分配的资源，这里的等级永远不归零。');
  return h;
}

function tipBloodRow(id){
  var def = ritualDef(id);
  if (!def) return '';

  var t = gameState.blood.rituals[id];
  var unlocked = ritualUnlocked(id);
  var h = tipHeader(def.name, '红雾仪式 · Lv.' + t.level);

  if (!unlocked){
    h += tipLine('解锁条件', '累计红雾 ' + fmt(def.reqBlood));
    h += tipLine('当前累计', fmt(gameState.blood.ever));
    return h + tipNote('先去熬点红茶，仪式自然会开。');
  }

  var cost = ritualCost(id);
  var perSec = t.alloc * magicPowerEff();
  var sec = perSec > 0 ? cost / perSec : Infinity;
  var each = def.yield * bloodYieldMul();

  h += tipLine('单次所需进度', fmt(cost));
  h += tipLine('已分配魔力', fmt(t.alloc));
  h += tipLine('每秒进度', fmtRate(perSec) + ' / 秒');
  h += tipLine('完成一次', perSec > 0 ? tipSec(sec) + '（+' + fmt(each) + ' 红雾）' : '未分配魔力');
  h += tipLine('预估产速', perSec > 0 ? fmtRate(each / sec) + ' 红雾 / 秒' : '—');
  h += tipNote('红雾是本轮的爆发货币，重生会清空存量。');
  return h;
}

function tipCapBtn(el){
  var row = el.closest('.trow');
  if (!row) return '';

  var id = row.dataset.id;
  var isNgu = row.classList.contains('ngu');
  var isMagicNgu = row.classList.contains('nguMagic');
  var isBlood = row.classList.contains('blood');
  var cost, secRate, cur, name;

  if (isMagicNgu){
    cost = nguMagicCost(id);
    secRate = magicNguSecRate();
    cur = gameState.nguMagic[id].alloc;
    name = '魔力 NGU';
  } else if (isNgu){
    cost = nguCost(id);
    secRate = nguSecRate();
    cur = gameState.ngu[id].alloc;
    name = 'NGU';
  } else if (isBlood){
    cost = ritualCost(id);
    secRate = ritualSecRate();
    cur = gameState.blood.rituals[id].alloc;
    name = '红雾仪式';
  } else {
    cost = levelCost(id);
    secRate = trainSecRate();
    cur = gameState.training[id].alloc;
    name = '基础修行';
  }

  /* 与按钮共用同一个 tickNeed()，浮窗与点击结果一定一致 */
  var need = tickNeed(cost, secRate);

  var h = tipHeader('上限', name + ' · 单 tick 满速');
  h += tipLine('当前单级成本', fmt(cost));
  h += tipLine('单点产出', fmtRate(secRate) + ' / 秒');
  h += tipLine('每个 tick', TICK_SEC + ' 秒升 1 级');
  h += tipLine('所需总量', fmt(need));
  if (need > cur) h += tipLine('还差', fmt(need - cur));
  else h += tipLine('状态', '已满速');
  h += tipNote('只补差额，不会多投一点。');
  if (isNgu || isMagicNgu || isBlood){
    h += tipNote('这一条的成本随等级增长，满速只对应当前等级，升级后要再拉一次。');
  }
  return h;
}

/* ---------- 冒险 / 图鉴 / 物品 ---------- */
function tipSkill(id){
  var sk = null;
  for (var i = 0; i < ADV_SKILLS.length; i++){
    if (ADV_SKILLS[i].id === id) sk = ADV_SKILLS[i];
  }
  if (!sk) return '';

  var st = adventureStats();
  var m = gameState.adventure.monster;
  var a = gameState.adventure;

  var h = tipHeader(sk.name, sk.desc);
  h += tipLine('冷却', sk.cd + ' 秒');

  if (sk.kind === 'dmg'){
    var tough = m ? m.toughness : 0;
    var avg = Math.max(1, Math.floor(st.power - tough * 0.5));
    h += tipLine('倍率', '×' + sk.mult.toFixed(1));
    h += tipLine('预估伤害', '≈ ' + fmt(Math.floor(avg * sk.mult)));
    h += tipNote(m ? '对当前目标「' + m.name + '」的估算，实际有 ±15% 浮动。' : '当前没有目标，数值按空韧性估算。');
  } else if (sk.kind === 'guard'){
    h += tipLine('效果', '3 秒内受到伤害减半');
    h += tipLine('剩余冷却', (a.cd[id] || 0) > 0 ? mmss(a.cd[id]) : '就绪');
    h += tipNote('挡不住数值差距，但能多撑两刀。');
  } else {
    h += tipLine('回复量', '≈ ' + fmt(Math.floor(st.maxHp * 0.15 * advHpRegenMul())) + ' / ' + fmt(st.maxHp));
    h += tipLine('剩余冷却', (a.cd[id] || 0) > 0 ? mmss(a.cd[id]) : '就绪');
    h += tipNote('血线低于 60% 时挂机模式会自动喝。');
  }
  return h;
}

function tipSetRow(key){
  var set = EQUIP_SETS[key];
  if (!set) return '';

  var active = !!gameState.setBonus[key];
  var h = tipHeader(set.name, active ? '已集齐 · 永久激活' : '图鉴进度');

  for (var i = 0; i < set.items.length; i++){
    var it = set.items[i];
    var lv = gameState.collection[it.id] || 0;
    h += tipLine(it.name, 'Lv.' + lv + ' / 100');
  }
  if (TIP_SET_BONUS[key]) h += tipNote(TIP_SET_BONUS[key]);
  return h;
}

function tipStone(st){
  var tierDef = stoneTierDef(st.tier);
  var typeName = st.type === 'tough' ? '韧性灵石' : '力量灵石';

  var h = tipHeader(stoneLabel(st) + '　' + typeName, tierDef.name);
  h += tipLine('基础强化值', '+' + tierDef.base);
  h += tipLine('灵石共鸣加成', '+' + nguMagicEffects().boostPct.toFixed(1) + '%');
  h += tipLine('实际强化值', '+' + stoneValue(st));
  h += tipLine('强化方向', st.type === 'tough' ? '韧性' : '力量');
  h += tipLine('持有数量', '×' + stoneCount(st) + ' 颗（每次注入消耗 1 颗）');
  if (tierDef.desc) h += tipNote(tierDef.desc);
  h += tipNote('拖到任意装备上注入；上限为该装备当前属性值，灌满即翻倍。');
  return h;
}

function tipItemEl(el){
  var pos = cellPos(el);
  if (!pos) return '';
  var item = itemAt(pos);
  if (!item) return '';
  if (isStone(item)) return tipStone(item);
  return tooltipHtml(item, pos);
}

/* ---------- 分发 ---------- */
function tipHtmlFor(key, el){
  try {
    switch (key){
      case 'energy': return tipEnergy();
      case 'magic': return tipMagic();
      case 'faith': return tipFaith();
      case 'atk': return tipAtk();
      case 'def': return tipDef();
      case 'number': return tipNumberStat();
      case 'rebirth-btn': return tipRebirthBtn();
      case 'shop-btn': return tipShopBtn();
      case 'titan': return tipTitanRow(parseInt(el.dataset.tipIdx, 10) || 0);
      case 'nav': return tipNav(el.dataset.tipKey);
      case 'preset': return tipPreset(el.dataset.preset);
      case 'reclaim-energy': return tipReclaimEnergy();
      case 'reclaim-magic': return tipReclaimMagic();
      case 'reclaim-faith': return tipReclaimFaith();
      case 'train-row': return tipTrainRow(el.dataset.id);
      case 'ngu-row': return tipNguRow(el.dataset.id);
      case 'blood-row': return tipBloodRow(el.dataset.id);
      case 'cap-btn': return tipCapBtn(el);
      case 'skill': return tipSkill(el.dataset.skill);
      case 'set': return tipSetRow(el.dataset.tipSet);
      case 'item': return tipItemEl(el);
      case 'sakura-card': return tipSakuraCard(el);
      case 'sakura-eat': return tipSakuraEat(el);
      case 'sakura-seed': return tipSakuraSeed(el);
      case 'sakura-up': return tipSakuraUp(el);
      default: return '';
    }
  } catch (e){
    return '';
  }
}

var TIP_REFRESH_MS = 250;
var tipPointer = { x:0, y:0 };

/** 触屏 / 窄屏：禁用跟随指针的浮窗，避免点完按钮后浮窗残留挡视线 */
function isTouchUI(){
  try {
    if (window.matchMedia){
      if (window.matchMedia('(hover: none)').matches) return true;
      if (window.matchMedia('(pointer: coarse)').matches) return true;
    }
  } catch (e){ /* 忽略 */ }
  return window.innerWidth <= 860;
}

/** 悬停期间定时刷新内容（鼠标不动也能看到实时数值） */
function tickTooltip(){
  if (isTouchUI()){ hideTooltip(); return; }
  if (!tooltipNode || tooltipNode.hidden || !tipState.el || dragSrc) return;
  if (!document.body.contains(tipState.el)){ hideTooltip(); return; }
  if (Date.now() - tipState.at < TIP_REFRESH_MS) return;

  var html = tipHtmlFor(tipState.key, tipState.el);
  tipState.at = Date.now();

  if (!html){ hideTooltip(); return; }
  if (html !== tipState.html){
    tipState.html = html;
    tooltipNode.innerHTML = html;
    moveTooltip(tipPointer);
  }
}

function onDocMouseMove(ev){
  if (isTouchUI()){ hideTooltip(); return; }
  if (dragSrc){ hideTooltip(); return; }

  tipPointer.x = ev.clientX || 0;
  tipPointer.y = ev.clientY || 0;

  var el = (ev.target && ev.target.closest) ? ev.target.closest('[data-tip]') : null;
  if (!el){ hideTooltip(); return; }

  var key = el.getAttribute('data-tip');
  var now = Date.now();

  if (tipState.el !== el || tipState.key !== key || now - tipState.at > TIP_REFRESH_MS){
    var html = tipHtmlFor(key, el);
    tipState.el = el;
    tipState.key = key;
    tipState.at = now;

    if (!html){ hideTooltip(); return; }

    if (html !== tipState.html){
      tipState.html = html;
      ensureTooltip().innerHTML = html;
    }
  }

  var node = ensureTooltip();
  node.hidden = false;
  moveTooltip(ev);
}

/** 绑定静态元素 + 全局监听 */
function initTooltips(){
  var energyBar = document.querySelector('.resbar.energy');
  if (energyBar) energyBar.setAttribute('data-tip', 'energy');

  var magicBar = E('magic-bar');
  if (magicBar) magicBar.setAttribute('data-tip', 'magic');

  var atkNode = E('l-atk');
  if (atkNode && atkNode.closest('.stat')) atkNode.closest('.stat').setAttribute('data-tip', 'atk');

  var defNode = E('l-def');
  if (defNode && defNode.closest('.stat')) defNode.closest('.stat').setAttribute('data-tip', 'def');

  var numNode = E('l-num');
  if (numNode && numNode.closest('.stat')) numNode.closest('.stat').setAttribute('data-tip', 'number');

  var rbBtn = E('btn-open-rebirth');
  if (rbBtn) rbBtn.setAttribute('data-tip', 'rebirth-btn');

  var shopBtn = E('btn-open-shop');
  if (shopBtn) shopBtn.setAttribute('data-tip', 'shop-btn');

  for (var i = 0; i < TITANS.length; i++){
    var tnode = E('titan-status-' + (i + 1));
    if (tnode){
      tnode.setAttribute('data-tip', 'titan');
      tnode.setAttribute('data-tip-idx', String(i));
    }
  }

  var presets = document.querySelectorAll('[data-preset]');
  for (var p = 0; p < presets.length; p++) presets[p].setAttribute('data-tip', 'preset');

  var recEnergy = E('btn-reclaim-quick');
  if (recEnergy) recEnergy.setAttribute('data-tip', 'reclaim-energy');

  var recMagic = E('btn-reclaim-magic');
  if (recMagic) recMagic.setAttribute('data-tip', 'reclaim-magic');

  document.addEventListener('mousemove', onDocMouseMove);
  document.addEventListener('mouseleave', hideTooltip);
  window.addEventListener('blur', hideTooltip);

  /* 触屏设备直接收起浮窗（详情改看物品栏右侧面板） */
  if (isTouchUI()) hideTooltip();
}
/* =========================================================
   QoL：三套换装预设（Gear Loadouts）
   ========================================================= */
function loadoutShape(it){
  if (!it) return null;
  return {
    id: it.id,
    level: it.level | 0,
    boostPower: itemBoostP(it),
    boostToughness: itemBoostT(it)
  };
}

function sameShape(it, shape){
  if (!it || !shape) return false;
  return it.id === shape.id &&
         (it.level | 0) === (shape.level | 0) &&
         itemBoostP(it) === shape.boostPower &&
         itemBoostT(it) === shape.boostToughness;
}

/** 在背包里找一件与预设快照匹配的装备：先精确匹配，再退而求同 id 最高级 */
function findLoadoutItem(shape){
  var inv = gameState.inventory;
  var fallback = null;

  for (var i = 0; i < bagSize(); i++){
    var it = inv.bag[i];
    if (!it || isStone(it) || it.id !== shape.id) continue;
    if (sameShape(it, shape)) return { key: i, item: it };
    if (!fallback || (it.level | 0) > (fallback.item.level | 0)) fallback = { key: i, item: it };
  }
  return fallback;
}

function saveLoadout(idx){
  if (idx < 0 || idx > 2) return;
  var eq = gameState.inventory.equipped;
  var snap = { head:null, body:null, weapon:null, trinket:null, trinket2:null, trinket3:null };
  var any = false;

  for (var i = 0; i < EQUIP_SLOT_IDS.length; i++){
    var slot = EQUIP_SLOT_IDS[i];
    snap[slot] = loadoutShape(eq[slot]);
    if (snap[slot]) any = true;
  }

  if (!any){
    toast('身上没穿装备，先穿点什么再存方案');
    return;
  }

  gameState.inventory.loadouts[idx] = snap;
  toast('方案' + (idx + 1) + ' 已记录当前穿戴');
  invSigCache = '';
  updateUI();
}

function equipLoadout(idx){
  if (idx < 0 || idx > 2) return;

  var inv = gameState.inventory;
  var snap = inv.loadouts[idx];
  if (!snap){ toast('方案' + (idx + 1) + ' 还没存过，先点旁边的「存」'); return; }

  var missing = [];
  var changed = 0;
  var trinketIds = trinketSlotIds();

  for (var si = 0; si < EQUIP_SLOT_IDS.length; si++){
    var slot = EQUIP_SLOT_IDS[si];
    var want = snap[slot];
    if (!want) continue;

    /* 未解锁的饰品槽直接跳过 */
    if (slotBase(slot) === 'trinket' && trinketIds.indexOf(slot) < 0) continue;

    var worn = inv.equipped[slot];
    if (sameShape(worn, want)) continue;          // 已经是这件

    var found = findLoadoutItem(want);
    if (!found){
      /* 方案只是把两件已穿戴的物品互换槽位（多饰品槽常见）：直接对调，不必去背包找 */
      var swapSlot = null;
      for (var sj = 0; sj < EQUIP_SLOT_IDS.length; sj++){
        var s2 = EQUIP_SLOT_IDS[sj];
        if (s2 === slot || slotBase(s2) !== slotBase(slot)) continue;
        var cand = inv.equipped[s2];
        if (cand && cand.id === want.id && (cand.level | 0) === (want.level | 0)){ swapSlot = s2; break; }
      }
      if (swapSlot){
        var other = inv.equipped[swapSlot];
        inv.equipped[slot] = other;
        inv.equipped[swapSlot] = worn || null;
        trackCollection(other);
        changed++;
        continue;
      }
      missing.push(ITEM_MAP[want.id] ? ITEM_MAP[want.id].name : want.id);
      continue;                                    // 找不到就跳过，绝不动已穿戴的
    }

    /* 同名饰品不允许戴两件（含已穿戴的其它槽） */
    if (slotBase(slot) === 'trinket' && trinketConflictSlot(found.item.id, slot)){
      missing.push(ITEM_MAP[want.id] ? ITEM_MAP[want.id].name : want.id);
      continue;
    }

    inv.bag[found.key] = null;                     // 先腾出格子
    inv.equipped[slot] = found.item;               // 换上新装备
    if (worn) inv.bag[found.key] = worn;           // 旧装备回填到刚腾出的格子
    trackCollection(found.item);
    changed++;
  }

  inv.selected = null;
  invSigCache = '';

  if (missing.length){
    toast('缺少 ' + missing.join('、') + '，已跳过');
  } else if (changed > 0){
    toast('已换装到方案' + (idx + 1));
  } else {
    toast('当前穿的就是方案' + (idx + 1));
  }
  updateUI();
}

/** 预设栏：按钮上标出是否已存 */
var loadoutSig = '';

function updateLoadoutBar(){
  var host = E('loadout-bar');
  if (!host) return;

  var los = gameState.inventory.loadouts || [null, null, null];
  var names = gameState.inventory.loadoutNames || ['方案 1', '方案 2', '方案 3'];
  var sig = '';
  for (var s = 0; s < 3; s++) sig += (los[s] ? '1' : '0') + (names[s] || '') + '|';
  if (sig === loadoutSig) return;
  loadoutSig = sig;

  var html = '';
  for (var i = 0; i < 3; i++){
    var has = !!los[i];
    var name = names[i] || ('方案 ' + (i + 1));
    html += '<span class="lo-item' + (has ? ' has' : '') + '">' +
              '<button class="btn btn-mini btn-lo" data-loadout="' + i + '"' +
                ' title="' + (has ? '穿上这套配装' : '还没存过，先点「存」') + '">' +
                escapeHtml(name) + '</button>' +
              '<button class="btn btn-mini btn-lo-rename" data-loadout-name="' + i + '" title="改名">✎</button>' +
              '<button class="btn btn-mini btn-lo-save" data-loadout-save="' + i + '" title="记录当前穿戴到这套">存</button>' +
            '</span>';
  }
  host.innerHTML = html;
}

/* =========================================================
   QoL：基础修行【全项拉满】
   ========================================================= */
/** 全项拉满：先裁剪所有超额分配，再依次补到单 tick 满速 */
function fillAllTraining(){
  var secRate = trainSecRate();
  var clipped = 0;
  var filled = 0;
  var short = 0;
  var i;

  /* 1) 先把所有已解锁项的多余分配退回闲置池 */
  for (i = 0; i < ALL_IDS.length; i++){
    var cid = ALL_IDS[i];
    if (!isUnlocked(cid)) continue;
    var ct = gameState.training[cid];
    var cneed = tickNeed(levelCost(cid), secRate);
    if (ct.alloc > cneed){
      clipped += ct.alloc - cneed;
      ct.alloc = cneed;
    }
  }
  refreshIdle();

  /* 2) 再依次补足不足的部分 */
  if (gameState.trainSync){
    /* 攻防同步：按 (atk1+def1) → (atk2+def2) 成对拉满，先对齐再均分，避免「攻满防零」 */
    for (var tier = 0; tier < ATK_IDS.length; tier++){
      var ida = ATK_IDS[tier];
      var idd = DEF_IDS[tier];
      var ua = isUnlocked(ida);
      var ud = isUnlocked(idd);
      if (!ua && !ud) continue;

      var ta = gameState.training[ida];
      var td = gameState.training[idd];
      var na = ua ? tickNeed(levelCost(ida), secRate) : 0;
      var nd = ud ? tickNeed(levelCost(idd), secRate) : 0;

      if (ua && ud){
        if (ta.alloc >= na && td.alloc >= nd) continue;

        var idle1 = Math.floor(gameState.energy.idle);
        if (idle1 < 1){ short++; continue; }

        /* ① 先补平两侧的差 */
        var gap = Math.abs(ta.alloc - td.alloc);
        if (gap > 0){
          var lag = (ta.alloc < td.alloc) ? ta : td;
          var leadNeed = (lag === ta) ? na : nd;
          var fix = Math.min(gap, idle1, Math.max(0, leadNeed - lag.alloc));
          lag.alloc += fix;
          idle1 -= fix;
        }

        /* ② 剩余额度两边均分，多出的 1 点给落后的一边 */
        var da = Math.max(0, na - ta.alloc);
        var dd = Math.max(0, nd - td.alloc);
        if (idle1 > 0 && (da > 0 || dd > 0)){
          var half = Math.floor(idle1 / 2);
          var ga = Math.min(da, half);
          var gd = Math.min(dd, idle1 - ga);
          var rest = idle1 - ga - gd;
          if (rest > 0){ var eA = Math.min(da - ga, rest); ga += eA; rest -= eA; }
          if (rest > 0){ var eD = Math.min(dd - gd, rest); gd += eD; }
          ta.alloc += ga;
          td.alloc += gd;
          if (ga > 0 || gd > 0) filled++;
        }

        refreshIdle();
        if (ta.alloc < na || td.alloc < nd) short++;
      } else {
        /* 只有一侧解锁：照常单独补 */
        var one = ua ? ta : td;
        var oneNeed = ua ? na : nd;
        if (one.alloc >= oneNeed) continue;

        var idle2 = Math.floor(gameState.energy.idle);
        if (idle2 < 1){ short++; continue; }

        one.alloc += Math.min(oneNeed - one.alloc, idle2);
        refreshIdle();
        filled++;
        if (one.alloc < oneNeed) short++;
      }
    }
  } else {
    for (i = 0; i < ALL_IDS.length; i++){
      var id = ALL_IDS[i];
      if (!isUnlocked(id)) continue;

      var t = gameState.training[id];
      var need = tickNeed(levelCost(id), secRate);
      if (t.alloc >= need) continue;

      var idle = Math.floor(gameState.energy.idle);
      if (idle < 1){ short++; continue; }

      t.alloc += Math.min(need - t.alloc, idle);
      refreshIdle();
      filled++;
      if (t.alloc < need) short++;
    }
  }

  refreshIdle();
  updateUI();

  var head = clipped > 0 ? ('已裁剪 ' + fmt(clipped) + ' 点，') : '';
  if (filled === 0 && short === 0){
    toast(head ? (head + '其余已全部满速') : '所有已解锁修行都已满速');
  } else if (short > 0){
    toast(head + '拉满 ' + filled + ' 项，' + short + ' 项灵力不足');
  } else {
    toast(head + '已把 ' + filled + ' 项修行拉满');
  }
}

/* =========================================================
   QoL：经验商店购买倍率（×1 / ×10 / MAX / 自定义数量）
   ========================================================= */
var shopMultMode = 1;   // 1 / 10 / 'max' / 'custom'

/** 兼容旧调用：按倍率换算一次购买数量 */
function shopBuyCount(item, baseCount){
  var left = shopRemaining(item);
  if (shopMultMode === 'max') return Math.min(left, shopMaxAffordable(item));
  if (shopMultMode === 'custom') return Math.max(1, Math.min(left, gameState.ui.shopQty | 0));
  var mul = (shopMultMode === 10) ? 10 : 1;
  return Math.max(1, Math.min(left, Math.floor(baseCount * mul)));
}

function markShopMult(){
  var btns = document.querySelectorAll('[data-shop-mult]');
  for (var i = 0; i < btns.length; i++){
    var v = btns[i].dataset.shopMult;
    var on = (v === 'max') ? (shopMultMode === 'max')
           : (v === 'custom') ? (shopMultMode === 'custom')
           : (shopMultMode === 10 ? v === '10' : (shopMultMode === 1 && v === '1'));
    btns[i].classList.toggle('on', on);
  }

  var box = E('shop-qty');
  if (box && shopMultMode === 'custom' && String(gameState.ui.shopQty) !== box.value){
    box.value = String(Math.max(1, gameState.ui.shopQty | 0));
  }

  var hint = E('shop-mult-hint');
  if (hint){
    if (shopMultMode === 'max') hint.textContent = '按当前 EXP 一次买到上限';
    else if (shopMultMode === 'custom') hint.textContent = '每次点击购买 ' + Math.max(1, gameState.ui.shopQty | 0) + ' 次';
    else hint.textContent = '每次点击购买 ×' + shopMultMode;
  }
}

function setShopMult(v){
  if (v === 'max') shopMultMode = 'max';
  else if (v === 'custom'){
    var box = E('shop-qty');
    var n = box ? Math.floor(parseFloat(box.value)) : gameState.ui.shopQty;
    if (!isFinite(n) || n < 1) n = Math.max(1, gameState.ui.shopQty | 0);
    gameState.ui.shopQty = Math.min(1e12, Math.max(1, n));
    shopMultMode = 'custom';
  }
  else shopMultMode = (String(v) === '10') ? 10 : 1;
  markShopMult();
  updateShopView();
}

/* =========================================================
   成就与生涯统计
   ========================================================= */

/** 成就永久加成（每个成就：EXP +1.5% / 掉率 +1.0%） */
function achCount(){
  var a = gameState.achievements || {};
  var n = 0;
  for (var k in a){ if (a[k]) n++; }
  return n;
}

function achBonus(){
  var n = achCount();
  return {
    count: n,
    total: ACHIEVEMENTS.length,
    expPct: n * ACH_BONUS.expPct,
    dropPct: n * ACH_BONUS.dropPct
  };
}

function achUnlocked(id){
  return !!(gameState.achievements && gameState.achievements[id]);
}

/* ---------- 达成条件 ---------- */
var ACH_CHECKS = {
  first_blood: function(){ return gameState.incursion.bestStageEver >= 1; },
  adventure_on: function(){ return !!gameState.adventure.unlocked; },
  first_rebirth: function(){ return (gameState.rebirth.count | 0) >= 1; },

  ngu10: function(){
    for (var i = 0; i < NGU_DEFS.length; i++){
      if ((gameState.ngu[NGU_DEFS[i].id].level | 0) >= 10) return true;
    }
    return false;
  },
  magic_on: function(){ return magicUnlocked(); },
  first_pill: function(){ return (gameState.stats.totalPills | 0) >= 1; },

  stage10: function(){ return gameState.incursion.bestStageEver >= 28; },
  stage20: function(){ return gameState.incursion.bestStageEver >= 50; },
  titan1: function(){ return (titanState(TITANS[0]).kills | 0) >= 1; },
  time_machine: function(){ return (moneyState().speedLv | 0) >= 1; },
  money_pit5: function(){ return (moneyState().pitBestTier | 0) >= 5; },
  titan3: function(){ return TITANS[2] ? ((titanState(TITANS[2]).kills | 0) >= 2) : false; },
  stage75: function(){ return gameState.incursion.bestStageEver >= 75; },
  faith_on: function(){ return faithUnlocked(); },
  first_wish: function(){
    for (var wi = 0; wi < WISH_DEFS.length; wi++) if (wishLv(WISH_DEFS[wi].id) >= 1) return true;
    return false;
  },
  hack_ms: function(){
    for (var hi = 0; hi < HACK_DEFS.length; hi++) if (hackLv(HACK_DEFS[hi].id) >= 5) return true;
    return false;
  },
  titan4: function(){ return TITANS[3] ? ((titanState(TITANS[3]).kills | 0) >= 1) : false; },
  stage100: function(){ return gameState.incursion.bestStageEver >= 100; },

  lv100: function(){
    var inv = gameState.inventory;
    for (var s in inv.equipped){
      var it = inv.equipped[s];
      if (it && !isStone(it) && (it.level | 0) >= EQUIP_MAX_LEVEL) return true;
    }
    for (var i = 0; i < bagSize(); i++){
      var b = inv.bag[i];
      if (b && !isStone(b) && (b.level | 0) >= EQUIP_MAX_LEVEL) return true;
    }
    return false;
  },
  graduated: function(){
    var inv = gameState.inventory;
    for (var s in inv.equipped){
      if (graduated(inv.equipped[s])) return true;
    }
    for (var i = 0; i < bagSize(); i++){
      if (graduated(inv.bag[i])) return true;
    }
    return false;
  },

  ice_full: function(){ return !!gameState.setBonus.ice; },

  fruit5: function(){ return (gameState.stats.totalFruitsHarvested | 0) >= 5; },
  fruit_tier5: function(){
    for (var key in gameState.sakura.fruits){
      if ((gameState.sakura.fruits[key].maxTier | 0) >= 5) return true;
    }
    return false;
  },

  titan2: function(){ return TITANS[1] ? (titanState(TITANS[1]).kills | 0) >= 1 : false; },
  autokill: function(){
    for (var i = 0; i < TITANS.length; i++){
      if (titanState(TITANS[i]).autoKill) return true;
    }
    return false;
  },
  rebirth10: function(){ return (gameState.rebirth.count | 0) >= 10; },
  atk100m: function(){ return getTotals().atk >= 100000000; }
};

/** 检查所有成就；silent=true 时不弹提示（读旧档补发用） */
function checkAchievements(silent){
  if (!gameState.achievements) gameState.achievements = {};

  var newly = [];
  for (var i = 0; i < ACHIEVEMENTS.length; i++){
    var def = ACHIEVEMENTS[i];
    if (achUnlocked(def.id)) continue;

    var fn = ACH_CHECKS[def.id];
    var ok = false;
    try { ok = fn ? !!fn() : false; } catch (e){ ok = false; }
    if (!ok) continue;

    gameState.achievements[def.id] = Date.now();
    newly.push(def);
  }

  if (newly.length === 0) return 0;

  if (!silent){
    for (var j = 0; j < newly.length; j++) achToast(newly[j].name);
    if (gameState.ui.view === 'achievements') achSig = '';
    updateUI();
  }
  return newly.length;
}

/* ---------- 右上角成就提示条 ---------- */
function achToast(name){
  var host = E('ach-toasts');
  if (!host){
    host = document.createElement('div');
    host.id = 'ach-toasts';
    host.className = 'ach-toasts';
    document.body.appendChild(host);
  }

  var node = document.createElement('div');
  node.className = 'ach-toast';
  node.innerHTML = '<b>达成成就</b>：' + name;
  host.appendChild(node);

  /* 下一帧加 show，触发淡入过渡 */
  requestAnimationFrame(function(){ node.classList.add('show'); });

  setTimeout(function(){
    node.classList.remove('show');
    setTimeout(function(){
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 500);
  }, 3500);
}

/* ---------- 统计格式化 ---------- */
function durHMS(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  var h = Math.floor(sec / 3600);
  var m = Math.floor((sec % 3600) / 60);
  var s = sec % 60;
  return h + 'h ' + m + 'm ' + s + 's';
}

/** 全局乘区明细（只读展示，不改任何公式） */
function multRows(){
  var eq = equipBonus();
  var ngu = nguEffects();
  var mngu = nguMagicEffects();
  var ach = achBonus();
  var cb = challengeBonus();
  var sb = gameState.setBonus;
  var sakura = gameState.sakura.luckPct || 0;
  var bloodDrop = gameState.blood.dropBonus || 0;
  var setNgu = (sb.titan ? 25 : 0) + (sb.misc ? MISC_SET_NGU : 0) + (sb.misc2 ? 10 : 0);
  var perkNgu = bloodPerkEffects().nguSpeedPct || 0;

  /* 守矢奇迹 / 隙间微调：一律折算成等效百分比，各占一列 */
  var wAtkPct   = (wishAtkMul() - 1) * 100;
  var wAdvPct   = (wishAdvMul() - 1) * 100;
  var wFaithPct = (wishFaithMul() - 1) * 100;
  var wNguPct   = wishNguPct();
  var hAtkPct   = (hackMul('h_atk') - 1) * 100;
  var hAdvPct   = (hackMul('h_adv') - 1) * 100;
  var hExpPct   = (hackMul('h_exp') - 1) * 100;
  var hNguPct   = (hackMul('h_ngu') - 1) * 100;
  var hMoneyPct = (hackMul('h_money') - 1) * 100;
  var hWishPct  = (hackMul('h_wish') - 1) * 100;
  var badgeWishPct  = selloutHas('moriya_badge') ? 20 : 0;
  var suwakoWishPct = sb.suwako ? 25 : 0;      // misc3 的 +20% 已计入装备词条
  var advSetPct     = (sb.ice ? 20 : 0) + (sb.youmu ? 25 : 0);

  function row(label, parts, factor, note){
    var sum = 0;
    for (var i = 0; i < parts.length; i++) sum += parts[i];
    return { label: label, parts: parts, sum: sum, factor: factor, note: note || '' };
  }

  return [
    row('主线攻击',
      [eq.mainAtkPct, 0, ngu.atkPct, 0, 0, 0, cb.mainAtkPct, wAtkPct, hAtkPct, wealthAtkPct()],
      (1 + (ngu.atkPct || 0) / 100) * (1 + ((eq.mainAtkPct || 0) + cb.mainAtkPct) / 100) *
        wishAtkMul() * hackMul('h_atk') * (1 + wealthAtkPct() / 100),
      '装备 / 挑战与 NGU 相乘，再乘神德加护、攻防篡改与土豪加成'),

    row('主线防御',
      [eq.mainDefPct, 0, ngu.atkPct, 0, 0, 0, cb.mainDefPct, wAtkPct, hAtkPct, wealthDefPct()],
      (1 + (ngu.atkPct || 0) / 100) * (1 + ((eq.mainDefPct || 0) + cb.mainDefPct) / 100) *
        wishAtkMul() * hackMul('h_atk') * (1 + wealthDefPct() / 100),
      '装备 / 挑战与 NGU 相乘，再乘神德加护、攻防篡改与土豪加成'),

    row('灵力上限',
      [eq.capPct, sb.shrine ? 20 : 0, 0, 0, 0, 0, cb.capPct, 0, 0],
      1 + ((eq.capPct || 0) + (sb.shrine ? 20 : 0) + cb.capPct) / 100,
      cb.cirnoLock ? '琪露诺挑战中：上限锁死 99' : ''),

    row('魔力上限',
      [eq.magicCapPct, 0, 0, 0, 0, 0, cb.magicCapPct, 0, 0],
      1 + ((eq.magicCapPct || 0) + cb.magicCapPct) / 100,
      cb.cirnoLock ? '琪露诺挑战中：上限锁死 99' : ''),

    row('冒险掉率',
      [eq.dropPct, (sb.misc ? MISC_SET_DROP : 0) + (sb.misc2 ? 15 : 0), ngu.luckPct, ach.dropPct, sakura, bloodDrop, 0, 0, 0],
      (1 + (ngu.luckPct || 0) / 100) *
        (1 + ((eq.dropPct || 0) + (sb.misc ? MISC_SET_DROP : 0) + (sb.misc2 ? 15 : 0)) / 100) * selloutDropMul()
        + (ach.dropPct + sakura + bloodDrop) / 100,
      '与地图基础掉率相乘后封顶 100%；含奇物志与圈钱小店贪婪之心'),

    row('EXP 获取',
      [eq.expPct, sb.meikai ? 25 : 0, mngu.expPct, ach.expPct, 0, bloodPerkEffects().expPct, cb.expPct, 0, hExpPct],
      (1 + ((eq.expPct || 0) + (sb.meikai ? 25 : 0) + (mngu.expPct || 0) + ach.expPct +
        bloodPerkEffects().expPct + cb.expPct) / 100) *
        selloutExpMul() * hackMul('h_exp'),
      '含圈钱小店速成笔记与经验萃取'),

    row('NGU 速度',
      [eq.nguSpeedPct, setNgu, 0, 0, 0, perkNgu, cb.nguSpeedPct, wNguPct, hNguPct],
      1 + (eq.nguSpeedPct + setNgu + perkNgu + cb.nguSpeedPct + wNguPct + hNguPct) / 100,
      '乘到 NGU / 魔力 NGU 的进度速度上，全部相加'),

    row('冒险力量 / 韧性',
      [0, advSetPct, ngu.advPct, 0, 0, 0, 0, wAdvPct, hAdvPct],
      (1 + (ngu.advPct || 0) / 100) * (sb.ice ? 1.2 : 1) * (sb.youmu ? 1.25 : 1) *
        wishAdvMul() * hackMul('h_adv'),
      '冰之妖精与幽幽子套装为相乘而非相加'),

    row('冒险生命回复',
      [eq.hpRegenPct, 0, 0, 0, 0, 0, 0, 0, 0],
      1 + (eq.hpRegenPct || 0) / 100,
      '自然回复与「灵力回复」技能共享'),

    row('西行妖种子',
      [eq.sakuraSeedPct, 0, 0, 0, 0, 0, 0, 0, 0],
      1 + (eq.sakuraSeedPct || 0) / 100,
      '食用附赠与转种子都吃这条'),

    row('赛钱产出',
      [eq.moneyPct, 0, 0, 0, 0, 0, 0, 0, hMoneyPct],
      (1 + (eq.moneyPct || 0) / 100) * hackMul('h_money'),
      '永夜蓬莱藏品的 +50% 已计入装备列；怀表流速与倍率另算'),

    row('信仰效率',
      [eq.faithPowerPct, 0, 0, 0, 0, 0, 0, wFaithPct, 0],
      (1 + (eq.faithPowerPct || 0) / 100) * wishFaithMul(),
      '信仰每秒恢复 = 效率 × 恢复；奇物志与土著套已计入装备列，赞助徽章只加上限与恢复'),

    row('奇迹研发速度',
      [eq.wishPct, suwakoWishPct, 0, 0, 0, 0, 0, badgeWishPct, hWishPct],
      wishSpeedMul(),
      '三池同时投入额外 ×1.5；风神奇物志的 +20% 已计入装备列'),

    row('隙间微调速度',
      [eq.hackPct, 0, 0, 0, 0, 0, 0, 0, 0],
      hackSpeedMul(),
      '微调每秒进度 = 信仰效率 × 本条（土著套 +25% 已计入装备列）'),
  ];
}

/* ---------- 界面 ---------- */
var achTab = 'list';
var achCheckAt = 0;
var achSig = '';
var ACH_REFS = null;

function switchAchTab(mode){
  achTab = (mode === 'stats') ? 'stats' : 'list';

  var tabs = document.querySelectorAll('.ach-tab');
  for (var i = 0; i < tabs.length; i++){
    tabs[i].classList.toggle('on', tabs[i].dataset.achTab === achTab);
  }
  var list = E('ach-list-panel');
  if (list) list.hidden = (achTab !== 'list');
  var stats = E('ach-stats-panel');
  if (stats) stats.hidden = (achTab !== 'stats');
}

function buildAchievementsUI(){
  var host = E('ach-grid');
  if (!host) return;

  var html = '';
  for (var i = 0; i < ACHIEVEMENTS.length; i++){
    var d = ACHIEVEMENTS[i];
    html += '<div class="ach-card" data-ach="' + d.id + '">' +
              '<div class="ach-head"><b class="ach-name">' + d.name + '</b>' +
                '<span class="ach-flag"></span></div>' +
              '<div class="ach-cond">' + d.cond + '</div>' +
              '<div class="ach-flavor">「' + d.flavor + '」</div>' +
            '</div>';
  }
  host.innerHTML = html;

  achSig = '';
}

function updateAchievementsView(){
  var ab = achBonus();

  setText(E('ach-count'), ab.count + ' / ' + ab.total);
  setText(E('ach-bonus'), '+' + ab.expPct.toFixed(1) + '% EXP · +' + ab.dropPct.toFixed(1) + '% 掉率');

  /* 成就卡片状态 */
  var sig = String(ab.count) + '|';
  var cards = document.querySelectorAll('#ach-grid .ach-card');
  for (var i = 0; i < cards.length; i++){
    var id = cards[i].dataset.ach;
    var on = achUnlocked(id);
    cards[i].classList.toggle('on', on);
    sig += on ? '1' : '0';
  }

  if (sig !== achSig){
    achSig = sig;
    renderAchStats();
  }
}

var STAT_REFS = {};

/** 杂项统计的行定义：标签 + 取值函数（顺序即展示顺序） */
function statsRowDefs(){
  var inc = gameState.incursion;
  var st = gameState.stats || {};
  var mo = moneyState();

  var titanSum = 0;
  for (var ti = 0; ti < TITANS.length; ti++) titanSum += (titanState(TITANS[ti]).kills | 0);

  var bossKills = 0;
  for (var bk in inc.killsEver){ if (inc.killsEver[bk]) bossKills++; }

  var figDone = 0, figTotal = 0, figSum = 0;
  for (var sk in EQUIP_SETS){
    var items = EQUIP_SETS[sk].items || [];
    for (var si = 0; si < items.length; si++){
      figTotal++;
      var flv = gameState.collection[items[si].id] | 0;
      figSum += flv;
      if (flv >= EQUIP_MAX_LEVEL) figDone++;
    }
  }

  var chDone = 0;
  for (var cid in gameState.challenge.done) chDone += (gameState.challenge.done[cid] | 0);

  var apBought = 0;
  for (var bid in gameState.sellout.bought) apBought += (gameState.sellout.bought[bid] | 0);

  return [
    { k:'play',    label:'累计游玩时长',       val:function(){ return durHMS(st.totalPlaySeconds); } },
    { k:'cycle',   label:'本次重生时长',       val:function(){ return mmss(gameState.rebirth.elapsed); } },
    { k:'best',    label:'历史最高关卡',       val:function(){ return inc.bestStageEver + ' / ' + BOSS_COUNT; } },
    { k:'rebirth', label:'异变轮回次数',       val:function(){ return fmt(gameState.rebirth.count); } },
    { k:'boss',    label:'历史击败 Boss 总数', val:function(){ return bossKills + ' / ' + BOSS_COUNT; } },
    { k:'monster', label:'冒险击杀数',         val:function(){ return fmt(st.totalMonstersKilled || 0); } },
    { k:'titan',   label:'泰坦击杀总数',       val:function(){ return fmt(titanSum); } },
    { k:'expGet',  label:'累计获得 EXP',       val:function(){ return fmt(gameState.exp.total); } },
    { k:'expSpend',label:'累计花费 EXP',       val:function(){ return fmt(st.totalExpSpent || 0); } },
    { k:'money',   label:'当前赛钱',           val:function(){ return fmt(moneyState().current); } },
    { k:'pit',     label:'赛钱箱投币次数',     val:function(){ return fmt(mo.pitThrows) + ' 次 · 最高 ' + mo.pitBestTier + ' 档'; } },
    { k:'ap',      label:'当前 AP / 已购特权', val:function(){ return fmt(apNow()) + ' AP · ' + apBought + ' 项'; } },
    { k:'codex',   label:'装备图鉴（Lv.100）', val:function(){ return figDone + ' / ' + figTotal; } },
    { k:'codexPct',label:'图鉴总进度',         val:function(){ return (figTotal > 0 ? (figSum / (figTotal * EQUIP_MAX_LEVEL) * 100).toFixed(1) : '0.0') + '%'; } },
    { k:'chal',    label:'已完成挑战次数',     val:function(){ return String(chDone); } },
    { k:'fruit',   label:'果实收获次数',       val:function(){ return fmt(st.totalFruitsHarvested || 0); } },
    { k:'wish',    label:'守矢奇迹总等级',     val:function(){ return String(wishLevelSum()); } },
    { k:'hack',    label:'隙间微调总等级',     val:function(){ return String(hackLevelSum()); } },
    { k:'seeds',   label:'樱之种子存量',       val:function(){ return fmt(gameState.sakura.seeds); } },
    { k:'ach',     label:'已解锁成就',         val:function(){ return achCount() + ' / ' + ACHIEVEMENTS.length; } }
  ];
}

/** 只刷新数值，不动 DOM 结构 */
function refreshStatsValues(){
  var defs = statsRowDefs();
  for (var i = 0; i < defs.length; i++){
    var node = STAT_REFS[defs[i].k];
    if (node) setText(node, defs[i].val());
  }
}

function renderAchStats(){
  var box = E('ach-stats-grid');
  if (box){
    var defs = statsRowDefs();
    var html = '';
    for (var i = 0; i < defs.length; i++){
      html += '<div class="stat-cell"><span>' + defs[i].label + '</span>' +
                '<b data-stat="' + defs[i].k + '">' + defs[i].val() + '</b></div>';
    }
    box.innerHTML = html;

    STAT_REFS = {};
    var nodes = box.querySelectorAll('[data-stat]');
    for (var j = 0; j < nodes.length; j++) STAT_REFS[nodes[j].dataset.stat] = nodes[j];
  }

  var table = E('ach-mult-table');
  if (table){
    var list = multRows();
    var head = '<div class="mt-row mt-head">' +
                 '<span class="mt-name">乘区</span>' +
                 '<span>装备</span><span>套装</span><span>NGU</span>' +
                 '<span>成就</span><span>西行妖</span><span>红雾</span><span>挑战</span>' +
                 '<span>奇迹</span><span>微调</span><span>特殊</span>' +
                 '<span class="mt-total">最终</span>' +
               '</div>';

    var body = '';
    for (var r = 0; r < list.length; r++){
      var row = list[r];
      var cells = '';
      for (var p = 0; p < 10; p++){
        var v = row.parts[p];
        if (typeof v !== 'number' || !isFinite(v)) v = 0;
        var cls = v > 0.05 ? 'up' : (v < -0.05 ? 'down' : '');
        cells += '<span class="' + cls + '">' + (Math.abs(v) < 0.05 ? '—' : '+' + (Math.round(v * 10) / 10) + '%') + '</span>';
      }
      body += '<div class="mt-row">' +
                '<span class="mt-name">' + row.label + '</span>' + cells +
                '<span class="mt-total">×' + fmtMult(row.factor) + '</span>' +
              '</div>';
    }

    table.innerHTML = head + body;

    var note = E('ach-mult-note');
    if (note){
      note.innerHTML = '各来源百分比相加后换算倍率；主线攻防 / 掉率 / 冒险四维中的相乘关系，以及「奇迹 / 微调」两列的乘法加成，表格「最终」列都已按实际公式算好。' +
        '奇迹列 = 守矢奇迹折算的等效百分比（神德加护 ×1.15 / 级、祈愿增幅每级 +20% 等）；微调列 = 隙间微调当前总倍率减 1。';
    }
  }
}

/* =========================================================
   东方挑战模式（Challenges）
   ========================================================= */
function challengeById(id){
  for (var i = 0; i < CHALLENGES.length; i++){
    if (CHALLENGES[i].id === id) return CHALLENGES[i];
  }
  return null;
}

function challengeRuns(id){
  var d = gameState.challenge && gameState.challenge.done;
  return d ? (d[id] | 0) : 0;
}

function challengeActiveChallenge(){
  return (gameState.challenge && gameState.challenge.active) || null;
}

function challengeUnlocked(){
  return gameState.incursion.bestStageEver >= CHAL_UNLOCK_STAGE;
}

/** 挑战目标关卡（按已完成次数递增） */
function challengeTargetOf(def){
  var runs = challengeRuns(def.id);
  var idx = Math.min(runs, def.targets.length - 1);
  return def.targets[idx];
}

/** 挑战提供的永久加成 + 当前生效的限制 */
function challengeBonus(){
  var out = {
    runs: 0,
    mainAtkPct: 0, mainDefPct: 0,
    capPct: 0, magicCapPct: 0, nguSpeedPct: 0,
    titanCdPct: 0, expPct: 0,
    trainCostMul: 1,
    gearDisabled: false,
    cirnoLock: false,
    nguDisabled: false,
    bloodDisabled: false
  };
  if (!gameState.challenge) return out;

  var g = challengeRuns('noGear');
  var c = challengeRuns('cirno');
  var b = challengeRuns('noBlood');
  out.runs = g + c + b;

  out.mainAtkPct = g * 25;
  out.mainDefPct = g * 25;
  out.capPct = c * 15;
  out.magicCapPct = c * 15;
  out.nguSpeedPct = c * 15;
  out.titanCdPct = Math.min(60, b * 10);
  out.expPct = b * 15;
  out.trainCostMul = Math.pow(0.9, g);

  var act = gameState.challenge.active;
  if (act){
    if (act.id === 'noGear') out.gearDisabled = true;
    if (act.id === 'cirno'){ out.cirnoLock = true; out.nguDisabled = true; }
    if (act.id === 'noBlood') out.bloodDisabled = true;
  }
  return out;
}

/* ---------- 发起 / 完成 / 放弃 ---------- */

/** 挑战起手：等价于一次特殊重生（不动 Number 以外的战果） */
function resetRunForChallenge(){
  var inc = gameState.incursion;
  var i;

  for (i = 0; i < ALL_IDS.length; i++){
    var t = gameState.training[ALL_IDS[i]];
    t.level = 0;
    t.progress = 0;
    t.alloc = 0;
  }
  /* NGU 只回收分配，保留当前这一级的进度（攒到 99% 开挑战不该白丢） */
  for (var nk in gameState.ngu){
    gameState.ngu[nk].alloc = 0;
  }
  for (var mk in gameState.nguMagic){
    gameState.nguMagic[mk].alloc = 0;
  }

  gameState.magic.current = 0;
  for (var bk in gameState.blood.rituals){
    gameState.blood.rituals[bk].level = 0;
    gameState.blood.rituals[bk].progress = 0;
    gameState.blood.rituals[bk].alloc = 0;
  }
  gameState.blood.total = 0;
  gameState.blood.numberMult = 1;
  gameState.blood.dropBonus = 0;

  /* 怀表等级与赛钱一并归零（挑战结束会还原整轮状态） */
  var msC = moneyState();
  msC.current = 0;
  msC.speedLv = 0; msC.speedProg = 0; msC.speedAlloc = 0;
  msC.multLv = 0; msC.multProg = 0; msC.multAlloc = 0;

  gameState.faith.current = 0;
  if (gameState.wish){ gameState.wish.eAlloc = 0; gameState.wish.mAlloc = 0; gameState.wish.fAlloc = 0; }
  if (gameState.hack){ for (var hkC in gameState.hack.alloc) gameState.hack.alloc[hkC] = 0; }
  gameState.sakura.voidMult = 1;

  inc.stage = 1;
  inc.bestStageThisRebirth = 0;
  inc.killsThisRebirth = {};
  inc.cleared = false;

  var c = gameState.combat;
  c.fighting = false;
  c.auto = false;
  c.atkAcc = 0;
  c.bossStage = 1;
  c.bossHp = bossMaxHp(1);
  c.playerHp = Math.min(c.playerHp, playerMaxHp());
}

function startChallenge(id){
  if (!challengeUnlocked()){ toast('历史击败第 ' + CHAL_UNLOCK_STAGE + ' 关后解锁挑战模式'); return; }
  if (challengeActiveChallenge()){ toast('已在挑战中，先完成或放弃当前挑战'); return; }

  var def = challengeById(id);
  if (!def) return;

  var runs = challengeRuns(id);
  if (runs >= def.runMax){
    toast('「' + def.name + '」已完成全部 ' + def.runMax + ' 次');
    return;
  }

  var target = challengeTargetOf(def);

  gameState.challenge.savedNumber = Math.max(1, gameState.rebirth.number || 1);
  gameState.challenge.active = {
    id: id,
    target: target,
    startedAt: Date.now(),
    runIndex: runs
  };
  gameState.rebirth.number = 1;
  gameState.rebirth.elapsed = 0;

  resetRunForChallenge();
  refreshIdle();
  refreshMagicIdle();
  achCheckAt = 0;

  pushLog('【挑战】' + def.name + ' 开始，目标第 ' + target + ' 关', 'good');
  updateUI();
  saveGame(true);
  toast('挑战开始：' + def.name);
}

function finishChallenge(win){
  var act = challengeActiveChallenge();
  if (!act) return;

  var def = challengeById(act.id);
  var runsBefore = challengeRuns(act.id);
  var runsAfter = runsBefore;

  if (win && def && runsBefore < def.runMax){
    gameState.challenge.done[act.id] = runsBefore + 1;
    runsAfter = runsBefore + 1;
  }

  /* 恢复备份的 Number（取更高值） */
  var keep = Math.max(1, gameState.challenge.savedNumber || 1);
  if ((gameState.rebirth.number || 1) > keep) keep = gameState.rebirth.number;
  gameState.rebirth.number = keep;
  gameState.challenge.active = null;
  gameState.challenge.savedNumber = 1;

  achCheckAt = 0;
  updateUI();
  saveGame(true);

  if (win && def){
    pushLog('【挑战】' + def.name + ' 完成 ' + runsAfter + '/' + def.runMax, 'good');
    showChallengeWin(def, runsAfter);
  } else {
    toast(win ? '挑战已完成上限，Number 已恢复' : '已放弃挑战，Number 已恢复 ×' + fmtMult(keep));
  }
}

function abandonChallenge(){
  if (!challengeActiveChallenge()){ toast('当前没有进行中的挑战'); return; }
  finishChallenge(false);
}

/** 推图击杀后检查挑战目标 */
function challengeCheckProgress(stage){
  var act = challengeActiveChallenge();
  if (!act) return;
  if (stage >= act.target) finishChallenge(true);
}

/** 每 tick：超时判负 + 横幅计时 */
function challengeStep(){
  var act = challengeActiveChallenge();
  if (!act) return;

  var def = challengeById(act.id);
  if (def && def.timeLimit){
    var used = (Date.now() - act.startedAt) / 1000;
    if (used > def.timeLimit){
      toast('超时！「' + def.name + '」挑战失败，Number 已恢复');
      pushLog('【挑战】' + def.name + ' 超时失败', 'bad');
      finishChallenge(false);
    }
  }
}

/* ---------- 界面 ---------- */
function showChallengeWin(def, runsAfter){
  var box = E('challenge-win-body');
  var mask = E('challenge-win-modal');
  if (!box || !mask) return;

  var html = '';
  html += '<div class="off-row"><span>挑战</span><b>' + def.name + '</b></div>';
  html += '<div class="off-row"><span>完成次数</span><b>' + runsAfter + ' / ' + def.runMax + '</b></div>';
  html += '<div class="off-row"><span>永久奖励</span><b>' + def.reward + '</b></div>';
  html += '<div class="off-row"><span>Number</span><b>已恢复 ×' + fmtMult(gameState.rebirth.number) + '</b></div>';
  html += '<div class="off-note">「' + def.flavor + '」</div>';

  box.innerHTML = html;
  mask.hidden = false;
}

function buildChallengeUI(){
  var host = E('ch-list');
  if (!host) return;

  var html = '';
  for (var i = 0; i < CHALLENGES.length; i++){
    var d = CHALLENGES[i];
    var runs = challengeRuns(d.id);
    var done = runs >= d.runMax;
    var target = d.targets[Math.min(runs, d.targets.length - 1)];

    var prog = '';
    for (var s = 0; s < d.runMax; s++){
      prog += '<i class="ch-pip' + (s < runs ? ' on' : '') + '"></i>';
    }

    html += '<div class="ch-row' + (done ? ' done' : '') + '" data-ch="' + d.id + '">' +
              '<div class="ch-head">' +
                '<b class="ch-name">' + d.name + '</b>' +
                '<span class="ch-progress">' + prog + '</span>' +
              '</div>' +
              '<div class="ch-line">限制：' + d.limit + '</div>' +
              '<div class="ch-line">目标：第 <b>' + target + '</b> 关' +
                (d.timeLimit ? ('（限时 ' + Math.round(d.timeLimit / 60) + ' 分钟）') : '') + '</div>' +
              '<div class="ch-line ch-reward">奖励：' + d.reward + '</div>' +
              '<div class="ch-flavor">「' + d.flavor + '」</div>' +
              '<div class="row-actions">' +
                '<button class="btn btn-mini" data-ch-start="' + d.id + '"' + (done ? ' disabled' : '') + '>' +
                  (done ? '已完成 ' + d.runMax + ' 次' : (runs > 0 ? '继续挑战（第 ' + (runs + 1) + ' 次）' : '发起挑战')) +
                '</button>' +
              '</div>' +
            '</div>';
  }
  host.innerHTML = html;
}

function updateChallengeUI(){
  var note = E('ch-note');
  var host = E('ch-list');
  if (!note || !host) return;

  if (!challengeUnlocked()){
    note.textContent = '历史击败第 ' + CHAL_UNLOCK_STAGE + ' 关后解锁。';
    host.hidden = true;
    return;
  }
  host.hidden = false;
  note.textContent = '挑战会临时把 Number 压回 ×1.00 并重置本轮进度，完成后原样奉还（取更高值）。当前已恢复 ×' +
                     fmtMult(gameState.rebirth.number) + '。';

  var act = challengeActiveChallenge();
  var def = act ? challengeById(act.id) : null;

  var rows = host.querySelectorAll('.ch-row');
  for (var i = 0; i < rows.length; i++){
    var id = rows[i].dataset.ch;
    var d = challengeById(id);
    var runs = challengeRuns(id);
    var busy = !!(act && act.id === id);
    var btn = rows[i].querySelector('[data-ch-start]');
    if (!btn) continue;

    if (act){
      btn.disabled = true;
      btn.textContent = busy ? '挑战进行中…' : '请先结束当前挑战';
    } else if (runs >= d.runMax){
      btn.disabled = true;
      btn.textContent = '已完成 ' + d.runMax + ' 次';
    } else {
      btn.disabled = false;
      btn.textContent = runs > 0 ? ('继续挑战（第 ' + (runs + 1) + ' 次）') : '发起挑战';
    }
  }
}

function updateChallengeBanner(){
  var banner = E('challenge-banner');
  if (!banner) return;

  var act = challengeActiveChallenge();
  if (!act){
    banner.hidden = true;
    return;
  }

  var def = challengeById(act.id);
  var used = Math.floor((Date.now() - act.startedAt) / 1000);
  var timeTxt = mmss(used);

  var txt = '【挑战中】' + (def ? def.name : act.id) +
            ' — 目标：击败第 ' + act.target + ' 关' +
            '（已用时 ' + timeTxt + '）';
  if (def && def.timeLimit){
    var left = Math.max(0, def.timeLimit - used);
    txt += ' 剩余 ' + mmss(left);
  }

  banner.hidden = false;
  var node = E('challenge-banner-text');
  if (node) setText(node, txt);
}

/** 装备槽 / 背包格子结构签名：容量或饰品槽变化时重建 */
var invShellSig = '';

function syncInventoryShell(){
  var sig = bagSize() + '|' + trinketSlotCount();
  if (sig === invShellSig) return;
  invShellSig = sig;

  /* 装备槽 */
  var slots = E('equip-slots');
  if (slots){
    slots.innerHTML = '';
    var defs = equipSlotDefs();
    for (var i = 0; i < defs.length; i++){
      var d = document.createElement('div');
      d.className = 'slot';
      d.dataset.slot = defs[i].id;
      d.innerHTML = '<div class="slot-label">' + defs[i].name + '</div>' +
                    '<div class="slot-body" data-f="body"></div>';
      slots.appendChild(d);
    }
    slots.classList.toggle('wide', defs.length > 4);
  }

  /* 背包格子 */
  var bag = E('bag-grid');
  if (bag){
    bag.innerHTML = '';
    var n = bagSize();
    for (var b = 0; b < n; b++){
      var c = document.createElement('div');
      c.className = 'bag-cell';
      c.dataset.index = String(b);
      bag.appendChild(c);
    }
    bag.classList.toggle('full', n >= bagSizeCap());
  }

  /* 容量提示 */
  var cap = E('bag-cap');
  if (cap){
    cap.textContent = '背包 ' + bagSize() + ' / ' + bagSizeCap() + ' 格 · 饰品槽 ' +
                      trinketSlotCount() + ' / ' + TRINKET_MAX;
  }

  /* 标题栏的「装备 N 槽 · 背包 N 格」跟着实际容量走 */
  var headSum = document.querySelector('#view-inventory .block-sum');
  if (headSum){
    headSum.textContent = '装备 ' + equipSlotDefs().length + ' 槽 · 背包 ' + bagSize() + ' 格';
  }
}

function buildInventoryUI(){
  var slots = E('equip-slots');
  if (slots){
    slots.addEventListener('click', function(ev){
      var node = ev.target.closest('.slot');
      if (!node) return;
      var item = gameState.inventory.equipped[node.dataset.slot];
      if (!item){ toast('该槽位为空'); return; }
      gameState.inventory.selected = { where:'equip', key:node.dataset.slot };
      updateUI();
    });
    bindItemContainer(slots);
  }

  var bag = E('bag-grid');
  if (bag){
    bag.addEventListener('click', function(ev){
      var node = ev.target.closest('.bag-cell');
      if (!node) return;
      var idx = parseInt(node.dataset.index, 10);
      if (!gameState.inventory.bag[idx]){
        gameState.inventory.selected = null;
        updateUI();
        return;
      }
      gameState.inventory.selected = { where:'bag', key:idx };
      updateUI();
    });
    bindItemContainer(bag);

    /* 容量条：不动物理布局文件，直接在背包上方插一条提示 */
    if (!E('bag-cap')){
      bag.insertAdjacentHTML('beforebegin', '<div class="bag-cap" id="bag-cap"></div>');
    }
  }

  invShellSig = '';
  syncInventoryShell();
}

/** 装备 / 灵石角标文字与配色键 */
function itemBadge(it){
  if (!it) return '';
  if (isStone(it)) return it.type === 'tough' ? '防石' : '攻石';
  var def = ITEM_MAP[it.id];
  if (!def) return '';
  if (def.slot === 'weapon')  return '武';
  if (def.slot === 'body')    return '防';
  if (def.slot === 'head')    return '头';
  return '饰';
}

function itemBadgeKind(it){
  if (!it) return '';
  if (isStone(it)) return it.type === 'tough' ? 'stone-tough' : 'stone-power';
  var def = ITEM_MAP[it.id];
  if (!def) return '';
  return def.slot || '';
}

/** 统一设置格子的角标 + 三层边框状态 */
function paintCell(node, it){
  if (!node) return;

  if (!it){
    node.removeAttribute('data-badge');
    node.removeAttribute('data-badge-kind');
    node.removeAttribute('data-lock');
    node.removeAttribute('data-unmax');
    node.classList.remove('lvmax', 'grad');
    return;
  }

  /* 锁定标记：右上角小锁 */
  if (it.locked) node.setAttribute('data-lock', '锁');
  else node.removeAttribute('data-lock');
  node.classList.toggle('locked', !!it.locked);

  node.setAttribute('data-badge', itemBadge(it));
  node.setAttribute('data-badge-kind', itemBadgeKind(it));

  /* 图鉴未毕业：右上角蓝色「未满」角标，避免误拆 */
  var seenLv = (!isStone(it) && gameState.collection) ? (gameState.collection[it.id] | 0) : 0;
  if (!isStone(it) && seenLv < EQUIP_MAX_LEVEL) node.setAttribute('data-unmax', '未满');
  else node.removeAttribute('data-unmax');

  var isGrad = !isStone(it) && graduated(it);
  var isLv100 = !isStone(it) && (it.level | 0) >= EQUIP_MAX_LEVEL;

  node.classList.toggle('lvmax', isLv100 && !isGrad);
  node.classList.toggle('grad', isGrad);
}

function renderInventoryCells(){
  var inv = gameState.inventory;
  var sel = inv.selected;

  var slots = E('equip-slots');
  if (slots){
    var nodes = slots.querySelectorAll('.slot');
    for (var i = 0; i < nodes.length; i++){
      var slotId = nodes[i].dataset.slot;
      var item = inv.equipped[slotId];
      var body = nodes[i].querySelector('[data-f="body"]');
      if (body){
        body.innerHTML = item
          ? '<b>' + itemLabel(item) + '</b><span class="cell-lv' + (item.level >= 100 ? ' max' : '') + '">' +
            (graduated(item) ? 'Lv.100' : 'Lv.' + item.level) + '</span>'
          : '<span class="cell-empty">空</span>';
      }
      nodes[i].classList.toggle('sel', !!(sel && sel.where === 'equip' && sel.key === slotId));
      nodes[i].classList.toggle('maxed', !!(item && item.level >= 100));
      paintCell(nodes[i], item);
      if (item) nodes[i].setAttribute('data-tip', 'item');
      else nodes[i].removeAttribute('data-tip');
      if (item) nodes[i].setAttribute('draggable', 'true');
      else nodes[i].removeAttribute('draggable');
    }
  }

  var bag = E('bag-grid');
  if (bag){
    var cells = bag.querySelectorAll('.bag-cell');
    for (var j = 0; j < cells.length; j++){
      var it = inv.bag[j];
      if (it){
        cells[j].innerHTML = '<b>' + itemLabel(it) + '</b><span class="cell-lv' +
          (isStone(it) ? ' stone' : (it.level >= 100 ? ' max' : '')) + '">' +
          (isStone(it) ? '+' + stoneValue(it) : (graduated(it) ? 'Lv.100' : 'Lv.' + it.level)) + '</span>' +
          (isStone(it) && stoneCount(it) > 1 ? ('<span class="stone-n">×' + stoneCount(it) + '</span>') : '');
        cells[j].classList.add('filled');
        cells[j].classList.toggle('stone', isStone(it));
      } else {
        cells[j].innerHTML = '';
        cells[j].classList.remove('filled');
        cells[j].classList.remove('stone');
      }
      cells[j].classList.toggle('sel', !!(sel && sel.where === 'bag' && sel.key === j));
      cells[j].classList.toggle('maxed', !!(it && it.level >= 100));
      paintCell(cells[j], it);
      if (it) cells[j].setAttribute('data-tip', 'item');
      else cells[j].removeAttribute('data-tip');
      if (it) cells[j].setAttribute('draggable', 'true');
      else cells[j].removeAttribute('draggable');
    }
  }

  renderEquipSummary();
}

/** 强化石：生成 4 个部位注入按钮（触屏/鼠标通用） */
function renderBoostSlotButtons(stone){
  var host = E('boost-slot-acts');
  if (!host) return;

  var eq = gameState.inventory.equipped;
  var html = '';

  var defs = equipSlotDefs();
  for (var i = 0; i < defs.length; i++){
    var sl = defs[i];
    var it = eq[sl.id];
    var cap = it ? boostCapOf(it) : null;
    var cur = 0;
    var lim = 0;

    if (it){
      if (stone.type === 'tough'){ cur = itemBoostT(it); lim = cap.toughness; }
      else { cur = itemBoostP(it); lim = cap.power; }
    }

    var full = !!it && cur >= lim;
    var label = it ? (itemLabel(it) + (full ? ' 满' : '')) : '空';

    html += '<button class="btn btn-inject" data-inject-slot="' + sl.id + '"' +
            ((!it || full) ? ' disabled' : '') + '>' + sl.name + '：' + label + '</button>';
  }

  host.innerHTML = html;
}

/** 当前穿戴的全局加成汇总 */
function renderEquipSummary(){
  var host = E('equip-summary');
  if (!host) return;

  var eq = equipBonus();
  var parts = [];

  function add(label, v){
    if (v > 0.05) parts.push(label + ' +' + v.toFixed(1) + '%');
  }

  add('主线攻击', eq.mainAtkPct);
  add('主线防御', eq.mainDefPct);
  add('灵力上限', eq.capPct);
  add('灵力效率', eq.powerPct);
  add('灵力恢复', eq.barsPct);
  add('魔力上限', eq.magicCapPct);
  add('魔力效率', eq.magicPowerPct);
  add('掉率', eq.dropPct + (gameState.setBonus.misc ? MISC_SET_DROP : 0));
  add('NGU 速度', eq.nguSpeedPct + (gameState.setBonus.misc ? MISC_SET_NGU : 0));
  add('EXP 获取', eq.expPct);
  add('Boss 攻防', Math.max(eq.bossAtkPct, eq.bossDefPct));
  add('红雾产出', eq.bloodPct);
  add('冒险生命回复', eq.hpRegenPct);
  add('西行妖种子', eq.sakuraSeedPct);
  add('赛钱倍率', eq.moneyPct);
  add('怀表流速', eq.watchPct);
  add('信仰上限', eq.faithCapPct);
  add('信仰效率', eq.faithPowerPct);
  add('信仰恢复', eq.faithBarsPct);
  add('奇迹速度', eq.wishPct);
  add('微调速度', eq.hackPct);

  host.textContent = parts.length ? ('当前穿戴：' + parts.join(' · ')) : '当前穿戴：无全局加成';
}

function currentSelectedItem(){
  var inv = gameState.inventory;
  var sel = inv.selected;
  if (!sel) return null;
  if (sel.where === 'bag') return inv.bag[sel.key] || null;
  return inv.equipped[sel.key] || null;
}

function renderItemDetail(){
  var inv = gameState.inventory;
  var item = currentSelectedItem();
  var empty = E('detail-empty');
  var body = E('detail-body');

  if (!item){
    if (empty) empty.hidden = false;
    if (body) body.hidden = true;
    var boostNone = E('boost-acts');
    if (boostNone) boostNone.hidden = true;
    return;
  }

  /* 灵石详情 */
  if (isStone(item)){
    if (empty) empty.hidden = true;
    if (body) body.hidden = false;

    var tierDef = stoneTierDef(item.tier);
    var typeName = item.type === 'tough' ? '韧性灵石' : '力量灵石';
    setText(E('d-name'), stoneLabel(item) + '　·　' + typeName);
    setText(E('d-desc'), (tierDef.desc || '强化石') + ' 拖到任意装备上即可注入，或点「一键注入灵石」批量使用。');
    setText(E('d-level'), tierDef.name);
    setText(E('d-power'), item.type === 'power' ? '+' + stoneValue(item) : '—');
    setText(E('d-tough'), item.type === 'tough' ? '+' + stoneValue(item) : '—');
    setText(E('d-gb'), (item.type === 'tough' ? '强化韧性' : '强化力量') + ' · 含灵石共鸣 +' + nguMagicEffects().boostPct.toFixed(1) + '%');

    var cmpS = E('d-compare');
    if (cmpS){ cmpS.hidden = true; }

    var btnE = E('btn-equip'); if (btnE) btnE.disabled = true;
    var btnM = E('btn-merge-one'); if (btnM) btnM.disabled = true;
    var btnL = E('btn-lock'); if (btnL){ btnL.disabled = true; btnL.textContent = '锁定'; }

    /* 触屏/鼠标都能用：直接列出注入目标 */
    var boostActs = E('boost-acts');
    if (boostActs) boostActs.hidden = false;
    renderBoostSlotButtons(item);

    return;
  }

  var boostActs2 = E('boost-acts');
  if (boostActs2) boostActs2.hidden = true;

  var def = ITEM_MAP[item.id];
  if (!def){ if (empty) empty.hidden = false; if (body) body.hidden = true; return; }

  var btnE2 = E('btn-equip'); if (btnE2) btnE2.disabled = false;

  if (empty) empty.hidden = true;
  if (body) body.hidden = false;

  var lv = item.level | 0;
  var capB = boostCapOf(item);
  var bp = itemBoostP(item);
  var bt = itemBoostT(item);

  setText(E('d-name'), def.name + '　·　' + EQUIP_SETS[def.setKey].name);
  setText(E('d-desc'), def.desc);
  setText(E('d-level'), (graduated(item) ? 'Lv.100 MAX · 已毕业' : (lv >= 100 ? 'Lv.100 MAX' : 'Lv.' + lv + ' / 100')));
  setText(E('d-power'), fmt(itemStat(def.base.power, lv)) + ' (+' + fmt(bp) + ' / ' + fmt(capB.power) + ')');
  setText(E('d-tough'), fmt(itemStat(def.base.toughness, lv)) + ' (+' + fmt(bt) + ' / ' + fmt(capB.toughness) + ')');

  var g = def.gb || {};
  var gk = 1 + lv * 0.01;
  var parts = [];
  if (g.mainAtkPct) parts.push('主线攻击 +' + (g.mainAtkPct * gk).toFixed(1) + '%');
  if (g.mainDefPct) parts.push('主线防御 +' + (g.mainDefPct * gk).toFixed(1) + '%');
  if (g.capPct) parts.push('灵力上限 +' + (g.capPct * gk).toFixed(1) + '%');
  if (g.powerPct) parts.push('灵力效率 +' + (g.powerPct * gk).toFixed(1) + '%');
  if (g.barsPct) parts.push('灵力恢复 +' + (g.barsPct * gk).toFixed(1) + '%');
  if (g.magicCapPct) parts.push('魔力上限 +' + (g.magicCapPct * gk).toFixed(1) + '%');
  if (g.magicPowerPct) parts.push('魔力效率 +' + (g.magicPowerPct * gk).toFixed(1) + '%');
  if (g.bossAtkPct) parts.push('Boss 攻击 +' + (g.bossAtkPct * gk).toFixed(1) + '%');
  if (g.bossDefPct) parts.push('Boss 防御 +' + (g.bossDefPct * gk).toFixed(1) + '%');
  if (g.dropPct) parts.push('掉落率 +' + (g.dropPct * gk).toFixed(1) + '%');
  if (g.nguSpeedPct) parts.push('NGU 速度 +' + (g.nguSpeedPct * gk).toFixed(1) + '%');
  if (g.expPct) parts.push('EXP 获取 +' + (g.expPct * gk).toFixed(1) + '%');
  if (g.bloodPct) parts.push('红雾产出 +' + (g.bloodPct * gk).toFixed(1) + '%');
  if (g.hpRegenPct) parts.push('冒险生命回复 +' + (g.hpRegenPct * gk).toFixed(1) + '%');
  if (g.sakuraSeedPct) parts.push('西行妖种子 +' + (g.sakuraSeedPct * gk).toFixed(1) + '%');
  if (g.moneyPct) parts.push('赛钱倍率 +' + (g.moneyPct * gk).toFixed(1) + '%');
  if (g.watchPct) parts.push('怀表流速 +' + (g.watchPct * gk).toFixed(1) + '%');
  if (g.faithCapPct) parts.push('信仰上限 +' + (g.faithCapPct * gk).toFixed(1) + '%');
  if (g.faithPowerPct) parts.push('信仰效率 +' + (g.faithPowerPct * gk).toFixed(1) + '%');
  if (g.faithBarsPct) parts.push('信仰恢复 +' + (g.faithBarsPct * gk).toFixed(1) + '%');
  if (g.wishPct) parts.push('奇迹速度 +' + (g.wishPct * gk).toFixed(1) + '%');
  if (g.hackPct) parts.push('微调速度 +' + (g.hackPct * gk).toFixed(1) + '%');
  setText(E('d-gb'), parts.length ? parts.join(' · ') : '无');

  /* 与已穿戴装备的属性对比 */
  var cmp = E('d-compare');
  if (cmp){
    var worn = (inv.selected.where === 'bag') ? compareWornFor(def, item.id) : null;
    if (inv.selected.where === 'bag' && !worn){
      cmp.hidden = false;
      cmp.textContent = '该部位当前为空，装备后立即生效';
    } else if (worn && worn.id !== item.id){
      var wdef = ITEM_MAP[worn.id];
      var wlv = worn.level | 0;
      var dp = itemStat(def.base.power, lv) - itemStat(wdef.base.power, wlv);
      var dt = itemStat(def.base.toughness, lv) - itemStat(wdef.base.toughness, wlv);
      cmp.hidden = false;
      cmp.innerHTML = '对比「' + wdef.name + '」Lv.' + wlv +
        '：力量 <b class="' + (dp >= 0 ? 'up' : 'down') + '">' + (dp >= 0 ? '+' : '') + dp + '</b>' +
        ' · 韧性 <b class="' + (dt >= 0 ? 'up' : 'down') + '">' + (dt >= 0 ? '+' : '') + dt + '</b>';
    } else {
      cmp.hidden = true;
    }
  }

  var btnEquip = E('btn-equip');
  if (btnEquip){
    var isWorn = inv.selected.where === 'equip';
    btnEquip.textContent = isWorn ? '卸下' : '装备';
  }

  var btnLock = E('btn-lock');
  if (btnLock){
    btnLock.disabled = false;
    btnLock.textContent = item.locked ? '解锁' : '锁定';
    btnLock.classList.toggle('on', !!item.locked);
  }

  var btnMerge = E('btn-merge-one');
  if (btnMerge){
    var others = 0;
    if (inv.selected.where === 'bag'){
      for (var i = 0; i < bagSize(); i++){
        if (i !== inv.selected.key && inv.bag[i] && inv.bag[i].id === item.id) others++;
      }
      if (findWorn(item.id)) others++;
    } else {
      for (var k = 0; k < bagSize(); k++){
        if (inv.bag[k] && inv.bag[k].id === item.id) others++;
      }
    }
    btnMerge.disabled = others === 0;
  }
}

function renderSetProgress(){
  var host = E('set-progress');
  if (!host) return;

  var html = '';
  for (var key in EQUIP_SETS){
    var set = EQUIP_SETS[key];
    var maxed = 0;
    var total = 0;
    for (var i = 0; i < set.items.length; i++){
      var lv = gameState.collection[set.items[i].id] || 0;
      total += lv;
      if (lv >= EQUIP_MAX_LEVEL) maxed++;
    }
    var pct = total / (set.items.length * EQUIP_MAX_LEVEL) * 100;
    var on = gameState.setBonus[key];

    html += '<div class="set-row' + (on ? ' done' : '') + '">' +
              '<div class="set-name">' + set.name + '<span class="set-count">' + maxed + '/' + set.items.length + (on ? ' · 已激活' : '') + '</span></div>' +
              '<div class="set-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
            '</div>';
  }
  host.innerHTML = html;

  /* 给每条套装挂上悬停提示（顺序与 EQUIP_SETS 一致） */
  var keys = [];
  for (var k in EQUIP_SETS) keys.push(k);
  var rows = host.querySelectorAll('.set-row');
  for (var r = 0; r < rows.length; r++){
    if (!keys[r]) continue;
    rows[r].setAttribute('data-tip', 'set');
    rows[r].setAttribute('data-tip-set', keys[r]);
  }
}

function updateInventoryView(){
  syncInventoryShell();
  syncQolInventory();
  var sig = itemSig();
  if (sig !== invSigCache){
    invSigCache = sig;
    renderInventoryCells();
    renderItemDetail();
    renderSetProgress();
  }
  updateLoadoutBar();
}

/* ---------- 左栏：异变推图信息块 ---------- */
function updateIncursionInfo(){
  var inc = gameState.incursion;
  var stage = inc.stage;
  var boss = bossAt(stage);

  setText(E('info-stage'), '第 ' + stage + ' 关 · ' + boss.name);
  var firstExp = Math.max(1, Math.floor(bossExpFirst(stage) * expGainMul()));
  var rebExp = Math.max(0, Math.floor(bossExpRebirth(stage) * expGainMul()));
  setText(E('info-kill'), inc.killsEver[stage] ? '已领取' : '+' + fmt(firstExp) + ' EXP');
  setText(E('info-kill2'), inc.killsThisRebirth[stage] ? '已领取' : '+' + fmt(rebExp) + ' EXP');

  var sig = (inc.bestStageEver | 0);
  var host = E('info-milestones');
  if (host && host.__sig !== sig){
    host.__sig = sig;
    var items = [
      { n:5,   label:'异变轮回' },
      { n:10,  label:'幻想乡冒险 · 物品栏' },
      { n:15,  label:'雾之湖地图' },
      { n:25,  label:'魔力 · 红雾仪式 · 红魔馆' },
      { n:32,  label:'1 号泰坦 · 雾雨魔理沙' },
      { n:38,  label:'永久 NGU · 灵力线' },
      { n:42,  label:'东方挑战模式' },
      { n:45,  label:'西行妖 · 白玉楼' },
      { n:50,  label:'2 号泰坦 · 幽幽子 · 魔力 NGU' },
      { n:55,  label:'咲夜怀表' },
      { n:58,  label:'迷途竹林地图' },
      { n:65,  label:'博丽赛钱箱' },
      { n:68,  label:'永远亭地图' },
      { n:75,  label:'3 号泰坦 · 辉夜 / 妹红' },
      { n:82,  label:'妖怪之山地图' },
      { n:90,  label:'守矢神社地图' },
      { n:95,  label:'4 号泰坦 · 泄矢诹访子' },
      { n:100, label:'风神录篇通关' },
      { n:102, label:'信仰 · 紫条' },
      { n:104, label:'守矢奇迹' },
      { n:108, label:'旧地狱街道地图' },
      { n:115, label:'隙间微调' },
      { n:116, label:'地灵殿地图' },
      { n:125, label:'地灵殿篇通关 · 5 号泰坦' }
    ];
    var html = '';
    for (var i = 0; i < items.length; i++){
      var on = inc.bestStageEver >= items[i].n;
      var tag = items[i].preview ? ('（' + items[i].preview + '）') : '';
      html += '<div class="ms-row' + (on ? ' on' : '') + (items[i].preview ? ' preview' : '') + '">' +
                '<span class="ms-dot"></span>' +
                '<span>第 ' + items[i].n + ' 关' + tag + ' → ' + items[i].label + '</span>' +
              '</div>';
    }
    host.innerHTML = html;
  }
}

function showView(name){
  /* 旧入口兼容：成就 / 设置 现在都在「游戏信息」里 */
  if (name === 'achievements'){ openInfo('ach'); return; }
  if (name === 'settings'){ openInfo('settings'); return; }
  if (name === 'info'){ openInfo(infoPage); return; }

  if (VIEW_IDS.indexOf(name) < 0) name = 'training';
  closeHelp();                 // 切页时收起上一页的 [?] 浮窗
  gameState.ui.view = name;

  for (var i = 0; i < VIEW_IDS.length; i++){
    var el = E('view-' + VIEW_IDS[i]);
    if (el) el.hidden = (VIEW_IDS[i] !== name);
  }

  applyNavActive();

  if (name === 'settings') refreshSettings();
  if (name === 'incursion'){ renderStageStrip(); renderLog(); renderStory(); }
  if (name === 'ngu') updateNGUView();
  if (name === 'blood') updateBloodView();
  if (name === 'sakura') updateSakuraView();
  if (name === 'adventure') updateAdventureView();
  if (name === 'inventory'){
    gameState.inventory.newDrops = false;   // 进物品栏即清掉黄点
    invSigCache = '';
    updateInventoryView();
  }

  if (name === 'expShop'){ updateShopView(); markShopMult(); }
  if (name === 'sellout') updateSelloutView();
  if (name === 'money') updateMoneyView();
  if (name === 'wish') updateWishView();
  if (name === 'achievements'){ achSig = ''; updateAchievementsView(); }
  if (name === 'rebirth'){ buildChallengeUI(); updateRebirthView(); updateChallengeUI(); }
  updateNavDots();
  tutMarkSeenForView(name);
}

/* ---------------------------------------------------------
   8. 存档：编码 / 读写 / 导入导出 / 重置
   --------------------------------------------------------- */

function b64encode(str){
  var bytes = new TextEncoder().encode(str);
  var bin = '';
  var chunk = 0x8000;
  for (var i = 0; i < bytes.length; i += chunk){
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function b64decode(b64){
  var bin = atob(b64);
  var bytes = new Uint8Array(bin.length);
  for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function encodeSave(state){
  return b64encode(JSON.stringify(state));
}

function decodeSave(text){
  return JSON.parse(b64decode(text));
}

function numOr(v, fallback){
  return (typeof v === 'number' && isFinite(v)) ? v : fallback;
}

/** 把任意来源的数据规整成合法存档，缺字段自动补默认值 */
function sanitize(raw){
  var s = defaultState();
  if (!raw || typeof raw !== 'object') return s;

  s.createdAt = numOr(raw.createdAt, s.createdAt);

  if (raw.meta && typeof raw.meta === 'object'){
    s.meta.lastSave = numOr(raw.meta.lastSave, 0);
    s.meta.lastSaveTime = numOr(raw.meta.lastSaveTime, s.meta.lastSave);
    s.meta.autoSavedAt = numOr(raw.meta.autoSavedAt, 0);
    s.meta.playTime = Math.max(0, numOr(raw.meta.playTime, 0));
  }

  if (raw.energy && typeof raw.energy === 'object'){
    var e = raw.energy;
    s.energy.cap = Math.max(1, numOr(e.cap, 100));
    s.energy.power = Math.max(0, numOr(e.power, 1));
    s.energy.bars = Math.max(0, numOr(e.bars, 5));
    s.energy.current = Math.min(s.energy.cap, Math.max(0, numOr(e.current, s.energy.cap)));
    s.energy.idle = Math.max(0, numOr(e.idle, s.energy.current));
  }

  s.trainingCostReduction = Math.max(0.0001, numOr(raw.trainingCostReduction, 1));

  if (raw.training && typeof raw.training === 'object'){
    for (var i = 0; i < ALL_IDS.length; i++){
      var id = ALL_IDS[i];
      var src = raw.training[id];
      if (!src || typeof src !== 'object') continue;
      s.training[id].level = Math.max(0, Math.floor(numOr(src.level, 0)));
      s.training[id].progress = Math.max(0, numOr(src.progress, 0));
      s.training[id].alloc = Math.max(0, Math.floor(numOr(src.alloc, 0)));
      s.training[id].capReduction = Math.max(0.0001, Math.min(1, numOr(src.capReduction, 1)));
    }
  }

  /* —— 第二轮：异变推图 —— */
  if (raw.incursion && typeof raw.incursion === 'object'){
    var inc = raw.incursion;
    var legacyBest = clampInt(numOr(inc.bestStage, 0), 0, BOSS_COUNT);

    s.incursion.stage = clampInt(numOr(inc.stage, 1), 1, BOSS_COUNT);
    s.incursion.bestStageThisRebirth = clampInt(numOr(inc.bestStageThisRebirth, legacyBest), 0, BOSS_COUNT);
    s.incursion.bestStageEver = clampInt(numOr(inc.bestStageEver, legacyBest), 0, BOSS_COUNT);
    s.incursion.cleared = (inc.cleared === true);
    s.incursion.numberMult = Math.max(0, numOr(inc.numberMult, 1));
    s.incursion.killsEver = sanitizeKillMap(inc.killsEver);
    s.incursion.killsThisRebirth = sanitizeKillMap(inc.killsThisRebirth);
    s.incursion.log = sanitizeLog(inc.log);
    s.incursion.rebirthUnlocked = (inc.rebirthUnlocked === true) || s.incursion.bestStageEver >= REBIRTH_UNLOCK_STAGE;
  }
  s.incursion.unlocked = true;

  /* —— 第二轮：战斗运行态（读档后一律不处于战斗中） —— */
  if (raw.combat && typeof raw.combat === 'object'){
    var cb = raw.combat;
    s.combat.auto = (cb.auto === true);
    s.combat.playerHp = Math.max(0, numOr(cb.playerHp, 100));
    s.combat.bossStage = clampInt(numOr(cb.bossStage, s.incursion.stage), 1, BOSS_COUNT);
    s.combat.bossHp = Math.max(0, numOr(cb.bossHp, bossMaxHp(s.combat.bossStage)));
    s.combat.taunt = clampInt(numOr(cb.taunt, 0), 0, 1);
  }
  s.combat.fighting = false;
  s.combat.atkAcc = 0;
  s.combat.bossStage = s.incursion.stage;
  if (!(s.combat.bossHp > 0)) s.combat.bossHp = bossMaxHp(s.incursion.stage);

  /* —— 第二轮：异变轮回 —— */
  if (raw.rebirth && typeof raw.rebirth === 'object'){
    var rb = raw.rebirth;
    s.rebirth.count = Math.max(0, Math.floor(numOr(rb.count, 0)));
    s.rebirth.points = Math.max(0, numOr(rb.points, 0));
    s.rebirth.elapsed = Math.max(0, numOr(rb.elapsed, 0));
    /* 旧档用 numberBonus，新档用 number */
    s.rebirth.number = Math.max(1, numOr(rb.number, numOr(rb.numberBonus, 1)));
  }
  s.rebirth.unlocked = s.incursion.rebirthUnlocked;

  /* —— 第二轮：经验与经验商店 —— */
  if (raw.exp && typeof raw.exp === 'object'){
    s.exp.current = Math.max(0, numOr(raw.exp.current, 0));
    s.exp.total = Math.max(s.exp.current, numOr(raw.exp.total, s.exp.current));
  } else if (typeof raw.exp === 'number' && isFinite(raw.exp)){
    s.exp.current = Math.max(0, raw.exp);
    s.exp.total = s.exp.current;
  }

  /* —— 信仰 / 守矢奇迹 / 隙间微调 —— */
  var faithSrc = (raw.faith && typeof raw.faith === 'object') ? raw.faith : {};
  s.faith.cap = Math.max(1, numOr(faithSrc.cap, 50));
  s.faith.current = Math.max(0, numOr(faithSrc.current, 0));
  s.faith.power = Math.max(0, numOr(faithSrc.power, 1));
  s.faith.bars = Math.max(0, numOr(faithSrc.bars, 2));
  s.faith.idle = 0;

  var wishSrc = (raw.wish && typeof raw.wish === 'object') ? raw.wish : {};
  s.wish = { active:{}, lv:{}, prog:{}, eAlloc:0, mAlloc:0, fAlloc:0 };
  for (var wsi = 0; wsi < WISH_DEFS.length; wsi++){
    var wdef = WISH_DEFS[wsi];
    var wl = Math.floor(numOr((wishSrc.lv || {})[wdef.id], 0));
    s.wish.lv[wdef.id] = Math.max(0, Math.min(wdef.maxLv, isFinite(wl) ? wl : 0));
    s.wish.prog[wdef.id] = Math.max(0, numOr((wishSrc.prog || {})[wdef.id], 0));
    s.wish.active[wdef.id] = !!((wishSrc.active || {})[wdef.id]);
    if (s.wish.lv[wdef.id] >= wdef.maxLv) s.wish.active[wdef.id] = false;
  }

  var hackSrc = (raw.hack && typeof raw.hack === 'object') ? raw.hack : {};
  s.hack = { lv:{}, prog:{}, alloc:{}, milestoneMode: (hackSrc.milestoneMode === true) };
  s.wish.eAlloc = Math.max(0, Math.floor(numOr(wishSrc.eAlloc, 0)));
  s.wish.mAlloc = Math.max(0, Math.floor(numOr(wishSrc.mAlloc, 0)));
  s.wish.fAlloc = Math.max(0, Math.floor(numOr(wishSrc.fAlloc, 0)));
  for (var hsi = 0; hsi < HACK_DEFS.length; hsi++){
    var hdef = HACK_DEFS[hsi];
    var hl = Math.floor(numOr((hackSrc.lv || {})[hdef.id], 0));
    s.hack.lv[hdef.id] = Math.max(0, isFinite(hl) ? hl : 0);
    s.hack.prog[hdef.id] = Math.max(0, numOr((hackSrc.prog || {})[hdef.id], 0));
    var halloc = Math.floor(numOr((hackSrc.alloc || {})[hdef.id], 0));
    s.hack.alloc[hdef.id] = Math.max(0, isFinite(halloc) ? halloc : 0);
  }

  /* —— 圈钱小店（AP） —— */
  var sellSrc = (raw.sellout && typeof raw.sellout === 'object') ? raw.sellout : {};
  s.sellout.ap = Math.max(0, Math.floor(numOr(sellSrc.ap, 0)));
  s.sellout.spinDate = (typeof sellSrc.spinDate === 'string') ? sellSrc.spinDate.slice(0, 10) : '';
  s.sellout.streak = clampInt(numOr(sellSrc.streak, 0), 0, 9999);
  s.sellout.fakePaid = (sellSrc.fakePaid === true);
  s.sellout.bought = {};
  var sbSrc = (sellSrc.bought && typeof sellSrc.bought === 'object') ? sellSrc.bought : {};
  for (var pi = 0; pi < SELLOUT_PERKS.length; pi++){
    var pdef = SELLOUT_PERKS[pi];
    var pn = Math.floor(numOr(sbSrc[pdef.id], 0));
    if (!isFinite(pn)) pn = 0;
    s.sellout.bought[pdef.id] = Math.max(0, Math.min(pdef.limit, pn));
  }

  /* —— 咲夜怀表 / 博丽赛钱箱 —— */
  var moSrc = (raw.money && typeof raw.money === 'object') ? raw.money : {};
  s.money = {
    current: Math.max(0, numOr(moSrc.current, 0)),
    speedLv: clampInt(numOr(moSrc.speedLv, 0), 0, 999999),
    speedProg: Math.max(0, numOr(moSrc.speedProg, 0)),
    speedAlloc: Math.max(0, Math.floor(numOr(moSrc.speedAlloc, 0))),
    multLv: clampInt(numOr(moSrc.multLv, 0), 0, 999999),
    multProg: Math.max(0, numOr(moSrc.multProg, 0)),
    multAlloc: Math.max(0, Math.floor(numOr(moSrc.multAlloc, 0))),
    pitCd: Math.max(0, numOr(moSrc.pitCd, 0)),
    pitThrows: Math.max(0, Math.floor(numOr(moSrc.pitThrows, 0))),
    pitBestTier: clampInt(numOr(moSrc.pitBestTier, 0), 0, 9),
    pitLooted: (moSrc.pitLooted === true)
  };

  if (raw.expShop && typeof raw.expShop === 'object'){
    var pur = raw.expShop.purchased;
    if (pur && typeof pur === 'object'){
      for (var k in pur){
        if (!Object.prototype.hasOwnProperty.call(pur, k)) continue;
        if (typeof pur[k] !== 'number' || !isFinite(pur[k])) continue;
        s.expShop.purchased[k] = Math.max(0, Math.floor(pur[k]));
      }
    }
    s.expShop.wealthAtk = Math.max(0, Math.floor(numOr(raw.expShop.wealthAtk, 0)));
    s.expShop.wealthDef = Math.max(0, Math.floor(numOr(raw.expShop.wealthDef, 0)));
  }

  /* —— 第三轮：幻想乡冒险 —— */
  var adv = (raw.adventure && typeof raw.adventure === 'object') ? raw.adventure : {};
  var advBase = (adv.base && typeof adv.base === 'object') ? adv.base : {};
  s.adventure.base.power     = Math.max(1, numOr(advBase.power, 10));
  s.adventure.base.toughness = Math.max(1, numOr(advBase.toughness, 10));
  s.adventure.base.maxHp     = Math.max(1, numOr(advBase.maxHp, 100));
  s.adventure.base.regen     = Math.max(0, numOr(advBase.regen, 2));
  s.adventure.zone           = clampInt(numOr(adv.zone, 0), 0, ZONES.length - 1);
  s.adventure.lastZone       = clampInt(numOr(adv.lastZone, 1), 0, ZONES.length - 1);
  s.adventure.hp             = Math.max(0, numOr(adv.hp, s.adventure.base.maxHp));
  s.adventure.idle           = (adv.idle !== false);
  s.adventure.autoReturn     = (adv.autoReturn !== false);
  s.adventure.monster        = sanitizeMonster(adv.monster);
  s.adventure.respawn        = Math.max(0, numOr(adv.respawn, 0));
  s.adventure.atkCd          = 0;
  s.adventure.monsterAtkCd   = 0;
  s.adventure.guardTimer     = 0;
  s.adventure.charge         = 0;
  s.adventure.cd = {};
  for (var ski = 0; ski < ADV_SKILLS.length; ski++) s.adventure.cd[ADV_SKILLS[ski].id] = 0;
  s.adventure.log            = sanitizeLog(adv.log);

  /* —— 泰坦状态（1 号魔理沙 / 2 号幽幽子，旧档 titan 迁移到 marisa） —— */
  var titansSrc = (adv.titans && typeof adv.titans === 'object') ? adv.titans : {};
  var legacyTitan = (adv.titan && typeof adv.titan === 'object') ? adv.titan : null;
  s.adventure.titans = {};
  for (var tt = 0; tt < TITANS.length; tt++){
    var tdefS = TITANS[tt];
    var srcT = (titansSrc[tdefS.id] && typeof titansSrc[tdefS.id] === 'object')
      ? titansSrc[tdefS.id]
      : (legacyTitan && tdefS.id === 'marisa' ? legacyTitan : {});
    s.adventure.titans[tdefS.id] = {
      kills: clampInt(numOr(srcT.kills, 0), 0, 999999),
      cooldown: Math.max(0, numOr(srcT.cooldown, 0)),
      autoKill: (srcT.autoKill === true)
    };
  }

  s.adventure.unlocked       = (adv.unlocked === true) || s.incursion.bestStageEver >= 10;

  /* 地图解锁校验（用本地快照，避免依赖尚未赋值的全局 gameState） */
  var zDef = ZONES[s.adventure.zone];
  if (zDef && s.incursion.bestStageEver < (zDef.unlockStage || 0)) s.adventure.zone = 0;
  if (ZONES[s.adventure.zone] && ZONES[s.adventure.zone].safe) s.adventure.monster = null;

  /* —— 第四轮：永久 NGU —— */
  var nguSrc = (raw.ngu && typeof raw.ngu === 'object') ? raw.ngu : {};
  s.ngu = {};
  for (var ni = 0; ni < NGU_DEFS.length; ni++){
    var nid = NGU_DEFS[ni].id;
    var nt = (nguSrc[nid] && typeof nguSrc[nid] === 'object') ? nguSrc[nid] : {};
    s.ngu[nid] = {
      level: clampInt(numOr(nt.level, 0), 0, 999999),
      progress: Math.max(0, numOr(nt.progress, 0)),
      alloc: Math.max(0, Math.floor(numOr(nt.alloc, 0))),
      target: clampInt(numOr(nt.target, 0), 0, 999999)
    };
  }

  /* —— 魔力 NGU —— */
  var nguMSrc = (raw.nguMagic && typeof raw.nguMagic === 'object') ? raw.nguMagic : {};
  s.nguMagic = {};
  for (var nmi = 0; nmi < NGU_MAGIC_DEFS.length; nmi++){
    var nmid = NGU_MAGIC_DEFS[nmi].id;
    var nmt = (nguMSrc[nmid] && typeof nguMSrc[nmid] === 'object') ? nguMSrc[nmid] : {};
    s.nguMagic[nmid] = {
      level: clampInt(numOr(nmt.level, 0), 0, 999999),
      progress: Math.max(0, numOr(nmt.progress, 0)),
      alloc: Math.max(0, Math.floor(numOr(nmt.alloc, 0))),
      target: clampInt(numOr(nmt.target, 0), 0, 999999)
    };
  }


  /* —— 西行妖 —— */
  var sakSrc = (raw.sakura && typeof raw.sakura === 'object') ? raw.sakura : {};
  var sakFruitSrc = (sakSrc.fruits && typeof sakSrc.fruits === 'object') ? sakSrc.fruits : {};
  s.sakura.seeds = Math.max(0, Math.floor(numOr(sakSrc.seeds, 0)));
  s.sakura.autoMode = (sakSrc.autoMode === 'seed') ? 'seed' : 'eat';
  s.sakura.fruitMode = {};
  var fmSrc = (sakSrc.fruitMode && typeof sakSrc.fruitMode === 'object') ? sakSrc.fruitMode : {};
  for (var fmi = 0; fmi < SAKURA_FRUITS.length; fmi++){
    var fmid = SAKURA_FRUITS[fmi].id;
    if (fmSrc[fmid] === 'seed' || fmSrc[fmid] === 'eat') s.sakura.fruitMode[fmid] = fmSrc[fmid];
  }
  s.sakura.luckPct = Math.max(0, numOr(sakSrc.luckPct, 0));
  s.sakura.voidMult = Math.max(1, numOr(sakSrc.voidMult, 1));
  s.sakura.fruits = {};
  for (var sfi = 0; sfi < SAKURA_FRUITS.length; sfi++){
    var sfdef = SAKURA_FRUITS[sfi];
    var sfs = (sakFruitSrc[sfdef.id] && typeof sakFruitSrc[sfdef.id] === 'object') ? sakFruitSrc[sfdef.id] : {};
    var sMax = clampInt(numOr(sfs.maxTier, 1), 1, SAKURA_MAX_TIER);
    s.sakura.fruits[sfdef.id] = {
      maxTier: sMax,
      maturity: Math.min(sMax, Math.max(0, numOr(sfs.maturity, 0))),
      active: (sfs.active !== false)
    };
  }


  /* —— 第五轮：魔力 —— */
  if (raw.magic && typeof raw.magic === 'object'){
    var mg = raw.magic;
    s.magic.cap = Math.max(1, numOr(mg.cap, 100));
    s.magic.power = Math.max(0, numOr(mg.power, 1));
    s.magic.bars = Math.max(0, numOr(mg.bars, 5));
    s.magic.current = Math.min(s.magic.cap, Math.max(0, numOr(mg.current, 0)));
  }

  /* —— 第五轮：红雾仪式 —— */
  var bloodSrc = (raw.blood && typeof raw.blood === 'object') ? raw.blood : {};
  s.blood.total = Math.max(0, numOr(bloodSrc.total, 0));
  s.blood.ever = Math.max(s.blood.total, numOr(bloodSrc.ever, s.blood.total));
  s.blood.numberMult = Math.max(1, numOr(bloodSrc.numberMult, 1));
  s.blood.dropBonus = clampInt(numOr(bloodSrc.dropBonus, 0), 0, 100);
  s.blood.pillCd = Math.max(0, numOr(bloodSrc.pillCd, 0));

  /* 红雾科技树（重生永久保留） */
  var perkSrc = (bloodSrc.perks && typeof bloodSrc.perks === 'object') ? bloodSrc.perks : {};
  s.blood.perks = {};
  for (var pi = 0; pi < BLOOD_PERKS.length; pi++){
    var pdef = BLOOD_PERKS[pi];
    s.blood.perks[pdef.id] = clampInt(numOr(perkSrc[pdef.id], 0), 0, pdef.maxLv);
  }

  var ritualSrc = (bloodSrc.rituals && typeof bloodSrc.rituals === 'object') ? bloodSrc.rituals : {};
  for (var ri = 0; ri < BLOOD_RITUALS.length; ri++){
    var rid = BLOOD_RITUALS[ri].id;
    var rr = (ritualSrc[rid] && typeof ritualSrc[rid] === 'object') ? ritualSrc[rid] : {};
    s.blood.rituals[rid] = {
      level: clampInt(numOr(rr.level, 0), 0, 999999),
      progress: Math.max(0, numOr(rr.progress, 0)),
      alloc: Math.max(0, Math.floor(numOr(rr.alloc, 0)))
    };
  }

  /* 未解锁时清空魔力分配 */
  if (s.incursion.bestStageEver < MAGIC_UNLOCK_STAGE){
    for (var rj in s.blood.rituals) s.blood.rituals[rj].alloc = 0;
    for (var nj in s.nguMagic) s.nguMagic[nj].alloc = 0;
    s.magic.current = 0;
    s.magic.idle = 0;
  }

  /* —— 第三轮：物品栏与图鉴 —— */
  var inv = (raw.inventory && typeof raw.inventory === 'object') ? raw.inventory : {};
  var eqSrc = (inv.equipped && typeof inv.equipped === 'object') ? inv.equipped : {};

  /* 背包：新档 16 格；旧档没有 bagSize 时按旧数组长度保留（24 格不缩小） */
  var rawBag = Array.isArray(inv.bag) ? inv.bag : [];
  var rawSellPre = (raw.sellout && typeof raw.sellout === 'object') ? raw.sellout : {};
  var rawPocket = Math.floor(numOr((rawSellPre.bought || {}).pocket, 0));
  rawPocket = Math.max(0, Math.min(2, isFinite(rawPocket) ? rawPocket : 0));
  var capMax = BAG_MAX + rawPocket * 4;
  var capRaw = (typeof inv.bagSize === 'number' && isFinite(inv.bagSize)) ? inv.bagSize : rawBag.length;
  s.inventory.bagSize = clampInt(numOr(capRaw, BAG_MIN), BAG_MIN, capMax);

  var trRaw = (typeof inv.trinketSlots === 'number' && isFinite(inv.trinketSlots)) ? inv.trinketSlots : 1;
  s.inventory.trinketSlots = clampInt(numOr(trRaw, 1), 1, TRINKET_MAX);
  var trIds = trinketIdsFor(s.inventory.trinketSlots);

  for (var si = 0; si < EQUIP_SLOT_IDS.length; si++){
    var slotId = EQUIP_SLOT_IDS[si];
    var it = sanitizeItem(eqSrc[slotId]);
    if (it && ITEM_MAP[it.id].slot !== slotBase(slotId)) it = null;
    s.inventory.equipped[slotId] = it;
  }

  s.inventory.bag = [];
  for (var bi = 0; bi < BAG_ARRAY_MAX; bi++){
    s.inventory.bag.push(sanitizeItem(rawBag[bi]));
  }

  /* 旧档容量之外的散件（理论不该有）：抬高容量，装备绝不消失 */
  for (var bo = s.inventory.bagSize; bo < BAG_ARRAY_MAX; bo++){
    if (s.inventory.bag[bo]) s.inventory.bagSize = Math.min(capMax, bo + 1);
  }

  /* 饰品槽没解锁却穿着饰品：先收回背包，实在放不下才丢弃 */
  for (var tsi = 2; tsi <= TRINKET_MAX; tsi++){
    var tSlot = 'trinket' + tsi;
    if (trIds.indexOf(tSlot) >= 0) continue;
    if (!s.inventory.equipped[tSlot]) continue;
    var stray = s.inventory.equipped[tSlot];
    s.inventory.equipped[tSlot] = null;
    for (var bf = 0; bf < s.inventory.bagSize; bf++){
      if (!s.inventory.bag[bf]){ s.inventory.bag[bf] = stray; break; }
    }
  }
  s.inventory.autoMerge = (inv.autoMerge !== false);
  s.inventory.autoBoost = (inv.autoBoost !== false);
  s.inventory.selected = null;

  /* 旧档里散落的灵石：加载时自动合并堆叠 */
  mergeStoneStacksInBag(s.inventory.bag);
  s.inventory.newDrops = false;

  /* 换装预设：只保留仍能对应到装备图鉴的槽位 */
  s.inventory.loadouts = [null, null, null];
  var loSrc = Array.isArray(inv.loadouts) ? inv.loadouts : [];
  for (var li = 0; li < 3; li++){
    var rawLo = loSrc[li];
    if (!rawLo || typeof rawLo !== 'object') continue;

    var snapLo = { head:null, body:null, weapon:null, trinket:null, trinket2:null, trinket3:null };
    var anyLo = false;

    for (var lsi = 0; lsi < EQUIP_SLOT_IDS.length; lsi++){
      var lslot = EQUIP_SLOT_IDS[lsi];
      var ri = rawLo[lslot];
      if (!ri || typeof ri !== 'object') continue;
      if (typeof ri.id !== 'string' || !ITEM_MAP[ri.id]) continue;
      if (ITEM_MAP[ri.id].slot !== slotBase(lslot)) continue;
      snapLo[lslot] = {
        id: ri.id,
        level: clampInt(numOr(ri.level, 0), 0, EQUIP_MAX_LEVEL),
        boostPower: Math.max(0, Math.floor(numOr(ri.boostPower, 0))),
        boostToughness: Math.max(0, Math.floor(numOr(ri.boostToughness, 0)))
      };
      anyLo = true;
    }
    if (anyLo) s.inventory.loadouts[li] = snapLo;
  }

  /* 配装自定义名称：缺省补「方案 N」，非法值也回退 */
  s.inventory.loadoutNames = ['方案 1', '方案 2', '方案 3'];
  var lnSrc = Array.isArray(inv.loadoutNames) ? inv.loadoutNames : [];
  for (var lni = 0; lni < 3; lni++){
    var nn = lnSrc[lni];
    if (typeof nn === 'string' && nn.trim().length){
      s.inventory.loadoutNames[lni] = nn.trim().slice(0, 12);
    }
  }

  s.collection = {};
  if (raw.collection && typeof raw.collection === 'object'){
    for (var ck in raw.collection){
      if (!Object.prototype.hasOwnProperty.call(raw.collection, ck)) continue;
      if (!ITEM_MAP[ck]) continue;
      s.collection[ck] = clampInt(numOr(raw.collection[ck], 0), 0, EQUIP_MAX_LEVEL);
    }
  }

  /* —— 东方挑战模式 —— */
  var chSrc = (raw.challenge && typeof raw.challenge === 'object') ? raw.challenge : {};
  s.challenge.active = null;                 // 读档不恢复挑战状态，避免卡死
  s.challenge.savedNumber = 1;
  s.challenge.done = {};
  for (var ci = 0; ci < CHALLENGES.length; ci++){
    var cid = CHALLENGES[ci].id;
    s.challenge.done[cid] = clampInt(numOr((chSrc.done || {})[cid], 0), 0, CHALLENGES[ci].runMax);
  }

  s.trainingAuto = (raw.trainingAuto === true);
  s.trainSync    = (raw.trainSync === true);
  s.claimedFreeInfoAp = (raw.claimedFreeInfoAp === true);

  /* —— 顶部快捷条自定义按钮（4 个正整数） —— */
  var ciSrc = Array.isArray(raw.customInputs) ? raw.customInputs : null;
  s.customInputs = [];
  for (var cii = 0; cii < 4; cii++){
    var dv = ciSrc ? Math.floor(numOr(ciSrc[cii], DEFAULT_CUSTOM_INPUTS[cii])) : DEFAULT_CUSTOM_INPUTS[cii];
    s.customInputs.push(clampInt(dv, 1, 1e15));
  }

  /* —— 生涯统计 —— */
  var statSrc = (raw.stats && typeof raw.stats === 'object') ? raw.stats : {};
  s.stats.totalPlaySeconds = Math.max(0, numOr(statSrc.totalPlaySeconds, 0));
  s.stats.totalMonstersKilled = Math.max(0, Math.floor(numOr(statSrc.totalMonstersKilled, 0)));
  s.stats.totalFruitsHarvested = Math.max(0, Math.floor(numOr(statSrc.totalFruitsHarvested, 0)));
  s.stats.totalExpSpent = Math.max(0, Math.floor(numOr(statSrc.totalExpSpent, 0)));
  s.stats.totalPills = Math.max(0, Math.floor(numOr(statSrc.totalPills, 0)));

  /* —— 成就 —— */
  s.achievements = {};
  if (raw.achievements && typeof raw.achievements === 'object'){
    for (var ai = 0; ai < ACHIEVEMENTS.length; ai++){
      var aid = ACHIEVEMENTS[ai].id;
      if (raw.achievements[aid]) s.achievements[aid] = Math.max(0, numOr(raw.achievements[aid], 1));
    }
  }

  s.setBonus = {
    shrine:false, ice:false, red:false, titan:false, youmu:false, meikai:false,
    misc:false, sellout:false,
    zhu:false, eien:false, eternity:false, misc2:false, pit:false,
    kappa:false, moriya:false, suwako:false, misc3:false,
    jigoku:false, chireiden:false, misc4:false, koishi:false
  };
  if (raw.setBonus && typeof raw.setBonus === 'object'){
    for (var sk in s.setBonus){
      if (raw.setBonus[sk] === true) s.setBonus[sk] = true;
    }
  }
  /* 图鉴已满但标记丢失时补回 */
  for (var setKey in EQUIP_SETS){
    if (s.setBonus[setKey]) continue;
    var setItems = EQUIP_SETS[setKey].items;
    var full = true;
    for (var sx = 0; sx < setItems.length; sx++){
      if ((s.collection[setItems[sx].id] || 0) < EQUIP_MAX_LEVEL){ full = false; break; }
    }
    if (full) s.setBonus[setKey] = true;
  }

  if (raw.ui && typeof raw.ui === 'object'){
    if (VIEW_IDS.indexOf(raw.ui.view) >= 0){
      s.ui.view = raw.ui.view;
      /* 旧档：成就 / 设置 已经并进游戏信息 */
      if (raw.ui.view === 'achievements') s.ui.view = 'info';
      if (raw.ui.view === 'settings') s.ui.view = 'info';
    }
    s.ui.stepIndex = clampInt(numOr(raw.ui.stepIndex, 0), 0, STEP_MODES.length - 1);
    var tabOk = ['energy', 'magic', 'faith', 'adv', 'misc', 'special'];
    s.ui.shopTab = (tabOk.indexOf(raw.ui.shopTab) >= 0) ? raw.ui.shopTab : 'energy';
    s.ui.shopQty = clampInt(numOr(raw.ui.shopQty, 0), 0, 1e12);
    s.ui.shopSyncAdv = (raw.ui.shopSyncAdv === true);
    s.ui.shopSyncAtkDef = (raw.ui.shopSyncAtkDef === true);
    s.ui.numFmt = (raw.ui.numFmt === 'sci') ? 'sci' : 'suffix';
  }

  /* 未解锁的页面不允许作为初始视图 */
  if (s.ui.view === 'rebirth' && !s.incursion.rebirthUnlocked) s.ui.view = 'training';
  if (s.ui.view === 'wish' && s.incursion.bestStageEver < FAITH_UNLOCK_STAGE) s.ui.view = 'training';

  /* —— 新手引导 —— */
  var hasTut = !!(raw.tutorial && typeof raw.tutorial === 'object');
  var tutSrc = hasTut ? raw.tutorial : {};
  s.tutorial = {
    checklistDismissed: tutSrc.checklistDismissed === true,
    checklistCollapsed: tutSrc.checklistCollapsed === true,
    checklistManual: tutSrc.checklistManual === true,
    seenUnlockTips: {}
  };
  if (tutSrc.seenUnlockTips && typeof tutSrc.seenUnlockTips === 'object'){
    for (var tk in tutSrc.seenUnlockTips){
      if (tutSrc.seenUnlockTips[tk] === true) s.tutorial.seenUnlockTips[tk] = true;
    }
  }

  /* 首次升级到 v0.5.8 的老档：跳过清单，并把已达成的解锁横幅全部预标已读 */
  if (!hasTut && (s.incursion.bestStageEver >= 15 || (s.rebirth.count | 0) >= 1)){
    s.tutorial.checklistDismissed = true;
    s.tutorial.checklistCollapsed = true;
    var preSeen = tutUnlockedKeys(s);
    for (var pk = 0; pk < preSeen.length; pk++) s.tutorial.seenUnlockTips[preSeen[pk]] = true;
  }

  /* —— 解锁节奏保护（v0.5.5 重排后）：未到解锁关的分配全部清空，等级与进度一律保留 —— */
  var best = s.incursion.bestStageEver;
  if (best < NGU_UNLOCK_STAGE){
    for (var nk in s.ngu) s.ngu[nk].alloc = 0;
  }
  if (best < MNGU_UNLOCK_STAGE){
    for (var mkg in s.nguMagic) s.nguMagic[mkg].alloc = 0;
  }
  if (best < MONEY_UNLOCK_STAGE){
    s.money.speedAlloc = 0;
    s.money.multAlloc = 0;
  }
  if (best < FAITH_UNLOCK_STAGE){
    s.faith.current = 0;
    if (s.wish) s.wish.fAlloc = 0;
    if (s.hack && s.hack.alloc){
      for (var hk in s.hack.alloc) s.hack.alloc[hk] = 0;
    }
  }
  var wishOpen = best >= WISH_UNLOCK_STAGE;
  if (wishOpen && TITANS[3]){
    var t4s = s.adventure.titans && s.adventure.titans[TITANS[3].id];
    if (!t4s || (t4s.kills | 0) < 1) wishOpen = false;
  }
  if (!wishOpen){
    if (s.wish){
      s.wish.eAlloc = 0;
      s.wish.mAlloc = 0;
      s.wish.fAlloc = 0;
      for (var wk in s.wish.active) s.wish.active[wk] = false;
      s.wish.fAlloc = 0;
    }
    if (s.hack && s.hack.alloc){
      for (var hk2 in s.hack.alloc) s.hack.alloc[hk2] = 0;
    }
  }

  return s;
}

function clampInt(v, min, max){
  var n = Math.floor(numOr(v, min));
  if (!isFinite(n)) n = min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeKillMap(src){
  var out = {};
  if (!src || typeof src !== 'object') return out;
  for (var n = 1; n <= BOSS_COUNT; n++){
    if (src[n]) out[n] = true;
  }
  return out;
}

/** 装备件：{ id, level }，id 必须存在于 ITEM_MAP */
function sanitizeItem(src){
  if (!src || typeof src !== 'object') return null;

  /* 强化石 */
  if (src.kind === 'stone'){
    return {
      kind: 'stone',
      type: (src.type === 'tough' ? 'tough' : 'power'),
      tier: clampInt(numOr(src.tier, 1), 1, BOOST_TIERS.length - 1),
      count: Math.max(1, Math.floor(numOr(src.count, 1)))
    };
  }

  if (typeof src.id !== 'string' || !ITEM_MAP[src.id]) return null;

  var def = ITEM_MAP[src.id];
  var lv = clampInt(numOr(src.level, 0), 0, EQUIP_MAX_LEVEL);
  var capP = Math.floor(def.base.power * (1 + lv * 0.01));
  var capT = Math.floor(def.base.toughness * (1 + lv * 0.01));

  return {
    id: src.id,
    level: lv,
    boostPower: clampInt(numOr(src.boostPower, 0), 0, capP),
    boostToughness: clampInt(numOr(src.boostToughness, 0), 0, capT),
    locked: (src.locked === true)      // 锁定保护：禁止丢弃 / 被当作副材料吃掉
  };
}

/** 冒险怪物快照 */
function sanitizeMonster(src){
  if (!src || typeof src !== 'object') return null;
  if (typeof src.name !== 'string') return null;
  var maxHp = Math.max(1, numOr(src.maxHp, 1));
  var out = {
    name: src.name.slice(0, 40),
    hp: Math.min(maxHp, Math.max(0, numOr(src.hp, maxHp))),
    maxHp: maxHp,
    power: Math.max(1, numOr(src.power, 1)),
    toughness: Math.max(0, numOr(src.toughness, 0))
  };

  /* 泰坦快照：字段必须还原，否则读档后变成普通怪（击杀不进冷却、不掉落） */
  if (src.isTitan === true){
    var tdef = titanById(src.titanId);
    if (!tdef) return null;              // 认不出是哪只泰坦：丢弃快照，按冷却重新刷
    out.isTitan   = true;
    out.titanId   = tdef.id;
    out.atkCount  = Math.max(0, Math.floor(numOr(src.atkCount, 0)));
    out.skillEvery= Math.max(2, Math.floor(numOr(src.skillEvery, 4)));
    out.skillMult = Math.max(1, numOr(src.skillMult, 1.6));
    out.skillHeal = Math.max(0, numOr(src.skillHeal, 0));
    out.skillLog  = (typeof src.skillLog === 'string') ? src.skillLog.slice(0, 60) : '';
  }
  return out;
}

function sanitizeLog(src){
  var out = [];
  if (!Array.isArray(src)) return out;
  for (var i = 0; i < src.length && out.length < 60; i++){
    var it = src[i];
    if (!it || typeof it !== 'object') continue;
    if (typeof it.text !== 'string') continue;
    out.push({
      t: numOr(it.t, Date.now()),
      text: it.text.slice(0, 200),
      kind: (it.kind === 'good' || it.kind === 'bad') ? it.kind : ''
    });
  }
  return out;
}

function mergePlain(target, src){
  if (!target || typeof target !== 'object' || !src || typeof src !== 'object') return target;
  var keys = Object.keys(target);
  for (var i = 0; i < keys.length; i++){
    var k = keys[i];
    var t = target[k];
    var v = src[k];
    if (typeof t === 'number'){ if (typeof v === 'number' && isFinite(v)) target[k] = v; }
    else if (typeof t === 'boolean'){ if (typeof v === 'boolean') target[k] = v; }
    else if (typeof t === 'string'){ if (typeof v === 'string') target[k] = v; }
    else if (t && typeof t === 'object'){ mergePlain(t, v); }
  }
  return target;
}

function saveGame(isAuto){
  try {
    var now = Date.now();
    gameState.meta.lastSave = now;
    gameState.meta.lastSaveTime = now;
    if (isAuto) gameState.meta.autoSavedAt = now;
    localStorage.setItem(SAVE_KEY, encodeSave(gameState));
    renderSaveStamp();
    if (gameState.ui.view === 'settings' ||
        (gameState.ui.view === 'info' && infoPage === 'settings')) refreshSettings();
    if (!isAuto) toast('已保存');
    return true;
  } catch (err){
    toast('保存失败：' + (err && err.message ? err.message : '未知错误'));
    return false;
  }
}

/* ---------------------------------------------------------
   离线收益结算
   --------------------------------------------------------- */
var pendingOffline = null;

function simulateOffline(seconds){
  if (!(seconds > 30)) return null;

  var sec = Math.min(seconds, 86400);
  var dt = sec > 7200 ? 5 : 1;
  var steps = Math.floor(sec / dt);
  if (steps < 1) return null;

  var report = { seconds: sec, train: [], ngu: [], nguMagic: [], blood: 0, titanWoke: false };
  var i;

  var beforeTrain = {}, beforeNgu = {}, beforeMgu = {};
  for (i = 0; i < ALL_IDS.length; i++) beforeTrain[ALL_IDS[i]] = gameState.training[ALL_IDS[i]].level;
  for (i = 0; i < NGU_DEFS.length; i++) beforeNgu[NGU_DEFS[i].id] = gameState.ngu[NGU_DEFS[i].id].level;
  for (i = 0; i < NGU_MAGIC_DEFS.length; i++) beforeMgu[NGU_MAGIC_DEFS[i].id] = gameState.nguMagic[NGU_MAGIC_DEFS[i].id].level;

  var moneyBefore = moneyState().current;
  var faithBefore = gameState.faith ? gameState.faith.current : 0;
  var wishLvBefore = wishLevelSum();
  var hackLvBefore = hackLevelSum();
  var moneyLvBefore = moneyState().speedLv + '/' + moneyState().multLv;

  var bloodBefore = gameState.blood.total;
  var titanCdBefore = {};
  for (var tb = 0; tb < TITANS.length; tb++) titanCdBefore[TITANS[tb].id] = titanState(TITANS[tb]).cooldown;

  var powEff = energyPowerEff();
  var capEff = energyCapEff();
  var trainMul = 1 + nguEffects().trainPct / 100;
  var nguSpeed = 1 + nguSpeedBonus();
  var e = gameState.energy;

  for (var s = 0; s < steps; s++){
    /* 灵力恢复 */
    e.current = Math.min(capEff, e.current + energyBarsEff() * powEff * dt);

    /* 基础修行 */
    for (i = 0; i < ALL_IDS.length; i++){
      var tid = ALL_IDS[i];
      var tr = gameState.training[tid];
      if (tr.alloc > 0 && isUnlocked(tid)) addProgress(tid, tr.alloc * powEff * trainMul * dt);
    }

    /* NGU */
    if (nguUnlocked()){
      for (i = 0; i < NGU_DEFS.length; i++){
        var nid = NGU_DEFS[i].id;
        var nt = gameState.ngu[nid];
        if (nt.alloc <= 0) continue;
        nt.progress += nt.alloc * powEff * nguSpeed * dt;
        var ng = 0;
        while (nt.progress >= nguCost(nid) && ng++ < 5000){
          nt.progress -= nguCost(nid);
          nt.level += 1;
        }
      }
    }

    /* 魔力 NGU（与在线同速：魔力效率 × (1 + NGU 速度)） */
    if (nguMagicUnlocked()){
      var mgPower = magicPowerEff();
      for (i = 0; i < NGU_MAGIC_DEFS.length; i++){
        var mgId = NGU_MAGIC_DEFS[i].id;
        var mgT = gameState.nguMagic[mgId];
        if (!mgT || mgT.alloc <= 0) continue;
        mgT.progress += mgT.alloc * mgPower * nguSpeed * dt;
        var mgGuard = 0;
        while (mgT.progress >= nguMagicCost(mgId) && mgGuard++ < 5000){
          mgT.progress -= nguMagicCost(mgId);
          mgT.level += 1;
        }
      }
    }

    /* 咲夜怀表：升级与赛钱积累（与在线同一套公式） */
    var mm = moneyState();
    if (moneyUnlocked()){
      if (mm.speedAlloc > 0){
        mm.speedProg += mm.speedAlloc * moneySpeedSecRate() * dt;
        var mgA = 0;
        while (mm.speedProg >= moneySpeedCost() && mgA++ < 5000){
          mm.speedProg -= moneySpeedCost();
          mm.speedLv += 1;
        }
      }
      if (mm.multAlloc > 0){
        mm.multProg += mm.multAlloc * moneyMultSecRate() * dt;
        var mgB = 0;
        while (mm.multProg >= moneyMultCost() && mgB++ < 5000){
          mm.multProg -= moneyMultCost();
          mm.multLv += 1;
        }
      }
      var mRate = moneyPerSec();
      if (mRate > 0) mm.current += mRate * dt;
    }

    /* 信仰恢复 / 守矢奇迹 / 隙间微调 */
    stepFaith(dt);
    stepWishes(dt);
    stepHacks(dt);

    /* 魔力与红雾仪式 */
    if (magicUnlocked()){
      var m = gameState.magic;
      m.current = Math.min(magicCapEff(), m.current + m.bars * magicPowerEff() * dt);
      var b = gameState.blood;
      for (i = 0; i < BLOOD_RITUALS.length; i++){
        var rdef = BLOOD_RITUALS[i];
        var rt = b.rituals[rdef.id];
        if (!rt || rt.alloc <= 0 || !ritualUnlocked(rdef.id)) continue;
        rt.progress += rt.alloc * magicPowerEff() * dt;
        var rg = 0;
        while (rt.progress >= ritualCost(rdef.id) && rg++ < 5000){
          rt.progress -= ritualCost(rdef.id);
          rt.level += 1;
          b.total += rdef.yield * bloodYieldMul();
          b.ever += rdef.yield * bloodYieldMul();
        }
      }
    }
  }

  /* 泰坦冷却推进 */
  for (var td = 0; td < TITANS.length; td++){
    var tdefO = TITANS[td];
    var tstO = titanState(tdefO);
    if (tstO.cooldown > 0){
      tstO.cooldown = Math.max(0, tstO.cooldown - sec);
      if (titanCdBefore[tdefO.id] > 0 && tstO.cooldown <= 0) report.titanWoke = true;
    }
  }

  var sakuraRipeBefore = sakuraHarvestable();

  /* 西行妖：离线照常生长 */
  if (sakuraUnlocked()){
    for (var sfo = 0; sfo < SAKURA_FRUITS.length; sfo++){
      var sfod = SAKURA_FRUITS[sfo];
      var sfos = gameState.sakura.fruits[sfod.id];
      if (!sfos || !sfos.active) continue;
      if (gameState.incursion.bestStageEver < sfod.unlockStage) continue;
      if (sfos.maturity < sfos.maxTier){
        sfos.maturity = Math.min(sfos.maxTier, sfos.maturity + sec / SAKURA_GROWTH * sakuraSpeedMul());
      }
    }
  }
  report.sakuraRipe = sakuraHarvestable();
  report.sakuraMature = Math.max(0, report.sakuraRipe - sakuraRipeBefore);
  var titanReadyCnt = 0;
  for (var trc = 0; trc < TITANS.length; trc++){
    if (!zoneUnlocked(TITANS[trc].zone)) continue;
    if (titanState(TITANS[trc]).cooldown <= 0) titanReadyCnt++;
  }
  report.titansReady = titanReadyCnt;

  refreshIdle();
  refreshMagicIdle();

  for (i = 0; i < ALL_IDS.length; i++){
    var kid = ALL_IDS[i];
    var d = gameState.training[kid].level - beforeTrain[kid];
    if (d > 0) report.train.push({ name: TRAINING_DEFS[kid].name, gain: d, level: gameState.training[kid].level });
  }
  for (i = 0; i < NGU_DEFS.length; i++){
    var qid = NGU_DEFS[i].id;
    var dq = gameState.ngu[qid].level - beforeNgu[qid];
    if (dq > 0) report.ngu.push({ name: NGU_DEFS[i].name, gain: dq, level: gameState.ngu[qid].level });
  }
  for (i = 0; i < NGU_MAGIC_DEFS.length; i++){
    var mqid = NGU_MAGIC_DEFS[i].id;
    var mdq = gameState.nguMagic[mqid].level - beforeMgu[mqid];
    if (mdq > 0) report.nguMagic.push({ name: NGU_MAGIC_DEFS[i].name, gain: mdq, level: gameState.nguMagic[mqid].level });
  }
  report.blood = Math.max(0, Math.floor(gameState.blood.total - bloodBefore));
  report.money = Math.max(0, Math.floor(moneyState().current - moneyBefore));
  report.faith = Math.max(0, Math.floor((gameState.faith ? gameState.faith.current : 0) - faithBefore));
  report.wishGain = wishLevelSum() - wishLvBefore;
  report.hackGain = hackLevelSum() - hackLvBefore;

  /* 汇总：修行 / NGU 提升的总等级 */
  report.trainTotal = 0;
  for (i = 0; i < report.train.length; i++) report.trainTotal += report.train[i].gain;
  report.nguTotal = 0;
  for (i = 0; i < report.ngu.length; i++) report.nguTotal += report.ngu[i].gain;
  if (report.nguMagic){
    for (i = 0; i < report.nguMagic.length; i++) report.nguTotal += report.nguMagic[i].gain;
  }
  report.moneyLv = moneyLvBefore + ' → ' + moneyState().speedLv + '/' + moneyState().multLv;
  if (moneyState().pitCd > 0) moneyState().pitCd = Math.max(0, moneyState().pitCd - sec);
  else moneyState().pitCd = 0;

  /* 猩红灵丹冷却：离线照走 */
  if (gameState.blood && gameState.blood.pillCd > 0){
    gameState.blood.pillCd = Math.max(0, gameState.blood.pillCd - sec);
  }

  return report;
}

function showOfflineReport(report){
  var box = E('offline-body');
  var mask = E('offline-modal');
  if (!box || !mask || !report) return;

  var html = '';
  html += '<div class="off-row"><span>离线时长</span><b>' + durStr(report.seconds) + '</b></div>';

  if (report.train.length){
    var t = [];
    for (var i = 0; i < report.train.length; i++) t.push(report.train[i].name + ' +' + report.train[i].gain);
    html += '<div class="off-row"><span>基础修行</span><b>共 +' + (report.trainTotal || 0) + ' 级 · ' + t.join(' · ') + '</b></div>';
  }

  if (report.ngu.length){
    var n = [];
    for (var j = 0; j < report.ngu.length; j++) n.push(report.ngu[j].name + ' +' + report.ngu[j].gain);
    html += '<div class="off-row"><span>NGU</span><b>共 +' + (report.nguTotal || 0) + ' 级 · ' + n.join(' · ') + '</b></div>';
  }

  if (report.nguMagic && report.nguMagic.length){
    var mg = [];
    for (var mgi = 0; mgi < report.nguMagic.length; mgi++) mg.push(report.nguMagic[mgi].name + ' +' + report.nguMagic[mgi].gain);
    html += '<div class="off-row"><span>魔力 NGU</span><b>' + mg.join(' · ') + '</b></div>';
  }

  if (magicUnlocked() && report.blood > 0){
    html += '<div class="off-row"><span>红雾</span><b>+' + fmt(report.blood) + '</b></div>';
  }
  if (report.titansReady > 0){
    html += '<div class="off-row"><span>泰坦</span><b>' + report.titansReady + ' 只已就绪（可挑战）</b></div>';
  } else if (report.titanWoke){
    html += '<div class="off-row"><span>泰坦</span><b>已苏醒</b></div>';
  }
  if (moneyUnlocked()){
    if (report.money > 0) html += '<div class="off-row"><span>赛钱</span><b>+' + fmt(report.money) + '</b></div>';
    if (report.moneyLv && report.moneyLv.indexOf(' → ') >= 0 &&
        report.moneyLv.split(' → ')[0] !== report.moneyLv.split(' → ')[1]){
      html += '<div class="off-row"><span>怀表等级</span><b>' + report.moneyLv + '</b></div>';
    }
  }
  if (faithUnlocked()){
    if (report.faith > 0) html += '<div class="off-row"><span>信仰</span><b>+' + fmt(report.faith) + '</b></div>';
    if (report.wishGain > 0) html += '<div class="off-row"><span>守矢奇迹</span><b>+' + report.wishGain + ' 级</b></div>';
    if (report.hackGain > 0) html += '<div class="off-row"><span>隙间微调</span><b>+' + report.hackGain + ' 级</b></div>';
  }
  if (sakuraUnlocked() && (report.sakuraMature > 0 || report.sakuraRipe > 0)){
    html += '<div class="off-row"><span>西行妖</span><b>' +
      (report.sakuraMature > 0 ? ('新成熟 ' + report.sakuraMature + ' 颗') : '') +
      (report.sakuraMature > 0 && report.sakuraRipe > 0 ? ' · ' : '') +
      '现有 ' + report.sakuraRipe + ' 颗可收获</b></div>';
  }

  html += '<div class="off-note">离线期间不战斗、不冒险，只结算挂机产出。</div>';

  box.innerHTML = html;
  mask.hidden = false;
}

function loadGame(){
  var raw = null;
  try {
    var str = localStorage.getItem(SAVE_KEY);
    if (str) raw = decodeSave(str);
  } catch (err){
    raw = null;
  }
  gameState = raw ? sanitize(raw) : defaultState();
  refreshIdle();
  refreshMagicIdle();

  /* 离线收益：距上次保存超过 30 秒才结算，上限 24 小时 */
  pendingOffline = null;
  if (raw && gameState.meta.lastSaveTime > 0){
    var away = (Date.now() - gameState.meta.lastSaveTime) / 1000;
    if (away > 30) pendingOffline = simulateOffline(away);
  }
}

function copyText(text, okMsg){
  if (!text) { toast('暂无可复制的内容'); return; }

  var done = function(ok){
    if (ok) toast(okMsg || '已复制到剪贴板');
    else toast('复制失败，请手动选择文本复制');
  };

  if (navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(function(){ done(true); }, function(){ done(fallbackCopy(text)); });
  } else {
    done(fallbackCopy(text));
  }
}

function fallbackCopy(text){
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  ta.style.top = '0';
  document.body.appendChild(ta);
  ta.select();
  var ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  document.body.removeChild(ta);
  return ok;
}

function doImport(){
  var box = E('importBox');
  var txt = (box.value || '').trim();
  if (!txt){ toast('请先粘贴存档字符串'); return; }

  var raw = null;
  try {
    raw = decodeSave(txt.replace(/\s+/g, ''));
  } catch (e1){
    try { raw = JSON.parse(txt); } catch (e2){ raw = null; }
  }

  if (!raw || typeof raw !== 'object'){ toast('存档无法识别，请检查是否复制完整'); return; }

  /* 导入前备份当前存档 */
  try { localStorage.setItem(BACKUP_KEY, encodeSave(gameState)); } catch (e) { /* 忽略 */ }

  gameState = sanitize(raw);
  resetTutorialRuntime();
  refreshIdle();
  refreshMagicIdle();
  checkAchievements(true);
  /* 换了存档：所有渲染缓存与脏标记一次性作废，避免沿用旧档的界面状态 */
  invSigCache = '';
  invShellSig = '';
  navLockSig = '';
  storyDirty = true;
  logDirty = true;
  advLogDirty = true;
  syncCheckboxes();
  saveGame(false);
  updateUI();
  showView(gameState.ui.view === 'settings' ? 'settings' : 'training');
  toast('存档已导入');
}

var resetArmedUntil = 0;
var resetTimer = null;

function armReset(){
  var btn = E('btn-reset');

  if (Date.now() < resetArmedUntil){
    hardReset();
    return;
  }

  resetArmedUntil = Date.now() + 4000;
  btn.textContent = '再次点击确认重置';
  btn.disabled = false;

  if (resetTimer) clearTimeout(resetTimer);
  resetTimer = setTimeout(function(){
    resetArmedUntil = 0;
    btn.textContent = '硬重置游戏';
  }, 4100);
}

function hardReset(){
  resetArmedUntil = 0;
  if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }

  var btn = E('btn-reset');
  if (btn) btn.textContent = '硬重置游戏';

  gameState = defaultState();
  resetTutorialRuntime();
  refreshIdle();

  rebirthArmedUntil = 0;
  if (rebirthTimer){ clearTimeout(rebirthTimer); rebirthTimer = null; }
  logDirty = true;

  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ }

  saveAcc = 0;
  lastTick = Date.now();

  E('importBox').value = '';
  syncCheckboxes();
  updateUI();
  showView('training');
  saveGame(false);
  toast('已重置');
}

/* ---------------------------------------------------------
   9. 事件绑定与启动
   --------------------------------------------------------- */

/* =========================================================
   v0.5.6 QoL：物品栏锁定 / 快捷键 · 冒险快捷键 · NGU 均分 · 重生提醒
   ========================================================= */

var invHover = null;   // { where, key }

function itemAtPos(pos){
  if (!pos) return null;
  var inv = gameState.inventory;
  return pos.where === 'bag' ? inv.bag[pos.key] : inv.equipped[pos.key];
}

/** 快捷键目标：鼠标悬停优先，其次当前选中 */
function hotkeyTarget(){
  if (invHover && itemAtPos(invHover)) return invHover;
  var sel = gameState.inventory.selected;
  if (sel && itemAtPos(sel)) return sel;
  return null;
}

function toggleItemLock(where, key){
  var inv = gameState.inventory;
  var item = where === 'bag' ? inv.bag[key] : inv.equipped[key];
  if (!item || isStone(item)){ toast('只有装备可以锁定'); return; }
  item.locked = !item.locked;
  invSigCache = '';
  updateUI();
  toast(item.locked ? ('已锁定「' + itemLabel(item) + '」') : ('已解锁「' + itemLabel(item) + '」'));
}

/** 快捷键 A：用背包里最高阶的可用灵石给这件装备注入一次 */
function hotInjectInto(where, key){
  var inv = gameState.inventory;
  var item = where === 'bag' ? inv.bag[key] : inv.equipped[key];
  if (!item || isStone(item)){ toast('先选一件装备'); return; }

  var cap = boostCapOf(item);
  var best = null;
  var bestIdx = -1;
  for (var i = 0; i < bagSize(); i++){
    var st = inv.bag[i];
    if (!isStone(st) || stoneCount(st) < 1) continue;
    var full = (st.type === 'tough') ? (itemBoostT(item) >= cap.toughness) : (itemBoostP(item) >= cap.power);
    if (full) continue;
    if (!best || (st.tier | 0) > (best.tier | 0)){ best = st; bestIdx = i; }
  }
  if (!best){ toast('背包里没有能注入的灵石（或该装备已强化满）'); return; }

  var label = stoneLabel(best);
  if (!injectStone(item, best)){ toast('注入失败'); return; }
  if (stoneCount(best) <= 0) inv.bag[bestIdx] = null;
  invSigCache = '';
  invShellSig = '';
  updateUI();
  toast('已注入 ' + label + ' 到「' + itemLabel(item) + '」');
}

/** 快捷键 D：把同名未锁定装备全部合进这一件 */
function hotMergeInto(where, key){
  var n = mergeSameAt(where, key);
  invSigCache = '';
  invShellSig = '';
  updateUI();
  toast(n > 0 ? ('已合并 ' + n + ' 件同名装备') : '没有可合并的同名装备');
}

function isTypingTarget(el){
  if (!el) return false;
  var tag = (el.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return el.isContentEditable === true;
}

/* ---------- 冒险：数字键 1~7 / Q / ←→ ---------- */
function toggleAdventureIdle(){
  var a = gameState.adventure;
  a.idle = !a.idle;
  var box = E('adv-idle');
  if (box && box.checked !== a.idle) box.checked = a.idle;
  pushAdvLog(a.idle ? '切换为挂机模式' : '切换为手动模式', '');
  toast(a.idle ? '挂机模式（AI 自动放招）' : '手操模式（自己按技能）');
  updateUI();
}

function castSkillByIndex(n){
  var list = [];
  for (var i = 0; i < ADV_SKILLS.length; i++){
    var sk = ADV_SKILLS[i];
    if (sk.unlockStage && gameState.incursion.bestStageEver < sk.unlockStage) continue;
    list.push(sk);
  }
  var sk2 = list[n - 1];
  if (!sk2){ toast('没有第 ' + n + ' 个技能'); return; }
  if (gameState.adventure.idle){
    toast('挂机模式下技能会自动释放（按 Q 切手操）');
    return;
  }
  if (!skillReady(sk2.id)){ toast('「' + sk2.name + '」还在冷却'); return; }
  if (useSkill(sk2.id)) updateUI();
}

/* ---------- NGU：闲置均分 ---------- */
function spreadNguIdle(mode){
  var isMagic = (mode === 'magic');
  if (isMagic && !nguMagicUnlocked()){ toast('历史击败第 ' + MNGU_UNLOCK_STAGE + ' 关后解锁魔力 NGU'); return; }
  if (!isMagic && !nguUnlocked()){ toast('历史击败第 ' + NGU_UNLOCK_STAGE + ' 关后解锁 NGU'); return; }

  var defs = isMagic ? NGU_MAGIC_DEFS : NGU_DEFS;
  var store = isMagic ? gameState.nguMagic : gameState.ngu;
  var idle = Math.floor(isMagic ? gameState.magic.idle : gameState.energy.idle);
  if (idle < 1){ toast('没有闲置' + (isMagic ? '魔力' : '灵力')); return; }

  var n = defs.length;
  var each = Math.floor(idle / n);
  var rest = idle - each * n;

  for (var i = 0; i < n; i++){
    var tt = store[defs[i].id];
    if (!tt) continue;
    var add = each + (i < rest ? 1 : 0);
    if (add > 0) tt.alloc = (tt.alloc || 0) + add;
  }

  if (isMagic) refreshMagicIdle(); else refreshIdle();
  updateUI();
  toast('已把 ' + fmt(idle) + ' 点' + (isMagic ? '魔力' : '灵力') + '均分到 ' + n + ' 项 NGU');
}

/* ---------- 重生前的未收割提醒 ---------- */
function rebirthPendingList(){
  var out = [];

  var b = gameState.blood;
  if (b && (b.pillCd || 0) <= 0 && (b.total || 0) >= 500){
    out.push('猩红灵丹已冷却（红雾 ' + fmt(b.total) + '）——轮回会清空红雾，先吞一颗？');
  }

  if (moneyUnlocked()){
    var m = moneyState();
    if ((m.pitCd || 0) <= 0 && (m.current || 0) >= PIT_BASE){
      out.push('博丽赛钱箱已冷却（赛钱 ' + fmt(m.current) + '）——先投一把再走？');
    }
  }

  if (sakuraUnlocked()){
    var ripe = sakuraHarvestable();
    if (ripe > 0) out.push('西行妖有 ' + ripe + ' 颗果实成熟待收');
  }

  for (var i = 0; i < TITANS.length; i++){
    var td = TITANS[i];
    var z = ZONES[td.zone];
    if (!z) continue;
    if (gameState.incursion.bestStageEver < (z.unlockStage || 0)) continue;
    var st = titanState(td);
    if ((st.cooldown || 0) > 0) continue;
    if (st.autoKill) continue;
    out.push('泰坦「' + td.name + '」已苏醒，还没打');
    break;
  }

  return out;
}

function refreshRebirthWarn(){
  var box = E('rebirth-warn');
  if (!box) return;
  var list = rebirthPendingList();
  if (!list.length){
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  var html = '<div class="rw-title">⚠ 轮回前还有这些没收割（轮回后红雾 / 果实状态会重置）</div>';
  for (var i = 0; i < list.length; i++){
    html += '<div class="rw-item">· ' + escapeHtml(list[i]) + '</div>';
  }
  box.innerHTML = html;
  box.hidden = false;
}

/* ---------- AP 便捷功能门槛 ---------- */
function qolBatchUnlocked(){ return selloutHas('qol_batch'); }
function qolHackMs(){ return selloutHas('hack_milestone'); }
function qolInspectUnlocked(){ return selloutHas('inspect'); }

function syncQolInventory(){
  var on = qolBatchUnlocked();
  var mergeBtn = E('btn-merge-all');
  var boostBtn = E('btn-boost-all');
  var lock = E('qol-batch-lock');
  if (mergeBtn) mergeBtn.hidden = !on;
  if (boostBtn) boostBtn.hidden = !on;
  if (lock) lock.hidden = on;
}

/* ---------- 右键：+ 补满到单 tick 上限 / − 清空该条目 ---------- */
function allocRowOf(btn){
  var row = btn.closest('.trow');
  if (row){
    var cls = ' ' + row.className + ' ';
    if (cls.indexOf(' nguMagic ') >= 0) return { kind:'nguMagic', key: row.dataset.id };
    if (cls.indexOf(' ngu ') >= 0)      return { kind:'ngu', key: row.dataset.id };
    if (cls.indexOf(' blood ') >= 0)    return { kind:'ritual', key: row.dataset.id };
    if (cls.indexOf(' atk ') >= 0 || cls.indexOf(' def ') >= 0) return { kind:'train', key: row.dataset.id };
    return null;
  }

  var moneyRow = btn.closest('.money-row');
  if (moneyRow && moneyRow.dataset.kind && btn.dataset.moneyAct) return { kind:'money', key: moneyRow.dataset.kind };
  if (moneyRow && moneyRow.dataset.pool && btn.dataset.poolAct) return { kind:'wishpool', key: moneyRow.dataset.pool };

  var hackRow = btn.closest('.wish-row');
  if (hackRow && hackRow.dataset.hack && btn.dataset.hackAct) return { kind:'hack', key: hackRow.dataset.hack };

  return null;
}

/** 右键 +：补满到单 tick 上限（等同「上限」按钮） */
function allocFillMax(row){
  switch (row.kind){
    case 'train':    capAlloc(row.key); break;
    case 'ngu':      nguCap(row.key); break;
    case 'nguMagic': nguMagicCap(row.key); break;
    case 'ritual':   ritualCap(row.key); break;
    case 'money':    moneyCap(row.key); break;
    case 'wishpool': wishPoolAct(row.key, 'cap'); break;
    case 'hack':     hackCap(row.key); break;
  }
  updateUI();
}

/** 右键 −：清空该条目已分配的全部资源 */
function allocClearAll(row){
  var cleared = 0;
  switch (row.kind){
    case 'train': {
      var tt = gameState.training[row.key];
      if (tt){ cleared = tt.alloc || 0; tt.alloc = 0; }
      /* 开了攻防同步：另一侧也一起清空，别留一半 */
      if (gameState.trainSync){
        var mrid = mirrorTrainId(row.key);
        var mt = mrid ? gameState.training[mrid] : null;
        if (mt && mt.alloc > 0){ cleared += mt.alloc; mt.alloc = 0; }
      }
      refreshIdle();
      break;
    }
    case 'ngu': {
      var nt = gameState.ngu[row.key];
      if (nt){ cleared = nt.alloc || 0; nt.alloc = 0; refreshIdle(); }
      break;
    }
    case 'nguMagic': {
      var mt = gameState.nguMagic[row.key];
      if (mt){ cleared = mt.alloc || 0; mt.alloc = 0; refreshMagicIdle(); }
      break;
    }
    case 'ritual': {
      var rt = gameState.blood.rituals[row.key];
      if (rt){ cleared = rt.alloc || 0; rt.alloc = 0; refreshMagicIdle(); }
      break;
    }
    case 'money': {
      var m = moneyState();
      if (row.key === 'speed'){ cleared = m.speedAlloc || 0; m.speedAlloc = 0; refreshIdle(); }
      else { cleared = m.multAlloc || 0; m.multAlloc = 0; refreshMagicIdle(); }
      break;
    }
    case 'wishpool': {
      cleared = wishPoolValue(row.key);
      wishPoolSet(row.key, 0);
      break;
    }
    case 'hack': {
      cleared = hackAllocLv(row.key);
      gameState.hack.alloc[row.key] = 0;
      refreshFaithIdle();
      break;
    }
  }
  if (cleared > 0) toast('已清空 ' + fmt(cleared) + ' 点分配');
  else toast('这一项本来就没有分配');
  updateUI();
}

function bindAllocRightClick(){
  document.addEventListener('contextmenu', function(ev){
    var btn = ev.target.closest('button[data-act="add"], button[data-act="sub"], button[data-money-act], button[data-pool-act], button[data-hack-act]');
    if (!btn) return;
    if (isTypingTarget(ev.target)) return;

    var row = allocRowOf(btn);
    if (!row) return;                       // 不是分配按钮（例如西行妖的食用/转种子）
    ev.preventDefault();

    var isAdd = (btn.dataset.act === 'add' || btn.dataset.moneyAct === 'add' ||
                 btn.dataset.poolAct === 'add' || btn.dataset.hackAct === 'add');
    if (isAdd) allocFillMax(row);
    else allocClearAll(row);
  });
}

/* ---------- 配装改名 ---------- */
function renameLoadout(idx){
  if (idx < 0 || idx > 2) return;
  var names = gameState.inventory.loadoutNames;
  if (!names || names.length !== 3) names = gameState.inventory.loadoutNames = ['方案 1', '方案 2', '方案 3'];
  var cur = names[idx] || ('方案 ' + (idx + 1));
  var s = window.prompt('给第 ' + (idx + 1) + ' 套配装起个名字（最多 12 字）', cur);
  if (s === null) return;
  var v = String(s).trim().slice(0, 12);
  if (!v) v = '方案 ' + (idx + 1);
  names[idx] = v;
  loadoutSig = '';
  updateLoadoutBar();
  saveGame(true);
  toast('第 ' + (idx + 1) + ' 套配装已命名为「' + v + '」');
}

/* ---------- 全局回收 ---------- */
function hotReclaim(kind){
  if (kind === 'energy'){ reclaimAll(); updateUI(); return; }
  if (kind === 'magic'){ reclaimMagic(); updateUI(); return; }
  if (kind === 'faith'){
    if (!faithUnlocked()){ toast('历史击败第 ' + FAITH_UNLOCK_STAGE + ' 关后解锁信仰'); return; }
    var n = calcFaithUsed();
    reclaimFaith();
    updateUI();
    toast(n > 0 ? ('已回收 ' + fmt(n) + ' 点信仰') : '当前没有已分配的信仰');
  }
}

/* ---------- 数字格式切换 ---------- */
function markNumFmt(){
  var btns = document.querySelectorAll('[data-numfmt]');
  var cur = numFmtMode();
  for (var i = 0; i < btns.length; i++){
    btns[i].classList.toggle('on', btns[i].dataset.numfmt === cur);
  }
  var hint = E('numfmt-hint');
  if (hint){
    hint.textContent = (cur === 'sci')
      ? '科学计数法示例：12,340 · 1.23E+06 · 1.00E+15'
      : '字母缩写示例：1,234 · 12.34K · 999.99T · 1.23Qa';
  }
}

function setNumFmt(mode){
  gameState.ui.numFmt = (mode === 'sci') ? 'sci' : 'suffix';
  markNumFmt();
  invSigCache = '';
  invShellSig = '';
  updateUI();
  saveGame(true);
  toast('数字格式：' + (gameState.ui.numFmt === 'sci' ? '科学计数法' : '字母缩写'));
}

/* ---------- 快捷键速查弹窗 ---------- */
function openHotkeyModal(){
  var mask = E('hotkey-modal');
  if (!mask){ toast('快捷键：D 合并 / A 强化 / L 锁定 / 1-7 技能 / Q 挂机 / R T Y 回收'); return; }
  mask.hidden = false;
}

function closeHotkeyModal(){
  var mask = E('hotkey-modal');
  if (mask) mask.hidden = true;
}

/* ---------- 全局键盘快捷键 ---------- */
function bindGlobalHotkeys(){
  document.addEventListener('keydown', function(ev){
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (isTypingTarget(ev.target)) return;

    var view = gameState.ui.view;
    var key = ev.key;

    if (key === 'Escape'){
      var pop = E('help-popover');
      if (pop && !pop.hidden){ closeHelp(); ev.preventDefault(); return; }
    }

    /* 物品栏：D 合并 / A 注灵石 / L 锁定 */
    if (view === 'inventory'){
      var hot = hotkeyTarget();
      if (key === 'd' || key === 'D'){
        if (!hot){ toast('先把鼠标移到一件装备上'); return; }
        ev.preventDefault();
        hotMergeInto(hot.where, hot.key);
        return;
      }
      if (key === 'a' || key === 'A'){
        if (!hot){ toast('先把鼠标移到一件装备上'); return; }
        ev.preventDefault();
        hotInjectInto(hot.where, hot.key);
        return;
      }
      if (key === 'l' || key === 'L'){
        if (!hot){ toast('先把鼠标移到一件装备上'); return; }
        ev.preventDefault();
        toggleItemLock(hot.where, hot.key);
        return;
      }
    }

    /* 全局回收：R 灵力 / T 魔力 / Y 信仰 */
    if (key === 'r' || key === 'R'){ ev.preventDefault(); hotReclaim('energy'); return; }
    if (key === 't' || key === 'T'){ ev.preventDefault(); hotReclaim('magic'); return; }
    if (key === 'y' || key === 'Y'){ ev.preventDefault(); hotReclaim('faith'); return; }

    /* 冒险：1~7 技能 / Q 挂机切换 / ←→ 换图 */
    if (view === 'adventure'){
      if (key >= '1' && key <= '7'){
        ev.preventDefault();
        castSkillByIndex(parseInt(key, 10));
        return;
      }
      if (key === 'q' || key === 'Q'){
        ev.preventDefault();
        toggleAdventureIdle();
        return;
      }
      if (key === 'ArrowLeft'){ ev.preventDefault(); switchZone(-1); updateUI(); return; }
      if (key === 'ArrowRight'){ ev.preventDefault(); switchZone(1); updateUI(); return; }
    }
  });

  /* 悬停追踪：给装备槽与背包格子挂 mouseover */
  var slots = E('equip-slots');
  if (slots) slots.addEventListener('mouseover', function(ev){
    var node = ev.target.closest('.slot');
    invHover = node ? { where:'equip', key: node.dataset.slot } : null;
  });
  var bag = E('bag-grid');
  if (bag) bag.addEventListener('mouseover', function(ev){
    var node = ev.target.closest('.bag-cell');
    invHover = node ? { where:'bag', key: parseInt(node.dataset.index, 10) } : null;
  });

  bindAllocRightClick();
}

/* =========================================================
   v0.5.8 新手引导：目标清单 · 解锁横幅 · [?] 面板说明
   ========================================================= */

function tutState(){
  if (!gameState.tutorial || typeof gameState.tutorial !== 'object'){
    gameState.tutorial = { checklistDismissed:false, checklistCollapsed:false, seenUnlockTips:{} };
  }
  if (!gameState.tutorial.seenUnlockTips || typeof gameState.tutorial.seenUnlockTips !== 'object'){
    gameState.tutorial.seenUnlockTips = {};
  }
  return gameState.tutorial;
}

/** 按某个状态对象（可能是正在 sanitize 的存档）算出已解锁的节点 key */
function tutUnlockedKeys(st){
  st = st || gameState;
  var keys = [];
  var best = (st.incursion ? st.incursion.bestStageEver : 0) | 0;
  var t4k = 0;
  if (st.adventure && st.adventure.titans && TITANS[3]){
    var ts = st.adventure.titans[TITANS[3].id];
    t4k = ts ? (ts.kills | 0) : 0;
  }
  var wishSum = 0;
  if (st.wish && st.wish.lv){ for (var k in st.wish.lv) wishSum += (st.wish.lv[k] | 0); }
  var rebirthCount = (st.rebirth && st.rebirth.count) ? (st.rebirth.count | 0) : 0;

  if (best >= 5 || rebirthCount >= 1) keys.push('rebirth5');
  if (best >= 10) keys.push('adv10');
  if (best >= MAGIC_UNLOCK_STAGE) keys.push('blood25');
  if (best >= 32) keys.push('titan32');
  if (best >= NGU_UNLOCK_STAGE) keys.push('ngu38');
  if (best >= CHAL_UNLOCK_STAGE) keys.push('chal42');
  if (best >= SAKURA_UNLOCK_STAGE) keys.push('sakura45');
  if (best >= MNGU_UNLOCK_STAGE) keys.push('mngu50');
  if (best >= MONEY_UNLOCK_STAGE) keys.push('money55');
  if (best >= PIT_UNLOCK_STAGE) keys.push('pit65');
  if (best >= FAITH_UNLOCK_STAGE) keys.push('faith102');
  if (best >= WISH_UNLOCK_STAGE && t4k >= 1) keys.push('wish104');
  if (best >= HACK_UNLOCK_STAGE && wishSum >= 3) keys.push('hack115');
  return keys;
}

/* ---------- 模块一：新手目标清单 ---------- */
function tutStepDefs(){
  return [
    {
      id:'s1',
      text:'在「基础修行」分配灵力，并在「异变推图」击败第 1 关 Boss',
      done:function(){ return gameState.incursion.bestStageEver >= 1; },
      go:function(){
        var v = gameState.ui.view;
        showView((v === 'training' && gameState.incursion.bestStageEver < 1) ? 'incursion' : 'training');
      }
    },
    {
      id:'s2',
      text:'推至第 5 关解锁「异变轮回」，完成首次重生（×1.6 也算）',
      done:function(){ return (gameState.rebirth.count | 0) >= 1; },
      go:function(){ showView(gameState.incursion.rebirthUnlocked ? 'rebirth' : 'incursion'); }
    },
    {
      id:'s3',
      text:'前往「花费经验」购买至少 1 次灵力上限 / 恢复 / 效率',
      done:function(){
        var q = gameState.expShop.purchased || {};
        return ((q.cap | 0) + (q.bars | 0) + (q.power | 0)) >= 1;
      },
      go:function(){
        showView('expShop');
        if (typeof setShopTab === 'function') setShopTab('energy');
      }
    },
    {
      id:'s4',
      text:'推至第 10 关进入「幻想乡冒险」，拿到装备并穿戴或合并',
      done:function(){
        if (gameState.incursion.bestStageEver < 10) return false;
        var inv = gameState.inventory;
        for (var i = 0; i < EQUIP_SLOT_IDS.length; i++){
          if (inv.equipped[EQUIP_SLOT_IDS[i]]) return true;
        }
        for (var b = 0; b < bagSize(); b++){
          var it = inv.bag[b];
          if (it && !isStone(it) && (it.level | 0) >= 1) return true;
        }
        for (var c in gameState.collection){
          if ((gameState.collection[c] | 0) >= 1) return true;
        }
        return false;
      },
      go:function(){
        if (gameState.incursion.bestStageEver < 10){ showView('incursion'); return; }
        var any = false;
        for (var c in gameState.collection) if ((gameState.collection[c] | 0) >= 1) any = true;
        showView(any ? 'inventory' : 'adventure');
      }
    }
  ];
}

var tutRefs = { built:false, gradToastAt:0, gradTimer:null };

/** 清掉毕业时的临时运行时状态（硬重置 / 导入新档 / 手动隐藏 / 重新显示时都要调） */
function resetTutorialRuntime(){
  if (tutRefs.gradTimer){
    clearTimeout(tutRefs.gradTimer);
    tutRefs.gradTimer = null;
  }
  tutRefs.gradToastAt = 0;
  var title = E('tut-title');
  if (title) title.classList.remove('done');
}

function tutCompletedCount(){
  var defs = tutStepDefs();
  var n = 0;
  for (var i = 0; i < defs.length; i++) if (defs[i].done()) n++;
  return n;
}

function buildTutChecklist(){
  var body = E('tut-body');
  if (!body || tutRefs.built) return;
  body.innerHTML = '';

  tutStepDefs().forEach(function(step, idx){
    var row = document.createElement('div');
    row.className = 'tut-row';
    row.dataset.step = step.id;
    row.innerHTML =
      '<span class="tut-box"></span>' +
      '<span class="tut-text">' + (idx + 1) + '. ' + step.text + '</span>' +
      '<button class="btn btn-mini tut-go" data-tut-go="' + step.id + '">前往</button>';
    body.appendChild(row);
  });

  body.addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-tut-go]');
    if (!b) return;
    var defs = tutStepDefs();
    for (var i = 0; i < defs.length; i++){
      if (defs[i].id === b.dataset.tutGo){ defs[i].go(); break; }
    }
  });

  tutRefs.built = true;
}

/** 清单与横幅的每帧刷新（只在需要时改 DOM） */
/** 设置页：重新显示新手清单 */
function tutRestoreChecklist(){
  var st = tutState();
  st.checklistDismissed = false;
  st.checklistCollapsed = false;
  st.checklistManual = true;
  resetTutorialRuntime();
  refreshTutorial();
  saveGame(true);
  toast('新手目标清单已重新显示');
}

function refreshTutorial(){
  var st = tutState();
  var box = E('tut-checklist');
  if (!box) return;

  buildTutChecklist();

  var done = tutCompletedCount();
  var total = tutStepDefs().length;
  var best = gameState.incursion.bestStageEver | 0;

  /* 太后期还没做完：自动隐藏，别长期占屏（玩家手动叫回来的除外） */
  if (!st.checklistDismissed && !st.checklistManual && done < total && best >= 25){
    st.checklistDismissed = true;
  }

  /* 4 步首次全完成：短暂变绿 + 提示 + 收起 */
  if (!st.checklistDismissed && done >= total){
    var title = E('tut-title');
    if (title){
      title.classList.add('done');
      setText(title, '新手目标已全部完成！随时可在各面板右上角点 [?] 查看攻略');
    }
    if (!tutRefs.gradToastAt){
      tutRefs.gradToastAt = Date.now();

      /* 毕业即代表 5 关轮回与 10 关冒险都经历过了：两条横幅一并标已读，
         免得清单刚收起就反手弹出「新解锁【幻想乡冒险与物品栏】」 */
      st.seenUnlockTips.rebirth5 = true;
      st.seenUnlockTips.adv10 = true;

      toast('新手目标已毕业！');
      tutRefs.gradTimer = setTimeout(function(){
        tutRefs.gradTimer = null;
        var s2 = tutState();
        s2.checklistDismissed = true;
        s2.checklistManual = false;
        s2.seenUnlockTips.rebirth5 = true;
        s2.seenUnlockTips.adv10 = true;
        refreshTutorial();
        saveGame(true);
      }, 3500);
    }
  }

  if (st.checklistDismissed){
    box.hidden = true;
  } else {
    box.hidden = false;
    box.classList.toggle('collapsed', !!st.checklistCollapsed);

    var title2 = E('tut-title');
    if (title2 && !title2.classList.contains('done')){
      setText(title2, '新手目标清单（已完成 ' + done + ' / ' + total + '）');
    }
    var colBtn = E('btn-tut-collapse');
    if (colBtn) colBtn.textContent = st.checklistCollapsed ? '展开' : '收起';

    var body = E('tut-body');
    if (body) body.hidden = !!st.checklistCollapsed;

    var defs = tutStepDefs();
    for (var i = 0; i < defs.length; i++){
      var row = box.querySelector('.tut-row[data-step="' + defs[i].id + '"]');
      if (!row) continue;
      var on = defs[i].done();
      row.classList.toggle('done', on);
      var boxEl = row.querySelector('.tut-box');
      if (boxEl) boxEl.textContent = on ? '✓' : '';
    }
  }

  refreshTutBanner();
}

/* ---------- 模块二：关键节点解锁横幅 ---------- */
function tutBannerNodes(){
  var best = gameState.incursion.bestStageEver | 0;
  var dismissed = tutState().checklistDismissed;
  return [
    { key:'rebirth5', on: dismissed && best >= 5, view:'rebirth',
      text:'新解锁【异变轮回】：打不动 Boss 时可在左栏点「异变轮回」重生换取永久倍率！' },
    { key:'adv10', on: dismissed && best >= 10, view:'adventure',
      text:'新解锁【幻想乡冒险与物品栏】：去中栏「幻想乡冒险」挂机刷装备，同名可合并至 Lv.100！' },
    { key:'blood25', on: magicUnlocked(), view:'blood',
      text:'新解锁【魔力与红雾仪式】：左栏蓝条亮起了！去「红雾仪式」分入魔力熬红茶换永久灵丹！' },
    { key:'titan32', on: best >= 32, view:'adventure',
      text:'新解锁【1 号泰坦 · 雾雨魔理沙】：去「幻想乡冒险」切到 4 号图击败定时泰坦，拿 AP 与强力装备！' },
    { key:'ngu38', on: nguUnlocked(), view:'ngu',
      text:'新解锁【幻想乡 NGU（灵力）】：多余灵力别闲着，投进「NGU」养永久全局倍率，重生绝不清零！' },
    { key:'chal42', on: challengeUnlocked(), view:'rebirth',
      text:'新解锁【东方挑战模式】：入口在左栏「异变轮回」页面最下方，完成挑战拿永久全局加成！' },
    { key:'sakura45', on: sakuraUnlocked(), view:'sakura',
      text:'新解锁【西行妖】：冥界樱树开始自动结果了（离线照长）！吃掉加属性，转种子给果实升阶！' },
    { key:'mngu50', on: nguMagicUnlocked(), view:'ngu',
      text:'新解锁【魔力 NGU & 2 号泰坦】：现在可以在「NGU」第 2 个页签用魔力挂永久加速与掉率了！' },
    { key:'money55', on: moneyUnlocked(), view:'money',
      text:'新解锁【咲夜怀表】：去「怀表与赛钱」把多余灵/魔力灌进怀表印赛钱，为 65 关赛钱箱攒资本！' },
    { key:'pit65', on: pitUnlocked(), view:'money',
      text:'新解锁【博丽赛钱箱】：攒够一大笔赛钱后去「怀表与赛钱」一发入魂（冷却跨重生，投完再轮回）！' },
    { key:'faith102', on: faithUnlocked(), view:'wish',
      text:'新解锁【第三资源 · 信仰（紫条）】：突破地底之门！左栏紫条已通电，104 关后即可驱动守矢奇迹！' },
    { key:'wish104', on: wishUnlocked(), view:'wish',
      text:'新解锁【守矢奇迹】：在「信仰与奇迹」三池同投研究永久黑科技（信仰权重最高，别只堆灵魔）！' },
    { key:'hack115', on: hackUnlocked(), view:'wish',
      text:'新解锁【隙间微调】：去「信仰与奇迹 → 隙间微调」页签把信仰直接变成线性 + 里程碑乘区！' }
  ];
}

var tutBannerCur = null;

function refreshTutBanner(){
  var box = E('tut-unlock-banner');
  if (!box) return;
  var st = tutState();
  var nodes = tutBannerNodes();

  /* 取阶段最高的一条未读 */
  var pick = null;
  for (var i = 0; i < nodes.length; i++){
    if (!nodes[i].on) continue;
    if (st.seenUnlockTips[nodes[i].key]) continue;
    pick = nodes[i];
  }

  tutBannerCur = pick;
  if (!pick){ box.hidden = true; return; }

  box.hidden = false;
  setText(E('tut-banner-text'), pick.text);
}

function markTutSeen(key){
  if (!key) return;
  var st = tutState();
  if (st.seenUnlockTips[key]) return;

  /* 它更早的阶段节点一并标为已读：一次关卡跳跃只出一条，不刷屏 */
  var nodes = tutBannerNodes();
  var idx = -1;
  for (var i = 0; i < nodes.length; i++){
    if (nodes[i].key === key){ idx = i; break; }
  }
  if (idx >= 0){
    for (var j = 0; j <= idx; j++) st.seenUnlockTips[nodes[j].key] = true;
  } else {
    st.seenUnlockTips[key] = true;
  }

  saveGame(true);
  refreshTutorial();
}

/** 玩家自己点进目标页面时自动把对应横幅标为已读 */
function tutMarkSeenForView(name){
  if (!name) return;
  var nodes = tutBannerNodes();
  for (var i = 0; i < nodes.length; i++){
    if (!nodes[i].on) continue;
    if (nodes[i].view !== name) continue;
    markTutSeen(nodes[i].key);
  }
}

function tutBannerGo(){
  if (!tutBannerCur) return;
  var node = tutBannerCur;
  markTutSeen(node.key);
  showView(node.view);
  if (node.key === 'ngu38'){ if (typeof switchNguTab === 'function') switchNguTab('energy'); }
  if (node.key === 'mngu50'){ if (typeof switchNguTab === 'function') switchNguTab('magic'); }
  if (node.key === 'wish104'){ if (typeof wishTabSwitch === 'function') wishTabSwitch('wish'); }
  if (node.key === 'hack115'){ if (typeof wishTabSwitch === 'function') wishTabSwitch('hack'); }
  if (node.key === 'chal42'){
    var card = E('challenge-card');
    if (card && card.scrollIntoView) card.scrollIntoView({ block:'center' });
  }
  updateUI();
}

/* ---------- 模块三：面板 [?] 说明浮窗 ---------- */
var helpOpenKey = null;

function helpBtnHtml(key){
  return '<button class="btn btn-mini btn-help" data-help="' + key + '" title="这一页怎么玩">?</button>';
}

function buildHelpButtons(){
  for (var i = 0; i < VIEW_IDS.length; i++){
    var id = VIEW_IDS[i];
    var view = E('view-' + id);
    if (!view || !HELP_TEXTS[id]) continue;
    if (view.querySelector('.btn-help[data-help="' + id + '"]')) continue;

    if (id === 'training') continue;   // 基础修行用工具栏那个，避免重复
    var title = view.querySelector('.block-title');
    if (title){
      var btn = document.createElement('button');
      btn.className = 'btn btn-mini btn-help';
      btn.setAttribute('data-help', id);
      btn.title = '这一页怎么玩';
      btn.textContent = '?';
      title.appendChild(btn);
    }
  }

  /* 特例 1：基础修行没有 view 级标题，挂到工具栏最右 */
  var tt = document.querySelector('#view-training .train-toolbar');
  if (tt && !tt.querySelector('.btn-help')){
    var b2 = document.createElement('button');
    b2.className = 'btn btn-mini btn-help';
    b2.setAttribute('data-help', 'training');
    b2.title = '这一页怎么玩';
    b2.textContent = '?';
    tt.appendChild(b2);
  }

  /* 特例 2：挑战模式卡片 */
  var chCard = E('challenge-card');
  if (chCard && HELP_TEXTS.challenge){
    var chTitle = chCard.querySelector('.card-title');
    if (chTitle && !chTitle.querySelector('.btn-help')){
      var b3 = document.createElement('button');
      b3.className = 'btn btn-mini btn-help';
      b3.setAttribute('data-help', 'challenge');
      b3.title = '挑战模式怎么玩';
      b3.textContent = '?';
      chTitle.appendChild(b3);
    }
  }

  /* 特例 3：赛钱箱卡片 */
  if (HELP_TEXTS.pit){
    var cards = document.querySelectorAll('#view-money .card-title');
    for (var ci = 0; ci < cards.length; ci++){
      if (cards[ci].textContent.indexOf('博丽赛钱箱') < 0) continue;
      if (cards[ci].querySelector('.btn-help')) continue;
      var b4 = document.createElement('button');
      b4.className = 'btn btn-mini btn-help';
      b4.setAttribute('data-help', 'pit');
      b4.title = '赛钱箱怎么玩';
      b4.textContent = '?';
      cards[ci].appendChild(b4);
    }
  }
}

function positionHelpPopover(btn){
  var pop = E('help-popover');
  if (!pop || !btn) return;

  /* 窄屏直接固定居中，避免被左右裁切 */
  if (window.innerWidth <= 860){
    pop.style.left = '12px';
    pop.style.right = '12px';
    pop.style.top = '64px';
    pop.style.width = 'auto';
    return;
  }

  var r = btn.getBoundingClientRect();
  var w = Math.min(420, Math.max(260, window.innerWidth - 24));
  pop.style.width = w + 'px';
  pop.style.right = 'auto';

  var left = r.right - w;
  left = Math.max(12, Math.min(left, window.innerWidth - w - 12));
  var top = r.bottom + 6;
  var estH = 240;
  if (top + estH > window.innerHeight - 12) top = Math.max(12, r.top - estH - 6);

  pop.style.left = left + 'px';
  pop.style.top = top + 'px';
}

function openHelp(key, btn){
  var pop = E('help-popover');
  var data = HELP_TEXTS[key];
  if (!pop || !data) return;

  /* 再点同一个按钮 = 收起 */
  if (helpOpenKey === key && !pop.hidden){ closeHelp(); return; }
  helpOpenKey = key;

  setText(E('hp-title'), data.t || '说明');
  var body = E('hp-body');
  if (body){
    var html = '';
    for (var i = 0; i < data.b.length; i++){
      html += '<div class="hp-line">' + data.b[i] + '</div>';
    }
    body.innerHTML = html;
  }
  pop.hidden = false;
  positionHelpPopover(btn);
}

function closeHelp(){
  var pop = E('help-popover');
  if (pop) pop.hidden = true;
  helpOpenKey = null;
}

/* =========================================================
   v0.6.0 游戏信息（Info）总枢纽
   ========================================================= */

var INFO_PAGES = ['author', 'ach', 'stats', 'settings', 'guide', 'log', 'detail', 'credits'];
var infoPage = 'author';

var INFO_DETAIL_SRC = ['装备', '套装', 'NGU', '成就', '西行妖', '红雾', '挑战', '奇迹', '微调', '特殊（土豪）'];

var infoRefs = { built:false, detailRefs:[], quip:'' };

function infoPageEl(page){ return E('info-page-' + page); }

/** 把旧的成就 / 设置视图内容搬进信息页（DOM 搬移，ID 与事件全部保留） */
function initInfoHub(){
  /* 成就列表 + 统计面板 */
  var listPanel = E('ach-list-panel');
  if (listPanel && infoPageEl('ach')) infoPageEl('ach').appendChild(listPanel);

  var statsPanel = E('ach-stats-panel');
  if (statsPanel && infoPageEl('stats')) infoPageEl('stats').appendChild(statsPanel);

  /* 这两个面板原本靠成就页签切显隐，页签删掉后必须手动解锁，
     否则「杂项统计」整页是空的 */
  if (listPanel) listPanel.hidden = false;
  if (statsPanel) statsPanel.hidden = false;

  /* 去掉旧的成就 / 统计页签（菜单已经接管） */
  var achTabs = document.querySelector('#view-achievements .ach-tabs');
  if (achTabs && achTabs.parentNode) achTabs.parentNode.removeChild(achTabs);

  /* 设置页的所有卡片 */
  var setView = E('view-settings');
  var host = infoPageEl('settings');
  if (setView && host){
    var kids = Array.prototype.slice.call(setView.children);
    for (var i = 0; i < kids.length; i++){
      if (kids[i].classList && kids[i].classList.contains('block-title')) continue;
      host.appendChild(kids[i]);
    }
  }

  buildInfoDetail();
  infoRefs.built = true;
}

function switchInfoPage(page){
  if (INFO_PAGES.indexOf(page) < 0) page = 'author';
  infoPage = page;

  for (var i = 0; i < INFO_PAGES.length; i++){
    var el = infoPageEl(INFO_PAGES[i]);
    if (el) el.hidden = (INFO_PAGES[i] !== page);
  }

  var tabs = document.querySelectorAll('[data-info]');
  for (var j = 0; j < tabs.length; j++){
    tabs[j].classList.toggle('on', tabs[j].dataset.info === page);
  }

  /* 成就 / 统计两个面板永远保持可见（分属两个子页，不再互斥） */
  var lp = E('ach-list-panel');
  if (lp) lp.hidden = false;
  var sp = E('ach-stats-panel');
  if (sp) sp.hidden = false;

  if (page === 'ach'){ achTab = 'list'; }
  if (page === 'stats'){
    achTab = 'stats';
    renderAchStats();
    refreshStatsValues();
  }
  if (page === 'settings') refreshSettings();
  if (page === 'log') renderInfoLog(true);
  if (page === 'detail') renderInfoDetail();
  if (page === 'author') refreshFreeApButton();
}

function openInfo(page){
  closeHelp();
  gameState.ui.view = 'info';
  switchInfoPage(page || infoPage);
  showInfoShell();
}

/** 显示 info 视图（不走 showView，避免递归） */
function showInfoShell(){
  for (var i = 0; i < VIEW_IDS.length; i++){
    var el = E('view-' + VIEW_IDS[i]);
    if (el) el.hidden = (VIEW_IDS[i] !== 'info');
  }
  applyNavActive();
  updateNavDots();
  updateInfoView();
  updateUI();
}

function updateInfoView(){
  if (!E('view-info')) return;

  if (infoPage === 'ach'){
    var ab = achBonus();
    setText(E('ach-count2'), ab.count + ' / ' + ab.total);
    setText(E('ach-bonus2'), '+' + ab.expPct.toFixed(1) + '% EXP · +' + ab.dropPct.toFixed(1) + '% 掉率');
  }

  if (infoPage === 'ach' || infoPage === 'stats') updateAchievementsView();

  if (infoPage === 'stats'){
    /* 数值每帧刷新，乘区表每秒重建一次（避免整块重绘拖慢） */
    refreshStatsValues();
    var now = Date.now();
    if (now - (infoRefs.statsAt || 0) > 1000){
      infoRefs.statsAt = now;
      renderAchStats();
    }
  }
  else if (infoPage === 'settings') refreshSettings();
  else if (infoPage === 'detail') renderInfoDetail();
  else if (infoPage === 'author') refreshFreeApButton();
}

/* ---------- 作者的话：200 AP 见面礼 ---------- */
function refreshFreeApButton(){
  var btn = E('btn-free-ap');
  if (!btn) return;
  var got = gameState.claimedFreeInfoAp === true;
  btn.disabled = got;
  setText(btn, got ? '已领取（紫妈已经去睡觉了）' : '哦，免费甚好！（领取 200 AP）');
  var box = E('info-free');
  if (box) box.classList.toggle('claimed', got);
}

function claimFreeInfoAp(){
  if (gameState.claimedFreeInfoAp === true){
    toast('这份见面礼已经领过了');
    return;
  }
  gameState.claimedFreeInfoAp = true;
  addAp(200);
  refreshFreeApButton();
  saveGame(true);
  updateUI();
  toast('白嫖成功：+200 AP！');
}

/* ---------- 异变日志 ---------- */
var INFO_QUIPS = [
  '「这游戏最贵的不是 AP，是你熬掉的那些小时。」',
  '「灵梦：赛钱箱里还是空的，但你的数值涨了。」',
  '「八云紫：数据只是另一层结界，而我负责收门票。」',
  '「4G 在远方看着你的软上限，露出了欣慰的微笑。」',
  '「别问为什么打不过，问就是还没重生够。」',
  '「挂机是修行，盯着进度条也是修行。」'
];

function infoRandomQuip(){
  var pool = INFO_QUIPS.slice();
  for (var i = 0; i < BOSSES.length; i++){
    var b = BOSSES[i];
    if (b && b.taunts && b.taunts.length) pool.push(b.taunts[0]);
  }
  return pool[Math.floor(Math.random() * pool.length)] || '';
}

function renderInfoLog(force){
  var host = E('info-log-list');
  if (!host) return;

  var best = Math.min(BOSS_COUNT, gameState.incursion.bestStageEver | 0);
  var sig = String(best) + '|' + gameState.ui.view;
  if (!force && host.__sig === sig) return;
  host.__sig = sig;

  var html = '';
  for (var i = 0; i < best; i++){
    var b = BOSSES[i];
    if (!b) continue;
    html += '<div class="ilog-item">' +
              '<div class="ilog-head"><b>第 ' + (i + 1) + ' 关 · ' + escapeHtml(b.name) + '</b>' +
                '<span>' + escapeHtml(b.title) + '</span></div>' +
              '<div class="ilog-story">' + escapeHtml(b.story) + '</div>' +
              (b.after ? '<div class="ilog-after">退治后记：' + escapeHtml(b.after) + '</div>' : '') +
            '</div>';
  }
  if (!html) html = '<div class="info-empty">还没打赢任何一关——先去「异变推图」解决第一只毛玉吧。</div>';
  host.innerHTML = html;

  setText(E('info-log-count'), String(best));

  var q = E('info-log-quip');
  if (q && (force || !infoRefs.quip)){
    infoRefs.quip = infoRandomQuip();
    q.textContent = infoRefs.quip;
  }
}

/* ---------- 数值明细 ---------- */
function infoDetailMetrics(){
  var totals = getTotals();
  var rows = multRows();
  var by = {};
  for (var i = 0; i < rows.length; i++) by[rows[i].label] = rows[i];

  return [
    { key:'atk',    name:'总攻击力',   base: fmt(totals.rawAtk) + '（修行基础）',  row: by['主线攻击'] },
    { key:'def',    name:'总防御力',   base: fmt(totals.rawDef) + '（修行基础）',  row: by['主线防御'] },
    { key:'drop',   name:'掉落率',     base:'地图基础掉率',                      row: by['冒险掉率'] },
    { key:'ngu',    name:'NGU 速度',   base:'1.00×',                            row: by['NGU 速度'] },
    { key:'exp',    name:'EXP 倍率',   base:'1.00×',                            row: by['EXP 获取'] },
    { key:'money',  name:'金币倍率',   base:'1.00×',                            row: by['赛钱产出'] }
  ];
}

/** 结构只建一次，之后只改数字 */
function buildInfoDetail(){
  var host = E('info-detail-body');
  if (!host || infoRefs.detailRefs.length) return;

  var metrics = infoDetailMetrics();
  var html = '';
  var refs = [];

  for (var m = 0; m < metrics.length; m++){
    var metric = metrics[m];
    var rowRefs = { key: metric.key, total: null, base: null, parts: [] };

    html += '<div class="detail-block" data-metric="' + metric.key + '">' +
              '<div class="detail-head"><span>' + metric.name + '</span>' +
                '<b data-k="total">×1.00</b></div>' +
              '<div class="detail-base">基础：<b data-k="base">—</b></div>' +
              '<div class="detail-rows">';

    for (var s = 0; s < INFO_DETAIL_SRC.length; s++){
      html += '<div class="detail-row"><span>' + INFO_DETAIL_SRC[s] + '</span>' +
                '<b data-k="part" data-src="' + s + '">—</b></div>';
    }

    html += '</div></div>';
    refs.push(rowRefs);
  }

  host.innerHTML = html;

  /* 缓存引用 */
  var blocks = host.querySelectorAll('.detail-block');
  for (var b = 0; b < blocks.length; b++){
    var r = refs[b];
    r.total = blocks[b].querySelector('[data-k="total"]');
    r.base = blocks[b].querySelector('[data-k="base"]');
    var parts = blocks[b].querySelectorAll('[data-k="part"]');
    for (var p = 0; p < parts.length; p++) r.parts.push(parts[p]);
  }
  infoRefs.detailRefs = refs;
}

function renderInfoDetail(){
  var host = E('info-detail-body');
  if (!host) return;
  buildInfoDetail();

  var metrics = infoDetailMetrics();
  for (var i = 0; i < metrics.length; i++){
    var refs = infoRefs.detailRefs[i];
    if (!refs) continue;
    var row = metrics[i].row;

    setText(refs.base, metrics[i].base);
    if (refs.total) setText(refs.total, '×' + fmtMult(row ? row.factor : 1));

    for (var s = 0; s < refs.parts.length; s++){
      var v = row && row.parts ? row.parts[s] : 0;
      if (typeof v !== 'number' || !isFinite(v)) v = 0;
      var txt = (Math.abs(v) < 0.05) ? '—' : ('+' + (Math.round(v * 10) / 10) + '%');
      setText(refs.parts[s], txt);
      refs.parts[s].classList.toggle('up', v > 0.05);
      refs.parts[s].classList.toggle('down', v < -0.05);
    }
  }
}

function bindEvents(){

  /* —— NGU 标签切换 —— */
  var nguTabs = document.querySelectorAll('.ngu-tab');
  for (var nt = 0; nt < nguTabs.length; nt++){
    nguTabs[nt].addEventListener('click', function(){
      if (this.dataset.nguTab === 'magic' && !nguMagicUnlocked()){
        toast('历史击败第 ' + MNGU_UNLOCK_STAGE + ' 关后解锁魔力 NGU');
        return;
      }
      switchNguTab(this.dataset.nguTab);
      updateUI();
    });
  }

  /* —— 游戏信息：左栏入口 + 左侧子菜单 + 免费 AP —— */
  var infoBtn = E('btn-open-info');
  if (infoBtn) infoBtn.addEventListener('click', function(){ openInfo('author'); });

  var gearBtn = E('btn-open-info-gear');
  if (gearBtn) gearBtn.addEventListener('click', function(){ openInfo('settings'); });

  var infoMenu = E('info-menu');
  if (infoMenu) infoMenu.addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-info]');
    if (!b) return;
    switchInfoPage(b.dataset.info);
    updateUI();
  });

  var freeApBtn = E('btn-free-ap');
  if (freeApBtn) freeApBtn.addEventListener('click', claimFreeInfoAp);

  /* —— 一键注入灵石 —— */
  /* —— 整理背包 —— */
  var sortBagBtn = E('btn-sort-bag');
  if (sortBagBtn) sortBagBtn.addEventListener('click', function(){
    var n = sortBag();
    invSigCache = '';
    toast(n > 0 ? ('已整理 ' + n + ' 格物品') : '背包是空的');
    updateUI();
  });

  var boostAllBtn = E('btn-boost-all');
  if (boostAllBtn) boostAllBtn.addEventListener('click', function(){
    if (!qolBatchUnlocked()){
      toast('「间隙批量整理」未解锁：去八云紫的圈钱小店用任意点购买');
      return;
    }
    var n = injectAllStones();
    invSigCache = '';
    toast(n > 0 ? ('已注入 ' + n + ' 颗灵石') : '没有可注入的灵石，或装备已满强化');
    updateUI();
  });

  var autoBoostBox = E('inv-autoboost');
  if (autoBoostBox) autoBoostBox.addEventListener('change', function(){
    gameState.inventory.autoBoost = !!autoBoostBox.checked;
  });
  /* —— 东方挑战模式 —— */
  var chList = E('ch-list');
  if (chList) chList.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-ch-start]');
    if (!btn) return;
    startChallenge(btn.dataset.chStart);
  });

  var chAbandon = E('btn-challenge-abandon');
  if (chAbandon) chAbandon.addEventListener('click', function(){ abandonChallenge(); });

  var chWinOk = E('btn-challenge-win-ok');
  if (chWinOk) chWinOk.addEventListener('click', function(){
    var mask = E('challenge-win-modal');
    if (mask) mask.hidden = true;
    updateUI();
  });

  /* —— 离线收益弹窗 —— */
  /* 拖拽兜底：无论在哪里松手都清理状态 */
  document.addEventListener('dragend', endDrag);

  var offOk = E('btn-offline-ok');
  if (offOk) offOk.addEventListener('click', function(){
    var mask = E('offline-modal');
    if (mask) mask.hidden = true;
    pendingOffline = null;
    updateUI();
  });

  /* —— 红雾秘术 —— */
  var spN = E('btn-spell-number');
  if (spN) spN.addEventListener('click', spellBloodNumber);
  var spP = E('btn-spell-pill');
  if (spP) spP.addEventListener('click', spellIronPill);
  var spF = E('btn-spell-find');
  if (spF) spF.addEventListener('click', spellBloodFind);

  /* —— 异变推图：核爆 —— */
  var nukeBtn = E('btn-nuke');
  if (nukeBtn) nukeBtn.addEventListener('click', function(){
    nukeRun();
    updateUI();
  });

  /* —— 异变档案翻页 —— */
  var sPrev = E('story-prev');
  if (sPrev) sPrev.addEventListener('click', function(){ turnStory(-1); });
  var sNext = E('story-next');
  if (sNext) sNext.addEventListener('click', function(){ turnStory(1); });

  /* —— 幻想乡冒险 —— */
  var zPrev = E('btn-zone-prev');
  if (zPrev) zPrev.addEventListener('click', function(){ switchZone(-1); updateUI(); });

  var zNext = E('btn-zone-next');
  if (zNext) zNext.addEventListener('click', function(){ switchZone(1); updateUI(); });

  var idleBox = E('adv-idle');
  if (idleBox) idleBox.addEventListener('change', function(){
    gameState.adventure.idle = !!idleBox.checked;
    pushAdvLog(idleBox.checked ? '切换为挂机模式' : '切换为手动模式', '');
  });

  var retBox = E('adv-return');
  if (retBox) retBox.addEventListener('change', function(){
    gameState.adventure.autoReturn = !!retBox.checked;
  });

  var autoKillBox = E('adv-autokill');
  if (autoKillBox) autoKillBox.addEventListener('change', function(){
    titanState(TITANS[0]).autoKill = !!autoKillBox.checked;
    pushAdvLog('自动退治 1 号泰坦：' + (autoKillBox.checked ? '开启' : '关闭'), '');
  });

  var autoKillBox2 = E('adv-autokill2');
  if (autoKillBox2) autoKillBox2.addEventListener('change', function(){
    if (!TITANS[1]) return;
    titanState(TITANS[1]).autoKill = !!autoKillBox2.checked;
    pushAdvLog('自动退治 2 号泰坦：' + (autoKillBox2.checked ? '开启' : '关闭'), '');
  });

  var autoKillBox3 = E('adv-autokill3');
  if (autoKillBox3) autoKillBox3.addEventListener('change', function(){
    if (!TITANS[2]) return;
    titanState(TITANS[2]).autoKill = !!autoKillBox3.checked;
    pushAdvLog('自动退治 3 号泰坦：' + (autoKillBox3.checked ? '开启' : '关闭'), '');
  });

  /* —— 怀表与赛钱 —— */
  var moneyHost = E('money-rows');
  if (moneyHost) moneyHost.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-money-act]');
    if (!btn) return;
    var row = btn.closest('.money-row');
    if (!row) return;
    var act = btn.dataset.moneyAct;
    if (act === 'cap') moneyCap(row.dataset.kind);
    else moneyAlloc(row.dataset.kind, act === 'add' ? 1 : -1);
    updateUI();
  });

  var wishPoolEl = E('wish-pool');
  if (wishPoolEl) wishPoolEl.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-pool-act]');
    if (!btn) return;
    var row = btn.closest('[data-pool]');
    if (!row) return;
    wishPoolAct(row.dataset.pool, btn.dataset.poolAct);
  });

  var wishListEl = E('wish-list');
  if (wishListEl) wishListEl.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-wish-toggle]');
    if (!btn) return;
    wishToggle(btn.dataset.wishToggle);
  });

  var hackListEl = E('hack-list');
  if (hackListEl) hackListEl.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-hack-act]');
    if (!btn) return;
    var row = btn.closest('[data-hack]');
    if (!row) return;
    var act = btn.dataset.hackAct;
    if (act === 'cap') hackCap(row.dataset.hack);
    else hackAllocAdd(row.dataset.hack, act === 'add' ? 1 : -1);
    updateUI();
  });

  var wishTabs = document.querySelectorAll('[data-wish-tab]');
  for (var wt = 0; wt < wishTabs.length; wt++){
    wishTabs[wt].addEventListener('click', function(){ wishTabSwitch(this.dataset.wishTab); });
  }

  var autoKillBox4 = E('adv-autokill4');
  if (autoKillBox4) autoKillBox4.addEventListener('change', function(){
    if (!TITANS[3]) return;
    titanState(TITANS[3]).autoKill = !!autoKillBox4.checked;
    pushAdvLog('自动退治 4 号泰坦：' + (autoKillBox4.checked ? '开启' : '关闭'), '');
  });

  var autoKillBox5 = E('adv-autokill5');
  if (autoKillBox5) autoKillBox5.addEventListener('change', function(){
    if (!TITANS[4]) return;
    titanState(TITANS[4]).autoKill = !!autoKillBox5.checked;
    pushAdvLog('自动退治 5 号泰坦：' + (autoKillBox5.checked ? '开启' : '关闭'), '');
  });
  var pitBtn = E('btn-pit-throw');
  if (pitBtn) pitBtn.addEventListener('click', function(){ throwPit(); });

  /* —— 物品栏 —— */
  /* —— 西行妖 —— */
  var eatAllBtn = E('btn-sakura-eat-all');
  if (eatAllBtn) eatAllBtn.addEventListener('click', function(){
    harvestAll('eat');
    updateUI();
  });

  var seedAllBtn = E('btn-sakura-seed-all');
  if (seedAllBtn) seedAllBtn.addEventListener('click', function(){
    harvestAll('seed');
    updateUI();
  });

  /* 自动园丁模式切换 */
  var autoWrap = E('sakura-auto');
  if (autoWrap) autoWrap.addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-auto-mode]');
    if (!b) return;
    if (!wishAutoSakuraOn()){
      toast('需先研究守矢奇迹「冥界自动园丁」（第 104 关解锁）');
      return;
    }
    gameState.sakura.autoMode = (b.dataset.autoMode === 'seed') ? 'seed' : 'eat';
    updateSakuraView();
    toast(gameState.sakura.autoMode === 'seed' ? '自动园丁：满阶自动转种子' : '自动园丁：满阶自动食用');
  });


  var mergeAllBtn = E('btn-merge-all');
  if (mergeAllBtn) mergeAllBtn.addEventListener('click', function(){
    if (!qolBatchUnlocked()){
      toast('「间隙批量整理」未解锁：去八云紫的圈钱小店用任意点购买');
      return;
    }
    mergeAllItems();
    invSigCache = '';
    updateUI();
  });

  /* —— 换装预设 —— */
  /* —— 数字格式切换 —— */
  var seg = E('numfmt-seg');
  if (seg) seg.addEventListener('click', function(ev){
    var b = ev.target.closest('button[data-numfmt]');
    if (!b) return;
    setNumFmt(b.dataset.numfmt);
  });

  /* —— 快捷键弹窗 —— */
  var hk1 = E('btn-hotkeys');
  if (hk1) hk1.addEventListener('click', openHotkeyModal);
  var hk2 = E('btn-hotkeys2');
  if (hk2) hk2.addEventListener('click', openHotkeyModal);
  var hkOk = E('btn-hotkey-ok');
  if (hkOk) hkOk.addEventListener('click', closeHotkeyModal);
  var hkMask = E('hotkey-modal');
  if (hkMask) hkMask.addEventListener('click', function(ev){
    if (ev.target === hkMask) closeHotkeyModal();
  });

  var loBar = E('loadout-bar');
  if (loBar) loBar.addEventListener('click', function(ev){
    var nameBtn = ev.target.closest('button[data-loadout-name]');
    if (nameBtn){
      renameLoadout(parseInt(nameBtn.dataset.loadoutName, 10) || 0);
      return;
    }
    var saveBtn = ev.target.closest('button[data-loadout-save]');
    if (saveBtn){
      saveLoadout(parseInt(saveBtn.dataset.loadoutSave, 10) || 0);
      return;
    }
    var useBtn = ev.target.closest('button[data-loadout]');
    if (useBtn){
      equipLoadout(parseInt(useBtn.dataset.loadout, 10) || 0);
    }
  });

  /* —— 基础修行：自动推进 —— */
  var autoAdvBox = E('train-auto');
  if (autoAdvBox) autoAdvBox.addEventListener('change', function(){
    gameState.trainingAuto = !!autoAdvBox.checked;
    toast(autoAdvBox.checked ? '自动推进：开启（瀑布顺流）' : '自动推进：关闭');
  });

  var syncBox = E('train-sync');
  if (syncBox) syncBox.addEventListener('change', function(){
    gameState.trainSync = !!syncBox.checked;
    toast(syncBox.checked ? '攻防同步：开启（点一边等于点两边）' : '攻防同步：关闭');
  });

  /* —— 基础修行：全项拉满 —— */
  var fillAllBtn = E('btn-train-fill-all');
  if (fillAllBtn) fillAllBtn.addEventListener('click', fillAllTraining);

  /* —— 经验商店：购买倍率 —— */
  var multHost = document.querySelector('.shop-mult');
  if (multHost) multHost.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-shop-mult]');
    if (!btn) return;
    setShopMult(btn.dataset.shopMult);
  });

  var qtyBox = E('shop-qty');
  if (qtyBox){
    qtyBox.addEventListener('input', function(){
      var n = Math.floor(parseFloat(qtyBox.value));
      if (!isFinite(n) || n < 1) n = 1;
      gameState.ui.shopQty = Math.min(1e12, n);
      shopMultMode = 'custom';
      markShopMult();
      updateShopView();
    });
    qtyBox.addEventListener('change', function(){ markShopMult(); updateShopView(); });
  }

  var shopTabs = E('shop-tabs');
  if (shopTabs) shopTabs.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-shop-tab]');
    if (!btn) return;
    setShopTab(btn.dataset.shopTab);
  });

  var syncAdv = E('shop-sync-adv');
  if (syncAdv) syncAdv.addEventListener('change', function(){
    gameState.ui.shopSyncAdv = !!syncAdv.checked;
  });

  var syncAtkDef = E('shop-sync-atkdef');
  if (syncAtkDef) syncAtkDef.addEventListener('change', function(){
    gameState.ui.shopSyncAtkDef = !!syncAtkDef.checked;
  });

  var autoMergeBox = E('inv-automerge');
  if (autoMergeBox) autoMergeBox.addEventListener('change', function(){
    gameState.inventory.autoMerge = !!autoMergeBox.checked;
  });

  var equipBtn = E('btn-equip');
  if (equipBtn) equipBtn.addEventListener('click', function(){
    var inv = gameState.inventory;
    var sel = inv.selected;
    if (!sel) return;
    if (sel.where === 'bag') equipFromBag(sel.key);
    else unequipSlot(sel.key);
    invSigCache = '';
    updateUI();
  });

  var mergeOneBtn = E('btn-merge-one');
  if (mergeOneBtn) mergeOneBtn.addEventListener('click', function(){
    var inv = gameState.inventory;
    var sel = inv.selected;
    if (!sel) return;
    var n = mergeSameAt(sel.where, sel.key);
    invSigCache = '';
    if (n > 0) toast('已合并 ' + n + ' 件同名装备');
    updateUI();
  });

  var harvestPresetBtn = E('btn-sakura-harvest-preset');
  if (harvestPresetBtn) harvestPresetBtn.addEventListener('click', harvestAllPreset);

  var bloodFillBtn = E('btn-blood-fill-deepest');
  if (bloodFillBtn) bloodFillBtn.addEventListener('click', fillDeepestRitual);

  var moneySplitBtn = E('btn-money-split');
  if (moneySplitBtn) moneySplitBtn.addEventListener('click', timeSplitEven);

  var msModeBox = E('hack-ms-mode');
  if (msModeBox) msModeBox.addEventListener('change', function(){
    if (!qolHackMs()){ msModeBox.checked = false; toast('「河童黑客脚本」未解锁：去八云紫的圈钱小店购买'); return; }
    gameState.hack.milestoneMode = !!msModeBox.checked;
    toast(msModeBox.checked ? '跑到下一里程碑：开启' : '跑到下一里程碑：关闭');
    updateUI();
    saveGame(true);
  });

  /* NGU 目标等级输入 */
  var nguHosts = [E('ngu-list'), E('ngu-magic-list')];
  for (var nh = 0; nh < nguHosts.length; nh++){
    (function(host){
      if (!host) return;
      host.addEventListener('change', function(ev){
        var box2 = ev.target.closest('input[data-f="target"]');
        if (!box2) return;
        var row = box2.closest('.trow');
        if (!row) return;
        var mode = row.dataset.nguMode || 'energy';
        setNguTarget(row.dataset.id, mode, box2.value);
      });
    })(nguHosts[nh]);
  }

  /* —— 新手引导 —— */
  var tutCol = E('btn-tut-collapse');
  if (tutCol) tutCol.addEventListener('click', function(){
    var st = tutState();
    st.checklistCollapsed = !st.checklistCollapsed;
    refreshTutorial();
    saveGame(true);
  });

  var tutDis = E('btn-tut-dismiss');
  if (tutDis) tutDis.addEventListener('click', function(){
    var st = tutState();
    st.checklistDismissed = true;
    st.checklistManual = false;
    resetTutorialRuntime();
    refreshTutorial();
    saveGame(true);
    toast('新手目标清单已隐藏（可在「设置与存档」页重新显示）');
  });

  var tutRestore = E('btn-tut-restore');
  if (tutRestore) tutRestore.addEventListener('click', function(){
    tutRestoreChecklist();
  });

  var tutGo = E('btn-tut-banner-go');
  if (tutGo) tutGo.addEventListener('click', tutBannerGo);

  var tutClose = E('btn-tut-banner-close');
  if (tutClose) tutClose.addEventListener('click', function(){
    if (tutBannerCur) markTutSeen(tutBannerCur.key);
  });

  /* [?] 浮窗 */
  document.addEventListener('click', function(ev){
    var hb = ev.target.closest('.btn-help');
    if (hb){
      openHelp(hb.dataset.help, hb);
      ev.stopPropagation();
      return;
    }
    var pop = E('help-popover');
    if (pop && !pop.hidden){
      if (ev.target.closest('#help-popover')) return;
      closeHelp();
    }
  });

  var hpClose = E('hp-close');
  if (hpClose) hpClose.addEventListener('click', closeHelp);

  var lockBtn = E('btn-lock');
  if (lockBtn) lockBtn.addEventListener('click', function(){
    var sel = gameState.inventory.selected;
    if (!sel) return;
    toggleItemLock(sel.where, sel.key);
  });

  var spreadE = E('btn-ngu-spread-energy');
  if (spreadE) spreadE.addEventListener('click', function(){ spreadNguIdle('energy'); });

  var spreadM = E('btn-ngu-spread-magic');
  if (spreadM) spreadM.addEventListener('click', function(){ spreadNguIdle('magic'); });

  var salvageBtn = E('btn-salvage');
  if (salvageBtn) salvageBtn.addEventListener('click', function(){
    var inv = gameState.inventory;
    var sel = inv.selected;
    if (!sel) return;
    salvageItem(sel.where, sel.key);
    invSigCache = '';
    updateUI();
  });

  /* —— 触屏强化：选中灵石后的注入按钮 —— */
  var injectAutoBtn = E('btn-inject-auto');
  if (injectAutoBtn) injectAutoBtn.addEventListener('click', injectSelectedStoneAuto);

  var boostSlotActs = E('boost-slot-acts');
  if (boostSlotActs) boostSlotActs.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-inject-slot]');
    if (!btn) return;
    injectSelectedStoneToSlot(btn.dataset.injectSlot);
  });

  /* 左栏常驻按钮 */
  var rb = E('btn-open-rebirth');
  if (rb){
    rb.addEventListener('click', function(){
      if (!gameState.incursion.rebirthUnlocked){
        toast('历史击败第 5 关「红美铃」后解锁异变轮回');
        return;
      }
      showView('rebirth');
      updateUI();
    });
  }

  var shopBtn = E('btn-open-shop');
  if (shopBtn){
    shopBtn.addEventListener('click', function(){
      showView('expShop');
      updateUI();
    });
  }

  var apOpen = E('btn-open-sellout');
  if (apOpen) apOpen.addEventListener('click', function(){
    showView('sellout');
    updateUI();
  });

  var spinBtn = E('btn-sellout-spin');
  if (spinBtn) spinBtn.addEventListener('click', function(){
    if (spunToday()){ toast('今天已经抽过了，明天再来'); return; }
    doDailySpin();
    updateUI();
  });

  var fakeBtn = E('btn-fake-pay');
  if (fakeBtn) fakeBtn.addEventListener('click', function(){
    fakePay();
    updateUI();
  });

  var apModalOk = E('btn-sellout-modal-ok');
  if (apModalOk) apModalOk.addEventListener('click', function(){
    closeSelloutModal();
    updateUI();
  });

  var apMask = E('sellout-modal');
  if (apMask) apMask.addEventListener('click', function(ev){
    if (ev.target === apMask){ closeSelloutModal(); updateUI(); }
  });

  var apGrid = E('sellout-grid');
  if (apGrid) apGrid.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-buy-perk]');
    if (!btn) return;
    buyPerk(btn.dataset.buyPerk);
  });

  var reclaimFaithBtn = E('btn-reclaim-faith');
  if (reclaimFaithBtn) reclaimFaithBtn.addEventListener('click', function(){
    if (!faithUnlocked()){ toast('历史击败第 ' + FAITH_UNLOCK_STAGE + ' 关后解锁信仰'); return; }
    var before = calcFaithUsed();
    reclaimFaith();
    toast(before > 0 ? ('已回收 ' + fmt(before) + ' 点信仰') : '当前没有已分配的信仰');
    updateUI();
  });

  var saveBtn = E('btn-save-quick');
  if (saveBtn) saveBtn.addEventListener('click', function(){ saveGame(false); });

  var loadBtn = E('btn-load-export');
  if (loadBtn) loadBtn.addEventListener('click', function(){
    showView('settings');
    updateUI();
  });

  E('btn-save').addEventListener('click', function(){
    saveGame(false);
  });

  E('btn-export').addEventListener('click', function(){
    refreshSettings();
    copyText(E('exportBox').value, '存档已生成并复制');
  });

  E('btn-copy').addEventListener('click', function(){
    copyText(E('exportBox').value, '已复制到剪贴板');
  });

  E('btn-refresh-export').addEventListener('click', function(){
    refreshSettings();
    toast('存档字符串已刷新');
  });

  E('btn-import').addEventListener('click', doImport);
  E('btn-reset').addEventListener('click', armReset);

  E('btn-fight').addEventListener('click', function(){
    if (gameState.combat.fighting) stopFight();
    else startFight(false);
    updateUI();
  });

  E('btn-auto').addEventListener('click', function(){
    toggleAuto();
    updateUI();
  });

  E('btn-rebirth').addEventListener('click', armRebirth);

  window.addEventListener('beforeunload', function(){
    try { saveGame(true); } catch (e) { /* 忽略 */ }
  });

  document.addEventListener('visibilitychange', function(){
    var now = Date.now();
    if (!document.hidden){
      // 回到前台：把离开的时间分块结算，避免长时间挂后台卡死进度
      var away = (now - lastTick) / 1000;
      if (away > 2){
        var applied = catchUp(away);
        if (applied >= 1) toast('已结算离开期间的 ' + Math.round(applied) + ' 秒修行');
      }
    }
    lastTick = now;
    saveAcc = 0;
  });
}

function init(){
  loadGame();
  checkAchievements(true);   // 旧档补发成就（静默，不刷屏）

  buildNav();
  buildQuickBar();
  buildCards();
  buildShop();
  buildSelloutUI();
  buildMoneyUI();
  buildWishUI();
  buildAdventureUI();
  buildInventoryUI();
  buildNGUUI();
  buildBloodUI();
  buildPerkUI();
  buildSakuraUI();
  buildAchievementsUI();
  buildChallengeUI();
  bindEvents();
  initInfoHub();
  bindGlobalHotkeys();
  initTooltips();
  var faithBarEl = E('faith-bar');
  if (faithBarEl) faithBarEl.setAttribute('data-tip', 'faith');
  buildHelpButtons();
  refreshTutorial();
  markShopMult();
  markNumFmt();
  syncQolInventory();
  updateLoadoutBar();

  syncCheckboxes();
  refreshIdle();
  syncBossState();
  showView(gameState.ui.view);
  updateUI();
  renderSaveStamp();

  if (pendingOffline){
    showOfflineReport(pendingOffline);
    pendingOffline = null;
  }

  lastTick = Date.now();
  setInterval(loop, TICK_MS);
}

/** 把存档里的开关同步到复选框 */
function syncCheckboxes(){
  var idleBox = E('adv-idle');
  if (idleBox) idleBox.checked = !!gameState.adventure.idle;
  var retBox = E('adv-return');
  if (retBox) retBox.checked = !!gameState.adventure.autoReturn;
  var autoMergeBox = E('inv-automerge');
  if (autoMergeBox) autoMergeBox.checked = !!gameState.inventory.autoMerge;
  var autoAdvBox2 = E('train-auto');
  if (autoAdvBox2) autoAdvBox2.checked = !!gameState.trainingAuto;
  var syncBox2 = E('train-sync');
  if (syncBox2) syncBox2.checked = !!gameState.trainSync;
  var autoBoostBox = E('inv-autoboost');
  if (autoBoostBox) autoBoostBox.checked = !!gameState.inventory.autoBoost;
}

init();

/* 调试入口：控制台可使用 ngu.state() 查看存档对象 */
window.ngu = {
  state: function(){ return gameState; },
  save: function(){ return saveGame(false); },
  reset: hardReset,
  version: VERSION
};
