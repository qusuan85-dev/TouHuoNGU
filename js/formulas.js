/* =========================================================
   js/formulas.js —— 全游戏派生计算
   属性乘区汇总 / 软上限 / 上限与回复 / 掉落率 / 奇迹与微调倍率 / 数值明细
   ========================================================= */

/** 单级所需进度点 = max(1, floor(baseCost × capReduction))，与等级无关（NGU 原版匀速） */
function levelCost(id){
  var def = TRAINING_DEFS[id];
  var t = gameState.training[id];
  var reduce = (t.capReduction > 0 ? t.capReduction : 1) * (gameState.trainingCostReduction > 0 ? gameState.trainingCostReduction : 1);
  reduce *= challengeBonus().trainCostMul;   // 无装挑战：永久减耗
  reduce *= selloutTrainMul();               // 圈钱小店：修行芯片 -50%
  var cost = Math.max(1, Math.floor(def.baseCost * reduce));
  /* v0.23.0：邪恶难度「邪恶基础修行」——单级能耗 ×1000
     （对应的单级攻防收益 ×1e6 在 getTotals() 里乘，两边口径成对）
     普通难度恒为原值，逐位不变。 */
  if (evilModeOn()) cost = Math.max(1, Math.floor(cost * 1000));
  return cost;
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
  return Math.max(0.0001, energyPowerEff() * nguEffectMul(nguEffects(), 'trainPct'));
}

/** 每秒单点产出：灵力 NGU（含 NGU 速度 + 经验商店 NGU 修行速度） */
function nguSecRate(){
  return Math.max(0.0001, energyPowerEff() * (1 + nguSpeedBonus()) * diggerNguMul(false) *
         (challengeBonus().cirnoLock ? 1 : macMul('orange')) * shopNguSpeedMul());   // ⑨ 挑战：橙欲一并屏蔽
}

/** 每秒单点产出：魔力 NGU（含 NGU 速度 + 经验商店 NGU 修行速度） */
function magicNguSecRate(){
  return Math.max(0.0001, magicPowerEff() * (1 + nguSpeedBonus()) * diggerNguMul(true) *
         (challengeBonus().cirnoLock ? 1 : macMul('orange')) * shopNguSpeedMul());   // ⑨ 挑战：橙欲一并屏蔽
}

/** 每秒单点产出：红雾仪式（经验商店：仪式充能 +5% / 级） */
function ritualSecRate(){
  return Math.max(0.0001, magicPowerEff() * shopRitualSpeedMul());
}

/** 单 tick 满速所需分配量：need = ceil(cost / (secRate × TICK_SEC)) */
function tickNeed(cost, secRate){
  var perTick = Math.max(0.0001, secRate || 0) * TICK_SEC;
  return Math.max(1, Math.ceil((cost || 0) / perTick));
}

/* =========================================================
   v0.20.10：满速硬上限（分配封顶 + 结算封顶）
   —— 每条每 0.1 秒最多完成 1 次，长期 10 次/秒。
      分配再多也只占闲置，不再提速；任何入口都不得超出本上限。
   ========================================================= */
/** 分配硬上限：到这儿正好每 0.1 秒完成 1 次（成本 / 速率非法时返回 0，调用方跳过） */
function allocCapFor(cost, secRate){
  if (!(cost > 0) || !(secRate > 0) || !isFinite(cost) || !isFinite(secRate)) return 0;
  return tickNeed(cost, secRate);
}

/** 结算封顶：一步最多获得的进度 = 单次成本 × dt / 0.1（取整多出的那一点点也不放过） */
function settleGainCap(cost, dt){
  if (!(cost > 0) || !(dt > 0)) return 0;
  var v = cost * dt / TICK_SEC;
  return isFinite(v) ? v : 0;
}

/** 一步最多完成次数（至少 1，避免 98ms 抖动把进度永久卡住） */
function stepMaxCount(dt){
  if (!(dt > 0)) return 1;
  var n = Math.floor(dt / TICK_SEC + 1e-9);
  return n < 1 ? 1 : n;
}

/** 封顶后的完成速率（次/秒）：min(分配 × 速率, 成本 × 10) / 成本 */
function cappedPerSec(cost, secRate, alloc){
  if (!(cost > 0)) return 0;
  var raw = (alloc > 0 ? alloc : 0) * (secRate > 0 ? secRate : 0);
  return Math.min(raw, cost / TICK_SEC) / cost;
}

/** 封顶速率文案：'单 tick 满速 · 10 级/秒' */
function capSpeedLabel(unit){
  return '单 tick 满速 · ' + Math.round(1 / TICK_SEC) + ' ' + unit;
}

/* =========================================================
   v0.20.7：进度条三态（普通百分比 / 高速 / 单 tick 满速）
   —— 「满速」在本作里专指「分配 ≥ 单 tick 满速所需」，
      而满条锁定从 4 级/秒 就开始了，两者的口径必须分开说。
   ========================================================= */
/** 每秒完成次数，给标签用：<100 保留两位，≥100 取整 */
function fmtSpeedPerSec(v){
  if (!(v > 0) || !isFinite(v)) return '0';
  return v >= 100 ? String(Math.round(v)) : v.toFixed(2);
}

/** 三态：'tick' 已达硬上限（每 0.1 秒 1 次）/ 'fast' 高速（≥4 次每秒） / 'pct' 普通百分比 */
function speedStateOf(cost, secRate, alloc){
  var cap = allocCapFor(cost, secRate);
  if (cap > 0 && alloc >= cap) return 'tick';
  if (barLocked(cost, secRate * alloc)) return 'fast';
  return 'pct';
}

/* =========================================================
   v0.20.5：经验商店新商品的派生加成
   —— 只读 expShop.purchased 的等级，不往存档写任何新字段，
      在线 / 离线 / 明细三处调的是同一个函数。
   ========================================================= */
function shopLootRateMul(){ return 1 + 0.05 * shopLevel('advLootRate'); }        // ×1.00 ~ ×1.50
function shopMoneyIncomeMul(){ return 1 + 0.08 * shopLevel('moneyIncome'); }     // ×1.00 ~ ×1.64
function shopRitualSpeedMul(){ return 1 + 0.05 * shopLevel('bloodRitualSpeed'); } // ×1.00 ~ ×1.40
function shopNguSpeedMul(){ return 1 + 0.04 * shopLevel('nguTrainSpeed'); }       // ×1.00 ~ ×1.40
function shopSakuraGrowMul(){ return 1 + 0.04 * shopLevel('sakuraGrowSpeed'); }    // ×1.00 ~ ×1.20
function shopAdvRegenFlat(){ return 0.25 * shopLevel('advRegen'); }                // +0 ~ +25 HP/s
function shopSakuraSeedFlat(){ return shopLevel('sakuraSeedYield'); }              // +0 ~ +3 颗
function shopDiggerEffBonus(baseLv){
  var lv = shopLevel('diggerEfficiency');
  if (lv <= 0 || !(baseLv > 0)) return 0;
  return Math.min(2, baseLv * 0.02 * lv);
}

/** 轮回保底在界面上的预估（不含 50% 上限裁剪，真实发放见 applyRebirthStartBonus） */
function rebirthStartPreview(){
  var lvE = shopLevel('rebirthEnergyStart');
  var lvM = shopLevel('rebirthMagicStart');
  return {
    energy: Math.max(0, Math.min(lvE * 25, Math.floor(energyCapEff() * 0.5))),
    magic: Math.max(0, Math.min(lvM * 20, Math.floor(magicCapEff() * 0.5)))
  };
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
  /* v0.23.0：邪恶 NGU 灵力 6 项（e_*）同样占用闲置灵力——否则邪恶 NGU 可以无限分配 */
  if (gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    var ea = gameState.evil.ngus.alloc;
    for (var ek in ea){
      if (ek.charAt(0) === 'e' && ek.charAt(1) !== 'm') used += numOr(ea[ek], 0);
    }
  }
  return used;
}

/* v0.23.0：永久系统解锁用的「历史最高关」。
   邪恶难度下当前轨最高关只有 1..25，直接拿它当门槛会把魔力 / NGU / 奇迹等已解锁系统全判回未解锁，
   所以邪恶难度取 max(当前轨最高关, 普通轨最高关)；普通难度原样返回。 */
function unlockBestStage(){
  var cur = (gameState.incursion && gameState.incursion.bestStageEver) || 0;
  if (typeof isEvil === 'function' && isEvil()){
    var ns = gameState.normalStash && gameState.normalStash.bestStage;
    if (isFinite(ns) && ns > cur) cur = ns;
  }
  return cur;
}

function nguUnlocked(){
  return unlockBestStage() >= NGU_UNLOCK_STAGE;
}

/** 异变轮回是否解锁：桌面按钮 / 移动 HUD / 更多面板共用这一个判定 */
function rebirthUnlocked(){
  if (gameState.incursion.rebirthUnlocked) return true;
  return unlockBestStage() >= REBIRTH_UNLOCK_STAGE;
}

/** 魔力 NGU 单独解锁（第 50 关），与灵力 NGU 错开节奏 */
function nguMagicUnlocked(){
  return unlockBestStage() >= MNGU_UNLOCK_STAGE;
}

/** 前 1000 级维持原成本曲线。指定养成项后续每级成本梯度降低至 65%。 */
function nguLevelCost(def, level){
  var lv = Math.max(0, Math.floor(numOr(level, 0)));
  var late = def.lateGrowth ? Math.max(0, lv - NGU_SOFT_CAP2) : 0;
  return Math.floor(def.baseCost * (lv + 1 - late * 0.35));
}

function nguCost(id){
  var def = null;
  for (var i = 0; i < NGU_DEFS.length; i++){
    if (NGU_DEFS[i].id === id) def = NGU_DEFS[i];
  }
  if (!def || !gameState.ngu[id]) return 1;
  return nguLevelCost(def, gameState.ngu[id].level);
}

