/* =========================================================
   js/main.js —— 通用 DOM 与悬停提示 / 100ms 主循环 / 快捷键 / 事件绑定 / 启动入口
   ========================================================= */

var lastTickAt = Date.now();

var saveAcc = 0;

/**
 * 把「离开的秒数」按真实时间补算进游戏状态，返回实际补上的秒数（v0.20.0）
 *
 * 切后台时浏览器会把 setInterval 节流到 1 秒甚至 1 分钟，手机锁屏则直接冻结页面。
 * 回来时不能只推进「一帧」，必须按 Date.now() 的真实差补齐：
 *   ≤30 分钟 → 前台批量快进（步长随长度放大，带毫秒预算，绝不卡死）
 *   >30 分钟 → 交给 simulateOffline 粗算（5 秒步长 + 完整汇总弹窗）
 */
function reconcileAway(seconds){
  var sec = seconds;
  if (typeof sec !== 'number' || !isFinite(sec) || sec < 0) sec = 0;
  sec = Math.min(sec, 86400);
  if (sec < 0.05) return 0;

  /* v0.24.1（审计 P1-01）：限时挑战期间的长时后台补算必须消耗挑战时钟。
     先按挑战剩余时间用在线同款快进（战斗 / 挑战时钟 / 养成同一时间基准，到点由 challengeStep 判负，
     提前通关也会正常结算），剩余时间再按原有规则处理：≤30 分钟继续前台快进，>30 分钟交给离线引擎。 */
  var split = (typeof challengeAwaySplit === 'function') ? challengeAwaySplit(sec) : null;
  if (split && split.timed){
    var appliedSplit = 0;
    if (split.segSec > 0.001) appliedSplit += runStepCatchUp(split.segSec);
    /* 恰好卡在超时边界 / 浮点误差：补一次挑战时钟判定，确保到点必判负 */
    var stillAct = (typeof challengeActiveChallenge === 'function') ? challengeActiveChallenge() : null;
    if (stillAct && stillAct === split.act && split.limit > 0 &&
        Math.max(0, numOr(stillAct.elapsed, 0)) >= split.limit - 1e-9){
      challengeStep(0);
    }
    var rest = Math.max(0, sec - appliedSplit);
    if (rest > 0.001){
      if (rest > CATCHUP_MAX_SEC){
        var repSplit = null;
        try { repSplit = simulateOffline(rest); } catch (e){ repSplit = null; }
        if (repSplit){
          pushLog('后台离开 ' + durStr(repSplit.seconds) + '，已按离线结算补齐', 'good');
          try { showOfflineReport(repSplit); } catch (e2){ /* 弹窗失败不影响已结算的状态 */ }
          appliedSplit += repSplit.seconds;
        } else {
          appliedSplit += runStepCatchUp(rest);
        }
      } else {
        appliedSplit += runStepCatchUp(rest);
      }
    }
    /* v0.25.0：整段后台离开 >1 小时并成功结算 → 成就奖杯「摸鱼也能变强」计数（挑战段 + 离线余段合计） */
    if (sec >= 3600 && gameState.stats){
      gameState.stats.maxOfflineSec = Math.max(numOr(gameState.stats.maxOfflineSec, 0), sec);
      if (typeof markAchFlag === 'function') markAchFlag('offlineHour');
    }
    gameState.meta.playTime += appliedSplit;
    return appliedSplit;
  }

  /* 长时间离开：安全衔接离线引擎，避免单次循环太大（限时挑战已在 simulateOffline 内按剩余时间切分） */
  if (sec > CATCHUP_MAX_SEC){
    var report = null;
    try { report = simulateOffline(sec); } catch (e){ report = null; }
    if (!report) return 0;
    gameState.meta.playTime += report.seconds;
    pushLog('后台离开 ' + durStr(report.seconds) + '，已按离线结算补齐', 'good');
    try { showOfflineReport(report); } catch (e2){ /* 弹窗失败不影响已结算的状态 */ }
    return report.seconds;
  }

  /* 短～中时离开：批量快进（步长 1s → 2s → 5s，带预算兜底） */
  var applied = runStepCatchUp(sec);
  gameState.meta.playTime += applied;
  return applied;
}

/**
 * 短～中时后台快进：步长 1s → 2s → 5s，超过预算就换粗步长收尾。
 * 只推进游戏状态（stepGame 内部记 totalPlaySeconds / rebirth.elapsed），
 * 不碰 meta.playTime——由调用方按实际补算的总秒数统一入账，避免拆分场景重复或漏记。
 */
function runStepCatchUp(sec){
  var t0 = Date.now();
  var remain = Math.max(0, sec);
  var applied = 0;
  var guard = 0;

  while (remain > 0.001 && guard++ < 20000){
    var step = applied < 60 ? 1 : (applied < 300 ? 2 : CATCHUP_STEP_MAX);
    var d = Math.min(step, remain);
    stepGame(d);
    applied += d;
    remain -= d;
    if (Date.now() - t0 > CATCHUP_BUDGET_MS) break;
  }

  /* 预算用尽（极慢设备 / 极长追赶）：余下按最大步长收尾，宁可粗一点也不丢时间 */
  while (remain > 0.001 && guard++ < 40000){
    var d2 = Math.min(CATCHUP_STEP_MAX, remain);
    stepGame(d2);
    applied += d2;
    remain -= d2;
  }

  return applied;
}

/* 追赶播报（v0.20.6）——
   被节流的页面会连着抖出好几段小补算，一条条往战报里塞会把战斗记录顶没。
   这里把同一段后台期间的所有补算累计起来，等这阵抖动停下来（1.2 秒没有新的）
   且页面已经可见时，才合并成一条「已补算 X」。 */
var CATCHUP_FLUSH_MS = 1200;
var catchUpPending = 0;
var catchUpTimer = null;

function scheduleCatchUpFlush(){
  if (catchUpTimer) clearTimeout(catchUpTimer);
  catchUpTimer = setTimeout(flushCatchUp, CATCHUP_FLUSH_MS);
}

function flushCatchUp(){
  catchUpTimer = null;
  if (!(catchUpPending > 0)) return;

  /* 还在后台：先攒着，等回前台再报，免得夜里每抖一次就写一条 */
  if (typeof document !== 'undefined' && document.hidden){
    scheduleCatchUpFlush();
    return;
  }

  var sec = catchUpPending;
  catchUpPending = 0;
  if (sec < CATCHUP_LOG_MIN) return;

  /* v0.20.15：追赶期间被过滤掉的满级重复件顺手报一句 */
  var filtered = (typeof flushMaxedFilteredLog === 'function') ? flushMaxedFilteredLog(true) : 0;
  var text = '后台挂机追赶完成：已补算 ' + durStr(sec) + ' 进度' +
             (filtered > 0 ? '，顺手过滤 ' + filtered + ' 件满级重复装备' : '');
  pushLog(text, 'good');
  toast(text);
}

/** 追赶播报：只累计，合并成一条（够长才写战报 + 弹小提示） */
function flashCatchUp(seconds){
  if (!(seconds > 0)) return;
  catchUpPending += seconds;
  scheduleCatchUpFlush();
}

/**
 * 统一时间差结算入口（v0.23.1 审计 P1-05）：
 *   短于等于 MAX_DT → 直接按这一帧结算并累加 meta.playTime
 *   超过 MAX_DT     → 交给 reconcileAway 批量追赶（它内部自己加 meta.playTime，这里不重复加）
 * 返回实际结算的秒数。调用方负责在结算前先更新 lastTickAt，避免重复结算。
 */
function settleElapsed(dt){
  if (typeof dt !== 'number' || !isFinite(dt) || dt <= 0) return 0;
  if (dt <= MAX_DT){
    gameState.meta.playTime += dt;
    stepGame(dt);
    return dt;
  }
  return reconcileAway(dt);
}

function loop(){
  var now = Date.now();
  var dt = (now - lastTickAt) / 1000;
  lastTickAt = now;

  /* 时间差兜底：负数 / NaN / Infinity 一律按 0 处理 */
  if (typeof dt !== 'number' || !isFinite(dt) || dt < 0) dt = 0;

  if (dt > 0){
    var settled = settleElapsed(dt);
    /* 这一帧明显超时：被节流或刚从后台回来 → 按真实时间差补齐并播报 */
    if (dt > MAX_DT) flashCatchUp(settled);
  }

  saveAcc += dt;
  if (saveAcc >= AUTOSAVE_SEC){
    saveAcc = 0;
    saveGame(true);
  }

  updateUI();
}

