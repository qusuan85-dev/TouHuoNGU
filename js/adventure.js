/* =========================================================
   js/adventure.js —— 幻想乡冒险 / 1~5 号泰坦 / 物品栏与装备强化
   （含空闲 AI、拖拽合并、灵石注入、套装图鉴、配装预设：初始 3 套，可扩充到 5 套）
   ========================================================= */

var EQUIP_MAX_LEVEL = 100;

/** 当前背包格数（初始 24，全解锁 116；上限见 bagSizeCap） */
function bagSize(){
  var n = (gameState && gameState.inventory) ? gameState.inventory.bagSize : BAG_MIN;
  if (typeof n !== 'number' || !isFinite(n)) n = BAG_MIN;
  return Math.max(BAG_MIN, Math.min(bagSizeCap(), Math.floor(n)));
}

/** 当前饰品槽数（1 ~ 5）。v0.21.3：委托板 QP 商店再 +1；v0.25.0：邪恶奇迹「邪恶第五饰品槽」再 +1，硬顶 5 */
function trinketSlotCount(){
  var n = (gameState && gameState.inventory) ? gameState.inventory.trinketSlots : 1;
  if (typeof n !== 'number' || !isFinite(n)) n = 1;
  if (typeof qpTrinketSlotUnlocked === 'function' && qpTrinketSlotUnlocked()) n += 1;
  if (typeof evilWishLv === 'function' && evilWishLv('ew_acc_slot') > 0) n += 1;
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

/** 槽位 id → 基础部位（trinket / trinket2~4 都算饰品） */
function slotBase(id){
  return (id === 'trinket' || (typeof id === 'string' && id.indexOf('trinket') === 0)) ? 'trinket' : id;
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
      bossAtkPct:0, bossDefPct:0, dropPct:0, diggerPct:0, macPct:0,
      nguSpeedPct:0, expPct:0, bloodPct:0,
      hpRegenPct:0, sakuraSeedPct:0, moneyPct:0, watchPct:0,
      faithCapPct:0, faithPowerPct:0, faithBarsPct:0, wishPct:0, hackPct:0,
      tsukuSpeedPct:0, tsukuBankPct:0, macGrowPct:0, allCapPct:0, qpPct:0, questDropPct:0, advPowerPct:0, advToughPct:0, hpMaxPct:0,
      cardSpeedPct:0, cardDustPct:0, evilNguPct:0,
      mcPct:0, allAtkPct:0, cookCpPct:0, evilHackPct:0
    };
  }
  var out = {
    power:0, toughness:0,
    mainAtkPct:0, mainDefPct:0,
    tsukuSpeedPct:0, tsukuBankPct:0, macGrowPct:0, allCapPct:0,
    qpPct:0, questDropPct:0, advPowerPct:0, advToughPct:0, hpMaxPct:0,
    cardSpeedPct:0, cardDustPct:0,
    evilNguPct:0,                 // v0.23.0：邪恶 NGU 速度 +%（100 = ×2.0；js/systems.js 的 evilNguSpeedMul 读这里）
    capPct:0, powerPct:0, barsPct:0,
    magicCapPct:0, magicPowerPct:0,
    bossAtkPct:0, bossDefPct:0, dropPct:0, diggerPct:0, macPct:0,
    nguSpeedPct:0, expPct:0, bloodPct:0,
    hpRegenPct:0, sakuraSeedPct:0, moneyPct:0, watchPct:0,
    faithCapPct:0, faithPowerPct:0, faithBarsPct:0, wishPct:0, hackPct:0,
    mcPct:0, allAtkPct:0, cookCpPct:0, evilHackPct:0   // v0.26.0：黑市 MC / 全攻防 / 食堂 CP / 邪恶微调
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
    out.qpPct += (g.qpPct || 0) * k;
    out.questDropPct += (g.questDropPct || 0) * k;
    out.advPowerPct += (g.advPowerPct || 0) * k;
    out.advToughPct += (g.advToughPct || 0) * k;
    out.hpMaxPct += (g.hpMaxPct || 0) * k;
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
  out.diggerPct     += (g.diggerPct || 0) * k;
  out.macPct        += (g.macPct || 0) * k;
    out.nguSpeedPct   += (g.nguSpeedPct || 0) * k;
    out.tsukuSpeedPct += (g.tsukuSpeedPct || 0) * k;   // v0.21.0：付丧灵气生长速度
    out.tsukuBankPct  += (g.tsukuBankPct || 0) * k;    // v0.21.0：付丧灵气入库比例（百分点）
    out.macGrowPct    += (g.macGrowPct || 0) * k;      // v0.21.0：小神灵成长速度
    out.allCapPct     += (g.allCapPct || 0) * k;       // v0.21.0：全资源上限
    out.cardSpeedPct  += (g.cardSpeedPct || 0) * k;    // v0.22.0：四季卡牌产速
    out.cardDustPct   += (g.cardDustPct || 0) * k;     // v0.22.0：四季魔尘产速
    out.evilNguPct    += (g.evilNguPct || 0) * k;      // v0.23.0：邪恶 NGU 速度（仅邪恶难度生效，由 evilNguSpeedMul 消费）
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
    out.mcPct         += (g.mcPct || 0) * k;          // v0.26.0：黑市 MC 产速
    out.allAtkPct     += (g.allAtkPct || 0) * k;      // v0.26.0：全攻防（主攻 / 主防 / 冒险力量 / 韧性）
    out.cookCpPct     += (g.cookCpPct || 0) * k;      // v0.26.0：夜雀食堂 CP
  }

  /* v0.26.0：装备词条「全攻防倍率 +%」折进主攻 / 主防 / 冒险力量 / 冒险韧性（与套装/奖杯全攻防同口径） */
  var allAtkPct = out.allAtkPct || 0;
  if (allAtkPct > 0){
    out.mainAtkPct += allAtkPct;
    out.mainDefPct += allAtkPct;
    out.advPowerPct += allAtkPct;
    out.advToughPct += allAtkPct;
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
  if (gameState.setBonus.misc5){                         // 星莲船收集套装：毗沙门天的财务庇佑（EXP +30%，乘区在 getTotals / moneyPerSec）
    out.expPct += 30;
  }
  if (gameState.setBonus.myouren){                       // 命莲寺套：寻宝队 +15% / 赛钱 +10%
    out.diggerPct += 15;
    out.moneyPct += 10;
  }
  if (gameState.setBonus.senjin){                        // 圣辇船套：寻宝队 +20% / 奇迹 +15%
    out.diggerPct += 20;
    out.wishPct += 15;
  }
  if (gameState.setBonus.koishi){                        // 无意识套：Boss 攻防 +40% / NGU +30% / 掉率 +20%
    out.bossAtkPct += 40;
    out.bossDefPct += 40;
    out.nguSpeedPct += 30;
    out.dropPct += 20;
  }
  if (gameState.setBonus.graveyard){                     // 命莲寺墓地套：小神灵掉落 +12% / 回血 +20%
    out.macPct += 12;
    out.hpRegenPct += 20;
  }
  if (gameState.setBonus.mausoleum){                     // 梦殿大祀庙套：NGU +15% / 信仰 +15%
    out.nguSpeedPct += 15;
    out.faithBarsPct += 15;
  }
  if (gameState.setBonus.misc6){                         // 神灵庙收集套装：EXP +35%（攻防乘区在 getTotals）
    out.expPct += 35;
  }
  if (gameState.setBonus.tanuki){                        // 狸猫变化套：Boss 攻防 +50% / 微调 +25% / EXP +20%
    out.bossAtkPct += 50;
    out.bossDefPct += 50;
    out.hackPct += 25;
    out.expPct += 20;
  }
  if (gameState.setBonus.nue){                           // 正体不明套：Boss 攻防 +45% / 微调 +25% / 掉率 +20%
    out.bossAtkPct += 45;
    out.bossDefPct += 45;
    out.hackPct += 25;
    out.dropPct += 20;
  }
  if (gameState.setBonus.misc7){                         // 辉针城收集套装：入库比例在 tsukuBankRate() 里 +5pp；这里只管成长与上限
    out.macGrowPct += 50;
    out.allCapPct += 40;
  }

  if (gameState.setBonus.misc9){                         // 天空璋收集套装：四季轮转的后户神权
    /* 全攻防 ×5.0 → getTotals 的 coreMul / adventureStats()（misc9Mul(5)，无装挑战屏蔽） */
    out.cardSpeedPct += 40;   // 四季卡牌生成速度 +40%
    out.cardDustPct += 40;    // 四季魔尘获取 +40%
    out.expPct += 40;         // EXP 获取 +40%
    out.qpPct += 40;          // QP 获取 +40%（qpGainMul 只读 equipBonus().qpPct）
    out.allCapPct += 60;      // 全资源上限 +60%（末尾折进 capPct / magicCapPct / faithCapPct）
  }

  if (gameState.setBonus.misc8){                         // 绀珠传收集套装：纯粹无瑕的绀珠神力
    /* 分工（避免和别的乘区叠成平方）：
       全攻防 ×4.0   → getTotals 的 coreMul（misc8Mul(4)，含无装挑战屏蔽）+ adventureStats()；
       小神灵成长 ×1.6 → macGrowRate 里的 misc8Mul(1.6)；
       QP 获取 +35%  → 这里（qpGainMul() 只读 equipBonus().qpPct，见 js/formulas.js:631） */
    out.qpPct += 35;
    out.tsukuSpeedPct += 60;   // 付丧成长 ×1.6
    out.allCapPct += 50;       // 全资源上限 +50%（末尾折进 capPct / magicCapPct / faithCapPct）
  }

  if (gameState.setBonus.evil_misc1){                    // v0.23.0：畜生界收集套装毕业「畜生界强权法则」
    /* 分工：
       全攻防 ×6.0        → getTotals 的 coreMul（evilMisc1Mul(6)，含无装挑战屏蔽）+ adventureStats()；
       邪恶 NGU 速度 ×2.0 → evilNguSpeedMul 独立计算；
       四季魔尘 +50%      → 这里（cardDustMul 读 equipBonus().cardDustPct）；
       QP 获取 +50%       → 这里（qpGainMul 读 equipBonus().qpPct，不重复算） */
    out.cardDustPct += 50;
    out.qpPct += 50;
  }

  if (gameState.setBonus.evil_misc2){                    // v0.26.0：虹龙洞收集套装毕业「彩虹市场永久股东」
    /* 分工：
       全攻防 ×8.0        → getTotals 的 coreMul（evilMisc2Mul(8)，无装挑战屏蔽）+ adventureStats()；
       MC 产速 ×2.0       → marketSetMcMul() 独立乘区（marketMcPerMin 读取；无装挑战屏蔽）；
       信仰上限 +60%      → 这里 faithCapPct；
       邪恶微调速度 +60%  → 这里 evilHackPct（只影响 evilHackSpeedMul，不动普通微调）； */
    out.faithCapPct += 60;
    out.evilHackPct += 60;
  }

  /* v0.21.0：全资源上限（灵力 / 魔力 / 信仰上限同时 +%） */
  var tkAllCap = out.allCapPct || 0;
  if (tkAllCap > 0){
    out.capPct += tkAllCap;
    out.magicCapPct += tkAllCap;
    out.faithCapPct += tkAllCap;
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
  var mul = (1 + (((equipBonus().expPct || 0) + nguMagicEffects().expPct + achBonus().expPct +
    challengeBonus().expPct + bloodPerkEffects().expPct) / 100)) * selloutExpMul() * hackMul('h_exp')
    * diggerExpMul()      // 寻宝队：鼠鼠经验探测器
    * macMul('rainbow')    // 小神灵：虹欲（EXP）
    * cardMul('luck');    // v0.22.0：四季卡牌 · EXP / QP / 掉率综合
  /* v0.23.0：邪恶难度全域 EXP 红利（×2.5 × 邪恶境界洞察 + 邪恶挑战的 expPct）。
     优先用 js/formulas.js 的 evilExpMul()（普通难度恒为 1）；万一没加载到，按同口径自算一份兜底。 */
  var evilMul = 1;
  if (typeof evilExpMul === 'function'){
    evilMul = evilExpMul();
  } else if (typeof isEvil === 'function' && isEvil()){
    var evilExpPct = 0;
    if (typeof evilNguEffects === 'function'){
      var ee = evilNguEffects();
      if (ee && isFinite(ee.expPct)) evilExpPct = ee.expPct;
    }
    evilMul = 2.5 * (1 + evilExpPct / 100);
  }
  if (!(isFinite(evilMul) && evilMul > 0)) evilMul = 1;
  mul *= evilMul;
  /* v0.25.0：成就奖杯墙每点 EXP +1.5%（独立乘区）+ 邪恶奇迹「三币大丰收」每级 EXP +15% */
  if (typeof trophyExpMul === 'function'){
    var troExp = trophyExpMul();
    if (isFinite(troExp) && troExp > 0) mul *= troExp;
  }
  if (typeof evilWishExpMul === 'function'){
    var ewExp = evilWishExpMul();
    if (isFinite(ewExp) && ewExp > 0) mul *= ewExp;
  }
  /* v0.26.0：红烟太夫的赌桌筹码 · 全局 EXP +20%/级（独立乘区） */
  if (typeof marketCardExpMul === 'function'){
    var mkExp = marketCardExpMul();
    if (isFinite(mkExp) && mkExp > 0) mul *= mkExp;
  }
  /* 微调 / 寻宝的指数项可能顶到 double 上限：收口到 NUM_MAX，避免奖励算出 Infinity */
  if (!isFinite(mul) || mul > NUM_MAX) return NUM_MAX;
  return mul > 0 ? mul : 1;
}

/**
 * v0.23.0：evil_misc1 毕业「畜生界强权法则」的全攻防 ×6.0 乘区（无装挑战屏蔽）。
 * 定义在 js/adventure.js；js/formulas.js 的 getTotals（coreMul）与下面的 adventureStats() 共用。
 */
function evilMisc1Mul(multiplier){
  var gearOff = (typeof challengeBonus === 'function') ? !!challengeBonus().gearDisabled : false;
  return (gameState.setBonus && gameState.setBonus.evil_misc1 && !gearOff) ? multiplier : 1;
}

/** v0.26.0：evil_misc2 毕业「彩虹市场永久股东」的全攻防 ×8.0 乘区（无装挑战屏蔽）。 */
function evilMisc2Mul(multiplier){
  var gearOff = (typeof challengeBonus === 'function') ? !!challengeBonus().gearDisabled : false;
  return (gameState.setBonus && gameState.setBonus.evil_misc2 && !gearOff) ? multiplier : 1;
}

function adventureSetMul(){
  if (challengeBonus().gearDisabled) return 1;
  return (gameState.setBonus.ice ? 1.2 : 1) * (gameState.setBonus.youmu ? 1.25 : 1);
}

function adventureStats(){
  var eq = equipBonus();
  var b = gameState.adventure.base;
  var m = adventureSetMul();
  var nguMul = nguEffectMul(nguEffects(), 'advPct');

  var wMul = wishAdvMul() * hackMul('h_adv');   // 御柱体魄 × 境界肉体调律
  var dgMul = diggerAdvMul() * macMul('white');   // 寻宝队冒险锚 × 小神灵白欲
  /* v0.21.0：付丧灵气 · 扫帚之魂（冒险力量 / 韧性） */
  var tkAdv = (typeof tsukuMul === 'function') ? tsukuMul('broom') : 1;
  var cardAdv = cardMul('adv') * misc9Mul(5);   // v0.22.0：四季卡牌 · 冒险 + misc9 全攻防 ×5
  var evilAdv = evilMisc1Mul(6);                // v0.23.0：evil_misc1 毕业「畜生界强权法则」全攻防 ×6
  var evilAdv2 = (typeof evilMisc2Mul === 'function') ? evilMisc2Mul(8) : 1;   // v0.26.0：evil_misc2 全攻防 ×8
  /* v0.23.0：邪恶无装挑战「主线与冒险全攻防 +50%/次」——adventureStats 同样要吃（修复 v0.23.0 只接了主线）
     v0.24.0：夜雀食堂「累计美味值光环 × 秘制大补汤底」+ 邪恶断网修行「冒险全攻防 +40%/次」 */
  var evilAll = (typeof evilAllStatsMul === 'function') ? evilAllStatsMul() : 1;
  var chalAdv = 1 + ((typeof evilChalStat === 'function') ? evilChalStat('advAllStatsPct') : 0) / 100;
  var cookAdv = (typeof cookingAdvAuraMul === 'function') ? cookingAdvAuraMul() : 1;
  var advAura = evilAll * chalAdv * cookAdv;
  if (!(advAura > 0) || !isFinite(advAura)) advAura = 1;
  /* v0.25.0：邪恶微调·冒险 × 邪恶奇迹·畜生界生存法则 × 成就奖杯（三者为独立乘区，全难度永久） */
  var evilWishAdv = (typeof evilWishAdvMul === 'function') ? evilWishAdvMul() : 1;
  var troAdv = (typeof trophyAdvMul === 'function') ? trophyAdvMul() : 1;
  /* v0.26.0：能力卡 · 市场之神的无主契约（冒险 ×(1+0.30lv)）× 图鉴收藏被动（每买断 1 张 +10%） */
  var marketAdv = ((typeof marketCardChimataMul === 'function') ? marketCardChimataMul() : 1) *
                  ((typeof marketCollectionMul === 'function') ? marketCollectionMul() : 1);
  var advMul = (typeof evilHackMul === 'function' ? evilHackMul('eh_adv') : 1) * evilWishAdv * troAdv * marketAdv;
  if (!(advMul > 0) || !isFinite(advMul)) advMul = 1;
  var power = Math.floor((b.power + eq.power) * m * nguMul * wMul * dgMul * tkAdv * qpStatsMul() * misc8Mul(4) * cardAdv * evilAdv * evilAdv2 * (1 + eq.advPowerPct / 100) * advAura * advMul);
  var tough = Math.floor((b.toughness + eq.toughness) * m * nguMul * wMul * dgMul * tkAdv * qpStatsMul() * misc8Mul(4) * cardAdv * evilAdv * evilAdv2 * (1 + eq.advToughPct / 100) * advAura * advMul);

  return {
    power: power,
    toughness: tough,
    maxHp: Math.floor((b.maxHp * m * advAura * advMul + tough * 5) * (1 + eq.hpMaxPct / 100)),
    /* v0.20.5：经验商店「冒险基础生命恢复」直接加在基础恢复层 */
    regen: ((b.regen * m) + shopAdvRegenFlat() + Number((tough * 0.15).toFixed(1))) *
           (1 + (eq.hpRegenPct || 0) / 100)
  };
}

/** 装备后的有效灵力上限 / 效率 */
function energyCapEff(){
  var cb = challengeBonus();
  if (cb.cirnoLock) return 99;   // ⑨⑨！挑战锁死优先于一切加成
  return gameState.energy.cap * (1 + (equipBonus().capPct + cb.capPct) / 100) * macMul('blue') * qpCapMul() * cardMul('cap');
}

function energyPowerEff(){
  return gameState.energy.power * (1 + equipBonus().powerPct / 100) * cardMul('eff');
}

/** 灵力恢复（含 ⑨号勋章 等恢复词条） */
function energyBarsEff(){
  return gameState.energy.bars * (1 + equipBonus().barsPct / 100) * macMul('blue') * cardMul('eff');
}

/** 魔力上限 / 效率（含红魔套词条） */
function magicCapEff(){
  var cb = challengeBonus();
  if (cb.cirnoLock) return 99;   // ⑨⑨！
  /* v0.24.0：邪恶禁魔试炼奖励「魔力上限 +35%/次」（加算，双向永久） */
  var cookChal = 1 + ((typeof evilChalStat === 'function') ? evilChalStat('magicCapPct') : 0) / 100;
  if (!(cookChal > 0) || !isFinite(cookChal)) cookChal = 1;
  return gameState.magic.cap * (1 + (equipBonus().magicCapPct + cb.magicCapPct) / 100) * macMul('green') * qpCapMul() * cardMul('cap') * cookChal;
}

function magicPowerEff(){
  return gameState.magic.power * (1 + equipBonus().magicPowerPct / 100) * macMul('green') * cardMul('eff');
}

/* ---------- 冒险：地图 ---------- */
/** v0.23.0：当前是否邪恶难度（js/state.js 的 isEvil，缺函数时按普通难度处理） */
function evilModeActive(){
  return (typeof isEvil === 'function') && !!isEvil();
}

/** v0.23.0：邪恶历史最高关（gameState.evil.bestStage；缺字段时按 0） */
function evilBestStage(){
  var e = gameState && gameState.evil;
  var n = e ? Number(e.bestStage) : 0;
  return (isFinite(n) && n > 0) ? Math.floor(n) : 0;
}

/** v0.23.0：邪恶关卡的确定性签名（解锁状态变化时用来作废选图 / 泰坦快捷栏缓存） */
function evilUnlockSig(){
  return (evilModeActive() ? '1' : '0') + ':' + evilBestStage();
}

function zoneUnlocked(z){
  var def = ZONES[z];
  if (!def) return false;
  /* v0.23.0：邪恶篇地图（unlockEvilStage）只在邪恶难度、且邪恶历史最高关达标后开放；普通难度一律不可进入 */
  if (def.unlockEvilStage != null){
    return evilModeActive() && evilBestStage() >= def.unlockEvilStage;
  }
  return unlockBestStage() >= (def.unlockStage || 0);
}

/** v0.23.0：地图锁定文案 —— 邪恶图写「需邪恶第 N 关」，普通图保持「需击败第 N 关」 */
function zoneLockedText(z){
  var def = (typeof z === 'number') ? ZONES[z] : z;
  if (!def) return '';
  if (def.unlockEvilStage != null) return '需邪恶第 ' + def.unlockEvilStage + ' 关';
  return '需击败第 ' + (def.unlockStage || 0) + ' 关';
}

/** v0.23.0：解锁条件短文案（泰坦胶囊用）—— 「邪恶第 N 关解锁」/「第 N 关解锁」 */
function zoneUnlockShortText(z){
  var def = (typeof z === 'number') ? ZONES[z] : z;
  if (!def) return '';
  if (def.unlockEvilStage != null) return '邪恶第 ' + def.unlockEvilStage + ' 关解锁';
  return '第 ' + (def.unlockStage || 0) + ' 关解锁';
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

function goZone(z, silent){
  var a = gameState.adventure;
  z = Math.max(0, Math.min(ZONES.length - 1, z | 0));
  if (!zoneUnlocked(z)){
    if (!silent) toast('「' + ZONES[z].name + '」尚未解锁');
    return false;
  }
  /* v0.20.11：从普通刷宝图切走时记一笔，「返回上次刷宝图」靠它 */
  if (z !== a.zone && isFarmZone(a.zone)) a.lastFarmZone = a.zone;
  a.zone = z;
  a.monster = null;
  a.respawn = 0;
  a.monsterAtkCd = 0;
  if (z > 0){ a.lastZone = z; lastZoneWarnedZone = 0; }
  var st = adventureStats();
  if (a.hp > st.maxHp) a.hp = st.maxHp;
  return true;
}

/* v0.23.1：自动返回目标失效时最多提示一次的记录（成功进入新地图或重新设置 lastZone 时清零） */
var lastZoneWarnedZone = 0;

/** 自动返回前清理已不可进入的 lastZone；只提示一次，避免每帧刷屏 */
function clearInvalidLastZone(a){
  if (!a || !(a.lastZone > 0) || zoneUnlocked(a.lastZone)) return false;
  var bad = a.lastZone;
  a.lastZone = 0;
  if (lastZoneWarnedZone !== bad){
    lastZoneWarnedZone = bad;
    toast('「' + ((ZONES[bad] && ZONES[bad].name) || '上次地图') + '」' + zoneLockedText(bad) + '，自动返回已取消');
  }
  return true;
}

function switchZone(dir){
  var a = gameState.adventure;
  var z = a.zone + dir;
  while (z >= 0 && z < ZONES.length && !zoneUnlocked(z)) z += dir;
  if (z < 0 || z >= ZONES.length) return;
  goZone(z);
}

/* =========================================================
   v0.20.11：冒险选图改版
   —— 泰坦独立快捷区（胶囊 + 实时冷却）、普通地图抽屉（默认收起）。
      泰坦只出现在快捷区，普通地图只在抽屉里，两处不重复。
   ========================================================= */
var TITAN_SHORT = {
  marisa:'1号·魔理沙', yuyuko:'2号·幽幽子', eternity:'3号·辉夜/妹红',
  suwako:'4号·诹访子', koishi:'5号·恋恋', nue:'6号·鵺', mamizou:'7号·猯藏', raiko:'8号·雷鼓', hecatia:'9号·赫卡提亚',
  okina:'10号·隐岐奈', saki:'11号·早鬼', momoyo:'12号·百百世'
};

var advZoneOpen = false;   // 抽屉展开态（只在内存里，不进存档）
var TQ_REFS = {};          // 泰坦胶囊引用
var ZD_REFS = [];          // 地图卡引用

/** 普通刷宝图：既不是安全区也不是泰坦图 */
function isFarmZone(z){
  var def = ZONES[z];
  return !!def && !def.safe && !def.titan;
}

/** 「返回上次刷宝图」的目标：记住的那张，没记录就退回第一张可去的普通图 */
function lastFarmZone(){
  var a = gameState.adventure;
  var z = numOr(a.lastFarmZone, 0) | 0;
  if (isFarmZone(z) && zoneUnlocked(z)) return z;
  for (var i = 1; i < ZONES.length; i++){
    if (isFarmZone(i) && zoneUnlocked(i)) return i;
  }
  return 0;
}

/** 一张图的套装图鉴进度 */
function zoneCollectInfo(def){
  var out = { seen:0, maxed:0, total:0, done:false };
  var set = (def && def.setKey) ? EQUIP_SETS[def.setKey] : null;
  if (!set || !set.items) return out;
  out.total = set.items.length;
  for (var i = 0; i < set.items.length; i++){
    var lv = gameState.collection[set.items[i].id] | 0;
    if (lv >= 1) out.seen++;
    if (lv >= EQUIP_MAX_LEVEL) out.maxed++;
  }
  out.done = out.total > 0 && out.maxed >= out.total;
  return out;
}

function buildTitanQuick(){
  var host = E('tq-list');
  if (!host) return;
  host.innerHTML = '';
  TQ_REFS = {};

  for (var i = 0; i < TITANS.length; i++){
    var def = TITANS[i];
    var b = document.createElement('button');
    b.className = 'tq-chip';
    b.dataset.titan = def.id;
    b.innerHTML = '<span class="tq-n"></span><span class="tq-s"></span>';
    host.appendChild(b);
    TQ_REFS[def.id] = { node: b, name: b.querySelector(".tq-n"), state: b.querySelector(".tq-s") };
  }

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-titan]');
    if (!btn || btn.disabled) return;
    var def = titanById(btn.dataset.titan);
    if (!def) return;
    if (!zoneUnlocked(def.zone)){
      toast('「' + def.name + '」' + zoneLockedText(ZONES[def.zone]));
      return;
    }
    goZone(def.zone);
    updateUI();
  });
}