/** 全部 NGU 加成（百分比） */
function nguEffects(){
  /* 注意：这里必须把「所有会被读到的字段」都初始化成 0，
     否则未解锁 / 挑战中被提前 return 时字段是 undefined，
     1 + undefined/100 会算出 NaN（异变轮回预览曾被它算成 ×0.00） */
  var e = { atkPct:0, advPct:0, luckPct:0, trainPct:0, spawnPct:0, resonatePct:0 };
  var cbN = challengeBonus();
  if (cbN.nguDisabled || cbN.nguSealed) return e;   // 智商挑战 / 邪恶断网修行：NGU 全部失效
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

/** 普通与邪恶 NGU 各自形成乘区。共鸣沿用原有的双向生效条件。 */
function evilEnergyNguMul(key){
  if (key === 'resonatePct') return 1 + evilResonatePctNow() / 100;
  if (challengeBonus().nguDisabled || !nguUnlocked() || !gameState.ngu) return 1;
  return 1 + evilPctOf(key) / 100;
}

function nguEffectMul(ngu, key){
  return (1 + ngu[key] / 100) * evilEnergyNguMul(key);
}

/* =========================================================
   v0.26.0：能力卡黑市（虹龙洞篇）· 公式辅助
   - 卡牌只有「已买断 + 已装备」才提供主动效果；买断即计入图鉴收藏被动。
   - 无装挑战（gearDisabled）下：主动效果 / 收藏被动 / 黑市套装全部失效（与装备、图鉴套装同口径）。
   - 断网修行（nguSealed）下：NGU 速度类卡效果随 NGU 一起锁 1（nguSpeedBonus / evilNguSpeedPct 早退）。
   ========================================================= */
function marketCardDef(id){
  for (var i = 0; i < MARKET_CARDS.length; i++) if (MARKET_CARDS[i].id === id) return MARKET_CARDS[i];
  return null;
}

/** 当前状态是否处于「无装挑战」（能力卡 / 收藏 / 黑市套装一并失效） */
function marketGearBlocked(){
  if (typeof challengeBonus !== 'function') return false;
  var cb = challengeBonus();
  return !!(cb && cb.gearDisabled);
}

/** 卡牌当前等级（0 = 未买断 / 未持有） */
function marketCardLv(id){
  var m = gameState && gameState.market;
  var v = (m && m.levels) ? m.levels[id] : 0;
  if (typeof v !== 'number' || !isFinite(v)) return 0;
  return Math.max(0, Math.min((MARKET_CONFIG && MARKET_CONFIG.maxLevel) || 10, Math.floor(v)));
}

/** 卡的主动效果等级：仅「已装备 + 已买断 + 非无装挑战」时 > 0 */
function marketCardActiveLv(id){
  var m = gameState && gameState.market;
  if (!m || !m.active || m.active[id] !== true) return 0;
  if (marketGearBlocked()) return 0;
  return marketCardLv(id);
}

/** 已买断卡牌数（收藏被动） */
function marketBoughtCount(){
  var m = gameState && gameState.market;
  if (!m || !m.levels) return 0;
  var n = 0;
  for (var i = 0; i < MARKET_CARDS.length; i++){
    var id = MARKET_CARDS[i].id;
    if (m.levels[id] > 0 || (m.bought && m.bought[id] === true)) n++;
  }
  return n;
}

/** 图鉴收藏被动：每买断 1 张，主线与冒险全攻防 +10%（10 张 = ×2.0）；无装挑战屏蔽 */
function marketCollectionMul(){
  if (marketGearBlocked()) return 1;
  var pct = ((MARKET_CONFIG && MARKET_CONFIG.collectionPctPerCard) || 10) * marketBoughtCount();
  return 1 + pct / 100;
}

/** 邪恶历史最高关（黑市 MC 基础速率 / 解锁用；与 evilBestStage / 当前轨取最大） */
function marketBestEvilStage(){
  var n = 0;
  if (gameState){
    if (gameState.evil) n = Math.max(n, numOr(gameState.evil.bestStage, 0));
    n = Math.max(n, numOr(gameState.evilBestStage, 0));
    if (typeof isEvil === 'function' && isEvil() && gameState.incursion) n = Math.max(n, numOr(gameState.incursion.bestStageEver, 0));
  }
  return Math.max(0, Math.floor(n));
}

/** 能力卡黑市是否已解锁（邪恶历史第 30 关） */
function marketUnlocked(){
  return marketBestEvilStage() >= ((MARKET_CONFIG && MARKET_CONFIG.unlockEvilStage) || 30);
}

/** MC 摊位基础产速：1 + floor(max(0, 邪恶最高关 - 29) × 0.4) / 分钟（30 关 = 1，50 关 = 9） */
function marketMcBasePerMin(){
  var cfg = MARKET_CONFIG || {};
  var base = cfg.baseRate || 1;
  var stageMin = cfg.stageMin || 30;
  var step = (typeof cfg.stageStep === 'number') ? cfg.stageStep : 0.4;
  return base + Math.floor(Math.max(0, marketBestEvilStage() - (stageMin - 1)) * step);
}

function marketCardMcMul(){ return 1 + 0.25 * marketCardActiveLv('mc_mike'); }
function marketCardDropMul(){ return 1 + 0.15 * marketCardActiveLv('mc_mike'); }
function marketCardBloodMul(){ return 1 + 0.30 * marketCardActiveLv('mc_takane'); }
function marketCardEvilBasicMul(){ return 1 + 0.30 * marketCardActiveLv('mc_takane'); }
function marketCardQpMul(){ return 1 + 0.25 * marketCardActiveLv('mc_sannyo'); }
function marketCardExpMul(){ return 1 + 0.20 * marketCardActiveLv('mc_sannyo'); }
function marketCardMisumaruMul(){ return 1 + 0.35 * marketCardActiveLv('mc_misumaru'); }
function marketCardChimataMul(){ return 1 + 0.30 * marketCardActiveLv('mc_chimata'); }
function marketCardNguPct(){ return 50 * marketCardActiveLv('mc_tsukasa'); }
function marketCardEvilNguPct(){ return 30 * marketCardActiveLv('mc_tsukasa'); }
function marketCardFaithPct(){ return 30 * marketCardActiveLv('mc_megumu'); }
function marketCardEvilHackSpeedMul(){ return 1 + 0.25 * marketCardActiveLv('mc_megumu'); }
function marketCardTitanCdMul(){ return Math.max(0.5, 1 - 0.02 * marketCardActiveLv('mc_momoyo')); }
function marketCardStonePct(){ return 15 * marketCardActiveLv('mc_momoyo'); }
function marketCardCookingCpPct(){ return 30 * marketCardActiveLv('mc_mystia'); }
function marketCardCookingSpeedMul(){ return 1 + 0.05 * marketCardActiveLv('mc_mystia'); }
function marketCardDustMul(){ return 1 + 0.25 * marketCardActiveLv('mc_okina'); }
function marketCardWishSpeedMul(){ return 1 + 0.25 * marketCardActiveLv('mc_okina'); }

/** evil_misc2 毕业「彩虹市场永久股东」：黑市 MC 产速 ×2.0（独立乘区；无装挑战屏蔽） */
function marketSetMcMul(){
  if (marketGearBlocked()) return 1;
  return (gameState.setBonus && gameState.setBonus.evil_misc2) ? 2.0 : 1;
}

/** 黑市 MC 每分钟产出 = 基础速率 × (1 + 装备 mcPct/100) × evil_misc2 ×2.0 × 招财猫卡；装备与套装在无装挑战下自动归零 */
function marketMcPerMin(){
  var base = marketMcBasePerMin();
  var eqPct = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.mcPct) && eq.mcPct > 0) eqPct = eq.mcPct;
  }
  var m = base * (1 + eqPct / 100) * marketSetMcMul() * marketCardMcMul();
  return (isFinite(m) && m > 0) ? m : 0;
}

/** NGU 速度加成（装备词条 + 魔法森林藏品满级 +25%） */
function nguSpeedBonus(){
  var cbN = challengeBonus();
  if (cbN.nguDisabled || cbN.nguSealed) return 0;
  /* 1 号泰坦满级套的 +25% 只在 equipBonus() 里算一次（setBonus.titan → out.nguSpeedPct），
     这里若再加一次就会变成 +50%，且与「游戏信息 → 数值明细」显示对不上 */
  var b = equipBonus().nguSpeedPct || 0;
  if (!cbN.gearDisabled && gameState.setBonus.misc) b += MISC_SET_NGU;
  if (!cbN.gearDisabled && gameState.setBonus.misc2) b += 10;
  b += cbN.nguSpeedPct;
  b += bloodPerkEffects().nguSpeedPct;   // 红雾科技：血雾反哺 NGU
  b += wishNguPct();                     // 祈愿增幅 NGU
  b += (hackMul('h_ngu') - 1) * 100;     // 境界·数值加速
  b += marketCardNguPct();               // v0.26.0：管狐的耳边吹风（普通 NGU 速度 +50%/级）
  /* v0.24.0：邪恶断网修行奖励「普通与邪恶 NGU 全局速度 +25%/次」（加算，双向永久） */
  if (typeof evilChalStat === 'function') b += evilChalStat('allNguSpeedPct');
  /* v0.21.0：付丧灵气 · 茶杯之魂（乘在最终速度上，所以换算成「等效百分比」） */
  /* v0.22.0：四季卡牌 · 全部 NGU 速度（同样乘在最终速度上） */
  return (1 + b / 100) * tsukuMul('teacup') * cardMul('ngu') - 1;
}

/**
 * 进度累加（v0.16.0）：非有限增量丢弃、结果封顶 PROGRESS_MAX。
 * 基础修行走 addProgress()（多一层等级结算），NGU / 红雾 / 奇迹这条链统一走这里，
 * 保证无论存档里哪个字段被导入成荒唐值，Infinity 都不会落进 state。
 */
function addProgressRaw(t, amount){
  if (!t || !(amount > 0) || !isFinite(amount)) return;
  var next = t.progress + amount;
  t.progress = (isFinite(next) && next < PROGRESS_MAX) ? next : PROGRESS_MAX;
}

/** 每帧推进 NGU 进度 */
function nguProgressStep(dt){
  if (!nguUnlocked()) return;
  /* v0.24.0：邪恶断网修行（无 NGU）期间进度暂停 */
  if (challengeBonus().nguSealed) return;
  var rate = nguSecRate();

  for (var i = 0; i < NGU_DEFS.length; i++){
    var id = NGU_DEFS[i].id;
    var t = gameState.ngu[id];
    if (!t || t.alloc <= 0) continue;

    advanceCapped(t, rate, dt, function(){ return nguCost(id); });
  }
}

/**
 * 每一级至少需要 0.1 秒，从本级进度继续累计。
 * 大步长按实际消耗时间扣减，升级后用新成本推进剩余时间。
 */
function advanceCapped(t, rate, dt, costFn){
  if (!t || !(dt > 0) || !Number.isFinite(dt)) return;
  var inputRate = t.alloc * rate;
  if (!(inputRate > 0)) return;
  var remaining = dt;
  var maxSteps = Math.ceil(dt / TICK_SEC) + 1;
  for (var n = 0; n < maxSteps && remaining > 0 && t.level < FIELD_MAX; n++){
    var cost = costFn();
    if (!(cost > 0) || !Number.isFinite(cost)) return;
    var effectiveRate = Math.min(inputRate, cost / TICK_SEC);
    var progress = Math.min(cost, t.progress);
    var untilLevel = (cost - progress) / effectiveRate;
    if (untilLevel - remaining > 1e-12){
      t.progress = Math.min(cost, progress + effectiveRate * remaining);
      return;
    }
    remaining -= untilLevel;
    t.progress = 0;
    t.level += 1;
  }
}

/** 怪物刷新时间（受刷怪提速影响，2.0s → 最低 0.4s） */
function respawnTime(){
  var e = nguEffects();
  return Math.max(0.4, 2.0 * (1 - e.spawnPct / 100));
}

function magicUnlocked(){
  return unlockBestStage() >= MAGIC_UNLOCK_STAGE;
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
  /* v0.23.0：邪恶 NGU 魔力 5 项（em_*）同样占用闲置魔力 */
  if (gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    var ma = gameState.evil.ngus.alloc;
    for (var mk in ma){
      if (mk.indexOf('em_') === 0) used += numOr(ma[mk], 0);
    }
  }
  return used;
}

/** 闲置魔力 = 当前魔力 - 仪式与魔力 NGU 已分配 - 怀表倍率 */
function refreshMagicIdle(){
  gameState.magic.idle = Math.max(0, gameState.magic.current - calcMagicUsed());
}

/**
 * 灵力已分配 > 当前存量时按固定顺序回收（v0.26.0 审计 P1-05）。
 * 总用量原本就包含邪恶 NGU 灵力 6 项（e_*），回收顺序也必须包含它们，
 * 否则读档超配 / 上限下降后，缺少的存量仍会继续供养邪恶 NGU。
 * 顺序：基础修行 → 普通 NGU → 怀表流速 → 守矢奇迹 → 邪恶 NGU 灵力项。
 */