function stepGame(dt){
  gameState.stats.totalPlaySeconds = (gameState.stats.totalPlaySeconds || 0) + dt;
  challengeStep(dt);
  /* v0.20.10：结算前先把超额分配收回（换装 / 挑战 / 读档 / 轮回都可能把门槛压低） */
  enforceAllocCaps();
  var e = gameState.energy;
  var capEff = energyCapEff();
  var powEff = energyPowerEff();

  /* 灵力自然恢复 */
  var regen = energyBarsEff() * powEff;
  if (regen > 0 && e.current < capEff){
    e.current = Math.min(capEff, e.current + regen * dt);
  }
  /* 兜底（v0.19.0）：任何路径把上限降下来（卸装、方案、挑战收尾），
     当前灵力都不该停在上限之上。⑨ 挑战锁 99 时跳过，免得把存量裁没。 */
  if (e.current > capEff && !equipCapLocked()){
    e.current = capEff;
    refreshIdle();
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

  /* 每秒进度增加量 = 已分配灵力 × 有效效率 × (1 + NGU 修行悟性)，并受硬上限封顶 */
  var trainMul = 1 + nguEffects().trainPct / 100;
  for (var j = 0; j < ALL_IDS.length; j++){
    var id = ALL_IDS[j];
    var t = gameState.training[id];
    if (t.alloc <= 0) continue;
    if (!isUnlocked(id)){ t.alloc = 0; continue; }
    var tGain = t.alloc * powEff * trainMul * dt;
    var tLim = settleGainCap(levelCost(id), dt);
    addProgress(id, tGain > tLim ? tLim : tGain);
  }

  /* 自动推进（瀑布溢出）：把超过单 tick 满速的灵力顺流交给下一阶 */
  stepTrainWaterfall();

  /* 先校验魔力分配，再让怀表入账并支付寻宝开工成本。 */
  stepMagic(dt);
  stepMoney(dt);
  stepDiggers(dt);

  /* 永久 NGU 推进 */
  nguProgressStep(dt);
  nguMagicProgressStep(dt);
  stepNguTargets();
  sakuraStep(dt);

  stepBlood(dt);

  /* 信仰（紫条）/ 守矢奇迹 / 隙间微调 */
  stepFaith(dt);
  stepWishes(dt);
  stepTsuku(dt);   // v0.21.0：付丧灵气按资源规模自己长
  stepHacks(dt);
  stepQuests(dt);  // v0.21.3：委托板计时（重要委托补发 / 佛系自动推进），纯 dt 驱动
  stepCards(dt);   // v0.22.0：四季卡牌凝聚 + 魔尘自然产出
  if (typeof stepCooking === 'function') stepCooking(dt);   // v0.24.0：夜雀食堂火候 / 自动上菜
  if (typeof stepMarket === 'function') stepMarket(dt);     // v0.26.0：能力卡黑市摊位挂机分红（MC）
  if (wishAutoMergeOn() && (gameState.stats.totalPlaySeconds % 3) < dt) mergeAllItemsSilent();

  /* 本轮计时 + 战斗推进 + 冒险推进 */
  gameState.rebirth.elapsed += dt;
  stepCombat(dt);
  stepAdventure(dt);

  /* v0.20.15：被过滤掉的满级掉落攒够一条再写战报（8 秒节流，防刷屏） */
  if (typeof flushMaxedFilteredLog === 'function') flushMaxedFilteredLog();
}

/** 累计进度并结算等级；溢出可连续升级 */
function addProgress(id, amount){
  /* 运行期防线（v0.16.0）：非有限增量一律丢弃，绝不把 Infinity 写进 progress。
     上游 alloc × powEff × trainMul × dt 任何一项被存档污染都可能算出 Infinity。 */
  if (!(amount > 0) || !isFinite(amount)) return;
  var t = gameState.training[id];
  var next = t.progress + amount;
  t.progress = (isFinite(next) && next < PROGRESS_MAX) ? next : PROGRESS_MAX;

  var guard = 0;
  /* levelCost 与等级无关：循环外取一次即可，别每升一级重算一遍挑战/商店倍率 */
  var cost = levelCost(id);
  while (cost > 0 && t.progress >= cost){
    t.progress -= cost;
    if (t.level < FIELD_MAX) t.level += 1;
    if (++guard > 5000) break; // 匀速机制下单帧可连升多级，给足上限
  }
}

/**
 * 旧版固定步长追赶（v0.20.0 起由 reconcileAway() 取代，保留薄壳兼容老调用点）。
 * 上限仍按 OFFLINE_CAP 秒，避免任何残余调用把时间一次性灌进来。
 */
var OFFLINE_CAP = CATCHUP_MAX_SEC;

function catchUp(seconds){
  var remain = Math.min(Math.max(0, seconds || 0), OFFLINE_CAP);
  if (remain < 0.5) return 0;
  return reconcileAway(remain);
}

/** 导航解锁判定：10 冒险/物品栏、25 红雾、38 NGU、42 挑战、45 西行妖、55 怀表、102 信仰 */
function isNavLocked(id){
  if (id === 'adventure' || id === 'inventory') return unlockBestStage() < 10;
  if (id === 'ngu') return unlockBestStage() < NGU_UNLOCK_STAGE;
  if (id === 'blood') return unlockBestStage() < MAGIC_UNLOCK_STAGE;
  if (id === 'sakura') return unlockBestStage() < SAKURA_UNLOCK_STAGE;
  if (id === 'wish') return !faithUnlocked();
  if (id === 'money') return unlockBestStage() < MONEY_UNLOCK_STAGE;
  if (id === 'diggers') return !diggersUnlocked();
  if (id === 'macguffins') return !macguffinsUnlocked();
  if (id === 'tsuku') return !tsukuUnlocked();
  if (id === 'quests') return !questUnlocked();
  if (id === 'cards') return !cardsUnlocked();
  if (id === 'cooking') return !cookingUnlocked();   // v0.24.0：邪恶第 12 关解锁夜雀食堂
  if (id === 'market') return !marketUnlocked();     // v0.26.0：邪恶第 30 关解锁能力卡黑市
  if (id === 'rebirth') return !rebirthUnlocked();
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
  navDotRefs = [];

  function makeNavNode(item, locked){
    var node = document.createElement('div');
    node.className = 'nav-item' + (locked ? ' locked' : '');
    node.dataset.id = item.id;
    node.setAttribute('data-tip', 'nav');
    node.setAttribute('data-tip-key', item.id);
    /* 未解锁不再显示第二行小字：悬停看 tooltip、点击弹提示 */
    if (locked && item.hint) node.title = item.hint;

    var label = document.createElement('span');
    label.className = 'nav-label';
    label.textContent = item.label;
    node.appendChild(label);

    /* v0.25.0：成就奖杯页签的完成度角标（如 12/36） */
    if (item.id === 'trophies'){
      var badge = document.createElement('i');
      badge.className = 'nav-badge';
      badge.id = 'nav-trophy-badge';
      badge.textContent = '0/36';
      node.appendChild(badge);
    }

    /* 右上角动态提醒点（红=泰坦苏醒 / 绿=果实成熟 / 黄=新掉落） */
    var dot = document.createElement('i');
    dot.className = 'nav-dot';
    node.appendChild(dot);
    navDotRefs.push({ id: item.id, dot: dot });

    node.addEventListener('click', function(){
      if (isNavLocked(item.id)){
        toast(item.hint ? item.hint : '尚未解锁');
        return;
      }
      showView(item.id);
    });
    return node;
  }

  /* 上方已解锁，下方未解锁，中间一条深灰标题条 */
  var openList = [], lockedList = [];
  NAV_ITEMS.forEach(function(item){
    if (isNavLocked(item.id)) lockedList.push(item);
    else openList.push(item);
  });

  openList.forEach(function(item){ host.appendChild(makeNavNode(item, false)); });

  if (lockedList.length){
    var sep = document.createElement('div');
    sep.className = 'nav-sep';
    sep.textContent = '—— 未解锁功能 ——';
    host.appendChild(sep);
    lockedList.forEach(function(item){ host.appendChild(makeNavNode(item, true)); });
  }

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

var navDotRefs = [];   // buildNav 时缓存，避免每 tick 重新 querySelector

function updateNavDots(){
  if (!navDotRefs.length) return;
  var ntb = E('nav-trophy-badge');
  if (ntb && typeof trophyStats === 'function'){
    var tst = trophyStats();
    setText(ntb, tst.count + '/' + tst.total);
  }

  var state = {
    adventure: titanDotOn() ? 'green' : '',
    sakura: sakuraDotOn() ? 'green' : '',
    inventory: invDotOn() ? 'amber' : ''
  };

  for (var i = 0; i < navDotRefs.length; i++){
    var ref = navDotRefs[i];
    var dot = ref.dot;
    if (!dot || !dot.parentNode) continue;
    var kind = state[ref.id] || '';
    var cls = 'nav-dot' + (kind ? ' on ' + kind : '');
    if (dot.className !== cls) dot.className = cls;
  }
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

/**
 * Cap：只补足到「单 tick 满速」所需的差额，避免灵力溢出浪费。
 * 所需灵力 = ceil(当前单级所需进度 / (10 × 灵力效率))；闲置不足则全投。
 */
/**
 * 上限：把已分配精准调到「单 tick 满速所需」（每 0.1 秒 1 次，即硬上限）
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
  setText(E('l-num'), '×' + fmtMultPrec(totals.number));
  setText(E('l-exp'), fmt(gameState.exp.current));

  /* 最左栏：计时 */
  setText(E('l-rebirth-time'), mmss(gameState.rebirth.elapsed));
  setText(E('l-autosave'), Math.max(0, Math.ceil(AUTOSAVE_SEC - saveAcc)) + 's');

  /* 最左栏：轮回入口 */
  var rbBtn = E('btn-open-rebirth');
  if (rbBtn){
    var unlocked = rebirthUnlocked();   // 与移动 HUD / 更多面板共用同一判定
    var rbLabel = unlocked ? '异变轮回（重生）' : '异变轮回（击败第5关解锁）';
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

  /* v0.23.0：难度切换条（异变轮回面板底部）+ 左栏邪恶徽标 */
  updateDifficultyUI();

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
  else if (view === 'diggers') updateDiggerView();
  else if (view === 'macguffins') updateMacguffinView();
  else if (view === 'tsuku') updateTsukuView();
  else if (view === 'quests') updateQuestView();
  else if (view === 'cards') updateCardsView();
  else if (view === 'wish') updateWishView();
  else if (view === 'cooking'){ if (typeof updateCookingView === 'function') updateCookingView(); }
  else if (view === 'market'){ if (typeof updateMarketView === 'function') updateMarketView(); }
  else if (view === 'trophies'){ if (typeof updateTrophyView === 'function') updateTrophyView(); }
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
    if (typeof checkLegacyAchievements === 'function') checkLegacyAchievements(false);
    if (typeof checkAchievements === 'function') checkAchievements(false);
  }

  /* 移动端 HUD 复用本帧已算好的派生值（桌面端 updateMobileUI 会直接返回） */
  uiCache = {
    eIdle: e.idle, eCap: eCapBar,
    magicOn: magicOn, mIdle: magicOn ? gameState.magic.idle : 0, mCap: magicOn ? magicCapEff() : 0,
    faithOn: faithOn, fIdle: fa.idle, fCap: fCap,
    atk: totals.atk, def: totals.def, hp: c.playerHp, number: totals.number, exp: gameState.exp.current
  };
  updateMobileUI();

  /* 悬停浮窗实时刷新 */
  tickTooltip();
}

/**
 * v0.23.0：难度切换条 + 邪恶徽标刷新（只写 DOM 变化时的状态，不碰 CSS）。
 *   · #btn-diff-normal / #btn-diff-evil 的 on 类跟随当前难度；
 *   · 未解锁邪恶时 #btn-diff-evil 置灰，hint 提示解锁条件；
 *   · 已解锁时 hint 提示切换会执行一次轮回、永久资产与另一难度 Number 全部保留；
 *   · 邪恶难度下显示 #evil-badge。
 */
function updateDifficultyUI(){
  var evilNow = isEvil();
  var unlocked = !!(gameState.evil && gameState.evil.unlocked);
  var sig = (evilNow ? 'E' : 'N') + (unlocked ? '1' : '0');
  if (updateDifficultyUI.__sig === sig) return;
  updateDifficultyUI.__sig = sig;

  var nBtn = E('btn-diff-normal');
  var eBtn = E('btn-diff-evil');
  var hint = E('diff-hint');
  var badge = E('evil-badge');
  if (nBtn){
    nBtn.classList.toggle('on', !evilNow);
    nBtn.disabled = false;
  }
  if (eBtn){
    eBtn.classList.toggle('on', evilNow);
    eBtn.disabled = !unlocked;
  }
  if (hint){
    setText(hint, unlocked
      ? '切换将执行一次轮回，永久资产与另一难度 Number 全部保留'
      : '击败普通第 250 关解锁');
  }
  if (badge) badge.hidden = !evilNow;
}

/** v0.23.0：难度切换点击入口 —— 确认框 → switchDifficulty() → 立即刷新界面 */
function requestSwitchDifficulty(target){
  if (target !== 'evil' && target !== 'normal') return false;
  if (target === gameState.difficulty) return false;
  if (target === 'evil' && !(gameState.evil && gameState.evil.unlocked)){
    toast('击败普通第 250 关后解锁邪恶难度');
    return false;
  }
  var ok = window.confirm('切换难度将执行一次轮回（保留全部永久资产与另一难度的永久 Number），继续？');
  if (!ok) return false;
  var res = switchDifficulty(target);
  updateDifficultyUI();
  updateUI();
  return res;
}

/** 毕业态：Lv.100 且双属性强化满 */
function graduated(item){
  return !!item && !isStone(item) && (item.level | 0) >= EQUIP_MAX_LEVEL && boostFull(item);
}

/** AP「西行妖自动园丁」：每颗果实各自的预设 */
function qolSakuraAuto(){ return selloutHas('sakura_auto'); }

/* ---------- 科技树界面 ---------- */
var PERK_REFS = {};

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

/** AP「红雾一键献祭」：把闲置魔力灌进当前能维持的最深层仪式 */
function qolBloodFill(){ return selloutHas('blood_fill'); }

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

/** AP「咲夜的时间均分」：把速度与倍率的投入调成 1:1 */
function qolTimeSplit(){ return selloutHas('time_split'); }

function syncMoneyQol(){
  var btn = E('btn-money-split');
  if (!btn) return;
  var on = qolTimeSplit() && moneyUnlocked();
  btn.hidden = !on;
  btn.disabled = !on;
}

function buyShopPair(a, b, want){
  if (!stageRequirementMet(a) || !stageRequirementMet(b)) return 0;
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

var tooltipNode = null;

var tooltipKey = '';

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

/** 触屏 / 窄屏：禁用跟随指针的浮窗，避免点完按钮后浮窗残留挡视线 */
var touchUICache = null;
function isTouchUI(){
  if (touchUICache !== null) return touchUICache;
  var isTouch = false;
  try {
    if (window.matchMedia){
      if (window.matchMedia('(hover: none)').matches) isTouch = true;
      else if (window.matchMedia('(pointer: coarse)').matches) isTouch = true;
    }
  } catch (e){ /* 忽略 */ }
  if (!isTouch) isTouch = window.innerWidth <= 860;
  touchUICache = isTouch;
  return isTouch;
}

/* 视口变化时让触摸判定重新计算（每 tick 都查 matchMedia 太浪费） */
window.addEventListener('resize', function(){ touchUICache = null; });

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

function markShopMult(){
  var btns = document.querySelectorAll('[data-shop-mult]');
  var cur = String(shopMultMode);
  for (var i = 0; i < btns.length; i++){
    btns[i].classList.toggle('on', btns[i].dataset.shopMult === cur);
  }

  var box = E('shop-qty');
  if (box && shopMultMode === 'custom' && String(gameState.ui.shopQty) !== box.value){
    box.value = String(Math.max(1, gameState.ui.shopQty));
  }

  var hint = E('shop-mult-hint');
  if (hint){
    if (shopMultMode === 'max') hint.textContent = '按当前 EXP 一次买到能买的最大次数';
    else if (shopMultMode === 'custom') hint.textContent = '每次点击购买 ' + Math.max(1, gameState.ui.shopQty) + ' 次';
    else hint.textContent = '每次点击购买 ×' + shopMultMode;
  }
}

function setShopMult(v){
  if (v === 'max') shopMultMode = 'max';
  else if (v === 'custom'){
    var box = E('shop-qty');
    var n = box ? Math.floor(parseFloat(box.value)) : gameState.ui.shopQty;
    if (!isFinite(n) || n < 1) n = Math.max(1, gameState.ui.shopQty);
    gameState.ui.shopQty = Math.min(SHOP_BATCH_LIMIT, Math.max(1, n));
    shopMultMode = 'custom';
  }
  else {
    var num = Math.floor(parseFloat(v));
    if (!isFinite(num) || num < 1) num = 1;
    shopMultMode = Math.min(SHOP_BATCH_LIMIT, num);
  }
  markShopMult();
  updateShopView();
}

/* ---------- 移动端浮层：更多面板 / 属性抽屉 / 快捷气泡 ----------
   三者都可能盖住主界面，热键与切页必须统一识别，否则会"隔着抽屉回收资源"。 */
var overlayOpener = null;   // 打开浮层的按钮，关闭时把焦点还回去

function topVisibleOverlay(){
  var more = E('m-more');
  if (more && !more.hidden) return 'more';
  if (document.body.classList.contains('m-left-open')) return 'left';
  var q = E('m-qmore');
  if (q && !q.hidden) return 'qmore';
  return null;
}

function rememberOverlayOpener(el){
  if (el && el.focus) overlayOpener = el;
}

function restoreOverlayFocus(){
  var el = overlayOpener;
  overlayOpener = null;
  if (el && document.contains(el) && el.focus) { try { el.focus(); } catch (e){ /* 忽略 */ } }
}

/** 关闭指定浮层（不传就关最上层）；restoreFocus 时把焦点还给打开它的按钮 */
function closeOverlay(id, restoreFocus){
  var which = id || topVisibleOverlay();
  if (!which) return false;
  if (which === 'more') closeMore();
  else if (which === 'left') toggleLeftDrawer(false);
  else if (which === 'qmore') toggleQMore(false);
  if (restoreFocus) restoreOverlayFocus();
  return true;
}

/** 切页统一清理：抽屉、遮罩、快捷气泡、帮助浮窗、悬停浮窗一起收 */
function closeMobileOverlays(){
  closeMore();
  toggleLeftDrawer(false);
  toggleQMore(false);
  var mask = E('m-left-mask');
  if (mask) mask.hidden = true;
  closeHelp();
  hideTooltip();
  overlayOpener = null;
}

function showView(name){
  /* 旧入口兼容：成就 / 设置 现在都在「游戏信息」里 */
  if (name === 'achievements'){ openInfo('ach'); return; }
  if (name === 'settings'){ openInfo('settings'); return; }
  if (name === 'info'){ openInfo(infoPage); return; }

  if (VIEW_IDS.indexOf(name) < 0 || isNavLocked(name)) name = 'training';
  /* v0.24.0：夜雀食堂面板首次进入时动态创建（避免把大段 HTML 写死进 index.html） */
  if (name === 'cooking' && typeof buildCookingUI === 'function') buildCookingUI();
  if (name === 'trophies' && typeof buildTrophyUI === 'function') buildTrophyUI();
  if (name === 'market' && typeof buildMarketUI === 'function') buildMarketUI();
  closeMobileOverlays();       // 切页时收起抽屉 / 遮罩 / 气泡 / 浮窗
  gameState.ui.view = name;

  for (var i = 0; i < VIEW_IDS.length; i++){
    var el = E('view-' + VIEW_IDS[i]);
    if (el) el.hidden = (VIEW_IDS[i] !== name);
  }

  applyNavActive();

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
  if (name === 'diggers') updateDiggerView();
  if (name === 'macguffins') updateMacguffinView();
if (name === 'tsuku') updateTsukuView();
  if (name === 'quests') updateQuestView();
  if (name === 'cards') updateCardsView();
  if (name === 'wish') updateWishView();
  if (name === 'cooking' && typeof updateCookingView === 'function') updateCookingView();
  if (name === 'market' && typeof updateMarketView === 'function') updateMarketView();
  if (name === 'trophies' && typeof updateTrophyView === 'function') updateTrophyView();
  if (name === 'rebirth'){ buildChallengeUI(); updateRebirthView(); updateChallengeUI(); }
  updateNavDots();
  tutMarkSeenForView(name);
}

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
    if (sk.unlockStage && unlockBestStage() < sk.unlockStage) continue;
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
  /* v0.24.0：邪恶断网修行 / 邪恶禁魔试炼期间对应 NGU 的均分同样封印 */
  var cbSp = (typeof challengeBonus === 'function') ? challengeBonus() : null;
  if (cbSp && cbSp.nguSealed){ toast('【邪恶断网修行中】NGU 暂时封印，达成目标关卡后自动解封'); return; }
  if (isMagic && typeof magicSealBlock === 'function' && magicSealBlock()) return;

  var defs = isMagic ? NGU_MAGIC_DEFS : NGU_DEFS;
  var store = isMagic ? gameState.nguMagic : gameState.ngu;
  var idle = Math.floor(isMagic ? gameState.magic.idle : gameState.energy.idle);
  if (idle < 1){ toast('没有闲置' + (isMagic ? '魔力' : '灵力')); return; }

  var n = defs.length;
  var each = Math.floor(idle / n);
  var rest = idle - each * n;

  var leftover = 0;
  var rate = isMagic ? magicNguSecRate() : nguSecRate();
  for (var i = 0; i < n; i++){
    var tt = store[defs[i].id];
    if (!tt) continue;
    var add = each + (i < rest ? 1 : 0);
    /* v0.20.10：每条只均分到自己的硬上限，装不下的留在闲置池 */
    var capN = allocCapFor(isMagic ? nguMagicCost(defs[i].id) : nguCost(defs[i].id), rate);
    var room = Math.max(0, capN - (tt.alloc || 0));
    var put = Math.min(add, room);
    if (put > 0) tt.alloc = (tt.alloc || 0) + put;
    leftover += add - put;
  }

  if (isMagic) refreshMagicIdle(); else refreshIdle();
  updateUI();
  toast('已把 ' + fmt(idle - leftover) + ' 点' + (isMagic ? '魔力' : '灵力') + '均分到 ' + n + ' 项 NGU' +
        (leftover > 0 ? ('（' + fmt(leftover) + ' 点因各条已满速留在闲置池）') : ''));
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
    /* v0.23.0：用统一的 zoneUnlocked(z) 判定（11 号泰坦骊驹早鬼走 unlockEvilStage，普通进度下不会误报已苏醒） */
    if (typeof zoneUnlocked === 'function' && !zoneUnlocked(td.zone)) continue;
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
  box.hidden = list.length === 0;
  if (!list.length) return;

  var title = box.firstElementChild;
  if (!title){
    title = document.createElement('div');
    title.className = 'rw-title';
    title.textContent = '⚠ 轮回前还有这些可以处理';
    box.appendChild(title);
  }

  for (var i = 0; i < list.length; i++){
    var item = box.children[i + 1];
    if (!item){
      item = document.createElement('div');
      item.className = 'rw-item';
      box.appendChild(item);
    }
    setText(item, '· ' + list[i]);
  }
  while (box.children.length > list.length + 1) box.lastElementChild.remove();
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
  if (hackRow && hackRow.dataset.evilhack && btn.dataset.evilhackAct) return { kind:'evilhack', key: hackRow.dataset.evilhack };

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
    case 'evilhack': evilHackCap(row.key); break;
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
    case 'evilhack': {
      cleared = evilHackAllocLv(row.key);
      if (gameState.evilHacks && gameState.evilHacks.allocated) gameState.evilHacks.allocated[row.key] = 0;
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
    var btn = ev.target.closest('button[data-act="add"], button[data-act="sub"], button[data-money-act], button[data-pool-act], button[data-hack-act], button[data-evilhack-act]');
    if (!btn) return;
    if (isTypingTarget(ev.target)) return;

    var row = allocRowOf(btn);
    if (!row) return;                       // 不是分配按钮（例如西行妖的食用/转种子）
    ev.preventDefault();

    var isAdd = (btn.dataset.act === 'add' || btn.dataset.moneyAct === 'add' ||
                 btn.dataset.poolAct === 'add' || btn.dataset.hackAct === 'add' || btn.dataset.evilhackAct === 'add');
    if (isAdd) allocFillMax(row);
    else allocClearAll(row);
  });
}

/* ---------- 配装改名 ---------- */
function renameLoadout(idx){
  if (idx < 0 || idx >= loadoutSlotCount()) return;
  var names = gameState.inventory.loadoutNames;
  if (!names || names.length !== 5) names = gameState.inventory.loadoutNames = ['推图攻防', '刷宝掉率', '挂机速度', '方案 4', '方案 5'];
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
var MODAL_IDS = ['tut-welcome', 'milestone-modal', 'hotkey-modal', 'offline-modal', 'challenge-win-modal', 'sellout-modal', 'cert-modal'];

/** 当前最上层的可见弹窗（没有则 null） */
function topVisibleModal(){
  for (var i = 0; i < MODAL_IDS.length; i++){
    var m = E(MODAL_IDS[i]);
    if (m && !m.hidden) return m;
  }
  return null;
}

/** Esc：按最上层可见弹窗关闭；返回是否真的关了东西 */
function closeTopVisibleModal(){
  var m = topVisibleModal();
  if (!m) return false;
  if (m.id === 'hotkey-modal') closeHotkeyModal();
  else if (m.id === 'sellout-modal' && typeof closeSelloutModal === 'function') closeSelloutModal();
  else if (m.id === 'tut-welcome' && typeof closeWelcome === 'function') closeWelcome();
  else if (m.id === 'milestone-modal' && typeof closeMilestoneModal === 'function') closeMilestoneModal();
  else m.hidden = true;
  return true;
}

function bindGlobalHotkeys(){
  document.addEventListener('keydown', function(ev){
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (isTypingTarget(ev.target)) return;
    if (ev.isComposing) return;          // 输入法组词中不响应
    if (ev.repeat) return;               // 长按不重复触发（A 会连吃灵石、D 会连合并）

    var view = gameState.ui.view;
    var key = ev.key;

    if (key === 'Escape'){
      if (closeTopVisibleModal()){ ev.preventDefault(); return; }
      /* 移动端浮层：Esc 关最上层，并把焦点还给打开它的按钮 */
      if (closeOverlay(null, true)){ ev.preventDefault(); return; }
      var pop = E('help-popover');
      if (pop && !pop.hidden){ closeHelp(); ev.preventDefault(); return; }
      return;
    }

    /* 弹窗 / 抽屉 / 更多面板 / 快捷气泡打开时，游戏热键一律不生效 */
    if (topVisibleModal()) return;
    if (topVisibleOverlay()) return;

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

  /* 移出容器就清掉悬停目标：否则 L/A/D 会作用在鼠标早就离开的格子上 */
  if (slots) slots.addEventListener('mouseleave', function(){ invHover = null; });
  if (bag) bag.addEventListener('mouseleave', function(){ invHover = null; });

  bindAllocRightClick();
}

/** 把 Base64 存档下载成 txt 文件（file:// 下同样可用） */
function downloadSaveFile(str){
  try {
    function p2(v){ return (v < 10 ? '0' : '') + v; }
    var d = new Date();
    var name = 'gensokyo-ngu-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) +
               '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.txt';
    var blob = new Blob([str], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
    toast('存档文件已下载：' + name);
  } catch (e){
    toast('下载失败，请改用「导出并复制」');
  }
}

function bindEvents(){
  bindShopRatio();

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

  /* v0.22.1：游戏信息 → 通关证书 → 再弹一次 */
  var certReopen = E('btn-cert-reopen');
  if (certReopen) certReopen.addEventListener('click', function(){
    if (typeof showNormalClearCert === 'function') showNormalClearCert();
  });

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

  /* v0.20.11：安全区直达 / 展开选图 / 返回上次刷宝图 */
  var zSafe = E('btn-zone-safe');
  if (zSafe) zSafe.addEventListener('click', function(){ goZone(0); updateUI(); });

  var zExpand = E('btn-zone-expand');
  if (zExpand) zExpand.addEventListener('click', function(){
    advZoneOpen = !advZoneOpen;
    updateUI();
  });

  var tBack = E('btn-titan-back');
  if (tBack) tBack.addEventListener('click', function(){
    var z = lastFarmZone();
    if (!z){ toast('还没有可返回的刷宝地图'); return; }
    goZone(z);
    updateUI();
  });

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
  /* v0.25.0：邪恶守矢奇迹列表的激活 / 停研 */
  var evilWishListEl = E('evil-wish-list');
  if (evilWishListEl) evilWishListEl.addEventListener('click', function(ev){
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

  /* v0.25.0：邪恶微调列表（- / + / 上限） */
  var evilHackListEl = E('evil-hack-list');
  if (evilHackListEl) evilHackListEl.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-evilhack-act]');
    if (!btn) return;
    var row = btn.closest('[data-evilhack]');
    if (!row) return;
    var act = btn.dataset.evilhackAct;
    if (act === 'reclaim') evilHackReclaim(row.dataset.evilhack);
    else if (act === 'cap') evilHackCap(row.dataset.evilhack);
    else evilHackAllocAdd(row.dataset.evilhack, act === 'add' ? 1 : -1);
    updateUI();
  });

  var wishTabs = document.querySelectorAll('[data-wish-tab]');
  for (var wt = 0; wt < wishTabs.length; wt++){
    wishTabs[wt].addEventListener('click', function(){ wishTabSwitch(this.dataset.wishTab); });
  }
  /* v0.25.0：守矢奇迹 / 隙间微调面板内的子树切页 */
  var wishTreeTabs = document.querySelectorAll('[data-wish-tree]');
  for (var wtt = 0; wtt < wishTreeTabs.length; wtt++){
    wishTreeTabs[wtt].addEventListener('click', function(){ wishTreeSwitch(this.dataset.wishTree); });
  }
  var hackTabs = document.querySelectorAll('[data-hack-tab]');
  for (var htt = 0; htt < hackTabs.length; htt++){
    hackTabs[htt].addEventListener('click', function(){ hackTabSwitch(this.dataset.hackTab); });
  }

  var autoKillBox4 = E('adv-autokill4');
  if (autoKillBox4) autoKillBox4.addEventListener('change', function(){
    if (!TITANS[3]) return;
    titanState(TITANS[3]).autoKill = !!autoKillBox4.checked;
    pushAdvLog('自动退治 4 号泰坦：' + (autoKillBox4.checked ? '开启' : '关闭'), '');
  });

  var autoKillBox7 = E('adv-autokill7');
  if (autoKillBox7) autoKillBox7.addEventListener('change', function(){
    if (!TITANS[6]) return;
    titanState(TITANS[6]).autoKill = !!autoKillBox7.checked;
    pushAdvLog('自动退治 7 号泰坦：' + (autoKillBox7.checked ? '开启' : '关闭'), '');
  });

  var autoKillBox6 = E('adv-autokill6');
  if (autoKillBox6) autoKillBox6.addEventListener('change', function(){
    if (!TITANS[5]) return;
    titanState(TITANS[5]).autoKill = !!autoKillBox6.checked;
    pushAdvLog('自动退治 6 号泰坦：' + (autoKillBox6.checked ? '开启' : '关闭'), '');
  });

  var autoKillBox5 = E('adv-autokill5');
  if (autoKillBox5) autoKillBox5.addEventListener('change', function(){
    if (!TITANS[4]) return;
    titanState(TITANS[4]).autoKill = !!autoKillBox5.checked;
    pushAdvLog('自动退治 5 号泰坦：' + (autoKillBox5.checked ? '开启' : '关闭'), '');
  });
  /* —— 小神灵挂件 —— */
  var mgList = E('mg-list');
  if (mgList) mgList.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-mg-act]');
    if (!btn) return;
    var row = btn.closest('.mg-row');
    if (row) macToggle(row.dataset.mg);
  });

  /* —— 新手欢迎卡 —— */
  var wClose = E('btn-welcome-close');
  if (wClose) wClose.addEventListener('click', closeWelcome);
  var wOk = E('btn-welcome-ok');
  if (wOk) wOk.addEventListener('click', function(){
    closeWelcome();
    toast('祝你挂机愉快：先把灵力投进「基础修行」吧');
  });
  var wExport = E('btn-welcome-export');
  if (wExport) wExport.addEventListener('click', function(){
    closeWelcome();
    showView('settings');
    switchInfoPage('settings');
    updateUI();
    var box = E('exportBox');
    if (box) box.scrollIntoView({ block:'center' });
    toast('记得把存档字符串完整复制走');
  });
  var wRe = E('btn-welcome-reopen');
  if (wRe) wRe.addEventListener('click', openWelcome);
  var wMask = E('tut-welcome');
  if (wMask) wMask.addEventListener('click', function(ev){
    if (ev.target === wMask) closeWelcome();
  });

  /* —— 寻宝队 —— */
  var dgList = E('dg-list');
  if (dgList) dgList.addEventListener('click', function(ev){
    var btn = ev.target.closest('button[data-dg-act]');
    if (!btn) return;
    var row = btn.closest('.dg-row');
    if (!row) return;
    var id = row.dataset.dg;
    var act = btn.dataset.dgAct;
    if (act === 'up') diggerBuyUpgrade(id);
    else if (act === 'add') diggerStep(id, 1);
    else if (act === 'sub') diggerStep(id, -1);
    else if (act === 'cap') diggerCapOne(id);
  });
  var dgCap = E('btn-dg-cap');
  if (dgCap) dgCap.addEventListener('click', diggerCapAll);
  var dgStop = E('btn-dg-stop');
  if (dgStop) dgStop.addEventListener('click', function(){
    diggerPauseAll('手动暂停');
    toast('寻宝队已全部暂停');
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
      gameState.ui.shopQty = Math.min(SHOP_BATCH_LIMIT, n);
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

  /* v0.20.15：满级掉落过滤 —— 物品栏与冒险页各一个勾选框，改哪个都同步另一个 */
  var filterBoxInv = E('inv-filter-maxed');
  if (filterBoxInv) filterBoxInv.addEventListener('change', function(){
    setMaxedFilter(!!filterBoxInv.checked);
  });
  var filterBoxAdv = E('adv-filter-maxed');
  if (filterBoxAdv) filterBoxAdv.addEventListener('change', function(){
    setMaxedFilter(!!filterBoxAdv.checked);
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

  /* v0.25.0：点击任意绿色 [该怎么做?] / 帮助按钮 → 成就奖杯彩蛋「认真看说明书的好孩子」 */
  document.addEventListener('click', function(ev){
    var anyHelp = ev.target.closest('.tk-help-btn, .cook-help-btn, #evil-ngu-help-btn, [data-cook-help-btn], .btn-help');
    if (anyHelp && gameState.stats){
      gameState.stats.helpClicks = Math.min(9007199254740991, Math.max(0, intOf(gameState.stats.helpClicks)) + 1);
      if (typeof markAchFlag === 'function') markAchFlag('openedHelp');
    }
  }, true);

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
    var sel = gameState.inventory.selected;
    if (!sel){ toast('先选中一件物品'); return; }
    trashItem(sel.where, sel.key);   // v0.20.4：走垃圾桶同一套保护（锁定 / 已穿戴 / 高价值确认）
  });

  /* —— 垃圾桶：高价值二次确认弹窗 —— */
  var trashOk = E('btn-trash-ok');
  if (trashOk) trashOk.addEventListener('click', confirmTrash);
  var trashCancel = E('btn-trash-cancel');
  if (trashCancel) trashCancel.addEventListener('click', cancelTrash);
  var trashMask = E('trash-confirm');
  if (trashMask) trashMask.addEventListener('click', function(ev){
    if (ev.target === trashMask) cancelTrash();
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
    requestBuyPerk(btn.dataset.buyPerk);   // 高价 / 道具类会先弹确认
  });

  /* —— 圈钱小店：隐藏已购满项 —— */
  var hideOwnedBox = E('sellout-hide-owned');
  if (hideOwnedBox) hideOwnedBox.addEventListener('change', function(){
    gameState.ui.selloutHideOwned = !!hideOwnedBox.checked;
    updateSelloutView();
  });

  /* —— 圈钱小店：确认购买弹窗 —— */
  var apOk = E('btn-ap-confirm-ok');
  if (apOk) apOk.addEventListener('click', confirmPerkPurchase);
  var apCancel = E('btn-ap-confirm-cancel');
  if (apCancel) apCancel.addEventListener('click', cancelPerkPurchase);
  var apConfirmMask = E('ap-confirm');
  if (apConfirmMask) apConfirmMask.addEventListener('click', function(ev){
    if (ev.target === apConfirmMask) cancelPerkPurchase();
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
  if (saveBtn) saveBtn.addEventListener('click', function(){
    if (gameState.stats) gameState.stats.manualSaves = Math.min(9007199254740991, Math.max(0, intOf(gameState.stats.manualSaves)) + 1);
    if (typeof markAchFlag === 'function') markAchFlag('savedOnce');
    saveGame(false);
  });

  var loadBtn = E('btn-load-export');
  if (loadBtn) loadBtn.addEventListener('click', function(){
    showView('settings');
    updateUI();
  });

  E('btn-save').addEventListener('click', function(){
    if (gameState.stats) gameState.stats.manualSaves = Math.min(9007199254740991, Math.max(0, intOf(gameState.stats.manualSaves)) + 1);
    if (typeof markAchFlag === 'function') markAchFlag('savedOnce');
    saveGame(false);
  });

  /* 三个导出入口共用：本次真的编码成功才放行，否则中止并说明原因。
     旧版无论编码成没成都拿去复制 / 下载，等于把上一份旧档当最新备份交出去。 */
  function freshExportString(){
    refreshSettings(true);
    if (exportState && exportState.ok) return exportState.str;
    var why = (exportState && exportState.err) ? exportState.err : '未知原因';
    toast('导出失败：' + why + '（本次没有复制，也没有发首次导出奖励）');
    pushLog('导出失败：' + why + '（存档未更新，请先看「存档体积」与提示行）', 'bad');
    return null;
  }

  E('btn-export').addEventListener('click', function(){
    var str = freshExportString();
    if (!str) return;
    if (grantFirstExportReward()){
      str = freshExportString();          // 奖励会改档，必须重新生成
      if (!str) return;
    }
    copyText(str, '存档已生成并复制');
  });

  var dlBtn = E('btn-download-save');
  if (dlBtn) dlBtn.addEventListener('click', function(){
    var str = freshExportString();
    if (!str) return;
    if (grantFirstExportReward()){
      str = freshExportString();
      if (!str) return;
    }
    downloadSaveFile(str);
  });

  E('btn-copy').addEventListener('click', function(){
    var str = freshExportString();   // 导出串是节流生成的，复制前强制重算一次
    if (!str) return;
    if (grantFirstExportReward()){
      str = freshExportString();
      if (!str) return;
    }
    copyText(str, '已复制到剪贴板');
  });

  E('btn-refresh-export').addEventListener('click', function(){
    refreshSettings(true);
    if (exportState && exportState.ok) toast('存档字符串已刷新');
    else toast('刷新失败：' + ((exportState && exportState.err) || '未知原因') + '（文本框里仍是旧串）');
  });

  var msClose = E('btn-ms-close');
  if (msClose) msClose.addEventListener('click', closeMilestoneModal);
  var msMask = E('milestone-modal');
  if (msMask) msMask.addEventListener('click', function(ev){ if (ev.target === msMask) closeMilestoneModal(); });

  var chJump = E('btn-challenge-jump');
  if (chJump) chJump.addEventListener('click', function(){
    var card = E('challenge-card');
    if (card && card.scrollIntoView) card.scrollIntoView({ block:'center', behavior:'smooth' });
    toast('挑一个挑战，完成后 Number 原样奉还（取更高值）');
  });

  var redToggle = E('btn-reduce-toggle');
  if (redToggle) redToggle.addEventListener('click', function(){
    var list = E('r-reduction');
    if (!list) return;
    var hide = !list.hidden;
    list.hidden = hide;
    setText(redToggle, hide ? '展开' : '收起');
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

  /* v0.23.0：难度切换条（普通难度 / 邪恶难度二周目） */
  var btnDiffNormal = E('btn-diff-normal');
  if (btnDiffNormal) btnDiffNormal.addEventListener('click', function(){ requestSwitchDifficulty('normal'); });
  var btnDiffEvil = E('btn-diff-evil');
  if (btnDiffEvil) btnDiffEvil.addEventListener('click', function(){ requestSwitchDifficulty('evil'); });

  window.addEventListener('beforeunload', function(){
    try { saveGame(true); } catch (e) { /* 忽略 */ }
  });

  /* —— 后台 / 前台切换（v0.20.0）——
     visibilitychange / focus / pagehide / bfcache 四路共用一组处理函数：
     离开时立刻存档并记下时间点，回来时按真实时间差批量补算。 */
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) bgHandlers.hide();
    else bgHandlers.show();
  });

  /* 有些浏览器（含部分手机 WebView）只发 focus 不发 visibilitychange */
  window.addEventListener('focus', bgHandlers.show);

  /* 关页 / 进 bfcache：先落盘，避免下次读档少算一截 */
  window.addEventListener('pagehide', bgHandlers.hide);
  window.addEventListener('pageshow', function(ev){
    if (ev && ev.persisted) bgHandlers.show();
  });

  /* Page Lifecycle API（Chrome）：被系统冻结后再恢复 */
  document.addEventListener('resume', bgHandlers.show);
  document.addEventListener('freeze', bgHandlers.hide);
}

/* 后台 / 前台切换处理器（v0.23.1 审计 P1-05：提到模块级，bindEvents 只负责绑定事件）。
   时间差统一交给 settleElapsed() 结算，先更新 lastTickAt，连续触发时第二次 dt≈0 不会重复结算。 */
var bgHandlers = {
  /* 离开：结算从上次 tick 到现在的整段差值（短差走 stepGame，长差走 reconcileAway），写盘 */
  hide: function(){
    var now = Date.now();
    var dt = (now - lastTickAt) / 1000;
    lastTickAt = now;
    if (typeof dt === 'number' && isFinite(dt) && dt > 0){
      try { settleElapsed(dt); } catch (e){ /* 结算失败也不能挡住存档 */ }
    }
    saveAcc = 0;
    try { saveGame(true); } catch (e2){ /* 忽略 */ }
  },

  /* 回来：按真实时间差补齐（不足 0.5 秒也照常结算），然后刷新界面（不弹离线大窗） */
  show: function(){
    var now = Date.now();
    var away = (now - lastTickAt) / 1000;
    lastTickAt = now;
    var applied = 0;
    if (typeof away === 'number' && isFinite(away) && away > 0){
      try { applied = settleElapsed(away); } catch (e){ applied = 0; }
    }
    flashCatchUp(applied);
    saveAcc = 0;
    try { saveGame(true); } catch (e2){ /* 忽略 */ }
    updateUI();
  }
};

/* =========================================================
   v0.9.0 移动端 UI（顶部 HUD / 底部 Tab / 更多抽屉 / 输入栏气泡）
   这些节点在桌面端是 display:none !important，逻辑空转不占性能
   ========================================================= */
var mMq = (window.matchMedia ? window.matchMedia('(max-width: 860px)') : null);
function isMobileUI(){ return !mMq || mMq.matches; }

  var M_MORE_ITEMS = [
  { id:'ngu',       label:'NGU' },
  { id:'blood',     label:'红雾仪式' },
  { id:'sakura',    label:'西行妖' },
  { id:'money',     label:'怀表与赛钱' },
  { id:'diggers',   label:'寻宝队' },
  { id:'macguffins', label:'小神灵' },
  { id:'tsuku',     label:'付丧灵气' },
  { id:'quests',    label:'委托板' },
  { id:'cards',     label:'四季卡牌' },
  { id:'wish',      label:'信仰与奇迹' },
  { id:'market',    label:'能力卡黑市' },
  { id:'expShop',   label:'经验商店' },
  { id:'sellout',   label:'AP 商店' },
  { id:'trophies',  label:'成就奖杯' },
  { id:'rebirth',   label:'异变轮回' },
  { id:'challenge', label:'挑战模式', view:'rebirth', scroll:'challenge-card' },
  { id:'info',      label:'游戏信息' }
];

function mMoreLocked(item){
  if (item.id === 'challenge') return (typeof challengeUnlocked === 'function') ? !challengeUnlocked() : false;
  if (item.id === 'expShop' || item.id === 'sellout' || item.id === 'info') return false;
  /* 异变轮回与桌面同一套判定：第 5 关前锁死 */
  if (typeof isNavLocked === 'function') return isNavLocked(item.id);
  return false;
}

function mTitanReady(){
  for (var i = 0; i < TITANS.length; i++){
    var t = TITANS[i];
    if (typeof zoneUnlocked === 'function' && !zoneUnlocked(t.zone)) continue;
    if (titanState(t).cooldown <= 0) return true;
  }
  return false;
}

function buildMoreGrid(){
  var host = E('m-more-grid');
  if (!host) return;
  host.innerHTML = '';
  for (var i = 0; i < M_MORE_ITEMS.length; i++){
    var item = M_MORE_ITEMS[i];
    var btn = document.createElement('button');
    btn.className = 'm-more-item';
    btn.dataset.mmore = item.id;
    btn.innerHTML = '<span>' + item.label + '</span><i class="m-more-dot" hidden></i>';
    host.appendChild(btn);
  }
}

function syncMoreGrid(){
  var host = E('m-more-grid');
  if (!host) return;
  var nodes = host.querySelectorAll('.m-more-item');
  var view = gameState.ui.view;
  for (var i = 0; i < nodes.length; i++){
    var id = nodes[i].dataset.mmore;
    var item = null;
    for (var k = 0; k < M_MORE_ITEMS.length; k++) if (M_MORE_ITEMS[k].id === id) item = M_MORE_ITEMS[k];
    if (!item) continue;
    var locked = mMoreLocked(item);
    nodes[i].classList.toggle('locked', locked);
    /* 当前所在页高亮：面板收起后底部「更多」也要保持高亮（见 updateMobileUI） */
    nodes[i].classList.toggle('on', !locked && item.id === view);
    var dot = nodes[i].querySelector('.m-more-dot');
    if (dot) dot.hidden = locked || !moreItemHasReminder(item);
  }
}

/** 更多面板里某一项是否该亮提醒点：挑战提醒挂在「异变轮回」，泰坦提醒走冒险 Tab */
function moreItemHasReminder(item){
  if (!item) return false;
  if (item.id === 'rebirth') return challengeReady();
  return false;
}

/** 挑战是否可发起（已解锁、且当前没有进行中的挑战） */
function challengeReady(){
  if (typeof challengeUnlocked !== 'function' || !challengeUnlocked()) return false;
  if (typeof challengeActiveChallenge === 'function' && challengeActiveChallenge()) return false;
  return true;
}

function openMore(ev){
  var box = E('m-more'), mask = E('m-more-mask');
  if (!box) return;
  rememberOverlayOpener((ev && ev.currentTarget) || document.querySelector('[data-mtab="more"]'));
  syncMoreGrid();
  box.hidden = false;
  if (mask) mask.hidden = false;
  updateMobileUI();
}
function closeMore(){
  var box = E('m-more'), mask = E('m-more-mask');
  if (box) box.hidden = true;
  if (mask) mask.hidden = true;
  updateMobileUI();
}

function toggleLeftDrawer(force, ev){
  var open = (typeof force === 'boolean') ? force : !document.body.classList.contains('m-left-open');
  if (open && ev && ev.currentTarget) rememberOverlayOpener(ev.currentTarget);
  document.body.classList.toggle('m-left-open', open);
  var mask = E('m-left-mask');
  if (mask) mask.hidden = !open;
  var btn = E('btn-m-left');
  if (btn) btn.textContent = open ? '▲ 收起' : '▼ 详情';
}

function toggleQMore(force, ev){
  var box = E('m-qmore');
  if (!box) return;
  var open = (typeof force === 'boolean') ? force : box.hidden;
  if (open && ev && ev.currentTarget) rememberOverlayOpener(ev.currentTarget);
  box.hidden = !open;
  var btn = E('btn-qmore');
  if (btn) btn.textContent = open ? '收起▴' : '更多▾';
}

/** 自定义数量按钮在移动端挪进气泡层，回到桌面再挪回原位 */
var mCustomHome = null;
function syncQuickCustomPlacement(){
  var span = E('quick-custom');
  var pop = E('m-qmore');
  if (!span || !pop) return;
  if (!mCustomHome) mCustomHome = { parent: span.parentNode, next: span.nextSibling };
  if (isMobileUI()){
    if (span.parentNode !== pop) pop.appendChild(span);
  } else {
    if (span.parentNode !== mCustomHome.parent){
      mCustomHome.parent.insertBefore(span, mCustomHome.next);
    }
    toggleQMore(false);
  }
}

function buildQMore(){
  var box = E('m-qmore');
  if (!box || box.dataset.built) return;
  box.dataset.built = '1';
  box.innerHTML =
    '<div class="m-qmore-row"><span>数量</span>' +
      '<button class="btn btn-mini" data-quick="10">10</button>' +
      '<button class="btn btn-mini" data-quick="100">100</button>' +
      '<button class="btn btn-mini" data-quick="1000">1000</button>' +
    '</div>' +
    '<div class="m-qmore-row"><span>预设</span>' +
      '<button class="btn btn-mini" data-preset="quarter">1/4</button>' +
      '<button class="btn btn-mini" data-preset="spareHalf">空余1/2</button>' +
    '</div>' +
    '<div class="m-qmore-row"><span>回收</span>' +
      '<button class="btn btn-mini" id="m-btn-reclaim-magic">魔力</button>' +
      '<button class="btn btn-mini" id="m-btn-reclaim-faith">信仰</button>' +
      '<button class="btn btn-mini" id="m-btn-hotkeys">?</button>' +
    '</div>';
}

function buildMobileUI(){
  if (!E('m-hud')) return;
  buildMoreGrid();
  buildQMore();
  syncQuickCustomPlacement();

  var tabs = E('m-tabbar');
  if (tabs){
    /* 每个 Tab 补一个提醒点：泰坦苏醒时冒险 Tab 亮，隐藏页有提醒时「更多」亮 */
    var tabNodes = tabs.querySelectorAll('.m-tab');
    for (var ti = 0; ti < tabNodes.length; ti++){
      if (!tabNodes[ti].querySelector('.m-tab-dot')){
        var td = document.createElement('i');
        td.className = 'm-tab-dot';
        td.hidden = true;
        tabNodes[ti].appendChild(td);
      }
    }
    tabs.addEventListener('click', function(ev){
      var b = ev.target.closest('[data-mtab]');
      if (!b) return;
      var key = b.dataset.mtab;
      if (key === 'more'){ openMore({ currentTarget: b }); return; }
      closeMore();
      showView(key);
      updateUI();
    });
  }

  var grid = E('m-more-grid');
  if (grid) grid.addEventListener('click', function(ev){
    var b = ev.target.closest('[data-mmore]');
    if (!b) return;
    var id = b.dataset.mmore;
    var item = null;
    for (var k = 0; k < M_MORE_ITEMS.length; k++) if (M_MORE_ITEMS[k].id === id) item = M_MORE_ITEMS[k];
    if (!item) return;
    if (mMoreLocked(item)){ toast('尚未解锁'); return; }
    closeMore();
    showView(item.view || item.id);
    updateUI();
    if (item.scroll){
      var el = E(item.scroll);
      if (el && el.scrollIntoView) el.scrollIntoView({ block:'center' });
    }
  });

  var closeBtn = E('btn-m-more-close');
  if (closeBtn) closeBtn.addEventListener('click', closeMore);
  var mask = E('m-more-mask');
  if (mask) mask.addEventListener('click', closeMore);

  /* 属性抽屉的遮罩：点一下关闭（之前只有视觉遮罩，点不掉） */
  var leftMask = E('m-left-mask');
  if (leftMask) leftMask.addEventListener('click', function(){ toggleLeftDrawer(false, null); restoreOverlayFocus(); });

  var leftBtn = E('btn-m-left');
  if (leftBtn) leftBtn.addEventListener('click', function(ev){ toggleLeftDrawer(undefined, ev); });

  var shopBtn = E('btn-m-shop');
  if (shopBtn) shopBtn.addEventListener('click', function(){ closeMobileOverlays(); showView('expShop'); updateUI(); });
  var rbBtn = E('btn-m-rebirth');
  if (rbBtn) rbBtn.addEventListener('click', function(){
    if (!rebirthUnlocked()){ toast('历史击败第 ' + REBIRTH_UNLOCK_STAGE + ' 关后解锁异变轮回'); return; }
    closeMobileOverlays();
    showView('rebirth');
    updateUI();
  });

  var qBtn = E('btn-qmore');
  if (qBtn) qBtn.addEventListener('click', function(ev){ ev.stopPropagation(); toggleQMore(undefined, ev); });

  var qBox = E('m-qmore');
  if (qBox) qBox.addEventListener('click', function(ev){
    if (ev.target.closest('#m-btn-reclaim-magic')){ reclaimMagic(); updateUI(); toggleQMore(false); return; }
    if (ev.target.closest('#m-btn-reclaim-faith')){ reclaimFaith(); updateUI(); toggleQMore(false); return; }
    if (ev.target.closest('#m-btn-hotkeys')){ openHotkeyModal(); toggleQMore(false); return; }
    var q = ev.target.closest('button[data-quick], button[data-preset], button[data-custom], button[data-custom-edit]');
    if (q) toggleQMore(false);
  });

  document.addEventListener('click', function(ev){
    var box = E('m-qmore');
    if (!box || box.hidden) return;
    if (ev.target.closest('#m-qmore') || ev.target.closest('#btn-qmore')) return;
    toggleQMore(false);
  });

  if (mMq && mMq.addEventListener){
    mMq.addEventListener('change', function(){
      /* 跨断点：浮层全部收起，两侧 HUD 立刻用最新数据重画 */
      closeMore();
      toggleLeftDrawer(false);
      toggleQMore(false);
      var leftMask = E('m-left-mask');
      if (leftMask) leftMask.hidden = true;
      overlayOpener = null;
      syncQuickCustomPlacement();
      updateUI();
      updateMobileUI();
    });
  }
}

/* 移动端 HUD 缓存：DOM 引用 + updateUI 已经算好的属性，避免每 tick 重算整套派生值 */
var mRefs = null;
var uiCache = null;

function mRef(id){
  if (!mRefs) mRefs = {};
  if (!mRefs[id] || !document.contains(mRefs[id])) mRefs[id] = E(id);
  return mRefs[id];
}

function updateMobileUI(){
  /* 桌面断点：整段跳过（节点本来就是 display:none，算也是白算） */
  if (!isMobileUI()) return;
  var hud = mRef('m-hud');
  if (!hud) return;

  /* 优先复用 updateUI 本帧算好的值；被单独调用时再自己算一份兜底 */
  var c = uiCache;
  var e = gameState.energy;
  var eIdle = c ? c.eIdle : e.idle;
  var eCap = c ? c.eCap : energyCapEff();
  setText(mRef('m-e-idle'), fmt(eIdle));
  setText(mRef('m-e-cap'), fmt(eCap));
  setWidth(mRef('m-e-fill'), eCap > 0 ? Math.min(100, (eIdle / eCap) * 100) : 0);

  var mWrap = mRef('m-magic-wrap');
  if (mWrap){
    var magicOn = c ? c.magicOn : ((typeof magicUnlocked === 'function') && magicUnlocked());
    mWrap.hidden = !magicOn;
    if (magicOn){
      var mIdle = c ? c.mIdle : gameState.magic.idle;
      var mCap = c ? c.mCap : magicCapEff();
      setText(mRef('m-m-idle'), fmt(mIdle));
      setText(mRef('m-m-cap'), fmt(mCap));
      setWidth(mRef('m-m-fill'), mCap > 0 ? Math.min(100, (mIdle / mCap) * 100) : 0);
    }
  }

  var fWrap = mRef('m-faith-wrap');
  if (fWrap){
    var faithOn = c ? c.faithOn : ((typeof faithUnlocked === 'function') && faithUnlocked());
    fWrap.hidden = !faithOn;
    if (faithOn){
      var fIdle = c ? c.fIdle : gameState.faith.idle;
      var fCap = c ? c.fCap : faithCapEff();
      setText(mRef('m-f-idle'), fmt(fIdle));
      setText(mRef('m-f-cap'), fmt(fCap));
      setWidth(mRef('m-f-fill'), fCap > 0 ? Math.min(100, (fIdle / fCap) * 100) : 0);
    }
  }

  var tot = c ? c : getTotals();
  setText(mRef('m-atk'), fmt(tot.atk));
  setText(mRef('m-def'), fmt(tot.def));
  setText(mRef('m-hp'), fmt(c ? c.hp : gameState.combat.playerHp));
  setText(mRef('m-num'), '×' + fmtMultPrec(c ? c.number : getNumberMult()));
  setText(mRef('m-exp'), fmt(c ? c.exp : gameState.exp.current));

  /* 底部 Tab 高亮：更多菜单里的页面（寻宝队等）收起面板后仍高亮「更多」 */
  var view = gameState.ui.view;
  var moreOpen = !!(E('m-more') && !E('m-more').hidden);
  var viewInMore = false;
  for (var mi = 0; mi < M_MORE_ITEMS.length; mi++){
    var it = M_MORE_ITEMS[mi];
    if (it.id === 'challenge') continue;
    if (it.id === view) viewInMore = true;
  }
  var tabs = document.querySelectorAll('#m-tabbar .m-tab');
  for (var i = 0; i < tabs.length; i++){
    var key = tabs[i].dataset.mtab;
    var on;
    if (key === 'more') on = moreOpen || viewInMore;
    else on = !moreOpen && (view === key);
    tabs[i].classList.toggle('on', !!on);

    var dot = tabs[i].querySelector('.m-tab-dot');
    if (dot){
      if (key === 'adventure') dot.hidden = !mTitanReady();
      else if (key === 'more') dot.hidden = !(challengeReady() || mTitanReady());
      else dot.hidden = true;
    }
  }

  /* 面板开着时也要跟着解锁进度刷新灰显/提示点（跨过关卡自动更新） */
  if (moreOpen) syncMoreGrid();
}

function init(){
  /* 启动流程整体兜底：任何一步构造失败都不该让循环与事件绑定一起停摆 */
  try {
  loadGame();
  enforceAllocCaps();   // v0.20.10：旧档超出硬上限的分配与积压进度先收回来
  if (typeof checkLegacyAchievements === 'function') checkLegacyAchievements(true);   // 旧 31 项成就：旧档补发（静默，不刷屏）
  if (typeof checkAchievements === 'function') checkAchievements(true);   // v0.25.0：36 项奖杯墙：旧档追溯点亮并补发 AP
  assertDataTables();        // 成就/判定表对齐检查（开发期发现问题，正式运行只打日志）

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
  if (typeof buildTrophyUI === 'function') buildTrophyUI();
  buildChallengeUI();
  if (typeof buildMarketUI === 'function') buildMarketUI();
  bindEvents();
  bindGlobalHotkeys();
  initTooltips();
  var faithBarEl = E('faith-bar');
  if (faithBarEl) faithBarEl.setAttribute('data-tip', 'faith');
  buildMobileUI();
  buildDiggerUI();
  buildMacguffinUI();
  buildQuestList();
  buildHelpButtons();
  refreshTutorial();
  markShopMult();
  markNumFmt();
  syncQolInventory();
  updateLoadoutBar();

  syncCheckboxes();
  refreshIdle();
  clampResourcesToCaps();   // 读档后先裁一次：旧档可能停在上限之上（v0.19.0）
  syncBossState();
  showView(gameState.ui.view);
  updateUI();
  renderSaveStamp();

  if (pendingOffline){
    showOfflineReport(pendingOffline);
    pendingOffline = null;
  }

  } catch (err){
    /* 构造期异常：留痕 + 提示，但下面仍然启动主循环，避免整个页面变成死壳 */
    if (window.console && console.error) console.error('[init]', err);
    try { toast('启动时有一处失败，已跳过：' + (err && err.message ? err.message : err)); } catch (e2){ /* 忽略 */ }
  }

  lastTickAt = Date.now();
  setInterval(loop, TICK_MS);
}

/** 数据表一致性检查：成就表加了条目但忘了写判定函数时，这里会先喊出来 */
function assertDataTables(){
  try {
    if (typeof ACHIEVEMENTS === 'undefined' || typeof ACH_CHECKS === 'undefined') return;
    var missing = [];
    for (var i = 0; i < ACHIEVEMENTS.length; i++){
      if (!ACH_CHECKS[ACHIEVEMENTS[i].id]) missing.push(ACHIEVEMENTS[i].id);
    }
    if (missing.length && window.console && console.warn){
      console.warn('[achievements] 缺少判定函数：' + missing.join(', '));
    }
    /* v0.25.0：奖杯墙 36 项必须逐项有判定函数，否则永远点不亮 */
    if (typeof TROPHIES !== 'undefined' && typeof TROPHY_CHECKS !== 'undefined'){
      var troMissing = [];
      for (var j = 0; j < TROPHIES.length; j++){
        if (!TROPHY_CHECKS[TROPHIES[j].id]) troMissing.push(TROPHIES[j].id);
      }
      if (troMissing.length && window.console && console.warn){
        console.warn('[trophies] 缺少判定函数：' + troMissing.join(', '));
      }
    }
    /* v0.26.0：能力卡黑市 10 张卡 / 邪恶 50 关 / 12 号泰坦 / 17 档灵石数据对齐 */
    if (typeof MARKET_CARDS !== 'undefined' && MARKET_CARDS.length !== 10 && window.console && console.warn){
      console.warn('[market] 能力卡数量不是 10：' + MARKET_CARDS.length);
    }
    if (typeof EVIL_BOSS_COUNT === 'number' && EVIL_BOSS_COUNT !== 50 && window.console && console.warn){
      console.warn('[evil] 邪恶关卡数不是 50：' + EVIL_BOSS_COUNT);
    }
    if (typeof TITANS !== 'undefined' && TITANS.length !== 12 && window.console && console.warn){
      console.warn('[titans] 泰坦数量不是 12：' + TITANS.length);
    }
    if (typeof BOOST_TIERS !== 'undefined' && BOOST_TIERS.length !== 17 && window.console && console.warn){
      console.warn('[stones] 灵石档位数不是 17：' + BOOST_TIERS.length);
    }
  } catch (e){ /* 检查本身不该影响启动 */ }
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
  var filterIv = E('inv-filter-maxed');
  if (filterIv) filterIv.checked = !!gameState.inventory.filterMaxed;
  var filterAdv = E('adv-filter-maxed');
  if (filterAdv) filterAdv.checked = !!gameState.inventory.filterMaxed;
}

try {
  init();
} catch (err){
  /* 最后的救生索：init 之外还有异常时，至少保证调试入口可访问 */
  if (window.console && console.error) console.error('[boot]', err);
}

/* 调试入口：控制台可使用 ngu.state() 查看存档对象 */
window.ngu = {
  state: function(){ return gameState; },
  save: function(){ return saveGame(false); },
  reset: hardReset,
  version: VERSION
};
