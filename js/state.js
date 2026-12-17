/* =========================================================
   js/state.js —— 状态模板 / 存档读写 / 数值格式化 / 离线结算
   （模块化拆分自 game.js，内容原样搬运，逻辑与数值未改动）
   ========================================================= */
/* 全局数据别名（依赖 data/*.js 先加载） */

/* =========================================================
   全局数据别名：依赖 data/core.js → stages.js → adventure.js → systems.js 先加载
   （原单文件版此处写着 data.js，模块化后是 data/ 目录四件套）
   ========================================================= */
var GAME_DATA = window.GAME_DATA;

var TRAINING_DEFS = GAME_DATA.TRAINING_DEFS;

var NGU_DEFS      = GAME_DATA.NGU_DEFS;

var TITANS        = GAME_DATA.TITANS;

var TITAN_AUTO_KILLS = GAME_DATA.TITAN_AUTO_KILLS;

var BLOOD_RITUALS = GAME_DATA.BLOOD_RITUALS;

var BLOOD_PERKS   = GAME_DATA.BLOOD_PERKS;

var BOSSES        = GAME_DATA.BOSSES;

/* v0.23.0：邪恶难度 ·《鬼形兽篇》1～25 关；v0.26.0 续《虹龙洞篇》26～50 关（data/stages.js 导出） */
var EVIL_BOSSES   = GAME_DATA.EVIL_BOSSES || [];

var EVIL_VOLUMES  = GAME_DATA.EVIL_VOLUMES || [];

var DEFEAT_TAUNTS = GAME_DATA.DEFEAT_TAUNTS;

var SHOP_ITEMS    = GAME_DATA.SHOP_ITEMS;

var SELLOUT_PERKS = GAME_DATA.SELLOUT_PERKS;
var SELLOUT_GROUPS = GAME_DATA.SELLOUT_GROUPS || [];   // 圈钱小店分类（v0.20.3）

var WISH_DEFS    = GAME_DATA.WISH_DEFS;

var HACK_DEFS    = GAME_DATA.HACK_DEFS;

/* v0.25.0：信仰（R3）邪恶扩容 + 成就奖杯墙 */
var EVIL_HACKS       = GAME_DATA.EVIL_HACKS || GAME_DATA.EVIL_HACK_DEFS || [];
var EVIL_HACK_DEFS   = EVIL_HACKS;   // 内部兼容别名
var EVIL_HACK_CONFIG = GAME_DATA.EVIL_HACK_CONFIG || { unlockEvilStage:15, maxLevel:2000, costBase:2.0e7, costGrowth:1.012, milestoneStep:100, milestoneMinStep:75, milestoneMul:1.25 };
var EVIL_WISHES      = GAME_DATA.EVIL_WISHES || GAME_DATA.EVIL_WISH_DEFS || [];
var EVIL_WISH_DEFS   = EVIL_WISHES;  // 内部兼容别名
var EVIL_WISH_CONFIG = GAME_DATA.EVIL_WISH_CONFIG || { unlockEvilStage:18, expE:0.14, expM:0.14, expF:0.24 };
var TROPHIES         = GAME_DATA.TROPHIES || GAME_DATA.ACHIEVEMENTS || [];
var TROPHY_CATS      = GAME_DATA.TROPHY_CATS || [];
var TROPHY_TIERS     = GAME_DATA.TROPHY_TIERS || {
  bronze:{ id:'bronze', name:'铜', points:1, ap:25 },
  silver:{ id:'silver', name:'银', points:2, ap:60 },
  gold:{ id:'gold', name:'金', points:3, ap:150 }
};
var TROPHY_CONFIG    = GAME_DATA.TROPHY_CONFIG || { totalPoints:60, totalAp:2070, perPoint:{ mainPct:2.0, advPct:2.0, expPct:1.5, dropPct:1.0 } };

/* v0.26.0：能力卡黑市（虹龙洞篇） */
var MARKET_CARDS     = GAME_DATA.MARKET_CARDS || [];
var MARKET_CONFIG    = GAME_DATA.MARKET_CONFIG || { unlockEvilStage:30, baseSlots:3, maxSlots:5, slotCosts:{4:800,5:3500}, maxLevel:10, upgradeGrowth:1.65, collectionPctPerCard:10, baseRate:1, stageMin:30, stageStep:0.4, firstClearStageMin:30, firstClearStageMax:50, firstClearBase:50, firstClearPerStage:5 };

var EQUIP_SLOTS   = GAME_DATA.EQUIP_SLOTS;

var EQUIP_SETS    = GAME_DATA.EQUIP_SETS;

var ITEM_MAP      = GAME_DATA.ITEM_MAP;

var ZONES         = GAME_DATA.ZONES;

var ADV_SKILLS    = GAME_DATA.ADV_SKILLS;

var HELP_TEXTS    = GAME_DATA.HELP_TEXTS;
var MACGUFFIN_DEFS   = GAME_DATA.MACGUFFIN_DEFS;

var TSUKU_DEFS            = GAME_DATA.TSUKU_DEFS;

var TSUKU_UNLOCK_STAGE    = GAME_DATA.TSUKU_UNLOCK_STAGE;

var TSUKU_SLOT_BASE       = GAME_DATA.TSUKU_SLOT_BASE;

var TSUKU_SLOT_MAX        = GAME_DATA.TSUKU_SLOT_MAX;

var TSUKU_MIN_MINUTES     = GAME_DATA.TSUKU_MIN_MINUTES;

var TSUKU_BANK_RATE       = GAME_DATA.TSUKU_BANK_RATE;

var TSUKU_BANK_RATE_BONUS = GAME_DATA.TSUKU_BANK_RATE_BONUS;

var TSUKU_REF_TOTAL       = GAME_DATA.TSUKU_REF_TOTAL;

var TSUKU_BASE_RATE       = GAME_DATA.TSUKU_BASE_RATE;

var TSUKU_GROW_POW        = GAME_DATA.TSUKU_GROW_POW;

var TSUKU_EFF_POW         = GAME_DATA.TSUKU_EFF_POW;

var TSUKU_MAX_LV          = GAME_DATA.TSUKU_MAX_LV;

/* v0.21.1：进度池模型的常量（旧名 TSUKU_BASE_RATE / GROW_POW 仍指向同一组值） */
var TSUKU_BASE_SPEED      = GAME_DATA.TSUKU_BASE_SPEED;

var TSUKU_CAP_POW         = GAME_DATA.TSUKU_CAP_POW;

var TSUKU_REQ_BASE        = GAME_DATA.TSUKU_REQ_BASE;

var TSUKU_REQ_GROW        = GAME_DATA.TSUKU_REQ_GROW;

var TSUKU_REQ_LIN         = GAME_DATA.TSUKU_REQ_LIN;

var TSUKU_MAX_STEPS       = GAME_DATA.TSUKU_MAX_STEPS;

var TSUKU_PROG_MAX        = GAME_DATA.TSUKU_PROG_MAX;
var MACGUFFIN_SLOT_BASE = GAME_DATA.MACGUFFIN_SLOT_BASE;
var MACGUFFIN_SLOT_MAX  = GAME_DATA.MACGUFFIN_SLOT_MAX;
var MACGUFFIN_SOLIDIFY_MIN_MINUTES = GAME_DATA.MACGUFFIN_SOLIDIFY_MIN_MINUTES;
var MACGUFFIN_SOLIDIFY_RATE = GAME_DATA.MACGUFFIN_SOLIDIFY_RATE;
var MACGUFFIN_MAX_LEVEL = GAME_DATA.MACGUFFIN_MAX_LEVEL;
var DIGGER_DEFS      = GAME_DATA.DIGGER_DEFS;
var DIGGER_SLOT_BASE = GAME_DATA.DIGGER_SLOT_BASE;
var DIGGER_SLOT_MAX  = GAME_DATA.DIGGER_SLOT_MAX;

var NGU_MAGIC_DEFS = GAME_DATA.NGU_MAGIC_DEFS;

var BOOST_TIERS    = GAME_DATA.BOOST_TIERS;

var SAKURA_FRUITS  = GAME_DATA.SAKURA_FRUITS;

var SAKURA_GROWTH  = GAME_DATA.SAKURA_GROWTH;

var SAKURA_MAX_TIER = GAME_DATA.SAKURA_MAX_TIER;

/* 旧 31 项成就保留原变量名与旧逻辑；新的 36 项奖杯墙走 GAME_DATA.ACHIEVEMENTS / TROPHIES */
var LEGACY_ACHIEVEMENTS = GAME_DATA.LEGACY_ACHIEVEMENTS || [];
var ACHIEVEMENTS  = LEGACY_ACHIEVEMENTS;

var ACH_BONUS     = GAME_DATA.ACH_BONUS;

var ACH_REVEAL_AT = GAME_DATA.ACH_REVEAL_AT || {};

var CHALLENGES    = GAME_DATA.CHALLENGES;

var CHALLENGE_TF_STOPS    = GAME_DATA.CHALLENGE_TF_STOPS;

var CHALLENGE_ACCEL_STOPS = GAME_DATA.CHALLENGE_ACCEL_STOPS;

var VOLUMES       = GAME_DATA.VOLUMES;

var QUEST_CONFIG = GAME_DATA.QUEST_CONFIG;
var QP_SHOP = GAME_DATA.QP_SHOP;
var CARD_SEASONS = GAME_DATA.CARD_SEASONS;
var CARD_DEFS = GAME_DATA.CARD_DEFS;
var CARDS_CONFIG = GAME_DATA.CARDS_CONFIG;

var VERSION = 4;

var SAVE_KEY = 'gensokyo-ngu.save.v1';

var BACKUP_KEY = 'gensokyo-ngu.save.backup.v1';
var DAMAGED_SAVE_KEY = 'gensokyo-ngu.save.damaged.v1';
/** 较新版本存档的兼容副本：当前版本只写这里，绝不碰主档 */
var COMPAT_SAVE_KEY = 'gensokyo-ngu.save.compat.v1';
var preserveDamagedSave = false;

/** 主档来自更新版本时进入只读保护：禁止自动/手动/退出保存覆盖主档 */
var readonlySave = false;
var futureSaveVersion = 0;
var readonlyToastAt = 0;
/** 恢复兼容副本后、重新载入前阻止离开事件把旧内存写回主档（v0.26.0 审计 P1-03） */
var restoreReloadGuard = false;

/**
 * 统一数值上限：EXP / 微调倍率 / 成本都用它收口。
 * 取 1e300 而不是 Number.MAX_VALUE，是为了给后续乘法留出余量，
 * 避免 1e308 × 2 = Infinity 再次污染存档。
 */
var NUM_MAX = 1e300;

/**
 * 用途上限（v0.16.0）
 *
 * energy.power 与 training[].alloc 都允许导入任意有限值，
 * 二者相乘（alloc × powEff × trainMul × dt）可以溢出成 Infinity。
 * 一旦 Infinity 落进 progress，encodeSave 的有限性校验就会拒绝写盘，
 * 玩家此后每一秒的进度都存不下来（旧档还在，新进度全丢）。
 * 所以这条乘法链上的字段在读档时先夹到「用途上限」：
 * 上限比任何正常玩法能摸到的值高出好几个数量级，正常档一位数字都不会变。
 */
var FIELD_MAX    = 1e15;   // 分配量 / 等级：单字段上限
var POWER_MAX    = 1e9;    // 效率 / 回复倍率：单字段上限
var PROGRESS_MAX = 1e30;   // 修行进度：单字段上限

/** 任意输入 → 非负整数；NaN / Infinity / 负数一律归 0，且不用 32 位截断（防 2^31 变负） */
function intOf(v){
  if (typeof v !== 'number' || !isFinite(v)) return 0;
  if (v <= 0) return 0;
  var n = Math.floor(v);
  if (!isFinite(n)) return FIELD_MAX;
  return n > FIELD_MAX ? FIELD_MAX : n;
}

/** 进度值收口：非有限 → 上限，负数 → 0（奇迹 / 微调这类本地累加后统一写回前过一遍） */
function clampProgress(v){
  if (typeof v !== 'number' || isNaN(v)) return 0;
  if (!isFinite(v)) return v > 0 ? PROGRESS_MAX : 0;
  if (v < 0) return 0;
  return v > PROGRESS_MAX ? PROGRESS_MAX : v;
}

/** 把任意输入收进 [0, NUM_MAX]；非数字/NaN/Infinity 一律回落 0 */
function clampNum(v, max){
  var cap = (typeof max === 'number' && isFinite(max) && max > 0) ? max : NUM_MAX;
  if (typeof v !== 'number' || isNaN(v)) return 0;
  if (!isFinite(v)) return v > 0 ? cap : 0;
  if (v < 0) return 0;
  return v > cap ? cap : v;
}

/**
 * 统一 EXP 入账：先算后验，只有结果有限才落盘。
 * 返回实际入账值（被上限截断时是截断后的值）。
 */
function addExp(amount){
  if (!gameState || !gameState.exp) return 0;
  var gain = Math.floor(clampNum(amount, NUM_MAX));
  if (!(gain > 0)) return 0;
  var nextCur = gameState.exp.current + gain;
  var nextTotal = gameState.exp.total + gain;
  if (!isFinite(nextCur) || !isFinite(nextTotal)){
    /* 余额已经顶到上限：只补到上限，绝不让 Infinity 进存档 */
    gain = Math.max(0, Math.floor(Math.min(NUM_MAX - gameState.exp.current, NUM_MAX - gameState.exp.total)));
    if (!(gain > 0)) return 0;
    nextCur = gameState.exp.current + gain;
    nextTotal = gameState.exp.total + gain;
  }
  gameState.exp.current = clampNum(nextCur, NUM_MAX);
  gameState.exp.total = clampNum(nextTotal, NUM_MAX);
  return gain;
}

/** 只读保护时提示一次，避免自动保存每 10 秒刷屏 */
function warnReadonlySave(){
  var now = Date.now();
  if (now - readonlyToastAt < 8000) return;
  readonlyToastAt = now;
  toast('主存档来自更新版本（v' + futureSaveVersion + '），已保护不再覆盖；本次保存写入了兼容副本（可在「设置」页恢复或导出）');
}

/* =========================================================
   v0.23.1（审计 P1-03）：兼容副本的恢复 / 导出入口
   —— 主档来自更新版本时，只读保护期间玩的进度写进 COMPAT_SAVE_KEY；
      以前刷新页面只读主档，这部分进度没有任何入口能取回，后续兼容保存还会把它覆盖。
      现在：设置页提供「导出 / 用兼容副本覆盖主档 / 忽略」三个操作，
      覆盖前先把主档原文存进 PRECOMPAT_KEY，两份原文都保留，随时能换回来。
   ========================================================= */
var COMPAT_PREV_KEY  = 'gensokyo-ngu.save.compat.prev.v1';   // 上一份兼容副本（每次写新副本前滚存，防误覆盖）
var PRECOMPAT_KEY    = 'gensokyo-ngu.save.precompat.v1';     // 覆盖主档前的主档原文备份

/** 读取兼容副本的元信息（不存在 / 解不开返回 null） */
function compatSaveInfo(){
  try {
    var text = localStorage.getItem(COMPAT_SAVE_KEY);
    if (!text) return null;
    var raw = null;
    try { raw = decodeSave(text); } catch (e){ raw = null; }
    var at = 0, ver = 0;
    if (raw && typeof raw === 'object'){
      ver = Math.floor(numOr(raw.version, 0));
      if (raw.meta && typeof raw.meta === 'object'){
        at = Math.max(numOr(raw.meta.lastSave, 0), numOr(raw.meta.lastSaveTime, 0), numOr(raw.meta.lastActiveAt, 0));
      }
    }
    return { exists: true, text: text, at: at, version: ver, bytes: text.length };
  } catch (e2){
    return null;
  }
}

/** 导出兼容副本（复制到剪贴板，返回原文） */
function exportCompatSave(){
  var info = compatSaveInfo();
  if (!info){ toast('没有兼容副本可导出'); return ''; }
  try { copyText(info.text, '兼容副本存档串已复制'); } catch (e){ toast('兼容副本读取成功，请手动导出'); }
  return info.text;
}

/** 用兼容副本覆盖主档：主档原文先存 PRECOMPAT_KEY，再写入兼容副本 */
function restoreCompatSave(){
  var info = compatSaveInfo();
  if (!info){ toast('没有可恢复的兼容副本'); return false; }
  /* 先完整校验兼容副本，坏档绝不动主档 / 不删副本 */
  var next = null;
  try { next = readSaveState(info.text); } catch (e0){ next = null; }
  if (!next){ toast('兼容副本无法读取，未覆盖主档'); return false; }
  try {
    var mainRaw = localStorage.getItem(SAVE_KEY);
    if (mainRaw !== null) localStorage.setItem(PRECOMPAT_KEY, mainRaw);
    localStorage.setItem(SAVE_KEY, info.text);
    localStorage.setItem(BACKUP_KEY, info.text);
    localStorage.removeItem(COMPAT_SAVE_KEY);
    readonlySave = false;
    futureSaveVersion = 0;
    preserveDamagedSave = false;
    /* 让内存立即与刚写回的主档一致，并拦住此次重载触发 beforeunload / pagehide 时的旧状态回写 */
    gameState = next;
    restoreReloadGuard = true;
    try {
      if (typeof clampResourcesToCaps === 'function') clampResourcesToCaps();
      if (typeof refreshIdle === 'function') refreshIdle();
      if (typeof refreshMagicIdle === 'function') refreshMagicIdle();
    } catch (eRe){ /* 展示层刷新失败不影响已恢复的存档 */ }
    toast('已用兼容副本覆盖主档（旧主档原文已备份），正在重新载入…');
    return true;
  } catch (err){
    toast('恢复兼容副本失败：' + (err && err.message ? err.message : '未知错误'));
    return false;
  }
}