function reclaimOverEnergyAlloc(){
  var e = gameState.energy;
  if (!e) return false;
  var used = calcUsed();
  if (!(used > e.current)) return false;
  var over = used - e.current;
  var i;
  for (i = ALL_IDS.length - 1; i >= 0 && over > 0; i--){
    var t0 = gameState.training[ALL_IDS[i]];
    if (!t0) continue;
    var take = Math.min(t0.alloc, Math.ceil(over));
    t0.alloc -= take;
    over -= take;
  }
  for (i = NGU_DEFS.length - 1; i >= 0 && over > 0; i--){
    var n0 = gameState.ngu[NGU_DEFS[i].id];
    if (!n0) continue;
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
  if (over > 0 && gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    var ea = gameState.evil.ngus.alloc;
    var eDefs = (typeof EVIL_NGU_DEFS !== 'undefined' && EVIL_NGU_DEFS) ? EVIL_NGU_DEFS : [];
    for (i = eDefs.length - 1; i >= 0 && over > 0; i--){
      var eid = eDefs[i] && eDefs[i].id;
      if (!eid) continue;
      var curE = numOr(ea[eid], 0);
      var takeE = Math.min(curE, Math.ceil(over));
      if (takeE > 0){ ea[eid] = Math.max(0, curE - takeE); over -= takeE; }
    }
  }
  return true;
}

/**
 * 魔力已分配 > 当前存量时按固定顺序回收（v0.26.0 审计 P1-05）。
 * 包含邪恶魔力 NGU 5 项（em_*），顺序：红雾仪式 → 普通魔力 NGU → 怀表倍率 → 守矢奇迹 → 邪恶魔力 NGU。
 */
function reclaimOverMagicAlloc(){
  var m = gameState.magic;
  if (!m) return false;
  var used = calcMagicUsed();
  if (!(used > m.current)) return false;
  var over = used - m.current;
  var i;
  for (i = BLOOD_RITUALS.length - 1; i >= 0 && over > 0; i--){
    var rt = gameState.blood.rituals[BLOOD_RITUALS[i].id];
    if (!rt) continue;
    var take = Math.min(rt.alloc, Math.ceil(over));
    rt.alloc -= take;
    over -= take;
  }
  for (i = NGU_MAGIC_DEFS.length - 1; i >= 0 && over > 0; i--){
    var mt = gameState.nguMagic[NGU_MAGIC_DEFS[i].id];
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
  if (over > 0 && gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    var ma = gameState.evil.ngus.alloc;
    var mDefs = (typeof EVIL_NGU_MAGIC_DEFS !== 'undefined' && EVIL_NGU_MAGIC_DEFS) ? EVIL_NGU_MAGIC_DEFS : [];
    for (i = mDefs.length - 1; i >= 0 && over > 0; i--){
      var mid = mDefs[i] && mDefs[i].id;
      if (!mid) continue;
      var curM = numOr(ma[mid], 0);
      var takeM = Math.min(curM, Math.ceil(over));
      if (takeM > 0){ ma[mid] = Math.max(0, curM - takeM); over -= takeM; }
    }
  }
  return true;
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

function moneyUnlocked(){ return unlockBestStage() >= MONEY_UNLOCK_STAGE; }

function pitUnlocked(){ return unlockBestStage() >= PIT_UNLOCK_STAGE; }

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
         Math.pow(num, 0.22) * equipMoneyMul() * hackMul('h_money') *
         misc5Mul(3) *   // 毗沙门天的财务庇佑：赛钱 ×3.0
         macMul('gold') *     // 小神灵：金欲（赛钱 + 寻宝队）
         tsukuMul('hakkero') * // 付丧灵气：八卦炉之魂（赛钱产出）
         shopMoneyIncomeMul(); // 经验商店：赛钱增产 +8% / 级
}

/** 每帧：怀表升级 + 赛钱积累 + 赛钱箱冷却 */
/* =========================================================
   娜兹玲寻宝队（Diggers）—— 第 128 关解锁
   两种等级：max（花赛钱升级上限）、act（运行等级，每秒烧赛钱换永久乘区）
   ========================================================= */
function diggersUnlocked(){ return unlockBestStage() >= DIGGER_UNLOCK_STAGE; }

function diggerDef(id){
  for (var i = 0; i < DIGGER_DEFS.length; i++){ if (DIGGER_DEFS[i].id === id) return DIGGER_DEFS[i]; }
  return null;
}

function diggerState(id){
  if (!gameState.diggers || typeof gameState.diggers !== 'object') gameState.diggers = {};
  var st = gameState.diggers[id];
  if (!st || typeof st !== 'object'){ st = gameState.diggers[id] = { max: 0, act: 0 }; }
  if (typeof st.max !== 'number' || !isFinite(st.max) || st.max < 0) st.max = 0;
  if (typeof st.act !== 'number' || !isFinite(st.act) || st.act < 0) st.act = 0;
  if (st.act > st.max) st.act = st.max;
  return st;
}

/** 寻宝队整体效率：装备「寻宝队效率」词条 × misc5 套装（×1.5） */
function misc8Mul(multiplier){
  return gameState.setBonus.misc8 && !challengeBonus().gearDisabled ? multiplier : 1;
}

/** v0.22.0：misc9 毕业套「四季轮转的后户神权」的全攻防 ×5 乘区（无装挑战屏蔽） */
function misc9Mul(multiplier){
  return gameState.setBonus.misc9 && !challengeBonus().gearDisabled ? multiplier : 1;
}

function misc5Mul(multiplier){
  return gameState.setBonus.misc5 && !challengeBonus().gearDisabled ? multiplier : 1;
}

function diggerStrengthMul(){
  var e = 1 + (equipBonus().diggerPct || 0) / 100;
  return e * misc5Mul(1.5) * macMul('gold') * tsukuMul('hakkero');   // 小神灵：金欲 + 付丧灵气：八卦炉之魂
}

/** 有效运行等级（效率按等级放大 + 经验商店设备调校，单台最多 +2 级） */
function diggerEffLv(id){
  if (!diggersUnlocked()) return 0;
  var base = diggerState(id).act * diggerStrengthMul();
  return base + shopDiggerEffBonus(base);
}

/* —— 经济基准（对照 128 关首开产速 1e10 ~ 1e11 赛钱/秒 标定） ——
   DIGGER_GPS_REF：参考产速；DIGGER_UP_MINUTES：第 N 级上限的「分钟产值」成本；
   DIGGER_DRAIN_REF：Lv.1 运行消耗（≈ 参考产速的 0.5%） */
var DIGGER_GPS_REF = 1e10;
var DIGGER_UP_MINUTES = [3, 10, 25, 55, 110, 220, 440, 880, 1760, 3520, 7040];
var DIGGER_DRAIN_REF = 5e7;
var DIGGER_SOFT_LV = 5;          // 第 5 级之后收益斜率放缓

/** 单台机器的乘区：前 5 级 ×(1+perLv)，之后每级改按 ×(1+softPerLv) */
function diggerEffectMul(id){
  var def = diggerDef(id);
  if (!def) return 1;
  var lv = diggerEffLv(id);
  if (lv <= 0) return 1;
  if (def.mode === 'lin') return 1 + def.perLv * lv;

  var soft = (typeof def.softPerLv === 'number') ? def.softPerLv : 0.12;
  var low = Math.min(lv, DIGGER_SOFT_LV);
  var high = Math.max(0, lv - DIGGER_SOFT_LV);
  var mul = Math.pow(1 + def.perLv, low) * Math.pow(1 + soft, high);
  if (!isFinite(mul) || mul > NUM_MAX) return NUM_MAX;
  return mul;
}

function diggerExpMul(){ return diggerEffectMul('exp'); }
function diggerStatsMul(){ return diggerEffectMul('stats'); }
function diggerAdvMul(){ return diggerEffectMul('adv'); }
function diggerNguMul(isMagic){
  return challengeBonus().nguDisabled ? 1 : diggerEffectMul(isMagic ? 'mngu' : 'engu');
}
function diggerWishMul(){ return diggerEffectMul('wish'); }
function diggerBloodMul(){ return diggerEffectMul('blood'); }

/** 普通冒险装备掉率：基础概率乘倍率后，再加固定百分点。 */
function adventureDropModifiers(eq, ngu){
  eq = eq || equipBonus();
  ngu = ngu || nguEffects();
  var set = challengeBonus().gearDisabled ? 0 :
    (gameState.setBonus.misc ? MISC_SET_DROP : 0) + (gameState.setBonus.misc2 ? 15 : 0);
  var sakura = gameState.sakura.luckPct || 0;
  /* v0.21.3：红雾寻宝改成按 bloodDropSpent 累计投入结算（bloodDropBonus 定义在 js/systems.js） */
  var blood = (typeof bloodDropBonus === 'function') ? bloodDropBonus() : (gameState.blood.dropBonus || 0);
  var achievement = achBonus().dropPct;
  var digger = diggerDropPct();
  var mac = macMul('rainbow');   // 小神灵：虹欲（掉率，乘算）
  var perk = selloutDropMul();
  var loot = shopLootRateMul();  // 经验商店：普通装备寻宝专精（+5% / 级）
  /* v0.21.2：付丧灵气 · 万宝槌余韵直接并进真实掉率。
     以前它只乘在 dropTotalMul()（界面显示）和泰坦掉率上，普通地图的实际掉率并不吃，
     于是「数值明细 / 冒险页」显示的总倍率比真正结算的高一点点——加成只写在屏幕上。 */
  /* v0.25.0：成就奖杯墙每点掉率 +1.0%（独立乘区，60 点满 ×1.60） */
  var trophy = (typeof trophyDropMul === 'function') ? trophyDropMul() : 1;
  /* v0.26.0：招财猫的开运小判（装备掉落率 +15%/级，独立乘区） */
  var market = marketCardDropMul();
  var factor = nguEffectMul(ngu, 'luckPct') * (1 + (eq.dropPct + set) / 100) * perk * mac * loot * tsukuMul('mallet') * cardMul('luck') * trophy * market;
  var points = achievement + sakura + blood + digger;   // 这些来源按「百分点」折算成倍率
  /* 纯乘算：实际掉率 = 基础掉率 × factor × (1 + points/100)，最高 100% */
  var total = factor * (1 + points / 100);
  if (!isFinite(total) || total < 0) total = 0;
  return { set: set, sakura: sakura, blood: blood, achievement: achievement, digger: digger, mac: mac,
           perk: perk, loot: loot, trophy: trophy, market: market, factor: factor, points: points, total: total };
}

/** 掉落总倍率（已含加点折算）：界面显示用。
 *  v0.21.2：万宝槌余韵已并入 adventureDropModifiers()，这里不再重复乘，保持「显示 = 实际」。 */
function dropTotalMul(){
  return adventureDropModifiers().total;
}

/** 某张图的实际装备掉率（0~1，已封顶） */
function dropChanceOf(zoneId){
  var z = ZONES[zoneId];
  if (!z || !z.setKey) return 0;
  var base = z.dropRate || 0;
  return Math.min(1, base * adventureDropModifiers().total);
}

/** 掉落雷达采用固定百分点。 */
function diggerDropPct(){
  var def = diggerDef('drop');
  var st = diggerState('drop');
  if (!def || st.act <= 0) return 0;
  return Math.min(100, def.perLv * 100 * diggerEffLv('drop'));
}

/** 升级上限的赛钱花费：baseUpgrade × 6^maxLv */
function diggerUpgradeCost(id){
  var def = diggerDef(id);
  if (!def || diggerState(id).max >= DIGGER_MAX_LEVEL) return Infinity;
  var lv = diggerState(id).max;
  var mins;
  if (lv < DIGGER_UP_MINUTES.length) mins = DIGGER_UP_MINUTES[lv];
  else mins = DIGGER_UP_MINUTES[DIGGER_UP_MINUTES.length - 1] * Math.pow(2, lv - DIGGER_UP_MINUTES.length + 1);
  return Math.floor(DIGGER_GPS_REF * 60 * mins * (def.upWeight || 1));
}

/** 单台每秒消耗：baseDrain × 3.4^(actLv-1) */
function diggerDrainOf(id, lv){
  var def = diggerDef(id);
  if (!def || !(lv > 0)) return 0;
  return DIGGER_DRAIN_REF * (def.drainWeight || 1) * Math.pow(3.4, lv - 1);
}

/** 当前总消耗 / 秒 */
function diggerDrainTotal(){
  var sum = 0;
  for (var i = 0; i < DIGGER_DEFS.length; i++) sum += diggerDrainOf(DIGGER_DEFS[i].id, diggerState(DIGGER_DEFS[i].id).act);
  return sum;
}

/** 同时开工槽位：初始 2 + 经验商店 2 + AP 1 + 奇迹 1，上限 6 */
function diggerSlotsMax(state){
  var s = state || gameState;
  var bought = s.expShop.purchased.diggerSlot || 0;
  var ap = s.sellout.bought.digger_slot > 0 ? 1 : 0;
  var wish = s.wish.lv.wish_digger > 0 ? 1 : 0;
  return Math.min(DIGGER_SLOT_MAX, DIGGER_SLOT_BASE + Math.min(2, bought) + ap + wish);
}

function diggerActiveCount(){
  var n = 0;
  for (var i = 0; i < DIGGER_DEFS.length; i++) if (diggerState(DIGGER_DEFS[i].id).act > 0) n++;
  return n;
}

/** 还能往上开的额度：总耗钱不超过每秒赛钱的 95% */
function diggerBudget(){ return moneyPerSec() * 0.95; }

/** 在某台机器之外的其他机器已占用的消耗 */
function diggerDrainExcept(id){
  var sum = 0;
  for (var i = 0; i < DIGGER_DEFS.length; i++){
    var oid = DIGGER_DEFS[i].id;
    if (oid === id) continue;
    sum += diggerDrainOf(oid, diggerState(oid).act);
  }
  return sum;
}

/** 单台可持续的最高运行等级（不动其他机器） */
function diggerSustainableLv(id){
  var budget = diggerBudget() - diggerDrainExcept(id);
  if (budget <= 0) return 0;
  var st = diggerState(id);
  var lv = 0;
  while (lv < st.max && diggerDrainOf(id, lv + 1) <= budget) lv++;
  return lv;
}

/* =========================================================
   小神灵挂件（MacGuffins）—— 第 153 关解锁
   mul = 1 + ((cur + perm) × rate)^0.75；cur 只在装备进槽位时参与
   ========================================================= */
function macguffinsUnlocked(){ return unlockBestStage() >= MACGUFFIN_UNLOCK_STAGE; }

function macDef(id){
  for (var i = 0; i < MACGUFFIN_DEFS.length; i++){ if (MACGUFFIN_DEFS[i].id === id) return MACGUFFIN_DEFS[i]; }
  return null;
}

function macState(id){
  if (!gameState.macguffins || typeof gameState.macguffins !== 'object') gameState.macguffins = { slots: [] };
  var st = gameState.macguffins[id];
  if (!st || typeof st !== 'object'){ st = gameState.macguffins[id] = { cur: 0, perm: 0 }; }
  if (typeof st.cur !== 'number' || !isFinite(st.cur) || st.cur < 0) st.cur = 0;
  if (typeof st.perm !== 'number' || !isFinite(st.perm) || st.perm < 0) st.perm = 0;
  st.cur = Math.floor(st.cur);
  st.perm = Math.floor(st.perm);
  return st;
}

function macSlots(){
  if (!gameState.macguffins || !Array.isArray(gameState.macguffins.slots)) return [];
  return gameState.macguffins.slots;
}

function macEquipped(id){ return macSlots().indexOf(id) >= 0; }

/**
 * 槽位：初始 2 + 经验商店 2 + AP 1 + 奇迹 1，上限 6
 *
 * v0.16.0：显式接收存档对象。sanitize() 清洗的是「即将载入的新档」，
 * 此时 gameState 还是旧档；不传参就会拿旧档的商店/AP/奇迹等级去截断新档的槽位
 * （6 槽档导进 2 槽档只剩 2 件，反过来 2 槽档能保住 6 件并参与倍率）。
 */
function macguffinSlotsMax(src){
  var s = (src && typeof src === 'object') ? src : gameState;
  var n = MACGUFFIN_SLOT_BASE;

  var pur = (s.expShop && s.expShop.purchased) ? s.expShop.purchased : {};
  n += Math.max(0, Math.min(2, intOf(pur.macSlot)));

  var bought = (s.sellout && s.sellout.bought) ? s.sellout.bought : {};
  if (intOf(bought.macguffin_slot) > 0) n += 1;

  var wlv = (s.wish && s.wish.lv) ? intOf(s.wish.lv.wish_macguffin) : 0;
  if (wlv > 0) n += 1;

  return Math.min(MACGUFFIN_SLOT_MAX, n);
}

/** 参与计算的等级：永久恒生效，本轮只有装备进槽位才算 */
function macLv(id){
  var st = macState(id);
  var lv = st.perm + (macEquipped(id) ? st.cur : 0);
  return Math.min(MACGUFFIN_MAX_LEVEL, lv);
}

function macMul(id){
  var d = macDef(id);
  if (!d) return 1;
  if (!macguffinsUnlocked()) return 1;   // 未到 153 关：挂件不生效
  var lv = Math.min(MACGUFFIN_MAX_LEVEL, macLv(id));
  if (lv <= 0) return 1;
  var m = 1 + Math.pow(lv * d.rate, 0.75);
  if (!isFinite(m) || m > NUM_MAX) return NUM_MAX;
  return m;
}

/** 固化比例：50%，misc6 全满 +10%，QP 商店「小神灵固化精通」每级 +2pp（qpMacBankPct） */
function macSolidifyRate(){
  return MACGUFFIN_SOLIDIFY_RATE + (gameState.setBonus && gameState.setBonus.misc6 ? 0.10 : 0) + qpMacBankPct() / 100;
}

/**
 * 委托点数（QP）获取倍率 = 1 + 装备词条 qpPct / 100。
 * misc8 毕业的 +35pp 由 js/adventure.js 折进 equipBonus().qpPct，这里只读不重复算；
 * equipBonus() 在 adventure.js（后加载），所以用 typeof 防御，避免任何加载顺序问题。
 */
/* =========================================================
   v0.23.0：邪恶难度（Evil Difficulty）全域红利出口
   · 只有 isEvil() 为真时才 > 1，普通难度恒等于 1（旧数值逐位不变）
   · 所有「邪恶红利」统一从这里取，避免各处重复乘算
   ========================================================= */
var EVIL_GLOBAL_MUL = { exp: 2.5, ap: 1.5, qp: 1.5, dust: 1.5 };

function evilModeOn(){
  return (typeof isEvil === 'function') && isEvil();
}

/** 邪恶难度全域红利：'exp' 2.5 / 'ap' 1.5 / 'qp' 1.5 / 'dust' 1.5 */
function evilMul(kind){
  if (!evilModeOn()) return 1;
  var v = EVIL_GLOBAL_MUL[kind];
  return (isFinite(v) && v > 0) ? v : 1;
}

/** 邪恶 NGU / 邪恶挑战的某个百分点出口（缺函数时按 0） */
function evilPctOf(key){
  if (typeof evilNguEffects === 'function'){
    var e = evilNguEffects();
    if (e && isFinite(e[key])) return e[key];
  }
  return 0;
}

/**
 * 全局 EXP 出口（邪恶）：
 *   邪恶 NGU「邪恶境界洞察」+ 邪恶挑战的 +25%/次 → **双向永久生效**（普通难度也吃，见设计稿 §三.1）；
 *   难度全域红利 ×2.5 → 只在邪恶难度生效。
 * 普通难度且无邪恶 NGU 等级时恒为 1，旧数值逐位不变。
 */
function evilExpMul(){
  var nguPart = 1 + evilPctOf('expPct') / 100;   // 双向永久
  /* v0.24.0：地狱卷王认证（5 项邪恶挑战全 3/3）→ 全局 EXP ×1.5，双向永久 */
  var certMul = (typeof evilKingCertOn === 'function' && evilKingCertOn()) ? 1.5 : 1;
  var m = nguPart * certMul * evilMul('exp');    // 全域红利仅邪恶
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 邪恶挑战的「主线与冒险全攻防 +50%/次」——永久奖励，双向生效 */
function evilAllStatsMul(){
  var pct = 0;
  if (typeof evilChallengeStats === 'function'){
    var st = evilChallengeStats();
    if (st && isFinite(st.allStatsPct) && st.allStatsPct > 0) pct = st.allStatsPct;
  }
  return 1 + pct / 100;
}

/* =========================================================
   v0.24.0：夜雀食堂（Cooking）核心公式 + 邪恶挑战 5 项奖励出口
   · 所有光环 / 升级均为普通与邪恶难度双向永久生效（只读 gameState.cooking 与挑战完成次数）
   · 所有数值出口都有 isFinite / 非负兜底，任何存档污染都不会把公式算成 NaN
   ========================================================= */
function cookingUpgrades(){
  var c = gameState && gameState.cooking;
  return (c && c.upgrades && typeof c.upgrades === 'object') ? c.upgrades : {};
}

/** 夜雀食堂升级等级（按 COOKING_UPGRADES 上限夹取；缺表时按 99 兜底） */
function cookingUpgradeLv(id){
  var defs = (typeof GAME_DATA !== 'undefined' && GAME_DATA.COOKING_UPGRADES) ? GAME_DATA.COOKING_UPGRADES : [];
  var maxLv = 99, found = false;
  for (var i = 0; i < defs.length; i++){
    if (defs[i] && defs[i].id === id){ maxLv = defs[i].max || 1; found = true; break; }
  }
  if (!found) maxLv = 99;
  var v = numOr(cookingUpgrades()[id], 0);
  if (!isFinite(v) || v < 0) v = 0;
  return Math.min(maxLv, Math.floor(v));
}

function cookingDeliciousness(){
  var c = gameState && gameState.cooking;
  var v = c ? numOr(c.totalDeliciousness, 0) : 0;
  return (isFinite(v) && v > 0) ? v : 0;
}

/** 邪恶挑战奖励出口（按字段取，缺函数 / 未加载时按 0） */
function evilChalStat(key){
  if (typeof evilChallengeStats === 'function'){
    var st = evilChallengeStats();
    if (st && typeof st[key] === 'number' && isFinite(st[key])) return st[key];
  }
  return 0;
}

/** 炖煮时长：7200 秒（120 分钟），猛火灶每级 -4%，满级 15 级 → 2880 秒（48 分钟）；v0.26.0 烧烤许可证再按速度 +5%/级 缩短 */
function getCookingDurationSec(){
  var lv = cookingUpgradeLv('fast_fire');
  var speed = (typeof marketCardCookingSpeedMul === 'function') ? marketCardCookingSpeedMul() : 1;
  if (!(speed > 0) || !isFinite(speed)) speed = 1;
  var sec = Math.round(COOKING_CONFIG.baseDurationSec * (1 - 0.04 * lv) / speed);
  return Math.max(600, sec);
}

/**
 * 实时美味度：
 *   totalDiff = Σ|currentRecipe[i] - targetRecipe[i]|（每项 0~10，最大 60，按 36 归一化）
 *   flavorScore = max(0, 1 - totalDiff / 36)；地狱卷王认证额外保底 +0.10（上限仍为 1.0）
 *   isGlowing = (totalDiff === 0) → 100% 发光神级料理（CP ×1.5）
 */
function getCookingFlavorInfo(){
  var c = (gameState && gameState.cooking) ? gameState.cooking : {};
  var cur = Array.isArray(c.currentRecipe) ? c.currentRecipe : [5, 5, 5, 5, 5, 5];
  var tgt = Array.isArray(c.targetRecipe) ? c.targetRecipe : [5, 5, 5, 5, 5, 5];
  var totalDiff = 0;
  for (var i = 0; i < 6; i++){
    totalDiff += Math.abs(Math.floor(numOr(cur[i], 5)) - Math.floor(numOr(tgt[i], 5)));
  }
  var baseScore = Math.max(0, 1 - totalDiff / 36);
  var cert = (typeof evilKingCertOn === 'function') ? evilKingCertOn() : false;
  var flavorScore = Math.min(1, baseScore + (cert ? 0.10 : 0));
  return {
    totalDiff: totalDiff,
    baseFlavorScore: baseScore,
    flavorScore: flavorScore,
    isGlowing: totalDiff === 0,
    certBonus: cert ? 0.10 : 0
  };
}

/** CP 倍率 = (1 + 0.2 × 回头客小费罐 + 0.20 × 夜雀连锁分店 + 装备食堂CP + 0.30 × 烧烤许可证) × (1 + 0.25 × 邪恶极简修行完成次数) × 邪恶微调 · 夜雀火候 */
function getCookingCPMult(){
  var cpBoost = cookingUpgradeLv('cp_boost');
  var basicRuns = (typeof challengeRuns === 'function') ? Math.max(0, Math.floor(numOr(challengeRuns('evil_basic'), 0))) : 0;
  var ewPct = (typeof evilWishCookingPct === 'function') ? evilWishCookingPct() : 0;
  var ehCook = (typeof evilHackMul === 'function') ? evilHackMul('eh_cook') : 1;
  var eqCook = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.cookCpPct) && eq.cookCpPct > 0) eqCook = eq.cookCpPct;
  }
  var cardCook = (typeof marketCardCookingCpPct === 'function') ? marketCardCookingCpPct() : 0;
  var m = (1 + 0.2 * cpBoost + ewPct / 100 + eqCook / 100 + cardCook / 100) * (1 + 0.25 * basicRuns) * ehCook;
  return (isFinite(m) && m > 0) ? m : 1;
}