/* v0.21.2：冒险页静态区块的变化签名（命中就跳过重算，血条/冷却另走实时路径） */
var tqSigCache = '';
var zdSigCache = '';

/** 换档 / 重开后作废冒险页静态区块缓存（由 js/state.js 的 doImport 调用） */
function resetAdvViewCaches(){ tqSigCache = ''; zdSigCache = ''; }

function updateTitanQuick(){
  var a = gameState.adventure;

  /* 签名：当前图(a.zone) / 解锁进度(bestStageEver + 邪恶难度与邪恶最高关) / 冷却秒数任一变化就整段重算
     冷却项用 Math.floor —— 与 mmss() 的取整方向一致，否则倒计时文字会慢半拍 */
  var tqSig = (a.zone | 0) + '|' + (gameState.incursion.bestStageEver | 0) + '|' + evilUnlockSig();
  for (var si = 0; si < TITANS.length; si++){
    var sc = titanState(TITANS[si]).cooldown;
    tqSig += '|' + (sc > 0 ? Math.floor(sc) : 0);
  }
  if (tqSig === tqSigCache){ updateTitanBackBtn(); return; }
  tqSigCache = tqSig;

  var lockedShown = false;

  for (var i = 0; i < TITANS.length; i++){
    var def = TITANS[i];
    var refs = TQ_REFS[def.id];
    if (!refs) continue;
    var unlocked = zoneUnlocked(def.zone);
    var name = TITAN_SHORT[def.id] || def.name;

    if (!unlocked){
      /* 只预览「下一位」待解锁泰坦，再往后的收起来 */
      if (lockedShown){ refs.node.hidden = true; continue; }
      lockedShown = true;
      refs.node.hidden = false;
      refs.node.disabled = true;
      if (refs.node.className !== 'tq-chip locked') refs.node.className = 'tq-chip locked';
      setText(refs.name, name);
      setText(refs.state, zoneUnlockShortText(ZONES[def.zone]));
      refs.node.title = def.name + ' · ' + zoneLockedText(ZONES[def.zone]);
      continue;
    }

    var st = titanState(def);
    var cur = (a.zone === def.zone);
    var cls = 'tq-chip' + (cur ? ' cur' : '');
    if (st.cooldown > 0){
      cls += ' cooling';
      setText(refs.state, mmss(st.cooldown));
      refs.node.title = def.name + ' · 冷却中 ' + mmss(st.cooldown);
    } else {
      cls += ' ready';
      setText(refs.state, '可挑战');
      refs.node.title = def.name + ' · 可以挑战';
    }
    refs.node.hidden = false;
    refs.node.disabled = false;
    if (refs.node.className !== cls) refs.node.className = cls;
    setText(refs.name, name);
  }

  updateTitanBackBtn();
}

/** v0.21.2：从 updateTitanQuick 末尾抽出的「返回刷宝地图」按钮更新（很便宜，签名命中时也照常跑） */
function updateTitanBackBtn(){
  var back = E('btn-titan-back');
  if (back){
    var a = gameState.adventure;
    var target = lastFarmZone();
    var here = a.zone;
    var usable = target > 0 && target !== here && zoneUnlocked(target);
    if (back.disabled === usable) back.disabled = !usable;
    var tip = usable ? ('切回「' + ZONES[target].name + '」继续刷宝') : '还没有可返回的刷宝地图';
    if (back.title !== tip) back.title = tip;
  }
}