/** 重载未发生时解除「恢复兼容副本」的离场保存保护（设置页自动重载兜底用） */
function clearRestoreReloadGuard(){ restoreReloadGuard = false; }

/** 忽略兼容副本（删除，不影响主档） */
function discardCompatSave(){
  try { localStorage.removeItem(COMPAT_SAVE_KEY); return true; } catch (e){ return false; }
}

var TICK_MS = 100;      // 主循环目标间隔 100ms（实际以 Date.now() 真实时间差为准）

var MAX_DT = 1;         // 单帧正常推进上限（秒）；超过说明被节流过，走后台追赶

var AUTOSAVE_SEC = 10;  // 自动保存间隔

/* —— 后台追赶（v0.20.0）——
   切后台 / 手机锁屏时浏览器会节流甚至完全停掉定时器，回到前台必须按真实时间差补齐，
   否则挂机进度会凭空蒸发。 */
var CATCHUP_MAX_SEC   = 1800;   // ≤30 分钟：前台批量追赶；更久交给离线引擎粗算
var CATCHUP_BUDGET_MS = 250;    // 单次追赶最多占用多少毫秒（防卡死）
var CATCHUP_STEP_MAX  = 5;      // 追赶的最大步长（秒）
var CATCHUP_LOG_MIN   = 10;     // 补算超过这么多秒才播报

var COMBAT_INTERVAL = 0.5;   // 战斗中每 0.5 秒互攻一次

var HP_REGEN_RATE = 0.2;     // 非战斗状态每秒恢复最大血量的 20%

var REBIRTH_UNLOCK_STAGE = 5;// 历史击败第 5 关后永久解锁异变轮回

var STEP_MODES = ['1', '10', '25%', '50%', 'MAX'];

var ATK_IDS = ['atk1', 'atk2', 'atk3', 'atk4', 'atk5', 'atk6'];

var DEF_IDS = ['def1', 'def2', 'def3', 'def4', 'def5', 'def6'];

var ALL_IDS = ATK_IDS.concat(DEF_IDS);

var BLOOD_PILL_CD = 60 * 60;   // 猩红灵丹基础冷却（秒）· v0.21.3：600s → 3600s，单次收益同时 ×3.5

/* ---- 掉率常量（本轮收紧） ---- */
var BOSS_DROP_MULT    = 1.5;    // 区域头目装备掉率倍率

var STONE_DROP_NORMAL = 0.10;   // 普通小怪强化石掉率

var STONE_DROP_BOSS   = 0.25;   // 区域头目强化石掉率

/* 图鉴「幻想乡奇物志」全满（8 件散件全 Lv.100）的永久奖励 */
var MISC_SET_DROP = 20;         // 全局掉率 +20%

var MISC_SET_NGU  = 15;         // 全 NGU 速度 +15%

var MISC_SET_EXP  = 300;        // 一次性 300 EXP

/* 背包容量 / 装备槽（放在 defaultState 之前，避免初始化顺序问题）
   v0.17.0 容量重排：初始 24，里程碑 +16，经验商店 +40 / 后期扩板 +28，
   圈钱小店的隙间口袋再 +8 —— 全解锁 116 格。 */
var BAG_MIN     = 24;   // 新档初始背包格（6×4）

var BAG_LEGACY_MIN = 16;  // v0.16.0 及更早的初始格数：老档按 +8 补齐

var BAG_MAX     = 108;  // 非口袋容量上限（初始 + 里程碑 + 经验商店两条线）

var TRINKET_MAX = 5;    // 饰品槽上限（v0.25.0：4 → 5，第 5 格由邪恶奇迹「邪恶第五饰品槽」解锁）

var BAG_ARRAY_MAX = 120; // 背包内部数组长度：116 + 余量（隙间口袋全买也不越界）

/* 溢出暂存区（v0.18.0）：背包满且无法合并时的新掉落先放这里，绝不静默丢弃。
   读档时只会往末尾 push(null) 扩容，绝不重置 / 覆盖 / 截断已有格子。 */
var OVERFLOW_MAX = 20;

/* 里程碑自动扩容（v0.17.0）：到关即生效，不需要购买，跨轮回永久保留 */
var BAG_MILESTONES = [
  { stage: 25,  add: 4, why: '魔力 / 红雾解锁，掉落开始变多' },
  { stage: 100, add: 4, why: '风神录篇通关，套装开始成套进包' },
  { stage: 175, add: 8, why: '神灵庙篇通关，三套换装 + 强化石全塞得下' }
];

/** 里程碑给的格数（按历史最高关累计） */
function bagMilestoneBonus(best){
  var n = 0;
  var b = intOf(best);
  for (var i = 0; i < BAG_MILESTONES.length; i++){
    if (b >= BAG_MILESTONES[i].stage) n += BAG_MILESTONES[i].add;
  }
  return n;
}

/** 背包保底格数：初始 + 已达到的里程碑 */
function bagBaseFloor(best){
  return BAG_MIN + bagMilestoneBonus(best);
}

/**
 * 把背包格数抬到当前里程碑保底值（v0.17.0）
 * 只在「差多少补多少」时动手，因此读档、跨关、重复调用都幂等。
 * 返回本次补上的格数（0 表示没变）。
 */
function syncBagSlots(){
  if (!gameState || !gameState.inventory) return 0;
  var inv = gameState.inventory;
  var floor = bagBaseFloor(gameState.incursion ? gameState.incursion.bestStageEver : 0);
  var cur = Math.floor(numOr(inv.bagSize, BAG_MIN));
  if (cur >= floor) return 0;
  var cap = (typeof bagSizeCap === 'function') ? bagSizeCap() : BAG_MAX;
  var next = Math.min(cap, floor);
  inv.bagSize = next;
  if (typeof invSigCache !== 'undefined') invSigCache = '';
  return next - cur;
}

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
/**
 * 隙间微调等级上限：hackMul 是 (1+L×lin) × msMul^(L/msStep) 的指数增长，
 * 最陡的一条（msMul 1.35 / step 5）在 L≈1.15 万时就会顶到 double 上限。
 * 取 1 万：正常玩法的信仰成本（1.18^L）远到不了这里，纯属溢出护栏。
 */
var HACK_MAX_LEVEL = 10000;
var EVIL_HACK_MAX_LEVEL = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.maxLevel) || 2000;
var DIGGER_MAX_LEVEL = 380; // 所有寻宝机在此上限内的升级费用和运转消耗均为有限数
var DIGGER_UNLOCK_STAGE = 128;   // 娜兹玲寻宝队（星莲船篇）
var MACGUFFIN_UNLOCK_STAGE = 153;   // 小神灵挂件（神灵庙篇）

/* 装备槽的固定 id 顺序：头 / 防具 / 武器 / 饰品1~4 */
var EQUIP_SLOT_IDS = ['head', 'body', 'weapon', 'trinket', 'trinket2', 'trinket3', 'trinket4', 'trinket5'];

var MAGIC_UNLOCK_STAGE  = 25;   // 魔力 + 红雾仪式 + 红魔馆

var NGU_UNLOCK_STAGE    = 38;   // 灵力 NGU（白玉楼前期）

var MNGU_UNLOCK_STAGE   = 50;   // 魔力 NGU（击败第 50 关八云蓝）

var CHAL_UNLOCK_STAGE   = 42;   // 东方挑战模式

var SAKURA_UNLOCK_STAGE = 45;   // 西行妖（击败幽幽子）

/* 顶部快捷条的自定义按钮默认值（可改、写进存档） */
var DEFAULT_CUSTOM_INPUTS = [500, 2000, 10000, 50000];

var BOSS_COUNT = BOSSES.length;

/* v0.23.0：邪恶第 1～25 关（《鬼形兽篇》）；v0.26.0：续至 50 关（《虹龙洞篇》） */
var EVIL_BOSS_COUNT = EVIL_BOSSES.length || 50;

/**
 * 当前是否处于邪恶难度。
 * 注意：必须写成函数声明（formulas.js 比 training.js 先加载，运行时调用）。
 */
function isEvil(){
  return !!(gameState && gameState.difficulty === 'evil');
}

/** 当前难度的 Boss 总数：普通 250 / 邪恶 50 */
function bossCountNow(){
  return isEvil() ? EVIL_BOSS_COUNT : BOSS_COUNT;
}

/**
 * 邪恶难度默认子状态（v0.23.0）。
 * ngus 键按 GAME_DATA.EVIL_NGU_DEFS / EVIL_NGU_MAGIC_DEFS（data/systems.js）预置；
 * 定义表尚未提供时退化为空对象，后续由 sanitize()/邪恶 NGU 模块惰性补齐。
 */
function defaultEvilNgus(){
  var o = { lv:{}, prog:{}, alloc:{} };
  var defs = (GAME_DATA.EVIL_NGU_DEFS || []).concat(GAME_DATA.EVIL_NGU_MAGIC_DEFS || []);
  for (var i = 0; i < defs.length; i++){
    var id = defs[i] && defs[i].id;
    if (!id) continue;
    o.lv[id] = 0;
    o.prog[id] = 0;
    o.alloc[id] = 0;
  }
  return o;
}

/* =========================================================
   v0.24.0：夜雀食堂（Cooking）与邪恶挑战 5 项矩阵的共用辅助
   ========================================================= */
/** 邪恶挑战完成次数默认表：旧 2 项键名保持不变，新 3 项独立追加 */
function defaultEvilChallenges(){
  var o = { evilNoGear:0, evilSpeed:0, evil_basic:0, evil_no_magic:0, evil_no_ngu:0 };
  var defs = (GAME_DATA.EVIL_CHALLENGES || []);
  for (var i = 0; i < defs.length; i++){
    var id = defs[i] && defs[i].id;
    if (id && typeof o[id] !== 'number') o[id] = 0;
  }
  return o;
}

/** 夜雀食堂解锁：邪恶难度历史最高击败第 12 关（老档已打过直接解锁） */
function cookingUnlocked(){
  var need = (GAME_DATA.COOKING_CONFIG && GAME_DATA.COOKING_CONFIG.unlockEvilStage) || 12;
  var ev = gameState && gameState.evil;
  return !!(ev && intOf(ev.bestStage) >= need);
}

/** 夜雀食堂默认状态（深拷贝，避免多个存档共享同一数组 / 对象） */
function defaultCooking(){
  var up = {};
  var defs = GAME_DATA.COOKING_UPGRADES || [];
  for (var i = 0; i < defs.length; i++) up[defs[i].id] = 0;
  return {
    cp: 0,
    totalDeliciousness: 0,
    mealsEaten: 0,
    glowMealsEaten: 0,     // v0.25.0：吃掉过的 100% 发光神级料理锅数（成就奖杯用）
    currentMealIndex: 0,
    targetRecipe: [5, 5, 5, 5, 5, 5],
    currentRecipe: [5, 5, 5, 5, 5, 5],
    cookElapsedSec: 0,
    autoServeEnabled: true,
    upgrades: up
  };
}

/** 随机隐藏黄金配比：6 项各 0~10 整数 */
function randomCookingRecipe(){
  var a = [];
  for (var i = 0; i < 6; i++) a.push(Math.floor(Math.random() * 11));
  return a;
}

/** 判断配比数组是否「未初始化 / 全默认占位」 */
function isPlaceholderRecipe(arr){
  if (!Array.isArray(arr) || arr.length !== 6) return true;
  for (var i = 0; i < 6; i++){
    if (Math.floor(numOr(arr[i], 5)) !== 5) return false;
  }
  return true;
}

/**
 * 地狱卷王认证：全部邪恶挑战均达到 runMax（默认 5 项 × 3/3 = 15 次）。
 * 纯动态判定，不另存状态；界面与公式都从这里取。
 */
function evilKingCertOn(){
  var defs = GAME_DATA.EVIL_CHALLENGES || [];
  if (!defs.length || !gameState || !gameState.evil || !gameState.evil.challenges) return false;
  for (var i = 0; i < defs.length; i++){
    var d = defs[i];
    if (!d || !d.id) continue;
    var need = d.runMax || 3;
    if (intOf(gameState.evil.challenges[d.id]) < need) return false;
  }
  return true;
}

/* 中间导航栏：locked 由 isNavLocked() 动态判定
   （异变轮回 / 经验商店不再占用导航位，改由左栏常驻按钮进入） */
var NAV_ITEMS = [
  { id:'training',  label:'基础修行',   hint:'' },
  { id:'incursion', label:'异变推图',   hint:'' },
  { id:'ngu',       label:'NGU',        hint:'历史击败第 38 关后解锁' },
  { id:'blood',     label:'红雾仪式',   hint:'历史击败第 25 关「红魔馆」后解锁' },
  { id:'sakura', label:'西行妖', hint:'历史击败第 45 关「西行寺幽幽子」后解锁' },
  { id:'money', label:'怀表与赛钱', hint:'历史击败第 55 关后解锁' },
  { id:'diggers', label:'寻宝队',   hint:'历史击败第 128 关「娜兹玲」后解锁' },
  { id:'macguffins', label:'小神灵', hint:'历史击败第 153 关「响子·山谷回声」后解锁' },
  { id:'tsuku', label:'付丧灵气', hint:'历史击败第 178 关「若鹭姬·水符」后解锁' },
  { id:'quests', label:'幻想乡委托板', hint:'历史击败第 203 关「铃瑚」后解锁' },
  { id:'cards', label:'四季卡牌', hint:'历史击败第 228 关「拉尔瓦·蝶符」后解锁' },
  { id:'cooking', label:'夜雀食堂', hint:'邪恶难度击败第 12 关后解锁' },
  { id:'wish', label:'信仰与奇迹', hint:'通关第 100 关 · 进入《地灵殿篇》第 102 关后解锁信仰' },
  { id:'market', label:'能力卡黑市', hint:'邪恶难度击败第 30 关后解锁' },
  { id:'adventure', label:'幻想乡冒险', hint:'历史击败第 10 关「琪露诺·完美冻结」后解锁' },
  { id:'inventory', label:'物品栏',     hint:'历史击败第 10 关「琪露诺·完美冻结」后解锁' },
  { id:'trophies',  label:'成就奖杯',   hint:'' }
  /* 成就 / 统计 / 设置 已并入「游戏信息」枢纽（左栏底部入口） */
];

/* 视图仍然保留，轮回 / 商店从左侧按钮进入，冒险与物品栏在导航栏 */
var VIEW_IDS = ['training', 'incursion', 'ngu', 'blood', 'adventure', 'sakura', 'money', 'wish', 'market', 'diggers', 'macguffins', 'tsuku', 'quests', 'cards', 'cooking', 'inventory', 'trophies', 'rebirth', 'expShop', 'sellout', 'info'];