/**
 * 单锅 CP 结算：
 *   baseCP = 100 × (1 + 邪恶历史最高关 × 0.08)（12 关 = 196，25 关 = 300）
 *   gainCP = floor(baseCP × (0.2 + 0.8 × flavorScore) × glowMul × progress × cpMult)
 * progressOverride 缺省按当前火候 min(1, cookElapsedSec / duration)。
 */
function getCookingMealReward(progressOverride){
  var c = (gameState && gameState.cooking) ? gameState.cooking : {};
  var ev = (gameState && gameState.evil) ? gameState.evil : {};
  var bestStage = Math.max(0, numOr(ev.bestStage, 0));
  var baseCP = 100 * (1 + bestStage * 0.08);
  var dur = getCookingDurationSec();
  var elapsed = Math.max(0, numOr(c.cookElapsedSec, 0));
  var progress;
  if (progressOverride !== undefined && progressOverride !== null && isFinite(progressOverride)){
    progress = Math.max(0, Math.min(1, progressOverride));
  } else {
    progress = Math.min(1, dur > 0 ? elapsed / dur : 0);
  }
  var info = getCookingFlavorInfo();
  var glowMul = info.isGlowing ? 1.5 : 1.0;
  var raw = baseCP * (0.2 + 0.8 * info.flavorScore) * glowMul * progress * getCookingCPMult();
  var gain = Math.floor(raw);
  return (isFinite(gain) && gain > 0) ? gain : 0;
}

/** 冒险全攻防与血量光环 = (1 + 0.15 × 累计美味值^0.55) × 1.15^秘制大补汤底（双向永久） */
function cookingAdvAuraMul(){
  var d = cookingDeliciousness();
  var lv = cookingUpgradeLv('evil_atk_buff');
  var m = (1 + 0.15 * Math.pow(d, 0.55)) * Math.pow(1.15, lv);
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 主线推图攻防光环 = 1.15^秘制大补汤底（双向永久） */
function cookingMainAtkMul(){
  var lv = cookingUpgradeLv('evil_atk_buff');
  var m = Math.pow(1.15, lv);
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 邪恶 NGU 速度光环 = (1 + 0.08 × 累计美味值^0.45) × 1.12^灵力提神鳗鱼饭（双向永久） */
function cookingEvilNguSpeedMul(){
  var d = cookingDeliciousness();
  var lv = cookingUpgradeLv('evil_ngu_buff');
  var m = (1 + 0.08 * Math.pow(d, 0.45)) * Math.pow(1.12, lv);
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 四季魔尘产速 & QP 获取倍率 = 1 + 0.10 × 四季鲜花拼盘（双向永久） */
function cookingCardMayoMul(){
  var lv = cookingUpgradeLv('card_mayo_buff');
  var m = 1 + 0.10 * lv;
  return (isFinite(m) && m > 0) ? m : 1;
}

/* =========================================================
   v0.25.0：邪恶隙间微调 / 邪恶守矢奇迹 / 成就奖杯墙 —— 纯公式出口
   所有倍率均为「普通与邪恶双向永久生效」，不读取当前难度；
   仅邪恶隙间微调的加成与普通隙间微调一样受 ⑨ 挑战（cirnoLock）整体屏蔽。
   ========================================================= */
function evilHackDef(id){
  for (var i = 0; i < EVIL_HACKS.length; i++) if (EVIL_HACKS[i].id === id) return EVIL_HACKS[i];
  return null;
}

function evilHackLv(id){
  var v = (gameState.evilHacks && gameState.evilHacks.levels) ? gameState.evilHacks.levels[id] : 0;
  if (typeof v !== 'number' || !isFinite(v)) return 0;
  return Math.max(0, Math.min(EVIL_HACK_MAX_LEVEL, Math.floor(v)));
}

/** 当前里程碑间距：基础 100 级，紫妈的隙间批处理每级 -5（满级 5 → 75） */
function getEvilHackMilestoneStep(){
  var base = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.milestoneStep) || 100;
  var minStep = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.milestoneMinStep) || 75;
  var ew = 0;
  var v = (gameState.evilWishes && gameState.evilWishes.levels) ? gameState.evilWishes.levels.ew_hack_milestone : 0;
  if (typeof v === 'number' && isFinite(v)) ew = Math.max(0, Math.min(5, Math.floor(v)));
  return Math.max(minStep, base - 5 * ew);
}
function evilHackMilestoneStep(){ return getEvilHackMilestoneStep(); }

function evilHackMilestones(id){
  var step = evilHackMilestoneStep();
  return step > 0 ? Math.floor(evilHackLv(id) / step) : 0;
}

/** 邪恶微调总倍率 = (1 + rate × lv) × 1.25^里程碑数；⑨ 挑战中与普通微调一样整体屏蔽 */
function getEvilHackBonus(id){
  if (typeof challengeBonus === 'function'){
    var cb = challengeBonus();
    if (cb && cb.cirnoLock) return 1;
  }
  var def = evilHackDef(id);
  if (!def) return 1;
  var lv = evilHackLv(id);
  var msMul = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.milestoneMul) || 1.25;
  var mul = (1 + lv * def.rate) * Math.pow(msMul, evilHackMilestones(id));
  if (!isFinite(mul) || mul > NUM_MAX) return NUM_MAX;
  return mul > 0 ? mul : 1;
}
function evilHackMul(id){ return getEvilHackBonus(id); }

/* ---------- 邪恶守矢奇迹（Evil Wishes） ---------- */
function evilWishDef(id){
  for (var i = 0; i < EVIL_WISHES.length; i++) if (EVIL_WISHES[i].id === id) return EVIL_WISHES[i];
  return null;
}