function buildZoneDrawer(){
  var host = E('zd-grid');
  if (!host) return;
  host.innerHTML = '';
  ZD_REFS = [];

  for (var i = 0; i < ZONES.length; i++){
    var def = ZONES[i];
    if (def.titan) continue;   // 泰坦只在上面那一排，抽屉里不重复
    var b = document.createElement('button');
    b.className = 'zd-card';
    b.dataset.zone = String(i);
    b.innerHTML = '<span class="zd-top"><span class="zd-name"></span><span class="zd-tag" data-f="tag"></span></span>' +
                  '<span class="zd-meta" data-f="meta"></span>';
    host.appendChild(b);
    ZD_REFS.push({
      zone: i,
      node: b,
      name: b.querySelector(".zd-name"),
      tag: b.querySelector('[data-f="tag"]'),
      meta: b.querySelector('[data-f="meta"]')
    });
  }

  host.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-zone]');
    if (!btn || btn.disabled) return;
    var z = parseInt(btn.dataset.zone, 10);
    if (!(z >= 0)) return;
    goZone(z);
    advZoneOpen = false;   // 选完自动收起：手机上点完直接看到战斗
    updateUI();
  });
}

function updateZoneDrawer(){
  var a = gameState.adventure;

  var drawer = E('zone-drawer');
  if (drawer){
    var hide = !advZoneOpen;
    if (drawer.hidden !== hide) drawer.hidden = hide;
  }
  var btn = E('btn-zone-expand');
  if (btn) setText(btn, advZoneOpen ? '收起选图 ▲' : '展开选图 ▼');

  /* v0.21.2：地图卡的循环走签名缓存；抽屉开合 / 按钮文字上面已逐帧刷新
     v0.23.0：签名追加邪恶难度与邪恶最高关（邪恶图 31/32 的解锁只看它们） */
  var zdSig = (advZoneOpen ? 1 : 0) + '|' + (a.zone | 0) + '|' +
              (gameState.incursion.bestStageEver | 0) + '|' + evilUnlockSig() + '|' + collectionVer;
  if (zdSig === zdSigCache) return;
  zdSigCache = zdSig;

  for (var i = 0; i < ZD_REFS.length; i++){
    var r = ZD_REFS[i];
    var def = ZONES[r.zone];
    var unlocked = zoneUnlocked(r.zone);
    var cur = (a.zone === r.zone);
    var cls = 'zd-card' + (cur ? ' cur' : '') + (unlocked ? '' : ' locked');
    if (r.node.className !== cls) r.node.className = cls;
    if (r.node.disabled === unlocked) r.node.disabled = !unlocked;
    setText(r.name, def.name);

    if (def.safe){
      setText(r.tag, '安全区');
      setText(r.meta, '每秒恢复 10% 生命 · 不掉装备');
      r.node.title = def.name + ' · ' + def.sub;
    } else if (!unlocked){
      setText(r.tag, '未解锁');
      setText(r.meta, zoneLockedText(def));
      r.node.title = def.name + ' · ' + zoneLockedText(def);
    } else {
      var info = zoneCollectInfo(def);
      setText(r.tag, info.total ? (info.seen + '/' + info.total) : '—');
      setText(r.meta, '掉率 ' + (def.dropRate * 100).toFixed(2) + '%' +
        (info.done ? ' · 图鉴毕业' : ''));
      r.node.title = def.name + ' · ' + def.sub;
    }
  }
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
  var sk = null;
  for (var i = 0; i < ADV_SKILLS.length; i++) if (ADV_SKILLS[i].id === id) sk = ADV_SKILLS[i];
  if (!sk) return false;

  /* 终极符卡等有解锁门槛的技能 */
  if (sk.unlockStage && unlockBestStage() < sk.unlockStage) return false;
  if (!skillReady(id)) return false;
  if (!a.monster && (sk.kind === 'dmg' || sk.kind === 'charge')) return false;

  var st = adventureStats();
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

  /* 散件池：misc ~ misc9、evil_misc1 与 v0.26.0 的 evil_misc2 都按各自 zone 混入（evil_misc2 的 4 件进 34 / 35 图） */
  var miscSets = ['misc', 'misc2', 'misc3', 'misc4', 'misc5', 'misc6', 'misc7', 'misc8', 'misc9', 'evil_misc1', 'evil_misc2'];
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

  questMonsterKilled(z.id);
  if (typeof cardOnKill === 'function') cardOnKill();   // v0.22.0：击杀缩短四季卡牌凝聚冷却 2 秒

  /* 区域头目（每图最后一只）判定：装备掉落享受 1.5 倍基础掉率 */
  var isBossMob = z.monsters.length > 0 && z.monsters[z.monsters.length - 1] === m.name;
  var baseDrop = (z.dropRate || 0) * (isBossMob ? BOSS_DROP_MULT : 1);

  /* 小神灵：先结算击杀成长，再判掉落 */
  if (typeof macguffinKillTick === 'function') macguffinKillTick();
  if (typeof macguffinRollDrop === 'function'){
    var macDrop = macguffinRollDrop(z.id);
    if (macDrop) pushAdvLog('【小神灵】拾到一枚「' + macDrop.name + '」（+1 本轮等级）', 'good');
  }

  var drop = adventureDropModifiers();
  var rate = Math.min(1, baseDrop * drop.total);   // 纯乘算：基础 × 总倍率，封顶 100%

  if (z.setKey && Math.random() < rate){
    var pool = zoneDropPool(z);
    var def = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (def){
      var dropped = { id: def.id, level: 0 };
      if (maxedFilterHit(dropped)){
        /* v0.20.15：满级重复件直接丢，不占格也不进溢出区（战报由 flushMaxedFilteredLog 合并） */
        noteMaxedFiltered();
      } else {
        var dest = addItemStatus(dropped);
        var luckyKind = (def.setKey === 'misc' || def.setKey === 'misc2' || def.setKey === 'misc3' ||
                         def.setKey === 'misc4' || def.setKey === 'misc5' || def.setKey === 'misc6' ||
                         def.setKey === 'misc7' || def.setKey === 'misc8' || def.setKey === 'misc9' ||
                         def.setKey === 'evil_misc1' || def.setKey === 'evil_misc2') ? 'lucky' : 'good';
        if (dest === 'overflow'){
          pushAdvLog('背包已满，「' + def.name + '」Lv.0 已移入溢出暂存区（' + overflowList().length + '/' + OVERFLOW_MAX + '）', 'warn');
        } else if (dest !== 'salvaged'){
          pushAdvLog('掉落「' + def.name + '」Lv.0', luckyKind);
        }
      }
    }
  }

  /* 小概率 EXP：普通小怪 3%，区域头目（每图第 4 只）15%
     v0.21.3：档位表原来只排到 14 号图，15 号之后的图（含新的 22~27）永远吃不到幸运 EXP，
     这里按原有阶梯（约每图 ×1.55 / ×1.6）补齐到 27 号图。
     v0.23.0：再按同一阶梯续到 31 / 32（邪恶普通图）；33 为泰坦图（走 onTitanKilled），照 30 号图惯例补一条备用。 */
  var expTable = isBossMob
    ? { 1:1, 2:3, 3:6, 5:15, 7:30, 8:50, 10:90, 11:160, 13:260, 14:420,
        15:670, 16:1050, 17:1700, 18:2700, 19:4300, 20:6900, 21:11000,
        22:17500, 23:28000, 24:45000, 25:72000, 26:115000, 27:185000, 28:296000, 29:470000, 30:3000000,
        31:750000, 32:1200000, 33:4500000, 34:3200000, 35:4800000, 36:8000000 }
    : { 1:1, 2:2, 3:4, 5:8, 7:16, 8:28, 10:50, 11:90, 13:150, 14:240,
        15:380, 16:600, 17:950, 18:1500, 19:2400, 20:3800, 21:6000,
        22:9500, 23:15000, 24:24000, 25:38000, 26:60000, 27:95000, 28:152000, 29:240000, 30:1500000,
        31:384000, 32:615000, 33:2500000, 34:2100000, 35:3200000, 36:5000000 };
  var baseExp = expTable[z.id] || 0;

  if (baseExp > 0 && Math.random() < (isBossMob ? 0.15 : 0.03)){
    var lucky = Math.max(1, Math.floor(baseExp * expGainMul()));
    lucky = addExp(lucky);   // 统一入账：有限性/上限校验在 addExp 内
    if (lucky > 0) pushAdvLog('【幸运！】击败 ' + m.name + ' 额外获得 +' + lucky + ' EXP！', 'lucky');
  }

  /* 强化石：普通 22% / 区域头目 50%（独立掉率，不挤占装备） */
  if (Math.random() < (isBossMob ? STONE_DROP_BOSS : STONE_DROP_NORMAL)){
    var dropTier = z.stoneTier || 1;
    if (Array.isArray(z.stoneTiers) && z.stoneTiers.length){
      dropTier = z.stoneTiers[Math.floor(Math.random() * z.stoneTiers.length)];
    }
    dropStone(dropTier);
  }

  a.monster = null;
  a.respawn = respawnTime();
}

/* ---------- 泰坦：结算 / 自动退治 ---------- */
/** v0.20.14：自动退治的前置手动击杀次数（全部泰坦统一；字段缺失时退回全局常量，再退回 2） */
function titanAutoKillsOf(def){
  var n = def && def.autoKills;
  if (typeof n === 'number' && isFinite(n) && n > 0) return Math.floor(n);
  if (typeof TITAN_AUTO_KILLS === 'number' && TITAN_AUTO_KILLS > 0) return Math.floor(TITAN_AUTO_KILLS);
  return 2;
}

/** 自动退治门槛：累计手动击杀 ≥ N 次 + 力量 / 韧性双达标（老档 kills 直接参与判定） */
function titanAutoUnlocked(def){
  var st = adventureStats();
  var t = titanState(def);
  return (t.kills | 0) >= titanAutoKillsOf(def) &&
         st.power >= def.autoPower &&
         st.toughness >= def.autoTough;
}