/* 左上角快捷分配：预设值 */
var PRESETS = ['max', 'half', 'quarter', 'spareHalf'];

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

    /* —— 难度轨（v0.23.0 邪恶难度二周目双轨）——
       incursion.stage / incursion.bestStageEver / rebirth.number 恒为「当前难度」的活动值；
       另一条轨道的值暂存在 evil.* / normalStash.* 里，切换难度时互换。 */
    difficulty: 'normal',                 // 'normal' | 'evil'
    evil: {
      unlocked: false,                    // 普通难度 bestStageEver >= 250 后置真
      number: 1,                          // 邪恶难度永久 Number（独立保存）
      bestStage: 0,                       // 邪恶历史最高关（0..50）
      stashStage: 1,                      // 邪恶难度「当前关」暂存（不在邪恶难度时保存这里）
      ngus: defaultEvilNgus(),            // 邪恶 NGU：{ lv:{}, prog:{}, alloc:{} }
      challenges: defaultEvilChallenges() // 邪恶挑战完成次数 0..3（5 项：evilNoGear / evilSpeed / evil_basic / evil_no_magic / evil_no_ngu）
    },
    normalStash: { stage: 1, bestStage: 0, number: 1 },   // 在邪恶难度时，普通难度的当前关 / 最高关 / Number 暂存
    evilBestStage: 0,   // v0.25.0：邪恶历史最高关镜像（= max(evil.bestStage, 邪恶轨 bestStageEver)），供解锁判定与外部读取

    /* —— v0.24.0 夜雀食堂（Cooking）：全难度永久双向生效，轮回 / 切难度 100% 保留 —— */
    cooking: defaultCooking(),

    /* —— v0.25.0 邪恶隙间微调：等级 / 进度 / 倍率永久保留；allocated 为当前投入的信仰（重生 / 挑战 / 切难度回收） —— */
    evilHacks: { levels:{}, progress:{}, allocated:{} },

    /* —— v0.25.0 邪恶守矢奇迹：等级 / 进度 / 激活状态永久保留（与普通奇迹共享研究池） —— */
    evilWishes: { active:{}, levels:{}, progress:{} },

    /* —— v0.26.0 能力卡黑市：MC / 已买断 / 等级 / 已装备 / 卡槽；全部永久保留，永不重置 —— */
    market: { mc:0, totalMc:0, bought:{}, levels:{}, active:{}, slots:3 },

    /* —— v0.25.0 幻想乡成就奖杯墙（36 项）：unlocked = id -> 点亮时间戳；flags = 事件型彩蛋埋点 ——
       AP 在点亮时一次性发放；旧 31 项成就迁移到 legacyAchievements，互不覆盖。 */
    achievements: {
      unlocked: {},
      flags: {
        savedOnce: false, openedHelp: false, trashedItem: false,
        usedLoadout: false, offlineHour: false, cookedGlow: false
      }
    },

    meta: {
      lastSave: 0,     // 上次保存时间戳
      lastSaveTime: 0, // 离线收益结算用的保存时间戳
      lastActiveAt: 0, // 上次「在线」时间戳（v0.20.0：切后台/关页时也写，用于精确算离开时长）
      autoSavedAt: 0,  // 上次自动保存时间戳
      playTime: 0,     // 累计游玩秒数
      saveVersion: VERSION  // 存档来源版本（sanitize 写入，用于版本门禁提示）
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
      dropBonus: 0,    // 红雾寻宝：旧档掉率加成（百分点，v0.21.3 起只读、按对标迁移进 bloodDropSpent）
      bloodDropSpent: 0, // 红雾寻宝：本轮累计投入的红雾（v0.21.3，重生清零）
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

    /* —— 上一次重生的快照（面板「上次重生」列用） —— */
    lastRebirth: null,   // { best, tf, mult, minutes, upgraded, at }

    /* —— 首次导出备份奖励（每份存档一次，跨重生永久） —— */
    firstExportRewarded: false,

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
      alloc: {},         // id -> 已分配信仰（重生回收）
      milestoneMode: false  // 河童黑客脚本：里程碑档位显示
    },

    /* —— 幻想乡冒险 —— */
    adventure: {
      unlocked: false,
      base: { power: 10, toughness: 10, maxHp: 100, regen: 2 },  // 基础四维
      zone: 0,            // 当前区域 0..15（0 = 安全区；4/6/9/12/15 = 泰坦图）
      lastZone: 1,        // 上次战斗区域（满血自动返图用）
      lastFarmZone: 1,    // 上次刷宝的普通地图（v0.20.11，「返回上次刷宝图」用）
      hp: 100,            // 当前冒险生命
      idle: true,         // 挂机模式
      autoReturn: true,   // 满血自动返图
      monster: null,      // 当前怪物
      respawn: 0,         // 刷新倒计时
      atkCd: 0,           // 普攻冷却
      monsterAtkCd: 0,    // 怪物出手冷却
      guardTimer: 0,      // 结界格挡剩余秒数
      charge: 0,          // 蓄力状态：下次攻击 ×2
      cd: { basic: 0, strong: 0, pierce: 0, charge: 0, guard: 0, heal: 0, final: 0 },
      titans: (function(){  // 定时泰坦：5 只全部预置，避免新档与读档字段集不一致
        var o = {};
        for (var i = 0; i < TITANS.length; i++) o[TITANS[i].id] = { kills: 0, cooldown: 0, autoKill: false };
        return o;
      })(),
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
      equipped: { head:null, body:null, weapon:null, trinket:null, trinket2:null, trinket3:null, trinket4:null, trinket5:null },
      bag: (function(){ var b = []; for (var i = 0; i < BAG_ARRAY_MAX; i++) b.push(null); return b; })(),
      bagSize: BAG_MIN,     /* 可见背包格：24 → 116 */
      bagBase: BAG_MIN,     /* 该档创建时的初始格数（老档迁移用，见 sanitize） */
      overflow: [],         /* 溢出暂存区：背包满时的新掉落暂存于此（最多 OVERFLOW_MAX） */
      trinketSlots: 1,      /* 已解锁的饰品槽：1 → 3（QP 商店再 +1、邪恶奇迹再 +1，硬顶 5） */
      selected: null,     // { where:'bag'|'equip', key }
      autoMerge: true,    // 自动合并新掉落
      autoBoost: true,    // 自动注入新灵石
      filterMaxed: false, // v0.20.15：过滤已满级（Lv.100）重复掉落（老档默认关）
      newDrops: false,    // 背包里有未处理的新掉落（导航黄点）
      loadouts: [null, null, null, null, null],  // 5 套换装预设（v0.22.1：初始 3 套，EXP / AP 商店各扩 1 套，上限 5）
      loadoutNames: ['推图攻防', '刷宝掉率', '挂机速度', '方案 4', '方案 5']   // 配装自定义名称
    },

    /* —— 幻想乡委托板（第 203 关解锁）——
       majors：重要委托列表（最多 6 条，每条自强独立进度；委托物纯计数不占背包）
       minor ：日常委托（无限接取，佛系模式自动领奖并接下一个）
       seeded：是否已发过第一份重要委托（老档升级后补发用） */
    quests: {
      majors: [], minor: null, seeded: false,
      majorTimer: 0, idle: false, idleTimer: 0, seq: 0,
      completed: 0, majorCompleted: 0, minorCompleted: 0, idleClaims: 0, qpSpent: 0
    },
    qp: { current:0, total:0 },
    qpShop: {},

    /* —— 四季卡牌（第 228 关解锁）：独立卡组暂存栏，跨重生永久保留 —— */
    cards: {
      dust: 0,            // 四季魔尘
      genTimer: 0,        // 下一张卡牌的凝聚进度（秒，达到 genSeconds 出 1 张）
      seq: 0,             // 卡牌自增 id
      target: 'atk',      // 当前选中的献祭属性
      cards: [],          // { id, season, attr, locked }
      cast: {},           // attr -> 永久基值 pts
      castCount: 0, yeetCount: 0, dustTotal: 0
    },

    /* —— 自动推进：解锁下一阶时自动分流 —— */
    trainingAuto: false,

  /* —— 生涯统计 —— */
    stats: {
      totalPlaySeconds: 0,
      totalMonstersKilled: 0,
      totalFruitsHarvested: 0,
      totalExpSpent: 0,
      totalPills: 0,
      filteredMaxed: 0,   // v0.20.15：被「过滤已满级装备」丢掉的件数（累计）
      normalClearShown: false,  // v0.22.1：《普通难度 250 关通关纪念证书》是否已弹过（首次击败 250 关后置真）
      bestNumber: 1,            // v0.22.1：历史最高 Number（证书展示用，Boss 击杀时采样）
      totalRituals: 0,          // v0.25.0：累计施放血魔法法术次数（成就奖杯用）
      manualSaves: 0,           // v0.25.0：手动保存 / 导出点击次数（成就奖杯用）
      helpClicks: 0,            // v0.25.0：点击绿色 [该怎么做?] 帮助按钮次数
      trashUsed: 0,             // v0.25.0：使用背包垃圾桶销毁物品次数
      loadoutUsed: 0,           // v0.25.0：使用一键换装预设次数
      maxOfflineSec: 0          // v0.25.0：单次离线结算的最大秒数（成就奖杯用）
    },

    /* —— 东方挑战模式 —— */
    challenge: {
      active: null,          // { id, target, startedAt, runIndex }
      done: {},              // id -> 已完成次数
      savedNumber: 1         // 挑战前备份的 Number
    },


    /* —— 旧 31 项成就：id -> 解锁时间戳（v0.25.0 起迁到 legacyAchievements；旧档自动迁移） —— */
    legacyAchievements: {},


    /* —— 娜兹玲寻宝队（第 128 关解锁）：每台 machine 的 上限等级 / 运行等级 —— */
    diggers: {
      exp:   { max: 0, act: 0 },
      drop:  { max: 0, act: 0 },
      stats: { max: 0, act: 0 },
      adv:   { max: 0, act: 0 },
      engu:  { max: 0, act: 0 },
      mngu:  { max: 0, act: 0 },
      wish:  { max: 0, act: 0 },
      blood: { max: 0, act: 0 }
    },

    /* —— 寻宝队：缺项补 0，运行等级夹在 [0, 上限]，未解锁时一律停摆 —— */
    /* —— 小神灵挂件（第 153 关解锁）：slots 存已装备 id，cur/perm 两种等级 —— */
    macguffins: {
      slots: [],
      kills: 0,          // 击杀成长余数（每 15 杀 +1 本轮等级）
      red:     { cur: 0, perm: 0 },
      blue:    { cur: 0, perm: 0 },
      green:   { cur: 0, perm: 0 },
      purple:  { cur: 0, perm: 0 },
      gold:    { cur: 0, perm: 0 },
      white:   { cur: 0, perm: 0 },
      orange:  { cur: 0, perm: 0 },
      rainbow: { cur: 0, perm: 0 }
    },

    /* —— 套装图鉴：每件装备历史最高等级 —— */
    collection: {},
    setBonus: {
      shrine:false, ice:false, red:false, titan:false, youmu:false, meikai:false,
      misc:false, sellout:false,
      zhu:false, eien:false, eternity:false, misc2:false, pit:false,
      kappa:false, moriya:false, suwako:false, misc3:false,
      jigoku:false, chireiden:false, misc4:false, koishi:false,
      myouren:false, senjin:false, misc5:false, nue:false,
      graveyard:false, mausoleum:false, misc6:false, tanuki:false,
      wakai:false, keijou:false, misc7:false, raiko:false,
      dream:false, lunar:false, misc8:false, hecatia:false,
      seasons:false, backdoor:false, okina:false, misc9:false,
    sanzu:false, primate:false, saki:false, evil_misc1:false,  // v0.23.0 邪恶篇套装 / 鬼形兽收集套
    market:false, tengu:false, momoyo:false, evil_misc2:false  // v0.26.0 虹龙洞篇套装 / 虹龙洞收集套
    },

    /* —— 界面状态（一并存入存档） —— */
    ui: {
      view: 'training',
      stepIndex: 0,
      shopTab: 'energy',     // 经验商店分类：energy / magic / faith / adv / sys / misc / special
      shopQty: 0,            // 自定义购买数量（0 = 未启用）
      shopRatios: { energy:[4, 4, 2], magic:[4, 4, 2], faith:[4, 4, 2] },
      shopSyncAdv: false,    // 力量 / 韧性同步购买
      shopSyncAtkDef: false, // 土豪攻防同步购买
      selloutHideOwned: false,   // 圈钱小店：隐藏已购满项（v0.20.3）
      numFmt: 'suffix'       // 数字格式：'suffix' 字母缩写 / 'sci' 科学计数法
    },

    /* —— 顶部快捷条的自定义按钮（4 个，可改） —— */
    customInputs: [500, 2000, 10000, 50000],
    trainSync: false,        // 基础修行「攻防同步」
    claimedFreeInfoAp: false,   // 「游戏信息 → 作者的话」里的 200 AP 见面礼是否已领

    /* —— 新手引导状态（跨重生与挑战保留，仅硬重置清空） —— */
    tutorial: {
      welcomeDismissed: false,     // 首次游玩欢迎卡是否已关掉（老档迁移时自动置 true）
      checklistDismissed: false,   // 点过 [不再显示] 或 6 步毕业
      checklistCollapsed: false,   // 折叠清单（只剩顶部一行）
      checklistManual: false,      // 玩家在设置里主动「重新显示」过（优先于兜底隐藏）
      seenUnlockTips: {}           // 已读的关键节点横幅 key -> true
    }
  };
}

var gameState = defaultState();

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
  /* 溢出/坏值别再显示成 0：'0' 会把人往"攻击力归零"的错误方向带 */
  if (typeof n !== 'number') return '0';
  if (n === Infinity) return '∞';
  if (n === -Infinity) return '-∞';
  if (isNaN(n)) return 'NaN';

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

/** 高精度倍率（异变倍率专用）：< 10 时保留 4 位小数，让前期的微小增长肉眼可见 */
function fmtMultPrec(n){
  if (typeof n !== 'number' || !isFinite(n)) return '0.0000';
  if (Math.abs(n) < 10) return n.toFixed(4);
  return fmtMult(n);
}

/** 增长百分比文案：+0.33% */
function growthPctText(mult){
  var pct = (mult - 1) * 100;
  if (!isFinite(pct)) return '+0%';
  var abs = Math.abs(pct);
  var digits = abs < 10 ? 2 : 1;
  return (pct >= 0 ? '+' : '') + pct.toFixed(digits) + '%';
}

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

/* =========================================================
   进度条「防闪烁满条锁定」（对齐原版 NGU Idle，v0.20.2）
   —— 每秒能跑完 ≥4 次（单轮 ≤0.25 秒）时，0%→100% 的中间态根本画不出来：
      100ms 的主循环一帧就跨掉 40% 以上的进度，屏幕上只剩抽搐。
      原版的做法是直接锁 100% 常亮，只让旁边的等级数字继续涨；
      速度掉回 4 次/秒以下，立刻恢复正常的 0%→100% 推进。
   判定只读「单轮成本 / 每秒进度产出」，不碰任何 DOM。
   ========================================================= */
var BAR_LOCK_PER_SEC = 4;

/** 每秒完成次数（cost：单轮成本，rate：已按分配量算好的每秒进度产出） */
function barPerSec(cost, rate){
  if (!(cost > 0) || !(rate > 0)) return 0;
  var v = rate / cost;
  return (isFinite(v) && v > 0) ? v : 0;
}

/** 该进度条是否已进入「满条锁定」区（≥4 次/秒） */
function barLocked(cost, rate){
  return barPerSec(cost, rate) >= BAR_LOCK_PER_SEC;
}

/** 写进度条：locked 时锁 100% 并挂满条样式。
    只改 style.width 与一个 class，不做任何 DOM 结构改动。 */