function evilWishLv(id){
  var def = evilWishDef(id);
  var maxLv = def ? def.maxLv : 0;
  var v = (gameState.evilWishes && gameState.evilWishes.levels) ? gameState.evilWishes.levels[id] : 0;
  if (typeof v !== 'number' || !isFinite(v)) return 0;
  return Math.max(0, Math.min(maxLv, Math.floor(v)));
}

function evilWishFaithMul(){ return 1 + 0.25 * evilWishLv('ew_faith_power'); }
function evilWishNguPct(){ return 20 * evilWishLv('ew_evil_ngu_cap'); }
function evilWishCookingPct(){ return 20 * evilWishLv('ew_cooking_auto'); }
function evilWishHackSpeedMul(){ return 1 + 0.30 * evilWishLv('ew_hack_milestone'); }
function evilWishCardDustMul(){ return 1 + 0.15 * evilWishLv('ew_card_tier'); }
function evilWishCardWeightMul(){ return 1 + 0.08 * evilWishLv('ew_card_tier'); }
function evilWishTitanCdPct(){ return 2 * evilWishLv('ew_titan_cd'); }
function evilWishAdvMul(){
  var m = Math.pow(1.18, evilWishLv('ew_adv_power'));
  return (isFinite(m) && m > 0) ? m : 1;
}
function evilWishExpMul(){ return 1 + 0.15 * evilWishLv('ew_exp_ap_qp'); }
function evilWishApMul(){ return 1 + 0.10 * evilWishLv('ew_exp_ap_qp'); }
function evilWishQpMul(){ return 1 + 0.12 * evilWishLv('ew_exp_ap_qp'); }

/* ---------- 幻想乡成就奖杯墙：点数被动（全难度永久） ---------- */
function trophyTierOf(def){
  var t = (def && TROPHY_TIERS) ? TROPHY_TIERS[def.tier] : null;
  return t || { name:'铜', points:1, ap:25 };
}

function trophyUnlockedCount(){
  var u = (gameState.achievements && gameState.achievements.unlocked) ? gameState.achievements.unlocked : {};
  var n = 0;
  for (var i = 0; i < TROPHIES.length; i++) if (u[TROPHIES[i].id]) n++;
  return n;
}

/** 当前成就点 / 已领 AP / 加成倍率（全部从已点亮表实时汇总，不存冗余字段） */
function trophyStats(){
  var u = (gameState.achievements && gameState.achievements.unlocked) ? gameState.achievements.unlocked : {};
  var n = 0, pts = 0, ap = 0;
  for (var i = 0; i < TROPHIES.length; i++){
    var def = TROPHIES[i];
    if (!u[def.id]) continue;
    var tier = trophyTierOf(def);
    n++;
    pts += tier.points;
    ap += tier.ap;
  }
  var pp = (TROPHY_CONFIG && TROPHY_CONFIG.perPoint) || { mainPct:2.0, advPct:2.0, expPct:1.5, dropPct:1.0 };
  var maxPoints = (TROPHY_CONFIG && TROPHY_CONFIG.totalPoints) || 60;
  return {
    count: n,
    total: TROPHIES.length,
    points: pts,
    maxPoints: maxPoints,
    ap: ap,
    totalAp: (TROPHY_CONFIG && TROPHY_CONFIG.totalAp) || 2070,
    mainMul: 1 + (pp.mainPct / 100) * pts,
    advMul: 1 + (pp.advPct / 100) * pts,
    expMul: 1 + (pp.expPct / 100) * pts,
    dropMul: 1 + (pp.dropPct / 100) * pts
  };
}

function trophyPoints(){ return trophyStats().points; }
function trophyMainMul(){ return trophyStats().mainMul; }
function trophyAdvMul(){ return trophyStats().advMul; }
function trophyExpMul(){ return trophyStats().expMul; }
function trophyDropMul(){ return trophyStats().dropMul; }

/**
 * 委托点数（QP）获取倍率 = (1 + 装备词条 qpPct / 100) × 四季卡牌综合 × 邪恶（难度 1.5 × 邪恶委托直觉）。
 * misc8 毕业的 +35pp 由 js/adventure.js 折进 equipBonus().qpPct，这里只读不重复算；
 * equipBonus() 在 adventure.js（后加载），所以用 typeof 防御，避免任何加载顺序问题。
 */
function qpGainMul(){
  var pct = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.qpPct) && eq.qpPct > 0) pct = eq.qpPct;
  }
  if (!isFinite(pct) || pct < 0) pct = 0;
  /* v0.23.0：邪恶难度 QP ×1.5 + 邪恶委托直觉（e_qp） */
  var evilQp = evilMul('qp') * (1 + evilPctOf('qpPct') / 100);
  /* v0.24.0：夜雀食堂「四季鲜花拼盘」每级 +10% QP（双向永久） */
  var cookMayo = (typeof cookingCardMayoMul === 'function') ? cookingCardMayoMul() : 1;
  /* v0.25.0：邪恶微调 · 异变悬赏倍率 + 邪恶奇迹 · 三币大丰收（QP +12%/级） */
  var ehQp = (typeof evilHackMul === 'function') ? evilHackMul('eh_qp') : 1;
  var ewQp = (typeof evilWishQpMul === 'function') ? evilWishQpMul() : 1;
  /* v0.26.0：红烟太夫的赌桌筹码（委托 QP +25%/级） */
  return (1 + pct / 100) * cardMul('luck') * evilQp * cookMayo * ehQp * ewQp * marketCardQpMul();
}

function stepMoney(dt){
  var m = moneyState();
  if (m.pitCd > 0) m.pitCd = Math.max(0, m.pitCd - dt);
  if (!moneyUnlocked()) return;

  if (m.speedAlloc > 0){
    m.speedProg += m.speedAlloc * moneySpeedSecRate() * dt;
    var g1 = 0;
    var spCost = moneySpeedCost();
    while (Number.isFinite(spCost) && spCost > 0 && m.speedProg >= spCost && g1++ < 5000){
      m.speedProg -= spCost;
      m.speedLv = Math.min(FIELD_MAX, m.speedLv + 1);
      spCost = moneySpeedCost();
    }
  }
  if (m.multAlloc > 0){
    m.multProg += m.multAlloc * moneyMultSecRate() * dt;
    var g2 = 0;
    var mtCost = moneyMultCost();
    while (Number.isFinite(mtCost) && mtCost > 0 && m.multProg >= mtCost && g2++ < 5000){
      m.multProg -= mtCost;
      m.multLv = Math.min(FIELD_MAX, m.multLv + 1);
      mtCost = moneyMultCost();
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
      addExp(exp);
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
    var comp = addExp(pitExpGain(tier));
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
  if (!isSpeed && typeof magicSealedNow === 'function' && magicSealedNow()){
    toast('【邪恶禁魔试炼中】魔力分配暂时封印，达成目标关卡后自动解封');
    return;
  }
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
  if (!isSpeed && typeof magicSealedNow === 'function' && magicSealedNow()){
    toast('【邪恶禁魔试炼中】魔力分配暂时封印，达成目标关卡后自动解封');
    return;
  }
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
  /* 不能写 (ever | 0)：32 位截断在累计红雾越过 2^31 后会翻成负数，仪式会被永久锁回去 */
  return numOr(gameState.blood.ever, 0) >= def.reqBlood;
}

/** 仪式单次所需进度：固定常量，不随完成次数增长（v0.20.8 对齐原版 NGU Idle Blood Magic） */
function ritualCost(id){
  var def = ritualDef(id);
  if (!def) return 1;
  return Math.max(1, Math.floor(def.cost));
}

/** 红雾产出加成（白玉楼庭师套 / 便当盒等） */
function bloodYieldMul(){
  return bloodYieldRaw() * diggerBloodMul();
}

function bloodYieldRaw(){
  /* v0.24.0：邪恶禁魔试炼期间血魔法产出倍率锁 1（暂停中） */
  if (challengeBonus().magicSealed) return 1;
  /* 装备/套装红雾词条 + 魔力 NGU「红雾浓缩」 */
  var pct = (equipBonus().bloodPct || 0) + (nguMagicEffects().bloodPct || 0);
  return 1 + pct / 100;
}

/** 预估每秒红雾产量 */
function bloodRate(){
  if (!magicUnlocked()) return 0;
  if (challengeBonus().bloodDisabled) return 0;
  if (challengeBonus().magicSealed) return 0;   // v0.24.0：邪恶禁魔试炼：血魔法暂停
  /* v0.20.9：与「上限」/进度条共用 ritualSecRate()（含经验商店的仪式充能），
     两个公共倍率每帧只求一次 */
  var secRate = ritualSecRate();
  var yieldMul = bloodYieldMul();
  var rate = 0;
  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var def = BLOOD_RITUALS[i];
    var t = gameState.blood.rituals[def.id];
    if (!t || t.alloc <= 0 || !ritualUnlocked(def.id)) continue;
    var cost = ritualCost(def.id);
    if (!(cost > 0) || !isFinite(cost)) continue;
    rate += (cappedPerSec(cost, secRate, t.alloc) * def.yield * yieldMul);
  }
  return rate;
}

/** 魔力恢复与闲置刷新 */
function stepMagic(dt){
  if (!magicUnlocked()) return;
  var m = gameState.magic;
  /* v0.24.0：邪恶禁魔试炼奖励「魔力恢复 +35%/次」（加算，双向永久） */
  var regenMul = 1 + ((typeof evilChalStat === 'function') ? evilChalStat('magicCapPct') : 0) / 100;
  if (!(regenMul > 0) || !isFinite(regenMul)) regenMul = 1;
  m.current = Math.min(magicCapEff(), m.current + m.bars * regenMul * magicPowerEff() * dt);

  /* 已分配魔力超过当前存量（读档异常 / 上限变化）→ 与灵力一样从后往前裁剪 */
  reclaimOverMagicAlloc();

  refreshMagicIdle();
}

/** 红雾仪式推进 */
function stepBlood(dt){
  var b = gameState.blood;

  /* 猩红灵丹冷却：和红雾产出无关，挑战里 / 魔力没解锁时也要照常走 */
  if (b && b.pillCd > 0) b.pillCd = Math.max(0, b.pillCd - dt);

  if (!magicUnlocked()) return;
  if (challengeBonus().bloodDisabled) return;   // 无红雾挑战：仪式停摆
  if (challengeBonus().magicSealed) return;     // v0.24.0：邪恶禁魔试炼：血魔法暂停
  /* v0.20.9：进度速率用 ritualSecRate()，和「上限」/进度条/浮窗同一个口径 */
  var secRate = ritualSecRate();
  var yieldMul = bloodYieldMul();

  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var def = BLOOD_RITUALS[i];
    var t = b.rituals[def.id];
    if (!t || t.alloc <= 0) continue;
    if (!ritualUnlocked(def.id)){ t.alloc = 0; continue; }

    /* 批量结算 + 结算封顶（v0.20.10）：本步进度 ≤ 成本 × dt / 0.1，次数 ≤ dt / 0.1 */
    var rCost = ritualCost(def.id);
    if (!(rCost > 0) || !isFinite(rCost)) continue;
    var perGain = def.yield * yieldMul;
    if (!(perGain > 0) || !isFinite(perGain)) continue;

    var rGain = t.alloc * secRate * dt;
    var rLim = settleGainCap(rCost, dt);
    addProgressRaw(t, rGain > rLim ? rLim : rGain);

    var times = Math.floor(t.progress / rCost);
    if (!isFinite(times) || times < 1){ if (t.progress > rCost) t.progress = rCost; continue; }
    var maxN = stepMaxCount(dt);
    if (times > maxN) times = maxN;
    if (times > FIELD_MAX) times = FIELD_MAX;   // 坏档兜底：次数不超过字段上限

    t.progress = Math.max(0, t.progress - times * rCost);
    t.level = Math.min(FIELD_MAX, t.level + times);   // 只当「已完成次数」用，不参与成本
    var gain = perGain * times;
    if (!isFinite(gain)) continue;
    b.total += gain;
    b.ever  += gain;
    /* v0.25.0：累计施放血魔法法术次数（成就奖杯「鲜红仪式」用） */
    if (gameState.stats){
      gameState.stats.totalRituals = Math.min(9007199254740991, Math.max(0, intOf(gameState.stats.totalRituals)) + times);
    }
  }
}

/** 闲置灵力 = 当前总量 - 已分配（分配变化后必须调用） */
function refreshIdle(){
  gameState.energy.idle = Math.max(0, gameState.energy.current - calcUsed());
}

/** 异变倍率 Number（四个乘区都不得被 0/负值污染，否则整条攻防链归零） */
function getNumberMult(){
  var n = 1;
  if (gameState.rebirth && isFinite(gameState.rebirth.number)) n *= Math.max(1, gameState.rebirth.number);
  if (gameState.incursion && isFinite(gameState.incursion.numberMult)) n *= Math.max(1, gameState.incursion.numberMult);
  /* v0.26.0：山童的精算算盘「红雾科技倍率 +30%/级」乘在血月增幅倍率上（进 Number） */
  if (gameState.blood && isFinite(gameState.blood.numberMult)) n *= Math.max(1, gameState.blood.numberMult);
  n *= marketCardBloodMul();
  if (gameState.sakura && isFinite(gameState.sakura.voidMult)) n *= Math.max(1, gameState.sakura.voidMult);
  /* v0.21.0：付丧灵气 · 魔导书之魂（Number 额外乘区） */
  n *= tsukuMul('grimoire');
  /* v0.23.0：邪恶难度 · 普通遗产底力 normalLegacyMul = max(1, 普通永久 Number^0.90)
     （普通难度下该函数恒为 1，旧数值逐位不变） */
  if (typeof normalLegacyMul === 'function'){
    var lg = normalLegacyMul();
    if (isFinite(lg) && lg > 0) n *= lg;
  }
  return Math.min(Number.MAX_VALUE, n);
}