function onTitanKilled(def, isAuto){
  if (!def) return;
  var t = titanState(def);
  if (typeof cardOnKill === 'function') cardOnKill();   // v0.22.0：泰坦击杀也缩短卡牌凝聚冷却 2 秒

  /* 先按击杀前的计数判定形态，再累加 */
  var form = titanForm(def);
  var tName = form ? form.name : def.name;

  t.kills = (t.kills | 0) + 1;
  t.cooldown = titanCooldownEff(def);

  var eq = equipBonus();
  var baseExp = def.expBase + Math.min(def.expCap, t.kills * def.expStep);
  var exp = addExp(Math.floor(baseExp * expGainMul()));

  pushAdvLog((isAuto ? '自动退治' : '击败') + '泰坦「' + tName + '」，获得 ' + exp + ' EXP', 'good');

  var apGain = def.ap || AP_TITAN;
  addAp(apGain);
  pushAdvLog('泰坦掉落了 ' + apGain + ' AP', 'lucky');

  /* v0.26.0：泰坦掉落虹龙币（11 号骊驹早鬼 +40、12 号姬虫百百世 +100，每次击杀都掉） */
  if (def.mcReward && typeof marketAddCoins === 'function'){
    var mcGot = marketAddCoins(def.mcReward, '击败泰坦「' + tName + '」');
    if (mcGot > 0) pushAdvLog('泰坦掉落了 ' + mcGot + ' 虹龙币（MC）', 'lucky');
  }

  var set = EQUIP_SETS[def.setKey];
  var titanDrop = Math.min(1, (def.dropRate || 0) * selloutDropMul() * tsukuMul('mallet') * cardMul('luck'));   // v0.21.0 万宝槌余韵；v0.22.0 四季卡牌综合
  if (set && Math.random() < titanDrop){
    var dropId = null;
    if (form && form.dropIds && form.dropIds.length){
      dropId = form.dropIds[Math.floor(Math.random() * form.dropIds.length)];
    } else {
      dropId = set.items[Math.floor(Math.random() * set.items.length)].id;
    }
    var item = { id: dropId, level: 0, boostPower: 0, boostToughness: 0 };
    /* v0.20.15：泰坦掉落同样过一遍满级过滤（行首那条结算日志保留） */
    if (maxedFilterHit(item)){
      noteMaxedFiltered();
    } else {
      var dropName = ITEM_MAP[item.id].name;
      var tdest = addItemStatus(item);
      if (tdest === 'overflow'){
        pushAdvLog('背包已满，泰坦掉落「' + dropName + '」已移入溢出暂存区（' + overflowList().length + '/' + OVERFLOW_MAX + '）', 'warn');
      } else if (tdest !== 'salvaged'){
        pushAdvLog('泰坦掉落「' + dropName + '」Lv.0', 'good');
      }
    }
  }


  /* 泰坦必掉 1 颗灵石 */
  var stoneTier = (ZONES[def.zone] && ZONES[def.zone].stoneTier) || 3;
  var stoneCount = 1;   // 泰坦必掉 1 颗
  for (var si = 0; si < stoneCount; si++) dropStone(stoneTier);
  pushAdvLog(def.awayText + '，' + Math.round(titanCooldownEff(def) / 60) + ' 分钟后才会再来。', '');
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

  /* v0.23.0：当前所在地图若已不可进入（例如邪恶篇地图 31~33 在普通难度下），立刻撤回安全区，绝不在里面继续刷怪 */
  if (zone.id !== 0 && !zoneUnlocked(zone.id)){
    a.zone = 0;
    a.monster = null;
    a.respawn = 0;
    pushAdvLog('「' + zone.name + '」当前不可进入，已撤回博丽神社境内', 'warn');
    clearInvalidLastZone(a);
    return;
  }

  /* 安全区：不遇怪，每秒回 10% */
  if (zone.safe){
    a.monster = null;
    a.respawn = 0;
    a.hp = Math.min(st.maxHp, a.hp + st.maxHp * 0.10 * dt);
    if (a.autoReturn && a.lastZone > 0 && a.hp >= st.maxHp - 0.01){
      if (!clearInvalidLastZone(a)) goZone(a.lastZone, true);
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
      /* 技能未解锁或仍在冷却时，继续尝试下一项。 */
      var acted = (a.hp < st.maxHp * 0.60 && useSkill('heal')) ||
                  (a.hp < st.maxHp * 0.45 && useSkill('guard')) ||
                  (!a.charge && useSkill('charge')) ||
                  useSkill('final') ||
                  useSkill('strong') ||
                  useSkill('pierce') ||
                  useSkill('basic');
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
  if (!item || !item.id || item.kind === 'stone') return;
  var cur = gameState.collection[item.id] || 0;
  if ((item.level | 0) > cur){
    gameState.collection[item.id] = item.level | 0;
    collectionVer++;
  }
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
                 key === 'graveyard' ? 1100 :
                 key === 'mausoleum' ? 1400 :
                 key === 'misc6' ? 2200 :
                 key === 'misc7' ? 3000 :
                 key === 'dream' ? 3200 :
                 key === 'lunar' ? 3600 :
                 key === 'misc8' ? 4000 :
                 key === 'hecatia' ? 4500 :
                 key === 'seasons' ? 4800 :
                 key === 'backdoor' ? 5200 :
                 key === 'okina' ? 6000 :
                 key === 'misc9' ? 5500 :
                 key === 'sanzu' ? 6500 :
                 key === 'primate' ? 7500 :
                 key === 'saki' ? 9000 :
                 key === 'evil_misc1' ? 10000 :
                 key === 'market' ? 10500 :
                 key === 'tengu' ? 12000 :
                 key === 'momoyo' ? 15000 :
                 key === 'evil_misc2' ? 25000 :
                 key === 'tanuki' ? 2400 :
                 key === 'myouren' ? 1100 :
                 key === 'senjin' ? 1300 :
                 key === 'misc5' ? 2000 :
                 key === 'nue' ? 2200 :
                 key === 'pit' ? 0 : 60;
    reward = addExp(reward);   // 图鉴奖励同样走统一入账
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
    if (key === 'misc8'){
      pushAdvLog('图鉴完成：纯粹无瑕的绀珠神力（全攻防 ×4 · QP +35% · 灵气与小神灵成长 ×1.6 · 全资源上限 +50% · +' + reward + ' EXP）', 'good');
      toast('纯粹无瑕的绀珠神力已激活');
      continue;
    }
    if (key === 'misc9'){
      pushAdvLog('图鉴完成：四季轮转的后户神权（全攻防 ×5.0 · 卡牌生成与魔尘 +40% · EXP 与 QP +40% · 全资源上限 +60% · +' + reward + ' EXP）', 'good');
      toast('四季轮转的后户神权已激活');
      continue;
    }
    if (key === 'evil_misc1'){
      pushAdvLog('图鉴完成：畜生界强权法则（全攻防 ×6.0 · 邪恶 NGU 速度 ×2.0 · 四季魔尘与 QP +50% · +' + reward + ' EXP）', 'good');
      toast('畜生界强权法则已激活！全攻防 ×6.0');
      continue;
    }
    if (key === 'evil_misc2'){
      pushAdvLog('图鉴完成：彩虹市场永久股东（全攻防 ×8.0 · 黑市 MC 产速 ×2.0 · 信仰上限与邪恶微调速度 +60% · +' + reward + ' EXP）', 'good');
      toast('彩虹市场永久股东已激活！全攻防 ×8.0');
      continue;
    }
    if (key === 'misc6'){
      pushAdvLog('图鉴完成：神灵庙收集套装 · 「十七条宪法的数值红利」永久激活（全攻防 ×3.0 · 固化比例 +10% · 奇迹与微调 ×1.5 · EXP +35%）', 'good');
      toast('十七条宪法的数值红利激活！全攻防 ×3.0');
      continue;
    }
    if (key === 'tanuki'){
      pushAdvLog('图鉴完成：狸猫变化套 · Boss 攻防 +50% / 微调 +25% / EXP +20%', 'good');
      toast('狸猫变化套全满级！');
      continue;
    }
    if (key === 'misc5'){
      pushAdvLog('图鉴完成：星莲船收集套装 · 「毗沙门天的财务庇佑」永久激活（赛钱 ×3.0 · 寻宝队 ×1.5 · 全攻防 ×2.5 · EXP +30%）', 'good');
      toast('毗沙门天的财务庇佑激活！赛钱 ×3.0');
      continue;
    }
    if (key === 'nue'){
      pushAdvLog('图鉴完成：正体不明套 · Boss 攻防 +45% / 微调 +25% / 掉率 +20%', 'good');
      toast('正体不明套全满级！');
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

/* =========================================================
   溢出暂存区（v0.18.0）
   背包满且无法合并时，新掉落先放进这里而不是静默消失；
   溢出区也满时，按下表权重留下更值钱的，被挤出的折算 EXP（有日志，不静默）。
   ========================================================= */
function overflowList(){
  var inv = gameState.inventory;
  if (!Array.isArray(inv.overflow)) inv.overflow = [];
  return inv.overflow;
}

/** 稀有度权重：宝箱系 > 专卖 > 普通套装；等级 / 灵石档位加权 */
function overflowScore(it){
  if (!it) return -1;
  if (isStone(it)) return 300 + stoneTierDef(it.tier).tier * 60;
  var def = itemDefOf(it.id);
  var rare = 0;
  if (def && /^misc\d?$/.test(def.setKey || '')) rare = 400;
  else if (def && def.setKey === 'sellout') rare = 320;
  var lv = Math.max(0, Math.min(EQUIP_MAX_LEVEL, it.level | 0));
  return rare + lv * 12 + (graduated(it) ? 200 : 0);
}

/** 折算成 EXP 的补偿值（溢出区挤出来时用） */
function itemSalvageExp(it){
  if (isStone(it)) return 25 * stoneTierDef(it.tier).tier;
  var def = itemDefOf(it && it.id);
  var rare = (def && /^misc\d?$/.test(def.setKey || '')) ? 300 : 0;
  return 40 + Math.max(0, Math.min(EQUIP_MAX_LEVEL, (it && it.level | 0) || 0)) * 12 + rare;
}

/** 收进溢出区；返回 'stored'（已安置）/ 'stacked'（并入同阶灵石）/ 'salvaged'（挤不进，已折算 EXP） */
function pushOverflow(item){
  var inv = gameState.inventory;
  var list = overflowList();

  /* 灵石同阶同类型直接堆叠，不占新格 */
  if (isStone(item)){
    for (var s = 0; s < list.length; s++){
      var b = list[s];
      if (b && isStone(b) && stoneKey(b) === stoneKey(item)){
        b.count = stoneCount(b) + stoneCount(item);
        inv.newDrops = true;
        return 'stacked';
      }
    }
  }

  if (list.length < OVERFLOW_MAX){
    list.push(item);
    inv.newDrops = true;
    return 'stored';
  }

  /* 溢出区也满了：在「未锁定」的物品里挑最不值钱的，只有新东西评分严格更高才换入。
     v0.24.1（审计 P2-03）：原先先选全区最低分再判锁定，一把锁定的最低分装备会把整个溢出区堵死；
     现在锁定的物品永远不动，可替换候选只看未锁定项；全部锁定则直接折算 EXP。 */
  var worst = -1;
  var worstScore = Infinity;
  for (var i = 0; i < list.length; i++){
    if (!list[i] || list[i].locked) continue;
    var sc = overflowScore(list[i]);
    if (sc < worstScore){
      worstScore = sc;
      worst = i;
    }
  }
  if (worst >= 0 && overflowScore(item) > worstScore){
    var victim = list[worst];
    list[worst] = item;
    var exp = addExp(itemSalvageExp(victim));
    inv.newDrops = true;
    pushAdvLog('【溢出区已满】「' + itemLabel(victim) + '」（较普通）折算 ' + fmt(exp) + ' EXP，位置让给「' + itemLabel(item) + '」', 'bad');
    return 'stored';
  }

  /* 连挤都挤不进：折算 EXP，绝不静默消失 */
  var got = addExp(itemSalvageExp(item));
  pushAdvLog('【溢出区已满】「' + itemLabel(item) + '」折算 ' + fmt(got) + ' EXP（背包与暂存都已满）', 'bad');
  return 'salvaged';
}

/** 溢出区 → 背包：按顺序塞进空位，返回搬了几件 */
function drainOverflow(){
  var inv = gameState.inventory;
  var list = overflowList();
  var moved = 0;

  for (var i = 0; i < list.length;){
    var it = list[i];
    var slot = -1;
    /* 灵石优先并入背包里的同阶堆 */
    if (isStone(it)){
      for (var b = 0; b < bagSize(); b++){
        var bi = inv.bag[b];
        if (bi && isStone(bi) && stoneKey(bi) === stoneKey(it)){
          bi.count = stoneCount(bi) + stoneCount(it);
          slot = -2;
          break;
        }
      }
    }
    if (slot !== -2){
      for (var f = 0; f < bagSize(); f++){
        if (!inv.bag[f]){ slot = f; break; }
      }
    }
    if (slot === -1) break;                    // 没空了，剩下的留在溢出区
    if (slot >= 0) inv.bag[slot] = it;
    list.splice(i, 1);
    moved++;
  }

  if (moved > 0){
    inv.newDrops = true;
    invSigCache = '';
  }
  return moved;
}

/** 放入背包；返回 false 表示连溢出区都收不下 */
function addItem(item){
  return addItemStatus(item) !== 'full';
}

/**
 * 入包并返回去向（v0.18.0）
 * 'worn'     合并进身上同名的未满级装备（自动合并开启时）
 * 'bag'      进空格
 * 'merged'   背包满时合并进同名未满级装备（不再白丢）
 * 'overflow' 放进溢出暂存区
 * 'full'     实在收不下（调用方折算 EXP）
 */
function addItemStatus(item){
  if (isStone(item)) return addStoneStatus(item);

  var inv = gameState.inventory;

  /* 1) 自动合并：优先喂给身上同名且未满级的装备 */
  if (inv.autoMerge){
    var worn = findWornBelowMax(item.id);
    if (worn){
      mergeLevels(worn, item);
      inv.newDrops = true;
      return 'worn';
    }
  }

  /* 2) 空格 */
  for (var i = 0; i < bagSize(); i++){
    if (!inv.bag[i]){
      inv.bag[i] = item;
      inv.newDrops = true;
      trackCollection(item);
      return 'bag';
    }
  }

  /* 3) 满包优先合并：同名未满级（< Lv.100）—— 先背包，再已穿戴 */
  if (mergeIntoBag(item)){
    inv.newDrops = true;
    pushAdvLog('【满包合并】「' + itemLabel(item) + '」并入背包里同名的未满级装备', 'good');
    return 'merged';
  }
  var worn2 = findWornBelowMax(item.id);
  if (worn2){
    mergeLevels(worn2, item);
    inv.newDrops = true;
    pushAdvLog('【满包合并】「' + itemLabel(item) + '」并入已穿戴的同名装备', 'good');
    return 'merged';
  }

  /* 4) 溢出暂存区 */
  var ovf = pushOverflow(item);
  if (ovf === 'salvaged') return 'salvaged';
  return 'overflow';
}

/* ---------- v0.20.15：满级重复装备过滤 ---------- */
var maxedFilterPending = 0;      // 还没写进战报的件数
var maxedFilterLogAt = 0;        // 上次写战报的时间戳
var MAXED_FILTER_LOG_MS = 8000;  // 战报最多 8 秒一条，防刷屏

/** 身上或背包里是否已经有这件装备的 Lv.100 成品 */
function hasMaxedCopy(id){
  var inv = gameState.inventory;
  if (!inv || !id) return false;
  var slots = inv.equipped || {};
  for (var s in slots){
    var it = slots[s];
    if (it && it.id === id && (it.level | 0) >= EQUIP_MAX_LEVEL) return true;
  }
  var n = bagSize();
  for (var i = 0; i < n; i++){
    var b = inv.bag[i];
    if (b && b.id === id && (b.level | 0) >= EQUIP_MAX_LEVEL) return true;
  }
  return false;
}

/**
 * 这件掉落该不该被「过滤已满级装备」拦掉（v0.20.15）
 * 只认普通可合并装备：强化石 / 小神灵 / 消耗品 / 任何未满级件 一律放行。
 */
function maxedFilterHit(item){
  if (!item) return false;
  var inv = gameState.inventory;
  if (!inv || !inv.filterMaxed) return false;
  if (isStone(item) || item.kind === 'stone') return false;
  if (!item.id || !ITEM_MAP[item.id]) return false;          // 白名单：不是装备就不管
  if ((item.level | 0) >= EQUIP_MAX_LEVEL) return false;     // 本身满级也照常入包
  var seen = (gameState.collection && (gameState.collection[item.id] | 0)) || 0;
  if (seen >= EQUIP_MAX_LEVEL) return true;                  // 图鉴历史最高已满级
  return hasMaxedCopy(item.id);                              // 身上 / 背包已有满级同名
}

/** 记一笔被过滤掉的掉落（进统计），战报交给 flushMaxedFilteredLog 合并 */
function noteMaxedFiltered(){
  gameState.stats.filteredMaxed = (gameState.stats.filteredMaxed | 0) + 1;
  maxedFilterPending++;
}

/** 把攒下的过滤件数合并成一条战报（8 秒一条；force = 后台追赶收尾时立刻写） */
function flushMaxedFilteredLog(force){
  if (!(maxedFilterPending > 0)) return 0;
  var now = Date.now();
  if (!force && now - maxedFilterLogAt < MAXED_FILTER_LOG_MS) return 0;
  var n = maxedFilterPending;
  maxedFilterPending = 0;
  maxedFilterLogAt = now;
  pushAdvLog('已自动过滤 ' + n + ' 件满级重复装备（不占背包，也不进溢出区）', '');
  return n;
}

/** 开关本身：写档 + 物品栏 / 冒险页两个勾选框同步（关掉时把攒着的播报掉） */
function setMaxedFilter(on){
  gameState.inventory.filterMaxed = !!on;
  var a = E('adv-filter-maxed');
  var b = E('inv-filter-maxed');
  if (a) a.checked = !!on;
  if (b) b.checked = !!on;
  if (!on) flushMaxedFilteredLog(true);
}

/** 背包里同名、等级最高且未满级的那格下标（全满级时退回任意同名，免得白丢） */
function mergeIntoBag(item){
  var inv = gameState.inventory;
  var best = -1, bestAny = -1;
  for (var i = 0; i < bagSize(); i++){
    var it = inv.bag[i];
    if (!it || isStone(it) || it.id !== item.id) continue;
    if (bestAny < 0 || (it.level | 0) > (inv.bag[bestAny].level | 0)) bestAny = i;
    if ((it.level | 0) >= EQUIP_MAX_LEVEL) continue;
    if (best < 0 || (it.level | 0) > (inv.bag[best].level | 0)) best = i;
  }
  var pick = best >= 0 ? best : bestAny;
  if (pick < 0) return false;
  mergeLevels(inv.bag[pick], item);
  return true;
}

/** 身上同名且未满级的装备（满包合并的目标） */
function findWornBelowMax(id){
  var eq = gameState.inventory.equipped;
  for (var slot in eq){
    var it = eq[slot];
    if (it && it.id === id && (it.level | 0) < EQUIP_MAX_LEVEL) return it;
  }
  return null;
}

/** 灵石入包；返回去向（同 addItemStatus 的取值） */
function addStoneStatus(stone){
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
    if (left <= 0) return 'worn';
  }

  /* 同类同阶堆叠 */
  for (i = 0; i < bagSize(); i++){
    var b = inv.bag[i];
    if (b && isStone(b) && stoneKey(b) === stoneKey(stone)){
      b.count = stoneCount(b) + left;
      inv.newDrops = true;
      return 'bag';
    }
  }

  /* 空位 */
  for (i = 0; i < bagSize(); i++){
    if (!inv.bag[i]){
      stone.count = left;
      inv.bag[i] = stone;
      inv.newDrops = true;
      return 'bag';
    }
  }

  /* 溢出暂存区（同阶会堆叠，不占新格） */
  stone.count = left;
  var ovs = pushOverflow(stone);
  if (ovs === 'salvaged') return 'salvaged';
  return 'overflow';
}

/** 兼容旧调用：true = 收到了（含暂存） */
function addStone(stone){
  return addStoneStatus(stone) !== 'full';
}

/* =========================================================
   装备变更守卫（v0.19.0）
   带「灵力 / 魔力 / 信仰上限」词条的装备被换下时，有效上限会当场变小。
   如果已经分配出去的资源超过新上限，就会出现「已分配 > 上限」的坏状态，
   所以整次装备操作要按【操作完成后的整套装备】预判一次：
     需要回收 = max(0, 已分配总量 - 变更后有效上限)
   任一项 > 0 → 整次操作回滚（背包 / 穿戴 / 选中项原样不动）并提示回收数量；
   全部通过 → 提交，并把当前资源裁到新上限以内。
   ========================================================= */
var EQUIP_RES_KEYS = ['energy', 'magic', 'faith'];

function equipResName(k){
  return k === 'energy' ? '灵力' : (k === 'magic' ? '魔力' : '信仰');
}

function equipResCap(k){
  if (k === 'energy') return energyCapEff();
  if (k === 'magic') return magicCapEff();
  return faithCapEff();
}

function equipResUsed(k){
  if (k === 'energy') return calcUsed();
  if (k === 'magic') return calcMagicUsed();
  return calcFaithUsed();
}

function equipResRefresh(k){
  if (k === 'energy') refreshIdle();
  else if (k === 'magic') refreshMagicIdle();
  else refreshFaithIdle();
}

/** ⑨ 琪露诺挑战把三项上限锁死在 99：此时绝不能按上限裁资源，否则直接把存量裁没 */
function equipCapLocked(){
  return (typeof challengeBonus === 'function') && !!challengeBonus().cirnoLock;
}

/** 装备操作前快照：三项上限、三项已分配、穿戴槽、背包、选中项 */
function equipGuardBegin(){
  var inv = gameState.inventory;
  var snap = { caps:{}, used:{}, eq:{}, bag:[], selected:inv.selected };
  for (var i = 0; i < EQUIP_RES_KEYS.length; i++){
    var k = EQUIP_RES_KEYS[i];
    snap.caps[k] = equipResCap(k);
    snap.used[k] = equipResUsed(k);
  }
  for (var s in inv.equipped) snap.eq[s] = inv.equipped[s];
  snap.bag = inv.bag.slice();
  return snap;
}

/** 整次回滚：穿戴、背包、选中项逐格还原（数组长度不变，只覆盖内容） */
function equipGuardAbort(snap){
  var inv = gameState.inventory;
  for (var s in snap.eq) inv.equipped[s] = snap.eq[s];
  for (var i = 0; i < snap.bag.length && i < inv.bag.length; i++) inv.bag[i] = snap.bag[i];
  inv.selected = snap.selected;
  invSigCache = '';
  invShellSig = '';
}

/**
 * 校验并提交。返回 true = 通过（已裁资源 + 刷闲置），false = 已回滚并提示。
 * verb 只影响提示措辞（卸装 / 换装）。
 */
function equipGuardCommit(snap, verb){
  if (!snap) return true;
  var i, k, cap;
  var bad = [];

  for (i = 0; i < EQUIP_RES_KEYS.length; i++){
    k = EQUIP_RES_KEYS[i];
    cap = equipResCap(k);
    /* 只检查「本次操作确实降低了上限」的资源 */
    if (!(cap < snap.caps[k] - 1e-9)) continue;
    var need = snap.used[k] - cap;
    if (need > 0) bad.push({ k: k, cap: cap, need: need });
  }

  if (bad.length){
    equipGuardAbort(snap);
    var parts = [];
    for (i = 0; i < bad.length; i++){
      var b = bad[i];
      parts.push(equipResName(b.k) + '上限降到 ' + fmt(Math.max(0, Math.floor(b.cap))) +
                 '，请先回收 ' + Math.ceil(b.need) + ' 点' + equipResName(b.k));
    }
    toast((verb || '换装') + '后会超上限：' + parts.join('；'));
    updateUI();
    return false;
  }

  /* 通过：当前资源裁到新上限以内，再按现有口径刷闲置 */
  var locked = equipCapLocked();
  if (!locked){
    for (i = 0; i < EQUIP_RES_KEYS.length; i++){
      k = EQUIP_RES_KEYS[i];
      cap = equipResCap(k);
      var st = gameState[k];
      if (st && isFinite(cap) && st.current > cap) st.current = cap;
      equipResRefresh(k);
    }
  }
  return true;
}

/** 主循环 / 读档兜底：任何时候当前资源都不该超过有效上限（⑨ 挑战期间跳过） */
function clampResourcesToCaps(){
  if (equipCapLocked()) return;
  for (var i = 0; i < EQUIP_RES_KEYS.length; i++){
    var k = EQUIP_RES_KEYS[i];
    var cap = equipResCap(k);
    var st = gameState[k];
    if (!st || !isFinite(cap)) continue;
    if (st.current > cap) st.current = cap;
    equipResRefresh(k);
  }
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

  /* 先按「换完之后的整套装备」预判上限 */
  var guard = equipGuardBegin();
  var old = inv.equipped[slot];
  inv.equipped[slot] = item;
  inv.bag[index] = old || null;
  if (!equipGuardCommit(guard, '换装')) return;   // 已回滚，装备与分配原样不动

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

  var guard = equipGuardBegin();
  inv.bag[idx] = item;
  inv.equipped[slot] = null;
  if (!equipGuardCommit(guard, '卸装')) return;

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

/**
 * 背包内同名装备批量合并（一键全部合并 / 隙间自动合装共用，v0.26.0 审计 P0-02）。
 * 先按等级确定最终主件（同级保留前格）、其余为材料，再校验材料锁定：
 *   · 锁定装备永不作为材料被消耗；
 *   · 锁定主件也绝不会被交换到材料位置后吃掉。
 * silentMaxGuard=true 时保留自动路径「主件已 Lv.100 则不再往下合」的旧行为。
 */
function mergeBagSameIdPass(silentMaxGuard){
  var inv = gameState.inventory;
  var merged = 0;
  for (var a = 0; a < bagSize(); a++){
    var main = inv.bag[a];
    if (!main || isStone(main)) continue;
    for (var b = a + 1; b < bagSize(); b++){
      var sub = inv.bag[b];
      if (!sub || isStone(sub) || sub.id !== main.id) continue;
      if (silentMaxGuard && (main.level | 0) >= EQUIP_MAX_LEVEL) break;
      /* ① 先确定最终主件与材料：等级高者为主件，同级保留当前前格 */
      var keeper, material, keeperAtB;
      if ((sub.level | 0) > (main.level | 0)){ keeper = sub; material = main; keeperAtB = true; }
      else { keeper = main; material = sub; keeperAtB = false; }
      /* ② 材料锁定：这一对不合并，锁定件留在原格；锁定装备永不进入材料位 */
      if (material.locked) continue;
      mergeLevels(keeper, material);
      if (keeperAtB){ inv.bag[a] = keeper; inv.bag[b] = null; }
      else { inv.bag[b] = null; }
      main = keeper;
      merged++;
    }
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

  /* 2) 背包内同名 -> 最高级那件（锁定判定与自动路径共用） */
  merged += mergeBagSameIdPass(false);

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

/* =========================================================
   垃圾桶（v0.20.4）—— 原版 NGU 的「拖进去就没了」
   三个入口共用 trashItem()：拖入 / 选中后点垃圾桶 / Ctrl+点击物品。
   锁定拦截、已穿戴拦截、高价值二次确认全部在这一条路上。
   ========================================================= */
var TRASH_CONFIRM_LEVEL = 10;    // Lv.10 及以上需要二次确认
var TRASH_STONE_CONFIRM_TIER = 4; // Ⅳ 阶及以上灵石需要二次确认
var pendingTrash = null;

/** 物品指纹：确认弹窗期间物品被合并 / 换位 / 强化过就作废 */
function trashSigOf(item){
  if (!item) return '';
  if (isStone(item)) return 'S' + stoneKey(item) + 'x' + stoneCount(item);
  return item.id + '@' + (item.level | 0) + '+' + itemBoostP(item) + '/' + itemBoostT(item);
}

/** 高价值判定：高等级 / 稀有散件 / 小店饰品 / 已毕业 都要再问一次 */
function trashNeedsConfirm(item){
  if (!item) return false;
  if (isStone(item)) return stoneTierDef(item.tier).tier >= TRASH_STONE_CONFIRM_TIER;
  if (item.unique) return true;
  var def = ITEM_MAP[item.id];
  if (def && /^misc\d?$/.test(def.setKey || '')) return true;   // 幻想乡奇物志：稀有散件
  if (def && def.setKey === 'sellout') return true;             // 圈钱小店饰品（红色之心等）
  if (graduated(item)) return true;
  return (item.level | 0) >= TRASH_CONFIRM_LEVEL;
}

/** 真正抹掉 + 战报一行 */
function destroyItemAt(where, key){
  var inv = gameState.inventory;
  var item = where === 'bag' ? inv.bag[key] : inv.equipped[key];
  if (!item) return null;

  var label = itemLabel(item) +
    (isStone(item) ? ' ×' + stoneCount(item) : (' Lv.' + (item.level | 0)));

  if (where === 'bag') inv.bag[key] = null;
  else inv.equipped[key] = null;

  inv.selected = null;
  pushLog('已销毁「' + label + '」', 'warn');
  /* v0.25.0：成就奖杯「断舍离巫女」计数 */
  if (gameState.stats) gameState.stats.trashUsed = Math.min(9007199254740991, Math.max(0, intOf(gameState.stats.trashUsed)) + 1);
  if (typeof markAchFlag === 'function') markAchFlag('trashedItem');
  return label;
}

/** 部位中文名（确认弹窗用） */
function trashSlotName(slot){
  var base = slotBase(slot);
  for (var i = 0; i < EQUIP_SLOTS.length; i++) if (EQUIP_SLOTS[i].id === base) return EQUIP_SLOTS[i].name;
  return base;
}

function showTrashConfirm(item){
  var body = E('trash-confirm-body');
  if (body){
    var rows = '<div class="off-row"><span>物品</span><b>' + itemLabel(item) + '</b></div>';
    if (isStone(item)){
      rows += '<div class="off-row"><span>灵石</span><b>' + stoneLabel(item) + ' ×' + stoneCount(item) + '</b></div>';
    } else {
      rows += '<div class="off-row"><span>等级</span><b>Lv.' + (item.level | 0) + '</b></div>';
      if (itemBoostP(item) || itemBoostT(item)){
        rows += '<div class="off-row"><span>强化</span><b>+' + itemBoostP(item) + ' 力 · +' + itemBoostT(item) + ' 韧</b></div>';
      }
      if (ITEM_MAP[item.id]) rows += '<div class="off-row"><span>部位</span><b>' + trashSlotName(ITEM_MAP[item.id].slot) + '</b></div>';
    }
    rows += '<div class="off-note">销毁不可恢复。心疼的话先点右侧「锁定」把它保护起来。</div>';
    body.innerHTML = rows;
  }
  var mask = E('trash-confirm');
  if (mask) mask.hidden = false;
}

/** 唯一入口：拖入 / 点击 / Ctrl+点击 都走这里 */
function trashItem(where, key){
  var inv = gameState.inventory;
  var item = where === 'bag' ? inv.bag[key] : inv.equipped[key];
  if (!item) return false;

  if (where !== 'bag'){ toast('已穿戴的装备不能直接销毁，先卸下到背包'); return false; }
  if (item.locked){ toast('已锁定物品无法丢弃'); return false; }

  if (trashNeedsConfirm(item)){
    pendingTrash = { where: where, key: key, sig: trashSigOf(item) };
    showTrashConfirm(item);
    return true;
  }

  var label = destroyItemAt(where, key);
  if (!label) return false;
  toast('已销毁「' + label + '」');
  invSigCache = '';
  updateUI();
  saveGame(true);
  return true;
}

function confirmTrash(){
  var p = pendingTrash;
  pendingTrash = null;
  var mask = E('trash-confirm');
  if (mask) mask.hidden = true;
  if (!p) return;

  var inv = gameState.inventory;
  var item = p.where === 'bag' ? inv.bag[p.key] : inv.equipped[p.key];
  if (!item || trashSigOf(item) !== p.sig){ toast('物品已经变了，销毁已取消'); return; }
  if (item.locked){ toast('已锁定物品无法丢弃'); return; }

  var label = destroyItemAt(p.where, p.key);
  if (!label) return;
  toast('已销毁「' + label + '」');
  invSigCache = '';
  updateUI();
  saveGame(true);
}

function cancelTrash(){
  pendingTrash = null;
  var mask = E('trash-confirm');
  if (mask) mask.hidden = true;
}

/** 选中物品 → 垃圾桶 */
function trashSelected(){
  var sel = gameState.inventory.selected;
  if (!sel){ toast('先在背包里选中一件物品，再点垃圾桶'); return; }
  trashItem(sel.where, sel.key);
}

/** 垃圾桶的拖放 / 点击 / 键盘绑定 */
function bindTrashZone(){
  var zone = E('trash-zone');
  if (!zone) return;

  zone.addEventListener('dragover', function(ev){
    if (!dragSrc) return;
    ev.preventDefault();
    if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
    zone.classList.add('hot');
  });

  zone.addEventListener('dragleave', function(ev){
    if (ev.relatedTarget && zone.contains(ev.relatedTarget)) return;
    zone.classList.remove('hot');
  });

  zone.addEventListener('drop', function(ev){
    ev.preventDefault();
    zone.classList.remove('hot');
    var src = dragSrc;
    endDrag();
    if (src) trashItem(src.where, src.key);
    else trashSelected();
  });

  zone.addEventListener('click', function(){ trashSelected(); });

  zone.addEventListener('keydown', function(ev){
    if (ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); trashSelected(); }
  });

  /* 工具条里的紧凑入口（手机端不用滚到底就能丢） */
  var mini = E('btn-trash-mini');
  if (mini) mini.addEventListener('click', function(ev){ ev.stopPropagation(); trashSelected(); });
}

/** 泰坦冷却实际值（受时间褶皱减免） */
function titanCooldownEff(def){
  if (!def) return 0;
  /* v0.25.0：邪恶奇迹「泰坦闹钟加速器」每级全部泰坦刷新冷却 -2% */
  var ewCd = (typeof evilWishTitanCdPct === 'function') ? evilWishTitanCdPct() : 0;
  var ewMul = Math.max(0.2, 1 - ewCd / 100);
  /* v0.26.0：能力卡「食龙大蜈蚣的矿镐」每级 -2%（本卡系数保底 50%，与既有减免相乘） */
  var cardCd = (typeof marketCardTitanCdMul === 'function') ? marketCardTitanCdMul() : 1;
  if (!(cardCd > 0) || !isFinite(cardCd)) cardCd = 1;
  return def.cooldown * (1 - nguMagicEffects().cdPct / 100) * (1 - challengeBonus().titanCdPct / 100) * ewMul * cardCd;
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
  /* v0.26.0：食龙大蜈蚣的矿镐 · 灵石强化效率 +15%/级（加算进灵石增益百分点；无装挑战下卡牌失效） */
  var cardPct = (typeof marketCardStonePct === 'function') ? marketCardStonePct() : 0;
  return 1 + (nguMagicEffects().boostPct + cardPct) / 100;
}

function stoneValue(st){
  if (!st) return 0;
  return Math.floor(stoneTierDef(st.tier).base * boostGainMul());
}

/**
 * v0.22.1：装备所属区域的「装备阶位」（1~12），决定高阶灵石的百分比保底档位。
 * v0.23.0：阶位随 BOOST_TIERS 延到 14 —— 31 图 sanzu / evil_misc1（zone 31）→ 12，32 图 primate / evil_misc1（zone 32）→ 13，33 图 saki → 14；
 *          新套装沿用同一兜底链，无需改逻辑（smoke test：同阶每颗 1.5% 上限 = 67 颗灌满）。
 * 取值优先级：
 *   ① 装备自带 zone（misc 散件）且该图有 stoneTier → 用它；
 *   ② 装备所属套装的 zone（普通套装件没有自己的 zone，靠 setKey → EQUIP_SETS[..].zone）→ 该图 stoneTier；
 *   ③ 同 setKey 的泰坦图（z.titan === true）的 stoneTier（如 okina / raiko / hecatia）；
 *   ④ 都找不到（商店装等）→ 1。
 */
function equipTierOf(item){
  var def = item && ITEM_MAP[item.id];
  if (!def) return 1;
  var z = null;
  var i;
  if (def.zone != null){
    z = ZONES[def.zone];
    if (z && z.stoneTier) return z.stoneTier;
  }
  var set = def.setKey ? EQUIP_SETS[def.setKey] : null;
  if (set && set.zone != null){
    z = ZONES[set.zone];
    if (z && z.stoneTier) return z.stoneTier;
  }
  if (def.setKey){
    for (i = 0; i < ZONES.length; i++){
      z = ZONES[i];
      if (z && z.titan === true && z.setKey === def.setKey && z.stoneTier) return z.stoneTier;
    }
  }
  return 1;
}

/**
 * v0.22.1：单颗灵石对某件装备的实际增益。
 * 固定值保底 flat = stoneValue(stone)；满足门槛（灵石 Tier ≥ Ⅵ 或目标方向上限 ≥ 1e7）时，
 * 取「上限 × 阶差百分比 × 灵石共鸣倍率」与固定值中的较大者：
 *   高 ≥4 阶封顶 25%｜高 3 阶 23.4375%｜高 2 阶 9.375%｜高 1 阶 3.75%｜同阶 1.5%｜低 1 阶 0.25%｜低 ≥2 阶 = 纯固定值。
 */
function stoneGainFor(item, stone){
  if (!stone) return 0;
  var flat = stoneValue(stone);
  var tier = stoneTierDef(stone.tier).tier;
  var cap = boostCapOf(item);
  var maxBoost = (stone.type === 'tough') ? cap.toughness : cap.power;
  if (!(tier >= 6 || maxBoost >= 1e7)) return flat;
  var diff = tier - equipTierOf(item);
  var pct;
  if (diff >= 0) pct = Math.min(0.25, 0.015 * Math.pow(2.5, diff));
  else if (diff === -1) pct = 0.0025;
  else pct = 0;
  if (!(pct > 0)) return flat;
  return Math.max(flat, Math.floor(maxBoost * pct * boostGainMul()));
}

function stoneLabel(st){
  if (!st) return '';
  /* v0.21.3：阶位表补到 Ⅺ；v0.22.0：补到 Ⅻ；v0.23.0：补到 ⅩⅣ；v0.26.0：补到 ⅩⅥ */
  var roman = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ', 'ⅩⅢ', 'ⅩⅣ', 'ⅩⅤ', 'ⅩⅥ'][stoneTierDef(st.tier).tier] || '?';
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

function itemBoostP(item){
  var v = Number(item && item.boostPower);
  return (isFinite(v) && v > 0) ? Math.floor(v) : 0;
}

function itemBoostT(item){
  var v = Number(item && item.boostToughness);
  return (isFinite(v) && v > 0) ? Math.floor(v) : 0;
}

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

/**
 * v0.20.13：把整堆灵石一次灌进一件装备，直到该方向满上限。
 * 只扣「刚好用得掉」的颗数，多余的留在原格；已满上限时一颗都不扣。
 * 返回 { used, gain, full, miss, left, capped }；不能注入（不是装备 / 空堆）返回 null。
 */
function injectStoneBulk(item, stone){
  if (!item || isStone(item) || !stone) return null;
  if (!ITEM_MAP[item.id]) return null;
  var left = stoneCount(stone);
  if (left < 1) return null;

  var cap = boostCapOf(item);
  var isT = (stone.type === 'tough');
  var capV = isT ? cap.toughness : cap.power;
  var cur = isT ? itemBoostT(item) : itemBoostP(item);
  var remaining = Math.max(0, capV - cur);

  /* 已经满上限：拦截，不消耗任何一颗 */
  if (remaining <= 0) return { used:0, gain:0, full:true, miss:0, need:0, per:0, left:left, capped:true };

  /* v0.22.1：高阶灵石按目标装备上限给百分比保底（低阶 / 前期装备与固定值完全一致） */
  var per = stoneGainFor(item, stone);
  if (!(per > 0)) return null;

  var need = Math.ceil(remaining / per);
  if (need > 1 && (need - 1) * per >= remaining) need -= 1;   // 大数下防浮点误差多算一颗
  var used = Math.min(left, need);
  var gain = Math.min(remaining, used * per);
  if (!(gain > 0)) return null;

  /* 高强装备上低阶灵石的增量可能小于当前数量级的浮点可表示精度：
     先写回并比较实际差值，毫无增长就保留材料、不扣颗数（v0.26.0 审计 P1-10）。 */
  var nextVal = Math.min(capV, cur + gain);
  var actualGain = nextVal - cur;
  if (!(actualGain > 0)) return null;

  if (isT) item.boostToughness = nextVal;
  else item.boostPower = nextVal;
  stone.count = left - used;

  return {
    used: used,
    gain: actualGain,
    full: nextVal >= capV,
    miss: Math.max(0, capV - nextVal),
    need: need,
    per: per,
    left: stoneCount(stone),
    capped: false
  };
}

/** 批量注入的战报文案 */
function injectStoneMsg(item, stone, res, where){
  var isT = (stone.type === 'tough');
  return '已向「' + itemLabel(item) + '」' + (where || '') + '注入 ' + res.used + ' 颗 ' + stoneLabel(stone) +
         '（+' + res.gain + ' ' + (isT ? '韧性' : '力量') +
         (res.full ? '，已达上限）' : ('，还差 ' + res.miss + ' 点）')) +
         (res.left > 0 ? ('　剩 ' + res.left + ' 颗') : '');
}

/** 自动：把整堆灌进第一件还没满的已穿戴装备 */
function autoInjectStoneBulk(stone){
  var eq = gameState.inventory.equipped;
  for (var slot in eq){
    var it = eq[slot];
    if (!it) continue;
    var res = injectStoneBulk(it, stone);
    if (res && !res.capped && res.used > 0) return { item: it, res: res };
  }
  return null;
}

/** 把一颗灵石注入装备；返回是否成功 */
/** 注入 1 颗灵石；成功则 stone.count -= 1（掉落自动注入等旧调用仍在用） */
function injectStone(item, stone){
  if (!item || isStone(item) || !stone) return false;
  var def = ITEM_MAP[item.id];
  if (!def) return false;
  if (stoneCount(stone) < 1) return false;

  var cap = boostCapOf(item);
  var gain = stoneGainFor(item, stone);   // v0.22.1：与批量注入同口径（高阶灵石含百分比保底）
  if (gain <= 0) return false;

  if (stone.type === 'tough'){
    var oldT = itemBoostT(item);
    if (oldT >= cap.toughness) return false;
    var nextT = Math.min(cap.toughness, oldT + gain);
    /* 写回后数值没有任何可表示增长：视为注入失败，保留这颗灵石（v0.26.0 审计 P1-10） */
    if (!(nextT > oldT)) return false;
    item.boostToughness = nextT;
  } else {
    var oldP = itemBoostP(item);
    if (oldP >= cap.power) return false;
    var nextP = Math.min(cap.power, oldP + gain);
    if (!(nextP > oldP)) return false;
    item.boostPower = nextP;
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
  var blocked = {};   // 当前无法注入的灵石堆下标：跳过它继续扫描下一堆，直到全部扫完

  while (guard++ < 20000){
    /* 取第一堆还有存货且尚未被判定为无法注入的灵石 */
    var si = -1;
    for (var i = 0; i < bagSize(); i++){
      if (isStone(inv.bag[i]) && stoneCount(inv.bag[i]) > 0 && !blocked[i]){ si = i; break; }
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

    if (!done){ blocked[si] = true; continue; }   /* 这一堆无可用目标：跳过，继续尝试后面的灵石堆 */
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

  /* v0.20.13：整堆灌到这件装备该方向的上限 */
  var bulk = injectStoneBulk(target, stone);
  if (!bulk){
    toast('「' + itemLabel(target) + '」无法注入「' + stoneLabel(stone) + '」');
    return;
  }
  if (bulk.capped){
    toast('「' + itemLabel(target) + '」的' + (stone.type === 'tough' ? '韧性' : '力量') + '已达强化上限，灵石没有消耗');
    return;
  }

  var left = bulk.left;
  if (left <= 0) inv.bag[inv.selected.key] = null;
  inv.selected = left > 0 ? { where:'bag', key:inv.selected.key } : null;
  invSigCache = '';
  hideTooltip();
  toast(injectStoneMsg(target, stone, bulk, '（' + slotName + '）'));
  updateUI();
}

/** 自动注入到身上未满的装备（触屏快捷按钮） */
function injectSelectedStoneAuto(){
  var inv = gameState.inventory;
  var stone = currentSelectedStone();
  if (!stone){ toast('请先在背包里点选强化石'); return; }

  var hit = autoInjectStoneBulk(stone);
  if (!hit){
    toast('身上没有可强化的未满装备，可试试「一键注入灵石」顺延到背包');
    return;
  }

  var left = stoneCount(stone);
  if (left <= 0) inv.bag[inv.selected.key] = null;
  inv.selected = left > 0 ? { where:'bag', key:inv.selected.key } : null;
  invSigCache = '';
  hideTooltip();
  toast(injectStoneMsg(hit.item, stone, hit.res, '（已穿戴）'));
  updateUI();
}

/** 掉落一颗灵石（独立掉率，不挤占装备） */
function dropStone(tier){
  var stone = stoneNew(Math.random() < 0.5 ? 'power' : 'tough', tier);
  var label = stoneLabel(stone);
  var val = stoneValue(stone);

  var dest = addStoneStatus(stone);
  if (dest === 'overflow'){
    pushAdvLog('背包已满，强化石「' + label + '」已移入溢出暂存区（' + overflowList().length + '/' + OVERFLOW_MAX + '）', 'warn');
  } else if (dest !== 'salvaged'){
    pushAdvLog('获得强化石「' + label + '」（+' + val + '）', 'good');
  }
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

function applyFruitReward(def, t){
  var s = fruitScale(t);

  if (def.type === 'energy'){
    gameState.energy.cap += Math.floor(15 * s);
  } else if (def.type === 'exp'){
    addExp(Math.floor(8 * s * expGainMul()));
  } else if (def.type === 'body'){
    var v = Math.floor(6 * s);
    gameState.adventure.base.power += v;
    gameState.adventure.base.toughness += v;
  } else if (def.type === 'blood'){
    var b = Math.floor(300 * s * bloodYieldRaw());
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

/* ---------- 左栏泰坦状态 ---------- */
/** v0.23.0：index.html 静态只写到 titan-status-10；TITANS 里多出来的泰坦（11 号骊驹早鬼）在这里动态补一行 */
function ensureTitanStatusNodes(){
  for (var i = 1; i <= TITANS.length; i++){
    if (E('titan-status-' + i)) continue;
    var anchor = null;
    for (var j = i - 1; j >= 1; j--){
      anchor = E('titan-status-' + j);
      if (anchor) break;
    }
    if (!anchor || !anchor.parentNode) return;
    var div = document.createElement('div');
    div.className = 'titan-status';
    div.id = 'titan-status-' + i;
    div.textContent = i + '号泰坦 · 未解锁';
    anchor.parentNode.appendChild(div);
  }
}

function updateTitanStatus(){
  ensureTitanStatusNodes();
  var labels = TITAN_SHORT;
  var readyText = {
    marisa: '魔理沙：上门借东西了！',
    yuyuko: '幽幽子：茶会开始了！',
    eternity: '辉夜 / 妹红：今晚谁也别想睡！',
    suwako: '诹访子：祭坛已经摆好了！',
    koishi: '恋恋：你的意识，我收下了～',
    nue: '鵺：正体不明，先打为敬！',
    mamizou: '猯藏：变个身再打！',
    raiko: '雷鼓：四拍开场，跟不跟得上是你的事！',
    hecatia: '赫卡提亚：Welcome Hell，来都来了！',
    okina: '隐岐奈：后户之门已开，来试试四季的终极舞台吧！',
    saki: '早鬼：劲牙组演武开场，马蹄声就是发令枪！'
  };

  for (var i = 0; i < TITANS.length; i++){
    var def = TITANS[i];
    var node = E('titan-status-' + (i + 1));
    if (!node) continue;
    /* 新泰坦漏配简称时回退到编号 + def.name，绝不把 undefined 拼进文案 */
    var tShort = labels[def.id] || ((i + 1) + '号·' + def.name);

    var unlocked = zoneUnlocked(def.zone);
    if (!unlocked){
      node.className = 'titan-status locked';
      setText(node, tShort + ' · 未解锁（' + zoneLockedText(ZONES[def.zone]) + '）');
      continue;
    }

    var st = titanState(def);
    var nextForm = titanForm(def);
    var formTag = nextForm ? ('（下一个：' + nextForm.name + ' · ' + nextForm.kind + '）') : '';
    /* v0.20.14：还没攒够手动击杀时，直接在状态行尾报进度；够了就不显示，不占地方 */
    var autoNeed = titanAutoKillsOf(def);
    var killTag = (st.kills | 0) >= autoNeed ? '' : (' · 自动退治 ' + (st.kills | 0) + '/' + autoNeed + ' 杀');
    if (st.cooldown > 0){
      node.className = 'titan-status cooling';
      setText(node, tShort + ' 冷却：' + mmss(st.cooldown) + formTag + killTag);
    } else {
      node.className = 'titan-status ready';
      setText(node, (nextForm ? (tShort + '：' + nextForm.name + ' 等着你 · ' + nextForm.kind)
                              : (readyText[def.id] || (def.name + ' 已现身'))) + killTag);
    }
  }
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
  mergeBagSameIdPass(true);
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

  /* v0.20.11：泰坦快捷区与地图抽屉都只建一次，之后只改文字与 class */
  buildTitanQuick();
  buildZoneDrawer();
  bindTitanAutoExtra();
}

/** v0.23.0：index.html 静态只写到 auto-kill-wrap10 / adv-autokill10；
     TITANS 里第 11 个及以后的泰坦勾选框在这里动态创建（追在最后一个静态勾选框后面） */
function ensureTitanAutoWrap(n, labelText){
  var wrap = E('auto-kill-wrap' + n);
  if (wrap) return wrap;
  var anchor = E('auto-kill-wrap10') || E('auto-kill-wrap9') || E('auto-kill-wrap7') || E('auto-kill-wrap');
  if (!anchor || !anchor.parentNode) return null;
  wrap = document.createElement('label');
  wrap.className = 'chk';
  wrap.id = 'auto-kill-wrap' + n;
  wrap.hidden = true;
  var box = document.createElement('input');
  box.type = 'checkbox';
  box.id = 'adv-autokill' + n;
  wrap.appendChild(box);
  wrap.appendChild(document.createTextNode(' ' + (labelText || ('自动退治 ' + n + ' 号泰坦'))));
  anchor.parentNode.appendChild(wrap);
  return wrap;
}

/** v0.21.3：8~10 号泰坦的「自动退治」勾选框补绑
    （index.html 已有 auto-kill-wrap8~10，js/main.js 只绑到 7 号；
      门槛判定走各泰坦自身的 autoKills / autoPower / autoTough，见 titanAutoUnlocked）
    v0.23.0：循环上界改为 TITANS.length；第 11 个（骊驹早鬼）的 wrap11 / adv-autokill11 由 ensureTitanAutoWrap 动态补建后再绑 */
function bindTitanAutoExtra(){
  ensureTitanStatusNodes();
  for (var n = 8; n <= TITANS.length; n++){
    if (n > 10){
      var tdef = TITANS[n - 1];
      ensureTitanAutoWrap(n, tdef ? ('自动退治' + tdef.name) : '');
    }
    var box = E('adv-autokill' + n);
    if (!box || box.dataset.titanBound) continue;
    box.dataset.titanBound = '1';
    (function(node, idx){
      node.addEventListener('change', function(){
        var def = TITANS[idx - 1];
        if (!def) return;
        titanState(def).autoKill = !!node.checked;
        pushAdvLog('自动退治 ' + idx + ' 号泰坦：' + (node.checked ? '开启' : '关闭'), '');
      });
    })(box, n);
  }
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

  /* v0.20.11：泰坦胶囊（实时冷却）、地图抽屉（当前/解锁/图鉴）与掉率简览 */
  updateTitanQuick();
  updateZoneDrawer();
  var dropChip = E('adv-drop-short');
  if (dropChip){
    if (zone.safe) setText(dropChip, '安全区');
    else if (zone.titan) setText(dropChip, '泰坦掉落 ' + (zone.dropRate * 100).toFixed(0) + '%');
    else setText(dropChip, '掉率 ' + (dropChanceOf(zone.id) * 100).toFixed(2) + '%');
  }

  /* 掉落率一行：本图基础 × 总倍率 = 实际（泰坦图走独立掉率） */
  var dropLine = E('adv-drop-line');
  if (dropLine){
    if (zone.safe || !zone.setKey){
      setText(dropLine, '安全区不掉装备');
    } else if (zone.titan){
      setText(dropLine, '泰坦专属掉落 ' + (zone.dropRate * 100).toFixed(0) + '%（走独立的泰坦掉率，不吃普通掉落倍率）');
    } else {
      var dTotal = dropTotalMul();
      var dBase = zone.dropRate * 100;
      var dReal = dropChanceOf(zone.id) * 100;
      setText(dropLine,
        '装备掉落：基础 ' + dBase.toFixed(2) + '% × 总倍率 ×' + fmtMult(dTotal) +
        '（+' + fmtRate((dTotal - 1) * 100) + '%） → 实际 ' + dReal.toFixed(2) + '%');
    }
  }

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

  /* 6 号泰坦（封兽鵺） */
  var wrap6 = E('auto-kill-wrap6');
  if (wrap6 && TITANS[5]){
    var t6 = TITANS[5];
    wrap6.hidden = !(zoneUnlocked(t6.zone) && titanAutoUnlocked(t6));
    var box6 = E('adv-autokill6');
    if (box6 && box6.checked !== !!titanState(t6).autoKill) box6.checked = !!titanState(t6).autoKill;
  }

  /* 7 号泰坦（二岩猯藏） */
  var wrap7 = E('auto-kill-wrap7');
  if (wrap7 && TITANS[6]){
    var t7 = TITANS[6];
    wrap7.hidden = !(zoneUnlocked(t7.zone) && titanAutoUnlocked(t7));
    var box7 = E('adv-autokill7');
    if (box7 && box7.checked !== !!titanState(t7).autoKill) box7.checked = !!titanState(t7).autoKill;
  }

  /* 8 号泰坦（堀川雷鼓） */
  var wrap8 = E('auto-kill-wrap8');
  if (wrap8 && TITANS[7]){
    var t8 = TITANS[7];
    wrap8.hidden = !(zoneUnlocked(t8.zone) && titanAutoUnlocked(t8));
    var box8 = E('adv-autokill8');
    if (box8 && box8.checked !== !!titanState(t8).autoKill) box8.checked = !!titanState(t8).autoKill;
  }

  /* 9 号泰坦（赫卡提亚·拉碧斯拉祖利） */
  var wrap9 = E('auto-kill-wrap9');
  if (wrap9 && TITANS[8]){
    var t9 = TITANS[8];
    wrap9.hidden = !(zoneUnlocked(t9.zone) && titanAutoUnlocked(t9));
    var box9 = E('adv-autokill9');
    if (box9 && box9.checked !== !!titanState(t9).autoKill) box9.checked = !!titanState(t9).autoKill;
  }

  /* 10 号泰坦（摩多罗隐岐奈） */
  var wrap10 = E('auto-kill-wrap10');
  if (wrap10 && TITANS[9]){
    var t10 = TITANS[9];
    wrap10.hidden = !(zoneUnlocked(t10.zone) && titanAutoUnlocked(t10));
    var box10 = E('adv-autokill10');
    if (box10 && box10.checked !== !!titanState(t10).autoKill) box10.checked = !!titanState(t10).autoKill;
  }

  /* 11 号及以后的泰坦（邪恶篇新增）：index.html 没有静态勾选框，由 bindTitanAutoExtra 动态补建并绑定；
     按 TITANS.length 统一同步显示与勾选，避免只刷新到第 11 位（v0.26.0 审计 P1-08） */
  for (var tiAuto = 10; tiAuto < TITANS.length; tiAuto++){
    var nAuto = tiAuto + 1;
    var wrapAuto = E('auto-kill-wrap' + nAuto);
    if (!wrapAuto && E('auto-kill-wrap10')){ bindTitanAutoExtra(); wrapAuto = E('auto-kill-wrap' + nAuto); }
    if (!wrapAuto) continue;
    var tAuto = TITANS[tiAuto];
    wrapAuto.hidden = !(zoneUnlocked(tAuto.zone) && titanAutoUnlocked(tAuto));
    var boxAuto = E('adv-autokill' + nAuto);
    if (boxAuto && boxAuto.checked !== !!titanState(tAuto).autoKill) boxAuto.checked = !!titanState(tAuto).autoKill;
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
    var locked = !!(sk.unlockStage && unlockBestStage() < sk.unlockStage);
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

/**
 * 装备词条统一展示映射（悬浮提示 tooltipHtml 与触屏详情 renderItemDetail 共用，v0.26.0 审计 P2-14）。
 * 每个在 equipBonus() 实际生效的 gb 字段都必须在这里有一行；
 * dlabel 仅用于保留触屏详情里既有的少量措辞差异。
 */
var EQUIP_AFFIX_DEFS = [
  { k:'mainAtkPct', label:'主线攻击' },
  { k:'mainDefPct', label:'主线防御' },
  { k:'capPct', label:'灵力上限' },
  { k:'powerPct', label:'灵力效率' },
  { k:'barsPct', label:'灵力恢复' },
  { k:'magicCapPct', label:'魔力上限' },
  { k:'magicPowerPct', label:'魔力效率' },
  { k:'bossAtkPct', label:'Boss 攻击' },
  { k:'bossDefPct', label:'Boss 防御' },
  { k:'dropPct', label:'掉落率' },
  { k:'nguSpeedPct', label:'NGU 速度' },
  { k:'expPct', label:'EXP 获取' },
  { k:'bloodPct', label:'红雾产出' },
  { k:'hpRegenPct', label:'冒险生命回复' },
  { k:'sakuraSeedPct', label:'西行妖种子' },
  { k:'moneyPct', label:'赛钱倍率' },
  { k:'watchPct', label:'怀表流速' },
  { k:'faithCapPct', label:'信仰上限' },
  { k:'faithPowerPct', label:'信仰效率' },
  { k:'faithBarsPct', label:'信仰恢复' },
  { k:'wishPct', label:'奇迹速度' },
  { k:'hackPct', label:'微调速度' },
  { k:'diggerPct', label:'寻宝队效率' },
  { k:'tsukuSpeedPct', label:'付丧灵气生长', dlabel:'付丧成长' },
  { k:'tsukuBankPct', label:'付丧入库' },
  { k:'macGrowPct', label:'小神灵成长' },
  { k:'allCapPct', label:'全资源上限' },
  { k:'qpPct', label:'QP 获取' },
  { k:'questDropPct', label:'委托掉落', dlabel:'委托进度' },
  { k:'cardSpeedPct', label:'四季卡牌产速' },
  { k:'cardDustPct', label:'四季魔尘' },
  { k:'evilNguPct', label:'邪恶 NGU 速度' },
  { k:'hpMaxPct', label:'血量上限', dlabel:'冒险生命上限' },
  { k:'advPowerPct', label:'冒险力量' },
  { k:'advToughPct', label:'冒险韧性' },
  { k:'macPct', label:'小神灵掉率' },
  { k:'mcPct', label:'黑市 MC 产速' },
  { k:'allAtkPct', label:'全攻防' },
  { k:'cookCpPct', label:'夜雀食堂 CP' }
];

/** 按统一词条表生成「名称 +X.X%」列表；gk = 1 + 等级 × 1% */
function equipAffixParts(g, gk, detailStyle){
  var parts = [];
  if (!g) return parts;
  for (var i = 0; i < EQUIP_AFFIX_DEFS.length; i++){
    var d = EQUIP_AFFIX_DEFS[i];
    var v = g[d.k];
    if (!v) continue;
    var label = (detailStyle && d.dlabel) ? d.dlabel : d.label;
    parts.push(label + ' +' + (v * gk).toFixed(1) + '%');
  }
  return parts;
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
  /* 图鉴只影响"未满"角标：用版本号代替整表拼接（原来每 tick 遍历全图鉴 75~100 条） */
  s += '|col:' + collectionVer;
  return s;
}

/** 图鉴版本号：图鉴写入处自增，itemSig 用它判断是否需要重绘 */
var collectionVer = 0;

var invSigCache = '';

/* ---------------------------------------------------------
   物品栏交互：拖拽 / 双击 / 悬停浮窗
   --------------------------------------------------------- */
var dragSrc = null;

/* 拖拽进行中：主循环 / 自动战斗掉落引起的重绘一律延后，
   否则被拖动的那一格会被 innerHTML 改写，浏览器直接取消这次拖拽 */
var dragActive = false;

var dragOverCell = null;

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

  /* 灵石：空背包格（整堆搬家）/ 另一堆灵石（同类合并 · 异类交换）/ 任意装备（强化） */
  if (isStone(a)){
    if (src.where !== 'bag') return false;      // 石头不会被穿在身上，兜底
    var tgt = itemAt(dst);
    if (!tgt) return dst.where === 'bag';       // 空装备槽仍然不收石头
    return true;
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
function handleItemDrop(src, dst, tapMove){
  if (!canDropAt(src, dst)) return false;

  var inv = gameState.inventory;
  var a = itemAt(src);
  var b = itemAt(dst);

  /* 灵石：空格搬家 / 同类合并 / 异类交换 / 装备强化 */
  if (isStone(a)){
    if (src.where !== 'bag') return false;

    /* ① 空背包格：整堆挪过去 */
    if (!b){
      inv.bag[dst.key] = a;
      inv.bag[src.key] = null;
      inv.selected = null;
      return true;
    }

    /* ② 另一堆灵石：同类型同品阶合并，否则两个格子换位 */
    if (isStone(b)){
      if (stoneKey(a) === stoneKey(b)){
        b.count = stoneCount(a) + stoneCount(b);
        inv.bag[src.key] = null;
        toast('灵石合并：' + stoneLabel(b) + ' ×' + stoneCount(b));
      } else {
        inv.bag[dst.key] = a;
        inv.bag[src.key] = b;
      }
      inv.selected = null;
      return true;
    }

    /* ③ 装备（背包里或已穿戴）：v0.20.13 一次灌到该方向的上限，多余灵石留在原格 */
    var bulk = injectStoneBulk(b, a);
    if (tapMove && dst.where === 'bag' && (!bulk || bulk.capped)){
      inv.bag[dst.key] = a;
      inv.bag[src.key] = b;
      return true;
    }
    if (!bulk){
      toast('「' + itemLabel(b) + '」无法注入「' + stoneLabel(a) + '」');
      return false;
    }
    if (bulk.capped){
      toast('「' + itemLabel(b) + '」的' + (a.type === 'tough' ? '韧性' : '力量') + '已达强化上限，灵石没有消耗');
      return false;
    }
    toast(injectStoneMsg(b, a, bulk, dst.where === 'bag' ? '（背包）' : '（已穿戴）'));
    if (bulk.left <= 0) inv.bag[src.key] = null;
    inv.selected = null;
    return true;
  }

  /* 背包 → 背包 */
  if (src.where === 'bag' && dst.where === 'bag'){
    if (!b){
      inv.bag[dst.key] = a;
      inv.bag[src.key] = null;
    } else if (b.id === a.id && b.level < EQUIP_MAX_LEVEL && (!tapMove || !a.locked)){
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
    if (!tapMove && worn && worn.id === a.id && worn.level < EQUIP_MAX_LEVEL){
      if (a.locked){ toast('「' + itemLabel(a) + '」已锁定，不能当作材料'); return false; }
      mergeLevels(worn, a);
      inv.bag[src.key] = null;
    } else {
      /* 交换完成后整套装备的上限可能变低：先预判，超限就整次回滚 */
      var g1 = equipGuardBegin();
      inv.equipped[dst.key] = a;
      inv.bag[src.key] = worn || null;
      if (!equipGuardCommit(g1, '换装')) return false;
      trackCollection(a);
    }
    return true;
  }

  /* 装备槽 → 背包 */
  if (src.where === 'equip' && dst.where === 'bag'){
    if (!b){
      var g2 = equipGuardBegin();
      inv.equipped[src.key] = null;
      inv.bag[dst.key] = a;
      if (!equipGuardCommit(g2, '卸装')) return false;
    } else if (b.id === a.id && a.level < EQUIP_MAX_LEVEL){
      if (b.locked){ toast('「' + itemLabel(b) + '」已锁定，不能当作材料'); return false; }
      mergeLevels(a, b);
      inv.bag[dst.key] = null;
    } else {
      if (slotBase(src.key) === 'trinket' && trinketConflictSlot(b.id, src.key)){
        toast('不能同时装备两件相同名称的饰品');
        return false;
      }
      var g3 = equipGuardBegin();
      inv.equipped[src.key] = b;
      inv.bag[dst.key] = a;
      if (!equipGuardCommit(g3, '换装')) return false;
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
  /* 垃圾桶的高亮也一起收掉：拖出去松手时不会留一块红色 */
  var zone = E('trash-zone');
  if (zone) zone.classList.remove('hot');
}

function endDrag(){
  var was = dragActive;
  dragSrc = null;
  dragActive = false;
  clearDragHighlights();
  /* 拖拽期间攒下的变化在这里一次性补上 */
  if (was && typeof invSigCache !== 'undefined'){
    invSigCache = '';
    if (gameState.ui.view === 'inventory') updateInventoryView();
  }
}

function onDragStart(ev){
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell) return;
  var pos = cellPos(cell);
  var item = itemAt(pos);
  if (!item){ ev.preventDefault(); return; }

  dragSrc = pos;
  dragActive = true;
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
    normalizeSelection();
    invSigCache = '';
    updateUI();
  }
}

/** 放置后选中格可能已经空了：清掉悬空的 selected，别让高亮指向空格 */
function normalizeSelection(){
  var s = gameState.inventory.selected;
  if (!s) return;
  if (!itemAt(s)) gameState.inventory.selected = null;
  else if (s.where === 'bag' && (s.key < 0 || s.key >= bagSize())) gameState.inventory.selected = null;
}

/** 点击兜底（触屏 / 不想拖的时候）：先点选中，再点目标格完成移动 · 合并 · 强化 */
function inventoryUsesTap(ev){
  return isTouchUI() || ev.pointerType === 'touch' ||
    !!(ev.sourceCapabilities && ev.sourceCapabilities.firesTouchEvents);
}

function onInventoryClick(ev){
  if (dragActive) return;
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell) return;
  var pos = cellPos(cell);
  if (!pos) return;

  var inv = gameState.inventory;
  var sel = inv.selected;
  var item = itemAt(pos);

  /* Ctrl / ⌘ + 点击 = 直接丢进垃圾桶（v0.20.4，不与任何现有快捷键冲突） */
  if (item && (ev.ctrlKey || ev.metaKey)){
    trashItem(pos.where, pos.key);
    return;
  }

  /* 再点一次同一格：取消选中（给「先点选中」流派留个退出口） */
  if (sel && samePos(sel, pos)){
    inv.selected = null;
    updateUI();
    return;
  }

  /* 触屏背包点选只按目标格执行，失败也不会落入另一条点击动作。 */
  if (sel && sel.where === 'bag' && itemAt(sel) && inventoryUsesTap(ev)){
    ev.stopPropagation();
    if (handleItemDrop(sel, pos, true)){
      inv.selected = null;
      invSigCache = '';
      hideTooltip();
      updateUI();
    }
    return;
  }

  if (sel){
    var held = itemAt(sel);
    /* 灵石认所有目标（空格搬家 / 同类合并 / 异类换位 / 装备强化）；
       装备只认空格，免得点两下看属性就把东西换走了 */
    if (held && canDropAt(sel, pos) && (isStone(held) || !item)){
      if (handleItemDrop(sel, pos)){
        normalizeSelection();
        invSigCache = '';
        updateUI();
        return;
      }
      /* 放不下（比如强化已经满了）：退回到「选中目标」 */
    }
  }

  if (item){
    inv.selected = pos;
    updateUI();
    return;
  }

  if (sel) inv.selected = null;
  if (pos.where === 'equip') toast('该槽位为空');
  updateUI();
}

function onItemDblClick(ev){
  /* 触屏的合成双击不能在点选搬家后再触发一次快捷穿戴。 */
  if (inventoryUsesTap(ev)) return;
  var cell = ev.target.closest('.slot, .bag-cell');
  if (!cell) return;
  var pos = cellPos(cell);
  var item = itemAt(pos);
  if (!item) return;

  if (isStone(item)){
    if (pos.where === 'bag'){
      /* v0.20.13：双击 = 整堆灌进第一件还没满的已穿戴装备 */
      var hitBulk = autoInjectStoneBulk(item);
      if (hitBulk){
        if (stoneCount(item) <= 0) gameState.inventory.bag[pos.key] = null;
        toast(injectStoneMsg(hitBulk.item, item, hitBulk.res, '（已穿戴）'));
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
   QoL：换装预设（Gear Loadouts）
   v0.22.1：初始 3 套；经验商店「额外换装预设」(loadoutSlot) 与
   圈钱小店「预设栏扩充」(loadout_slot_a) 各 +1 套，上限 5 套。
   ========================================================= */

/** 当前已解锁的换装预设栏数量（3 ~ 5） */
function loadoutSlotCount(){
  var n = 3;
  if (typeof shopLevel === 'function') n += Number(shopLevel('loadoutSlot')) || 0;
  if (typeof selloutBought === 'function') n += Number(selloutBought('loadout_slot_a')) || 0;
  return Math.max(1, Math.min(5, n));
}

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
  if (!(idx >= 0 && idx < loadoutSlotCount())) return;
  if (!gameState.inventory.loadouts) gameState.inventory.loadouts = [null, null, null, null, null];
  var eq = gameState.inventory.equipped;
  var snap = { head:null, body:null, weapon:null, trinket:null, trinket2:null, trinket3:null, trinket4:null, trinket5:null };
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
  if (challengeBonus().gearDisabled){ toast('无装挑战中禁用换装预设'); return; }
  if (!(idx >= 0 && idx < loadoutSlotCount())) return;

  var inv = gameState.inventory;
  var snap = inv.loadouts[idx];
  if (!snap){ toast('方案' + (idx + 1) + ' 还没存过，先点旁边的「存」'); return; }
  /* v0.25.0：成就奖杯「一键变装秀」——点了有效的换装预设就算使用（当前已穿着同款也算） */
  if (gameState.stats) gameState.stats.loadoutUsed = Math.max(1, intOf(gameState.stats.loadoutUsed));
  if (typeof markAchFlag === 'function') markAchFlag('usedLoadout');

  var missing = [];
  var changed = 0;
  var trinketIds = trinketSlotIds();

  /* 整套换装：先按全部换完的结果预判上限；任一资源超限就整次回滚，
     绝不会出现「换到一半才发现有一项超了」的半套状态（v0.19.0） */
  var guard = equipGuardBegin();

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

  /* 整套判定：通过才保留这次换装，否则全部还原 */
  if (changed > 0 && !equipGuardCommit(guard, '换装')) return;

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

  /* v0.22.1：固定渲染 5 格；前 loadoutSlotCount() 格可用，其余为禁用锁位 */
  var LOADOUT_DEFAULT_NAMES = ['推图攻防', '刷宝掉率', '挂机速度', '方案 4', '方案 5'];
  var los = gameState.inventory.loadouts || [];
  var names = gameState.inventory.loadoutNames || LOADOUT_DEFAULT_NAMES;
  var slots = loadoutSlotCount();
  var sig = String(slots) + '|';
  for (var s = 0; s < 5; s++) sig += (los[s] ? '1' : '0') + (names[s] || LOADOUT_DEFAULT_NAMES[s]) + '|';
  if (sig === loadoutSig) return;
  loadoutSig = sig;

  var html = '';
  for (var i = 0; i < 5; i++){
    if (i >= slots){
      var lockTip = '在经验商店 / 圈钱小店扩充预设栏';
      html += '<span class="lo-item locked">' +
                '<button class="btn btn-mini btn-lo" disabled title="' + lockTip + '">🔒 预设 ' + (i + 1) + '</button>' +
                '<button class="btn btn-mini btn-lo-rename" disabled title="' + lockTip + '">✎</button>' +
                '<button class="btn btn-mini btn-lo-save" disabled title="' + lockTip + '">存</button>' +
              '</span>';
      continue;
    }
    var has = !!los[i];
    var name = names[i] || LOADOUT_DEFAULT_NAMES[i] || ('方案 ' + (i + 1));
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

/** 装备槽 / 背包格子结构签名：容量或饰品槽变化时重建 */
var invShellSig = '';

function syncInventoryShell(){
  if (dragActive) return;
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
    /* v0.21.3：7 格（4 饰品）用 4 列排成 4+3，比 3 列 3+3+1 好看；5、6 格仍用 3 列 */
    slots.classList.toggle('wide', defs.length > 4 && defs.length % 4 !== 3);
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
    bag.classList.toggle('dense', n > 72);   // 后期大背包：桌面端换 10 列，别把页面拉太长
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
  var drainBtn = E('btn-drain-overflow');
  if (drainBtn) drainBtn.addEventListener('click', drainOverflowClick);

  var slots = E('equip-slots');
  if (slots){
    /* 点击：选中 / 取消 / 当作「放这里」（触屏没有拖拽时的兜底） */
    slots.addEventListener('click', onInventoryClick);
    bindItemContainer(slots);
  }

  var bag = E('bag-grid');
  if (bag){
    bag.addEventListener('click', onInventoryClick);
    bindItemContainer(bag);

    /* 容量条：不动物理布局文件，直接在背包上方插一条提示 */
    if (!E('bag-cap')){
      bag.insertAdjacentHTML('beforebegin', '<div class="bag-cap" id="bag-cap"></div>');
    }
  }

  bindTrashZone();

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
  if (dragActive) return;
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
  add('四季卡速', eq.cardSpeedPct);
  add('四季魔尘', eq.cardDustPct);
  add('付丧成长', eq.tsukuSpeedPct);
  add('小神灵成长', eq.macGrowPct);
  add('全资源上限', eq.allCapPct);
  add('QP 获取', eq.qpPct);
  add('邪恶 NGU 速度', eq.evilNguPct);
  add('小神灵掉率', eq.macPct);
  add('黑市 MC 产速', eq.mcPct);
  add('全攻防', eq.allAtkPct);
  add('夜雀食堂 CP', eq.cookCpPct);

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
  var parts = equipAffixParts(g, gk, true);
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

/** 套装对应的代表地图：固定套装用自己的 zone，散件套取最先能刷到的那张图 */
function setZoneOf(key){
  var set = EQUIP_SETS[key];
  if (!set) return 0;
  if (set.zone) return set.zone;
  var min = 0;
  for (var i = 0; i < (set.items || []).length; i++){
    var z = set.items[i].zone;
    if (z == null) continue;
    if (!min || z < min) min = z;
  }
  return min;
}

/**
 * 套装是否"已发现"：对应地图已解锁，或已经拿到过任意一件。
 * 未发现的套装仍计入图鉴进度，但名称/部件在界面上显示为未知。
 */
function setDiscovered(key){
  var set = EQUIP_SETS[key];
  if (!set) return false;
  var items = set.items || [];
  for (var i = 0; i < items.length; i++){
    if ((gameState.collection[items[i].id] | 0) > 0) return true;   // 首次收集
  }
  var zi = setZoneOf(key);
  var z = ZONES[zi];
  if (!z) return false;
  /* v0.23.0：邪恶篇套装（sanzu / primate / saki / evil_misc1）只在邪恶难度且邪恶最高关达标后视为已发现 */
  if (z.unlockEvilStage != null) return zoneUnlocked(zi);
  var need = z.unlockStage || 0;
  return (gameState.incursion.bestStageEver | 0) >= need;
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
    var found = setDiscovered(key);

    /* 未发现：进度照常累计，但名称与件数显示为未知 */
    html += '<div class="set-row' + (on ? ' done' : '') + (found ? '' : ' unknown') + '">' +
              '<div class="set-name">' + (found ? set.name : '？？？（未发现）') +
                '<span class="set-count">' + (found ? (maxed + '/' + set.items.length + (on ? ' · 已激活' : '')) : '???') + '</span></div>' +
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
    if (setDiscovered(keys[r])){
      rows[r].setAttribute('data-tip', 'set');
      rows[r].setAttribute('data-tip-set', keys[r]);
      rows[r].removeAttribute('title');
    } else {
      /* 未发现：不给 data-tip，避免悬停浮窗泄露套装名 */
      rows[r].removeAttribute('data-tip');
      rows[r].removeAttribute('data-tip-set');
      rows[r].setAttribute('title', '尚未发现：解锁对应冒险地图或获得任意部件后显示');
    }
  }
}

function updateInventoryView(){
  /* 自愈：拖拽被系统打断（页签切走 / 元素被判无效）时不会有 dragend，
     这里发现没有 .dragging 元素就认为拖拽已经结束，别把界面冻住 */
  if (dragActive && !document.querySelector('.dragging')){
    dragActive = false;
    dragSrc = null;
    invSigCache = '';
  }
  if (dragActive) return;          // 拖拽中不重建任何格子 DOM
  syncInventoryShell();
  syncQolInventory();
  updateOverflowBar();
  updateTrashZone();
  var sig = itemSig();
  if (sig !== invSigCache){
    invSigCache = sig;
    renderInventoryCells();
    renderItemDetail();
    renderSetProgress();
  }
  updateLoadoutBar();
}

/** 垃圾桶副标题：跟着选中项走；锁定的东西直接标红提醒 */
function updateTrashZone(){
  var sub = E('trash-sub');
  var zone = E('trash-zone');
  if (!sub && !zone) return;

  var sel = gameState.inventory.selected;
  var it = sel ? itemAt(sel) : null;
  var locked = !!(it && it.locked);

  if (sub){
    setText(sub, !it ? '选中物品后点这里也能销毁 · Ctrl+点击物品直接丢'
      : locked ? ('当前选中：「' + itemLabel(it) + '」已锁定，先解锁才能丢')
      : ('当前选中：「' + itemLabel(it) +
         (isStone(it) ? ' ×' + stoneCount(it) : ' Lv.' + (it.level | 0)) + '」· 点这里销毁'));
  }
  if (zone) zone.classList.toggle('blocked', locked);
}

/** 溢出暂存区提示条（v0.18.0）：有暂存才显示，按钮在背包有空位时才可用 */
function updateOverflowBar(){
  var bar = E('overflow-bar');
  if (!bar) return;
  var list = overflowList();
  var n = list.length;
  if (bar.hidden !== (n <= 0)) bar.hidden = (n <= 0);
  if (n <= 0) return;

  setText(E('ovf-count'), n + ' / ' + OVERFLOW_MAX);

  var free = 0;
  for (var i = 0; i < bagSize(); i++) if (!gameState.inventory.bag[i]) free++;

  var btn = E('btn-drain-overflow');
  if (btn){
    var can = free > 0;
    if (btn.disabled !== !can) btn.disabled = !can;
    setText(btn, can ? ('一键收入背包（可收 ' + Math.min(free, n) + ' 件）') : '背包还满着');
  }

  var names = [];
  for (var k = 0; k < Math.min(3, n); k++) names.push(itemLabel(list[k]));
  setText(E('ovf-hint'), names.join('、') + (n > 3 ? ' 等 ' + n + ' 件' : '') +
    (free > 0 ? '' : ' · 先合并或丢弃几件腾出空格'));
}

/** 溢出区一键收入背包 */
function drainOverflowClick(){
  var moved = drainOverflow();
  if (moved > 0){
    toast('溢出暂存区：' + moved + ' 件已收入背包');
    saveGame(true);
  } else {
    toast('背包没有空格，先合并或丢弃几件再领');
  }
  invSigCache = '';
  updateUI();
}