function setBar(node, pct, locked){
  if (!node) return;
  setWidth(node, locked ? 100 : pct);
  var host = node.parentNode;
  if (host && host.classList) host.classList.toggle('fullbar', !!locked);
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

/** 秒数 -> mm:ss（超过 99 分钟直接显示分钟数） */
function mmss(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  var m = Math.floor(sec / 60);
  var s = sec % 60;
  return (m < 10 ? '0' + m : String(m)) + ':' + ('0' + s).slice(-2);
}

/* ---------- 统计格式化 ---------- */
function durHMS(sec){
  sec = Math.max(0, Math.floor(sec || 0));
  var h = Math.floor(sec / 3600);
  var m = Math.floor((sec % 3600) / 60);
  var s = sec % 60;
  return h + 'h ' + m + 'm ' + s + 's';
}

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

/**
 * 首次导出存档：一次性 +100 AP / +5 EXP，并解锁「未雨绸缪」
 *
 * v0.16.0：改用通用入账 addAp() / addExp()。
 * 旧版 `(ap | 0) + 100` 会让大于等于 2^31 的合法存量经 32 位转换翻成负数
 * （余额直接变负，扣不动也买不了），EXP 还绕过了上限校验。
 */
function grantFirstExportReward(){
  if (gameState.firstExportRewarded) return false;
  gameState.firstExportRewarded = true;

  if (!gameState.sellout || typeof gameState.sellout !== 'object') gameState.sellout = { ap: 0, bought: {} };
  if (typeof addAp === 'function') addAp(100);
  else {
    var ap = numOr(gameState.sellout.ap, 0);
    gameState.sellout.ap = Math.min(NUM_MAX, Math.max(0, ap) + 100);
  }

  if (typeof addExp === 'function') addExp(5);
  else {
    if (!gameState.exp || typeof gameState.exp !== 'object') gameState.exp = { current: 0, total: 0 };
    gameState.exp.current = numOr(gameState.exp.current, 0) + 5;
    gameState.exp.total = numOr(gameState.exp.total, 0) + 5;
  }

  if (typeof markAchFlag === 'function') markAchFlag('savedOnce');
  if (typeof checkLegacyAchievements === 'function') checkLegacyAchievements(true);
  /* 首次导出是玩家主动操作：直接走非静默，金色横幅正常弹出「仓鼠的自我修养」 */
  if (typeof checkAchievements === 'function') checkAchievements(false);
  if (typeof pushLog === 'function') pushLog('首次导出存档备份：+100 AP · +5 EXP（成就「未雨绸缪」已解锁）', 'good');
  if (typeof toast === 'function') toast('🎉 首次备份奖励：+100 AP · +5 EXP');
  if (typeof syncFirstExportUI === 'function') syncFirstExportUI();
  if (typeof updateUI === 'function') updateUI();
  saveGame(true);
  return true;
}

function encodeSave(state){
  return b64encode(JSON.stringify(state, function(key, value){
    if (typeof value === 'number' && !Number.isFinite(value)) throw new Error('存档包含非有限数值：' + key);
    return value;
  }));
}

function decodeSave(text){
  return JSON.parse(b64decode(text));
}

function numOr(v, fallback){
  return (typeof v === 'number' && isFinite(v)) ? v : fallback;
}

/** 严格数值：只认真正的有限 number；字符串 / NaN / Infinity 一律返回 null（不做隐式转换） */
function strictNum(v){
  return (typeof v === 'number' && isFinite(v)) ? v : null;
}

/**
 * 旧档显式迁移钩子：在 sanitize 之前把历史字段变换成当前结构。
 * 当前 v0.3~v0.6 的差异全是"新增字段"，靠 sanitize 的白名单重建补默认值即可，
 * 所以这里不做任何变换；未来若出现"换算"型变更（单位缩比 / 公式改版 / 字段改名
 * 且旧值需要保留），按 fromVersion 分支处理，再交给 sanitize 重建结构。
 */
function migrateState(raw, fromVersion){
  if (!raw || typeof raw !== 'object') return raw;
  return raw;
}

/** 把任意来源的数据规整成合法存档，缺字段自动补默认值 */
function sanitize(raw){
  var s = defaultState();
  if (!raw || typeof raw !== 'object') return s;

  /* —— 版本门禁 ——
     记录来源版本；比当前新时只提示、按已知字段尽力兼容（未知字段会被丢弃）。
     比当前旧时走 migrateState 做显式迁移，迁移完再按当前结构重建。 */
  var rawVer = Math.floor(numOr(raw.version, 1));
  if (!(rawVer >= 1)) rawVer = 1;
  s.meta.saveVersion = rawVer;
  raw = migrateState(raw, rawVer);

  /* —— 难度轨（v0.23.0）：先于 incursion / combat 清洗，决定活动关卡上限 ——
     老档没有 difficulty / evil / normalStash：读成 normal + 全默认，绝不破坏普通进度。 */
  s.difficulty = (raw.difficulty === 'evil') ? 'evil' : 'normal';
  var evilSrc = (raw.evil && typeof raw.evil === 'object') ? raw.evil : {};
  var nstSrc = (raw.normalStash && typeof raw.normalStash === 'object') ? raw.normalStash : {};
  var curBossCap = (s.difficulty === 'evil') ? EVIL_BOSS_COUNT : BOSS_COUNT;
  s.evil.number = Math.max(1, numOr(evilSrc.number, 1));
  s.evil.bestStage = clampInt(numOr(evilSrc.bestStage, 0), 0, EVIL_BOSS_COUNT);
  s.evil.stashStage = clampInt(numOr(evilSrc.stashStage, 1), 1, EVIL_BOSS_COUNT);
  s.evil.ngus = sanitizeEvilNgus(evilSrc.ngus);
  var evilChalSrc = (evilSrc.challenges && typeof evilSrc.challenges === 'object') ? evilSrc.challenges : {};
  /* v0.24.0：旧 2 项键名与进度原样保留；新 3 项独立键追加；兼容 camelCase 别名迁移 */
  var evilChalDefs = GAME_DATA.EVIL_CHALLENGES || [];
  var evilChalAlias = { evilBasic:'evil_basic', evilNoMagic:'evil_no_magic', evilNoNgu:'evil_no_ngu' };
  s.evil.challenges = defaultEvilChallenges();
  for (var eci = 0; eci < evilChalDefs.length; eci++){
    var echDef = evilChalDefs[eci];
    if (!echDef || !echDef.id) continue;
    var rawVal = evilChalSrc[echDef.id];
    if (rawVal === undefined && evilChalAlias[echDef.id] !== undefined) rawVal = evilChalSrc[evilChalAlias[echDef.id]];
    s.evil.challenges[echDef.id] = clampInt(numOr(rawVal, 0), 0, echDef.runMax || 3);
  }
  s.normalStash.number = Math.max(1, numOr(nstSrc.number, 1));
  s.normalStash.bestStage = clampInt(numOr(nstSrc.bestStage, 0), 0, BOSS_COUNT);
  s.normalStash.stage = clampInt(numOr(nstSrc.stage, 1), 1, BOSS_COUNT);

  /* —— 夜雀食堂（v0.24.0）：老档无 cooking 时补全默认；有则按白名单夹取，绝不 NaN —— */
  s.cooking = sanitizeCooking(raw.cooking);

  s.createdAt = numOr(raw.createdAt, s.createdAt);

  if (raw.meta && typeof raw.meta === 'object'){
    s.meta.lastSave = numOr(raw.meta.lastSave, 0);
    s.meta.lastSaveTime = numOr(raw.meta.lastSaveTime, s.meta.lastSave);
    s.meta.lastActiveAt = Math.max(0, numOr(raw.meta.lastActiveAt, 0));
    s.meta.autoSavedAt = numOr(raw.meta.autoSavedAt, 0);
    s.meta.playTime = Math.max(0, numOr(raw.meta.playTime, 0));
  }

  if (raw.energy && typeof raw.energy === 'object'){
    var e = raw.energy;
    s.energy.cap = Math.max(1, numOr(e.cap, 100));
    s.energy.power = Math.max(0, numOr(e.power, 1));
    s.energy.bars = Math.max(0, numOr(e.bars, 5));
    /* 清洗阶段先保留有限非负的原存量；装备 / 永久加成算完后在读档入口按有效上限统一裁剪 */
    s.energy.current = clampNum(numOr(e.current, s.energy.cap), NUM_MAX);
    s.energy.idle = Math.min(s.energy.current, Math.max(0, numOr(e.idle, s.energy.current)));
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
    var legacyBest = clampInt(numOr(inc.bestStage, 0), 0, curBossCap);

    s.incursion.stage = clampInt(numOr(inc.stage, 1), 1, curBossCap);
    s.incursion.bestStageThisRebirth = clampInt(numOr(inc.bestStageThisRebirth, legacyBest), 0, curBossCap);
    s.incursion.bestStageEver = clampInt(numOr(inc.bestStageEver, legacyBest), 0, curBossCap);
    s.incursion.cleared = (inc.cleared === true);
    s.incursion.numberMult = Math.max(1, numOr(inc.numberMult, 1));
    s.incursion.killsEver = sanitizeKillMap(inc.killsEver);
    s.incursion.killsThisRebirth = sanitizeKillMap(inc.killsThisRebirth);
    s.incursion.log = sanitizeLog(inc.log);
    s.incursion.rebirthUnlocked = (inc.rebirthUnlocked === true) || s.incursion.bestStageEver >= REBIRTH_UNLOCK_STAGE ||
                                  (s.difficulty === 'evil' && evilSrc.unlocked === true);
  }
  s.incursion.unlocked = true;

  /* —— 邪恶解锁判定 + 永久系统门槛用的「最高关」 ——
     邪恶难度下 incursion.bestStageEver 只是 1..25 的当前轨道进度；
     永久系统解锁 / 回收门槛（冒险地图、魔力、背包保底、寻宝队槽位、视图校验、alloc 清零）
     必须用两条轨道里普通轨的历史最高关。普通难度下 unlockBest 逐位等于 incursion.bestStageEver。 */
  if (s.difficulty === 'evil'){
    s.evil.unlocked = (evilSrc.unlocked === true) || s.normalStash.bestStage >= BOSS_COUNT;
    if (s.incursion.bestStageEver > s.evil.bestStage) s.evil.bestStage = s.incursion.bestStageEver;
  } else {
    s.evil.unlocked = (evilSrc.unlocked === true) || s.incursion.bestStageEver >= BOSS_COUNT;
  }
  var unlockBest = (s.difficulty === 'evil')
    ? Math.max(s.incursion.bestStageEver, s.normalStash.bestStage)
    : s.incursion.bestStageEver;
  if (unlockBest >= REBIRTH_UNLOCK_STAGE) s.incursion.rebirthUnlocked = true;
  /* v0.25.0：evilBestStage 镜像（邪恶历史最高关）；读取时与 evil.bestStage / 当前邪恶轨取最大 */
  s.evilBestStage = Math.max(0, Math.min(EVIL_BOSS_COUNT, Math.max(
    s.evil.bestStage,
    Math.floor(numOr(raw.evilBestStage, 0)),
    (s.difficulty === 'evil') ? s.incursion.bestStageEver : 0
  )));
  if (s.evilBestStage > s.evil.bestStage) s.evil.bestStage = s.evilBestStage;

  var qpSource = raw.qp && typeof raw.qp === 'object' ? raw.qp : {};
  s.qp.current = clampInt(numOr(qpSource.current, 0), 0, Number.MAX_SAFE_INTEGER);
  s.qp.total = clampInt(Math.max(s.qp.current, numOr(qpSource.total, 0)), 0, Number.MAX_SAFE_INTEGER);
  var qpPurchases = raw.qpShop && typeof raw.qpShop === 'object' ? raw.qpShop : {};
  QP_SHOP.forEach(function(def){ s.qpShop[def.id] = clampInt(numOr(qpPurchases[def.id], 0), 0, def.maxLv); });

  /* —— 幻想乡委托板：老档没有 quests / qp / qpShop 时安全初始化，绝不 NaN —— */
  var questSrc = raw.quests && typeof raw.quests === 'object' ? raw.quests : {};
  s.quests.seeded = questSrc.seeded === true;
  s.quests.idle = questSrc.idle === true;
  s.quests.idleTimer = Math.min(QUEST_CONFIG.idleSeconds, Math.max(0, numOr(questSrc.idleTimer, 0)));
  s.quests.majorTimer = Math.min(QUEST_CONFIG.majorSeconds, Math.max(0, numOr(questSrc.majorTimer, 0)));
  s.quests.seq = clampInt(numOr(questSrc.seq, 0), 0, Number.MAX_SAFE_INTEGER);
  ['completed','majorCompleted','minorCompleted','idleClaims','qpSpent'].forEach(function(key){
    s.quests[key] = clampInt(numOr(questSrc[key], 0), 0, Number.MAX_SAFE_INTEGER);
  });

  /** 单条委托校验：地图必须是已解锁的普通图，需求与进度都夹在合法区间 */
  function sanitizeQuestEntry(src, minNeed, maxNeed){
    if (!src || typeof src !== 'object') return null;
    var zid = numOr(src.zone, -1);
    var zdef = ZONES[zid];
    if (!Number.isInteger(zid) || !zdef || zdef.safe || zdef.titan) return null;
    if (unlockBest < QUEST_CONFIG.unlockStage) return null;
    var need = clampInt(numOr(src.need, minNeed), minNeed, maxNeed);
    return {
      id: clampInt(numOr(src.id, 0), 0, Number.MAX_SAFE_INTEGER),
      zone: zid,
      need: need,
      progress: clampInt(numOr(src.progress, 0), 0, need),
      idleUsed: src.idleUsed === true
    };
  }

  /* 重要委托：最多 6 条；旧版单任务字段（task.kind === 'major'）迁进列表 */
  var majorsSrc = Array.isArray(questSrc.majors) ? questSrc.majors : [];
  var legacy = questSrc.task && typeof questSrc.task === 'object' ? questSrc.task : null;
  if (legacy && legacy.kind === 'major') majorsSrc = majorsSrc.concat([legacy]);
  for (var mi = 0; mi < majorsSrc.length && s.quests.majors.length < QUEST_CONFIG.majorMax; mi++){
    var mEntry = sanitizeQuestEntry(majorsSrc[mi], QUEST_CONFIG.majorNeedMin, QUEST_CONFIG.majorNeedMax);
    if (!mEntry) continue;
    /* 没有 id 的老条目补一个，保证 UI 的 data-qs-major 唯一 */
    if (mEntry.id <= 0) mEntry.id = ++s.quests.seq;
    else if (mEntry.id > s.quests.seq) s.quests.seq = mEntry.id;
    s.quests.majors.push(mEntry);
  }

  /* 日常委托：旧版 task.kind === 'minor' 原样保留进度 */
  var minorSrc = (questSrc.minor && typeof questSrc.minor === 'object') ? questSrc.minor
    : (legacy && legacy.kind === 'minor' ? legacy : null);
  s.quests.minor = sanitizeQuestEntry(minorSrc, QUEST_CONFIG.minorNeedMin, QUEST_CONFIG.minorNeedMax);
  if (s.quests.minor) delete s.quests.minor.id;

  /* —— 第二轮：战斗运行态（读档后一律不处于战斗中） ——
     v0.24.1（审计 P1-02）：Boss 满血必须按「目标存档难度」查表（s.difficulty），
     不能读全局 gameState.difficulty——跨难度导入时全局还停在旧难度，
     缺血量 / 越界血量会被补成另一张表的数值（偏低秒杀、偏高永不回落）。 */
  var targetBossMaxHp = bossMaxHp(s.incursion.stage, s.difficulty);
  if (raw.combat && typeof raw.combat === 'object'){
    var cb = raw.combat;
    var savedBossStage = clampInt(numOr(cb.bossStage, s.incursion.stage), 1, curBossCap);
    var savedBossHp = numOr(cb.bossHp, NaN);
    s.combat.auto = (cb.auto === true);
    s.combat.playerHp = Math.max(0, numOr(cb.playerHp, 100));
    s.combat.taunt = clampInt(numOr(cb.taunt, 0), 0, 1);
    /* 只保留「确实属于目标关卡、且落在 (0, 满血] 内」的存档血量；其余一律按目标难度满血重算 */
    var keepBossHp = (savedBossStage === s.incursion.stage) &&
                     isFinite(savedBossHp) && savedBossHp > 0 && savedBossHp <= targetBossMaxHp;
    s.combat.bossHp = keepBossHp ? savedBossHp : targetBossMaxHp;
  } else {
    s.combat.bossHp = targetBossMaxHp;
  }
  s.combat.fighting = false;
  s.combat.atkAcc = 0;
  s.combat.bossStage = s.incursion.stage;
  /* 兜底：无 combat 段 / 血量为 0 / 越界时也保证落在目标难度的满血上 */
  if (!(s.combat.bossHp > 0) || s.combat.bossHp > targetBossMaxHp) s.combat.bossHp = targetBossMaxHp;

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

  /* —— 第二轮：经验与经验商店（统一上限，防止溢出值以 Infinity/null 写回存档） —— */
  if (raw.exp && typeof raw.exp === 'object'){
    s.exp.current = clampNum(numOr(raw.exp.current, 0), NUM_MAX);
    s.exp.total = clampNum(Math.max(s.exp.current, numOr(raw.exp.total, s.exp.current)), NUM_MAX);
  } else if (typeof raw.exp === 'number' && isFinite(raw.exp)){
    s.exp.current = clampNum(raw.exp, NUM_MAX);
    s.exp.total = s.exp.current;
  }

  /* —— 信仰 / 守矢奇迹 / 隙间微调 —— */
  var faithSrc = (raw.faith && typeof raw.faith === 'object') ? raw.faith : {};
  s.faith.cap = Math.max(1, numOr(faithSrc.cap, 50));
  s.faith.current = clampNum(numOr(faithSrc.current, 0), NUM_MAX);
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
    /* 等级上限收口：Lv.100000 这类溢出档会让 hackMul 的幂运算变成 Infinity */
    s.hack.lv[hdef.id] = clampInt(hl, 0, HACK_MAX_LEVEL);
    s.hack.prog[hdef.id] = clampNum(numOr((hackSrc.prog || {})[hdef.id], 0), NUM_MAX);
    var halloc = Math.floor(numOr((hackSrc.alloc || {})[hdef.id], 0));
    s.hack.alloc[hdef.id] = clampInt(halloc, 0, HACK_MAX_LEVEL);
  }

  /* —— v0.25.0 邪恶隙间微调 evilHacks：{ levels, progress, allocated }；未知 id 丢弃，等级封顶 2,000 —— */
  var ehSrc = (raw.evilHacks && typeof raw.evilHacks === 'object') ? raw.evilHacks : ((raw.evilHack && typeof raw.evilHack === 'object') ? raw.evilHack : {});
  var ehLvSrc = ehSrc.levels || ehSrc.lv || {};
  var ehProgSrc = ehSrc.progress || ehSrc.prog || {};
  var ehAllocSrc = ehSrc.allocated || ehSrc.alloc || {};
  s.evilHacks = { levels:{}, progress:{}, allocated:{} };
  for (var ehi = 0; ehi < EVIL_HACKS.length; ehi++){
    var ehdef = EVIL_HACKS[ehi];
    var ehl = Math.floor(numOr(ehLvSrc[ehdef.id], 0));
    s.evilHacks.levels[ehdef.id] = clampInt(ehl, 0, EVIL_HACK_MAX_LEVEL);
    s.evilHacks.progress[ehdef.id] = clampNum(numOr(ehProgSrc[ehdef.id], 0), NUM_MAX);
    var ehalloc = Math.floor(numOr(ehAllocSrc[ehdef.id], 0));
    s.evilHacks.allocated[ehdef.id] = clampInt(ehalloc, 0, 9007199254740991);
  }

  /* —— v0.25.0 邪恶守矢奇迹 evilWishes：{ active, levels, progress }；未知 id 丢弃，等级封顶表内 maxLv —— */
  var ewSrc = (raw.evilWishes && typeof raw.evilWishes === 'object') ? raw.evilWishes : ((raw.evilWish && typeof raw.evilWish === 'object') ? raw.evilWish : {});
  var ewLvSrc = ewSrc.levels || ewSrc.lv || {};
  var ewProgSrc = ewSrc.progress || ewSrc.prog || {};
  s.evilWishes = { active:{}, levels:{}, progress:{} };
  for (var ewi = 0; ewi < EVIL_WISHES.length; ewi++){
    var ewdef = EVIL_WISHES[ewi];
    var ewl = Math.floor(numOr(ewLvSrc[ewdef.id], 0));
    s.evilWishes.levels[ewdef.id] = Math.max(0, Math.min(ewdef.maxLv, isFinite(ewl) ? ewl : 0));
    s.evilWishes.progress[ewdef.id] = Math.max(0, numOr(ewProgSrc[ewdef.id], 0));
    s.evilWishes.active[ewdef.id] = !!((ewSrc.active || {})[ewdef.id]);
    if (s.evilWishes.levels[ewdef.id] >= ewdef.maxLv) s.evilWishes.active[ewdef.id] = false;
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
    speedLv: clampInt(numOr(moSrc.speedLv, 0), 0, FIELD_MAX),
    speedProg: Math.max(0, numOr(moSrc.speedProg, 0)),
    speedAlloc: Math.max(0, Math.floor(numOr(moSrc.speedAlloc, 0))),
    multLv: clampInt(numOr(moSrc.multLv, 0), 0, FIELD_MAX),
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

  /* —— 四季卡牌：老档没有 cards 时安全初始化；卡牌只认合法季节 / 属性，超额截到容量 —— */
  var crdSrc = (raw.cards && typeof raw.cards === 'object') ? raw.cards : {};
  var seasonMap = {}, attrMap = {};
  for (var csi = 0; csi < CARD_SEASONS.length; csi++) seasonMap[CARD_SEASONS[csi].id] = true;
  for (var cdi = 0; cdi < CARD_DEFS.length; cdi++) attrMap[CARD_DEFS[cdi].id] = true;
  s.cards.dust = clampNum(numOr(crdSrc.dust, 0), CARDS_CONFIG.dustMax);
  s.cards.genTimer = Math.max(0, Math.min(CARDS_CONFIG.genSeconds, numOr(crdSrc.genTimer, 0)));
  s.cards.seq = clampInt(numOr(crdSrc.seq, 0), 0, Number.MAX_SAFE_INTEGER);
  s.cards.target = attrMap[crdSrc.target] ? crdSrc.target : 'atk';
  s.cards.castCount = clampInt(numOr(crdSrc.castCount, 0), 0, Number.MAX_SAFE_INTEGER);
  s.cards.yeetCount = clampInt(numOr(crdSrc.yeetCount, 0), 0, Number.MAX_SAFE_INTEGER);
  s.cards.dustTotal = clampNum(numOr(crdSrc.dustTotal, 0), Number.MAX_SAFE_INTEGER);
  s.cards.cards = [];
  /* v0.22.1：卡槽可扩到 24 张，读档按「当前实际容量」截断（cardCapacity 定义在 js/systems.js） */
  /* 注意：这一段必须放在 expShop / sellout / qpShop 清洗之后，才能按「这个档实际买了几格」算容量 */
  var cardCapNow = (typeof cardCapacity === 'function') ? cardCapacity(s) : CARDS_CONFIG.capacity;
  if (Array.isArray(crdSrc.cards)){
    for (var cci = 0; cci < crdSrc.cards.length && s.cards.cards.length < cardCapNow; cci++){
      var cOne = crdSrc.cards[cci];
      if (!cOne || typeof cOne !== 'object') continue;
      if (!seasonMap[cOne.season] || !attrMap[cOne.attr]) continue;
      var cid = clampInt(numOr(cOne.id, 0), 0, Number.MAX_SAFE_INTEGER);
      if (cid <= 0) cid = ++s.cards.seq;
      else if (cid > s.cards.seq) s.cards.seq = cid;
      s.cards.cards.push({ id: cid, season: cOne.season, attr: cOne.attr, locked: cOne.locked === true });
    }
  }
  s.cards.cast = {};
  var castSrc = (crdSrc.cast && typeof crdSrc.cast === 'object') ? crdSrc.cast : {};
  for (var cdi2 = 0; cdi2 < CARD_DEFS.length; cdi2++){
    var caid = CARD_DEFS[cdi2].id;
    s.cards.cast[caid] = clampNum(numOr(castSrc[caid], 0), CARDS_CONFIG.castMax);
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
  /* v0.20.11：只记普通刷宝图；老档没这个字段 / 记到安全区或泰坦图就退回第一张普通图 */
  var lfz = clampInt(numOr(adv.lastFarmZone, 1), 0, ZONES.length - 1);
  var lfzDef = ZONES[lfz];
  if (!lfzDef || lfzDef.safe || lfzDef.titan){
    lfz = 1;
    for (var lz = 1; lz < ZONES.length; lz++){
      if (!ZONES[lz].safe && !ZONES[lz].titan){ lfz = lz; break; }
    }
  }
  s.adventure.lastFarmZone   = lfz;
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

  s.adventure.unlocked       = (adv.unlocked === true) || unlockBest >= 10;

  /* 地图解锁校验（用本地快照，避免依赖尚未赋值的全局 gameState） */
  var zDef = ZONES[s.adventure.zone];
  if (zDef){
    /* v0.23.0：Zone 31~33 带 unlockEvilStage —— 只在邪恶难度、且邪恶历史最高关达标时开放；
       普通地图仍按 unlockBest（普通轨历史最高关）判定。 */
    var zOk = (zDef.unlockEvilStage != null)
      ? (s.difficulty === 'evil' && (s.evil.bestStage | 0) >= zDef.unlockEvilStage)
      : (unlockBest >= (zDef.unlockStage || 0));
    if (!zOk) s.adventure.zone = 0;
  }
  if (ZONES[s.adventure.zone] && ZONES[s.adventure.zone].safe) s.adventure.monster = null;

  /* —— 第四轮：永久 NGU —— */
  var nguSrc = (raw.ngu && typeof raw.ngu === 'object') ? raw.ngu : {};
  s.ngu = {};
  for (var ni = 0; ni < NGU_DEFS.length; ni++){
    var nid = NGU_DEFS[ni].id;
    var nt = (nguSrc[nid] && typeof nguSrc[nid] === 'object') ? nguSrc[nid] : {};
    s.ngu[nid] = {
      level: clampInt(numOr(nt.level, 0), 0, FIELD_MAX),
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
      level: clampInt(numOr(nmt.level, 0), 0, FIELD_MAX),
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
    s.magic.current = clampNum(numOr(mg.current, 0), NUM_MAX);
  }

  /* —— 第五轮：红雾仪式 —— */
  var bloodSrc = (raw.blood && typeof raw.blood === 'object') ? raw.blood : {};
  s.blood.total = Math.max(0, numOr(bloodSrc.total, 0));
  s.blood.ever = Math.max(s.blood.total, numOr(bloodSrc.ever, s.blood.total));
  s.blood.numberMult = Math.max(1, numOr(bloodSrc.numberMult, 1));
  s.blood.dropBonus = clampInt(numOr(bloodSrc.dropBonus, 0), 0, 100);
  /* v0.21.3：红雾寻宝改成「投入总量」模型。
     旧档只有 dropBonus（0~100 百分点），这里按新公式的逆映射折算成 bloodDropSpent；
     两个字段都有时以 bloodDropSpent 为准，dropBonus 从此只读（不再参与结算）。 */
  var spentSrc = numOr(bloodSrc.bloodDropSpent, -1);
  if (spentSrc >= 0){
    s.blood.bloodDropSpent = Math.max(0, spentSrc);
  } else if (s.blood.dropBonus > 0){
    s.blood.bloodDropSpent = 20 * (Math.pow(10, Math.pow(s.blood.dropBonus / 22, 0.8)) - 1) * 1.05;
  } else {
    s.blood.bloodDropSpent = 0;
  }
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
      /* v0.20.8：改成「本轮完成次数」后不再是成本因子，上限放宽到 FIELD_MAX */
      level: clampInt(numOr(rr.level, 0), 0, FIELD_MAX),
      progress: Math.max(0, numOr(rr.progress, 0)),
      alloc: Math.max(0, Math.floor(numOr(rr.alloc, 0)))
    };
  }

  /* 未解锁时清空魔力分配 */
  if (unlockBest < MAGIC_UNLOCK_STAGE){
    for (var rj in s.blood.rituals) s.blood.rituals[rj].alloc = 0;
    for (var nj in s.nguMagic) s.nguMagic[nj].alloc = 0;
    s.magic.current = 0;
    s.magic.idle = 0;
  }

  /* —— 第三轮：物品栏与图鉴 —— */
  var inv = (raw.inventory && typeof raw.inventory === 'object') ? raw.inventory : {};
  var eqSrc = (inv.equipped && typeof inv.equipped === 'object') ? inv.equipped : {};

  /* 背包：初始 24 格。
     —— 老档迁移（v0.17.0）——
     v0.16.0 及更早的初始是 16 格，档里只存「绝对格数」，没法凭空分辨哪几格是买的。
     所以记一个 bagBase（该档创建时的初始格数）：老档没有这个字段 → 视为 16，
     统一 +8 补齐新的初始格数；新档 bagBase=24 → 不再补，重复读档也幂等。
     —— 里程碑保底 ——
     最后再和 bagBaseFloor(历史最高关) 取较大值，老档不用重新爬关也能拿到应得的格数。 */
  var rawBag = Array.isArray(inv.bag) ? inv.bag : [];
  var rawSellPre = (raw.sellout && typeof raw.sellout === 'object') ? raw.sellout : {};
  var rawPocket = Math.floor(numOr((rawSellPre.bought || {}).pocket, 0));
  rawPocket = Math.max(0, Math.min(2, isFinite(rawPocket) ? rawPocket : 0));
  var capMax = BAG_MAX + rawPocket * 4;
  var capRaw = (typeof inv.bagSize === 'number' && isFinite(inv.bagSize)) ? inv.bagSize : rawBag.length;

  var oldBagBase = (typeof inv.bagBase === 'number' && isFinite(inv.bagBase))
    ? clampInt(inv.bagBase, 1, BAG_MIN) : BAG_LEGACY_MIN;
  var baseBump = Math.max(0, BAG_MIN - oldBagBase);

  s.inventory.bagBase = BAG_MIN;
  s.inventory.bagSize = clampInt(numOr(capRaw, BAG_MIN) + baseBump, BAG_MIN, capMax);

  /* 里程碑保底：跨版本/跨轮回都能补齐（只升不降，绝不动已有格里的物品） */
  var msFloor = bagBaseFloor(unlockBest);
  if (s.inventory.bagSize < msFloor) s.inventory.bagSize = Math.min(capMax, msFloor);

  var trRaw = (typeof inv.trinketSlots === 'number' && isFinite(inv.trinketSlots)) ? inv.trinketSlots : 1;
  s.inventory.trinketSlots = clampInt(numOr(trRaw, 1), 1, TRINKET_MAX);
  var trEvilWishSlot = (s.evilWishes && s.evilWishes.levels && s.evilWishes.levels.ew_acc_slot > 0) ? 1 : 0;
  var trIds = trinketIdsFor(Math.min(TRINKET_MAX, s.inventory.trinketSlots + (qpTrinketSlotUnlocked(s) ? 1 : 0) + trEvilWishSlot));

  for (var si = 0; si < EQUIP_SLOT_IDS.length; si++){
    var slotId = EQUIP_SLOT_IDS[si];
    var it = sanitizeItem(eqSrc[slotId]);
    /* 强化石只能待在背包：装备槽里出现就丢弃（否则 it.id 为空，查表会崩） */
    if (it && it.kind === 'stone') it = null;
    if (it){
      var eqDef = itemDefOf(it.id);
      if (!eqDef || eqDef.slot !== slotBase(slotId)) it = null;
    }
    s.inventory.equipped[slotId] = it;
  }

  /* 背包数组：**只追加 null 扩容，绝不重置 / 覆盖 / 截断**（v0.18.0）
     先按旧档实际长度逐格原样清洗，再往末尾 push(null) 补到新长度；
     旧档比 BAG_ARRAY_MAX 还长时，以旧档长度为准（宁可多留，绝不丢掉尾部物品）。 */
  var oldBagLen = rawBag.length;
  var newBagLen = Math.max(BAG_ARRAY_MAX, oldBagLen);
  s.inventory.bag = [];
  for (var bi = 0; bi < newBagLen; bi++){
    s.inventory.bag.push(bi < oldBagLen ? sanitizeItem(rawBag[bi]) : null);
  }

  /* 旧档容量之外的散件（理论不该有）：先塞回容量内的空位，塞不下就留在原位
     （数据不丢，只是暂时落在可见格之外），能在容量内抬高时再把 bagSize 抬上去。 */
  for (var bo = s.inventory.bagSize; bo < newBagLen; bo++){
    if (!s.inventory.bag[bo]) continue;
    var movedToFree = false;
    for (var bsl = 0; bsl < s.inventory.bagSize; bsl++){
      if (!s.inventory.bag[bsl]){
        s.inventory.bag[bsl] = s.inventory.bag[bo];
        s.inventory.bag[bo] = null;
        movedToFree = true;
        break;
      }
    }
    if (!movedToFree && bo < capMax) s.inventory.bagSize = bo + 1;
  }

  /* 饰品槽没解锁却穿着饰品：先收回背包，实在放不下才丢弃 */
  for (var tsi = 2; tsi <= TRINKET_MAX; tsi++){
    var tSlot = 'trinket' + tsi;
    if (trIds.indexOf(tSlot) >= 0) continue;
    if (!s.inventory.equipped[tSlot]) continue;
    var stray = s.inventory.equipped[tSlot];
    s.inventory.equipped[tSlot] = null;
    for (var bf = 0; bf <= s.inventory.bag.length; bf++){
      if (!s.inventory.bag[bf]){
        s.inventory.bag[bf] = stray;
        s.inventory.bagSize = Math.max(s.inventory.bagSize, Math.min(capMax, bf + 1));
        break;
      }
    }
  }
  s.inventory.autoMerge = (inv.autoMerge !== false);
  s.inventory.autoBoost = (inv.autoBoost !== false);
  /* v0.20.15：老档没有这个开关 → 默认关闭（绝不能替玩家偷偷开始丢掉落） */
  s.inventory.filterMaxed = (inv.filterMaxed === true);
  s.inventory.selected = null;

  /* —— 溢出暂存区（v0.18.0）：逐件清洗、超出上限的按权重保留 ——
     老档没有这个字段 → 空数组；坏条目直接跳过，不影响背包与已穿戴内容。 */
  s.inventory.overflow = [];
  var ovfSrc = Array.isArray(inv.overflow) ? inv.overflow : [];
  for (var oi = 0; oi < ovfSrc.length; oi++){
    var oit = sanitizeItem(ovfSrc[oi]);
    if (!oit) continue;
    if (s.inventory.overflow.length >= OVERFLOW_MAX) break;
    s.inventory.overflow.push(oit);
  }

  /* 旧档里散落的灵石：加载时自动合并堆叠 */
  mergeStoneStacksInBag(s.inventory.bag);
  s.inventory.newDrops = false;

  /* 换装预设：只保留仍能对应到装备图鉴的槽位（v0.22.1：5 套，前 3 套免费、4/5 套靠商店解锁） */
  s.inventory.loadouts = [null, null, null, null, null];
  var loSrc = Array.isArray(inv.loadouts) ? inv.loadouts : [];
  for (var li = 0; li < 5; li++){
    var rawLo = loSrc[li];
    if (!rawLo || typeof rawLo !== 'object') continue;

    var snapLo = { head:null, body:null, weapon:null, trinket:null, trinket2:null, trinket3:null, trinket4:null, trinket5:null };
    var anyLo = false;

    for (var lsi = 0; lsi < EQUIP_SLOT_IDS.length; lsi++){
      var lslot = EQUIP_SLOT_IDS[lsi];
      var ri = rawLo[lslot];
      if (!ri || typeof ri !== 'object') continue;
      var loDef = itemDefOf(ri.id);
      if (!loDef) continue;
      if (loDef.slot !== slotBase(lslot)) continue;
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

  /* 配装自定义名称：缺省补默认名，非法值也回退 */
  s.inventory.loadoutNames = ['推图攻防', '刷宝掉率', '挂机速度', '方案 4', '方案 5'];
  var lnSrc = Array.isArray(inv.loadoutNames) ? inv.loadoutNames : [];
  for (var lni = 0; lni < 5; lni++){
    var nn = lnSrc[lni];
    if (typeof nn === 'string' && nn.trim().length){
      s.inventory.loadoutNames[lni] = nn.trim().slice(0, 12);
    }
  }

  /* —— 上次重生快照：字段逐个严格校验，坏快照整块丢弃、其它进度照常保留 ——
     v0.16.0：旧版用 isFinite() 判定，而它会隐式转换类型 ——
     字符串 "Infinity" 判真、Number() 之后变成数值 Infinity，编码时直接失败，
     一个坏快照就能让整份存档导不出去。 */
  var lr = (raw.lastRebirth && typeof raw.lastRebirth === 'object') ? raw.lastRebirth : null;
  var lrBest = lr ? strictNum(lr.best) : null;
  var lrTf   = lr ? strictNum(lr.tf) : null;
  var lrMult = lr ? strictNum(lr.mult) : null;
  if (lrBest !== null && lrTf !== null && lrMult !== null){
    var lrMin = strictNum(lr.minutes);
    var lrUpg = strictNum(lr.upgraded);
    var lrAt  = strictNum(lr.at);
    s.lastRebirth = {
      best: clampInt(lrBest, 0, curBossCap),
      tf: Math.max(0, Math.min(1.01, lrTf)),                     // 理论上限 1 + 新手微启动 0.005
      mult: clampNum(Math.max(1, lrMult), NUM_MAX),
      minutes: Math.min(FIELD_MAX, Math.max(0, lrMin === null ? 0 : lrMin)),
      upgraded: Math.min(ALL_IDS.length, Math.max(0, Math.floor(lrUpg === null ? 0 : lrUpg))),
      at: Math.min(FIELD_MAX, Math.max(0, Math.floor(lrAt === null ? 0 : lrAt)))
    };
  } else {
    s.lastRebirth = null;
  }

  /* —— 首次导出备份奖励标记 —— */
  s.firstExportRewarded = raw.firstExportRewarded === true;

  /* —— 小神灵挂件：8 项补零，槽位只保留合法 id 且不超上限 —— */
  if (!raw.macguffins || typeof raw.macguffins !== 'object') raw.macguffins = {};
  s.macguffins = { slots: [], kills: Math.max(0, Math.floor(numOr(raw.macguffins.kills, 0)) % 15) };
  var macIds = {};
  for (var mgi = 0; mgi < MACGUFFIN_DEFS.length; mgi++){
    var mgid = MACGUFFIN_DEFS[mgi].id;
    macIds[mgid] = true;
    var msrc = raw.macguffins[mgid] || {};
    s.macguffins[mgid] = {
      cur: Math.max(0, Math.min(MACGUFFIN_MAX_LEVEL, Math.floor(numOr(msrc.cur, 0)))),
      perm: Math.max(0, Math.min(MACGUFFIN_MAX_LEVEL, Math.floor(numOr(msrc.perm, 0))))
    };
  }
  if (Array.isArray(raw.macguffins.slots)){
    /* 白名单 + 按存档实际解锁的槽数截断（未到 153 关只剩初始槽） */
    var slotCap = macguffinSlotsMax(s);
    for (var msi = 0; msi < raw.macguffins.slots.length && s.macguffins.slots.length < slotCap; msi++){
      var mid = raw.macguffins.slots[msi];
      if (typeof mid !== 'string' || !Object.prototype.hasOwnProperty.call(macIds, mid)) continue;
      if (s.macguffins.slots.indexOf(mid) >= 0) continue;
      s.macguffins.slots.push(mid);
    }
  }

  /* —— 寻宝队：缺项补 0，运行等级夹在 [0, 上限] —— */
  var diggersSrc = raw.diggers && typeof raw.diggers === 'object' ? raw.diggers : {};
  s.diggers = {};
  for (var dgi = 0; dgi < DIGGER_DEFS.length; dgi++){
    var dgid = DIGGER_DEFS[dgi].id;
    var dsrc = diggersSrc[dgid] || {};
    s.diggers[dgid] = {
      max: clampInt(numOr(dsrc.max, 0), 0, DIGGER_MAX_LEVEL),
      act: Math.max(0, Math.floor(numOr(dsrc.act, 0)))
    };
    if (s.diggers[dgid].act > s.diggers[dgid].max) s.diggers[dgid].act = s.diggers[dgid].max;
  }
  var diggerSlots = unlockBest >= DIGGER_UNLOCK_STAGE ? diggerSlotsMax(s) : 0;
  for (var dgj = 0; dgj < DIGGER_DEFS.length; dgj++){
    var machine = s.diggers[DIGGER_DEFS[dgj].id];
    if (machine.act <= 0) continue;
    if (diggerSlots > 0) diggerSlots--;
    else machine.act = 0;
  }

  s.collection = {};
  if (raw.collection && typeof raw.collection === 'object'){
    for (var ck in raw.collection){
      if (!Object.prototype.hasOwnProperty.call(raw.collection, ck)) continue;
      if (!itemDefOf(ck)) continue;
      s.collection[ck] = clampInt(numOr(raw.collection[ck], 0), 0, EQUIP_MAX_LEVEL);
    }
  }

  /* —— 东方挑战模式 —— */
  /* —— 付丧灵气（v0.21.0）：只认定义里的 6 条，未定义的 id 直接丢弃 —— */
  s.tsuku = { active: {}, lv: {} };
  var tkSrc = (raw.tsuku && typeof raw.tsuku === 'object') ? raw.tsuku : {};
  var tkActive = (tkSrc.active && typeof tkSrc.active === 'object') ? tkSrc.active : {};
  var tkLv = (tkSrc.lv && typeof tkSrc.lv === 'object') ? tkSrc.lv : {};
  /* v0.21.2：v0.21.0 的八卦炉 id 叫 furnace，之后改名 hakkero（js/formulas.js 一直按新名字取）。
     旧档只有 furnace 时整条迁过去（temp / perm / prog / 激活标记），否则那些等级永久蒸发；
     两个字段同时存在时以规范定义的 hakkero 为准，furnace 不再参与，避免重复计算。 */
  var tkFurnaceMigrated = false;
  if (tkLv.furnace && typeof tkLv.furnace === 'object' && !tkLv.hakkero){
    tkLv.hakkero = tkLv.furnace;
    tkFurnaceMigrated = true;
  }
  for (var tki = 0; tki < TSUKU_DEFS.length; tki++){
    var tkid = TSUKU_DEFS[tki].id;
    var tkOne = (tkLv[tkid] && typeof tkLv[tkid] === 'object') ? tkLv[tkid] : {};
    s.tsuku.lv[tkid] = {
      temp: Math.max(0, Math.min(TSUKU_MAX_LV, numOr(tkOne.temp, 0))),
      perm: Math.max(0, Math.min(TSUKU_MAX_LV, numOr(tkOne.perm, 0))),
      prog: Math.max(0, Math.min(TSUKU_PROG_MAX, numOr(tkOne.prog, 0)))   // v0.21.1：单级进度池
    };
    if (tkActive[tkid] === true) s.tsuku.active[tkid] = true;
    if (tkFurnaceMigrated && tkid === 'hakkero' && tkActive.furnace === true) s.tsuku.active[tkid] = true;
  }
  /* v0.21.2：激活数不得超过当前槽位数。坏档 / 回退档可能带着超额的激活标记，
     否则超出的灵气势必继续生长。按 TSUKU_DEFS 顺序保留前 N 条，其余停用。 */
  if (typeof tsukuTrimActiveOn === 'function') tsukuTrimActiveOn(s);

  var chSrc = (raw.challenge && typeof raw.challenge === 'object') ? raw.challenge : {};
  /* v0.23.1（审计 P0-01）：挑战中存档必须还原「开战前备份的永久 Number」。
     旧逻辑只在备份 > 当前值时恢复，于是「挑战内重生把临时倍率刷高 → 存档 → 读档」会把临时 Number 留成永久值。
     现在：原档处于挑战中（active 存在）→ 一律还原为有效备份（备份缺失才保留当前值，单独兼容）；不在挑战中 → 残留备份不参与运算。 */
  var chWasActive = !!(chSrc.active && typeof chSrc.active === 'object');
  s.challenge.active = null;                 // 读档不恢复挑战状态，避免卡死
  var savedNum = Math.max(0, numOr(chSrc.savedNumber, 0));
  if (chWasActive && savedNum > 0){
    s.rebirth.number = savedNum;
  }
  s.challenge.savedNumber = 1;               // 备份用完即清，避免残留值下次再被当成有效备份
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
  s.stats.filteredMaxed = Math.max(0, Math.floor(numOr(statSrc.filteredMaxed, 0)));
  s.stats.normalClearShown = (statSrc.normalClearShown === true);
  s.stats.bestNumber = Math.max(1, numOr(statSrc.bestNumber, 1));
  /* v0.25.0：成就奖杯墙用计数；老档缺字段时做一次保守追溯（能确定的尽量补，不能确定的不硬造） */
  if (typeof statSrc.totalRituals === 'number' && isFinite(statSrc.totalRituals)){
    s.stats.totalRituals = Math.max(0, Math.floor(statSrc.totalRituals));
  } else {
    /* 旧档没有施放次数：用历史红雾总量近似（r1 每次 1 点；≥10 视为至少施放过 10 次） */
    s.stats.totalRituals = (numOr(s.blood.ever, 0) >= 10) ? Math.max(10, Math.floor(numOr(s.blood.ever, 0))) : 0;
  }
  s.stats.manualSaves = Math.max(0, Math.floor(numOr(statSrc.manualSaves, 0)));
  s.stats.helpClicks = Math.max(0, Math.floor(numOr(statSrc.helpClicks, 0)));
  s.stats.trashUsed = Math.max(0, Math.floor(numOr(statSrc.trashUsed, 0)));
  if (typeof statSrc.loadoutUsed === 'number' && isFinite(statSrc.loadoutUsed)){
    s.stats.loadoutUsed = Math.max(0, Math.floor(statSrc.loadoutUsed));
  } else {
    /* 旧档没有使用计数：存过任意一套换装预设视为用过（保守追溯） */
    s.stats.loadoutUsed = (s.inventory.loadouts || []).some(function(x){ return !!x; }) ? 1 : 0;
  }
  s.stats.maxOfflineSec = Math.max(0, numOr(statSrc.maxOfflineSec, 0));

  /* —— 旧 31 项成就（legacyAchievements） + v0.25.0 幻想乡成就奖杯墙（achievements） ——
     兼容三种存档形态：
       1) v0.24 及更早：raw.achievements 是旧 31 项 map { 旧id: 时间戳 } → 迁入 legacyAchievements
       2) v0.25 新档：raw.achievements = { unlocked:{ 新id: 时间戳 }, flags:{...} }
       3) 开发期中间档（未发布）：raw.trophies.unlocked → 并入新 unlocked */
  var rawAch = (raw.achievements && typeof raw.achievements === 'object') ? raw.achievements : null;
  var rawAchIsWall = !!(rawAch && rawAch.unlocked && typeof rawAch.unlocked === 'object');
  s.legacyAchievements = {};
  var legSrc = (raw.legacyAchievements && typeof raw.legacyAchievements === 'object') ? raw.legacyAchievements : null;
  if (!legSrc && rawAch && !rawAchIsWall) legSrc = rawAch;
  if (legSrc){
    for (var ai = 0; ai < ACHIEVEMENTS.length; ai++){
      var aid = ACHIEVEMENTS[ai].id;
      if (legSrc[aid]) s.legacyAchievements[aid] = Math.max(0, numOr(legSrc[aid], 1));
    }
  }
  s.achievements = { unlocked:{}, flags:{ savedOnce:false, openedHelp:false, trashedItem:false, usedLoadout:false, offlineHour:false, cookedGlow:false } };
  var wallSrc = (rawAchIsWall ? rawAch.unlocked : null) || ((raw.trophies && typeof raw.trophies === 'object' && raw.trophies.unlocked && typeof raw.trophies.unlocked === 'object') ? raw.trophies.unlocked : null);
  if (wallSrc){
    for (var ti = 0; ti < TROPHIES.length; ti++){
      var tid = TROPHIES[ti].id;
      if (wallSrc[tid]) s.achievements.unlocked[tid] = Math.max(0, numOr(wallSrc[tid], 1));
    }
  }
  var flSrc = (rawAchIsWall && rawAch.flags && typeof rawAch.flags === 'object') ? rawAch.flags : {};
  /* flags 迁移：旧档没有 flags 时，从已有历史字段 / 统计计数保守推断（不硬造未发生的事件） */
  s.achievements.flags.savedOnce = (flSrc.savedOnce === true) || (s.firstExportRewarded === true) || (s.stats.manualSaves > 0);
  s.achievements.flags.openedHelp = (flSrc.openedHelp === true) || (s.stats.helpClicks > 0);
  s.achievements.flags.trashedItem = (flSrc.trashedItem === true) || (s.stats.trashUsed > 0);
  s.achievements.flags.usedLoadout = (flSrc.usedLoadout === true) || (s.stats.loadoutUsed > 0);
  s.achievements.flags.offlineHour = (flSrc.offlineHour === true) || (s.stats.maxOfflineSec >= 3600);
  s.achievements.flags.cookedGlow = (flSrc.cookedGlow === true) || (numOr(s.cooking && s.cooking.glowMealsEaten, 0) > 0);

  /* —— v0.26.0 能力卡黑市：MC / 买断 / 等级 / 激活 / 卡槽；旧档缺省为空 —— */
  var mktSrc = (raw.market && typeof raw.market === 'object') ? raw.market : {};
  s.market = { mc:0, totalMc:0, bought:{}, levels:{}, active:{}, slots:MARKET_CONFIG.baseSlots || 3 };
  var mcRawNum = Number(mktSrc.mc);
  s.market.mc = (isFinite(mcRawNum) && mcRawNum > 0) ? Math.min(NUM_MAX, mcRawNum) : 0;
  var mcTotNum = Number(mktSrc.totalMc);
  s.market.totalMc = Math.max(s.market.mc, (isFinite(mcTotNum) && mcTotNum > 0) ? Math.min(NUM_MAX, mcTotNum) : 0);
  var mktLvSrc = (mktSrc.levels && typeof mktSrc.levels === 'object') ? mktSrc.levels : {};
  var mktBoughtSrc = (mktSrc.bought && typeof mktSrc.bought === 'object') ? mktSrc.bought : {};
  var mktActiveSrc = (mktSrc.active && typeof mktSrc.active === 'object') ? mktSrc.active : {};
  var mktMaxLv = MARKET_CONFIG.maxLevel || 10;
  for (var mi = 0; mi < MARKET_CARDS.length; mi++){
    var mdef = MARKET_CARDS[mi];
    var mlv = clampInt(Math.floor(numOr(mktLvSrc[mdef.id], 0)), 0, mktMaxLv);
    if (mlv < 1 && mktBoughtSrc[mdef.id] === true) mlv = 1;
    s.market.levels[mdef.id] = mlv;
    s.market.bought[mdef.id] = mlv > 0;
    s.market.active[mdef.id] = (mktActiveSrc[mdef.id] === true) && mlv > 0;
  }
  s.market.slots = clampInt(Math.floor(numOr(mktSrc.slots, MARKET_CONFIG.baseSlots || 3)), MARKET_CONFIG.baseSlots || 3, MARKET_CONFIG.maxSlots || 5);
  /* 激活数量不得超过当前卡槽（按卡表顺序保留前 N 张） */
  var mktActN = 0;
  for (var ma = 0; ma < MARKET_CARDS.length; ma++){
    var maid = MARKET_CARDS[ma].id;
    if (s.market.active[maid]){
      if (mktActN < s.market.slots) mktActN++;
      else s.market.active[maid] = false;
    }
  }

  s.setBonus = {
    shrine:false, ice:false, red:false, titan:false, youmu:false, meikai:false,
    misc:false, sellout:false,
    zhu:false, eien:false, eternity:false, misc2:false, pit:false,
    kappa:false, moriya:false, suwako:false, misc3:false,
    jigoku:false, chireiden:false, misc4:false, koishi:false,
    myouren:false, senjin:false, misc5:false, nue:false,
    graveyard:false, mausoleum:false, misc6:false, tanuki:false,
    wakai:false, keijou:false, misc7:false, raiko:false,
    dream:false, lunar:false, misc8:false, hecatia:false,
    seasons:false, backdoor:false, okina:false, misc9:false,
    sanzu:false, primate:false, saki:false, evil_misc1:false,
    market:false, tengu:false, momoyo:false, evil_misc2:false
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
    if (VIEW_IDS.indexOf(raw.ui.view) >= 0 || raw.ui.view === 'achievements' || raw.ui.view === 'settings'){
      s.ui.view = raw.ui.view;
      /* 旧档：成就 / 设置 已经并进游戏信息 */
      if (raw.ui.view === 'achievements') s.ui.view = 'info';
      if (raw.ui.view === 'settings') s.ui.view = 'info';
    }
    s.ui.stepIndex = clampInt(numOr(raw.ui.stepIndex, 0), 0, STEP_MODES.length - 1);
    var tabOk = ['energy', 'magic', 'faith', 'adv', 'sys', 'misc', 'special'];
    s.ui.shopTab = (tabOk.indexOf(raw.ui.shopTab) >= 0) ? raw.ui.shopTab : 'energy';
    s.ui.shopQty = clampInt(numOr(raw.ui.shopQty, 0), 0, SHOP_BATCH_LIMIT);
    for (var ratioTab of Object.keys(s.ui.shopRatios)){
      var savedRatio = raw.ui.shopRatios && raw.ui.shopRatios[ratioTab];
      if (!Array.isArray(savedRatio)) continue;
      s.ui.shopRatios[ratioTab] = s.ui.shopRatios[ratioTab].map(function(fallback, index){
        return clampInt(numOr(savedRatio[index], fallback), 0, 999);
      });
    }
    s.ui.shopSyncAdv = (raw.ui.shopSyncAdv === true);
    s.ui.shopSyncAtkDef = (raw.ui.shopSyncAtkDef === true);
    s.ui.selloutHideOwned = (raw.ui.selloutHideOwned === true);   // 老档没有这个字段 → false
    s.ui.numFmt = (raw.ui.numFmt === 'sci') ? 'sci' : 'suffix';
  }

  /* 未解锁的页面不允许作为初始视图 */
  if (s.ui.view === 'quests' && unlockBest < QUEST_CONFIG.unlockStage) s.ui.view = 'training';
  if (s.ui.view === 'cards' && unlockBest < CARDS_CONFIG.unlockStage) s.ui.view = 'training';
  if (s.ui.view === 'diggers' && unlockBest < DIGGER_UNLOCK_STAGE) s.ui.view = 'training';
  if (s.ui.view === 'rebirth' && !s.incursion.rebirthUnlocked) s.ui.view = 'training';
  if (s.ui.view === 'wish' && unlockBest < FAITH_UNLOCK_STAGE) s.ui.view = 'training';

  /* —— 新手引导 —— */
  var hasTut = !!(raw.tutorial && typeof raw.tutorial === 'object');
  var tutSrc = hasTut ? raw.tutorial : {};
  s.tutorial = {
    welcomeDismissed: tutSrc.welcomeDismissed === true,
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

  /* 老玩家（25 关以上 / 已重生过）：欢迎卡与前期清单都不打扰 */
  var tutBest = (unlockBest) | 0;
  var tutReb = (s.rebirth && s.rebirth.count) | 0;
  if (tutBest >= 25 || tutReb >= 1) s.tutorial.welcomeDismissed = true;

  /* 首次升级到 v0.5.8 的老档：跳过清单，并把已达成的解锁横幅全部预标已读 */
  if (!hasTut && (unlockBest >= 15 || (s.rebirth.count | 0) >= 1)){
    s.tutorial.checklistDismissed = true;
    s.tutorial.checklistCollapsed = true;
    var preSeen = tutUnlockedKeys(s);
    for (var pk = 0; pk < preSeen.length; pk++) s.tutorial.seenUnlockTips[preSeen[pk]] = true;
  }

  /* —— 解锁节奏保护（v0.5.5 重排后）：未到解锁关的分配全部清空，等级与进度一律保留 —— */
  var best = unlockBest;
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

  clampUsageFields(s);
  return s;
}

/**
 * 用途上限收口（v0.16.0）
 *
 * 下面这些字段全部挤进同一条乘法链：alloc × powEff × trainMul × dt。
 * 任意一项是「合法但荒唐」的有限值（例如导入的 1e300）时，乘出来就是 Infinity；
 * 而 Infinity 一旦写进 progress，encodeSave 的有限性校验就会永久拒绝保存。
 * 在这里统一夹一次，省得每个字段各写一遍 Math.min。
 * 上限比任何正常玩法能摸到的值高出好几个数量级，正常档一位数字都不会变。
 */
function clampUsageFields(s){
  function capNumField(obj, key, max){
    if (!obj) return;
    var v = obj[key];
    if (typeof v !== 'number' || !isFinite(v)){ obj[key] = 0; return; }
    obj[key] = Math.max(0, Math.min(max, v));
  }

  var e = s.energy;
  if (e){
    e.cap = Math.min(FIELD_MAX, Math.max(1, e.cap));
    e.power = Math.min(POWER_MAX, Math.max(0, e.power));
    e.bars = Math.min(POWER_MAX, Math.max(0, e.bars));
    /* 存量不按基础 cap 裁：读档入口会用含装备 / 永久加成的有效上限统一裁剪 */
    e.current = clampNum(e.current, NUM_MAX);
    e.idle = Math.min(e.current, Math.max(0, e.idle));
  }

  var mg = s.magic;
  if (mg){
    mg.cap = Math.min(FIELD_MAX, Math.max(1, mg.cap));
    mg.power = Math.min(POWER_MAX, Math.max(0, mg.power));
    mg.bars = Math.min(POWER_MAX, Math.max(0, mg.bars));
    mg.current = clampNum(mg.current, NUM_MAX);
    mg.idle = Math.min(mg.current, Math.max(0, mg.idle));
  }

  var fa = s.faith;
  if (fa){
    fa.cap = Math.min(FIELD_MAX, Math.max(1, fa.cap));
    fa.power = Math.min(POWER_MAX, Math.max(0, fa.power));
    fa.bars = Math.min(POWER_MAX, Math.max(0, fa.bars));
    fa.current = clampNum(fa.current, NUM_MAX);
  }

  var i, k;
  for (i = 0; i < ALL_IDS.length; i++){
    var t = s.training[ALL_IDS[i]];
    if (!t) continue;
    capNumField(t, 'level', FIELD_MAX);
    capNumField(t, 'alloc', FIELD_MAX);
    capNumField(t, 'progress', PROGRESS_MAX);
  }

  var pools = [s.ngu, s.nguMagic, s.blood && s.blood.rituals];
  for (var p = 0; p < pools.length; p++){
    var pool = pools[p];
    if (!pool) continue;
    for (k in pool){
      if (!Object.prototype.hasOwnProperty.call(pool, k)) continue;
      var row = pool[k];
      if (!row || typeof row !== 'object') continue;
      capNumField(row, 'level', FIELD_MAX);
      capNumField(row, 'alloc', FIELD_MAX);
      capNumField(row, 'progress', PROGRESS_MAX);
      if (row.target !== undefined) capNumField(row, 'target', FIELD_MAX);
    }
  }

  if (s.hack){
    for (k in s.hack.alloc) capNumField(s.hack.alloc, k, FIELD_MAX);
    for (k in s.hack.prog) capNumField(s.hack.prog, k, PROGRESS_MAX);
  }
  if (s.wish){
    capNumField(s.wish, 'eAlloc', FIELD_MAX);
    capNumField(s.wish, 'mAlloc', FIELD_MAX);
    capNumField(s.wish, 'fAlloc', FIELD_MAX);
    for (k in s.wish.prog) capNumField(s.wish.prog, k, PROGRESS_MAX);
  }
  if (s.money){
    capNumField(s.money, 'speedAlloc', FIELD_MAX);
    capNumField(s.money, 'multAlloc', FIELD_MAX);
    capNumField(s.money, 'speedProg', PROGRESS_MAX);
    capNumField(s.money, 'multProg', PROGRESS_MAX);
  }
  /* v0.21.2：付丧灵气的进度池单独用 TSUKU_PROG_MAX 收口（等级仍是 TSUKU_MAX_LV） */
  if (s.cards){
    capNumField(s.cards, 'dust', CARDS_CONFIG.dustMax);
    capNumField(s.cards, 'genTimer', CARDS_CONFIG.genSeconds);
    capNumField(s.cards, 'dustTotal', Number.MAX_SAFE_INTEGER);
    if (s.cards.cast){
      for (k in s.cards.cast) capNumField(s.cards.cast, k, CARDS_CONFIG.castMax);
    }
  }
  if (s.tsuku && s.tsuku.lv){
    for (k in s.tsuku.lv){
      var tkRow = s.tsuku.lv[k];
      if (!tkRow || typeof tkRow !== 'object') continue;
      capNumField(tkRow, 'temp', TSUKU_MAX_LV);
      capNumField(tkRow, 'perm', TSUKU_MAX_LV);
      capNumField(tkRow, 'prog', TSUKU_PROG_MAX);
    }
  }
}

function clampInt(v, min, max){
  if (!isFinite(min)) min = 0;
  if (!isFinite(max)) max = min;      // 数据缺上限时退化为定值，避免 Math.min(undefined) → NaN
  if (max < min) max = min;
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
  /* v0.23.0：邪恶难度首杀 key 用 'e' + stage（'e1'..'e50'），与普通 1..250 的纯数字 key 互不冲突 */
  for (var e = 1; e <= EVIL_BOSS_COUNT; e++){
    var ek = 'e' + e;
    if (src[ek]) out[ek] = true;
  }
  return out;
}

/**
 * 邪恶 NGU 状态清洗（v0.23.0）：键只认 data/systems.js 的 EVIL_NGU_DEFS / EVIL_NGU_MAGIC_DEFS 白名单，
 * 等级 / 进度 / 分配全部非负有限；老档缺失或定义表未提供时补空对象，绝不 NaN。
 */
function sanitizeEvilNgus(src){
  var out = { lv:{}, prog:{}, alloc:{} };
  var defs = (GAME_DATA.EVIL_NGU_DEFS || []).concat(GAME_DATA.EVIL_NGU_MAGIC_DEFS || []);
  var lvSrc = (src && src.lv && typeof src.lv === 'object') ? src.lv : {};
  var progSrc = (src && src.prog && typeof src.prog === 'object') ? src.prog : {};
  var allocSrc = (src && src.alloc && typeof src.alloc === 'object') ? src.alloc : {};
  for (var i = 0; i < defs.length; i++){
    var id = defs[i] && defs[i].id;
    if (!id) continue;
    out.lv[id] = clampInt(numOr(lvSrc[id], 0), 0, FIELD_MAX);
    out.prog[id] = Math.min(PROGRESS_MAX, Math.max(0, numOr(progSrc[id], 0)));
    out.alloc[id] = Math.min(FIELD_MAX, Math.max(0, Math.floor(numOr(allocSrc[id], 0))));
  }
  return out;
}

/**
 * 夜雀食堂状态清洗（v0.24.0）：
 *   · 老档没有 cooking / 字段缺失 → 全部补默认，绝不 undefined / NaN；
 *   · 配比数组 6 项整数夹 0~10；升级按各自上限夹取；
 *   · targetRecipe 未初始化或全为默认占位 [5,5,5,5,5,5] 时，首次生成合法随机配比并保存。
 */
function sanitizeCooking(src){
  var cfg = GAME_DATA.COOKING_CONFIG || {};
  var rMin = (typeof cfg.recipeMin === 'number') ? cfg.recipeMin : 0;
  var rMax = (typeof cfg.recipeMax === 'number') ? cfg.recipeMax : 10;
  var rDef = (typeof cfg.recipeDefault === 'number') ? cfg.recipeDefault : 5;
  var defs = GAME_DATA.COOKING_UPGRADES || [];
  var cSrc = (src && typeof src === 'object') ? src : {};
  var out = defaultCooking();

  out.cp = Math.max(0, Math.floor(numOr(cSrc.cp, 0)));
  out.totalDeliciousness = Math.max(0, Math.floor(numOr(cSrc.totalDeliciousness, 0)));
  out.mealsEaten = clampInt(numOr(cSrc.mealsEaten, 0), 0, 9007199254740991);
  /* v0.25.0：发光神级料理锅数；老档没有该字段 → 0（旧档无法追溯哪锅是 100% 发光） */
  out.glowMealsEaten = Math.min(out.mealsEaten, clampInt(numOr(cSrc.glowMealsEaten, 0), 0, 9007199254740991));
  out.currentMealIndex = clampInt(numOr(cSrc.currentMealIndex, 0), 0, 11);
  out.cookElapsedSec = Math.min(1e12, Math.max(0, numOr(cSrc.cookElapsedSec, 0)));
  out.autoServeEnabled = (cSrc.autoServeEnabled === false) ? false : true;

  function cleanRecipe(arr){
    var a = [];
    var srcArr = Array.isArray(arr) ? arr : [];
    for (var i = 0; i < 6; i++){
      a.push(clampInt(numOr(srcArr[i], rDef), rMin, rMax));
    }
    return a;
  }
  var tgt = cleanRecipe(cSrc.targetRecipe);
  /* 未初始化 / 全默认占位 → 首次生成合法随机目标配比 */
  if (!Array.isArray(cSrc.targetRecipe) || isPlaceholderRecipe(tgt)){
    tgt = randomCookingRecipe();
  }
  out.targetRecipe = tgt;
  out.currentRecipe = cleanRecipe(cSrc.currentRecipe);

  var upSrc = (cSrc.upgrades && typeof cSrc.upgrades === 'object') ? cSrc.upgrades : {};
  for (var u = 0; u < defs.length; u++){
    var d = defs[u];
    if (!d || !d.id) continue;
    var maxLv = (typeof d.max === 'number' && d.max > 0) ? d.max : 1;
    out.upgrades[d.id] = clampInt(numOr(upSrc[d.id], 0), 0, maxLv);
  }
  return out;
}

/**
 * 图鉴查表：只认自有键。
 * 直接用 ITEM_MAP[id] 会让 'constructor' / '__proto__' / 'toString' 这类原型链键
 * 通过白名单校验（truthy），随后在 def.base.power 上抛 TypeError。
 */
function itemDefOf(id){
  if (typeof id !== 'string' || !id) return null;
  if (!Object.prototype.hasOwnProperty.call(ITEM_MAP, id)) return null;
  return ITEM_MAP[id] || null;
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

  var def = itemDefOf(src.id);
  if (!def) return null;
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
      /* 战报有三种配色：good / bad / lucky（幸运掉落），漏掉 lucky 会在读档后掉色 */
      kind: (it.kind === 'good' || it.kind === 'bad' || it.kind === 'lucky') ? it.kind : ''
    });
  }
  return out;
}

function saveGame(isAuto){
  try {
    /* 恢复兼容副本后正在重载：离开事件绝不能把旧内存写回刚恢复的主档 */
    if (restoreReloadGuard) return false;
    if (preserveDamagedSave) throw new Error('主存档待恢复，请先导出当前进度或使用有效存档导入');
    var now = Date.now();
    var meta = Object.assign({}, gameState.meta, {
      lastSave: now, lastSaveTime: now, lastActiveAt: now, saveVersion: VERSION
    });
    if (isAuto) meta.autoSavedAt = now;
    var encoded = encodeSave(Object.assign({}, gameState, { meta: meta }));

    /* 主档来自更新版本：只写兼容副本，主档原文一个字节都不动 */
    if (readonlySave){
      /* v0.23.1：覆盖前把上一份兼容副本滚存到 COMPAT_PREV_KEY，避免连续保存把较早进度直接抹掉 */
      try {
        var prevCompat = localStorage.getItem(COMPAT_SAVE_KEY);
        if (prevCompat) localStorage.setItem(COMPAT_PREV_KEY, prevCompat);
      } catch (ePrev){ /* 滚存失败不影响本次保存 */ }
      localStorage.setItem(COMPAT_SAVE_KEY, encoded);
      gameState.meta = meta;
      renderSaveStamp();
      if (!isAuto) warnReadonlySave();
      return false;
    }

    localStorage.setItem(SAVE_KEY, encoded);
    gameState.meta = meta;
    renderSaveStamp();
    if (gameState.ui.view === 'settings' ||
        (gameState.ui.view === 'info' && infoPage === 'settings')) refreshSettings(true);
    if (!isAuto) toast('已保存');
    return true;
  } catch (err){
    if (!isAuto || !preserveDamagedSave) toast('保存失败：' + (err && err.message ? err.message : '未知错误'));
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
  var stepSize = sec > 7200 ? 5 : 1;

  var report = { seconds: sec, train: [], ngu: [], nguMagic: [], blood: 0, titanWoke: false };
  /* v0.24.1（审计 P1-01）：离线期间若有进行中的限时挑战，按剩余时间切分——到点判超时并恢复永久 Number，
     剩余时间按正常规则结算；非限时挑战的计时也随离线步长推进（与养成同一时间基准）。 */
  var chalTimeout = null;
  var i;

  var beforeTrain = {}, beforeNgu = {}, beforeMgu = {};
  for (i = 0; i < ALL_IDS.length; i++) beforeTrain[ALL_IDS[i]] = gameState.training[ALL_IDS[i]].level;
  for (i = 0; i < NGU_DEFS.length; i++) beforeNgu[NGU_DEFS[i].id] = gameState.ngu[NGU_DEFS[i].id].level;
  for (i = 0; i < NGU_MAGIC_DEFS.length; i++) beforeMgu[NGU_MAGIC_DEFS[i].id] = gameState.nguMagic[NGU_MAGIC_DEFS[i].id].level;

  var moneyBefore = moneyState().current;
  var diggerCountBefore = diggerActiveCount();
  var faithBefore = gameState.faith ? gameState.faith.current : 0;
  var wishLvBefore = (typeof wishAllLevelSum === 'function') ? wishAllLevelSum() : wishLevelSum();
  var hackLvBefore = (typeof hackAllLevelSum === 'function') ? hackAllLevelSum() : hackLevelSum();
  var moneyLvBefore = moneyState().speedLv + '/' + moneyState().multLv;

  var bloodBefore = gameState.blood.total;
  var marketMcBefore = (gameState.market && isFinite(gameState.market.mc)) ? Math.max(0, gameState.market.mc) : 0;
  var cardsLenBefore = (gameState.cards && Array.isArray(gameState.cards.cards)) ? gameState.cards.cards.length : 0;
  var cardsDustBefore = (gameState.cards && isFinite(gameState.cards.dust)) ? gameState.cards.dust : 0;
  var titanCdBefore = {};
  for (var tb = 0; tb < TITANS.length; tb++) titanCdBefore[TITANS[tb].id] = titanState(TITANS[tb]).cooldown;

  var powEff = energyPowerEff();
  var capEff = energyCapEff();
  var trainMul = 1 + nguEffects().trainPct / 100;   // 每步会重算（NGU 升级后系数会变）
  var e = gameState.energy;

  for (var elapsed = 0; elapsed < sec;){
    var dt = Math.min(stepSize, sec - elapsed);

    /* 限时挑战：先看剩余时间。已到点 → 先判超时并解除挑战限制，再用同一时刻继续结算；
       未到点 → 本步不跨过超时点（到点那一步仍按挑战内规则结算，下一步起恢复正常规则）。 */
    var cAct = (typeof challengeActiveChallenge === 'function') ? challengeActiveChallenge() : null;
    var cDef = cAct ? challengeById(cAct.id) : null;
    var cLimit = (cDef && cDef.timeLimit > 0) ? cDef.timeLimit : 0;
    if (cAct && cLimit > 0){
      var cLeft = Math.max(0, cLimit - Math.max(0, numOr(cAct.elapsed, 0)));
      if (cLeft <= 0){
        var failNow = timeoutChallengeOffline(cAct, cDef);
        if (failNow) chalTimeout = failNow;
        else if (gameState.challenge) gameState.challenge.active = null;   // 兜底：绝不让同一步无限循环
        continue;
      }
      if (dt > cLeft) dt = cLeft;
    }

    var drain = diggerDrainTotal();
    if (drain > 0 && moneyState().current < (drain - moneyPerSec()) * dt){
      // 接近断供时按在线的时间步结算剩余可支付时段。
      dt = Math.min(dt, TICK_MS / 1000);
    }
    elapsed += dt;
    /* v0.23.1（审计 P1-04）：离线每步都对标在线口径——
       先把超额分配收回（在线在 stepGame 里做），再按「当步有效效率」算收益，
       最后用 settleGainCap 封顶（单 tick 满速 = 10 级/秒）。否则旧档超配 / 离线中途效率上涨会让离线突破在线上限。 */
    if (typeof enforceAllocCaps === 'function') enforceAllocCaps();
    powEff = energyPowerEff();
    capEff = energyCapEff();
    /* 灵力恢复 */
    e.current = Math.min(capEff, e.current + energyBarsEff() * powEff * dt);
    /* 灵力超配回收：与在线 stepGame 同口径（含邪恶 NGU 灵力项），在产出前保证分配总量不超过存量 */
    if (typeof reclaimOverEnergyAlloc === 'function') reclaimOverEnergyAlloc();

    /* 基础修行：系数每步重算（NGU 升级会改变它） */
    trainMul = 1 + nguEffects().trainPct / 100;
    for (i = 0; i < ALL_IDS.length; i++){
      var tid = ALL_IDS[i];
      var tr = gameState.training[tid];
      if (tr.alloc > 0 && isUnlocked(tid)){
        var tGain = tr.alloc * powEff * trainMul * dt;
        var tLim = settleGainCap(levelCost(tid), dt);
        addProgress(tid, tGain > tLim ? tLim : tGain);
      }
    }
    /* 自动推进（瀑布溢出）：与在线 stepGame 同口径，把超过单 tick 满速的灵力顺流交给下一阶 */
    if (typeof stepTrainWaterfall === 'function') stepTrainWaterfall();

    stepMagic(dt);
    stepMoney(dt);
    stepDiggers(dt);
    nguProgressStep(dt);
    nguMagicProgressStep(dt);
    /* 达标转流：在线每 tick 会做，离线大步长也必须跟上，否则会一直堆在原条目 */
    if (typeof stepNguTargets === 'function') stepNguTargets();
    stepBlood(dt);
    /* v0.21.1：付丧灵气是「按资源规模自动长」，离线大步长也必须算 */
    if (typeof stepTsuku === 'function') stepTsuku(dt);
    /* v0.21.3：委托板也随离线步长推进（90 分钟补发 + 佛系 5 秒 1 点） */
    if (typeof stepQuests === 'function') stepQuests(dt);
    /* v0.22.0：四季卡牌离线也照常凝聚 + 产魔尘 */
    if (typeof stepCards === 'function') stepCards(dt);
    /* v0.26.0：能力卡黑市摊位挂机分红（MC）随离线步长一起结算 */
    if (typeof stepMarket === 'function') stepMarket(dt);
    stepFaith(dt);
    stepWishes(dt);
    stepHacks(dt);

    /* 挑战时钟与离线步进同基准推进：所有进行中的挑战都累计已用时；限时挑战到点判超时。
       （超时后 challenge.active 已清空，下一步起 challengeBonus() 自动恢复常态） */
    if (cAct && cAct === challengeActiveChallenge()){
      cAct.elapsed = Math.max(0, numOr(cAct.elapsed, 0)) + dt;
      if (cLimit > 0 && cAct.elapsed >= cLimit - 1e-9){
        var failEnd = timeoutChallengeOffline(cAct, cDef);
        if (failEnd) chalTimeout = failEnd;
      }
    }
  }
  if (chalTimeout) report.challengeTimeout = chalTimeout;
  report.marketMc = Math.max(0, ((gameState.market && isFinite(gameState.market.mc)) ? gameState.market.mc : 0) - marketMcBefore);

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
      if (unlockBestStage() < sfod.unlockStage) continue;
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

  /* v0.24.0：夜雀食堂离线追赶 —— 未开自动上菜机只推进火候并停在 100%；
     开了自动上菜机则按锅数连续结算（有自动撒料勺时每锅按 100% 发光料理），余数保留进当前锅。 */
  if (typeof cookingUnlocked === 'function' && cookingUnlocked() && typeof cookingAdvanceTime === 'function'){
    var cookRes = cookingAdvanceTime(sec);
    if (cookRes && cookRes.meals > 0){
      report.cooking = { meals: cookRes.meals, cp: cookRes.cp };
    }
  }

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
  report.money = Math.trunc(moneyState().current - moneyBefore);
  report.faith = Math.max(0, Math.floor((gameState.faith ? gameState.faith.current : 0) - faithBefore));
  report.wishGain = ((typeof wishAllLevelSum === 'function') ? wishAllLevelSum() : wishLevelSum()) - wishLvBefore;
  report.hackGain = ((typeof hackAllLevelSum === 'function') ? hackAllLevelSum() : hackLevelSum()) - hackLvBefore;
  /* v0.25.0：记录单次离线最大结算秒数（成就奖杯「摸鱼也能变强」用；>1 小时才算） */
  if (gameState.stats){
    gameState.stats.maxOfflineSec = Math.max(numOr(gameState.stats.maxOfflineSec, 0), sec);
  }
  /* v0.25.0：单次离线追赶 ≥ 1 小时 → 成就奖杯「摸鱼也能变强」flag */
  if (sec >= 3600 && typeof markAchFlag === 'function') markAchFlag('offlineHour');

  /* 汇总：修行 / NGU 提升的总等级 */
  report.trainTotal = 0;
  for (i = 0; i < report.train.length; i++) report.trainTotal += report.train[i].gain;
  report.nguTotal = 0;
  for (i = 0; i < report.ngu.length; i++) report.nguTotal += report.ngu[i].gain;
  if (report.nguMagic){
    for (i = 0; i < report.nguMagic.length; i++) report.nguTotal += report.nguMagic[i].gain;
  }
  report.cardsNew = Math.max(0, (gameState.cards && gameState.cards.cards ? gameState.cards.cards.length : 0) - cardsLenBefore);
  report.cardsDust = Math.max(0, (gameState.cards ? gameState.cards.dust : 0) - cardsDustBefore);
  report.moneyLv = moneyLvBefore + ' → ' + moneyState().speedLv + '/' + moneyState().multLv;
  report.diggerStopped = diggerCountBefore > 0 && diggerActiveCount() === 0;

  /* v0.23.1（审计 P1-06）：离线结算同样计入「本轮时长」与「累计游玩时长」。
     以前这两项只在在线 stepGame(dt) 里加，后台一次补算 >30 分钟（走 simulateOffline）时整段不计，
     导致重生时间倍率与 30 分钟固化判定少算。放在 simulateOffline 出口，启动离线与后台补算两条路径统一入账、不会重复。 */
  if (gameState.rebirth) gameState.rebirth.elapsed = Math.max(0, numOr(gameState.rebirth.elapsed, 0)) + sec;
  if (gameState.stats) gameState.stats.totalPlaySeconds = Math.max(0, numOr(gameState.stats.totalPlaySeconds, 0)) + sec;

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
    if (report.money !== 0) html += '<div class="off-row"><span>赛钱净变化</span><b>' + (report.money > 0 ? '+' : '') + fmt(report.money) + '</b></div>';
    if (report.diggerStopped) html += '<div class="off-row"><span>寻宝队</span><b>赛钱不足，已停工</b></div>';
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
  if (typeof cardsUnlocked === 'function' && cardsUnlocked() && ((report.cardsNew || 0) > 0 || (report.cardsDust || 0) > 0)){
    html += '<div class="off-row"><span>四季卡牌</span><b>' +
      ((report.cardsNew || 0) > 0 ? ('凝聚 ' + report.cardsNew + ' 张') : '') +
      ((report.cardsNew || 0) > 0 && (report.cardsDust || 0) > 0 ? ' · ' : '') +
      ((report.cardsDust || 0) > 0 ? ('四季魔尘 +' + fmt(report.cardsDust)) : '') + '</b></div>';
  }
  if (sakuraUnlocked() && (report.sakuraMature > 0 || report.sakuraRipe > 0)){
    html += '<div class="off-row"><span>西行妖</span><b>' +
      (report.sakuraMature > 0 ? ('新成熟 ' + report.sakuraMature + ' 颗') : '') +
      (report.sakuraMature > 0 && report.sakuraRipe > 0 ? ' · ' : '') +
      '现有 ' + report.sakuraRipe + ' 颗可收获</b></div>';
  }
  if (report.cooking && report.cooking.meals > 0){
    html += '<div class="off-row"><span>夜雀食堂</span><b>离线自动上菜 ' + fmt(report.cooking.meals) + ' 锅，获得 ' + fmt(report.cooking.cp) + ' CP！</b></div>';
  }
  if ((report.marketMc || 0) > 0){
    html += '<div class="off-row"><span>能力卡黑市</span><b>摊位分红 +' + fmt(report.marketMc) + ' 虹龙币（MC）</b></div>';
  }
  if (report.challengeTimeout){
    var cto = report.challengeTimeout;
    html += '<div class="off-row"><span>挑战</span><b>「' + cto.name + '」后台超时失败（限时 ' + Math.round(cto.limit / 60) + ' 分钟），永久 Number 已恢复 ×' + fmtMult(cto.keep) + '</b></div>';
  }

  html += '<div class="off-note">离线期间不战斗、不冒险，只结算挂机产出。</div>';

  box.innerHTML = html;
  mask.hidden = false;
}

function archiveDamagedSave(text){
  var existing = localStorage.getItem(DAMAGED_SAVE_KEY);
  if (existing === text) return;
  var key = existing === null ? DAMAGED_SAVE_KEY : DAMAGED_SAVE_KEY + '.' + Date.now();
  localStorage.setItem(key, text);
}

function loadGame(){
  var state = null;
  var original = null;
  preserveDamagedSave = false;
  readonlySave = false;
  futureSaveVersion = 0;
  restoreReloadGuard = false;

  try {
    original = localStorage.getItem(SAVE_KEY);
    if (original !== null){
      /* 先看来源版本再清洗：更新版本的档只能读，不能写回 */
      var sourceVersion = saveSourceVersion(original);
      if (sourceVersion > VERSION){
        readonlySave = true;
        futureSaveVersion = sourceVersion;
      }
      state = readSaveState(original);
    }
  } catch (err){
    if (original !== null){
      try {
        var backup = localStorage.getItem(BACKUP_KEY);
        if (backup !== null) state = readSaveState(backup);
      } catch (backupError){ /* 保留主档原文供手动恢复 */ }
      if (state){
        try {
          archiveDamagedSave(original);
        } catch (copyError){
          preserveDamagedSave = true;
        }
      } else {
        preserveDamagedSave = true;
      }
      setTimeout(function(){
        toast(state ? '主存档损坏，已载入导入前备份' : '主存档无法读取，已暂停自动覆盖，请导入有效存档');
      }, 0);
    }
  }
  gameState = state || defaultState();
  /* 装备 / 永久加成全部就绪后，按三项有效上限统一裁剪；清洗阶段只保证存量有限非负 */
  try { if (typeof clampResourcesToCaps === 'function') clampResourcesToCaps(); } catch (eCap){ /* 上限裁剪失败不阻塞启动 */ }

  if (readonlySave){
    setTimeout(function(){
      var hasCompat = (typeof compatSaveInfo === 'function') && !!compatSaveInfo();
      toast('主存档来自更新版本（v' + futureSaveVersion + '）：已进入只读保护，不会覆盖原档；当前进度可保存到兼容副本' +
            (hasCompat ? '。设置页可恢复 / 导出兼容副本' : ''));
    }, 0);
  }

  try { refreshIdle(); refreshMagicIdle(); } catch (err5){ /* 资源重算失败不阻塞启动 */ }
  try { validateDiggersOnLoad(); } catch (err7){ /* 寻宝队校验失败不阻塞启动 */ }

  /* v0.23.1（审计 P1-03）：兼容副本单独提示一次 —— 不论当前是否只读保护，
     只要存在兼容副本，启动时就让玩家知道「设置 → 存档」有恢复 / 导出入口。 */
  try {
    if (typeof compatSaveInfo === 'function' && compatSaveInfo() && !readonlySave){
      setTimeout(function(){ toast('发现兼容副本存档（上次只读保护期间的进度），可在「设置 → 存档」恢复或导出'); }, 2600);
    }
  } catch (eCompat){ /* 兼容副本检测失败不阻塞启动 */ }

  /* 离线收益：距「上次保存 / 上次在线」中较晚的那个超过 30 秒才结算，上限 24 小时。
     用 max() 是因为切后台时 lastActiveAt 会更新，重新打开页面时它比 lastSaveTime 更贴近真实离开点。 */
  pendingOffline = null;
  var lastAlive = Math.max(gameState.meta.lastSaveTime || 0, gameState.meta.lastActiveAt || 0);
  if (state && lastAlive > 0){
    var away = (Date.now() - lastAlive) / 1000;
    if (away > 30){
      try { pendingOffline = simulateOffline(away); } catch (err6){ pendingOffline = null; }
    }
  }
}

/** 只读解码取版本号；解不开就当 0（交给损坏档分支处理） */
function saveSourceVersion(text){
  try {
    var raw = decodeSave(text);
    return Math.floor(numOr(raw && raw.version, 1));
  } catch (e){
    return 0;
  }
}

/**
 * 读档 / 导入后的寻宝队校验：复用在线结算的支付规则。
 * 赛钱余额付不起下一次消耗、且每秒产出为 0 时，在线逻辑下一 tick 就会停工，
 * 这里直接提前停掉，避免"首次渲染前先欠一屁股账"。
 * 只清运行等级 act，升级上限 max 与开工槽位保持不动。
 */
function validateDiggersOnLoad(){
  if (!gameState || !gameState.diggers) return;
  if (typeof diggersUnlocked !== 'function' || !diggersUnlocked()) return;
  if (typeof diggerDrainTotal !== 'function') return;

  var drain = diggerDrainTotal();
  if (!(drain > 0)) return;

  var dt = (typeof TICK_MS === 'number' ? TICK_MS : 100) / 1000;
  var cur = (typeof moneyState === 'function') ? numOr(moneyState().current, 0) : 0;
  var rate = (typeof moneyPerSec === 'function') ? numOr(moneyPerSec(), 0) : 0;

  if (rate > 0) return;              // 有产出：交给在线结算慢慢扣，别误停
  if (cur >= drain * dt) return;     // 余额还够撑下一 tick

  for (var i = 0; i < DIGGER_DEFS.length; i++){
    var st = gameState.diggers[DIGGER_DEFS[i].id];
    if (st && st.act > 0) st.act = 0;
  }
  setTimeout(function(){ toast('寻宝队既没有赛钱也没有产出，已自动停工（升级与开工槽保留）'); }, 0);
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

/** 校验核心进度结构，兼容早期 bestStage、numberBonus 和扁平版本。 */
function looksLikeSave(raw){
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  var e = raw.energy;
  var inc = raw.incursion;
  var rb = raw.rebirth;
  var train = raw.training;
  var energyValid = e && [e.cap, e.current, e.power].some(Number.isFinite);
  var stageValid = inc && [inc.stage, inc.bestStage, inc.bestStageEver, inc.bestStageThisRebirth].some(Number.isFinite);
  var rebirthValid = rb && [rb.count, rb.number, rb.numberBonus].some(Number.isFinite);
  var trainingValid = train && ALL_IDS.some(function(id){
    var t = train[id];
    return t && [t.level, t.progress, t.alloc].some(Number.isFinite);
  });
  return [energyValid, stageValid, rebirthValid, trainingValid].filter(Boolean).length >= 2;
}

function readSaveState(text){
  var raw = decodeSave(text);
  if (!looksLikeSave(raw)) throw new Error('存档的核心字段无效');
  return sanitize(raw);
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
  if (Array.isArray(raw)){ toast('存档格式不对：这是一个数组，不是存档对象'); return; }

  if (!looksLikeSave(raw)){
    toast('这段文本不像是本游戏的存档（缺少版本 / 灵力 / 推图 / 修行等字段）');
    return;
  }

  /* 版本判定必须在 sanitize 之前：较新版本的档只走兼容副本，绝不写主档 */
  var incomingVersion = Math.floor(numOr(raw.version, 1));
  var incomingFuture = incomingVersion > VERSION;

  /* 清洗失败时保持原档不动：否则导入一个坏档会直接把当前存档炸掉 */
  var next = null;
  try {
    next = sanitize(raw);
  } catch (e3){
    next = null;
  }
  if (!next){
    toast('存档内容损坏，未能导入（当前进度未受影响）');
    return;
  }

  try {
    next.meta.saveVersion = VERSION;
    next.meta.lastSave = next.meta.lastSaveTime = Date.now();
    var encoded = encodeSave(next);
    readSaveState(encoded);
    if (incomingFuture){
      /* 兼容导入较新版本的档：只写副本，主档原文保留，方便回退到新版继续玩 */
      localStorage.setItem(COMPAT_SAVE_KEY, encoded);
    } else if (preserveDamagedSave){
      var damaged = localStorage.getItem(SAVE_KEY);
      if (damaged !== null) archiveDamagedSave(damaged);
      localStorage.setItem(SAVE_KEY, encoded);
    } else {
      var backup;
      try { backup = encodeSave(gameState); }
      catch (stateError){
        backup = localStorage.getItem(SAVE_KEY);
        if (backup === null) throw stateError;
        readSaveState(backup);
      }
      localStorage.setItem(BACKUP_KEY, backup);
      localStorage.setItem(SAVE_KEY, encoded);
    }
  } catch (err){
    toast('导入失败，当前进度未受影响：' + err.message);
    return;
  }
  preserveDamagedSave = false;
  if (incomingFuture){
    readonlySave = true;
    futureSaveVersion = incomingVersion;
  } else {
    readonlySave = false;
    futureSaveVersion = 0;
  }
  gameState = next;
  resetTutorialRuntime();
  try { if (typeof clampResourcesToCaps === 'function') clampResourcesToCaps(); } catch (eCap2){ /* 上限裁剪失败不影响导入结果 */ }
  refreshIdle();
  refreshMagicIdle();
  checkLegacyAchievements(true);
  if (typeof checkAchievements === 'function') checkAchievements(true);
  /* 换了存档：所有渲染缓存与脏标记一次性作废，避免沿用旧档的界面状态 */
  invSigCache = '';
  invShellSig = '';
  navLockSig = '';
  storyDirty = true;
  logDirty = true;
  advLogDirty = true;
  /* v0.21.2：冒险页的「泰坦胶囊 / 地图抽屉」静态区块也有签名缓存，换档必须一起作废 */
  if (typeof resetAdvViewCaches === 'function') resetAdvViewCaches();
  syncCheckboxes();
  renderSaveStamp();
  updateUI();
  try { validateDiggersOnLoad(); } catch (err8){ /* 校验失败不影响导入结果 */ }
  /* sanitize 已把旧视图（achievements/settings）归一成 info，这里直接沿用存档里的页 */
  showView(gameState.ui.view);
  toast(incomingFuture
    ? ('已按兼容模式载入 v' + incomingVersion + ' 的存档：进度写入兼容副本，主档未被覆盖')
    : '存档已导入');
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

  /* 主档来自更新版本时不允许删档：那是新版玩家的真实进度 */
  if (readonlySave){
    toast('主档来自更新版本（v' + futureSaveVersion + '），已保护；如需清空请先导出再手动删除');
    return;
  }

  gameState = defaultState();
  preserveDamagedSave = false;
  resetTutorialRuntime();
  refreshIdle();

  rebirthArmedUntil = 0;
  if (rebirthTimer){ clearTimeout(rebirthTimer); rebirthTimer = null; }
  logDirty = true;

  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* 忽略 */ }

  saveAcc = 0;
  lastTickAt = Date.now();

  E('importBox').value = '';
  syncCheckboxes();
  updateUI();
  showView('training');
  saveGame(false);
  toast('已重置');
}