function getTotals(){
  var rawAtk = 0;
  var rawDef = 0;
  var i;
  var cb = challengeBonus();

  for (i = 0; i < ATK_IDS.length; i++){
    rawAtk += gameState.training[ATK_IDS[i]].level * TRAINING_DEFS[ATK_IDS[i]].perLevel;
  }
  for (i = 0; i < DEF_IDS.length; i++){
    rawDef += gameState.training[DEF_IDS[i]].level * TRAINING_DEFS[DEF_IDS[i]].perLevel;
  }

  /* v0.23.0：邪恶难度「邪恶基础修行」——单级基础攻防收益 ×1e6
     （能耗 ×1000 在 js/training.js 的修行成本处处理，两边口径对应）
     v0.24.0：邪恶极简修行奖励「邪恶基础修行收益 ×1.5/次」（叠乘），只作用于邪恶基础修行这条 ×1e6 收益 */
  if (evilModeOn()){
    var basicTrainMul = evilChalStat('evilBasicTrainMul');
    if (!(basicTrainMul > 0) || !isFinite(basicTrainMul)) basicTrainMul = 1;
    /* v0.26.0：山童的精算算盘「邪恶基础修行收益 +30%/级」 */
    var basicTrainCard = marketCardEvilBasicMul();
    rawAtk *= 1e6 * basicTrainMul * basicTrainCard;
    rawDef *= 1e6 * basicTrainMul * basicTrainCard;
  }

  var num = getNumberMult();
  /* v0.24.0：邪恶极简修行限制 —— 红雾科技（血月增幅 blood.numberMult）与付丧灵气（魔导书之魂）
     对主线攻防的倍率强制锁定为 1：直接从 Number 乘积里除掉这两项（其余乘区不动）。 */
  if (cb.evilBasicLock){
    /* v0.26.0：红雾科技倍率（血月增幅 × 算盘卡）随红雾科技一并封印 */
    var bNum = ((gameState.blood && isFinite(gameState.blood.numberMult)) ? Math.max(1, gameState.blood.numberMult) : 1) * marketCardBloodMul();
    if (bNum > 1) num /= bNum;
    if (typeof tsukuMul === 'function'){
      var tGrim = tsukuMul('grimoire');
      if (isFinite(tGrim) && tGrim > 1) num /= tGrim;
    }
  }
  var ngu = nguEffects();
  var eq = equipBonus();
  /* 邪恶极简修行：守矢奇迹（神德加护）倍率锁 1；隙间微调不是被封印项，照常生效 */
  var wishA = (cb.evilBasicLock ? 1 : wishAtkMul()) * hackMul('h_atk');   // 神德加护 × 境界攻防篡改
  /* 邪恶极简修行：付丧灵气 · 御币之魂倍率锁 1 */
  var tsukuGohei = cb.evilBasicLock ? 1 : tsukuMul('gohei');
  /* v0.24.0：夜雀食堂「秘制大补汤底」主线推图攻防独立乘区（双向永久） */
  var cookMain = (typeof cookingMainAtkMul === 'function') ? cookingMainAtkMul() : 1;
  var coreMul = 1;
  if (gameState.setBonus.misc4 && !cb.gearDisabled) coreMul *= 2.5;   // 地底核能红利：全攻防 ×2.5（无装挑战屏蔽）
  if (gameState.setBonus.misc6 && !cb.gearDisabled) coreMul *= 3.0;   // 十七条宪法的数值红利：全攻防 ×3.0
  if (gameState.setBonus.misc7 && !cb.gearDisabled) coreMul *= 3.5;   // 辉针城「下克上的数值逆转」：全攻防 ×3.5
  coreMul *= misc5Mul(2.5);   // 毗沙门天的财务庇佑：全攻防 ×2.5
  coreMul *= misc8Mul(4) * misc9Mul(5) * qpStatsMul();          // v0.21.3 QP 商店全攻防乘区；v0.22.0 misc9 ×5
  /* v0.23.0：evil_misc1 毕业「畜生界强权法则」全攻防 ×6.0（函数定义在 js/adventure.js） */
  if (typeof evilMisc1Mul === 'function') coreMul *= evilMisc1Mul(6);
  /* v0.26.0：evil_misc2 毕业「彩虹市场永久股东」全攻防 ×8.0 */
  if (typeof evilMisc2Mul === 'function') coreMul *= evilMisc2Mul(8);
  coreMul *= diggerStatsMul();                    // 寻宝队：毗沙门攻防炉
  coreMul *= macMul('red');                       // 小神灵：赤欲（攻防）
  var cardAtk = cardMul('atk');
  /* v0.23.0：邪恶挑战「邪恶无装挑战」每次 +50% 主线与冒险全攻防 */
  var evilStatsMul = evilAllStatsMul();
  /* v0.25.0：成就奖杯墙每点主线与冒险全攻防 +2.0%（独立乘区，60 点满 ×2.20） */
  var trophyMain = (typeof trophyMainMul === 'function') ? trophyMainMul() : 1;
  /* v0.26.0：能力卡 · 原厂阴阳玉蓝图（主线攻防 ×(1+0.35lv)）× 图鉴收藏被动（每买断 1 张 +10%） */
  var marketMain = marketCardMisumaruMul() * marketCollectionMul();
  var nguAtk = nguEffectMul(ngu, 'atkPct');
  var atkMul = nguAtk * (1 + (eq.mainAtkPct + cb.mainAtkPct) / 100) * wishA *
               (1 + wealthAtkPct() / 100) * coreMul * tsukuGohei * cardAtk * evilStatsMul * cookMain * trophyMain * marketMain;   // v0.21.0 付丧灵气：御币之魂；v0.22.0 四季卡牌：主线攻防；v0.24.0 夜雀食堂光环；v0.25.0 成就奖杯；v0.26.0 能力卡黑市
  var defMul = nguAtk * (1 + (eq.mainDefPct + cb.mainDefPct) / 100) * wishA *
               (1 + wealthDefPct() / 100) * coreMul * tsukuGohei * cardAtk * evilStatsMul * cookMain * trophyMain * marketMain;   // v0.21.0 付丧灵气：御币之魂；v0.22.0 四季卡牌：主线攻防；v0.24.0 夜雀食堂光环；v0.25.0 成就奖杯；v0.26.0 能力卡黑市
  return {
    rawAtk: rawAtk,
    rawDef: rawDef,
    atk: rawAtk > 0 ? Math.min(Number.MAX_VALUE, rawAtk * num * atkMul) : 0,
    def: rawDef > 0 ? Math.min(Number.MAX_VALUE, rawDef * num * defMul) : 0,
    number: num,
    atkMul: atkMul,
    defMul: defMul
  };
}

/** 全局乘区明细（只读展示，不改任何公式） */
function multRows(totals){
  var eq = equipBonus();
  var ngu = nguEffects();
  var mngu = nguMagicEffects();
  var ach = achBonus();
  var cb = challengeBonus();
  var sb = gameState.setBonus;
  var drop = adventureDropModifiers(eq, ngu);
  totals = totals || getTotals();
  var setNgu = cb.gearDisabled ? 0 : (sb.titan ? 25 : 0) + (sb.misc ? MISC_SET_NGU : 0) + (sb.misc2 ? 10 : 0);
  var perkNgu = bloodPerkEffects().nguSpeedPct || 0;

  /* 守矢奇迹 / 隙间微调：一律折算成等效百分比，各占一列 */
  /* 邪恶极简修行：守矢奇迹对主线攻防的倍率锁 1，明细同步显示 0 */
  var wAtkPct   = cb.evilBasicLock ? 0 : (wishAtkMul() - 1) * 100;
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
  var nguAtk = nguEffectMul(ngu, 'atkPct');
  var nguAdv = nguEffectMul(ngu, 'advPct');
  var nguTrain = nguEffectMul(ngu, 'trainPct');
  var nguResonate = nguEffectMul(ngu, 'resonatePct');
  var evilSetSpeed = cb.nguSealed ? 1 : evilMisc1Mul(2);

  function pct(factor){ return (factor - 1) * 100; }
  function row(label, parts, factor, note, digger, points, mac){
    parts[10] = digger || 0;
    parts[11] = mac || 0;
    for (var mz = 15; mz <= 18; mz++) if (typeof parts[mz] !== 'number') parts[mz] = 0;
    return { label: label, parts: parts, factor: factor, note: note || '', points: points };
  }
  /* misc4 ×2.5 / misc6 ×3.0 / misc7 ×3.5 / misc5 ×2.5：与 getTotals 的 coreMul 同口径，
     无装挑战(gearDisabled)下一并屏蔽，否则明细会比最终倍率虚高 */
  var atkSetMul = (sb.misc4 && !cb.gearDisabled ? 2.5 : 1) *
                  (sb.misc6 && !cb.gearDisabled ? 3.0 : 1) *
                  (sb.misc7 && !cb.gearDisabled ? 3.5 : 1) *
                  misc5Mul(2.5) * misc8Mul(4) * misc9Mul(5) *
                  evilMisc1Mul(6) * evilMisc2Mul(8);
  var combatSet = pct(atkSetMul);
  var nguParts = cb.nguDisabled || cb.nguSealed ? [] : [eq.nguSpeedPct, setNgu, 0, 0, 0, perkNgu, cb.nguSpeedPct, wNguPct, hNguPct];
  if (sb.titan && !cb.gearDisabled && nguParts.length) nguParts[0] -= 25;
  /* v0.24.0：夜雀食堂 / 邪恶挑战们的独立乘区（第 15 列「夜雀食堂」与挑战列展示用） */
  var evilAll = evilAllStatsMul();
  var chalAdv = 1 + evilChalStat('advAllStatsPct') / 100;
  var cookMain = (typeof cookingMainAtkMul === 'function') ? cookingMainAtkMul() : 1;
  var cookAdv = (typeof cookingAdvAuraMul === 'function') ? cookingAdvAuraMul() : 1;
  var cookNgu = (typeof cookingEvilNguSpeedMul === 'function') ? cookingEvilNguSpeedMul() : 1;
  var certOn = (typeof evilKingCertOn === 'function') && evilKingCertOn();
  /* v0.25.0：邪恶微调 / 邪恶奇迹 / 成就奖杯（第 16~18 列） */
  var tro = (typeof trophyStats === 'function') ? trophyStats() : { mainMul:1, advMul:1, expMul:1, dropMul:1, points:0 };
  var ehAdv  = evilHackMul('eh_adv'),  ehEngu = evilHackMul('eh_engu');
  var ehCook = evilHackMul('eh_cook'), ehCard = evilHackMul('eh_card');
  var ehQp   = evilHackMul('eh_qp'),   ehFaith = evilHackMul('eh_faith');
  var ewFaith = evilWishFaithMul(), ewAdv = evilWishAdvMul();
  var ewNguPct = evilWishNguPct(), ewCookPct = evilWishCookingPct();
  var ewCardDust = evilWishCardDustMul(), ewCardWeight = evilWishCardWeightMul();
  var ewTitanPct = evilWishTitanCdPct();
  var ewExp = evilWishExpMul(), ewAp = evilWishApMul(), ewQp = evilWishQpMul();

  /* v0.26.0：能力卡黑市（第 19 列） */
  var mkMain = marketCardMisumaruMul() * marketCollectionMul();
  var mkChimata = marketCardChimataMul();
  var mkCollection = marketCollectionMul();
  var mkDrop = marketCardDropMul();
  var mkExp = marketCardExpMul();
  var mkNguPct = marketCardNguPct();
  var mkFaithPct = marketCardFaithPct();
  var mkWish = marketCardWishSpeedMul();
  var mkDust = marketCardDustMul();
  var mkCookPct = marketCardCookingCpPct();
  var mkCookSpeed = marketCardCookingSpeedMul();
  var mkBlood = marketCardBloodMul();
  var mkBasic = marketCardEvilBasicMul();
  var mkEvilHack = marketCardEvilHackSpeedMul();
  var mkTitanCd = marketCardTitanCdMul();
  var mkStonePct = marketCardStonePct();
  var mkMc = marketCardMcMul();

  var LIST = [
    row('主线攻击',
      [eq.mainAtkPct, combatSet, pct(nguAtk), 0, 0, 0, cb.mainAtkPct + pct(evilAll), wAtkPct, hAtkPct, wealthAtkPct()],
      totals.atkMul, '基础修行攻击 × Number × 该倍率。NGU 列为普通与邪恶符卡增幅两个独立乘区的合计。', pct(diggerStatsMul()), undefined, pct(macMul('red'))),

    row('主线防御',
      [eq.mainDefPct, combatSet, pct(nguAtk), 0, 0, 0, cb.mainDefPct + pct(evilAll), wAtkPct, hAtkPct, wealthDefPct()],
      totals.defMul, '基础修行防御 × Number × 该倍率。NGU 列为普通与邪恶符卡增幅两个独立乘区的合计。', pct(diggerStatsMul()), undefined, pct(macMul('red'))),

    row('基础修行悟性', [0, 0, pct(nguTrain)], nguTrain, '普通与邪恶修行悟性为独立乘区，在线和离线均按两者乘积结算。'),
    row('异变共鸣', [0, 0, pct(nguResonate)], nguResonate, '普通与邪恶共鸣为独立乘区，仅乘入轮回增量。'),
    row('畜生界收集套·邪恶 NGU 速度', [0, pct(evilSetSpeed)], evilSetSpeed, '毕业后灵力和魔力侧均独立 ×2.0，无装挑战与断网修行期间为 ×1。'),

    /* v0.26.0 审计 P1-13：上限行直接复用 energyCapEff / magicCapEff 的实际倍率；
       神社套 +20% 已由 equipBonus() 汇入 eq.capPct，绝不再单独加一次。 */
    (function(){
      var eBase = (gameState.energy && gameState.energy.cap > 0 && isFinite(gameState.energy.cap)) ? gameState.energy.cap : 1;
      var eFac = cb.cirnoLock ? 1 : ((typeof energyCapEff === 'function') ? energyCapEff() / eBase : (1 + ((eq.capPct || 0) + cb.capPct) / 100));
      return row('灵力上限',
        [eq.capPct, 0, 0, 0, 0, 0, cb.capPct, 0, 0, (typeof qpCapMul === 'function' ? pct(qpCapMul()) : 0)],
        eFac,
        cb.cirnoLock ? '琪露诺挑战中：上限锁死 99' : '装备列已含神社套 +20% 与全资源上限（不重复计入）；另乘小神灵蓝欲、QP 商店全上限与四季卡牌上限', undefined, undefined,
        cb.cirnoLock ? 0 : pct(macMul('blue')));
    })(),

    (function(){
      var mBase = (gameState.magic && gameState.magic.cap > 0 && isFinite(gameState.magic.cap)) ? gameState.magic.cap : 1;
      var mFac = cb.cirnoLock ? 1 : ((typeof magicCapEff === 'function') ? magicCapEff() / mBase : (1 + ((eq.magicCapPct || 0) + cb.magicCapPct) / 100));
      var cookChal = (typeof evilChalStat === 'function') ? (evilChalStat('magicCapPct') || 0) : 0;
      return row('魔力上限',
        [eq.magicCapPct, 0, 0, 0, 0, 0, cb.magicCapPct + cookChal, 0, 0, (typeof qpCapMul === 'function' ? pct(qpCapMul()) : 0)],
        mFac,
        cb.cirnoLock ? '琪露诺挑战中：上限锁死 99' : '装备列已含红魔套与全资源上限；另乘小神灵绿欲、QP 商店全上限、四季卡牌上限与禁魔挑战奖励', undefined, undefined,
        cb.cirnoLock ? 0 : pct(macMul('green')));
    })(),

    (function(){
      var r = row('冒险掉率',
        [eq.dropPct, drop.set, pct(nguEffectMul(ngu, 'luckPct')), drop.achievement, drop.sakura, drop.blood, 0, 0, 0, pct(drop.perk)],
        drop.total, '基础掉率 × 全部倍率后，再按百分点线性加算（成就 / 西行妖 / 红雾 / 掉落雷达），最高 100%；成就奖杯掉率按独立乘区计入', drop.digger, drop.points,
        pct(macMul('rainbow')));
      r.pointsMul = true;   // 最终列直接显示总倍率，不再追加「+N 点」
      return r;
    })(),

    row('EXP 获取',
      [eq.expPct - pct(misc5Mul(1.3)), pct(misc5Mul(1.3)), mngu.expPct, ach.expPct, 0, bloodPerkEffects().expPct, cb.expPct, 0, hExpPct, pct(selloutExpMul())],
      expGainMul(), '含圈钱小店速成笔记与经验萃取', pct(diggerExpMul()), undefined, pct(macMul('rainbow'))),

    row('灵力 NGU 速度', nguParts.slice(),
      (1 + nguSpeedBonus()) * diggerNguMul(false), '泰坦套 +25% 只计入套装列', pct(diggerNguMul(false)),
      undefined, cb.cirnoLock ? 0 : pct(macMul('orange'))),

    row('魔力 NGU 速度', nguParts.slice(),
      (1 + nguSpeedBonus()) * diggerNguMul(true), '泰坦套 +25% 只计入套装列', pct(diggerNguMul(true)),
      undefined, cb.cirnoLock ? 0 : pct(macMul('orange'))),

    /* v0.26.0 审计 P1-13：与 adventureStats() 的实际乘区逐项对齐（含 evil_misc1 ×6 / misc8 ×4 / misc9 ×5 /
       QP 商店全攻防 / 卡牌冒险 / 装备全攻防 / 小神灵白欲等），列拆分仅作展示分摊。 */
    (function(){
      var mSet = adventureSetMul();
      var m8 = misc8Mul(4), m9 = misc9Mul(5), e1 = evilMisc1Mul(6), e2 = evilMisc2Mul(8);
      var advMiscSet = mSet * m8 * m9 * e1 * e2;
      var eqAdvMul = 1 + (eq.advPowerPct || 0) / 100;
      var qpFac = (typeof qpStatsMul === 'function') ? qpStatsMul() : 1;
      var advFac = mSet * nguAdv * wishAdvMul() * hackMul('h_adv') *
        diggerAdvMul() * macMul('white') * tsukuMul('broom') * qpFac * m8 * cardMul('adv') * m9 *
        evilAll * chalAdv * cookAdv * ehAdv * ewAdv * tro.advMul * e1 * e2 * mkChimata * mkCollection * eqAdvMul;
      return row('冒险力量 / 韧性',
        [(eq.advPowerPct || 0), pct(advMiscSet), pct(nguAdv), 0, 0, 0, pct(evilAll * chalAdv), wAdvPct, hAdvPct, pct(qpFac)],
        advFac,
        '冰之妖精 / 幽幽子 / misc8 / misc9 / evil_misc1 / evil_misc2 套装与装备全攻防按实乘计入；含 QP 商店全攻防、寻宝队、小神灵白欲、付丧扫帚、卡牌冒险、夜雀食堂冒险光环、邪恶挑战、邪恶微调 / 奇迹、成就奖杯、能力卡与图鉴收藏被动',
        pct(diggerAdvMul()), undefined, pct(macMul('white')));
    })(),

    row('冒险生命回复',
      [eq.hpRegenPct, 0, 0, 0, 0, 0, 0, 0, 0],
      1 + (eq.hpRegenPct || 0) / 100,
      '自然回复与「灵力回复」技能共享'),

    row('西行妖种子',
      [eq.sakuraSeedPct, 0, 0, 0, 0, 0, 0, 0, 0],
      1 + (eq.sakuraSeedPct || 0) / 100,
      '食用附赠与转种子都吃这条'),

    row('赛钱产出',
      [eq.moneyPct, pct(misc5Mul(3)), 0, 0, 0, 0, 0, 0, hMoneyPct],
      equipMoneyMul() * hackMul('h_money') * misc5Mul(3) * tsukuMul('hakkero'),
      '永夜蓬莱藏品的 +50% 已计入装备列；怀表流速与倍率另算，商店「赛钱增产」另算', undefined, undefined, pct(macMul('gold'))),

    row('信仰效率',
      [eq.faithPowerPct, 0, 0, 0, 0, 0, 0, wFaithPct, 0],
      (1 + (eq.faithPowerPct || 0) / 100) * wishFaithMul() * ewFaith,
      '信仰每秒恢复 = 效率 × 恢复；奇物志与土著套已计入装备列，赞助徽章只加上限与恢复；信仰实体化同时加上限与功率',
      undefined, undefined, cb.cirnoLock ? 0 : pct(macMul('purple'))),

    row('奇迹研发速度',
      [eq.wishPct, suwakoWishPct + (sb.misc4 ? 50 : 0), 0, 0, 0, 0, 0, 0, hWishPct, badgeWishPct],
      wishSpeedMul(),
      '三池同时投入额外 ×1.5；风神奇物志的 +20% 已计入装备列', pct(diggerWishMul()), undefined,
      cb.cirnoLock ? 0 : pct(macMul('orange'))),

    row('隙间微调速度',
      [eq.hackPct, sb.misc4 && !cb.cirnoLock ? 50 : 0],
      hackSpeedMul(),
      '微调每秒进度 = 信仰效率 × 本条（土著套 +25% 已计入装备列）', cb.cirnoLock ? 0 : pct(diggerWishMul()),
      undefined, cb.cirnoLock ? 0 : pct(macMul('orange'))),

    row('红雾仪式产出', [eq.bloodPct, 0, mngu.bloodPct],
      cb.bloodDisabled ? 0 : bloodYieldMul(), '仅作用于红雾仪式', cb.bloodDisabled ? 0 : pct(diggerBloodMul())),

    /* v0.20.9：充能是「进度速率」不是「产出」，单独一行，免得被当成产出加成 */
    row('红雾仪式充能', [0, 0, 0, 0, 0, 0, 0, 0, 0, pct(shopRitualSpeedMul())],
      cb.bloodDisabled ? 0 : shopRitualSpeedMul(),
      '经验商店「红雾仪式充能」每级 +5%；仪式每秒进度 = 魔力效率 × 本条（与「上限」同一口径）'),

    row('寻宝队效率', [eq.diggerPct, pct(misc5Mul(1.5))],
      diggerStrengthMul(), '运行等级 × 本倍率为有效运行等级', undefined, undefined, pct(macMul('gold'))),

    /* v0.24.0：夜雀食堂光环（独立乘区，普通 / 邪恶双向永久生效） */
    (function(){
      var p = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      return row('夜雀食堂·主线攻防', p, cookMain, '秘制大补汤底：每级 ×1.15（独立乘区），主线攻击与防御同吃');
    })(),
    (function(){
      var p = [0, 0, 0, 0, 0, 0, pct(chalAdv), 0, 0, 0];
      return row('夜雀食堂·冒险光环', p, cookAdv * chalAdv, '累计美味值光环 (1 + 0.15 × 美味值^0.55) × 大补汤底；断网修行冒险攻防 +40%/次 计入挑战列');
    })(),
    (function(){
      var p = [0, 0, 0, 0, 0, 0, evilChalStat('nguSpeedPct'), 0, 0, 0];
      return row('夜雀食堂·邪恶 NGU 速度', p, cookNgu * (1 + evilChalStat('nguSpeedPct') / 100), '累计美味值光环 (1 + 0.08 × 美味值^0.45) × 鳗鱼饭；邪恶无装挑战 / 断网修行的 NGU 速度奖励计入挑战列');
    })(),
    (function(){
      var p = [0, 0, 0, 0, 0, 0, certOn ? 50 : 0, 0, 0, 0];
      return row('地狱卷王认证', p, certOn ? 1.5 : 1, '5 项邪恶挑战全部 3/3（15/15）自动激活：全局 EXP ×1.5 + 食堂美味度保底 +10%');
    })(),

    /* v0.25.0：邪恶隙间微调（第 16 列） */
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[15] = pct(ehAdv); return row('邪恶微调·冒险', p, ehAdv, '邪恶冒险潜能微调：(1 + 0.025 × 等级) × 1.25^里程碑（每 100 级，满缩减后 75 级）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[15] = pct(ehEngu); return row('邪恶微调·邪恶 NGU 速度', p, ehEngu, '邪恶 NGU 回路超频：独立乘区；与装备 / 邪恶 NGU / 食堂 / 挑战的邪恶 NGU 速度相乘'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[15] = pct(ehCook); return row('邪恶微调·夜雀食堂', p, ehCook, '夜雀火候微调：CP 与美味值同吃，乘在食堂 CP 倍率上'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[15] = pct(ehCard); return row('邪恶微调·卡牌与魔尘', p, ehCard, '四季魔尘共振：四季魔尘产速与卡牌凝聚速度同吃'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[15] = pct(ehQp); return row('邪恶微调·委托 QP', p, ehQp, '异变悬赏倍率：乘在委托 QP 获取倍率上'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[15] = pct(ehFaith); return row('邪恶微调·信仰', p, ehFaith, '信仰裂变循环：信仰上限与恢复（bars）同吃，不改变信仰功率'); })(),

    /* v0.25.0：邪恶守矢奇迹（第 17 列） */
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = pct(ewAdv); return row('邪恶奇迹·冒险', p, ewAdv, '畜生界生存法则：每级 ×1.18（独立乘区），力量 / 韧性 / 血量同吃'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = pct(ewFaith); return row('邪恶奇迹·信仰', p, ewFaith, '信仰实体化：每级信仰上限与功率 +25%（加算）；已并入信仰效率行'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = ewNguPct; return row('邪恶奇迹·邪恶 NGU 速度', p, 1 + ewNguPct / 100, '邪恶 NGU 突破协议：每级 +20%（加算进邪恶 NGU 速度百分点）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = ewCookPct; return row('邪恶奇迹·夜雀食堂', p, 1 + ewCookPct / 100, '夜雀连锁分店：每级 CP 与美味值 +20%（加算进食堂 CP 倍率的加算项）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = pct(ewCardDust); return row('邪恶奇迹·卡牌与魔尘', p, ewCardDust, '高阶卡池校准：每级魔尘 +15%（加算），高稀有度卡牌权重 ×' + ewCardWeight.toFixed(2) + '（每级 +8%）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = ewTitanPct; return row('邪恶奇迹·泰坦冷却', p, 1 - ewTitanPct / 100, '泰坦闹钟加速器：每级全部泰坦刷新冷却 -2%（独立乘在泰坦冷却上）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[16] = pct(ewExp); return row('邪恶奇迹·三币大丰收', p, ewExp, 'EXP +15% / AP +10% / QP +12% 每级（加算）；本行显示 EXP 乘区，AP ×' + ewAp.toFixed(2) + '、QP ×' + ewQp.toFixed(2)); })(),

    /* v0.25.0：成就奖杯墙（第 18 列） */
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[17] = pct(tro.mainMul); return row('成就奖杯·主线与冒险', p, tro.mainMul, '每 1 成就点主线与冒险全攻防 +2.0%（独立乘区；60 点满 ×2.20）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[17] = pct(tro.expMul); return row('成就奖杯·EXP 与掉率', p, tro.expMul, '每 1 成就点 EXP +1.5%（60 点满 ×1.90）；掉率独立乘区 ×' + tro.dropMul.toFixed(2) + '（每点 +1.0%，60 点满 ×1.60）'); })(),

    /* v0.26.0：能力卡黑市（第 19 列） */
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = pct(mkMain); return row('能力卡·主线与冒险', p, mkMain, '原厂阴阳玉蓝图 ×(1 + 0.35 × 等级) × 图鉴收藏被动（每买断 1 张 +10% 全攻防；10 张 ×2.0）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = pct(mkChimata); return row('能力卡·冒险生存法则', p, mkChimata, '市场之神的无主契约：冒险力量 / 韧性 / 血量 ×(1 + 0.30 × 等级)（独立乘区）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = pct(mkBlood); return row('能力卡·红雾科技倍率', p, mkBlood, '山童的精算算盘：乘在血月增幅 blood.numberMult 上（进 Number）；邪恶极简修行下随红雾科技一并封印'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = pct(mkBasic); return row('能力卡·邪恶基础修行', p, mkBasic, '山童的精算算盘：作用于邪恶难度基础修行攻防收益 ×1e6 之上（仅邪恶难度生效）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = mkFaithPct; return row('能力卡·信仰上限与恢复', p, 1 + mkFaithPct / 100, '大天狗的垄断特许证：每级信仰上限与恢复 +30%（加算进上限 / 恢复百分点，不影响信仰功率）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = mkCookPct; return row('能力卡·夜雀食堂 CP', p, 1 + ((eq.cookCpPct || 0) + mkCookPct) / 100, '黑市深夜烧烤许可证：CP 与美味值 +30%/级（加算）；装备「夜雀食堂 CP」词条同桶'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = pct(mkCookSpeed); return row('能力卡·炖煮速度', p, mkCookSpeed, '黑市深夜烧烤许可证：炖煮速度 +5%/级（炖煮时长 ÷ 本系数，再与猛火灶相乘）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = pct(mkDust); return row('能力卡·四季魔尘', p, mkDust, '后户四季万能通票：四季魔尘产速 +25%/级（独立乘区）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[1] = (eq.evilHackPct || 0); p[18] = pct(mkEvilHack); return row('能力卡·邪恶微调速度', p, (1 + (eq.evilHackPct || 0) / 100) * mkEvilHack, '管狐的耳边吹风：邪恶微调速度 +25%/级（独立乘区）；evil_misc2 的 +60% 计入套装列，仅作用于邪恶微调'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[0] = (eq.mcPct || 0); p[1] = (sb.evil_misc2 && !cb.gearDisabled) ? 100 : 0; p[18] = pct(mkMc); return row('能力卡·黑市 MC 产速', p, (1 + (eq.mcPct || 0) / 100) * marketSetMcMul() * mkMc, '基础速率 = 1 + floor(max(0, 邪恶最高关 - 29) × 0.4) MC / 分钟（30 关 1 → 50 关 9）；evil_misc2 的 MC ×2.0 计入套装列'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = (1 - mkTitanCd) * 100; return row('能力卡·泰坦冷却', p, mkTitanCd, '食龙大蜈蚣的矿镐：每级全部泰坦冷却 -2%（本卡系数保底 50%，与邪恶奇迹 / 魔力 NGU / 挑战减免相乘）'); })(),
    (function(){ var p = [0,0,0,0,0,0,0,0,0,0]; p[18] = mkStonePct; return row('能力卡·灵石强化效率', p, 1 + mkStonePct / 100, '食龙大蜈蚣的矿镐：灵石固定值与百分比保底增益 +15%/级（加算进 boostGainMul）'); })(),
  ];

  /* v0.21.2：第 13 列「付丧灵气」——只列真正参与该行公式的乘区。
     NGU 速度在 nguDisabled 挑战下整条为 1，此时付丧茶杯也不生效，记 0。 */
  var tkTeacup = cb.nguDisabled ? 0 : pct(tsukuMul('teacup'));
  var tkHakkero = pct(tsukuMul('hakkero'));
  var tkByLabel = {
    '主线攻击': cb.evilBasicLock ? 0 : pct(tsukuMul('gohei')),
    '主线防御': cb.evilBasicLock ? 0 : pct(tsukuMul('gohei')),
    '灵力 NGU 速度': tkTeacup,
    '魔力 NGU 速度': tkTeacup,
    '冒险力量 / 韧性': pct(tsukuMul('broom')),
    '赛钱产出': tkHakkero,
    '寻宝队效率': tkHakkero,
    '冒险掉率': pct(tsukuMul('mallet'))
  };
  for (var li = 0; li < LIST.length; li++){
    var tkv = tkByLabel[LIST[li].label];
    LIST[li].parts[12] = (typeof tkv === 'number' && isFinite(tkv)) ? tkv : 0;
  }
  /* v0.22.0：第 14 列「四季卡牌」 */
  var cardByLabel = {
    '主线攻击': pct(cardMul('atk')), '主线防御': pct(cardMul('atk')),
    '冒险力量 / 韧性': pct(cardMul('adv')),
    '灵力上限': pct(cardMul('cap')), '魔力上限': pct(cardMul('cap')),
    '灵力 NGU 速度': cb.nguDisabled ? 0 : pct(cardMul('ngu')),
    '魔力 NGU 速度': cb.nguDisabled ? 0 : pct(cardMul('ngu')),
    '冒险掉率': pct(cardMul('luck')), 'EXP 获取': pct(cardMul('luck')),
    '信仰效率': pct(cardMul('eff')),
    '奇迹研发速度': pct(cardMul('wish')), '隙间微调速度': pct(cardMul('wish'))
  };
  for (var li2 = 0; li2 < LIST.length; li2++){
    var cv = cardByLabel[LIST[li2].label];
    LIST[li2].parts[13] = (typeof cv === 'number' && isFinite(cv)) ? cv : 0;
  }
  /* v0.24.0：第 15 列「夜雀食堂」 */
  var cookByLabel = {
    '主线攻击': pct(cookMain), '主线防御': pct(cookMain),
    '冒险力量 / 韧性': pct(cookAdv),
    '夜雀食堂·主线攻防': pct(cookMain),
    '夜雀食堂·冒险光环': pct(cookAdv),
    '夜雀食堂·邪恶 NGU 速度': pct(cookNgu)
  };
  for (var li3 = 0; li3 < LIST.length; li3++){
    var fv = cookByLabel[LIST[li3].label];
    LIST[li3].parts[14] = (typeof fv === 'number' && isFinite(fv)) ? fv : 0;
  }
  /* v0.25.0：第 16 列「邪恶微调」 / 第 17 列「邪恶奇迹」 / 第 18 列「成就奖杯」 */
  var ehByLabel = {
    '冒险力量 / 韧性': pct(ehAdv),
    '邪恶微调·冒险': pct(ehAdv),
    '邪恶微调·邪恶 NGU 速度': pct(ehEngu),
    '邪恶微调·夜雀食堂': pct(ehCook),
    '邪恶微调·卡牌与魔尘': pct(ehCard),
    '邪恶微调·委托 QP': pct(ehQp),
    '邪恶微调·信仰': pct(ehFaith)
  };
  var ewByLabel = {
    '冒险力量 / 韧性': pct(ewAdv),
    '信仰效率': pct(ewFaith),
    '邪恶奇迹·冒险': pct(ewAdv),
    '邪恶奇迹·信仰': pct(ewFaith),
    '邪恶奇迹·邪恶 NGU 速度': ewNguPct,
    '邪恶奇迹·夜雀食堂': ewCookPct,
    '邪恶奇迹·卡牌与魔尘': pct(ewCardDust),
    '邪恶奇迹·泰坦冷却': ewTitanPct,
    '邪恶奇迹·三币大丰收': pct(ewExp),
    'EXP 获取': pct(ewExp)
  };
  var troByLabel = {
    '主线攻击': pct(tro.mainMul),
    '主线防御': pct(tro.mainMul),
    '冒险力量 / 韧性': pct(tro.advMul),
    '冒险掉率': pct(drop.trophy),
    'EXP 获取': pct(tro.expMul),
    '成就奖杯·主线与冒险': pct(tro.mainMul),
    '成就奖杯·EXP 与掉率': pct(tro.expMul)
  };
  for (var li4 = 0; li4 < LIST.length; li4++){
    var lbl = LIST[li4].label;
    var ev1 = ehByLabel[lbl], ev2 = ewByLabel[lbl], ev3 = troByLabel[lbl];
    LIST[li4].parts[15] = (typeof ev1 === 'number' && isFinite(ev1)) ? ev1 : 0;
    LIST[li4].parts[16] = (typeof ev2 === 'number' && isFinite(ev2)) ? ev2 : 0;
    LIST[li4].parts[17] = (typeof ev3 === 'number' && isFinite(ev3)) ? ev3 : 0;
  }
  /* v0.26.0：第 19 列「能力卡黑市」 */
  var mkByLabel = {
    '主线攻击': pct(mkMain),
    '主线防御': pct(mkMain),
    '冒险掉率': pct(mkDrop),
    'EXP 获取': pct(mkExp),
    '灵力 NGU 速度': mkNguPct,
    '魔力 NGU 速度': mkNguPct,
    '冒险力量 / 韧性': pct(mkChimata * mkCollection),
    '奇迹研发速度': pct(mkWish),
    '能力卡·主线与冒险': pct(mkMain),
    '能力卡·冒险生存法则': pct(mkChimata),
    '能力卡·红雾科技倍率': pct(mkBlood),
    '能力卡·邪恶基础修行': pct(mkBasic),
    '能力卡·信仰上限与恢复': mkFaithPct,
    '能力卡·夜雀食堂 CP': mkCookPct,
    '能力卡·炖煮速度': pct(mkCookSpeed),
    '能力卡·四季魔尘': pct(mkDust),
    '能力卡·邪恶微调速度': pct(mkEvilHack),
    '能力卡·黑市 MC 产速': pct(mkMc),
    '能力卡·泰坦冷却': (1 - mkTitanCd) * 100,
    '能力卡·灵石强化效率': mkStonePct
  };
  for (var li5 = 0; li5 < LIST.length; li5++){
    var mkv = mkByLabel[LIST[li5].label];
    LIST[li5].parts[18] = (typeof mkv === 'number' && isFinite(mkv)) ? mkv : 0;
  }
  return LIST;
}

/* =========================================================
   v0.20.10：把三条链的分配压回硬上限（每 0.1 秒 1 次）
   任何入口之后都可以调用；超出的回闲置池，旧档的超额进度裁到
   「不足一次」的范围，绝不兑现成等级。
   ========================================================= */
function enforceAllocCaps(){
  var changed = false;
  var i, id, t, cost, cap;

  /* 基础修行 */
  if (gameState.training && typeof levelCost === 'function'){
    var tr = trainSecRate();
    for (i = 0; i < ALL_IDS.length; i++){
      id = ALL_IDS[i];
      t = gameState.training[id];
      if (!t) continue;
      if (!isUnlocked(id)){
        if (t.alloc > 0){ t.alloc = 0; changed = true; }
        continue;
      }
      cost = levelCost(id);
      cap = allocCapFor(cost, tr);
      if (cap > 0 && t.alloc > cap){ t.alloc = cap; changed = true; }
      if (cost > 0 && t.progress > cost){ t.progress = cost; changed = true; }
    }
  }

  /* 灵力 NGU */
  if (gameState.ngu && nguUnlocked()){
    var nr = nguSecRate();
    for (i = 0; i < NGU_DEFS.length; i++){
      id = NGU_DEFS[i].id;
      t = gameState.ngu[id];
      if (!t) continue;
      cost = nguCost(id);
      /* v0.20.12：NGU 允许超额预投（成本随等级涨，升级后自动用上），这里只收进度积压 */
      if (cost > 0 && t.progress > cost){ t.progress = cost; changed = true; }
    }
  }

  /* 魔力 NGU */
  if (gameState.nguMagic && nguMagicUnlocked()){
    var mr = magicNguSecRate();
    for (i = 0; i < NGU_MAGIC_DEFS.length; i++){
      id = NGU_MAGIC_DEFS[i].id;
      t = gameState.nguMagic[id];
      if (!t) continue;
      cost = nguMagicCost(id);
      /* v0.20.12：同灵力 NGU，不收回预投 */
      if (cost > 0 && t.progress > cost){ t.progress = cost; changed = true; }
    }
  }

  /* 红雾仪式 */
  if (gameState.blood && gameState.blood.rituals && magicUnlocked()){
    var rr = ritualSecRate();
    for (i = 0; i < BLOOD_RITUALS.length; i++){
      id = BLOOD_RITUALS[i].id;
      t = gameState.blood.rituals[id];
      if (!t) continue;
      if (!ritualUnlocked(id)){
        if (t.alloc > 0){ t.alloc = 0; changed = true; }
        continue;
      }
      cost = ritualCost(id);
      cap = allocCapFor(cost, rr);
      if (cap > 0 && t.alloc > cap){ t.alloc = cap; changed = true; }
      if (cost > 0 && t.progress > cost){ t.progress = cost; changed = true; }
    }
  }

  if (changed){
    refreshIdle();
    refreshMagicIdle();
  }
  return changed;
}
