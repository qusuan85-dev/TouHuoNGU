/* =========================================================
   js/systems.js —— NGU / 红雾仪式 / 西行妖 / 挑战 / 怀表 / 赛钱箱 / 信仰与奇迹微调
   ========================================================= */

/* ---------- v0.23.0 邪恶难度专属：邪恶 NGU（11 项）/ 邪恶挑战（2 项）别名 ----------
   data/systems.js 已先加载；这里取别名（同普通 NGU_DEFS 的用法），并全部带兜底，
   避免数据文件尚未导出时整段脚本 ReferenceError。 */
var EVIL_NGU_DEFS        = (window.GAME_DATA && window.GAME_DATA.EVIL_NGU_DEFS) ? window.GAME_DATA.EVIL_NGU_DEFS : [];
var EVIL_NGU_MAGIC_DEFS  = (window.GAME_DATA && window.GAME_DATA.EVIL_NGU_MAGIC_DEFS) ? window.GAME_DATA.EVIL_NGU_MAGIC_DEFS : [];
var EVIL_CHALLENGES      = (window.GAME_DATA && window.GAME_DATA.EVIL_CHALLENGES) ? window.GAME_DATA.EVIL_CHALLENGES : [];
var EVIL_NGU_UNLOCK_STAGE = (window.GAME_DATA && typeof window.GAME_DATA.EVIL_NGU_UNLOCK_STAGE === 'number') ? window.GAME_DATA.EVIL_NGU_UNLOCK_STAGE : 3;
var EVIL_CHAL_UNLOCK_STAGE = (window.GAME_DATA && typeof window.GAME_DATA.EVIL_CHAL_UNLOCK_STAGE === 'number') ? window.GAME_DATA.EVIL_CHAL_UNLOCK_STAGE : 10;

/* ---------- v0.24.0 夜雀食堂（Cooking）数据别名（data/systems.js 已先加载，全部带兜底） ---------- */
var COOKING_CONFIG = (window.GAME_DATA && window.GAME_DATA.COOKING_CONFIG) ? window.GAME_DATA.COOKING_CONFIG
  : { unlockEvilStage:12, baseDurationSec:7200, maxOfflineMeals:1000, eatMinProgress:0.10, recipeMin:0, recipeMax:10, recipeDefault:5 };
var COOKING_MEALS = (window.GAME_DATA && window.GAME_DATA.COOKING_MEALS) ? window.GAME_DATA.COOKING_MEALS : [];
var COOKING_INGREDIENTS = (window.GAME_DATA && window.GAME_DATA.COOKING_INGREDIENTS) ? window.GAME_DATA.COOKING_INGREDIENTS : [];
var COOKING_UPGRADES = (window.GAME_DATA && window.GAME_DATA.COOKING_UPGRADES) ? window.GAME_DATA.COOKING_UPGRADES : [];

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
  /* v0.23.0：邪恶灵力 NGU 的分配同样吃闲置灵力，一并回收（不动等级与进度） */
  if (gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    for (var ek in gameState.evil.ngus.alloc){
      var evA = numOr(gameState.evil.ngus.alloc[ek], 0);
      refund += evA;
      gameState.evil.ngus.alloc[ek] = 0;
    }
  }
  refreshIdle();
  if (refund > 0) toast('已回收 ' + fmt(refund) + ' 点灵力');
  else toast('当前没有已分配的灵力');
}

/* ---------- v0.24.0：邪恶禁魔试炼 —— 魔力分配封印统一守卫 ---------- */
function magicSealedNow(){
  if (typeof challengeBonus !== 'function') return false;
  var cb = challengeBonus();
  return !!(cb && cb.magicSealed);
}
/** 封印中返回 true 并弹提示；调用方直接 return 即可 */
function nguSealBlock(){
  if (!challengeBonus().nguSealed) return false;
  toast('断网修行中禁止分配 NGU');
  return true;
}

function magicSealBlock(){
  if (!magicSealedNow()) return false;
  toast('【邪恶禁魔试炼中】魔力分配暂时封印，达成目标关卡后自动解封');
  return true;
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
  /* 不用 |0：那是 32 位截断，等级/数值一大就翻负 */
  return nguLevelCost(def, t.level);
}

function nguMagicEffects(){
  var out = { bloodPct:0, expPct:0, cdPct:0, sakuraPct:0, boostPct:0 };
  var cbM = challengeBonus();
  /* 琪露诺智商挑战：NGU 全线停摆；v0.24.0 邪恶断网修行 / 邪恶禁魔试炼：魔力 NGU 倍率锁 1 */
  if (cbM.nguDisabled || cbM.nguSealed || cbM.magicSealed) return out;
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
  /* v0.24.0：邪恶断网修行 / 邪恶禁魔试炼期间魔力 NGU 进度暂停 */
  var cbP = challengeBonus();
  if (cbP.nguSealed || cbP.magicSealed) return;
  var rate = magicNguSecRate();

  for (var i = 0; i < NGU_MAGIC_DEFS.length; i++){
    var id = NGU_MAGIC_DEFS[i].id;
    var t = gameState.nguMagic[id];
    if (!t || t.alloc <= 0) continue;

    advanceCapped(t, rate, dt, function(){ return nguMagicCost(id); });
  }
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
  if (typeof buildEvilNguUI === 'function') buildEvilNguUI();
}

/** AP「NGU 智能挂机芯片」：达标后停投并顺流给下一条 */
function qolNguTarget(){ return selloutHas('ngu_target'); }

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
  /* v0.24.0：邪恶断网修行时全部 NGU 暂停；邪恶禁魔试炼时魔力 NGU 链暂停 */
  var cbT = (typeof challengeBonus === 'function') ? challengeBonus() : null;
  if (cbT && cbT.nguSealed) return;
  var leftOver = 0;
  var chains = [
    { defs: NGU_DEFS, store: gameState.ngu, refresh: refreshIdle,
      capOf: function(id){ return allocCapFor(nguCost(id), nguSecRate()); } },
    (cbT && cbT.magicSealed) ? null : { defs: NGU_MAGIC_DEFS, store: gameState.nguMagic, refresh: refreshMagicIdle,
      capOf: function(id){ return allocCapFor(nguMagicCost(id), magicNguSecRate()); } }
  ];

  for (var c = 0; c < chains.length; c++){
    if (!chains[c]) continue;
    var defs = chains[c].defs;
    var store = chains[c].store;
    var moved = false;

    for (var i = 0; i < defs.length; i++){
      var id = defs[i].id;
      var cur = store[id];
      if (!cur) continue;
      /* 不用 |0：等级到 2^31 会翻成负数，达标判定永远不成立，灵力会一直卡在这条上 */
      var curTarget = intOf(cur.target);
      if (!curTarget || intOf(cur.alloc) <= 0) continue;
      if (intOf(cur.level) < curTarget) continue;

      var give = cur.alloc;
      cur.alloc = 0;

      /* 先往后找，再从头找 */
      var targets = [];
      for (var j = i + 1; j < defs.length; j++) targets.push(defs[j].id);
      for (var k = 0; k < i; k++) targets.push(defs[k].id);

      for (var x = 0; x < targets.length; x++){
        var nt = store[targets[x]];
        if (!nt) continue;
        var ntTarget = intOf(nt.target);
        if (ntTarget && intOf(nt.level) >= ntTarget) continue;
        /* v0.20.10：接收方也只能收到自己的硬上限，多的留在闲置池 */
        var ntCap = chains[c].capOf(targets[x]);
        var ntRoom = Math.max(0, ntCap - numOr(nt.alloc, 0));
        var ntGive = Math.min(give, ntRoom);
        if (ntGive <= 0) continue;
        nt.alloc = numOr(nt.alloc, 0) + ntGive;
        give -= ntGive;
        moved = true;
        if (give <= 0) break;
      }
      if (give > 0) leftOver += give;   // 全都在上限上：剩下的回闲置池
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
      '<button class="btn btn-cap" data-act="cap" data-tip="cap-btn" title="补足到每 0.1 秒 1 次">上限</button>';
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
  if (dir > 0 && nguSealBlock()) return;
  if (!nguMagicUnlocked()) return;
  if (magicSealBlock()) return;
  var t = gameState.nguMagic[id];
  if (!t) return;

  if (dir > 0){
    var idle = Math.floor(gameState.magic.idle);
    if (idle < 1){ toast('没有闲置魔力'); return; }
    /* v0.20.12：同灵力 NGU —— 允许超额预投，只有「上限」按钮做精准截断 */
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
  if (nguSealBlock()) return;
  if (!nguMagicUnlocked()) return;
  if (magicSealBlock()) return;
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
  if (dir > 0 && nguSealBlock()) return;
  if (!nguUnlocked()) return;

  var t = gameState.ngu[id];
  var e = gameState.energy;

  if (dir > 0){
    var idle = Math.floor(e.idle);
    if (idle < 1){ toast('没有闲置灵力可分配'); return; }
    /* v0.20.12：+ 只受「输入框数值」与「闲置灵力」限制，不再被当前等级的单 tick 上限截断。
       NGU 的成本随等级涨，超额预投的灵力会在升级后自动变成满速，这是原版的玩法核心。 */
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
  if (nguSealBlock()) return;
  if (!nguUnlocked()) return;
  var t = gameState.ngu[id];
  if (!t) return;

  var need = tickNeed(nguCost(id), nguSecRate());
  var def = nguDefAny(id);

  applyCapExact(t, need, gameState.energy.idle, def ? def.name : 'NGU', refreshIdle);
}

function updateNGUView(){
  var sealed = challengeBonus().nguSealed;
  setText(E('ngu-speed'), sealed ? '封印中' : '+' + fmtRate(nguSpeedBonus() * 100) + '%');

  var magicOn = nguMagicUnlocked();
  var tabMagic = E('ngu-tab-magic');
  if (tabMagic) tabMagic.disabled = !magicOn;
  if (!magicOn && nguTab === 'magic') switchNguTab('energy');

  var spreadE = E('btn-ngu-spread-energy');
  if (spreadE) spreadE.disabled = !nguUnlocked();
  var spreadM = E('btn-ngu-spread-magic');
  if (spreadM) spreadM.disabled = !magicOn;

  updateNguList(NGU_DEFS, 'energy', sealed);
  updateNguList(NGU_MAGIC_DEFS, 'magic', sealed);
  /* v0.23.0：邪恶 NGU 子标签 + 11 行；只改文字 / 进度 / disabled，不重建 DOM */
  if (typeof updateEvilNguView === 'function') updateEvilNguView();
}

function updateNguList(defs, mode, sealed){
  var isMagic = (mode === 'magic');
  var idle = Math.floor(isMagic ? gameState.magic.idle : gameState.energy.idle);
  var state = isMagic ? gameState.nguMagic : gameState.ngu;

  var qolTarget = qolNguTarget();
  /* v0.20.9：基础速率每帧只求一次，别逐行重复计算 */
  var nguBaseRate = isMagic ? magicNguSecRate() : nguSecRate();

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

    /* 三态：≥4 级/秒锁满条；到达分配硬上限时写「单 tick 满速 · 10 级/秒」 */
    var nguRate = nguBaseRate * t.alloc;
    var nguCap = allocCapFor(cost, nguBaseRate);
    var nguAtCap = nguCap > 0 && t.alloc >= nguCap;
    var nguState = speedStateOf(cost, nguBaseRate, t.alloc);
    var nguFull = nguState !== 'pct';
    if (nguFull) pct = 100;

    var nguStateTxt = nguAtCap ? capSpeedLabel('级/秒')
                    : nguState === 'fast' ? ('高速 · ' + fmtSpeedPerSec(cost > 0 ? Math.min(nguRate, cost / TICK_SEC) / cost : 0) + ' 级/秒')
                    : pct.toFixed(1) + '%';

    setText(refs.label, def.name + '　' + def.short + '　' + nguStateTxt);
    refs.node.classList.toggle('fullspeed', nguFull);
    setText(refs.lv, 'Lv.' + t.level);
    setText(refs.effect, sealed ? '封印中 ×1' : nguEffectText(def.id, t.level));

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
    setBar(refs.fill, pct, nguFull);

    /* v0.20.12：满速也照样能加（预投），只有「上限」负责精准截断 */
    refs.add.disabled = idle < 1;
    refs.add.title = sealed ? '断网修行中禁止分配 NGU' : nguAtCap ? '已满速，仍可预投（升级后自动用上）' : (isMagic ? '分配魔力' : '分配灵力');
    refs.cap.title = sealed ? '断网修行中禁止分配 NGU' : '补足到每 0.1 秒 1 次';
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
  return unlockBestStage() >= SAKURA_UNLOCK_STAGE;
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
  return unlockBestStage() >= def.unlockStage;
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

/** 食用收益预览（不应用） */
function fruitRewardInfo(def, t){
  var s = fruitScale(t);

  if (def.type === 'energy') return { label:'灵力上限', value:'+' + fmt(Math.floor(15 * s)) };
  if (def.type === 'exp')    return { label:'EXP', value:'+' + fmt(Math.floor(8 * s * expGainMul())) };
  if (def.type === 'body'){
    var v = Math.floor(6 * s);
    return { label:'冒险力量 / 韧性', value:'+' + fmt(v) + ' / +' + fmt(v) };
  }
  if (def.type === 'blood')  return { label:'红雾', value:'+' + fmt(Math.floor(300 * s * bloodYieldRaw())) };
  if (def.type === 'luck')   return { label:'永久掉率', value:'+' + (0.5 * t).toFixed(1) + '% · +1 颗' + stoneTierDef(highestStoneTier()).name };
  if (def.type === 'void')   return { label:'本轮 Number', value:'×' + fmtMult(1 + 0.15 * s) };
  return { label:'', value:'' };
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
  var bonusSeed = shopSakuraSeedFlat();   // 经验商店：种子丰收（每级 +1 颗）

  if (mode === 'seed'){
    gained = Math.floor(10 * s * sakuraSeedMul()) + bonusSeed;
    gameState.sakura.seeds += gained;
    st.maturity = 0;
    pushAdvLog('西行妖：' + def.name + ' 转成 ' + gained + ' 颗种子', 'good');
  } else {
    var info = applyFruitReward(def, t);
    gained = Math.floor(3 * s * sakuraSeedMul()) + bonusSeed;
    gameState.sakura.seeds += gained;
    st.maturity = 0;
    pushAdvLog('西行妖：食用 ' + def.name + '（' + info.label + ' ' + info.value + '），+' + gained + ' 颗种子', 'good');
  }

  return true;
}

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
      /* v0.20.5：剩余时间必须除以同一条生长倍率，否则催熟买了也看不出变化 */
      var growMul = Math.max(0.0001, sakuraSpeedMul());
      var remain = (next - st.maturity) * SAKURA_GROWTH / growMul;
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
function getNguBonus(level, rate, lateGrowth){
  var L = Math.max(0, Math.floor(level || 0));
  var r = rate || 0;
  if (L <= NGU_SOFT_CAP) return L * r;
  if (L <= NGU_SOFT_CAP2){
    return NGU_SOFT_CAP * r + 2.2 * r * Math.pow(L - NGU_SOFT_CAP, 0.65);
  }
  var at1000 = NGU_SOFT_CAP * r + 2.2 * r * Math.pow(NGU_SOFT_CAP2 - NGU_SOFT_CAP, 0.65);
  var lateLevels = L - NGU_SOFT_CAP2;
  var extra = lateGrowth ? 32 * Math.log1p(lateLevels / NGU_SOFT_CAP2) : 0;
  return at1000 + r * (1.5 * Math.pow(lateLevels, 0.40) + extra);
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
  return getNguBonus(level, def.rate || 0, def.lateGrowth);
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
  if (gameState.ngu && gameState.ngu[id]) return Math.floor(numOr(gameState.ngu[id].level, 0));
  if (gameState.nguMagic && gameState.nguMagic[id]) return Math.floor(numOr(gameState.nguMagic[id].level, 0));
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
  var L = Math.floor(numOr(level, 0));
  if (L > NGU_SOFT_CAP2) return 2;
  if (L > NGU_SOFT_CAP) return 1;
  return 0;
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
  /* v0.21.3：基础冷却 60 分钟，每级 -5 分钟（满级 35 分钟），单次属性 +20%/级 */
  out.pillCd = Math.max(35 * 60, BLOOD_PILL_CD - a * 300);
  out.pillGain = 1 + a * 0.20;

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

/** 西行妖生长倍率（樱花催熟 NGU + 樱树血肥科技 + 经验商店催熟） */
function sakuraSpeedMul(){
  var pct = (nguMagicEffects().sakuraPct || 0) + bloodPerkEffects().sakuraPct;
  return (1 + pct / 100) * shopSakuraGrowMul();
}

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
    node.title = '单次需 ' + fmt(def.cost) + ' 进度 · 每次产出 ' + def.yield + ' 红雾（成本固定）';
    node.innerHTML =
      '<div class="pbar">' +
        '<i data-f="fill"></i>' +
        '<span class="plabel"><span data-f="label">' + def.name + '</span></span>' +
      '</div>' +
      '<div class="tcell" data-f="lvbox"><b data-f="lv">0 次</b><br><span class="tiny">+' + def.yield + ' / 次</span></div>' +
      '<div class="tcell" data-f="allocbox"><b data-f="alloc">0</b><br><span class="tiny">已分配</span></div>' +
      '<button class="btn btn-sq" data-act="add" title="分配魔力">+</button>' +
      '<button class="btn btn-sq" data-act="sub" title="回收魔力">−</button>' +
      '<button class="btn btn-cap" data-act="cap" data-tip="cap-btn" title="补足到每 0.1 秒 1 次">上限</button>';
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
  if (magicSealBlock()) return;
  var t = gameState.blood.rituals[id];
  if (!ritualUnlocked(id)) return;

  if (dir > 0){
    var idle = Math.floor(gameState.magic.idle);
    if (idle < 1){ toast('没有闲置魔力'); return; }
    var cap = allocCapFor(ritualCost(id), ritualSecRate());
    var room = cap - t.alloc;
    if (room <= 0){ toast('「' + ritualDef(id).name + '」已达上限（每 0.1 秒 1 次）'); return; }
    var add = Math.min(ritualAmountFor(id, 1), idle, room);
    if (add < 1) add = Math.min(1, idle, room);
    t.alloc += add;
  } else {
    if (t.alloc < 1) return;
    t.alloc = Math.max(0, t.alloc - Math.min(ritualAmountFor(id, -1), t.alloc));
  }
  refreshMagicIdle();
}

function ritualCap(id){
  if (!magicUnlocked()) return;
  if (magicSealBlock()) return;
  var t = gameState.blood.rituals[id];
  var need = tickNeed(ritualCost(id), ritualSecRate());
  var diff = need - t.alloc;

  if (diff <= 0){ toast('已经达到单 tick 目标（继续加点仍会更快）'); return; }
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
  /* v0.23.0：邪恶魔力 NGU 的分配同样吃闲置魔力，一并回收（不动等级与进度） */
  if (gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    for (var ei = 0; ei < EVIL_NGU_MAGIC_DEFS.length; ei++){
      var eid = EVIL_NGU_MAGIC_DEFS[ei].id;
      var eA = numOr(gameState.evil.ngus.alloc[eid], 0);
      refund += eA;
      gameState.evil.ngus.alloc[eid] = 0;
    }
  }
  refreshMagicIdle();
  toast(refund > 0 ? ('已回收 ' + fmt(refund) + ' 点魔力') : '当前没有已分配的魔力');
}

function updateBloodView(){
  syncBloodQol();
  var b = gameState.blood;
  var magicOn = magicUnlocked();
  var idle = Math.floor(gameState.magic.idle);
  /* v0.20.9：每帧只求一次基础充能速率，8 条仪式共用 */
  var secRate = ritualSecRate();

  setText(E('blood-total'), fmt(b.total));
  setText(E('blood-rate'), fmtRate(bloodRate()));

  for (var i = 0; i < BLOOD_RITUALS.length; i++){
    var def = BLOOD_RITUALS[i];
    var t = b.rituals[def.id];
    var refs = BLOOD_REFS[def.id];
    if (!refs) continue;

    var unlocked = ritualUnlocked(def.id);
    var isLocked = refs.node.classList.contains('locked');
    /* 节点 class 与解锁状态不一致时才改（比 isLocked === unlocked 一眼可读） */
    if (isLocked !== !unlocked){
      refs.node.classList.toggle('locked', !unlocked);
      refs.lvbox.hidden = !unlocked;
      refs.allocbox.hidden = !unlocked;
      refs.add.hidden = !unlocked;
      refs.sub.hidden = !unlocked;
      refs.cap.hidden = !unlocked;
    }

    if (!unlocked){
      setText(refs.label, def.name + '　需累计红雾 ' + fmt(def.reqBlood));
      setBar(refs.fill, 0, false);
      refs.node.classList.remove('fullspeed');
      continue;
    }

    var cost = ritualCost(def.id);
    var pct = cost > 0 ? Math.min(100, (t.progress / cost) * 100) : 0;

    var rRateBase = secRate;
    var rRate = rRateBase * t.alloc;
    var rState = speedStateOf(cost, rRateBase, t.alloc);
    var rFull = rState !== 'pct';
    if (rFull) pct = 100;

    var rCap = allocCapFor(cost, rRateBase);
    var rAtCap = rCap > 0 && t.alloc >= rCap;
    var rStateTxt = rAtCap ? capSpeedLabel('次/秒')
                  : rState === 'fast' ? ('高速 · ' + fmtSpeedPerSec(cost > 0 ? Math.min(rRate, cost / TICK_SEC) / cost : 0) + ' 次/秒')
                  : pct.toFixed(1) + '%';

    /* 满速时省掉成本段：窄屏上「名字 + 成本 + 单 tick 满速 · 10 次/秒」会溢出 */
    setText(refs.label, rAtCap ? (def.name + '　' + rStateTxt)
                              : (def.name + '　成本 ' + fmt(cost) + '　' + rStateTxt));
    refs.node.classList.toggle('fullspeed', rFull);
    setText(refs.lv, fmt(t.level) + ' 次');
    setText(refs.alloc, String(t.alloc));
    setBar(refs.fill, pct, rFull);

    refs.add.disabled = !magicOn || idle < 1 || rAtCap;
    refs.add.title = rAtCap ? '已达上限（每 0.1 秒 1 次）' : '分配魔力';
    refs.sub.disabled = t.alloc < 1;
    refs.cap.disabled = !magicOn || idle < 1 || rAtCap;
  }

  /* 秘术信息 */
  var numNode = E('sp-number-info');
  if (numNode){
    var next = b.total >= 10 ? (1 + 0.45 * Math.pow(b.total, 0.28)) : 0;
    setText(numNode, '当前 ×' + fmtMult(b.numberMult) + (next ? '　本次 ×' + fmtMult(next) : '　红雾不足 10'));
  }
  var pillNode = E('sp-pill-info');
  if (pillNode){
    if (b.pillCd > 0) setText(pillNode, '冷却中 ' + mmss(b.pillCd));
    else if (b.total < 500) setText(pillNode, '红雾不足 500（当前 ' + fmt(b.total) + '）');
    else setText(pillNode, '可炼成 +' + fmt(Math.floor(Math.pow(b.total, 0.35) * 3.5 * bloodPerkEffects().pillGain)));
  }
  var findNode = E('sp-find-info');
  if (findNode){
    setText(findNode, '当前 +' + bloodDropBonus() + '%　已投入 ' + fmt(numOr(b.bloodDropSpent, 0)));
  }

  var bn = E('btn-spell-number');
  if (bn) bn.disabled = b.total < 10;
  var bp = E('btn-spell-pill');
  if (bp) bp.disabled = b.pillCd > 0 || b.total < 500;
  var bf = E('btn-spell-find');
  if (bf) bf.disabled = b.total < 100;

  updatePerkUI();
}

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
        (give >= need ? '（已达单 tick 目标）' : '（闲置不足，已全投）'));
}

/* ---------- 红雾秘术 ---------- */
function spellBloodNumber(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用红雾仪式'); return; }
  var b = gameState.blood;
  if (b.total < 10){ toast('红雾不足 10 点'); return; }
  var blood = b.total;
  b.total = 0;
  /* v0.21.3：后期红雾爆炸后 log10 加成几乎不涨，改成幂律 0.45×红雾^0.28 */
  var mult = 1 + 0.45 * Math.pow(blood, 0.28);
  if (!isFinite(mult)) mult = 1;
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
  var pts = Math.floor(Math.pow(b.total, 0.35) * 3.5 * perk.pillGain);
  b.total = 0;
  b.pillCd = perk.pillCd;
  gameState.stats.totalPills = (gameState.stats.totalPills | 0) + 1;
  gameState.adventure.base.power += pts;
  gameState.adventure.base.toughness += pts;
  toast('猩红灵丹：永久 +' + pts + ' 力量 / 韧性');
  updateUI();
}

/** 红雾寻宝：本轮掉率加成（百分点）。
 *  v0.21.3：旧版「100 红雾 +10pp、封顶 +100」到了后期一次就顶满，现在改成
 *  把当前红雾全部投入 bloodDropSpent（重生清零），掉率按累计投入走平滑对数曲线。 */
function bloodDropBonus(spent){
  var x = (spent === undefined) ? numOr(gameState.blood.bloodDropSpent, 0) : numOr(spent, 0);
  if (!(x > 0)) return 0;
  var v = 22 * Math.pow(Math.log10(1 + x / 20), 1.25);
  if (!isFinite(v) || v < 0) return 0;
  return Math.floor(v);
}

function spellBloodFind(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用红雾仪式'); return; }
  var b = gameState.blood;
  if (b.total < 100){ toast('红雾不足 100 点'); return; }
  var spent = b.total;
  b.total = 0;
  b.bloodDropSpent = Math.max(0, numOr(b.bloodDropSpent, 0)) + spent;
  toast('红雾寻宝：投入 ' + fmt(spent) + ' 红雾，本轮掉率 +' + bloodDropBonus() + '%');
  updateUI();
}

/* =========================================================
   信仰与奇迹（Wishes + Hacks）界面
   ========================================================= */
var WISH_REFS = { research:{}, rows:{}, hackRows:{} };

var wishTab = 'wish';
var wishTreeTab = 'normal';   // v0.25.0：守矢奇迹面板内的 [普通奇迹] / [邪恶奇迹] 切页
var hackTab = 'normal';       // v0.25.0：隙间微调面板内的 [普通微调] / [邪恶微调] 切页

function wishTabSwitch(tab){
  wishTab = (tab === 'hack') ? 'hack' : 'wish';
  var a = E('wish-panel-wish'), b = E('wish-panel-hack');
  if (a) a.hidden = (wishTab !== 'wish');
  if (b) b.hidden = (wishTab !== 'hack');
  var tabs = document.querySelectorAll('[data-wish-tab]');
  for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.wishTab === wishTab);
  updateWishView();
}

function wishTreeSwitch(tree){
  wishTreeTab = (tree === 'evil') ? 'evil' : 'normal';
  var a = E('wish-panel-normal'), b = E('wish-panel-evil');
  if (a) a.hidden = (wishTreeTab !== 'normal');
  if (b) b.hidden = (wishTreeTab !== 'evil');
  var tabs = document.querySelectorAll('[data-wish-tree]');
  for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.wishTree === wishTreeTab);
  updateWishView();
}

function hackTabSwitch(tab){
  hackTab = (tab === 'evil') ? 'evil' : 'normal';
  var a = E('hack-panel-normal'), b = E('hack-panel-evil');
  if (a) a.hidden = (hackTab !== 'normal');
  if (b) b.hidden = (hackTab !== 'evil');
  var tabs = document.querySelectorAll('[data-hack-tab]');
  for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.hackTab === hackTab);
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

  /* v0.25.0：邪恶守矢奇迹列表 */
  var ewHost = E('evil-wish-list');
  if (ewHost){
    ewHost.innerHTML = '';
    for (var ew = 0; ew < EVIL_WISHES.length; ew++){
      (function(def){
        var node = document.createElement('div');
        node.className = 'wish-row evil-wish-row';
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
        ewHost.appendChild(node);
        WISH_REFS.rows[def.id] = {
          node: node,
          lv: node.querySelector('[data-f="lv"]'),
          fill: node.querySelector('[data-f="fill"]'),
          cost: node.querySelector('[data-f="cost"]'),
          btn: node.querySelector('[data-wish-toggle]')
        };
      })(EVIL_WISHES[ew]);
    }
  }

  /* v0.25.0：邪恶隙间微调列表（里程碑徽章 + 距离下一里程碑提示） */
  var ehHost = E('evil-hack-list');
  if (ehHost){
    ehHost.innerHTML = '';
    WISH_REFS.evilHackRows = {};
    for (var ek = 0; ek < EVIL_HACKS.length; ek++){
      (function(def){
        var node = document.createElement('div');
        node.className = 'wish-row evil-hack-row';
        node.dataset.evilhack = def.id;
        node.innerHTML =
          '<div class="wish-head"><b>' + def.name + ' <i class="eh-ms-badge" data-f="ms">★×0</i></b>' +
            '<span class="wish-lv" data-f="lv">Lv.0 / ' + EVIL_HACK_MAX_LEVEL + '</span></div>' +
          '<div class="wish-desc">' + def.desc + '</div>' +
          '<div class="eh-next" data-f="next">距离下一里程碑还差 100 级（下一档 ×1.25）</div>' +
          '<div class="money-bar"><i data-f="fill" style="width:0%"></i></div>' +
          '<div class="wish-foot">' +
            '<span data-f="cost">—</span>' +
            '<span class="money-acts">' +
              '<button class="btn btn-mini" data-evilhack-act="sub">−</button>' +
              '<button class="btn btn-mini" data-evilhack-act="add">+</button>' +
              '<button class="btn btn-mini" data-evilhack-act="cap">上限</button>' +
              '<button class="btn btn-mini" data-evilhack-act="reclaim">回收</button>' +
            '</span>' +
          '</div>';
        ehHost.appendChild(node);
        WISH_REFS.evilHackRows[def.id] = {
          node: node,
          lv: node.querySelector('[data-f="lv"]'),
          ms: node.querySelector('[data-f="ms"]'),
          next: node.querySelector('[data-f="next"]'),
          fill: node.querySelector('[data-f="fill"]'),
          cost: node.querySelector('[data-f="cost"]'),
          btns: node.querySelectorAll('[data-evilhack-act]')
        };
      })(EVIL_HACKS[ek]);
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
  /* v0.25.0：邪恶奇迹与普通奇迹共享研究池；任一树解锁即可投入 */
  if (!wishUnlocked() && !evilWishOwned()){ toast(wishLockHint()); return; }
  if (key === 'm' && magicSealBlock()) return;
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
  var evOn = evilWishOwned();
  var poolOn = on || evOn;
  var hk = hackUnlocked();
  var ehOwned = evilHackOwned();
  var ehk = evilHackUnlocked();
  var activeAll = wishActiveIds();
  var activeN = activeAll.length;
  setText(E('wish-faith'), fmt(gameState.faith.current) + ' / ' + fmt(faithCapEff()));
  setText(E('wish-slots'), activeN + ' / ' + wishSlots());
  /* v0.25.0：两棵树指数不同，分别显示研究速率（共 N 条均分） */
  var rateTxt;
  if (evOn){
    rateTxt = (on ? ('普通 ' + fmtRate(wishSecRate('normal')) + ' / 秒 · ') : '') +
              '邪恶 ' + fmtRate(evilWishSecRate()) + ' / 秒（共 ' + Math.max(1, activeN) + ' 条均分）';
  } else {
    rateTxt = fmtRate(wishSecRate('normal')) + ' / 秒（均分给 ' + Math.max(1, activeN) + ' 条）';
  }
  setText(E('wish-rate'), rateTxt);

  var poolNames = { e:'灵力', m:'魔力', f:'信仰' };
  for (var k in WISH_REFS.research){
    var r = WISH_REFS.research[k];
    if (!r) continue;
    var v = wishPoolValue(k);
    setText(r.info, fmt(v) + ' 点' + poolNames[k]);
    setText(r.hint, !poolOn ? wishLockHint()
      : (evOn ? (k === 'f' ? '信仰权重最高：普通 0.28 / 邪恶 0.24' : '开方指数：普通 0.18 / 邪恶 0.14')
              : (k === 'f' ? '信仰权重最高：开方指数 0.28' : '开方指数 0.18')));
    r.node.classList.toggle('locked', !poolOn);
    if (r.btns){
      for (var bi = 0; bi < r.btns.length; bi++){
        var bEl = r.btns[bi];
        var subtract = (bEl.dataset.poolAct === 'sub');
        bEl.disabled = !poolOn || (subtract && wishPoolValue(k) < 1);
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
    var wFull = !maxed && barLocked(cost, wishSecRate('normal') / Math.max(1, activeN));
    setText(refs.lv, 'Lv.' + lv + ' / ' + def.maxLv);
    setText(refs.cost, maxed ? '已满级' : ('下一级 ' + fmt(cost) + ' 进度'));
    setBar(refs.fill, pct, wFull);
    refs.node.classList.toggle('fullspeed', wFull);
    refs.node.hidden = !stageRequirementMet(def);
    refs.node.classList.toggle('active', !!gameState.wish.active[def.id]);
    refs.node.classList.toggle('maxed', maxed);
    refs.btn.disabled = !on || maxed;
    refs.btn.textContent = gameState.wish.active[def.id] ? '研究中（点击停研）' : (maxed ? '已满级' : '激活研究');
  }

  /* v0.25.0：邪恶守矢奇迹行 */
  var ewLockNote = E('evil-wish-lock');
  if (ewLockNote){
    ewLockNote.hidden = evOn;
    if (!evOn) setText(ewLockNote, '邪恶守矢奇迹需要邪恶难度历史最高击败第 ' + ((EVIL_WISH_CONFIG && EVIL_WISH_CONFIG.unlockEvilStage) || 18) + ' 关后解锁（当前邪恶最高：第 ' + evilBestStageHist() + ' 关）。可以先预览全部 10 项效果。');
  }
  for (var ei = 0; ei < EVIL_WISHES.length; ei++){
    var edef = EVIL_WISHES[ei];
    var erefs = WISH_REFS.rows[edef.id];
    if (!erefs) continue;
    var eLv = wishLv(edef.id);
    var eMaxed = eLv >= edef.maxLv;
    var eCost = wishCost(edef);
    var eReq = evilWishReqMet(edef);
    var eActive = !!(gameState.evilWishes && gameState.evilWishes.active[edef.id]);
    var eCan = evOn && eReq;
    var ePct = eMaxed ? 100 : Math.min(100, (wishProg(edef.id) / eCost) * 100);
    var eFull = eCan && !eMaxed && barLocked(eCost, evilWishSecRate() / Math.max(1, activeN));
    setText(erefs.lv, 'Lv.' + eLv + ' / ' + edef.maxLv);
    setText(erefs.cost, !evOn ? ('邪恶第 ' + ((EVIL_WISH_CONFIG && EVIL_WISH_CONFIG.unlockEvilStage) || 18) + ' 关解锁')
      : (!eReq ? ('需先击败邪恶第 ' + edef.unlockEvilStage + ' 关')
      : (eMaxed ? '已满级' : ('下一级 ' + fmt(eCost) + ' 进度'))));
    setBar(erefs.fill, ePct, eFull);
    erefs.node.classList.toggle('fullspeed', eFull);
    erefs.node.classList.toggle('active', eActive && eCan);
    erefs.node.classList.toggle('maxed', eMaxed);
    erefs.node.classList.toggle('locked', !eCan);
    erefs.btn.disabled = !eCan || eMaxed;
    erefs.btn.textContent = !evOn ? '未解锁' : (!eReq ? '关卡未达标' : (eActive ? '研究中（点击停研）' : (eMaxed ? '已满级' : '激活研究')));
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
    var hFull = hk && barLocked(cost2, alloc2 * hackSecRate());
    setBar(hr.fill, Math.min(100, (hackProg(hdef.id) / cost2) * 100), hFull);
    hr.node.classList.toggle('fullspeed', hFull);
    hr.node.classList.toggle('locked', !hk);
    if (hr.btns){
      for (var hi = 0; hi < hr.btns.length; hi++){
        var hb = hr.btns[hi];
        var hSub = (hb.dataset.hackAct === 'sub');
        hb.disabled = !hk || (hSub && alloc2 < 1);
      }
    }
  }

  /* v0.25.0：邪恶隙间微调行 */
  var ehLockNote = E('evil-hack-lock');
  if (ehLockNote){
    ehLockNote.hidden = ehk;
    if (!ehOwned && !challengeActiveChallenge()) setText(ehLockNote, evilHackLockHint() + '（当前邪恶最高：第 ' + evilBestStageHist() + ' 关）。可以先预览 6 项效果。');
    else if (!ehk) setText(ehLockNote, evilHackLockHint());
  }
  for (var ej = 0; ej < EVIL_HACKS.length; ej++){
    var ehdef = EVIL_HACKS[ej];
    var ehr = WISH_REFS.evilHackRows ? WISH_REFS.evilHackRows[ehdef.id] : null;
    if (!ehr) continue;
    var eLv2 = evilHackLv(ehdef.id);
    var eCost2 = evilHackCost(ehdef.id);
    var eAlloc2 = evilHackAllocLv(ehdef.id);
    var eStep = evilHackMilestoneStep();
    var eMs = evilHackMilestones(ehdef.id);
    var eNeed = tickNeed(eCost2, evilHackSecRate());
    var eNextIn = (Math.floor(eLv2 / eStep) + 1) * eStep - eLv2;
    setText(ehr.lv, 'Lv.' + eLv2 + ' / ' + EVIL_HACK_MAX_LEVEL + ' · 已分配 ' + eAlloc2 + (ehk ? (' / 满速 ' + fmt(eNeed)) : ''));
    setText(ehr.ms, '★×' + eMs);
    setText(ehr.next, eLv2 >= EVIL_HACK_MAX_LEVEL ? '已达上限（里程碑 ★×' + eMs + '）'
      : ('距离下一里程碑还差 ' + eNextIn + ' 级（下一档 ×1.25；当前每 ' + eStep + ' 级一档）'));
    setText(ehr.cost, !ehk ? evilHackLockHint()
      : ('成本 ' + fmt(eCost2) + ' 信仰 · 当前加成 ×' + fmtMult(evilHackMul(ehdef.id))));
    var eFull2 = ehk && barLocked(eCost2, eAlloc2 * evilHackSecRate());
    setBar(ehr.fill, Math.min(100, (evilHackProg(ehdef.id) / eCost2) * 100), eFull2);
    ehr.node.classList.toggle('fullspeed', eFull2);
    ehr.node.classList.toggle('locked', !ehk);
    ehr.node.classList.toggle('ms-hit', eMs > 0);
    if (ehr.btns){
      for (var ebi = 0; ebi < ehr.btns.length; ebi++){
        var eb = ehr.btns[ebi];
        var eAct = eb.dataset.evilhackAct;
        eb.disabled = (eAct === 'sub' || eAct === 'reclaim') ? eAlloc2 < 1 : !ehk;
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
    var sFull = barLocked(costS, moneySpeedSecRate() * m.speedAlloc);
    setText(s.lv, 'Lv.' + m.speedLv + (sFull ? ' · 满速' : ''));
    setBar(s.fill, costS > 0 ? Math.min(100, (m.speedProg / costS) * 100) : 0, sFull);
    s.node.classList.toggle('fullspeed', sFull);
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
    var uFull = barLocked(costM, moneyMultSecRate() * m.multAlloc);
    setText(u.lv, 'Lv.' + m.multLv + (uFull ? ' · 满速' : ''));
    setBar(u.fill, costM > 0 ? Math.min(100, (m.multProg / costM) * 100) : 0, uFull);
    u.node.classList.toggle('fullspeed', uFull);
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
/* =========================================================
   娜兹玲寻宝队（Diggers）界面与结算
   ========================================================= */
var DG_REFS = {};
var dgPauseToastAt = 0;

function diggerEffectText(id){
  var def = diggerDef(id);
  var st = diggerState(id);
  if (!def) return '';
  var lv = st.act;
  if (lv <= 0) return '未开工';
  if (def.id === 'drop'){
    return '掉率 +' + (def.perLv * 100 * diggerEffLv(id)).toFixed(0) + ' 个百分点';
  }
  var mul = diggerEffectMul(id);
  if (def.mode === 'lin'){
    return 'EXP ×' + mul.toFixed(2);
  }
  var label = { stats:'攻防', adv:'冒险', engu:'E-NGU', mngu:'M-NGU', wish:'奇迹/微调', blood:'红雾' }[def.id] || '效果';
  return label + ' ×' + fmtMult(mul);
}

function buildDiggerUI(){
  var host = E('dg-list');
  if (!host) return;
  host.innerHTML = '';
  DG_REFS = {};

  for (var i = 0; i < DIGGER_DEFS.length; i++){
    var def = DIGGER_DEFS[i];
    var row = document.createElement('div');
    row.className = 'dg-row';
    row.dataset.dg = def.id;
    row.innerHTML =
      '<div class="dg-info">' +
        '<div class="dg-name">' + def.name + '<i class="dg-tag">' + def.tag + '</i></div>' +
        '<div class="dg-desc">' + def.desc + '</div>' +
        '<div class="dg-eff" data-f="eff">未开工</div>' +
      '</div>' +
      '<div class="dg-ctrl">' +
        '<div class="dg-line"><span>上限</span><b data-f="max">Lv.0</b>' +
          '<button class="btn btn-mini" data-dg-act="up">升级 <i data-f="cost">—</i></button></div>' +
        '<div class="dg-line"><span>运行</span><b data-f="act">Lv.0</b>' +
          '<button class="btn btn-mini" data-dg-act="sub">−</button>' +
          '<button class="btn btn-mini" data-dg-act="add">+</button>' +
          '<button class="btn btn-mini" data-dg-act="cap">匹配</button></div>' +
        '<div class="dg-line"><span>耗钱</span><b data-f="drain">—</b></div>' +
      '</div>';
    host.appendChild(row);
    DG_REFS[def.id] = {
      row: row,
      eff: row.querySelector('[data-f="eff"]'),
      max: row.querySelector('[data-f="max"]'),
      act: row.querySelector('[data-f="act"]'),
      cost: row.querySelector('[data-f="cost"]'),
      drain: row.querySelector('[data-f="drain"]'),
      up: row.querySelector('[data-dg-act="up"]')
    };
  }
}

function updateDiggerView(){
  var note = E('dg-note');
  if (note){
    if (!diggersUnlocked()){
      setText(note, '历史击败第 ' + DIGGER_UNLOCK_STAGE + ' 关「娜兹玲·视符『娜兹玲灵摆』」后解锁：花赛钱雇老鼠，用赛钱维持运行加成。');
    } else {
      setText(note, '每台寻宝机先用赛钱「升级上限」，再把「运行等级」开起来——运行期间持续扣除赛钱并提供加成。赛钱不足时自动暂停。');
    }
  }

  setText(E('dg-drain'), fmtRate(diggerDrainTotal()) + ' / 秒');
  setText(E('dg-gps'), fmtRate(moneyPerSec()) + ' / 秒');
  setText(E('dg-slots'), diggerActiveCount() + ' / ' + diggerSlotsMax());

  for (var i = 0; i < DIGGER_DEFS.length; i++){
    var def = DIGGER_DEFS[i];
    var refs = DG_REFS[def.id];
    if (!refs) continue;
    var st = diggerState(def.id);
    var on = st.act > 0;

    setText(refs.max, 'Lv.' + st.max);
    setText(refs.act, 'Lv.' + st.act);
    setText(refs.eff, diggerEffectText(def.id));
    var upgradeCost = diggerUpgradeCost(def.id);
    setText(refs.cost, Number.isFinite(upgradeCost) ? fmt(upgradeCost) : '已满级');
    setText(refs.drain, on ? (fmtRate(diggerDrainOf(def.id, st.act)) + ' / 秒') : '—');

    refs.row.classList.toggle('on', on);
    refs.row.classList.toggle('locked', !diggersUnlocked());
    if (refs.up) refs.up.disabled = !diggersUnlocked() || !Number.isFinite(upgradeCost) || moneyState().current < upgradeCost;
  }
}

/* ---------- 操作 ---------- */
function diggerNeedUnlock(){
  if (diggersUnlocked()) return false;
  toast('历史击败第 ' + DIGGER_UNLOCK_STAGE + ' 关后解锁寻宝队');
  return true;
}

function diggerBuyUpgrade(id){
  if (!diggerDef(id) || diggerNeedUnlock()) return;
  var st = diggerState(id);
  var cost = diggerUpgradeCost(id);
  if (!Number.isFinite(cost)) return;
  var m = moneyState();
  if (m.current < cost){ toast('赛钱不足：还差 ' + fmt(cost - m.current)); return; }
  m.current -= cost;
  st.max += 1;
  refreshIdle();
  saveGame(true);
  updateDiggerView();
  toast('寻宝机上限 → Lv.' + st.max);
}

function diggerSetAct(id, lv){
  if (!diggerDef(id) || !Number.isFinite(lv) || diggerNeedUnlock()) return;
  var st = diggerState(id);
  lv = Math.max(0, Math.min(st.max, Math.floor(lv)));
  if (lv > 0 && st.act === 0 && diggerActiveCount() >= diggerSlotsMax()){
    toast('开工槽位已满（' + diggerSlotsMax() + ' 个）');
    return;
  }
  if (lv > st.act){
    var due = (diggerDrainExcept(id) + diggerDrainOf(id, lv)) * TICK_MS / 1000;
    var available = moneyState().current + moneyPerSec() * TICK_MS / 1000;
    if (available < due){ toast('赛钱不足，无法维持开工'); return; }
  }
  st.act = lv;
  saveGame(true);
  updateDiggerView();
}

function diggerStep(id, delta){
  if (!diggerDef(id)) return;
  diggerSetAct(id, diggerState(id).act + delta);
}

function diggerCapOne(id){
  if (!diggerDef(id) || diggerNeedUnlock()) return;
  diggerSetAct(id, diggerSustainableLv(id));
}

/** 一键匹配：按当前每秒赛钱的 95% 逐台往上顶，能开几级开几级 */
function diggerCapAll(){
  if (diggerNeedUnlock()) return;
  var slots = diggerSlotsMax();
  var before = DIGGER_DEFS.map(function(def){ return diggerState(def.id).act; });

  /* 先降低超预算的运行等级，腾出的槽位供随后匹配。 */
  DIGGER_DEFS.forEach(function(def){
    var st = diggerState(def.id);
    if (st.act > 0) st.act = Math.min(st.act, diggerSustainableLv(def.id));
  });

  var active = diggerActiveCount();
  var order = DIGGER_DEFS.slice().sort(function(a, b){ return priority(a) - priority(b); });
  function priority(def){
    if (diggerState(def.id).act > 0) return 0;
    return before[DIGGER_DEFS.indexOf(def)] === 0 ? 1 : 2;
  }
  order.forEach(function(def){
    var st = diggerState(def.id);
    if (st.max <= 0 || (st.act === 0 && active >= slots)) return;
    var target = diggerSustainableLv(def.id);
    if (st.act === 0 && target > 0) active++;
    st.act = target;
  });

  var moved = before.filter(function(lv, i){ return lv !== diggerState(DIGGER_DEFS[i].id).act; }).length;
  if (moved > 0) saveGame(true);
  updateDiggerView();
  toast(moved > 0 ? ('已按可持续上限匹配 ' + moved + ' 台寻宝机') : '当前运行等级符合匹配结果');
}

function diggerPauseAll(reason){
  var changed = false;
  for (var i = 0; i < DIGGER_DEFS.length; i++){
    var st = diggerState(DIGGER_DEFS[i].id);
    if (st.act > 0){ st.act = 0; changed = true; }
  }
  if (!changed) return;
  if (Date.now() - dgPauseToastAt > 5000){
    dgPauseToastAt = Date.now();
    toast((reason || '赛钱不足') + '：寻宝队已全部暂停');
  }
  updateDiggerView();
}

/** 每 tick 结算：扣赛钱；付不出就停摆 */
function stepDiggers(dt){
  if (!diggersUnlocked() || !(dt > 0)) return;

  var drain = diggerDrainTotal();
  if (drain <= 0) return;

  var m = moneyState();
  var cost = drain * dt;
  if (m.current >= cost){ m.current -= cost; return; }

  diggerPauseAll('赛钱不足以支付下一次运行');
}

/* =========================================================
   幻想乡委托板（第 203 关解锁）· Quests + QP 商店
   —— 委托物是纯进度计数：不进背包、不占格、不参与合并与溢出
   —— 所有计时都走 stepQuests(dt)，离线由 simulateOffline 的步长推进
   —— QP 与商店强化跨重生保留（重生只清本轮修行与资源）
   ========================================================= */

/** 解锁判定：历史最佳关卡达到 203（推图侧在通关广播里对齐） */
function questUnlocked(){ return unlockBestStage() >= QUEST_CONFIG.unlockStage; }
/* 兼容：早期草稿用的是复数名 */
function questsUnlocked(){ return questUnlocked(); }

function qpDef(id){
  for (var i = 0; i < QP_SHOP.length; i++) if (QP_SHOP[i].id === id) return QP_SHOP[i];
  return null;
}

/** 已买等级（可传候选 state：读档清洗时算的是候选对象而不是 gameState） */
function qpLv(id, state){
  var st = state || gameState;
  var def = qpDef(id);
  if (!def) return 0;
  return clampInt(numOr(st.qpShop && st.qpShop[id], 0), 0, def.maxLv);
}

/** 下一级价格：base × growth^已买等级，向上取整（先削掉浮点尾数噪音，再 ceil） */
function qpCost(id){
  var def = qpDef(id);
  if (!def) return 0;
  var lv = qpLv(id);
  if (lv >= def.maxLv) return 0;
  var raw = def.base * Math.pow(def.growth, lv);
  var c = Math.ceil(raw - 1e-9);
  return (isFinite(c) && c > 0) ? c : 0;
}

/** 该商店项每级提供的百分点（数值写在 data/systems.js 的 per 字段） */
function qpPer(id){
  var def = qpDef(id);
  if (def && isFinite(def.per)) return def.per;
  /* 数据表被重新生成时丢了 per 字段也不至于让这些强化集体失效 */
  var fallback = { qp_idle:7, qp_all_cap:15, qp_all_stats:20, qp_tsuku_bank:1, qp_mac_bank:2, qp_trinket_slot:0,
    qp_card_slot:2, qp_mayo:25 };
  return isFinite(fallback[id]) ? fallback[id] : 0;
}

/* —— 六项 QP 强化的对外口径：其它文件只读这些函数，别在别处重算 —— */
function qpAllCapPct(){ return qpPer('qp_all_cap') * qpLv('qp_all_cap'); }            // 灵力 / 魔力 / 信仰上限 +pp
function qpCapMul(){ return 1 + qpAllCapPct() / 100; }                                // 冒险三个上限函数直接乘它
function qpStatsPct(){ return qpPer('qp_all_stats') * qpLv('qp_all_stats'); }         // 主线与冒险攻防 +pp
function qpStatsMul(){ return 1 + qpStatsPct() / 100; }
function qpTsukuBankPct(){ return qpPer('qp_tsuku_bank') * qpLv('qp_tsuku_bank'); }   // 付丧入库比例 +pp
function qpMacBankPct(){ return qpPer('qp_mac_bank') * qpLv('qp_mac_bank'); }         // 小神灵固化比例 +pp
function qpTrinketSlotUnlocked(state){ return qpLv('qp_trinket_slot', state) > 0; }   // 额外饰品槽

/** 佛系（Idle）收益系数：50% + 7% × 佛系委托精通等级，满级 85% */
function questIdleRate(){
  var r = QUEST_CONFIG.idleRateBase + QUEST_CONFIG.idleRatePerLv * qpLv('qp_idle');
  if (!isFinite(r)) r = QUEST_CONFIG.idleRateBase;
  return Math.max(0, Math.min(0.85, r));
}

/**
 * 单条委托奖励：base 由 bestStage 决定，再乘 QP 获取倍率（qpGainMul 在 formulas.js）。
 * 被佛系推过进度的委托按佛系系数结算，手动刷满的是 100%。
 */
function questRewardFor(quest, kind){
  if (!quest) return 0;
  var stage = Math.max(0, numOr(gameState.incursion.bestStageEver, 0));
  var base = (kind === 'major')
    ? QUEST_CONFIG.majorBase + stage * QUEST_CONFIG.majorPerStage
    : QUEST_CONFIG.minorBase + stage * QUEST_CONFIG.minorPerStage;
  var mul = (typeof qpGainMul === 'function') ? qpGainMul() : 1;
  if (!isFinite(mul) || mul <= 0) mul = 1;
  var r = Math.round(base * mul * (quest.idleUsed ? questIdleRate() : 1));
  if (!isFinite(r) || r < 0) r = 0;
  return Math.min(Number.MAX_SAFE_INTEGER, r);
}

/**
 * 手动刷图的进度判定概率：min(80%, 25% × 掉率倍率^0.25)。
 * 装备上的「委托掉落%」词条作为倍率叠在基数上，但仍然受 80% 硬顶约束。
 */
function questManualChance(){
  var dropFactor = 1;
  if (typeof adventureDropModifiers === 'function'){
    var mods = adventureDropModifiers();
    if (mods && isFinite(mods.total) && mods.total > 0) dropFactor = mods.total;
  }
  var base = QUEST_CONFIG.manualChanceBase * Math.pow(dropFactor, QUEST_CONFIG.manualChancePow);
  var bonus = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.questDropPct) && eq.questDropPct > 0) bonus = eq.questDropPct / 100;
  }
  var chance = base * (1 + bonus);
  if (!isFinite(chance) || chance < 0) chance = 0;
  return Math.min(QUEST_CONFIG.manualChanceCap, chance);
}

/** 可抽的委托目标池：已解锁的普通地图（排除安全区与泰坦图，必须带套装键） */
function questZonePool(){
  var pool = [];
  for (var i = 0; i < ZONES.length; i++){
    var z = ZONES[i];
    if (!z || !(z.id >= 1) || !z.setKey || z.safe || z.titan) continue;
    if (typeof zoneUnlocked === 'function' && !zoneUnlocked(z.id)) continue;
    pool.push(z.id);
  }
  return pool;
}

/** 抽一张目标地图：优先不跟已有委托撞图，撞满了再退回全池 */
function questPickZone(pool){
  if (!pool || !pool.length) return -1;
  var used = {}, i;
  var q = gameState.quests;
  for (i = 0; i < q.majors.length; i++) used[q.majors[i].zone] = 1;
  if (q.minor) used[q.minor.zone] = 1;
  var free = [];
  for (i = 0; i < pool.length; i++) if (!used[pool[i]]) free.push(pool[i]);
  var list = free.length ? free : pool;
  var idx = Math.floor(Math.random() * list.length);
  if (!(idx >= 0 && idx < list.length)) idx = 0;
  return list[idx];
}

/** 委托物需求数量：重要 15~50，日常 15~30 */
function questNeed(kind){
  var min = (kind === 'major') ? QUEST_CONFIG.majorNeedMin : QUEST_CONFIG.minorNeedMin;
  var max = (kind === 'major') ? QUEST_CONFIG.majorNeedMax : QUEST_CONFIG.minorNeedMax;
  var n = min + Math.floor(Math.random() * (max - min + 1));
  return Math.min(max, Math.max(min, n));
}

/** 日常委托：无限接取（接满就换，不占用重要委托的库存） */
function questAcceptMinor(){
  if (!questUnlocked()) return false;
  var q = gameState.quests;
  var pool = questZonePool();
  if (!pool.length) return false;
  var zone = questPickZone(pool);
  if (!(zone >= 0)) return false;
  q.minor = { zone: zone, need: questNeed('minor'), progress: 0, idleUsed: false };
  return true;
}

/** 重要委托：补发一个；囤满 6 个就补不进去 */
function questAddMajor(){
  if (!questUnlocked()) return false;
  var q = gameState.quests;
  if (q.majors.length >= QUEST_CONFIG.majorMax) return false;
  var pool = questZonePool();
  if (!pool.length) return false;
  var zone = questPickZone(pool);
  if (!(zone >= 0)) return false;
  q.majors.push({ id: (q.seq = numOr(q.seq, 0) + 1), zone: zone, need: questNeed('major'),
    progress: 0, idleUsed: false });
  return true;
}

/** QP 入账：只收整数，且余额与累计都不得越过安全整数 */
function questCreditQp(reward){
  if (!Number.isSafeInteger(reward) || reward < 1) return false;
  var qp = gameState.qp;
  if (!isFinite(qp.current) || !isFinite(qp.total)) return false;
  if (qp.current > Number.MAX_SAFE_INTEGER - reward) return false;
  if (qp.total > Number.MAX_SAFE_INTEGER - reward) return false;
  qp.current += reward;
  qp.total += reward;
  return true;
}

/** 交一条重要委托（按 id 定位，进度没满不给交） */
function questClaimMajor(id){
  if (!questUnlocked()) return 0;
  var q = gameState.quests;
  for (var i = 0; i < q.majors.length; i++){
    var m = q.majors[i];
    if (m.id !== id) continue;
    if (m.progress < m.need) return 0;
    var reward = questRewardFor(m, 'major');
    if (!questCreditQp(reward)) return 0;
    q.majors.splice(i, 1);
    q.completed = numOr(q.completed, 0) + 1;
    q.majorCompleted = numOr(q.majorCompleted, 0) + 1;
    return reward;
  }
  return 0;
}

/** 交日常委托：结算 QP 后清空，由调用方决定接不接下一个（佛系会自动接） */
function questClaimMinor(){
  if (!questUnlocked()) return 0;
  var q = gameState.quests, m = q.minor;
  if (!m || m.progress < m.need) return 0;
  var reward = questRewardFor(m, 'minor');
  if (!questCreditQp(reward)) return 0;
  q.completed = numOr(q.completed, 0) + 1;
  q.minorCompleted = numOr(q.minorCompleted, 0) + 1;
  q.minor = null;
  return reward;
}

/**
 * 击杀回调（js/adventure.js 在普通怪死亡时调用）：只有委托指定的地图才判定，
 * 每条委托独立 roll，命中就 +1 点进度。委托物纯计数，不进背包。
 */
function questMonsterKilled(zoneId){
  if (!questUnlocked() || !Number.isInteger(zoneId)) return 0;
  var q = gameState.quests;
  var chance = questManualChance();
  var gained = 0, i;
  for (i = 0; i < q.majors.length; i++){
    var m = q.majors[i];
    if (m.zone !== zoneId || m.progress >= m.need) continue;
    if (Math.random() < chance){ m.progress++; gained++; }
  }
  var mi = q.minor;
  if (mi && mi.zone === zoneId && mi.progress < mi.need && Math.random() < chance){
    mi.progress++;
    gained++;
  }
  return gained;
}

/**
 * 委托计时（在线 stepGame 与离线 simulateOffline 共用；纯 dt 驱动，绝不读 Date.now）：
 *  1. 解锁后先发第一份重要委托，别让玩家干等 90 分钟；
 *  2. 每 90 分钟补发 1 份，囤满 6 份就停表（囤满期间不再攒时间）；
 *  3. 佛系模式每 5 秒推进 1 点日常进度，满了自动领奖并接下一个日常。
 */
function stepQuests(dt){
  if (!Number.isFinite(dt) || dt <= 0) return;
  if (!questUnlocked()) return;
  var q = gameState.quests;

  /* 首次解锁 */
  if (!q.seeded){
    q.seeded = true;
    questAddMajor();
  }

  /* 日常委托：没接就补一个（无限接取） */
  if (!q.minor) questAcceptMinor();

  /* 重要委托补发 */
  if (q.majors.length >= QUEST_CONFIG.majorMax){
    q.majorTimer = 0;
  } else {
    var acc = Math.max(0, numOr(q.majorTimer, 0)) + dt;
    var n = Math.floor(acc / QUEST_CONFIG.majorSeconds);
    if (n > 0){
      acc -= n * QUEST_CONFIG.majorSeconds;
      for (var i = 0; i < n; i++) if (!questAddMajor()) break;
      if (q.majors.length >= QUEST_CONFIG.majorMax) acc = 0;
    }
    q.majorTimer = acc;
  }

  /* 佛系自动模式 */
  if (!q.idle){
    q.idleTimer = 0;
    return;
  }
  var total = Math.max(0, numOr(q.idleTimer, 0)) + dt;
  var steps = Math.floor(total / QUEST_CONFIG.idleSeconds);
  q.idleTimer = Math.max(0, total - steps * QUEST_CONFIG.idleSeconds);
  if (steps <= 0) return;
  var guard = 0;
  while (steps > 0 && guard++ < 1000000){
    if (!q.minor && !questAcceptMinor()) return;
    var m = q.minor;
    var left = m.need - m.progress;
    if (left <= 0){
      if (!questClaimMinor()) return;
      q.idleClaims = numOr(q.idleClaims, 0) + 1;
      continue;
    }
    m.idleUsed = true;
    var gain = Math.min(steps, left);
    m.progress += gain;
    steps -= gain;
    if (m.progress < m.need) return;
    if (!questClaimMinor()) return;
    q.idleClaims = numOr(q.idleClaims, 0) + 1;
  }
  /* 点正好在领奖那一刻用完：立刻补一条日常，别让面板空一帧 */
  if (!q.minor) questAcceptMinor();
}

/** 买一级 QP 强化（永久，跨重生保留） */
function qpBuy(id){
  if (!questUnlocked()) return false;
  var def = qpDef(id);
  if (!def) return false;
  var lv = qpLv(id);
  if (lv >= def.maxLv) return false;
  var cost = qpCost(id);
  if (!(cost > 0) || gameState.qp.current < cost) return false;
  gameState.qp.current -= cost;
  gameState.qpShop[id] = lv + 1;
  gameState.quests.qpSpent = numOr(gameState.quests.qpSpent, 0) + cost;
  /* 上限 / 饰品槽 / 攻防乘区都可能变了：清背包缓存后整屏重算 */
  invSigCache = invShellSig = '';
  refreshIdle();
  refreshMagicIdle();
  refreshFaithIdle();
  updateUI();
  saveGame(true);
  toast(def.name + ' 升到 Lv.' + (lv + 1));
  return true;
}

/* ---------- 界面：静态骨架只建一次，逐帧只写文字与进度条 ---------- */
var QS_REFS = { built: false, helpBound: false, rows: [], shop: {} };

function questItemName(zoneId){
  if (zoneId === 25) return '梦境碎片';
  if (zoneId === 26) return '纯粹光尘';
  if (zoneId === 27) return '三界月之证';
  var z = ZONES[zoneId];
  return (z ? z.name : '冒险区') + '的补给凭证';
}

function buildQuestList(){
  /* 右上角 [该怎么做?]：与付丧灵气同一套折叠，不依赖全局帮助浮窗 */
  if (!QS_REFS.helpBound){
    var hb = E('qs-help-btn');
    if (hb){
      QS_REFS.helpBound = true;
      hb.addEventListener('click', function(){
        var box = E('qs-help');
        if (!box) return;
        box.hidden = !box.hidden;
        hb.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
      });
    }
  }
  if (QS_REFS.built) return;
  var majorHost = E('qs-major-list');
  if (!majorHost) return;

  /* —— 重要委托：固定 6 行骨架（补发 / 领取只换内容，不重建 DOM） —— */
  QS_REFS.rows = [];
  for (var i = 0; i < QUEST_CONFIG.majorMax; i++){
    var row = document.createElement('div');
    row.className = 'qs-row empty';
    row.innerHTML =
      '<div class="qs-row-head">' +
        '<span class="qs-zone" data-qs-zone>空位 · 等待补发</span>' +
        '<span class="qs-item" data-qs-item>—</span>' +
        '<b class="qs-prog" data-qs-prog>—</b>' +
      '</div>' +
      '<div class="qs-bar"><i data-qs-fill></i></div>' +
      '<div class="qs-row-foot">' +
        '<span class="qs-reward" data-qs-reward>—</span>' +
        '<button class="btn btn-mini qs-claim" type="button" data-qs-claim disabled>交任务</button>' +
        '<button class="btn btn-mini qs-go" type="button" data-qs-go disabled>前往目标</button>' +
      '</div>';
    majorHost.appendChild(row);

    var refs = {
      id: 0,
      row: row,
      zone: row.querySelector('[data-qs-zone]'),
      item: row.querySelector('[data-qs-item]'),
      prog: row.querySelector('[data-qs-prog]'),
      fill: row.querySelector('[data-qs-fill]'),
      reward: row.querySelector('[data-qs-reward]'),
      claim: row.querySelector('[data-qs-claim]'),
      go: row.querySelector('[data-qs-go]')
    };
    (function(r){
      r.claim.addEventListener('click', function(){
        var got = questClaimMajor(r.id);
        if (got > 0){
          saveGame(true);
          toast('重要委托完成，获得 ' + qpText(got) + ' QP');
        }
        updateQuestView();
      });
      r.go.addEventListener('click', function(){
        var q = gameState.quests;
        for (var k = 0; k < q.majors.length; k++){
          if (q.majors[k].id !== r.id) continue;
          goQuestZone(q.majors[k].zone);
          return;
        }
      });
    })(refs);
    QS_REFS.rows.push(refs);
  }

  /* —— 日常委托：一条，勾选佛系后自动循环 —— */
  var claimBtn = E('qs-minor-claim');
  if (claimBtn){
    claimBtn.addEventListener('click', function(){
      var got = questClaimMinor();
      if (got > 0){
        questAcceptMinor();
        saveGame(true);
        toast('日常委托完成，获得 ' + qpText(got) + ' QP');
      }
      updateQuestView();
    });
  }
  var goBtn = E('qs-minor-go');
  if (goBtn){
    goBtn.addEventListener('click', function(){
      var m = gameState.quests.minor;
      if (m) goQuestZone(m.zone);
    });
  }
  var idleBox = E('qs-minor-idle');
  if (idleBox){
    idleBox.addEventListener('change', function(ev){
      gameState.quests.idle = ev.target.checked === true;
      if (gameState.quests.idle){
        if (!gameState.quests.minor) questAcceptMinor();
        gameState.quests.idleTimer = 0;
      }
      saveGame(true);
      updateQuestView();
    });
  }

  /* —— QP 商店：6 张卡片，一次构建 —— */
  var shopHost = E('qs-shop');
  if (shopHost){
    QS_REFS.shop = {};
    for (var s = 0; s < QP_SHOP.length; s++){
      var def = QP_SHOP[s];
      var card = document.createElement('div');
      card.className = 'qs-card';
      card.innerHTML =
        '<div class="qs-card-head"><b class="qs-card-name"></b><span class="qs-card-lv" data-qs-lv></span></div>' +
        '<p class="qs-card-desc" data-qs-desc></p>' +
        '<button class="btn qs-card-buy" type="button" data-qs-buy>升级</button>';
      card.querySelector('.qs-card-name').textContent = def.name;
      card.querySelector('[data-qs-desc]').textContent = def.desc;
      shopHost.appendChild(card);
      var srefs = {
        card: card,
        lv: card.querySelector('[data-qs-lv]'),
        buy: card.querySelector('[data-qs-buy]')
      };
      (function(id, r){
        r.buy.addEventListener('click', function(){ qpBuy(id); updateQuestView(); });
      })(def.id, srefs);
      QS_REFS.shop[def.id] = srefs;
    }
  }

  QS_REFS.built = true;
}

/** QP 一律显示精确整数（不进 K/M 缩写，免得买不起 / 够不够看不出来） */
function qpText(n){
  var v = Math.floor(numOr(n, 0));
  if (!isFinite(v) || v < 0) v = 0;
  return groupInt(v);
}

/** 切到委托指定的地图（沙盒 / 未解锁时静默跳过） */
function goQuestZone(zoneId){
  if (typeof goZone !== 'function' || !(zoneId >= 0)) return;
  if (typeof zoneUnlocked === 'function' && !zoneUnlocked(zoneId)) return;
  goZone(zoneId);
  showView('adventure');
  updateUI();
}

function updateQuestView(){
  buildQuestList();
  if (!QS_REFS.built) return;
  var q = gameState.quests;
  var unlocked = questUnlocked();
  var idleRate = questIdleRate();
  var full = q.majors.length >= QUEST_CONFIG.majorMax;
  var i, m;

  setText(E('qs-qp'), qpText(gameState.qp.current));
  setText(E('qs-hud-qp'), qpText(gameState.qp.current) + ' QP');
  setText(E('qs-hud-major'), q.majors.length + ' / ' + QUEST_CONFIG.majorMax);
  setText(E('qs-major-count'), q.majors.length + ' / ' + QUEST_CONFIG.majorMax);
  setText(E('qs-hud-refill'), full ? '已囤满' : mmss(QUEST_CONFIG.majorSeconds - numOr(q.majorTimer, 0)));
  setText(E('qs-hud-idle'), Math.round(idleRate * 100) + '%');
  setText(E('qs-minor-idle-pct'), Math.round(idleRate * 100) + '%');
  setText(E('qs-hud-spent'), qpText(numOr(q.qpSpent, 0)));

  /* 日常委托 */
  m = q.minor;
  setText(E('qs-hud-minor'), m ? (ZONES[m.zone] ? ZONES[m.zone].name : '冒险区') + ' ' + m.progress + ' / ' + m.need : '未接取');
  setText(E('qs-minor-name'), m ? (ZONES[m.zone] ? ZONES[m.zone].name : '冒险区') : '未接取日常委托');
  setText(E('qs-minor-item'), m ? questItemName(m.zone) : '接取后开始计数');
  setText(E('qs-minor-prog'), m ? m.progress + ' / ' + m.need : '0 / 0');
  setWidth(E('qs-minor-fill'), m ? m.progress / m.need * 100 : 0);
  setText(E('qs-minor-reward'), m ? ('+' + qpText(questRewardFor(m, 'minor')) + ' QP' + (m.idleUsed ? '（佛系 ' + Math.round(idleRate * 100) + '%）' : '（手动全额）')) : '—');
  var idleBox = E('qs-minor-idle');
  if (idleBox && idleBox.checked !== (q.idle === true)) idleBox.checked = (q.idle === true);
  var claim = E('qs-minor-claim');
  if (claim) claim.disabled = !unlocked || !m || m.progress < m.need;
  var go = E('qs-minor-go');
  if (go) go.disabled = !m || !ZONES[m.zone];

  /* 重要委托 6 行 */
  for (i = 0; i < QS_REFS.rows.length; i++){
    var r = QS_REFS.rows[i];
    m = q.majors[i];
    if (!m){
      if (r.id !== 0){
        r.id = 0;
        r.row.className = 'qs-row empty';
        setText(r.zone, '空位 · 等待补发');
        setText(r.item, '—');
        setText(r.prog, '—');
        setText(r.reward, '—');
        setWidth(r.fill, 0);
        if (r.claim) r.claim.disabled = true;
        if (r.go) r.go.disabled = true;
      }
      continue;
    }
    if (r.id !== m.id) r.id = m.id;
    var ready = m.progress >= m.need;
    var cls = 'qs-row' + (ready ? ' ready' : '');
    if (r.row.className !== cls) r.row.className = cls;
    setText(r.zone, ZONES[m.zone] ? ZONES[m.zone].name : '冒险区');
    setText(r.item, questItemName(m.zone));
    setText(r.prog, m.progress + ' / ' + m.need);
    setWidth(r.fill, m.progress / m.need * 100);
    setText(r.reward, '+' + qpText(questRewardFor(m, 'major')) + ' QP' + (m.idleUsed ? '（佛系）' : ''));
    if (r.claim) r.claim.disabled = !unlocked || !ready;
    if (r.go) r.go.disabled = !ZONES[m.zone];
  }

  /* QP 商店 */
  for (i = 0; i < QP_SHOP.length; i++){
    var def = QP_SHOP[i];
    var refs = QS_REFS.shop[def.id];
    if (!refs) continue;
    var lv = qpLv(def.id);
    var maxed = lv >= def.maxLv;
    var cost = qpCost(def.id);
    setText(refs.lv, 'Lv.' + lv + ' / ' + def.maxLv);
    setText(refs.buy, maxed ? '已满级' : '升级 · ' + qpText(cost) + ' QP');
    refs.buy.disabled = !unlocked || maxed || gameState.qp.current < cost;
  }

  var note = E('qs-note');
  if (note) note.hidden = unlocked;
}

function faithUnlocked(){ return unlockBestStage() >= FAITH_UNLOCK_STAGE; }

/** 信仰上限：基础 × (1 + 装备上限%) × 赞助徽章 ×1.3；琪露诺挑战中锁死 99 */
/** 小神灵挂件（MacGuffins）：掉落、成长与重生固化 */
function macguffinDropChance(zoneId){
  if (!macguffinsUnlocked()) return 0;
  var base = (zoneId >= 19) ? 0.08 : 0.04;          // 新图与泰坦更容易掉
  return Math.min(0.5, base * (1 + (equipBonus().macPct || 0) / 100));
}

/**
 * 本轮等级成长：统一封顶写入（v0.16.0）
 * 掉落与击杀两条成长路径以前各自 `cur += 1`，Lv.1,000,000 的挂件能被写成 1,000,001，
 * 靠读取时截断掩盖过去。这里只在「真的涨了」时返回 true，越界直接不写。
 */
function macGrowCur(id, n){
  var st = macState(id);
  if (!(n > 0)) return false;
  /* v0.21.0：付丧灵气 · 万宝槌余韵 + misc7 套装词条（小神灵成长速度） */
  n *= tsukuMul('mallet') * (1 + (equipBonus().macGrowPct || 0) / 100) * misc8Mul(1.6) * cardMul('grow') *
       (1 + evilNguEffects().beardPct / 100);   /* v0.23.0：邪恶付丧共鸣（em_beard）同时加快小神灵成长 */
  if (!(n > 0) || !isFinite(n)) return false;
  if (st.cur >= MACGUFFIN_MAX_LEVEL) return false;
  var next = st.cur + n;
  if (!isFinite(next) || next > MACGUFFIN_MAX_LEVEL) next = MACGUFFIN_MAX_LEVEL;
  if (next === st.cur) return false;
  st.cur = next;
  return true;
}

function macguffinRollDrop(zoneId){
  if (!macguffinsUnlocked()) return null;
  if (Math.random() >= macguffinDropChance(zoneId)) return null;
  var idx = Math.floor(Math.random() * MACGUFFIN_DEFS.length);
  var def = MACGUFFIN_DEFS[idx];
  if (!macGrowCur(def.id, 1)) return null;   // 已满级：不掉，别刷「+1」的假提示
  return def;
}

/** 每 15 次击杀，已装备的小神灵各 +1 本轮等级 */
function macguffinKillTick(){
  if (!macguffinsUnlocked()) return;
  var mg = gameState.macguffins;
  mg.kills = intOf(mg.kills) + 1;
  if (mg.kills < 15) return;
  mg.kills = 0;
  var slots = macSlots();
  for (var i = 0; i < slots.length; i++) macGrowCur(slots[i], 1);
}

/** 重生固化：本轮 ≥30 分钟时，已装备的小神灵按 50%（misc6 +10%）把本轮等级并入永久 */
function macguffinSolidify(minutes){
  if (!macguffinsUnlocked()) return { gained: 0, skipped: true };

  /* 先按装备槽算出整笔收益并做有限性校验，确认没问题再落盘 */
  var slots = macSlots();
  var rate = macSolidifyRate();
  var plan = [];
  var total = 0;
  var canSolidify = minutes >= MACGUFFIN_SOLIDIFY_MIN_MINUTES;
  for (var i = 0; i < slots.length; i++){
    var st = macState(slots[i]);
    var gain = canSolidify ? Math.floor(st.cur * rate) : 0;
    if (!isFinite(gain) || gain < 0) gain = 0;
    var nextPerm = st.perm + gain;
    if (!isFinite(nextPerm) || nextPerm > MACGUFFIN_MAX_LEVEL){
      nextPerm = MACGUFFIN_MAX_LEVEL;
      gain = Math.max(0, nextPerm - st.perm);
    }
    plan.push({ st: st, perm: nextPerm, gain: gain });
    total += gain;
  }
  if (!isFinite(total)) total = 0;

  for (var j = 0; j < plan.length; j++){
    plan[j].st.perm = plan[j].perm;
    plan[j].st.cur = 0;
  }

  /* 所有颜色的「本轮等级」一律清零（槽外的也不跨轮保留） */
  for (var k = 0; k < MACGUFFIN_DEFS.length; k++) macState(MACGUFFIN_DEFS[k].id).cur = 0;
  gameState.macguffins.kills = 0;

  return { gained: total, skipped: false, minutes: minutes, tooShort: !canSolidify };
}

/* ---------- 小神灵挂件：界面 ---------- */
var MG_REFS = {};

function buildMacguffinUI(){
  var host = E('mg-list');
  if (!host) return;
  host.innerHTML = '';
  MG_REFS = {};

  for (var i = 0; i < MACGUFFIN_DEFS.length; i++){
    var def = MACGUFFIN_DEFS[i];
    var row = document.createElement('div');
    row.className = 'mg-row';
    row.dataset.mg = def.id;
    row.innerHTML =
      '<span class="mg-dot" style="background:' + def.color + '"></span>' +
      '<div class="mg-info">' +
        '<div class="mg-name">' + def.name + '<i class="mg-tag">' + def.short + '</i></div>' +
        '<div class="mg-desc">' + def.desc + '</div>' +
      '</div>' +
      '<div class="mg-nums">' +
        '<span>本轮 <b data-f="cur">0</b></span>' +
        '<span>永久 <b data-f="perm">0</b></span>' +
        '<span class="mg-mul">×<b data-f="mul">1.00</b></span>' +
      '</div>' +
      '<button class="btn btn-mini mg-btn" data-mg-act="toggle">装备</button>';
    host.appendChild(row);
    MG_REFS[def.id] = {
      row: row,
      cur: row.querySelector('[data-f="cur"]'),
      perm: row.querySelector('[data-f="perm"]'),
      mul: row.querySelector('[data-f="mul"]'),
      btn: row.querySelector('[data-mg-act="toggle"]')
    };
  }
}

function updateMacguffinView(){
  var list = E('mg-list');
  if (!list) return;

  var slots = macSlots();
  var curSum = 0, permSum = 0;
  for (var i = 0; i < MACGUFFIN_DEFS.length; i++){
    curSum += macState(MACGUFFIN_DEFS[i].id).cur;
    permSum += macState(MACGUFFIN_DEFS[i].id).perm;
  }
  setText(E('mg-slots'), slots.length + ' / ' + macguffinSlotsMax());
  setText(E('mg-cur'), String(curSum));
  setText(E('mg-perm'), String(permSum));
  setText(E('mg-rate'), Math.round(macSolidifyRate() * 100) + '%');
  setText(E('mg-time'), mmss(gameState.rebirth.elapsed));

  var unlocked = macguffinsUnlocked();
  for (var k = 0; k < MACGUFFIN_DEFS.length; k++){
    var def = MACGUFFIN_DEFS[k];
    var refs = MG_REFS[def.id];
    if (!refs) continue;
    var st = macState(def.id);
    var on = macEquipped(def.id);
    setText(refs.cur, String(st.cur));
    setText(refs.perm, String(st.perm));
    setText(refs.mul, macMul(def.id).toFixed(2));
    refs.row.classList.toggle('on', on);
    refs.row.classList.toggle('locked', !unlocked);
    setText(refs.btn, on ? '卸下' : '装备');
    refs.btn.disabled = !unlocked || (!on && slots.length >= macguffinSlotsMax());
  }
}

/** 装备 / 卸下 */
function macToggle(id){
  if (!macguffinsUnlocked()){ toast('历史击败第 ' + MACGUFFIN_UNLOCK_STAGE + ' 关后解锁小神灵挂件'); return; }
  var def = macDef(id);
  if (!def) return;                      // 未知 id：先校验定义，别先改状态
  var slots = macSlots();
  var idx = slots.indexOf(id);
  if (idx >= 0){
    slots.splice(idx, 1);
    toast('已卸下「' + macDef(id).name + '」（永久等级仍然生效）');
  } else {
    if (slots.length >= macguffinSlotsMax()){ toast('挂件槽已满（' + macguffinSlotsMax() + ' 个）'); return; }
    slots.push(id);
    toast('已装备「' + macDef(id).name + '」');
  }
  saveGame(true);
  updateMacguffinView();
  updateUI();
}

function faithCapEff(){
  var f = gameState.faith;
  if (challengeBonus().cirnoLock) return 99;   // ⑨⑨！
  /* v0.26.0：能力卡「大天狗的垄断特许证」信仰上限 +30%/级（加算进装备上限百分点） */
  var mul = 1 + ((equipBonus().faithCapPct || 0) + marketCardFaithPct()) / 100;
  if (selloutHas('moriya_badge')) mul *= 1.3;
  /* v0.25.0：邪恶微调 · 信仰裂变循环（上限）+ 邪恶奇迹 · 信仰实体化（上限与功率） */
  return f.cap * mul * macMul('purple') * qpCapMul() * cardMul('cap') * evilHackMul('eh_faith') * evilWishFaithMul();
}

/** 信仰效率：基础 × (1 + 装备效率%) × 香火鼎盛 × 邪恶奇迹 · 信仰实体化（功率） */
function faithPowerEff(){
  var f = gameState.faith;
  return f.power * (1 + (equipBonus().faithPowerPct || 0) / 100) * wishFaithMul() * cardMul('eff') * evilWishFaithMul();
}

/** 信仰恢复：基础 × (1 + 装备恢复%) × 香火鼎盛 × 徽章 ×1.3 × 邪恶微调 · 信仰裂变循环 */
function faithBarsEff(){
  var f = gameState.faith;
  /* v0.26.0：大天狗的垄断特许证同样 +30%/级 信仰恢复（加算） */
  var mul = (1 + ((equipBonus().faithBarsPct || 0) + marketCardFaithPct()) / 100) * wishFaithMul() * evilHackMul('eh_faith');
  if (selloutHas('moriya_badge')) mul *= 1.3;
  return f.bars * mul * macMul('purple') * cardMul('eff');   // 小神灵：紫欲（信仰恢复）+ 四季卡牌效率
}

function wishFaithMul(){ return 1 + wishLv('wish_faith') * 0.25; }

/** 已分配的信仰总量 = 隙间微调 + 奇迹研究池 */
function calcFaithUsed(){
  var used = gameState.wish ? (gameState.wish.fAlloc || 0) : 0;
  if (gameState.hack && gameState.hack.alloc){
    for (var k in gameState.hack.alloc) used += gameState.hack.alloc[k] || 0;
  }
  if (gameState.evilHacks && gameState.evilHacks.allocated){
    for (var ek in gameState.evilHacks.allocated) used += gameState.evilHacks.allocated[ek] || 0;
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
    if (over > 0 && gameState.evilHacks && gameState.evilHacks.allocated){
      for (var ek in gameState.evilHacks.allocated){
        if (over <= 0) break;
        var takeE = Math.min(gameState.evilHacks.allocated[ek] || 0, Math.ceil(over));
        gameState.evilHacks.allocated[ek] = Math.max(0, (gameState.evilHacks.allocated[ek] || 0) - takeE);
        over -= takeE;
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
  if (gameState.evilHacks && gameState.evilHacks.allocated){
    for (var ek in gameState.evilHacks.allocated) gameState.evilHacks.allocated[ek] = 0;
  }
  refreshFaithIdle();
}

function wishLevelSum(){
  var n = 0;
  for (var i = 0; i < WISH_DEFS.length; i++) n += wishLv(WISH_DEFS[i].id);
  return n;
}

/** 邪恶守矢奇迹总等级（只算 10 项邪恶奇迹） */
function evilWishLevelSum(){
  var n = 0;
  for (var i = 0; i < EVIL_WISHES.length; i++) n += wishLv(EVIL_WISHES[i].id);
  return n;
}

/** 守矢奇迹总等级（普通 + 邪恶；成就奖杯 / 统计 / 离线报告用） */
function wishAllLevelSum(){ return wishLevelSum() + evilWishLevelSum(); }

function hackLevelSum(){
  var n = 0;
  for (var i = 0; i < HACK_DEFS.length; i++) n += hackLv(HACK_DEFS[i].id);
  return n;
}

/** 邪恶隙间微调总等级 */
function evilHackLevelSum(){
  var n = 0;
  for (var i = 0; i < EVIL_HACKS.length; i++) n += evilHackLv(EVIL_HACKS[i].id);
  return n;
}

/** 隙间微调总等级（普通 + 邪恶；统计 / 离线报告用） */
function hackAllLevelSum(){ return hackLevelSum() + evilHackLevelSum(); }

/* =========================================================
   v0.25.0：邪恶树解锁辅助
   · 解锁条件看「邪恶难度历史最高关」（永远保留，切回普通也不丢）
   · 邪恶微调投入只在邪恶难度下开放；邪恶奇迹按设计稿仅要求邪恶历史关 18（可在任意难度研究）
   ========================================================= */
function evilBestStageHist(){
  var e = gameState && gameState.evil;
  var n = e ? Math.max(0, Math.floor(numOr(e.bestStage, 0))) : 0;
  n = Math.max(n, Math.floor(numOr(gameState && gameState.evilBestStage, 0)));
  if (typeof isEvil === 'function' && isEvil()){
    n = Math.max(n, Math.floor(numOr(gameState.incursion && gameState.incursion.bestStageEver, 0)));
  }
  return n;
}

function evilHackOwned(){
  /* v0.25.0 实装提示词：动态判定 (gameState.evilBestStage || 0) >= 15（evilBestStageHist 同时兼容 evil.bestStage） */
  return evilBestStageHist() >= ((EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.unlockEvilStage) || 15);
}

function evilHackUnlocked(){
  return !challengeActiveChallenge() && evilHackOwned() && (typeof isEvil === 'function') && !!isEvil();
}

function evilHackLockHint(){
  if (challengeActiveChallenge()) return '挑战期间邪恶微调已封印，进度暂停，无法投入信仰。';
  if (!evilHackOwned()) return '邪恶隙间微调要邪恶难度历史击败第 ' + ((EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.unlockEvilStage) || 15) + ' 关后解锁';
  return '仅在邪恶难度下可向邪恶微调投入信仰';
}

function evilWishOwned(){
  /* 动态判定 (gameState.evilBestStage || 0) >= 18 */
  return evilBestStageHist() >= ((EVIL_WISH_CONFIG && EVIL_WISH_CONFIG.unlockEvilStage) || 18);
}

function evilWishLockHint(){
  return '邪恶守矢奇迹要邪恶难度历史击败第 ' + ((EVIL_WISH_CONFIG && EVIL_WISH_CONFIG.unlockEvilStage) || 18) + ' 关后解锁';
}

/** 单条邪恶奇迹的前置（树解锁 + 额外邪恶关数前置） */
function evilWishReqMet(def){
  if (!def || !evilWishOwned()) return false;
  var need = def.unlockEvilStage || 0;
  return need <= 0 || evilBestStageHist() >= need;
}

/* =========================================================
   守矢神社奇迹（Wishes）
   ========================================================= */
function wishUnlocked(){
  /* v0.23.0：永久解锁门槛走 unlockBestStage()，邪恶难度下不会被当前轨 1..25 关误判回未解锁 */
  if (unlockBestStage() < WISH_UNLOCK_STAGE) return false;
  var t4 = TITANS[3];
  if (!t4) return true;
  return (titanState(t4).kills | 0) >= 1;   // 必须先打赢 4 号泰坦
}

function wishDef(id){
  for (var i = 0; i < WISH_DEFS.length; i++) if (WISH_DEFS[i].id === id) return WISH_DEFS[i];
  for (var j = 0; j < EVIL_WISHES.length; j++) if (EVIL_WISHES[j].id === id) return EVIL_WISHES[j];
  return null;
}

/** 奇迹属于哪棵树：'evil'（ew_ 前缀，存 gameState.evilWishes） / 'normal'（存 gameState.wish） */
function wishTreeOf(def){
  if (!def || !def.id) return 'normal';
  return def.id.indexOf('ew_') === 0 ? 'evil' : 'normal';
}

function wishStoreOf(id){
  return (typeof id === 'string' && id.indexOf('ew_') === 0)
    ? (gameState.evilWishes || { active:{}, levels:{}, progress:{} })
    : (gameState.wish || { active:{}, lv:{}, prog:{} });
}

function wishLv(id){
  var st = wishStoreOf(id);
  var map = st ? (st.levels || st.lv) : null;
  var v = map ? map[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : 0;
}

function wishProg(id){
  var st = wishStoreOf(id);
  var map = st ? (st.progress || st.prog) : null;
  var v = map ? map[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, v) : 0;
}

function wishCost(def){
  if (!def) return 1;
  var lv = wishLv(def.id);
  if (typeof def.costAt === 'function') return Math.max(1, Math.floor(def.costAt(lv)));
  return Math.max(1, Math.floor(def.baseCost));
}

function wishMaxed(def){ return !!def && wishLv(def.id) >= def.maxLv; }

/** 可同时激活的奇迹数量：1 + 双倍愿望位等级 + 第四奇迹神龛（3 → 4，普通 / 邪恶奇迹共用槽位） */
function wishSlots(){ return 1 + wishLv('wish_slot') + evilWishLv('ew_wish_slot'); }

function wishActiveIds(){
  var out = [];
  for (var i = 0; i < WISH_DEFS.length; i++){
    var def = WISH_DEFS[i];
    if (stageRequirementMet(def) && gameState.wish.active[def.id]) out.push(def.id);
  }
  if (evilWishOwned()){
    for (var j = 0; j < EVIL_WISHES.length; j++){
      var edef = EVIL_WISHES[j];
      if (evilWishReqMet(edef) && gameState.evilWishes.active[edef.id]) out.push(edef.id);
    }
  }
  return out;
}

/**
 * 三资源研究池的每秒基础进度（按树区分指数）：
 *   普通奇迹：E^0.18 × M^0.18 × R3^0.28 × 3
 *   邪恶奇迹：E^0.14 × M^0.14 × R3^0.24 × 3（信仰权重显著更高）
 */
function wishBaseRateFor(tree){
  var w = gameState.wish;
  var e = Math.max(0, Math.floor(w.eAlloc || 0));
  var m = Math.max(0, Math.floor(w.mAlloc || 0));
  var f = Math.max(0, Math.floor(w.fAlloc || 0));
  var expE = 0.18, expM = 0.18, expF = 0.28;
  if (tree === 'evil'){
    var cfg = EVIL_WISH_CONFIG || {};
    expE = (typeof cfg.expE === 'number') ? cfg.expE : 0.14;
    expM = (typeof cfg.expM === 'number') ? cfg.expM : 0.14;
    expF = (typeof cfg.expF === 'number') ? cfg.expF : 0.24;
  }
  return Math.pow(1 + e * energyPowerEff(), expE) *
         Math.pow(1 + m * magicPowerEff(), expM) *
         Math.pow(1 + f * faithPowerEff(), expF) *
         3;
}

function wishBaseRate(){ return wishBaseRateFor('normal'); }
function evilWishBaseRate(){ return wishBaseRateFor('evil'); }

/** 研究速度倍率：装备/套装/徽章/隙间微调 */
function wishSpeedMul(){
  var pct = (equipBonus().wishPct || 0);   // 含风神奇物志 +20%
  if (gameState.setBonus.suwako) pct += 25;
  if (selloutHas('moriya_badge')) pct += 20;
  pct += (hackMul('h_wish') - 1) * 100;
  /* 挑战口径与 nguSpeedBonus 对齐：⑨ 挑战屏蔽橙欲，无装挑战屏蔽图鉴乘区 */
  var cbW = challengeBonus();
  var macW = cbW.cirnoLock ? 1 : macMul('orange');
  var misc4W = (cbW.gearDisabled || !gameState.setBonus.misc4) ? 1 : 1.5;
  /* v0.21.3：misc6 毕业文案里写的「奇迹与微调 ×1.5」以前从未生效，这里补上（无装挑战同样屏蔽） */
  var misc6W = (cbW.gearDisabled || !gameState.setBonus.misc6) ? 1 : 1.5;
  /* v0.23.0：邪恶 NGU · 邪恶祈愿褶皱（em_wish）—— 未解锁 / 无等级时乘 1，普通数值逐位不变 */
  var evilWishW = 1 + evilNguEffects().wishPct / 100;
  /* v0.26.0：后户四季万能通票 · 守矢奇迹研究速度 +25%/级（独立乘区） */
  return (1 + pct / 100) * misc4W * misc6W * diggerWishMul() * macW * cardMul('wish') * evilWishW * marketCardWishSpeedMul();
}

/** 每秒总进度（按树算，三池齐投 ×1.5；返回该树总速率，尚未按激活条数均分） */
function wishSecRate(tree){
  var w = gameState.wish;
  var all = (w.eAlloc > 0) && (w.mAlloc > 0) && (w.fAlloc > 0);
  return wishBaseRateFor(tree === 'evil' ? 'evil' : 'normal') * (all ? 1.5 : 1.0) * wishSpeedMul();
}

function evilWishSecRate(){ return wishSecRate('evil'); }

function stepWishes(dt){
  if (!wishUnlocked() && !evilWishOwned()) return;
  var ids = wishActiveIds();
  if (!ids.length) return;
  var total = ids.length;

  for (var i = 0; i < ids.length; i++){
    var def = wishDef(ids[i]);
    if (!def) continue;
    var tree = wishTreeOf(def);
    if (tree === 'evil' && !evilWishReqMet(def)) continue;
    var st = (tree === 'evil') ? gameState.evilWishes : gameState.wish;
    if (!st) continue;
    var lvMap = (tree === 'evil') ? (st.levels || (st.levels = {})) : (st.lv || (st.lv = {}));
    var progMap = (tree === 'evil') ? (st.progress || (st.progress = {})) : (st.prog || (st.prog = {}));
    var actMap = (st.active || (st.active = {}));
    if ((lvMap[def.id] | 0) >= def.maxLv){
      progMap[def.id] = 0;
      actMap[def.id] = false;   // 满级自动停研，释放槽位与速度
      continue;
    }
    var rate = wishSecRate(tree) / total;
    if (!(rate > 0)) continue;
    var p = clampProgress(wishProg(def.id) + rate * dt);
    var guard = 0;
    while (p >= wishCost(def) && intOf(lvMap[def.id]) < def.maxLv && guard++ < 5000){
      p -= wishCost(def);
      lvMap[def.id] = intOf(lvMap[def.id]) + 1;
      var pfx = (tree === 'evil') ? '邪恶奇迹' : '守矢奇迹';
      pushLog(pfx + '：「' + def.name + '」升到 Lv.' + lvMap[def.id], 'good');
      toast((tree === 'evil' ? '邪恶奇迹升阶：' : '奇迹升阶：') + def.name + ' Lv.' + lvMap[def.id]);
    }
    progMap[def.id] = clampProgress(p);
  }
}

/** 激活 / 取消激活（受槽位限制） */
function wishToggle(id){
  var def = wishDef(id);
  if (!def) return;
  var tree = wishTreeOf(def);
  if (tree === 'evil'){
    if (!evilWishOwned()){ toast(evilWishLockHint()); return; }
    if (!evilWishReqMet(def)){ toast('需先击败邪恶第 ' + def.unlockEvilStage + ' 关，才能激活「' + def.name + '」'); return; }
    var es = gameState.evilWishes;
    if (es.active[id]){
      es.active[id] = false;
      updateUI();
      return;
    }
    if (wishMaxed(def)){ toast('「' + def.name + '」已经满级'); return; }
    if (wishActiveIds().length >= wishSlots()){
      toast('奇迹槽位已满（' + wishSlots() + ' 个），升「双倍愿望位」或「第四奇迹神龛」可扩容');
      return;
    }
    es.active[id] = true;
    updateUI();
    return;
  }
  if (!stageRequirementMet(def)) return;
  if (!wishUnlocked()){ toast(wishLockHint()); return; }
  var w = gameState.wish;
  if (w.active[id]){
    w.active[id] = false;
    updateUI();
    return;
  }
  if (wishMaxed(def)){ toast('「' + def.name + '」已经满级'); return; }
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
  return unlockBestStage() >= HACK_UNLOCK_STAGE && wishLevelSum() >= 3;
}

/** 未解锁时的具体原因（提示用） */
function wishLockHint(){
  if (unlockBestStage() < WISH_UNLOCK_STAGE){
    return '守矢奇迹要通关第 ' + WISH_UNLOCK_STAGE + ' 关才通电（地灵殿篇）';
  }
  return '还要先打赢 4 号泰坦「泄矢诹访子」至少 1 次，才能许愿';
}

function hackLockHint(){
  if (unlockBestStage() < HACK_UNLOCK_STAGE){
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
  if (typeof v !== 'number' || !isFinite(v)) return 0;
  /* 运行期再夹一次：存档被手改成 Lv.100000 时也不能让倍率爆成 Infinity */
  return Math.max(0, Math.min(HACK_MAX_LEVEL, Math.floor(v)));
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
  var cost = d.baseCost * Math.pow(1.18, hackLv(id));
  if (!isFinite(cost)) return NUM_MAX;
  return Math.max(1, Math.min(NUM_MAX, Math.floor(cost)));
}

/** 微调总倍率 = (1 + L×线性) × 里程碑^(L/步长)；琪露诺挑战中禁用加成 */
function hackMul(id){
  if (challengeBonus().cirnoLock) return 1;   // ⑨ 挑战：微调加成整体屏蔽
  var d = hackDef(id);
  if (!d) return 1;
  var lv = hackLv(id);
  var mul = (1 + lv * d.lin) * Math.pow(d.msMul, Math.floor(lv / d.msStep));
  /* 指数项可能顶到 double 上限：统一收口到 NUM_MAX，绝不让 Infinity 流进 EXP 公式 */
  if (!isFinite(mul) || mul > NUM_MAX) return NUM_MAX;
  return mul > 0 ? mul : 1;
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
  if (hackUnlocked()){
    for (var i = 0; i < HACK_DEFS.length; i++){
      var d = HACK_DEFS[i];
      var alloc = hackAllocLv(d.id);
      if (alloc <= 0) continue;
      var p = clampProgress(hackProg(d.id) + alloc * hackSecRate() * dt);
      var guard = 0;
      while (p >= hackCost(d.id) && guard++ < 5000){
        p -= hackCost(d.id);
        gameState.hack.lv[d.id] = intOf(gameState.hack.lv[d.id]) + 1;
        var lvNow = gameState.hack.lv[d.id];
        if (lvNow % d.msStep === 0){
          pushLog('隙间微调：「' + d.name + '」Lv.' + lvNow + ' 触发里程碑 ×' + d.msMul, 'good');
          toast('隙间微调里程碑：' + d.name + ' ×' + d.msMul);
        }
      }
      gameState.hack.prog[d.id] = clampProgress(p);
    }

    /* 河童黑客脚本：到点收手 */
    stepHackMilestones();
  }
  /* v0.25.0：邪恶微调与普通微调同一入口推进（离线 / 在线统一走 stepHacks） */
  if (typeof stepEvilHacks === 'function') stepEvilHacks(dt);
}

/* 便捷：信仰投放速率（1 点信仰每秒产出的进度） */
function hackSpeedMul(){
  var m = 1 + (equipBonus().hackPct || 0) / 100;
  /* v0.21.3：misc6「奇迹与微调 ×1.5」补齐，与 wishSpeedMul 同口径 */
  var misc6W = (challengeBonus().gearDisabled || !gameState.setBonus.misc6) ? 1 : 1.5;
  var cb = challengeBonus();
  /* v0.23.0：em_wish 同样作用于隙间微调速度（无等级时乘 1） */
  var evilWishW = 1 + evilNguEffects().wishPct / 100;
  return m * (gameState.setBonus.misc4 && !cb.gearDisabled ? 1.5 : 1) * misc6W * diggerWishMul() * (cb.cirnoLock ? 1 : macMul('orange')) * cardMul('wish') * evilWishW;
}

/** 隙间微调每秒单点进度：信仰效率 × 微调速度词条/套装 */
function hackSecRate(){ return Math.max(0.0001, faithPowerEff() * hackSpeedMul()); }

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
  var def = hackDef(id);
  if (!def) return;                       // 存档里出现未知 id 时不炸（兄弟函数都有这道判空）
  var need = tickNeed(hackCost(id), hackSecRate());
  var cur = hackAllocLv(id);
  var idle = Math.floor(gameState.faith.idle);
  if (cur > need){
    gameState.hack.alloc[id] = need;
    refreshFaithIdle();
    toast('「' + def.name + '」已裁剪多余分配');
    return;
  }
  if (idle < 1){ toast('闲置信仰不足，无法补足 ' + fmt(need - cur) + ' 点'); return; }
  gameState.hack.alloc[id] = cur + Math.min(need - cur, idle);
  refreshFaithIdle();
}

/* =========================================================
   v0.25.0：邪恶隙间微调（Evil Hacks）
   ========================================================= */
function evilHackProg(id){
  var v = gameState.evilHacks && gameState.evilHacks.progress ? gameState.evilHacks.progress[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, v) : 0;
}

function evilHackAllocLv(id){
  var v = gameState.evilHacks && gameState.evilHacks.allocated ? gameState.evilHacks.allocated[id] : 0;
  return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.floor(v)) : 0;
}

/** 单级进度成本 = baseCost × 1.012^lv（baseCost = 20,000,000 = 普通微调初始 40,000 × 500） */
function evilHackCost(id){
  var base = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.costBase) || 20000000;
  var g = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.costGrowth) || 1.012;
  var cost = base * Math.pow(g, evilHackLv(id));
  if (!isFinite(cost)) return NUM_MAX;
  return Math.max(1, Math.min(NUM_MAX, Math.floor(cost)));
}

function evilHackAtMilestone(id){
  var lv = evilHackLv(id);
  if (lv <= 0) return false;
  var step = evilHackMilestoneStep();
  return step > 0 && (lv % step) === 0;
}

/** 邪恶微调速度：与普通微调同吃装备 / 套装 / 寻宝 / 橙欲 / 卡牌 / em_wish，再乘「紫妈的隙间批处理」+30%/级 */
function evilHackSpeedMul(){
  /* v0.26.0：evil_misc2 套装「邪恶微调速度 +60%」+ 管狐的耳边吹风（大天狗卡）+25%/级（仅邪恶微调） */
  var eqEH = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.evilHackPct) && eq.evilHackPct > 0) eqEH = eq.evilHackPct;
  }
  var m = hackSpeedMul() * ((typeof evilWishHackSpeedMul === 'function') ? evilWishHackSpeedMul() : 1) *
          (1 + eqEH / 100) * ((typeof marketCardEvilHackSpeedMul === 'function') ? marketCardEvilHackSpeedMul() : 1);
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 邪恶微调每秒单点进度：信仰效率 × 邪恶微调速度 */
function evilHackSecRate(){ return Math.max(0.0001, faithPowerEff() * evilHackSpeedMul()); }

/** 仅在邪恶难度下推进；普通难度 / 挑战中暂停（等级 / 进度 / 分配全部保留，切回邪恶继续） */
function stepEvilHacks(dt){
  if (!evilHackUnlocked()) return;
  var step = evilHackMilestoneStep();
  var msMul = (EVIL_HACK_CONFIG && EVIL_HACK_CONFIG.milestoneMul) || 1.25;
  for (var i = 0; i < EVIL_HACKS.length; i++){
    var d = EVIL_HACKS[i];
    var alloc = evilHackAllocLv(d.id);
    if (alloc <= 0) continue;
    var p = clampProgress(evilHackProg(d.id) + alloc * evilHackSecRate() * dt);
    var guard = 0;
    while (p >= evilHackCost(d.id) && evilHackLv(d.id) < EVIL_HACK_MAX_LEVEL && guard++ < 5000){
      p -= evilHackCost(d.id);
      gameState.evilHacks.levels[d.id] = Math.min(EVIL_HACK_MAX_LEVEL, intOf(gameState.evilHacks.levels[d.id]) + 1);
      var lvNow = gameState.evilHacks.levels[d.id];
      if (step > 0 && lvNow % step === 0){
        pushLog('邪恶微调：「' + d.name + '」Lv.' + lvNow + ' 触发里程碑 ×' + msMul, 'good');
        toast('邪恶微调里程碑：' + d.name + ' ×' + msMul);
      }
    }
    gameState.evilHacks.progress[d.id] = clampProgress(p);
  }
}

function evilHackAllocAdd(id, dir){
  if (dir > 0 && !evilHackUnlocked()){ toast(evilHackLockHint()); return; }
  var cur = evilHackAllocLv(id);
  var idle = Math.floor(gameState.faith.idle);
  if (dir > 0){
    if (idle < 1){ toast('没有闲置信仰可分配'); return; }
    gameState.evilHacks.allocated[id] = cur + Math.max(1, Math.min(idle, moneyAllocAmount(1, idle)));
  } else {
    if (cur < 1) return;
    gameState.evilHacks.allocated[id] = Math.max(0, cur - Math.max(1, Math.min(cur, moneyAllocAmount(-1, cur))));
  }
  refreshFaithIdle();
}

function evilHackCap(id){
  if (!evilHackUnlocked()){ toast(evilHackLockHint()); return; }
  var def = evilHackDef(id);
  if (!def) return;
  var need = tickNeed(evilHackCost(id), evilHackSecRate());
  var cur = evilHackAllocLv(id);
  var idle = Math.floor(gameState.faith.idle);
  if (cur > need){
    gameState.evilHacks.allocated[id] = need;
    refreshFaithIdle();
    toast('「' + def.name + '」已裁剪多余分配');
    return;
  }
  if (idle < 1){ toast('闲置信仰不足，无法补足 ' + fmt(need - cur) + ' 点'); return; }
  gameState.evilHacks.allocated[id] = cur + Math.min(need - cur, idle);
  refreshFaithIdle();
}

/** 单条邪恶微调「回收」：只把自己已分配的信仰退回闲置池 */
function evilHackReclaim(id){
  var cur = evilHackAllocLv(id);
  if (cur < 1){ toast('这一项本来就没有分配'); return 0; }
  gameState.evilHacks.allocated[id] = 0;
  refreshFaithIdle();
  toast('已回收 ' + fmt(cur) + ' 点信仰');
  return cur;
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
    var exp = addExp(Math.max(20, Math.floor((60 + 40 * Math.min(s.streak, 10)) * mult * expGainMul())));
    body = '<b class="ap-good">中吉 · 顿悟</b><br>签文只有四个字：「去修行吧」。你居然真的变强了。<br>' +
           '<span class="ap-reward">+' + fmt(exp) + ' EXP</span>' +
           '<div class="modal-hint">已计入 EXP 总加成 ×' + fmtMult(expGainMul()) + '</div>';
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

/* =========================================================
   付丧灵气（Beards of Power）—— 第 178 关解锁
   零抢占：激活不扣也不占灵力 / 魔力，按「资源总量（上限 × 效率）」自动生长。
   生长模型 = 进度池 + 单级需求曲线（不再按秒直接加等级）：
     gainPerSec  = TSUKU_BASE_SPEED × max(1, 上限×效率)^0.22 × beardSpeedMult
     req(tempLv) = 120 × 1.015^tempLv × (1 + tempLv × 0.08)
     prog += gainPerSec × dt；while (prog >= req(temp)) { prog -= req(temp); temp += 1 }
   ========================================================= */
/*
 * 生长曲线常量定义在 data/systems.js，由 js/state.js 转成全局别名——但那边只转了旧名字
 * （TSUKU_REF_TOTAL / TSUKU_BASE_RATE / TSUKU_GROW_POW / TSUKU_EFF_POW / TSUKU_MAX_LV），
 * 新加的几个这里直接以 GAME_DATA 兜底：先看有没有同名全局，没有再取导出值，最后才是写死的默认，
 * 避免 js/state.js 还没补别名时整段付丧灵气 ReferenceError。
 */
function tsukuNum(v, fallback){ return (typeof v === 'number' && isFinite(v)) ? v : fallback; }
var TSUKU_BASE_SPEED = tsukuNum(TSUKU_BASE_SPEED, tsukuNum(GAME_DATA.TSUKU_BASE_SPEED, 2.57e-5));
var TSUKU_CAP_POW    = tsukuNum(TSUKU_CAP_POW,    tsukuNum(GAME_DATA.TSUKU_CAP_POW, 0.22));
var TSUKU_REQ_BASE   = tsukuNum(TSUKU_REQ_BASE,   tsukuNum(GAME_DATA.TSUKU_REQ_BASE, 120));
var TSUKU_REQ_GROW   = tsukuNum(TSUKU_REQ_GROW,   tsukuNum(GAME_DATA.TSUKU_REQ_GROW, 1.015));
var TSUKU_REQ_LIN    = tsukuNum(TSUKU_REQ_LIN,    tsukuNum(GAME_DATA.TSUKU_REQ_LIN, 0.08));
var TSUKU_MAX_STEPS  = tsukuNum(TSUKU_MAX_STEPS,  tsukuNum(GAME_DATA.TSUKU_MAX_STEPS, 10000));
function tsukuUnlocked(){ return unlockBestStage() >= TSUKU_UNLOCK_STAGE; }

/**
 * 已解锁的激活槽（初始 1 槽，上限 6 槽）。来源全部按 id 派生，不额外写状态：
 *   第 2 / 4 槽：经验商店 tsukuSlot2（50,000 EXP）/ tsukuSlot4（250,000 EXP）
 *   第 3 / 6 槽：八云紫的圈钱小店 tsuku_slot_a（450 AP）/ tsuku_slot_b（900 AP）
 *   第 5 槽  ：守矢奇迹 wish_tsuku_slot（高阶奇迹，奇迹定义上架后自动生效）
 *   tsukuSlot（v0.21.0 的旧商品）继续算，避免老存档买了槽却掉回 1 槽。
 *
 * v0.21.2：拆出 tsukuSlotsOn(st)——清洗阶段 gameState 还没换上新对象，
 * 只能拿「正在清洗的那个 state」来算槽位（读档裁剪超额激活用）。
 */
function tsukuSlotsOn(st){
  st = st || gameState;
  if (!st || !st.incursion) return 0;
  if (numOr(st.incursion.bestStageEver, 0) < TSUKU_UNLOCK_STAGE) return 0;

  var n = TSUKU_SLOT_BASE;
  var pur = (st.expShop && st.expShop.purchased) ? st.expShop.purchased : {};
  var shopIds = ['tsukuSlot2', 'tsukuSlot4', 'tsukuSlot'];
  for (var i = 0; i < shopIds.length; i++){
    var v = Math.max(0, Math.floor(numOr(pur[shopIds[i]], 0)));
    var cap = (typeof shopLvCapOf === 'function') ? shopLvCapOf(shopIds[i]) : 0;
    n += (cap > 0) ? Math.min(v, cap) : v;
  }
  var bought = (st.sellout && st.sellout.bought) ? st.sellout.bought : {};
  n += Math.max(0, Math.floor(numOr(bought.tsuku_slot_a, 0)));
  n += Math.max(0, Math.floor(numOr(bought.tsuku_slot_b, 0)));
  var wl = (st.wish && st.wish.lv) ? st.wish.lv : {};
  n += Math.max(0, Math.floor(numOr(wl.wish_tsuku_slot, 0)));

  if (!isFinite(n) || n < 0) n = 0;
  return Math.min(TSUKU_SLOT_MAX, n);
}

function tsukuSlots(){
  return tsukuSlotsOn(gameState);
}

/**
 * 按槽位数裁掉超额激活项（读档 / 导入时由 js/state.js 的 sanitize 调用）。
 * 顺序固定按 TSUKU_DEFS：保留前 N 条，其余 delete。返回被停用的条数。
 */
function tsukuTrimActiveOn(st){
  st = st || gameState;
  if (!st || !st.tsuku || !st.tsuku.active || typeof st.tsuku.active !== 'object') return 0;
  var allowed = tsukuSlotsOn(st);
  var kept = 0, dropped = 0;
  for (var i = 0; i < TSUKU_DEFS.length; i++){
    var id = TSUKU_DEFS[i].id;
    if (st.tsuku.active[id] !== true) continue;
    if (kept < allowed){ kept++; continue; }
    delete st.tsuku.active[id];
    dropped++;
  }
  return dropped;
}

function tsukuDef(id){
  for (var i = 0; i < TSUKU_DEFS.length; i++){ if (TSUKU_DEFS[i].id === id) return TSUKU_DEFS[i]; }
  return null;
}

function tsukuEnsure(){
  if (!gameState.tsuku || typeof gameState.tsuku !== 'object') gameState.tsuku = { active: {}, lv: {} };
  if (!gameState.tsuku.active || typeof gameState.tsuku.active !== 'object') gameState.tsuku.active = {};
  if (!gameState.tsuku.lv || typeof gameState.tsuku.lv !== 'object') gameState.tsuku.lv = {};
  return gameState.tsuku;
}

/** 惰性补全一条灵气的状态：{ temp, perm, prog }（老存档没有 prog 时补 0） */
function tsukuLv(id){
  var t = tsukuEnsure();
  var st = t.lv[id];
  if (!st || typeof st !== 'object') st = t.lv[id] = { temp: 0, perm: 0, prog: 0 };
  if (!isFinite(st.temp) || st.temp < 0) st.temp = 0;
  if (!isFinite(st.perm) || st.perm < 0) st.perm = 0;
  if (!isFinite(st.prog) || st.prog < 0) st.prog = 0;
  if (st.temp > TSUKU_MAX_LV) st.temp = TSUKU_MAX_LV;
  if (st.perm > TSUKU_MAX_LV) st.perm = TSUKU_MAX_LV;
  if (st.prog > TSUKU_PROG_MAX) st.prog = TSUKU_PROG_MAX;   // v0.21.2：进度池独立护栏
  return st;
}

function tsukuIsActive(id){ return !!tsukuEnsure().active[id]; }

function tsukuActiveCount(){
  var t = tsukuEnsure(), n = 0;
  for (var i = 0; i < TSUKU_DEFS.length; i++){ if (t.active[TSUKU_DEFS[i].id]) n++; }
  return n;
}

/** 点一下激活 / 停用（停用后 permLv 的永久加成照样全额生效） */
function tsukuToggle(id){
  if (!tsukuUnlocked()){ toast('历史击败第 ' + TSUKU_UNLOCK_STAGE + ' 关后解锁付丧灵气'); return false; }
  if (!tsukuDef(id)) return false;
  var t = tsukuEnsure();
  if (t.active[id]){ delete t.active[id]; return true; }
  if (tsukuActiveCount() >= tsukuSlots()){
    toast('激活槽已满（' + tsukuActiveCount() + '/' + tsukuSlots() + '），去经验商店或圈钱小店买「付丧灵气槽」');
    return false;
  }
  t.active[id] = true;
  return true;
}

/** 驱动资源总量 = 上限 × 效率（只看规模，一个点都不扣） */
function tsukuTotalOf(src){
  var cap = (src === 'magic') ? magicCapEff() : energyCapEff();
  var pow = (src === 'magic') ? magicPowerEff() : energyPowerEff();
  var total = cap * pow;
  return (isFinite(total) && total > 0) ? total : 0;
}

/** 本轮已运行分钟数（入库门槛判定用） */
function tsukuRunMinutes(){
  var sec = (gameState.rebirth && gameState.rebirth.elapsed) ? gameState.rebirth.elapsed : 0;
  var m = Math.max(0, sec) / 60;
  return isFinite(m) ? m : 0;
}

/** 升一级所需进度：req(tempLv) = 120 × 1.015^tempLv × (1 + tempLv × 0.08)
 *  指数曲线在 lv 约 47000 处会让 Math.pow 溢出成 Infinity：此时收口到 TSUKU_PROG_MAX
 *  （与进度池同一个常数），进度照常攒、但不再升级，避免出现「req 回落成 120 → 每 tick 白送一级」。 */
function tsukuReq(tempLv){
  var lv = Math.max(0, tempLv || 0);
  var need = TSUKU_REQ_BASE * Math.pow(TSUKU_REQ_GROW, lv) * (1 + lv * TSUKU_REQ_LIN);
  if (!isFinite(need) || need <= 0) return TSUKU_PROG_MAX;
  return need;
}

/** beardSpeedMult = 1 + 装备 / 套装的 tsukuSpeedPct / 100 */
function tsukuSpeedMult(){
  var eq = equipBonus();
  var m = 1 + (eq.tsukuSpeedPct || 0) / 100;
  /* v0.23.0：邪恶 NGU · 邪恶付丧共鸣（em_beard）—— 无等级时乘 1 */
  m *= 1 + evilNguEffects().beardPct / 100;
  return (isFinite(m) && m > 0) ? m : 1;
}

/**
 * 每秒入池进度（注意：是「进度」，不是「级」）：
 *   gainPerSec = TSUKU_BASE_SPEED × max(1, 总量)^TSUKU_CAP_POW × beardSpeedMult
 *
 * baseSpeed = 2.45e-5 的标定过程：
 *   1) 需求曲线积分 P(L) = Σ_{l=0}^{L-1} req(l)：
 *      P(20)=4,993   P(30)=10,131   P(120)=282,994   P(170)=958,888
 *   2) 恒定 gain 下换算成两个锚点的可行区间：
 *      「1 小时 15~30 级」 → gain ∈ [P(15)/3600, P(30)/3600] ≈ [0.880, 2.814]
 *      「24 小时 120~220 级」→ gain ∈ [P(120)/86400, P(220)/86400] ≈ [3.275, 32.71]
 *      两段不相交：1.015 的指数需求曲线在 24 倍时长里要涨约 190 级，比新稿 120~220 的口径更陡，
 *      所以单个标量 gain 不可能同时命中两端，必须在两端之间做取舍。
 *   3) 取「刚解锁 1 小时」为锚点（玩家最先看到的观感，且此时资源上限还没开始膨胀）：
 *      理论下限 gain ≥ P(30)/3600 = 2.814，留一点取整 / 浮点余量后取 gain(1e23) = 2.951 进度/秒 → 1 小时正好 30 级。
 *      同一数字下 24 小时 = 116 级（比 120 的下限低 4 级，约 3.3%）。
 *   4) 0.22 幂次给了它出口：资源上限只要再涨一个数量级（1e23 → 1e24，178 关一天推图的常态），
 *      gain 变成 2.951 × 10^0.22 = 4.90 → 24 小时 135 级，落回 120~220；两个数量级（1e25）24 小时 156 级。
 *   5) baseSpeed = 2.951 / (1e23)^0.22 ≈ 2.57e-5（(1e23)^0.22 = 1.148e5）。
 *   标定假设：178 关刚解锁时 totalCap × power ≈ 1e23（新稿给的 1e22 ~ 1e24 取中）。
 */
function tsukuSpeedOf(def){
  if (!def) return 0;
  var total = tsukuTotalOf(def.src);
  var scale = Math.max(1, total);
  var gain = TSUKU_BASE_SPEED * Math.pow(scale, TSUKU_CAP_POW) * tsukuSpeedMult() * cardMul('grow');
  if (!isFinite(gain) || gain < 0) return 0;
  return gain;
}

/** 当前瞬时「级/秒」= 每秒进度 ÷ 下一级门槛（面板显示用） */
function tsukuLvPerSec(def, tempLv){
  var gain = tsukuSpeedOf(def);
  var need = tsukuReq(tempLv || 0);
  return (gain > 0 && need > 0) ? gain / need : 0;
}

/** 每 tick：只给「激活中」的灵气灌进度池，池够一级就升一级（单 tick 最多 TSUKU_MAX_STEPS 级） */
function stepTsuku(dt){
  if (!tsukuUnlocked()) return;
  if (!(dt > 0)) return;
  var t = tsukuEnsure();
  for (var i = 0; i < TSUKU_DEFS.length; i++){
    var def = TSUKU_DEFS[i];
    if (!t.active[def.id]) continue;
    var gain = tsukuSpeedOf(def);
    if (!(gain > 0)) continue;
    var st = tsukuLv(def.id);
    var next = st.prog + gain * dt;
    st.prog = (isFinite(next) && next < TSUKU_PROG_MAX) ? next : TSUKU_PROG_MAX;
    var steps = 0;
    while (st.temp < TSUKU_MAX_LV){
      var need = tsukuReq(st.temp);
      /* 需求已溢出（lv 约 47000，实际不可达）：停在这一级继续攒进度，不再刷等级 */
      if (!(need > 0) || need >= TSUKU_PROG_MAX) break;
      if (!(st.prog >= need)) break;
      st.prog -= need;
      st.temp += 1;
      if (++steps >= TSUKU_MAX_STEPS) break;
    }
    if (st.temp >= TSUKU_MAX_LV){ st.temp = TSUKU_MAX_LV; st.prog = 0; }
  }
}

/** 生效等级 = permLv + 激活中的 tempLv */
function tsukuEffLv(id){
  var st = tsukuLv(id);
  var perm = Math.max(0, st.perm || 0);
  var temp = tsukuIsActive(id) ? Math.max(0, st.temp || 0) : 0;
  return perm + temp;
}

/** 该灵气的乘区：1 + k × 生效等级^0.65（未解锁恒 1） */
function tsukuMul(id){
  if (!tsukuUnlocked()) return 1;
  var def = tsukuDef(id);
  if (!def) return 1;
  var lv = tsukuEffLv(id);
  if (!(lv > 0)) return 1;
  var mul = 1 + def.k * Math.pow(lv, TSUKU_EFF_POW);
  return (isFinite(mul) && mul > 0) ? mul : 1;
}

/** 六条灵气的合计乘区（轮回拆解单 / 属性分解用） */
function tsukuTotalMul(){
  var m = 1;
  for (var i = 0; i < TSUKU_DEFS.length; i++) m *= tsukuMul(TSUKU_DEFS[i].id);
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 六条灵气的永久等级合计（面板与拆解单的「永久 N Lv」） */
function tsukuPermSum(){
  var n = 0;
  for (var i = 0; i < TSUKU_DEFS.length; i++) n += Math.max(0, tsukuLv(TSUKU_DEFS[i].id).perm || 0);
  return n;
}

/**
 * 入库比例：基础 10%，misc7 毕业套 +5 个百分点，装备词条再加。
 * v0.21.2：无装挑战（gearDisabled）下装备词条已被 equipBonus() 清零，
 * misc7 的永久奖励按同一口径屏蔽——否则会出现「攻防红利被禁、入库红利照吃」的双标。
 */
function tsukuBankRate(){
  var rate = TSUKU_BANK_RATE;
  var cb = challengeBonus();
  if (gameState.setBonus && gameState.setBonus.misc7 && !cb.gearDisabled) rate += TSUKU_BANK_RATE_BONUS;
  rate += (equipBonus().tsukuBankPct || 0) / 100 + qpTsukuBankPct() / 100;
  if (!isFinite(rate) || rate < 0) rate = 0;
  return Math.min(0.5, rate);
}

/**
 * 纯预览：当前重生会入库多少（不写任何状态，面板与轮回拆解单共用）。
 *   perId[id] = 本轮满 30 分钟且该灵气激活中 → floor(tempLv × 入库比例)，否则 0
 *   ready     = 本轮是否已过 30 分钟门槛
 */
function tsukuPreviewBank(){
  var rate = tsukuBankRate();
  var t = gameState.tsuku;
  var lvMap = (t && t.lv && typeof t.lv === 'object') ? t.lv : {};
  var actMap = (t && t.active && typeof t.active === 'object') ? t.active : {};
  var ready = tsukuRunMinutes() >= TSUKU_MIN_MINUTES;
  var perId = {}, total = 0;
  for (var i = 0; i < TSUKU_DEFS.length; i++){
    var id = TSUKU_DEFS[i].id;
    var raw = lvMap[id];
    var temp = (raw && isFinite(raw.temp) && raw.temp > 0) ? Math.min(raw.temp, TSUKU_MAX_LV) : 0;
    var n = (ready && actMap[id] === true && temp > 0) ? Math.floor(temp * rate) : 0;
    if (n > 0) total += n;
    perId[id] = n;
  }
  return { perId: perId, total: total, rate: rate, ready: ready };
}

/**
 * 重生入库（只由 doRebirth 调用）：
 * 本轮 ≥30 分钟才把「激活中」的 tempLv 按比例存进 permLv，随后 tempLv 与进度池一起清零。
 * 返回 { ok, gained, banked, rate }：gained = 总入库等级，banked = 有入库的灵气条数。
 */
function tsukuSolidify(minutes){
  var t = tsukuEnsure();
  var rate = tsukuBankRate();
  var ok = (minutes >= TSUKU_MIN_MINUTES);
  var gained = 0, banked = 0;
  for (var i = 0; i < TSUKU_DEFS.length; i++){
    var def = TSUKU_DEFS[i];
    var st = tsukuLv(def.id);
    if (ok && t.active[def.id] && st.temp > 0){
      var g = Math.floor(st.temp * rate);
      if (g > 0){
        st.perm = Math.min(TSUKU_MAX_LV, (st.perm || 0) + g);
        gained += g;
        banked++;
      }
    }
    st.temp = 0;
    st.prog = 0;
  }
  return { ok: ok, gained: gained, banked: banked, rate: rate };
}

/* ---------- 界面 ---------- */
var TSUKU_REFS = { built: false, rows: {}, helpBound: false };

/** 级/秒这类小速率：别被 fmt() 的四舍五入抹成 0.02 */
function tkRateStr(v){
  if (!(v > 0) || !isFinite(v)) return '0';
  if (v >= 1000) return fmt(v);
  if (v >= 10) return v.toFixed(1);
  if (v >= 1) return v.toFixed(2);
  return trimZero(v.toFixed(3));
}

function buildTsukuList(){
  /* 右上角 [该怎么做?] —— 纯 CSS/JS 折叠，不依赖全局帮助浮窗 */
  if (!TSUKU_REFS.helpBound){
    var hb = E('tk-help-btn');
    if (hb){
      TSUKU_REFS.helpBound = true;
      hb.addEventListener('click', function(){
        var box = E('tk-help');
        if (!box) return;
        box.hidden = !box.hidden;
        hb.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
      });
    }
  }
  var host = E('tk-list');
  if (!host || TSUKU_REFS.built) return;
  host.innerHTML = '';
  TSUKU_REFS.rows = {};
  for (var i = 0; i < TSUKU_DEFS.length; i++){
    var def = TSUKU_DEFS[i];
    var el = document.createElement('div');
    el.className = 'tk-row';
    el.dataset.tk = def.id;
    el.innerHTML =
      '<button class="btn btn-mini tk-btn" type="button" data-tk-on="' + def.id + '">激活</button>' +
      '<div class="tk-main">' +
        '<div class="tk-name">' + def.name + '<span class="tk-src">' + (def.src === 'magic' ? '魔力驱动' : '灵力驱动') + '</span>' +
          '<span class="tk-tag">' + def.tag + '</span><span class="tk-k">k=' + def.k.toFixed(3) + '</span></div>' +
        '<div class="tk-desc">' + def.desc + '</div>' +
        '<div class="tk-lv"><span>本轮 <b data-tk-temp>0</b></span>' +
          '<span>永久 <b data-tk-perm>0</b></span>' +
          '<span>倍率 <b data-tk-mul>×1.00</b></span>' +
          '<span class="tk-speed">+<b data-tk-spd>0</b> 级/秒</span></div>' +
        '<div class="tk-bank"><span>入库 <b data-tk-bank>+0</b></span>' +
          '<span class="tk-bank-left" data-tk-left>· 还差 30 分钟</span></div>' +
        '<div class="tk-prog"><i data-tk-fill></i><span data-tk-progtxt>0 / 120</span></div>' +
      '</div>';
    host.appendChild(el);
    var refs = {
      el: el,
      btn: el.querySelector('[data-tk-on]'),
      temp: el.querySelector('[data-tk-temp]'),
      perm: el.querySelector('[data-tk-perm]'),
      mul: el.querySelector('[data-tk-mul]'),
      spd: el.querySelector('[data-tk-spd]'),
      bank: el.querySelector('[data-tk-bank]'),
      left: el.querySelector('[data-tk-left]'),
      fill: el.querySelector('[data-tk-fill]'),
      progTxt: el.querySelector('[data-tk-progtxt]')
    };
    if (refs.btn){
      (function(id){
        refs.btn.addEventListener('click', function(){
          if (tsukuToggle(id)) updateTsukuView();
        });
      })(def.id);
    }
    TSUKU_REFS.rows[def.id] = refs;
  }
  TSUKU_REFS.built = true;
}

function updateTsukuView(){
  buildTsukuList();
  var unlocked = tsukuUnlocked();
  var slots = tsukuSlots();
  var mins = tsukuRunMinutes();
  var leftMin = Math.max(0, Math.ceil(TSUKU_MIN_MINUTES - mins));
  var preview = tsukuPreviewBank();
  setText(E('tk-slots'), tsukuActiveCount() + ' / ' + slots + '（上限 ' + TSUKU_SLOT_MAX + ' 槽）');
  setText(E('tk-time'), mmss(gameState.rebirth.elapsed));
  setText(E('tk-rate'), Math.round(tsukuBankRate() * 100) + '%');
  var tkCur = 0, tkPerm = 0;
  for (var i = 0; i < TSUKU_DEFS.length; i++){
    var d0 = TSUKU_DEFS[i];
    var s0 = tsukuLv(d0.id);
    tkCur += Math.floor(s0.temp || 0);
    tkPerm += Math.floor(s0.perm || 0);
  }
  setText(E('tk-cur'), fmt(tkCur));
  setText(E('tk-perm'), fmt(tkPerm));
  /* 顶部「预计入库」：六条激活中的 floor(temp × 入库比例) 之和 */
  setText(E('tk-bank'), '+' + fmt(preview.total));
  var note = E('tk-note');
  if (note){
    note.hidden = unlocked;
    setText(note, '历史击败第 ' + TSUKU_UNLOCK_STAGE + ' 关后解锁付丧灵气。');
  }
  for (var j = 0; j < TSUKU_DEFS.length; j++){
    var def = TSUKU_DEFS[j];
    var refs = TSUKU_REFS.rows[def.id];
    if (!refs) continue;
    var st = tsukuLv(def.id);
    var on = tsukuIsActive(def.id);
    refs.el.classList.toggle('on', on);
    refs.btn.textContent = on ? '停用' : '激活';
    refs.btn.disabled = !unlocked;
    setText(refs.temp, fmt(Math.floor(st.temp || 0)));
    setText(refs.perm, fmt(Math.floor(st.perm || 0)));
    setText(refs.mul, '×' + fmtMult(tsukuMul(def.id)));
    setText(refs.spd, on ? tkRateStr(tsukuLvPerSec(def, st.temp)) : '0');
    /* 入库预览 + 30 分钟门槛倒计时 */
    var n = preview.perId[def.id] || 0;
    setText(refs.bank, '+' + fmt(n));
    if (!on){
      setText(refs.left, '· 未激活：不生长、重生不入库');
    } else if (preview.ready){
      setText(refs.left, '· 本轮已满 ' + TSUKU_MIN_MINUTES + ' 分钟，重生时入库');
    } else {
      setText(refs.left, '· 还差 ' + leftMin + ' 分钟（本轮未满 ' + TSUKU_MIN_MINUTES + ' 分钟，不会入库）');
    }
    /* 单级进度池 */
    var need = tsukuReq(st.temp);
    var pctw = Math.max(0, Math.min(1, (st.prog || 0) / need));
    if (refs.fill) refs.fill.style.width = (pctw * 100).toFixed(1) + '%';
    setText(refs.progTxt, fmt(Math.floor(st.prog || 0)) + ' / ' + fmt(Math.floor(need)));
  }
  var warn = E('tk-warn');
  if (warn){
    if (!unlocked) warn.hidden = true;
    else if (tsukuActiveCount() === 0){ warn.hidden = false; setText(warn, '还没有激活任何灵气 —— 点左侧「激活」才会开始生长。'); }
    else if (mins < TSUKU_MIN_MINUTES){ warn.hidden = false; setText(warn, '本轮还差 ' + leftMin + ' 分钟才够入库门槛，现在重生只会清零本轮灵气与进度池。'); }
    else { warn.hidden = true; }
  }
}

/* =========================================================
   东方挑战模式（Challenges）
   ========================================================= */
function challengeById(id){
  for (var i = 0; i < CHALLENGES.length; i++){
    if (CHALLENGES[i].id === id) return CHALLENGES[i];
  }
  /* v0.23.0：邪恶挑战独立放在 EVIL_CHALLENGES，这里统一按 id 查找，
     让 startChallenge / finishChallenge / challengeStep / 横幅 / 结算弹窗复用同一套框架 */
  for (var j = 0; j < EVIL_CHALLENGES.length; j++){
    if (EVIL_CHALLENGES[j].id === id) return EVIL_CHALLENGES[j];
  }
  return null;
}

/** 是否为邪恶专属挑战 id（evilNoGear / evilSpeed） */
function isEvilChallengeId(id){
  for (var i = 0; i < EVIL_CHALLENGES.length; i++){
    if (EVIL_CHALLENGES[i].id === id) return true;
  }
  return false;
}

function challengeRuns(id){
  /* 邪恶挑战的完成次数记在 gameState.evil.challenges（0..3），不写进 gameState.challenge.done */
  if (isEvilChallengeId(id)){
    var ec = gameState.evil && gameState.evil.challenges;
    var en = ec ? Math.floor(numOr(ec[id], 0)) : 0;
    var ed = challengeById(id);
    var maxN = (ed && ed.runMax) ? ed.runMax : 3;
    return Math.max(0, Math.min(maxN, en));
  }
  var d = gameState.challenge && gameState.challenge.done;
  return d ? (d[id] | 0) : 0;
}

function challengeActiveChallenge(){
  return (gameState.challenge && gameState.challenge.active) || null;
}

function challengeUnlocked(){
  return unlockBestStage() >= CHAL_UNLOCK_STAGE;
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
    bloodDisabled: false,
    /* v0.24.0：3 项新邪恶挑战的封印标记（见 design 邪恶挑战 5 项矩阵） */
    evilBasicLock: false,   // 邪恶极简修行：红雾科技 / 守矢奇迹 / 付丧灵气对主线攻防的倍率锁 1
    magicSealed: false,     // 邪恶禁魔试炼：禁魔力分配，血魔法与魔力 NGU 暂停且倍率锁 1
    nguSealed: false        // 邪恶断网修行：普通 NGU 与邪恶 NGU 全部倍率锁 1，进度暂停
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
    if (act.id === 'noGear' || act.id === 'evilNoGear') out.gearDisabled = true;
    if (act.id === 'cirno'){ out.cirnoLock = true; out.nguDisabled = true; }
    if (act.id === 'noBlood') out.bloodDisabled = true;
    if (act.id === 'evil_basic') out.evilBasicLock = true;
    if (act.id === 'evil_no_magic') out.magicSealed = true;
    if (act.id === 'evil_no_ngu') out.nguSealed = true;
  }
  return out;
}

/* ---------- v0.20.17：挑战内「轮內重生」加速 ---------- */

/** 折线查表：stops = [[分钟, 值], ...]，区间内线性插值，两端取端点 */
function challengeStopsAt(stops, minutes){
  var m = Math.max(0, minutes || 0);
  if (!stops || !stops.length) return 0;
  if (m <= stops[0][0]) return stops[0][1];
  for (var i = 0; i < stops.length - 1; i++){
    var a = stops[i], b = stops[i + 1];
    if (m <= b[0]){
      var span = b[0] - a[0];
      if (!(span > 0)) return b[1];
      return a[1] + (b[1] - a[1]) * ((m - a[0]) / span);
    }
  }
  return stops[stops.length - 1][1];
}

/** 挑战专属时间系数（0 → 2.40） */
function challengeTimeFactor(minutes){
  return challengeStopsAt(CHALLENGE_TF_STOPS, minutes);
}

/** 挑战加速倍率（1.00 → 1.30） */
function challengeRebirthAccel(minutes){
  return challengeStopsAt(CHALLENGE_ACCEL_STOPS, minutes);
}

/**
 * 挑战内轮回曲线。不在挑战里返回 null —— 调用方据此完全不改原公式
 * （乘 1、加 0 都是位级无损，非挑战数值一位不动）。
 */
function challengeRebirthCurve(minutes){
  if (!challengeActiveChallenge()) return null;
  return {
    tf: challengeTimeFactor(minutes),
    accel: challengeRebirthAccel(minutes)
  };
}

/** 挑战起手：等价于一次特殊重生（不动 Number 以外的战果） */
function resetRunForChallenge(){
  var inc = gameState.incursion;
  var i;

  /* 挑战内计时按游戏时间从 0 起算（v0.23.1 审计 P1-07） */
  if (gameState.challenge && gameState.challenge.active) gameState.challenge.active.elapsed = 0;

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
  /* v0.23.0：邪恶 NGU 只回收分配，保留当前这一级的进度（与普通 NGU 同口径） */
  if (gameState.evil && gameState.evil.ngus && gameState.evil.ngus.alloc){
    for (var ek in gameState.evil.ngus.alloc){
      gameState.evil.ngus.alloc[ek] = 0;
    }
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
  gameState.blood.bloodDropSpent = 0;   // v0.21.3：挑战内红雾寻宝投入同样清零

  /* 挑战开始时怀表等级和赛钱归零，寻宝队停工。 */
  var msC = moneyState();
  msC.current = 0;
  msC.speedLv = 0; msC.speedProg = 0; msC.speedAlloc = 0;
  msC.multLv = 0; msC.multProg = 0; msC.multAlloc = 0;
  diggerPauseAll('挑战已重置怀表与赛钱');

  gameState.faith.current = 0;
  if (gameState.wish){ gameState.wish.eAlloc = 0; gameState.wish.mAlloc = 0; gameState.wish.fAlloc = 0; }
    if (gameState.hack){ for (var hkC in gameState.hack.alloc) gameState.hack.alloc[hkC] = 0; }
    if (gameState.evilHacks && gameState.evilHacks.allocated){ for (var ehC in gameState.evilHacks.allocated) gameState.evilHacks.allocated[ehC] = 0; }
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
  var isEvilChal = isEvilChallengeId(id);
  var def = challengeById(id);
  if (!def) return;
  if (isEvilChal){
    /* 邪恶挑战：只在邪恶难度下可开启；每项有各自解锁门槛（缺省为邪恶第 10 关） */
    if (typeof isEvil !== 'function' || !isEvil()){ toast('邪恶挑战只能在邪恶难度下开启'); return; }
    if (!evilChallengeUnlocked(id)){
      var needStage = (def.unlockEvilStage != null) ? def.unlockEvilStage : EVIL_CHAL_UNLOCK_STAGE;
      toast('击败邪恶第 ' + needStage + ' 关后解锁「' + def.name + '」');
      return;
    }
  } else if (!challengeUnlocked()){
    toast('历史击败第 ' + CHAL_UNLOCK_STAGE + ' 关后解锁挑战模式');
    return;
  }
  if (challengeActiveChallenge()){ toast('已在挑战中，先完成或放弃当前挑战'); return; }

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
    elapsed: 0,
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
    if (isEvilChallengeId(act.id)){
      /* 邪恶挑战：奖励次数写 gameState.evil.challenges = { evilNoGear: n, evilSpeed: n } */
      var ec = (gameState.evil && typeof gameState.evil === 'object') ? gameState.evil : null;
      if (ec){
        if (!ec.challenges || typeof ec.challenges !== 'object') ec.challenges = defaultEvilChallenges();
        ec.challenges[act.id] = runsBefore + 1;
      }
    } else {
      gameState.challenge.done[act.id] = runsBefore + 1;
    }
    runsAfter = runsBefore + 1;
  }

  /* v0.20.17：挑战内滚出来的 Number 一律不带出，恢复开战前的永久 Number。
     挑战期间 rebirth.number 只是「这一轮的临时倍数」，挑战内重生也不再写回主线。 */
  var keep = Math.max(1, gameState.challenge.savedNumber || 1);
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

/** 每 tick：按游戏时间推进挑战计时并判超时；dt 缺省 0 时只检查不推进 */
function challengeStep(dt){
  var act = challengeActiveChallenge();
  if (!act) return;

  /* 限时按游戏内经过的秒数判定（v0.23.1 审计 P1-07）：
     后台追赶分段 stepGame(d) 时，每一段只消耗对应的 d，不会拿恢复时刻的真实时钟提前判负。 */
  if (typeof act.elapsed !== 'number' || !isFinite(act.elapsed) || act.elapsed < 0) act.elapsed = 0;
  if (typeof dt === 'number' && isFinite(dt) && dt > 0) act.elapsed += dt;

  var def = challengeById(act.id);
  if (def && def.timeLimit && act.elapsed >= def.timeLimit - 1e-9){
    toast('超时！「' + def.name + '」挑战失败，Number 已恢复');
    pushLog('【挑战】' + def.name + ' 超时失败', 'bad');
    finishChallenge(false);
  }
}

/**
 * v0.24.1（审计 P1-01）：限时挑战在后台 / 离线长时补算中的切分。
 *   · 返回 { act, def, timed, limit, remaining, segSec }；
 *   · segSec = 本次补算中「应处于挑战内」的秒数（≤ 剩余时间；非限时挑战为整段）；
 *   · 调用方据此把长时补算切成「挑战内」与「超时后」两段，保证挑战时钟与养成同一时间基准。
 */
function challengeAwaySplit(seconds){
  var act = challengeActiveChallenge();
  if (!act) return null;
  var def = challengeById(act.id);
  var limit = (def && def.timeLimit > 0) ? def.timeLimit : 0;
  var elapsed = Math.max(0, numOr(act.elapsed, 0));
  var remaining = limit > 0 ? Math.max(0, limit - elapsed) : Infinity;
  var sec = Math.max(0, numOr(seconds, 0));
  return {
    act: act,
    def: def,
    timed: limit > 0,
    limit: limit,
    remaining: remaining,
    segSec: limit > 0 ? Math.min(sec, remaining) : sec
  };
}

/**
 * v0.24.1（审计 P1-01）：离线补算中限时挑战到点判负。
 * 只做状态收尾（恢复永久 Number、清空挑战、写日志），不调 updateUI / saveGame / toast，
 * 避免在离线结算中途刷界面或写盘；离线汇总弹窗由调用方在结算结束后统一展示。
 * 返回 { id, name, limit, keep } 供离线报告补一行；没有进行中的限时挑战返回 null。
 */
function timeoutChallengeOffline(act, def){
  if (!act || !def || !(def.timeLimit > 0)) return null;
  var keep = Math.max(1, numOr(gameState.challenge && gameState.challenge.savedNumber, 1));
  if (gameState.rebirth) gameState.rebirth.number = keep;
  if (gameState.challenge){
    gameState.challenge.active = null;
    gameState.challenge.savedNumber = 1;
  }
  if (typeof achCheckAt !== 'undefined') achCheckAt = 0;
  pushLog('【挑战】' + def.name + ' 后台超时失败（限时 ' + Math.round(def.timeLimit / 60) + ' 分钟），永久 Number 已恢复 ×' + fmtMult(keep), 'bad');
  return { id: def.id, name: def.name, limit: def.timeLimit, keep: keep };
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
  if (isEvilChallengeId(def.id) && typeof evilKingCertOn === 'function' && evilKingCertOn()){
    html += '<div class="off-row"><span>★ 地狱卷王认证</span><b>5 项邪恶挑战全部 3/3 达成：全局 EXP ×1.5 · 夜雀食堂美味度保底 +10%</b></div>';
  }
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
  /* v0.23.0：邪恶挑战分组作为 #ch-list 的兄弟节点追加（不会被这里重刷 innerHTML 清掉） */
  if (typeof buildEvilChallengeUI === 'function') buildEvilChallengeUI();
}

function updateChallengeUI(){
  var note = E('ch-note');
  var host = E('ch-list');
  if (!note || !host) return;

  /* v0.23.0：邪恶挑战分组独立刷新（普通挑战未解锁时也要更新） */
  if (typeof updateEvilChallengeUI === 'function') updateEvilChallengeUI();

  if (!challengeUnlocked()){
    note.textContent = '历史击败第 ' + CHAL_UNLOCK_STAGE + ' 关后解锁。';
    host.hidden = true;
    return;
  }
  host.hidden = false;
  note.textContent = '挑战会临时把 Number 压回 ×1.00 并重置本轮进度；挑战内可以反复「轮內重生」，' +
                     '把临时 Number 按挑战专属曲线滚起来（1.5 分钟起涨，20 分钟封顶约 ×7.9）。' +
                     '结束（完成 / 失败 / 放弃）后一律恢复开战前的永久 Number，挑战里滚出来的不带出。' +
                     '当前永久 Number ×' + fmtMult(gameState.rebirth.number) + '。';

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
  /* v0.24.0：被封印系统面板顶部的暗红提示条随当前挑战同步 */
  syncChallengeSealBanners();
  var banner = E('challenge-banner');
  if (!banner) return;

  var act = challengeActiveChallenge();
  if (!act){
    banner.hidden = true;
    return;
  }

  var def = challengeById(act.id);
  var elapsed = (typeof act.elapsed === 'number' && isFinite(act.elapsed) && act.elapsed > 0) ? act.elapsed : 0;
  var used = Math.floor(elapsed);
  var timeTxt = mmss(used);

  var targetTxt = isEvilChallengeId(act.id) ? ('邪恶第 ' + act.target + ' 关') : ('第 ' + act.target + ' 关');
  var txt = '【挑战中】' + (def ? def.name : act.id) +
            ' — 目标：击败' + targetTxt +
            '（已用时 ' + timeTxt + ' · 临时 Number ×' + fmtMult(gameState.rebirth.number) + '）';
  if (def && def.timeLimit){
    var left = Math.max(0, def.timeLimit - used);
    txt += ' 剩余 ' + mmss(left);
  }

  banner.hidden = false;
  var node = E('challenge-banner-text');
  if (node) setText(node, txt);
}

/**
 * v0.24.0：邪恶挑战封印提示条（暗红）
 *   在会被封印的系统面板顶部插入一条 `.evil-seal-banner`（只建一次，之后只改文案 / hidden）：
 *   · 邪恶极简修行：红雾仪式 / 信仰与奇迹 / 付丧灵气 —— 对主线攻防的倍率锁 1
 *   · 邪恶禁魔试炼：红雾仪式 / NGU / 怀表与赛钱 / 信仰与奇迹 —— 魔力分配与魔力 NGU 封印
 *   · 邪恶断网修行：NGU —— 普通与邪恶 NGU 全部倍率锁 1、进度暂停
 */
var CHAL_SEAL_VIEWS = [
  { view:'blood',    id:'seal-blood' },
  { view:'ngu',      id:'seal-ngu' },
  { view:'money',    id:'seal-money' },
  { view:'wish',     id:'seal-wish' },
  { view:'tsuku',    id:'seal-tsuku' }
];

function challengeSealText(viewName, act, def){
  if (!act) return '';
  var target = isEvilChallengeId(act.id) ? ('邪恶第 ' + act.target + ' 关') : ('第 ' + act.target + ' 关');
  if (act.id === 'evil_basic'){
    if (viewName === 'blood' || viewName === 'wish' || viewName === 'tsuku'){
      return '【邪恶极简修行中】红雾科技 / 守矢奇迹 / 付丧灵气对主线攻防的加成暂时封印，达成' + target + '后自动解封';
    }
  }
  if (act.id === 'evil_no_magic'){
    if (viewName === 'ngu') return '【邪恶禁魔试炼中】魔力分配与魔力 NGU 暂时封印，达成' + target + '后自动解封';
    if (viewName === 'blood') return '【邪恶禁魔试炼中】血魔法与魔力分配暂时封印，达成' + target + '后自动解封';
    if (viewName === 'money' || viewName === 'wish') return '【邪恶禁魔试炼中】魔力分配暂时封印，达成' + target + '后自动解封';
  }
  if (act.id === 'evil_no_ngu'){
    if (viewName === 'ngu') return '断网修行中禁止分配 NGU。普通与邪恶 NGU 倍率锁定为 ×1，进度暂停，达成' + target + '后自动解封。';
  }
  return '';
}

function syncChallengeSealBanners(){
  var act = challengeActiveChallenge();
  var def = act ? challengeById(act.id) : null;
  for (var i = 0; i < CHAL_SEAL_VIEWS.length; i++){
    var cfg = CHAL_SEAL_VIEWS[i];
    var view = E('view-' + cfg.view);
    if (!view) continue;
    var txt = challengeSealText(cfg.view, act, def);
    var el = E(cfg.id);
    if (!txt){
      if (el) el.hidden = true;
      continue;
    }
    if (!el){
      el = document.createElement('div');
      el.id = cfg.id;
      el.className = 'evil-seal-banner';
      el.setAttribute('role', 'status');
      view.insertBefore(el, view.firstChild);
    }
    if (el.textContent !== txt) el.textContent = txt;
    el.hidden = false;
  }
}

/* =========================================================
   v0.22.0：四季卡牌（Cards）—— 第 228 关解锁
   独立卡组暂存栏（不占背包），默认每 20 分钟凝聚 1 张随机季节卡牌；
   冒险击杀怪物每次额外缩短 2 秒冷却；卡速受装备 / 经验商店 / misc9 加成。
   献祭（Cast）消耗魔尘，把该季节 base 点基值永久加进卡牌对应属性；
   分解（Yeet）返还魔尘；锁定保护防止误献祭 / 误分解。
   所有属性倍率 = 1 + coef × pts^pow，跨重生、跨难度永久保留。
   ========================================================= */

function cardsUnlocked(){
  return unlockBestStage() >= CARDS_CONFIG.unlockStage;
}

function cardSeasonDef(id){
  for (var i = 0; i < CARD_SEASONS.length; i++) if (CARD_SEASONS[i].id === id) return CARD_SEASONS[i];
  return null;
}

function cardAttrDef(id){
  for (var i = 0; i < CARD_DEFS.length; i++) if (CARD_DEFS[i].id === id) return CARD_DEFS[i];
  return null;
}

/** 当前卡牌属性累计基值 pts */
function cardPts(attr){
  var c = gameState.cards;
  if (!c || !c.cast) return 0;
  var v = c.cast[attr];
  return (typeof v === 'number' && isFinite(v) && v > 0) ? v : 0;
}

/** 卡牌属性永久倍率：1 + coef × pts^pow（无线 / 无点数时为 1） */
function cardMul(attr){
  var pts = cardPts(attr);
  if (!(pts > 0)) return 1;
  var def = cardAttrDef(attr);
  if (!def) return 1;
  var m = 1 + def.coef * Math.pow(pts, def.pow);
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 经验商店「四季卡牌凝聚加速」：每级 +3% */
function shopCardSpeedMul(){
  var lv = (typeof shopLevel === 'function') ? shopLevel('cardSpeed') : 0;
  var per = (CARDS_CONFIG && CARDS_CONFIG.shopSpeedPerLv) ? CARDS_CONFIG.shopSpeedPerLv : 0.03;
  return 1 + per * lv;
}

/**
 * 四季卡组暂存栏当前容量：基础 12 张，三处商店各 +2 张，上限 24 张。
 *   经验商店 cardSlot（maxBought 3）  → +6（12 → 18）
 *   圈钱小店 card_slot_a（limit 1）   → +2（18 → 20）
 *   QP 商店 qp_card_slot（maxLv 2）   → +4（20 → 24）
 * CARDS_CONFIG.capacity 只作为「基础容量 12」，运行时的容量判断一律走这里。
 * 可选参数 st：读档清洗时 gameState 还没换上新对象，可传入正在清洗的 state 直接取购买记录。
 */
function cardCapacity(st){
  var base = CARDS_CONFIG.capacity;
  var expLv = 0, apLv = 0, qpLev = 0;
  if (st && typeof st === 'object'){
    var pur = (st.expShop && st.expShop.purchased) ? st.expShop.purchased : {};
    var sold = (st.sellout && st.sellout.bought) ? st.sellout.bought : {};
    var qps = (st.qpShop && typeof st.qpShop === 'object') ? st.qpShop : {};
    expLv = Math.min(3, Math.max(0, Math.floor(numOr(pur.cardSlot, 0))));
    apLv = Math.min(1, Math.max(0, Math.floor(numOr(sold.card_slot_a, 0))));
    qpLev = Math.min(2, Math.max(0, Math.floor(numOr(qps.qp_card_slot, 0))));
  } else {
    if (typeof shopLevel === 'function') expLv = Math.max(0, Math.floor(numOr(shopLevel('cardSlot'), 0)));
    if (typeof selloutBought === 'function') apLv = Math.max(0, Math.floor(numOr(selloutBought('card_slot_a'), 0)));
    if (typeof qpLv === 'function') qpLev = Math.max(0, Math.floor(numOr(qpLv('qp_card_slot'), 0)));
  }
  var n = base + 2 * expLv + 2 * apLv + 2 * qpLev;
  return Math.max(base, Math.min(24, n));
}

/** 卡牌凝聚速度倍率：装备 / misc9 卡速词条 × 经验商店 */
function cardGenSpeedMul(){
  if (typeof cardsUnlocked === 'function' && !cardsUnlocked()) return 1;
  var pct = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.cardSpeedPct)) pct = Math.max(0, eq.cardSpeedPct);
  }
  /* v0.23.0：邪恶 NGU · 邪恶四季凝卡（em_card）+ 邪恶挑战「邪恶极速 20 分钟」（每次 +20%） */
  var evilPct = evilNguEffects().cardPct;
  if (typeof evilChallengeStats === 'function') evilPct += evilChallengeStats().cardSpeedPct;
  /* v0.25.0：邪恶微调「四季魔尘共振」同时加速卡牌凝聚 */
  var ehCard = (typeof evilHackMul === 'function') ? evilHackMul('eh_card') : 1;
  var m = (1 + pct / 100) * shopCardSpeedMul() * (1 + evilPct / 100) * ehCard;
  return (isFinite(m) && m > 0) ? m : 1;
}

/** 四季魔尘获取倍率：装备 / misc9 魔尘词条 */
function cardDustMul(){
  var pct = 0;
  if (typeof equipBonus === 'function'){
    var eq = equipBonus();
    if (eq && isFinite(eq.cardDustPct)) pct = Math.max(0, eq.cardDustPct);
  }
  var m = 1 + pct / 100;
  return (isFinite(m) && m > 0) ? m : 1;
}

function cardDustPerMin(){
  var flat = CARDS_CONFIG.dustPerMin + 0.5 * ((typeof shopLevel === 'function') ? shopLevel('mayoRate') : 0);
  var qpMul = 1 + 0.25 * ((typeof qpLv === 'function') ? qpLv('qp_mayo') : 0);
  /* v0.23.0：em_card（邪恶四季凝卡）× 邪恶难度全域魔尘红利（普通难度 evilMul('dust') 恒为 1） */
  var emCard = 1 + evilNguEffects().cardPct / 100;
  var emDust = (typeof evilMul === 'function') ? evilMul('dust') : 1;
  if (!(emDust > 0) || !isFinite(emDust)) emDust = 1;
  /* v0.24.0：夜雀食堂「四季鲜花拼盘」每级 +10% 四季魔尘产速（双向永久） */
  var cookMayo = (typeof cookingCardMayoMul === 'function') ? cookingCardMayoMul() : 1;
  /* v0.25.0：邪恶微调「四季魔尘共振」× 邪恶奇迹「高阶卡池校准」每级 +15%（加算） */
  var ehCard = (typeof evilHackMul === 'function') ? evilHackMul('eh_card') : 1;
  var ewDust = (typeof evilWishCardDustMul === 'function') ? evilWishCardDustMul() : 1;
  /* v0.26.0：后户四季万能通票 · 四季魔尘产速 +25%/级（独立乘区） */
  var marketDust = (typeof marketCardDustMul === 'function') ? marketCardDustMul() : 1;
  return flat * qpMul * cardDustMul() * emCard * emDust * cookMayo * ehCard * ewDust * marketDust;
}

function cardDustPerSec(){
  return cardDustPerMin() / 60;
}

function cardById(id){
  var list = (gameState.cards && Array.isArray(gameState.cards.cards)) ? gameState.cards.cards : [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}

function cardIndexById(id){
  var list = (gameState.cards && Array.isArray(gameState.cards.cards)) ? gameState.cards.cards : [];
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return i;
  return -1;
}

/** 随机凝聚一张卡牌：先按权重抽季节，再均匀抽 8 种属性之一 */
function cardSeasonWeight(def){
  if (!def) return 0;
  var w = Math.max(0, numOr(def.weight, 0));
  /* v0.25.0：邪恶奇迹「高阶卡池校准」每级让高稀有度（非普通春卡）权重 +8% */
  if (def.id !== 'spring' && typeof evilWishCardWeightMul === 'function'){
    w *= evilWishCardWeightMul();
  }
  return w;
}

function cardGenerate(){
  var c = gameState.cards;
  if (!c || c.cards.length >= cardCapacity()) return null;
  var totalW = 0, i;
  for (i = 0; i < CARD_SEASONS.length; i++) totalW += cardSeasonWeight(CARD_SEASONS[i]);
  var roll = Math.random() * totalW;
  var sd = CARD_SEASONS[0];
  for (i = 0; i < CARD_SEASONS.length; i++){
    roll -= cardSeasonWeight(CARD_SEASONS[i]);
    if (roll < 0){ sd = CARD_SEASONS[i]; break; }
  }
  var attrIdx = Math.floor(Math.random() * CARD_DEFS.length);
  if (!(attrIdx >= 0 && attrIdx < CARD_DEFS.length)) attrIdx = 0;
  var nextId = Math.max(1, numOr(c.seq, 0) + 1);
  if (nextId > Number.MAX_SAFE_INTEGER) nextId = 1;
  c.seq = nextId;
  var card = { id: nextId, season: sd.id, attr: CARD_DEFS[attrIdx].id, locked: false };
  c.cards.push(card);
  return card;
}

/** 冒险击杀：额外缩短 2 秒凝聚冷却（也走卡速倍率） */
function cardAddProgress(sec){
  if (!cardsUnlocked()) return;
  var c = gameState.cards;
  if (!c || !(sec > 0) || !isFinite(sec)) return;
  var cap = cardCapacity();
  if (c.cards.length >= cap){ c.genTimer = 0; return; }
  c.genTimer = clampNum(c.genTimer + sec * cardGenSpeedMul(), CARDS_CONFIG.genSeconds * 2);
  var guard = 0;
  while (c.genTimer >= CARDS_CONFIG.genSeconds && c.cards.length < cap && guard++ < 100){
    c.genTimer -= CARDS_CONFIG.genSeconds;
    cardGenerate();
  }
  if (c.cards.length >= cap) c.genTimer = 0;
}

function cardOnKill(){
  cardAddProgress(CARDS_CONFIG.killReduceSec || 2);
}

/** 每帧 / 离线步长推进：自动产魔尘 + 自动凝聚卡牌 */
function stepCards(dt){
  if (!(dt > 0) || !isFinite(dt)) return;
  /* v0.23.0：邪恶 NGU 进度挂在这里推进（在四季卡牌解锁早退之前调用；离线 simulateOffline 也走 stepCards） */
  if (typeof stepEvilNgu === 'function') stepEvilNgu(dt);
  if (!cardsUnlocked()) return;
  var c = gameState.cards;
  if (!c) return;
  c.dust = Math.min(CARDS_CONFIG.dustMax, Math.max(0, numOr(c.dust, 0) + cardDustPerSec() * dt));
  var cap = cardCapacity();
  if (c.cards.length >= cap){
    c.genTimer = 0;
    return;
  }
  c.genTimer = Math.max(0, numOr(c.genTimer, 0) + dt * cardGenSpeedMul());
  var guard = 0;
  while (c.genTimer >= CARDS_CONFIG.genSeconds && c.cards.length < cap && guard++ < 1000){
    c.genTimer -= CARDS_CONFIG.genSeconds;
    cardGenerate();
  }
  if (c.cards.length >= cap) c.genTimer = 0;
}

function cardToggleLock(id){
  if (!cardsUnlocked()) return false;
  var card = cardById(id);
  if (!card) return false;
  card.locked = !card.locked;
  saveGame(true);
  updateUI();
  toast(card.locked ? '已锁定该卡牌' : '已解锁该卡牌');
  return true;
}

/** 献祭：消耗四季魔尘，把季节 base 基值永久加到卡牌对应属性 */
function cardCast(id){
  if (!cardsUnlocked()){
    toast('历史击败第 ' + CARDS_CONFIG.unlockStage + ' 关后解锁四季卡牌');
    return false;
  }
  var idx = cardIndexById(id);
  if (idx < 0) return false;
  var c = gameState.cards;
  var card = c.cards[idx];
  if (card.locked){ toast('卡牌已锁定，先解锁再献祭'); return false; }
  var sd = cardSeasonDef(card.season);
  var ad = cardAttrDef(card.attr);
  if (!sd || !ad) return false;
  if (c.dust < sd.castCost){
    toast('四季魔尘不足（需要 ' + sd.castCost + '，当前 ' + fmt(Math.floor(c.dust)) + '）');
    return false;
  }
  c.dust -= sd.castCost;
  var cur = numOr(c.cast[card.attr], 0);
  c.cast[card.attr] = Math.min(CARDS_CONFIG.castMax, cur + sd.base);
  c.cards.splice(idx, 1);
  c.castCount = numOr(c.castCount, 0) + 1;
  pushLog('四季卡牌：献祭「' + sd.name + ' · ' + ad.name + '」→ 永久基值 +' + sd.base, 'good');
  toast('献祭成功：' + ad.name + ' 永久基值 +' + sd.base + '（当前倍率 ×' + fmtMultPrec(cardMul(card.attr)) + '）');
  saveGame(true);
  updateUI();
  return true;
}

/** 分解：返还四季魔尘并移除该卡牌 */
function cardYeet(id){
  if (!cardsUnlocked()) return false;
  var idx = cardIndexById(id);
  if (idx < 0) return false;
  var c = gameState.cards;
  var card = c.cards[idx];
  if (card.locked){ toast('卡牌已锁定，先解锁再分解'); return false; }
  var sd = cardSeasonDef(card.season);
  if (!sd) return false;
  c.dust = Math.min(CARDS_CONFIG.dustMax, c.dust + sd.yeet);
  c.dustTotal = Math.min(Number.MAX_SAFE_INTEGER, numOr(c.dustTotal, 0) + sd.yeet);
  c.cards.splice(idx, 1);
  c.yeetCount = numOr(c.yeetCount, 0) + 1;
  toast('分解「' + sd.name + '」：四季魔尘 +' + sd.yeet);
  saveGame(true);
  updateUI();
  return true;
}

/** 一键分解全部未锁定的春 / 夏低阶卡 */
function cardYeetLow(){
  if (!cardsUnlocked()) return 0;
  var c = gameState.cards;
  var kept = [], removed = 0, gain = 0;
  for (var i = 0; i < c.cards.length; i++){
    var card = c.cards[i];
    var sd = cardSeasonDef(card.season);
    if (!card.locked && sd && (sd.id === 'spring' || sd.id === 'summer')){
      removed++;
      gain += sd.yeet;
    } else {
      kept.push(card);
    }
  }
  if (removed <= 0){ toast('没有可分解的未锁定春 / 夏卡牌'); return 0; }
  c.cards = kept;
  c.dust = Math.min(CARDS_CONFIG.dustMax, c.dust + gain);
  c.dustTotal = Math.min(Number.MAX_SAFE_INTEGER, numOr(c.dustTotal, 0) + gain);
  c.yeetCount = numOr(c.yeetCount, 0) + removed;
  toast('一键分解 ' + removed + ' 张春 / 夏卡牌：四季魔尘 +' + gain);
  saveGame(true);
  updateUI();
  return removed;
}

/** 距离下一张卡牌还要多少秒（自然凝聚，不含击杀缩短） */
function cardSecondsToNext(){
  if (!cardsUnlocked()) return 0;
  var c = gameState.cards;
  if (!c || c.cards.length >= cardCapacity()) return 0;
  var speed = cardGenSpeedMul();
  return Math.max(0, (CARDS_CONFIG.genSeconds - numOr(c.genTimer, 0)) / (speed > 0 ? speed : 1));
}

function fmtCardPts(v){
  v = numOr(v, 0);
  if (v <= 0) return '0';
  if (v >= 1000) return fmt(v);
  return String(Math.round(v * 100) / 100);
}

/* ---------- 四季卡牌界面：8 条属性 + 动态卡槽行，逐帧只改文字；容量变化时才重建行 ---------- */
var CRD_REFS = { built: false, helpBound: false, listClickBound: false, rows: [], cap: 0, attrs: {} };

/**
 * 重建卡组暂存栏的行（只在首次构建、或 cardCapacity() 变化时调用，不逐帧重建 DOM）。
 * 点击事件只绑定一次（listClickBound），重建行不会叠加监听器。
 * 返回是否成功建出列表容器。
 */
function buildCardRows(){
  var listHost = E('crd-list');
  if (!listHost) return false;
  var cap = cardCapacity();
  listHost.innerHTML = '';
  CRD_REFS.rows = [];
  for (var i = 0; i < cap; i++){
    var row = document.createElement('div');
    row.className = 'crd-row';
    row.hidden = true;
    row.innerHTML =
      '<div class="crd-face">' +
        '<b class="crd-season" data-f="season"></b>' +
        '<span class="crd-rar" data-f="rar"></span>' +
      '</div>' +
      '<div class="crd-mid">' +
        '<b class="crd-attr-name" data-f="attr"></b>' +
        '<span class="crd-base" data-f="base"></span>' +
      '</div>' +
      '<div class="crd-acts">' +
        '<button class="btn btn-mini" type="button" data-crd-act="lock"></button>' +
        '<button class="btn btn-mini btn-gold" type="button" data-crd-act="cast"></button>' +
        '<button class="btn btn-mini" type="button" data-crd-act="yeet"></button>' +
      '</div>';
    listHost.appendChild(row);
    CRD_REFS.rows.push({
      node: row,
      season: row.querySelector('[data-f="season"]'),
      rar: row.querySelector('[data-f="rar"]'),
      attr: row.querySelector('[data-f="attr"]'),
      base: row.querySelector('[data-f="base"]'),
      lock: row.querySelector('[data-crd-act="lock"]'),
      cast: row.querySelector('[data-crd-act="cast"]'),
      yeet: row.querySelector('[data-crd-act="yeet"]')
    });
  }
  CRD_REFS.cap = cap;
  if (!CRD_REFS.listClickBound){
    CRD_REFS.listClickBound = true;
    listHost.addEventListener('click', function(ev){
      var btn = ev.target.closest('button[data-crd-act]');
      if (!btn) return;
      var row = btn.closest('.crd-row');
      if (!row) return;
      var id = parseInt(row.dataset.cardId, 10);
      if (!(id > 0)) return;
      var act = btn.dataset.crdAct;
      if (act === 'lock') cardToggleLock(id);
      else if (act === 'cast') cardCast(id);
      else if (act === 'yeet') cardYeet(id);
    });
  }
  return true;
}

function buildCardsUI(){
  if (CRD_REFS.built) return;
  if (!E('crd-list')) return;

  if (!CRD_REFS.helpBound){
    var hb = E('crd-help-btn');
    if (hb){
      CRD_REFS.helpBound = true;
      hb.addEventListener('click', function(){
        var box = E('crd-help');
        if (!box) return;
        box.hidden = !box.hidden;
        hb.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
      });
    }
  }

  /* 8 条永久属性（只建一次） */
  var attrHost = E('crd-attrs');
  if (attrHost){
    attrHost.innerHTML = '';
    CRD_REFS.attrs = {};
    for (var a = 0; a < CARD_DEFS.length; a++){
      var def = CARD_DEFS[a];
      var box = document.createElement('div');
      box.className = 'crd-attr';
      box.innerHTML =
        '<div class="crd-attr-head"><b class="crd-attr-name"></b>' +
          '<span class="crd-attr-mult" data-f="mult"></span></div>' +
        '<div class="crd-attr-pts" data-f="pts"></div>' +
        '<div class="crd-attr-desc" data-f="desc"></div>';
      box.querySelector('.crd-attr-name').textContent = def.name;
      box.querySelector('[data-f="desc"]').textContent = def.desc;
      attrHost.appendChild(box);
      CRD_REFS.attrs[def.id] = {
        node: box,
        mult: box.querySelector('[data-f="mult"]'),
        pts: box.querySelector('[data-f="pts"]')
      };
    }
  }

  /* 卡组暂存栏：按 cardCapacity() 建行，空位隐藏；买完扩容由 updateCardsView 检测后重建 */
  if (!buildCardRows()) return;

  var lowBtn = E('btn-crd-yeet-low');
  if (lowBtn){
    lowBtn.addEventListener('click', function(){ cardYeetLow(); });
  }

  CRD_REFS.built = true;
}

function updateCardsView(){
  buildCardsUI();
  if (!CRD_REFS.built) return;
  /* 卡槽容量变了（买了 EXP / AP / QP 扩容）：只在行数不一致时重建列表，平时逐帧只改文字 */
  var cap = cardCapacity();
  if (CRD_REFS.cap !== cap || CRD_REFS.rows.length !== cap) buildCardRows();
  var c = gameState.cards;
  var list = (c && Array.isArray(c.cards)) ? c.cards : [];
  var dust = (c && isFinite(c.dust)) ? c.dust : 0;
  var speed = cardGenSpeedMul();
  var perMin = cardDustPerMin();

  setText(E('crd-dust'), fmt(Math.floor(dust)));
  setText(E('crd-hud-dust'), fmt(Math.floor(dust)));
  setText(E('crd-hud-cards'), list.length + ' / ' + cap);
  setText(E('crd-hud-speed'), '×' + speed.toFixed(2));
  setText(E('crd-hud-dustrate'), '+' + (Math.round(perMin * 100) / 100) + ' / 分钟');
  setText(E('crd-hud-next'), list.length >= cap ? '卡组已满' : mmss(cardSecondsToNext()));
  setWidth(E('crd-fill'), list.length >= cap ? 100 : (Math.max(0, Math.min(1, ((c && c.genTimer) || 0) / CARDS_CONFIG.genSeconds)) * 100));
  setText(E('crd-hud-cast'), String(numOr(c && c.castCount, 0)));
  setText(E('crd-hud-yeet'), String(numOr(c && c.yeetCount, 0)));

  for (var a = 0; a < CARD_DEFS.length; a++){
    var def = CARD_DEFS[a];
    var ref = CRD_REFS.attrs[def.id];
    if (!ref) continue;
    var pts = cardPts(def.id);
    setText(ref.mult, '×' + fmtMultPrec(cardMul(def.id)));
    setText(ref.pts, '永久基值 ' + fmtCardPts(pts));
  }

  for (var i = 0; i < CRD_REFS.rows.length; i++){
    var r = CRD_REFS.rows[i];
    var card = list[i];
    if (!card){
      if (!r.node.hidden){ r.node.hidden = true; r.node.dataset.cardId = ''; }
      continue;
    }
    var sd = cardSeasonDef(card.season);
    var ad = cardAttrDef(card.attr);
    if (!sd || !ad){ r.node.hidden = true; r.node.dataset.cardId = ''; continue; }
    r.node.hidden = false;
    r.node.dataset.cardId = String(card.id);
    var cls = 'crd-row crd-' + sd.id + (card.locked ? ' locked' : '');
    if (r.node.className !== cls) r.node.className = cls;
    setText(r.season, sd.name);
    var wNow = (typeof cardSeasonWeight === 'function') ? cardSeasonWeight(sd) : sd.weight;
    setText(r.rar, sd.rarity + ' · 权重 ' + (Math.round(wNow * 10) / 10) + '%' + (wNow !== sd.weight ? '（基础 ' + sd.weight + '%）' : ''));
    setText(r.attr, ad.name);
    setText(r.base, '基值 +' + sd.base);
    setText(r.lock, card.locked ? '🔓 解锁' : '🔒 锁定');
    setText(r.cast, '✨ 献祭 · ' + sd.castCost + ' 魔尘');
    setText(r.yeet, '♻️ 分解 · +' + sd.yeet + ' 魔尘');
    r.cast.disabled = card.locked || dust < sd.castCost;
    r.yeet.disabled = card.locked;
    r.lock.title = card.locked ? '解锁后可献祭 / 分解' : '锁定保护，防止误献祭 / 误分解';
    r.node.title = sd.desc + ' 献祭后给「' + ad.name + '」永久 +' + sd.base + ' 基值。';
  }
}

/* =========================================================
   v0.23.0：邪恶难度专属系统（Evil NGU 11 项 + 邪恶挑战 2 项）
   ---------------------------------------------------------
   · 数据：data/systems.js 的 EVIL_NGU_DEFS / EVIL_NGU_MAGIC_DEFS / EVIL_CHALLENGES
   · 状态：gameState.evil = { unlocked, number, bestStage, stashStage,
                               ngus:{ lv:{}, prog:{}, alloc:{} }, challenges:{ evilNoGear, evilSpeed } }
           默认结构与读档清洗由 js/state.js 负责；这里所有读写都带惰性初始化 / 缺失兜底。
   · 邪恶 NGU 解锁：isEvil() && evil.unlocked && evil.bestStage >= 3；
     解锁后等级与倍率双向永久生效（普通难度照样吃加成，只是不能继续投入）。
   ========================================================= */

/* ---------- 基础查询 / 惰性状态 ---------- */

/** 在邪恶灵力 / 魔力两组定义里找 id */
function evilNguDef(id){
  var i;
  for (i = 0; i < EVIL_NGU_DEFS.length; i++) if (EVIL_NGU_DEFS[i].id === id) return EVIL_NGU_DEFS[i];
  for (i = 0; i < EVIL_NGU_MAGIC_DEFS.length; i++) if (EVIL_NGU_MAGIC_DEFS[i].id === id) return EVIL_NGU_MAGIC_DEFS[i];
  return null;
}

/** 是否吃闲置魔力（em_* 5 项）；其余吃闲置灵力 */
function evilNguIsMagicId(id){
  for (var i = 0; i < EVIL_NGU_MAGIC_DEFS.length; i++){
    if (EVIL_NGU_MAGIC_DEFS[i].id === id) return true;
  }
  return false;
}

/** 惰性补全 gameState.evil.ngus = { lv:{}, prog:{}, alloc:{} }（只在写入路径调用） */
function evilNguEnsure(){
  if (!gameState.evil || typeof gameState.evil !== 'object') gameState.evil = {};
  var ev = gameState.evil;
  var n = ev.ngus;
  if (!n || typeof n !== 'object') n = ev.ngus = { lv:{}, prog:{}, alloc:{} };
  if (!n.lv || typeof n.lv !== 'object') n.lv = {};
  if (!n.prog || typeof n.prog !== 'object') n.prog = {};
  if (!n.alloc || typeof n.alloc !== 'object') n.alloc = {};
  return n;
}

/** 只读：取 ngus 容器（不存在时返回 null，不写 gameState） */
function evilNguStateRO(){
  var ev = gameState.evil;
  return (ev && ev.ngus && typeof ev.ngus === 'object') ? ev.ngus : null;
}

function evilNguLv(id){
  var n = evilNguStateRO();
  if (!n || !n.lv) return 0;
  return intOf(n.lv[id]);
}

function evilNguAllocAmt(id){
  var n = evilNguStateRO();
  if (!n || !n.alloc) return 0;
  var v = numOr(n.alloc[id], 0);
  return (isFinite(v) && v > 0) ? v : 0;
}

function evilNguProgAmt(id){
  var n = evilNguStateRO();
  if (!n || !n.prog) return 0;
  var v = numOr(n.prog[id], 0);
  return (isFinite(v) && v > 0) ? v : 0;
}

/**
 * 是否已拥有邪恶 NGU（不看当前难度）：邪恶已解锁且邪恶最高关 >= 3。
 * 等级与倍率靠它「双向永久生效」；能否继续分配看 evilNguUnlocked()。
 */
function evilNguOwned(){
  var ev = gameState.evil;
  if (!ev || !ev.unlocked) return false;
  return intOf(ev.bestStage) >= EVIL_NGU_UNLOCK_STAGE;
}

/** 当前是否可以给邪恶 NGU 投入：必须在邪恶难度下，且已解锁 */
function evilNguUnlocked(){
  if (typeof isEvil !== 'function' || !isEvil()) return false;
  return evilNguOwned();
}

/* ---------- 收益 / 成本公式 ---------- */

/**
 * 邪恶 NGU 单条收益（返回百分点数值：5.0 表示 +5%）。逐字按规格实现，双段软上限：
 *   L <= 100       : pct = L × r
 *   100 < L <= 1000: pct = 100r + 2.2r × (L − 100)^0.65
 *   L > 1000       : pct = at1000 + 1.5r × (L − 1000)^0.40
 *                    at1000 = 100r + 2.2r × 900^0.65
 * 与普通 NGU 的 nguBonusOfDef 完全分开，互不影响。
 */
function evilNguBonusOfDef(def, lv){
  if (!def) return 0;
  var r = (typeof def.r === 'number' && isFinite(def.r) && def.r > 0) ? def.r : 0;
  if (!(r > 0)) return 0;
  var L = Math.max(0, Math.floor(numOr(lv, 0)));
  if (L <= 100) return L * r;
  if (L <= 1000) return 100 * r + 2.2 * r * Math.pow(L - 100, 0.65);
  var at1000 = 100 * r + 2.2 * r * Math.pow(900, 0.65);
  return at1000 + r * 1.5 * Math.pow(L - 1000, 0.40);
}

/** 单级成本：floor(baseCost × (L + 1))（L 为当前等级，0 级 → baseCost） */
function evilNguCost(def, lv){
  if (!def) return 1;
  var L = Math.max(0, Math.floor(numOr(lv, 0)));
  var base = numOr(def.baseCost, 0);
  var c = Math.floor(base * (L + 1));
  if (!isFinite(c) || c <= 0) return (typeof NUM_MAX === 'number' && isFinite(NUM_MAX)) ? NUM_MAX : 1e300;
  return c;
}

/** 某条邪恶 NGU 当前等级的单级成本 */
function evilNguCostOf(id){
  var def = evilNguDef(id);
  if (!def) return 1;
  return evilNguCost(def, evilNguLv(id));
}

/** 某条邪恶 NGU 的当前加成（百分点） */
function evilNguPctOf(id){
  var def = evilNguDef(id);
  if (!def) return 0;
  var pct = evilNguBonusOfDef(def, evilNguLv(id));
  return isFinite(pct) ? pct : 0;
}

/**
 * 邪恶 NGU 总出口（倍数口径的百分点；5.0 表示 +5%）。
 * 未解锁 / 无等级时 11 个字段全部为 0。
 * expPct 里已并入邪恶挑战「邪恶极速 20 分钟」的全局 EXP +25%/次（别人只读这一个出口）。
 */
function evilNguEffects(){
  var out = {
    atkPct:0, trainPct:0, advPct:0, luckPct:0, qpPct:0, resonatePct:0,   /* 灵力 6 项 */
    bloodPct:0, cardPct:0, beardPct:0, wishPct:0, expPct:0              /* 魔力 5 项 */
  };
  var cbE = (typeof challengeBonus === 'function') ? challengeBonus() : null;
  var chalExp = (typeof evilChallengeStats === 'function') ? (evilChallengeStats().expPct || 0) : 0;
  if (!isFinite(chalExp) || chalExp < 0) chalExp = 0;
  /* v0.24.0：邪恶断网修行 —— 邪恶 NGU 全部倍率锁 1（但邪恶挑战的全局 EXP 奖励不算 NGU 倍率，照常生效） */
  if ((cbE && cbE.nguSealed) || !evilNguOwned()){
    out.expPct = chalExp;
    return out;
  }
  /* 邪恶禁魔试炼：邪恶魔力 NGU 的 5 项倍率锁 1（邪恶灵力 NGU 照常） */
  var magicSealed = !!(cbE && cbE.magicSealed);
  out.atkPct      = evilNguPctOf('e_atk');
  out.trainPct    = evilNguPctOf('e_train');
  out.advPct      = evilNguPctOf('e_adv');
  out.luckPct     = evilNguPctOf('e_luck');
  out.qpPct       = evilNguPctOf('e_qp');
  out.resonatePct = evilNguPctOf('e_resonate');
  if (!magicSealed){
    out.bloodPct    = evilNguPctOf('em_blood');
    out.cardPct     = evilNguPctOf('em_card');
    out.beardPct    = evilNguPctOf('em_beard');
    out.wishPct     = evilNguPctOf('em_wish');
    out.expPct      = evilNguPctOf('em_exp');
  }
  /* 邪恶挑战：全局 EXP +25% / 次（与 em_exp 相加后从同一个 expPct 出口给出去） */
  out.expPct += chalExp;
  return out;
}

/* ---------- 邪恶 NGU 进度速度 ---------- */

/**
 * 邪恶 NGU 速度百分比 = 普通挑战累计的「全 NGU 速度」（琪露诺智商挑战 +15%/次）
 *                        + 邪恶挑战「邪恶无装挑战」累计（+25%/次）
 *                        + 装备词条、奇迹与能力卡的速度百分点。
 */
function evilNguSpeedPct(isMagic){
  /* v0.24.0：邪恶断网修行：邪恶 NGU 速度倍率锁 1 */
  var cbS = (typeof challengeBonus === 'function') ? challengeBonus() : null;
  if (cbS && cbS.nguSealed) return 0;
  var base = 0;
  if (typeof challengeBonus === 'function'){
    var cb = challengeBonus();
    if (cb && typeof cb.nguSpeedPct === 'number' && isFinite(cb.nguSpeedPct)) base = cb.nguSpeedPct;
  }
  /* 此处只读取装备词条，畜生界收集套的独立乘区在 evilNguSpeedMul 中结算。 */
  if (typeof equipBonus === 'function'){
    var eqE = equipBonus();
    if (eqE && typeof eqE.evilNguPct === 'number' && isFinite(eqE.evilNguPct) && eqE.evilNguPct > 0) base += eqE.evilNguPct;
  }
  var stats = (typeof evilChallengeStats === 'function') ? evilChallengeStats() : null;
  var add = (stats && typeof stats.nguSpeedPct === 'number' && isFinite(stats.nguSpeedPct)) ? stats.nguSpeedPct : 0;
  /* v0.24.0：邪恶禁魔试炼奖励「邪恶魔力 NGU 速度 +30%/次」（加算，只作用于魔力 NGU） */
  if (isMagic && stats && typeof stats.evilMagicNguSpeedPct === 'number' && isFinite(stats.evilMagicNguSpeedPct)){
    add += stats.evilMagicNguSpeedPct;
  }
  /* v0.25.0：邪恶奇迹「邪恶 NGU 突破协议」每级 +20%（加算进百分点，双向永久） */
  if (typeof evilWishNguPct === 'function') add += evilWishNguPct();
  /* v0.26.0：管狐的耳边吹风 · 邪恶 NGU 速度 +30%/级（加算进百分点；断网修行已在函数开头锁 0） */
  if (typeof marketCardEvilNguPct === 'function') add += marketCardEvilNguPct();
  return base + add;
}

function evilNguSpeedMul(isMagic){
  var cbS = (typeof challengeBonus === 'function') ? challengeBonus() : null;
  if (cbS && cbS.nguSealed) return 1;   // 邪恶断网修行：锁 ×1
  /* 邪恶魔力 NGU 单独吃「禁魔试炼」+30%/次：evilNguSpeedPct(true) 已把它加算进百分比 */
  var m = 1 + evilNguSpeedPct(!!isMagic) / 100;
  if (!(isFinite(m) && m > 0)) m = 1;
  /* v0.24.0：夜雀食堂「累计美味值 × 灵力提神鳗鱼饭」邪恶 NGU 速度光环（独立乘区，双向永久） */
  var cookM = (typeof cookingEvilNguSpeedMul === 'function') ? cookingEvilNguSpeedMul() : 1;
  /* v0.25.0：邪恶微调「邪恶 NGU 回路超频」独立乘区（含里程碑 ×1.25 暴击） */
  var ehM = (typeof evilHackMul === 'function') ? evilHackMul('eh_engu') : 1;
  var out = m * evilMisc1Mul(2) * cookM * ehM;
  return (isFinite(out) && out > 0) ? out : 1;
}

/**
 * 邪恶 NGU 每秒单点产出：对应资源效率 × 邪恶 NGU 总速度倍率。
 * 灵力 6 项用 energyPowerEff，魔力 5 项用 magicPowerEff。
 */
function evilNguSecRate(isMagic){
  var base = 1;
  if (isMagic){
    if (typeof magicPowerEff === 'function') base = magicPowerEff();
  } else {
    if (typeof energyPowerEff === 'function') base = energyPowerEff();
  }
  if (!isFinite(base) || base < 0) base = 0;
  var rate = base * evilNguSpeedMul(!!isMagic);
  return (isFinite(rate) && rate > 0.0001) ? rate : 0.0001;
}

/**
 * 每帧 / 离线步长推进邪恶 NGU（调用点：本文件 stepCards(dt) 入口处，每帧一次）。
 * 只在邪恶难度且已解锁时推进；等级永久保留（lv），进度写 prog，分配写 alloc。
 */
function stepEvilNgu(dt){
  if (!(dt > 0) || !isFinite(dt)) return;
  if (!evilNguUnlocked()) return;
  /* v0.24.0：邪恶断网修行：邪恶 NGU 进度暂停；邪恶禁魔试炼：魔力 NGU 进度暂停 */
  var cbStep = (typeof challengeBonus === 'function') ? challengeBonus() : null;
  if (cbStep && cbStep.nguSealed) return;
  var n = evilNguEnsure();
  var rateE = evilNguSecRate(false);
  var rateM = evilNguSecRate(true);

  var groups = [
    { defs: EVIL_NGU_DEFS, rate: rateE },
    { defs: (cbStep && cbStep.magicSealed) ? [] : EVIL_NGU_MAGIC_DEFS, rate: rateM }
  ];
  for (var g = 0; g < groups.length; g++){
    var defs = groups[g].defs;
    var rate = groups[g].rate;
    for (var i = 0; i < defs.length; i++){
      var def = defs[i];
      var id = def.id;
      var alloc = Math.max(0, numOr(n.alloc[id], 0));
      if (!(alloc > 0)) continue;
      var lv = intOf(n.lv[id]);
      if (lv >= FIELD_MAX) continue;
      var prog = numOr(n.prog[id], 0);
      if (!(prog >= 0) || !isFinite(prog)) prog = 0;
      /* advanceCapped 需要 { alloc, level, progress } 形状；结算后写回三张表 */
      var t = { alloc: alloc, level: lv, progress: prog };
      advanceCapped(t, rate, dt, (function(d){ return function(){ return evilNguCost(d, t.level); }; })(def));
      n.lv[id] = t.level;
      n.prog[id] = t.progress;
    }
  }
}

/* ---------- 邪恶 NGU 分配 / 回收 ---------- */

function evilNguAmountFor(id, dir){
  var isMagic = evilNguIsMagicId(id);
  var cur = evilNguAllocAmt(id);
  var pool = dir > 0 ? Math.floor(Math.max(0, numOr(isMagic ? gameState.magic.idle : gameState.energy.idle, 0))) : cur;

  if (typeof allocPreset !== 'undefined'){
    if (allocPreset === 'input') return Math.max(1, Math.floor(inputAmount));
    if (allocPreset === 'max') return Math.max(1, pool);
    if (allocPreset === 'half') return Math.max(1, Math.floor(pool / 2));
    if (allocPreset === 'quarter') return Math.max(1, Math.floor(pool / 4));
    if (allocPreset === 'spareHalf'){
      var need = tickNeed(evilNguCostOf(id), evilNguSecRate(isMagic)) - cur;
      return Math.max(1, Math.ceil(need / 2));
    }
  }
  return 1;
}

/**
 * 分配 / 回收邪恶 NGU（dir > 0 投入，dir < 0 回收）。
 * 与普通 NGU 同口径：只动 alloc，闲置由 refreshIdle()/refreshMagicIdle() 重算；
 * 仅 isEvil() 时允许分配，否则 toast「邪恶 NGU 只能在邪恶难度下投入」。
 */
function evilNguAlloc(id, dir){
  if (dir > 0 && nguSealBlock()) return;
  if (typeof isEvil !== 'function' || !isEvil()){
    toast('邪恶 NGU 只能在邪恶难度下投入');
    return;
  }
  if (!evilNguUnlocked()){
    toast('击败邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关后解锁邪恶 NGU');
    return;
  }
  var def = evilNguDef(id);
  if (!def) return;
  var isMagic = evilNguIsMagicId(id);
  if (isMagic && magicSealBlock()) return;
  var res = isMagic ? gameState.magic : gameState.energy;
  if (!res) return;
  var n = evilNguEnsure();
  var cur = Math.max(0, numOr(n.alloc[id], 0));

  if (dir > 0){
    var idle = Math.floor(Math.max(0, numOr(res.idle, 0)));
    if (idle < 1){ toast(isMagic ? '没有闲置魔力' : '没有闲置灵力可分配'); return; }
    /* 与普通 NGU 一致：+ 只受输入数量与闲置限制，允许超额预投；只有「上限」做精准截断 */
    var add = Math.min(evilNguAmountFor(id, 1), idle);
    if (add < 1) add = Math.min(1, idle);
    if (!(add > 0)) return;
    n.alloc[id] = cur + add;
  } else {
    if (cur < 1) return;
    var sub = Math.min(evilNguAmountFor(id, -1), cur);
    n.alloc[id] = Math.max(0, cur - sub);
  }
  if (isMagic){ if (typeof refreshMagicIdle === 'function') refreshMagicIdle(); }
  else { if (typeof refreshIdle === 'function') refreshIdle(); }
}

/** 「上限」按钮：把该条分配精准调到单 tick 满速所需（多退少补），与普通 NGU 的 nguCap 同口径 */
function evilNguAllocCap(id){
  if (nguSealBlock()) return;
  if (typeof isEvil !== 'function' || !isEvil()){
    toast('邪恶 NGU 只能在邪恶难度下投入');
    return;
  }
  if (!evilNguUnlocked()){
    toast('击败邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关后解锁邪恶 NGU');
    return;
  }
  var def = evilNguDef(id);
  if (!def) return;
  var isMagic = evilNguIsMagicId(id);
  if (isMagic && magicSealBlock()) return;
  var res = isMagic ? gameState.magic : gameState.energy;
  if (!res) return;
  var n = evilNguEnsure();
  var cur = Math.max(0, numOr(n.alloc[id], 0));
  var need = tickNeed(evilNguCostOf(id), evilNguSecRate(isMagic));
  var refresh = isMagic ? refreshMagicIdle : refreshIdle;

  if (cur > need){
    var back = cur - need;
    n.alloc[id] = need;
    if (typeof refresh === 'function') refresh();
    toast('「' + def.name + '」已裁剪多余分配，回收 ' + fmt(back) + ' 点');
    return;
  }
  if (cur === need){
    toast('「' + def.name + '」已精准达到单 tick 满速');
    return;
  }
  var diff = need - cur;
  var idle = Math.floor(Math.max(0, numOr(res.idle, 0)));
  if (idle < 1){
    toast('闲置资源不足，无法补足 ' + fmt(diff) + ' 点');
    return;
  }
  var give = Math.min(diff, idle);
  n.alloc[id] = cur + give;
  if (typeof refresh === 'function') refresh();
  toast(n.alloc[id] >= need
    ? ('「' + def.name + '」已精准达到单 tick 满速')
    : ('「' + def.name + '」补入 ' + fmt(give) + ' 点（闲置不足）'));
}

/* ---------- 邪恶 NGU 效果接入点 ---------- */
/*
 * em_blood：红雾仪式产出 ×(1 + bloodPct/100)。
 * bloodYieldRaw() 定义在 js/formulas.js（本文件后加载），bloodYieldMul() / bloodRate() / stepBlood()
 * 以及 info_shop 的仪式浮窗、西行妖绯红之果、冒险红雾奖励都走它；这里在原函数出口包一层，
 * 无等级时直接返回原值（普通难度逐位不变）。
 */
var __evilOrigBloodYieldRaw = (typeof bloodYieldRaw === 'function') ? bloodYieldRaw : null;
if (__evilOrigBloodYieldRaw){
  bloodYieldRaw = function(){
    /* v0.24.0：邪恶禁魔试炼：血魔法产出倍率锁 1（进度也暂停） */
    if (typeof challengeBonus === 'function' && challengeBonus().magicSealed) return 1;
    var base = __evilOrigBloodYieldRaw();
    var pct = evilNguEffects().bloodPct;
    if (!(pct > 0)) return base;
    var m = base * (1 + pct / 100);
    return (isFinite(m) && m > 0) ? m : base;
  };
}
/*
 * 其余接入点（均直接改在上面已有函数里）：
 *   em_card  → cardGenSpeedMul()（另含邪恶挑战 cardSpeedPct）与 cardDustPerMin()（另含 evilMul('dust')）
 *   em_beard → tsukuSpeedMult()（→ tsukuSpeedOf / 付丧生长）与 macGrowCur()（小神灵成长）
 *   em_wish  → wishSpeedMul() 与 hackSpeedMul()
 *   e_atk / e_train / e_adv / e_luck / e_qp / em_exp → 只从 evilNguEffects() 出口给 js/formulas.js 读取
 */

/* =========================================================
   邪恶专属挑战（2 项）：状态出口 + 复用普通挑战框架
   ========================================================= */

function evilChallengeDef(id){
  for (var i = 0; i < EVIL_CHALLENGES.length; i++){
    if (EVIL_CHALLENGES[i].id === id) return EVIL_CHALLENGES[i];
  }
  return null;
}

/**
 * 邪恶挑战解锁（v0.24.0 起按项判定）：
 *   · 传 id：当前为邪恶难度，且邪恶最高关 >= 该项 unlockEvilStage（缺省 10）；
 *   · 不传 id：兼容旧调用，按全局门槛 EVIL_CHAL_UNLOCK_STAGE（10）判定。
 */
function evilChallengeUnlocked(id){
  if (typeof isEvil !== 'function' || !isEvil()) return false;
  var ev = gameState.evil;
  if (!ev) return false;
  var need = EVIL_CHAL_UNLOCK_STAGE;
  if (id){
    var d = evilChallengeDef(id);
    if (d && d.unlockEvilStage != null) need = d.unlockEvilStage;
  }
  return intOf(ev.bestStage) >= need;
}

/**
 * 邪恶挑战永久奖励出口（按已完成次数，0..3；不看当前难度，永久生效）：
 *   evilNoGear      每次：邪恶 NGU 速度 +25%、主线与冒险全攻防 +50%
 *   evilSpeed       每次：四季卡牌产速 +20%、全局 EXP +25%
 *   evil_basic      每次：夜雀食堂 CP 获取 +25%（加算）、邪恶基础修行收益 ×1.5（叠乘）
 *   evil_no_magic   每次：魔力上限与恢复 +35%（加算）、邪恶魔力 NGU 速度 +30%（加算）
 *   evil_no_ngu     每次：普通与邪恶 NGU 全局速度 +25%（加算）、冒险全攻防 +40%（加算）
 * 旧 4 个字段（nguSpeedPct / allStatsPct / cardSpeedPct / expPct）名称与口径保持兼容。
 */
function evilChallengeStats(){
  var g = challengeRuns('evilNoGear');
  var s = challengeRuns('evilSpeed');
  var b = challengeRuns('evil_basic');
  var nm = challengeRuns('evil_no_magic');
  var nn = challengeRuns('evil_no_ngu');
  return {
    nguSpeedPct: g * 25 + nn * 25,          // 邪恶 NGU 速度：无装 +25/次、断网修行 +25/次
    allStatsPct: g * 50,
    cardSpeedPct: s * 20,
    expPct: s * 25,
    /* —— v0.24.0 新增 3 项 —— */
    evilBasicRuns: b,
    cookCPPct: b * 25,                      // 食堂 CP 获取 +25%/次（加算，见 formulas.js getCookingCPMult）
    evilBasicTrainMul: Math.pow(1.5, b),    // 邪恶基础修行收益 ×1.5^次（叠乘，见 formulas.js getTotals）
    magicCapPct: nm * 35,                   // 魔力上限与恢复 +35%/次（加算）
    evilMagicNguSpeedPct: nm * 30,          // 邪恶魔力 NGU 速度 +30%/次（加算）
    allNguSpeedPct: nn * 25,                // 普通 NGU 全局速度 +25%/次（加算，进 nguSpeedBonus）
    advAllStatsPct: nn * 40,                // 冒险全攻防 +40%/次（加算，进 adventureStats）
    kingCert: (typeof evilKingCertOn === 'function') ? evilKingCertOn() : false
  };
}

/* =========================================================
   邪恶 NGU / 邪恶挑战 界面（全部 JS 动态创建，不改 index.html）
   ========================================================= */
var EVIL_NGU_REFS = { built: false, clickBound: false, rows: {} };
var evilNguSubTab = 'normal';   /* 'normal' | 'evil' */
var EVIL_CHAL_REFS = { cards: {}, clickBound: false };

function evilNguEffectText(def, lv){
  if (!def) return '';
  var key = { e_atk:'atkPct', e_train:'trainPct', e_adv:'advPct', e_luck:'luckPct', e_resonate:'resonatePct' }[def.id];
  if (key) return def.label + ' · 独立乘区 ×' + fmtMult(evilEnergyNguMul(key));
  var pct = evilNguBonusOfDef(def, lv);
  if (!isFinite(pct)) pct = 0;
  return '+' + (Math.round(pct * 10) / 10).toFixed(1) + '% ' + (def.label || '');
}

function evilNguHelpHtml(){
  var h = '';
  h += '<b style="color:#0A6B2E">邪恶 NGU · 该怎么做？</b><br>';
  h += '① <b>解锁与投入</b>：在邪恶难度击败第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关解锁。只有<u>邪恶难度</u>下才能继续投入——' +
       '闲置灵力喂前 6 条（邪恶灵力 NGU），闲置魔力喂后 5 条（邪恶魔力 NGU）；普通难度下点分配只会提示「邪恶 NGU 只能在邪恶难度下投入」。<br>';
  h += '② <b>永久且双向生效</b>：等级与倍率一旦拿到就永久保留——回到普通难度照样全额加成，' +
       '主线攻防、基础修行、冒险力量与韧性、掉率、轮回共鸣均为独立乘区，按（1 + 普通加成）×（1 + 邪恶加成）计算。' +
       '红雾、卡速、付丧与小神灵、奇迹与微调、EXP 也与原倍率相乘。' +
       '切换难度或重生会清空进度与已分配资源，但等级不清。<br>';
  h += '③ <b>收益软上限（10 级以后不再是线性）</b>：设等级 L、每级百分点 r——<br>' +
       '&nbsp;&nbsp;· L ≤ 100：pct = L × r<br>' +
       '&nbsp;&nbsp;· 100 &lt; L ≤ 1000：pct = 100r + 2.2r × (L − 100)<sup>0.65</sup><br>' +
       '&nbsp;&nbsp;· L &gt; 1000：pct = at1000 + 1.5r × (L − 1000)<sup>0.40</sup>，其中 at1000 = 100r + 2.2r × 900<sup>0.65</sup><br>' +
       '&nbsp;&nbsp;· 单级成本 = floor(baseCost × (L + 1))，等级越高每级越贵。<br>';
  h += '④ <b>进度速度</b>：每点资源的速度 = 对应资源效率 ×（1 + 速度加成）× 畜生界收集套 × 食堂 × 邪恶微调。' +
       '畜生界收集套毕业后独立 ×2.0，无装挑战期间失效。<br>';
  h += '⑤ <b>11 项各管什么</b>：<br>';
  var i;
  for (i = 0; i < EVIL_NGU_DEFS.length; i++){
    var d = EVIL_NGU_DEFS[i];
    h += '&nbsp;&nbsp;· <b>' + d.name + '</b>（' + d.id + '，基础成本 ' + fmt(d.baseCost) + '，r=' + d.r + '）：' + d.effect + '<br>';
  }
  for (i = 0; i < EVIL_NGU_MAGIC_DEFS.length; i++){
    var m = EVIL_NGU_MAGIC_DEFS[i];
    h += '&nbsp;&nbsp;· <b>' + m.name + '</b>（' + m.id + '，基础成本 ' + fmt(m.baseCost) + '，r=' + m.r + '）：' + m.effect + '<br>';
  }
  return h;
}

/**
 * 首次构建邪恶 NGU 界面：
 *   1) 在 #view-ngu 的 .ngu-tabs 之前 insertBefore 一条子标签栏（id="evil-ngu-tabs"，判重只插一次）；
 *   2) 在 #ngu-magic-list 之后插入 #evil-ngu-panel（说明 + 折叠帮助 + 锁定横幅 + 11 行列表）；
 *   3) 11 行只建一次，之后 updateEvilNguView() 每帧只改文字 / 进度 / disabled。
 */
function buildEvilNguUI(){
  var view = E('view-ngu');
  if (!view) return;

  if (!E('evil-ngu-tabs')){
    var bar = document.createElement('div');
    bar.id = 'evil-ngu-tabs';
    bar.className = 'ngu-tabs';
    var bNormal = document.createElement('button');
    bNormal.type = 'button';
    bNormal.className = 'btn on';
    bNormal.setAttribute('data-evil-ngu-tab', 'normal');
    bNormal.textContent = '普通 NGU';
    var bEvil = document.createElement('button');
    bEvil.type = 'button';
    bEvil.className = 'btn';
    bEvil.setAttribute('data-evil-ngu-tab', 'evil');
    bEvil.textContent = '邪恶 NGU';
    bEvil.title = '邪恶难度专属：邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关解锁';
    bar.appendChild(bNormal);
    bar.appendChild(bEvil);
    var anchor = view.querySelector('.ngu-tabs');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(bar, anchor);
    else view.insertBefore(bar, view.firstChild);
    bar.addEventListener('click', function(ev){
      var btn = ev.target.closest('button[data-evil-ngu-tab]');
      if (!btn) return;
      evilNguSubTab = (btn.getAttribute('data-evil-ngu-tab') === 'evil') ? 'evil' : 'normal';
      if (typeof updateUI === 'function') updateUI();
    });
  }

  if (!E('evil-ngu-panel')){
    var panel = document.createElement('div');
    panel.id = 'evil-ngu-panel';
    panel.hidden = true;
    panel.innerHTML =
      '<div class="evil-ngu-note" id="evil-ngu-status"></div>' +
      '<div class="row-actions" style="margin:6px 0">' +
        '<button class="btn btn-mini" id="evil-ngu-help-btn" type="button" style="color:#0A6B2E;font-weight:700;border-color:#2E8B45">[该怎么做?]</button>' +
      '</div>' +
      '<div class="evil-ngu-note" id="evil-ngu-help" hidden style="padding:8px;background:#EEF6EC;border:2px solid #2E8B45;margin-bottom:8px"></div>' +
      '<p class="panel-sub" id="evil-ngu-hint"></p>' +
      '<div class="evil-ngu-lock" id="evil-ngu-lock" hidden>击败邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关解锁</div>' +
      '<div id="evil-ngu-list"></div>';
    var host = E('ngu-magic-list') || E('ngu-list');
    if (host && host.parentNode) host.parentNode.insertBefore(panel, host.nextSibling);
    else view.appendChild(panel);

    var helpBox = E('evil-ngu-help');
    if (helpBox) helpBox.innerHTML = evilNguHelpHtml();
    var helpBtn = E('evil-ngu-help-btn');
    if (helpBtn && helpBox){
      helpBtn.setAttribute('aria-expanded', 'false');
      helpBtn.addEventListener('click', function(){
        helpBox.hidden = !helpBox.hidden;
        helpBtn.setAttribute('aria-expanded', helpBox.hidden ? 'false' : 'true');
      });
    }
  }

  var listHost = E('evil-ngu-list');
  if (listHost && !EVIL_NGU_REFS.built){
    listHost.innerHTML = '';
    EVIL_NGU_REFS.rows = {};
    var buildOne = function(defs, isMagic){
      var resName = isMagic ? '魔力' : '灵力';
      for (var i = 0; i < defs.length; i++){
        var def = defs[i];
        var node = document.createElement('div');
        node.className = 'trow ' + (isMagic ? 'nguMagic' : 'ngu');
        node.setAttribute('data-id', def.id);
        node.setAttribute('data-evil-ngu-mode', isMagic ? 'magic' : 'energy');
        node.title = def.effect;
        node.innerHTML =
          '<div class="pbar">' +
            '<i data-f="fill"></i>' +
            '<span class="plabel"><span data-f="label"></span></span>' +
          '</div>' +
          '<div class="tcell" data-f="lvbox"><b data-f="lv">Lv.0</b><i class="soft-tag" data-f="tag" hidden></i><br><span class="tiny" data-f="effect">+0%</span></div>' +
          '<div class="tcell" data-f="allocbox"><b data-f="alloc">0</b><br><span class="tiny">已分配</span></div>' +
          '<button class="btn btn-sq" type="button" data-eact="add" title="分配' + resName + '">+</button>' +
          '<button class="btn btn-sq" type="button" data-eact="sub" title="回收' + resName + '">−</button>' +
          '<button class="btn btn-cap" type="button" data-eact="cap" title="补足到每 0.1 秒 1 次">上限</button>';
        listHost.appendChild(node);
        var refs = {
          node: node,
          fill: node.querySelector('[data-f="fill"]'),
          label: node.querySelector('[data-f="label"]'),
          lv: node.querySelector('[data-f="lv"]'),
          tag: node.querySelector('[data-f="tag"]'),
          effect: node.querySelector('[data-f="effect"]'),
          alloc: node.querySelector('[data-f="alloc"]'),
          add: node.querySelector('button[data-eact="add"]'),
          sub: node.querySelector('button[data-eact="sub"]'),
          cap: node.querySelector('button[data-eact="cap"]')
        };
        if (refs.label) refs.label.textContent = def.name + '　' + def.short + '　0.0%';
        if (refs.effect) refs.effect.textContent = evilNguEffectText(def, 0);
        EVIL_NGU_REFS.rows[def.id] = refs;
      }
    };
    buildOne(EVIL_NGU_DEFS, false);
    buildOne(EVIL_NGU_MAGIC_DEFS, true);

    if (!EVIL_NGU_REFS.clickBound){
      EVIL_NGU_REFS.clickBound = true;
      listHost.addEventListener('click', function(ev){
        var btn = ev.target.closest('button[data-eact]');
        if (!btn) return;
        var row = btn.closest('.trow');
        if (!row) return;
        var id = row.getAttribute('data-id');
        var act = btn.getAttribute('data-eact');
        if (act === 'add') evilNguAlloc(id, 1);
        else if (act === 'sub') evilNguAlloc(id, -1);
        else if (act === 'cap') evilNguAllocCap(id);
        if (typeof updateUI === 'function') updateUI();
      });
    }
    EVIL_NGU_REFS.built = true;
  }
}

/** 每帧刷新邪恶 NGU 面板（仅当处于「邪恶 NGU」子标签时）：只改文字 / 进度 / disabled */
function updateEvilNguView(){
  var view = E('view-ngu');
  if (!view) return;
  if (!E('evil-ngu-tabs') || !E('evil-ngu-panel')) buildEvilNguUI();

  var evilTab = (evilNguSubTab === 'evil');

  var subBtns = view.querySelectorAll('#evil-ngu-tabs button[data-evil-ngu-tab]');
  for (var b = 0; b < subBtns.length; b++){
    var on = (subBtns[b].getAttribute('data-evil-ngu-tab') === evilNguSubTab);
    if (subBtns[b].classList.contains('on') !== on) subBtns[b].classList.toggle('on', on);
  }

  /* 邪恶子标签下隐藏普通 NGU 的页签 / 工具条 / 两个列表；普通子标签下恢复由 nguTab 决定 */
  var normalBar = view.querySelector('.ngu-tabs:not(#evil-ngu-tabs)');
  if (normalBar) normalBar.hidden = evilTab;
  var tools = view.querySelector('.ngu-tools');
  if (tools) tools.hidden = evilTab;
  var eList = E('ngu-list');
  var mList = E('ngu-magic-list');
  if (eList) eList.hidden = evilTab || (nguTab !== 'energy');
  if (mList) mList.hidden = evilTab || (nguTab !== 'magic');
  var panel = E('evil-ngu-panel');
  if (panel) panel.hidden = !evilTab;
  if (!evilTab) return;

  var evilNow = (typeof isEvil === 'function') && isEvil();
  var owned = evilNguOwned();
  var ev = gameState.evil || null;
  var best = ev ? intOf(ev.bestStage) : 0;
  var sealed = challengeBonus().nguSealed;
  var speedText = '灵力 ×' + fmtMult(evilNguSpeedMul(false)) + ' · 魔力 ×' + fmtMult(evilNguSpeedMul(true));
  setText(E('ngu-speed'), sealed ? '封印中' : speedText);

  var status = E('evil-ngu-status');
  if (status){
    var st;
    if (!owned && !evilNow) st = '邪恶 NGU 只能在邪恶难度下投入：在邪恶难度击败第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关后解锁（当前为普通难度）。';
    else if (!owned) st = '尚未解锁：击败邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关解锁（当前邪恶最高：第 ' + best + ' 关）。';
    else if (sealed) st = '断网修行中禁止分配 NGU，进度暂停，独立乘区锁定为 ×1。';
    else if (!evilNow) st = '已解锁并永久生效：当前为普通难度，不能继续投入；已获得的等级与倍率仍然全额生效。';
    else st = '前 6 项投入灵力，后 5 项投入魔力。主线攻防、修行、冒险、掉率和共鸣与普通 NGU 独立相乘。';
    setText(status, st);
  }
  var hint = E('evil-ngu-hint');
  if (hint){
    setText(hint, owned
      ? ('当前邪恶最高关：第 ' + best + ' 关 · 畜生界收集套独立乘区 ×' + fmtMult(sealed ? 1 : evilMisc1Mul(2)) + (evilNow ? '' : ' · 普通难度下仅显示，不可投入'))
      : '');
  }
  var lock = E('evil-ngu-lock');
  if (lock){
    lock.hidden = owned;
    if (!owned){
      setText(lock, evilNow
        ? ('击败邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关解锁（当前邪恶最高：第 ' + best + ' 关）')
        : ('击败邪恶第 ' + EVIL_NGU_UNLOCK_STAGE + ' 关解锁'));
    }
  }
  var list = E('evil-ngu-list');
  if (list) list.hidden = !owned;
  if (!owned) return;

  updateEvilNguList(evilNow, sealed);
}

function updateEvilNguList(evilNow, sealed){
  var n = evilNguStateRO();
  var groups = [
    { defs: EVIL_NGU_DEFS, isMagic: false },
    { defs: EVIL_NGU_MAGIC_DEFS, isMagic: true }
  ];
  for (var g = 0; g < groups.length; g++){
    var defs = groups[g].defs;
    var isMagic = groups[g].isMagic;
    var res = isMagic ? gameState.magic : gameState.energy;
    var idle = res ? Math.floor(Math.max(0, numOr(res.idle, 0))) : 0;
    var baseRate = evilNguSecRate(isMagic);

    for (var i = 0; i < defs.length; i++){
      var def = defs[i];
      var refs = EVIL_NGU_REFS.rows[def.id];
      if (!refs) continue;

      var lv = n && n.lv ? intOf(n.lv[def.id]) : 0;
      var alloc = n && n.alloc ? Math.max(0, numOr(n.alloc[def.id], 0)) : 0;
      var prog = n && n.prog ? Math.max(0, numOr(n.prog[def.id], 0)) : 0;
      var cost = evilNguCost(def, lv);
      var pct = cost > 0 ? Math.min(100, (prog / cost) * 100) : 0;

      /* 与普通 NGU 行同一套三态显示：≥4 级/秒锁满条；到达分配硬上限写「单 tick 满速 · 10 级/秒」 */
      var rate = baseRate * alloc;
      var cap = allocCapFor(cost, baseRate);
      var atCap = cap > 0 && alloc >= cap;
      var state = speedStateOf(cost, baseRate, alloc);
      var full = state !== 'pct';
      if (full) pct = 100;

      var stateTxt = atCap ? capSpeedLabel('级/秒')
                    : state === 'fast' ? ('高速 · ' + fmtSpeedPerSec(cost > 0 ? Math.min(rate, cost / TICK_SEC) / cost : 0) + ' 级/秒')
                    : pct.toFixed(1) + '%';

      setText(refs.label, def.name + '　' + def.short + '　' + stateTxt);
      refs.node.classList.toggle('fullspeed', full);
      setText(refs.lv, 'Lv.' + lv);
      setText(refs.effect, sealed ? '封印中 ×1' : evilNguEffectText(def, lv));

      var tier = nguSoftTier(lv);
      if (refs.tag){
        refs.tag.hidden = (tier === 0);
        if (tier > 0){
          setText(refs.tag, tier === 2 ? '二阶软上限' : '一阶软上限');
          refs.tag.className = 'soft-tag' + (tier === 2 ? ' tier2' : '');
        }
      }
      setText(refs.alloc, String(alloc));
      setBar(refs.fill, pct, full);

      /* 非邪恶难度下按钮保持可点：点击由 evilNguAlloc 提示「邪恶 NGU 只能在邪恶难度下投入」 */
      refs.add.disabled = evilNow && idle < 1;
      refs.sub.disabled = evilNow && alloc < 1;
      refs.cap.disabled = evilNow && idle < 1;
      refs.add.title = sealed ? '断网修行中禁止分配 NGU' : !evilNow ? '邪恶 NGU 只能在邪恶难度下投入' : (atCap ? '已满速，仍可预投（升级后自动用上）' : '分配' + (isMagic ? '魔力' : '灵力'));
      refs.sub.title = !evilNow ? '邪恶 NGU 只能在邪恶难度下投入' : '回收' + (isMagic ? '魔力' : '灵力');
      refs.cap.title = sealed ? '断网修行中禁止分配 NGU' : !evilNow ? '邪恶 NGU 只能在邪恶难度下投入' : '补足到每 0.1 秒 1 次';
    }
  }
}

/* ---------- 邪恶挑战卡片（挂在 #ch-list 后面，作为兄弟节点避免被 buildChallengeUI 重刷清掉） ---------- */

function buildEvilChallengeUI(){
  if (E('evil-chal-group')) return;
  var host = E('ch-list');
  if (!host || !host.parentNode) return;

  var group = document.createElement('div');
  group.id = 'evil-chal-group';
  group.className = 'evil-chal-group';

  var title = document.createElement('div');
  title.className = 'block-title';
  title.style.marginTop = '12px';
  title.innerHTML = '<span>邪恶挑战</span><span class="block-sum">共 ' + EVIL_CHALLENGES.length + ' 项 · 仅邪恶难度 · 逐项解锁</span>';
  group.appendChild(title);

  var note = document.createElement('div');
  note.className = 'evil-ngu-note';
  note.id = 'evil-chal-note';
  group.appendChild(note);

  var list = document.createElement('div');
  list.className = 'ch-list';
  list.style.marginTop = '6px';
  group.appendChild(list);

  EVIL_CHAL_REFS.cards = {};
  for (var i = 0; i < EVIL_CHALLENGES.length; i++){
    var d = EVIL_CHALLENGES[i];
    var card = document.createElement('div');
    card.className = 'ch-row chal-card';
    card.setAttribute('data-ech', d.id);
    card.innerHTML =
      '<div class="ch-head">' +
        '<b class="ch-name"></b>' +
        '<span class="ch-progress" data-f="pips"></span>' +
      '</div>' +
      '<div class="ch-line" data-f="runs"></div>' +
      '<div class="ch-line" data-f="limit"></div>' +
      '<div class="ch-line" data-f="target"></div>' +
      '<div class="ch-line ch-reward" data-f="reward"></div>' +
      '<div class="ch-flavor" data-f="flavor"></div>' +
      '<div class="evil-ngu-note" data-f="reason" style="color:#6A2A2A"></div>' +
      '<div class="row-actions">' +
        '<button class="btn btn-mini" type="button" data-ech-start="' + d.id + '"></button>' +
      '</div>';
    card.querySelector('.ch-name').textContent = d.name;
    card.querySelector('[data-f="limit"]').textContent = '限制：' + d.limit;
    card.querySelector('[data-f="reward"]').textContent = '奖励：' + d.reward;
    card.querySelector('[data-f="flavor"]').textContent = '「' + d.flavor + '」';
    var host2 = card.querySelector('[data-f="pips"]');
    for (var s = 0; s < d.runMax; s++){
      var pip = document.createElement('i');
      pip.className = 'ch-pip';
      host2.appendChild(pip);
    }
    list.appendChild(card);
    EVIL_CHAL_REFS.cards[d.id] = {
      node: card,
      pips: host2.querySelectorAll('.ch-pip'),
      runs: card.querySelector('[data-f="runs"]'),
      target: card.querySelector('[data-f="target"]'),
      reason: card.querySelector('[data-f="reason"]'),
      btn: card.querySelector('[data-ech-start]')
    };
  }

  host.parentNode.insertBefore(group, host.nextSibling);

  if (!EVIL_CHAL_REFS.clickBound){
    EVIL_CHAL_REFS.clickBound = true;
    group.addEventListener('click', function(ev){
      var btn = ev.target.closest('button[data-ech-start]');
      if (!btn) return;
      startChallenge(btn.getAttribute('data-ech-start'));
    });
  }
}

/** 每帧刷新邪恶挑战分组（由 updateChallengeUI 顶部调用）：只改文字 / class / disabled */
function updateEvilChallengeUI(){
  if (!E('evil-chal-group')) buildEvilChallengeUI();
  var group = E('evil-chal-group');
  if (!group) return;
  group.hidden = false;

  var evilNow = (typeof isEvil === 'function') && isEvil();
  var act = challengeActiveChallenge();
  var ev = gameState.evil || null;
  var best = ev ? intOf(ev.bestStage) : 0;
  var allDone = (typeof evilKingCertOn === 'function') && evilKingCertOn();
  var totalRuns = 0, totalMax = 0;
  for (var ti = 0; ti < EVIL_CHALLENGES.length; ti++){
    totalRuns += challengeRuns(EVIL_CHALLENGES[ti].id);
    totalMax += (EVIL_CHALLENGES[ti].runMax || 3);
  }

  var note = E('evil-chal-note');
  if (note){
    var certTxt = allDone
      ? ' ★ 地狱卷王认证已激活：5 项全部 ' + totalMax + '/' + totalMax + ' → 全局 EXP ×1.5 · 夜雀食堂美味度保底 +10%。'
      : ' 全 5 项完成度 ' + totalRuns + '/' + totalMax + '（全 3/3 → 解锁「地狱卷王认证」：全局 EXP ×1.5 · 夜雀食堂美味度保底 +10%）。';
    if (!evilNow) setText(note, '邪恶挑战只在邪恶难度下开放；当前为普通难度。切到邪恶难度后按各卡门槛解锁（邪恶第 10 / 12 / 14 / 16 关）。' + certTxt);
    else if (best < EVIL_CHAL_UNLOCK_STAGE) setText(note, '击败邪恶第 ' + EVIL_CHAL_UNLOCK_STAGE + ' 关后可见并解锁前 2 项；第 12 / 14 / 16 关再依次解锁极简修行 / 禁魔试炼 / 断网修行（当前邪恶最高：第 ' + best + ' 关）。' + certTxt);
    else setText(note, '邪恶挑战共 ' + EVIL_CHALLENGES.length + ' 项，目标关为邪恶关卡（共 ' + EVIL_BOSS_COUNT + ' 关），各自有解锁门槛；挑战内可反复轮內重生，结束后恢复开战前的永久 Number，挑战里滚出来的不带出。' + certTxt);
  }

  for (var i = 0; i < EVIL_CHALLENGES.length; i++){
    var d = EVIL_CHALLENGES[i];
    var ref = EVIL_CHAL_REFS.cards[d.id];
    if (!ref) continue;
    var runs = challengeRuns(d.id);
    var target = d.targets[Math.min(runs, d.targets.length - 1)];
    var done = runs >= d.runMax;
    var busy = !!(act && act.id === d.id);
    var needStage = (d.unlockEvilStage != null) ? d.unlockEvilStage : EVIL_CHAL_UNLOCK_STAGE;
    var unlocked = evilNow && best >= needStage;

    for (var s = 0; s < ref.pips.length; s++){
      var pipCls = 'ch-pip' + (s < runs ? ' on' : '');
      if (ref.pips[s].className !== pipCls) ref.pips[s].className = pipCls;
    }
    setText(ref.runs, '完成次数：' + runs + ' / ' + d.runMax);
    setText(ref.target, '目标：邪恶第 ' + target + ' 关' + (d.timeLimit ? ('（限时 ' + Math.round(d.timeLimit / 60) + ' 分钟）') : ''));
    var rowCls = 'ch-row chal-card' + (done ? ' done' : '');
    if (ref.node.className !== rowCls) ref.node.className = rowCls;

    var reason = '';
    if (!evilNow) reason = '仅在邪恶难度下可开启（当前为普通难度）';
    else if (!unlocked) reason = '击败邪恶第 ' + needStage + ' 关解锁（当前邪恶最高：第 ' + best + ' 关）';
    else if (act && !busy) reason = '已有挑战进行中，请先完成或放弃当前挑战';
    else if (done) reason = '已完成全部 ' + d.runMax + ' 次';
    setText(ref.reason, reason);

    if (ref.btn){
      if (act){
        ref.btn.disabled = true;
        ref.btn.textContent = busy ? '挑战进行中…' : '请先结束当前挑战';
      } else if (!evilNow){
        ref.btn.disabled = true;
        ref.btn.textContent = '仅在邪恶难度可开启';
      } else if (!unlocked){
        ref.btn.disabled = true;
        ref.btn.textContent = '击败邪恶第 ' + needStage + ' 关解锁';
      } else if (done){
        ref.btn.disabled = true;
        ref.btn.textContent = '已完成 ' + d.runMax + ' 次';
      } else {
        ref.btn.disabled = false;
        ref.btn.textContent = runs > 0 ? ('继续挑战（第 ' + (runs + 1) + ' 次）') : '发起挑战';
      }
    }
  }
}

/* =========================================================
   v0.24.0：夜雀食堂（Mystia's Izakaya / Cooking）
   · 解锁：邪恶难度历史最高击败第 12 关（cookingUnlocked()，见 js/state.js）
   · 玩法：随机招牌菜 + 隐藏黄金配比（6 项 0~10）+ 文火慢炖 + 开吃结算 CP / 美味值
   · 光环与升级：全难度永久双向生效，普通 / 邪恶轮回、挑战重置、切换难度 100% 保留
   · 主循环：stepGame(dt) 每 tick 调 stepCooking(dt)；离线由 simulateOffline(sec) 调 cookingAdvanceTime(sec)
   ========================================================= */
var cookingToastAt = 0;

function cookingMealDef(idx){
  var n = COOKING_MEALS.length;
  if (!n) return { name:'夜雀招牌菜', desc:'米斯蒂娅随手炒的。' };
  var i = Math.floor(numOr(idx, 0));
  if (!(i >= 0)) i = 0;
  return COOKING_MEALS[i % n];
}

function cookingUpgradeDef(id){
  for (var i = 0; i < COOKING_UPGRADES.length; i++){
    if (COOKING_UPGRADES[i].id === id) return COOKING_UPGRADES[i];
  }
  return null;
}

/** 下一级价格 = floor(base × mul^当前等级) */
function cookingUpgradeCost(id){
  var def = cookingUpgradeDef(id);
  if (!def) return 1;
  var lv = cookingUpgradeLv(id);
  var mul = (typeof def.mul === 'number' && def.mul > 0) ? def.mul : 1;
  var cost = Math.floor(def.base * Math.pow(mul, lv));
  return (isFinite(cost) && cost > 0) ? cost : 1;
}

/** 自动上菜机是否已购买且开启 */
function cookingAutoServeOn(){
  var c = gameState.cooking;
  return !!(c && cookingUpgradeLv('auto_serve') >= 1 && c.autoServeEnabled !== false);
}

/** 当前锅火候进度 0~1 */
function cookingProgress(){
  var c = gameState.cooking;
  if (!c) return 0;
  var dur = getCookingDurationSec();
  var e = Math.max(0, numOr(c.cookElapsedSec, 0));
  return dur > 0 ? Math.min(1, e / dur) : 0;
}

/** 当前永久光环一行摘要（面板数据栏用） */
function cookingAuraSummary(){
  var adv = (typeof cookingAdvAuraMul === 'function') ? cookingAdvAuraMul() : 1;
  var main = (typeof cookingMainAtkMul === 'function') ? cookingMainAtkMul() : 1;
  var ngu = (typeof cookingEvilNguSpeedMul === 'function') ? cookingEvilNguSpeedMul() : 1;
  var mayo = (typeof cookingCardMayoMul === 'function') ? cookingCardMayoMul() : 1;
  return '冒险 ×' + fmtMult(adv) + ' · 主线 ×' + fmtMult(main) +
         ' · 邪恶 NGU ×' + fmtMult(ngu) + ' · 魔尘/QP ×' + fmtMult(mayo);
}

/** 补齐 / 规范化 cooking 状态（老档、外部注入数据、运行中异常都能安全兜底） */
function cookingEnsureState(){
  var rMin = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeMin === 'number') ? COOKING_CONFIG.recipeMin : 0;
  var rMax = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeMax === 'number') ? COOKING_CONFIG.recipeMax : 10;
  var rDef = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeDefault === 'number') ? COOKING_CONFIG.recipeDefault : 5;
  if (!gameState.cooking || typeof gameState.cooking !== 'object'){
    gameState.cooking = (typeof defaultCooking === 'function') ? defaultCooking() : {
      cp:0, totalDeliciousness:0, mealsEaten:0, glowMealsEaten:0, currentMealIndex:0,
      targetRecipe:[5,5,5,5,5,5], currentRecipe:[5,5,5,5,5,5],
      cookElapsedSec:0, autoServeEnabled:true, upgrades:{}
    };
  }
  var c = gameState.cooking;
  if (!c.upgrades || typeof c.upgrades !== 'object') c.upgrades = {};
  for (var u = 0; u < COOKING_UPGRADES.length; u++){
    var ud = COOKING_UPGRADES[u];
    if (!ud || !ud.id) continue;
    var lv = numOr(c.upgrades[ud.id], 0);
    if (!isFinite(lv) || lv < 0) lv = 0;
    c.upgrades[ud.id] = Math.min(ud.max || 1, Math.floor(lv));
  }
  c.cp = Math.max(0, Math.floor(numOr(c.cp, 0)));
  c.totalDeliciousness = Math.max(0, Math.floor(numOr(c.totalDeliciousness, 0)));
  c.mealsEaten = Math.max(0, Math.floor(numOr(c.mealsEaten, 0)));
  /* v0.25.0：发光神级料理锅数（不超过总锅数；老档缺字段按 0） */
  c.glowMealsEaten = Math.min(c.mealsEaten, Math.max(0, Math.floor(numOr(c.glowMealsEaten, 0))));
  c.currentMealIndex = Math.max(0, Math.min(11, Math.floor(numOr(c.currentMealIndex, 0))));
  c.cookElapsedSec = Math.max(0, numOr(c.cookElapsedSec, 0));
  if (!isFinite(c.cookElapsedSec)) c.cookElapsedSec = 0;
  c.autoServeEnabled = (c.autoServeEnabled === false) ? false : true;

  if (!Array.isArray(c.targetRecipe) || c.targetRecipe.length !== 6 || isPlaceholderRecipe(c.targetRecipe)){
    c.targetRecipe = (typeof randomCookingRecipe === 'function') ? randomCookingRecipe() : [3,7,4,8,2,6];
    if (isPlaceholderRecipe(c.targetRecipe)) c.targetRecipe[0] = (c.targetRecipe[0] + 1) % (rMax + 1);
  }
  for (var i = 0; i < 6; i++){
    c.targetRecipe[i] = Math.max(rMin, Math.min(rMax, Math.floor(numOr(c.targetRecipe[i], rDef))));
  }
  if (!Array.isArray(c.currentRecipe) || c.currentRecipe.length !== 6) c.currentRecipe = [5, 5, 5, 5, 5, 5];
  for (var j = 0; j < 6; j++){
    c.currentRecipe[j] = Math.max(rMin, Math.min(rMax, Math.floor(numOr(c.currentRecipe[j], rDef))));
  }
  return c;
}

/**
 * 开新锅：随机切一道新招牌菜 + 随机隐藏黄金配比；
 * 当前配比重置为 [5,5,5,5,5,5]；若已拥有「响子的自动撒料勺」，直接设为完美配比（体验丝滑，自动上菜 100% 发光）。
 */
function cookingStartNextPot(keepMeal){
  var c = cookingEnsureState();
  var rMin = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeMin === 'number') ? COOKING_CONFIG.recipeMin : 0;
  var rMax = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeMax === 'number') ? COOKING_CONFIG.recipeMax : 10;
  if (!keepMeal){
    var n = COOKING_MEALS.length || 1;
    var idx = Math.floor(Math.random() * n);
    if (n > 1 && idx === c.currentMealIndex) idx = (idx + 1 + Math.floor(Math.random() * (n - 1))) % n;
    c.currentMealIndex = Math.max(0, Math.min(11, idx));
  }
  var tgt = [];
  var guard = 0;
  do {
    tgt = [];
    for (var i = 0; i < 6; i++) tgt.push(rMin + Math.floor(Math.random() * (rMax - rMin + 1)));
    guard++;
  } while (isPlaceholderRecipe(tgt) && guard < 20);
  if (isPlaceholderRecipe(tgt)) tgt[0] = (rMin + 1) % (rMax + 1);
  c.targetRecipe = tgt;
  var autoSeason = cookingUpgradeLv('auto_season') >= 1;
  c.currentRecipe = autoSeason ? tgt.slice() : [5, 5, 5, 5, 5, 5];
  c.cookElapsedSec = 0;
  return c;
}

/** 手动调节某项食材（delta = ±1，夹 0~10） */
function cookingAdjustIngredient(i, delta){
  if (typeof cookingUnlocked === 'function' && !cookingUnlocked()){ toast('夜雀食堂尚未解锁（邪恶难度击败第 12 关）'); return false; }
  i = Math.floor(numOr(i, -1));
  if (!(i >= 0 && i < 6)) return false;
  var c = cookingEnsureState();
  var rMin = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeMin === 'number') ? COOKING_CONFIG.recipeMin : 0;
  var rMax = (COOKING_CONFIG && typeof COOKING_CONFIG.recipeMax === 'number') ? COOKING_CONFIG.recipeMax : 10;
  var next = Math.max(rMin, Math.min(rMax, Math.floor(numOr(c.currentRecipe[i], 5)) + (delta > 0 ? 1 : -1)));
  if (next === c.currentRecipe[i]) return false;
  c.currentRecipe[i] = next;
  return true;
}

/** [一键完美配比]：需购买「响子的自动撒料勺」 */
function cookingPerfectRecipe(){
  if (typeof cookingUnlocked === 'function' && !cookingUnlocked()){ toast('夜雀食堂尚未解锁（邪恶难度击败第 12 关）'); return false; }
  if (cookingUpgradeLv('auto_season') < 1){ toast('尚未购买「响子的自动撒料勺」（常客商店 600 CP）'); return false; }
  var c = cookingEnsureState();
  c.currentRecipe = c.targetRecipe.slice();
  toast('响子一勺下去，配比完美对齐！');
  saveGame(true);
  return true;
}

/**
 * 推进食堂时间（在线 tick 与离线统一入口）：
 *   · 未开自动上菜机（或开关关闭）：cookElapsedSec 最多停在 duration（100% 等玩家手动开吃）；
 *   · 已开自动上菜机：每炖满一锅即结算并续锅，单次最多安全结算 maxOfflineMeals（1000）锅；
 *     有自动撒料勺时每锅按 100% 发光料理（flavorScore=1, glowMul=1.5）结算，否则按当前 flavorScore；
 *     余数保留进新锅。
 * 返回 { meals, cp }（无结算时 meals=0）。
 */
function cookingAdvanceTime(seconds){
  var res = { meals: 0, cp: 0 };
  if (!(seconds > 0) || !isFinite(seconds)) return res;
  if (typeof cookingUnlocked !== 'function' || !cookingUnlocked()) return res;
  var c = cookingEnsureState();
  var dur = getCookingDurationSec();
  if (!(dur > 0)) return res;
  var elapsed = Math.max(0, numOr(c.cookElapsedSec, 0)) + seconds;

  if (!cookingAutoServeOn()){
    c.cookElapsedSec = Math.min(dur, elapsed);
    return res;
  }

  var cfgMax = (COOKING_CONFIG && typeof COOKING_CONFIG.maxOfflineMeals === 'number') ? COOKING_CONFIG.maxOfflineMeals : 1000;
  var completed = Math.min(cfgMax, Math.floor(elapsed / dur));
  if (!(completed > 0)){
    c.cookElapsedSec = Math.min(dur, elapsed);
    return res;
  }

  var season = cookingUpgradeLv('auto_season') >= 1;
  var info = getCookingFlavorInfo();
  var flavor = season ? 1 : info.flavorScore;
  var glow = season ? 1.5 : (info.isGlowing ? 1.5 : 1.0);
  var bestStage = Math.max(0, numOr(gameState.evil && gameState.evil.bestStage, 0));
  var baseCP = 100 * (1 + bestStage * 0.08);
  var single = Math.floor(baseCP * (0.2 + 0.8 * flavor) * glow * getCookingCPMult());
  if (!(single > 0) || !isFinite(single)) single = 0;
  var total = single * completed;
  if (!isFinite(total) || total < 0) total = 0;

  c.cp = Math.max(0, numOr(c.cp, 0) + total);
  c.totalDeliciousness = Math.max(0, numOr(c.totalDeliciousness, 0) + total);
  c.mealsEaten = Math.max(0, Math.floor(numOr(c.mealsEaten, 0)) + completed);
  /* v0.25.0：自动上菜时若本锅为 100% 发光（完美配比或「自动当季调味」），计入发光锅数 */
  if (glow > 1.0){
    c.glowMealsEaten = Math.min(c.mealsEaten, Math.max(0, Math.floor(numOr(c.glowMealsEaten, 0)) + completed));
    if (typeof markAchFlag === 'function') markAchFlag('cookedGlow');
  }

  /* 切下一道新菜并开新锅，余数保留进新锅进度 */
  cookingStartNextPot();
  c.cookElapsedSec = Math.max(0, Math.min(dur, elapsed - completed * dur));

  res.meals = completed;
  res.cp = total;
  return res;
}

/** 在线每 tick 推进（由 js/main.js stepGame 调用） */
function stepCooking(dt){
  if (!(dt > 0) || !isFinite(dt)) return;
  if (typeof cookingUnlocked !== 'function' || !cookingUnlocked()) return;
  var res = cookingAdvanceTime(dt);
  if (res.meals > 0){
    pushLog('夜雀食堂：自动上菜 ' + res.meals + ' 锅，+' + fmt(res.cp) + ' CP', 'good');
    var now = Date.now();
    if (now - cookingToastAt > 5000){
      cookingToastAt = now;
      toast('夜雀食堂自动上菜 ' + res.meals + ' 锅，+' + fmt(res.cp) + ' CP！');
    }
  }
}

/** 手动 [端上桌开吃]：火候 >= 10% 即可提前吃，按当前火候结算；吃完自动开下一锅 */
function cookingEatNow(){
  if (typeof cookingUnlocked !== 'function' || !cookingUnlocked()){ toast('夜雀食堂尚未解锁（邪恶难度击败第 12 关）'); return 0; }
  var c = cookingEnsureState();
  var dur = getCookingDurationSec();
  var prog = dur > 0 ? Math.min(1, Math.max(0, numOr(c.cookElapsedSec, 0) / dur)) : 0;
  var minP = (COOKING_CONFIG && typeof COOKING_CONFIG.eatMinProgress === 'number') ? COOKING_CONFIG.eatMinProgress : 0.10;
  if (prog < minP - 1e-9){
    toast('火候还不到 ' + Math.round(minP * 100) + '%，再炖一会儿');
    return 0;
  }
  var info = getCookingFlavorInfo();
  var meal = cookingMealDef(c.currentMealIndex);
  var gain = getCookingMealReward(prog);
  c.cp = Math.max(0, numOr(c.cp, 0) + gain);
  c.totalDeliciousness = Math.max(0, numOr(c.totalDeliciousness, 0) + gain);
  c.mealsEaten = Math.max(0, Math.floor(numOr(c.mealsEaten, 0)) + 1);
  if (info.isGlowing){
    c.glowMealsEaten = Math.min(c.mealsEaten, Math.max(0, Math.floor(numOr(c.glowMealsEaten, 0)) + 1));
    if (typeof markAchFlag === 'function') markAchFlag('cookedGlow');
  }
  cookingStartNextPot();
  pushLog('夜雀食堂：端上「' + meal.name + '」（美味度 ' + Math.round(info.flavorScore * 100) + '%' + (info.isGlowing ? ' · 发光料理 ×1.5' : '') + '），+' + fmt(gain) + ' CP', 'good');
  toast('开吃！「' + meal.name + '」+' + fmt(gain) + ' CP');
  saveGame(true);
  return gain;
}

/** 购买常客商店升级 */
function cookingBuyUpgrade(id){
  if (typeof cookingUnlocked !== 'function' || !cookingUnlocked()){ toast('夜雀食堂尚未解锁（邪恶难度击败第 12 关）'); return false; }
  var def = cookingUpgradeDef(id);
  if (!def) return false;
  var c = cookingEnsureState();
  var lv = cookingUpgradeLv(id);
  if (lv >= def.max){ toast('「' + def.name + '」已满级'); return false; }
  var cost = cookingUpgradeCost(id);
  if (numOr(c.cp, 0) < cost){ toast('CP 不足（需要 ' + fmt(cost) + ' CP）'); return false; }
  c.cp = Math.max(0, numOr(c.cp, 0) - cost);
  c.upgrades[id] = lv + 1;
  if (id === 'auto_season' && lv === 0){
    c.currentRecipe = c.targetRecipe.slice();
    toast('「' + def.name + '」已解锁：当前锅配比已自动对齐完美！');
  } else {
    toast('「' + def.name + '」升到 Lv.' + (lv + 1) + ' / ' + def.max);
  }
  pushLog('夜雀食堂：「' + def.name + '」Lv.' + (lv + 1) + '（-' + fmt(cost) + ' CP）', 'good');
  saveGame(true);
  return true;
}

/* ---------- 夜雀食堂界面 ---------- */
var COOK_REFS = { built: false, bound: false, refs: {}, ing: [], shop: {} };

function cookingFlavorComment(info){
  var certTxt = info.certBonus > 0 ? '（地狱卷王认证保底 +10%）' : '';
  if (info.isGlowing) return '完美！这锅在发光，米斯蒂娅都忍不住想偷吃一口！★ 发光神级料理 CP ×1.5' + certTxt;
  var d = info.totalDiff;
  if (d <= 3) return '只差 ' + d + ' 份！香味已经飘到三途川对岸了，再微调一下就发光。' + certTxt;
  if (d <= 10) return '总偏差还差 ' + d + ' 份，闻着有点焦，但灵梦应该吃得下去！' + certTxt;
  if (d <= 20) return '还差 ' + d + ' 份……响子说这锅像在煮抹布，再调调？' + certTxt;
  return '总偏差高达 ' + d + ' 份！这已经不是料理了，是炼金事故现场。' + certTxt;
}

function cookingIngredientTip(cur, tgt){
  if (cur < tgt) return { cls:'low', txt:'↑ 偏少' };
  if (cur > tgt) return { cls:'high', txt:'↓ 过多' };
  return { cls:'ok', txt:'✓ 完美' };
}

function cookingHelpHtml(){
  var cfgStage = (COOKING_CONFIG && COOKING_CONFIG.unlockEvilStage) || 12;
  var h = '';
  h += '<b style="color:#0A6B2E">夜雀食堂 · 该怎么做？</b><br>';
  h += '① <b>解锁</b>：邪恶难度历史最高击败第 ' + cfgStage + ' 关后永久开放；普通 / 邪恶双难度均可进入。' +
       '所有美食光环与食堂升级<b>全难度永久双向生效</b>，普通/邪恶轮回、挑战重置、切换难度都 100% 保留。<br>';
  h += '② <b>配比</b>：每锅随机一道招牌菜 + 6 项隐藏黄金配比（每项 0~10 整数）；用 [-] / [+] 调当前配比（初始 5/5/5/5/5/5）。' +
       '总偏差 = Σ|当前 − 目标|，美味度 = max(0, 1 − 总偏差 / 36)，总偏差为 0 即 <b>100% 发光神级料理（CP ×1.5）</b>。<br>';
  h += '③ <b>零折磨提示</b>：面板实时显示美味度与米斯蒂娅点评；买「米斯蒂娅的黄金味蕾」（80 CP）后每项食材显示 ↑偏少 / ✓完美 / ↓过多；' +
       '买「响子的自动撒料勺」（600 CP）后解锁 [一键完美配比]，开新锅自动对齐完美。<br>';
  h += '④ <b>装盘结算</b>：火候 ≥ 10% 即可点 [端上桌开吃]（按当前火候比例结算）；炖满 100% 自动高亮。' +
      '单锅 CP = floor(基础分 × (0.2 + 0.8 × 美味度) × 发光倍率 × 火候进度 × CP 倍率)，其中基础分 = 100 × (1 + 邪恶最高关 × 0.08)（12 关 = 196，25 关 = 300，50 关 = 500）。' +
       '开吃同时把等额 CP 记入<b>累计美味值</b>（只增不减，花 CP 不扣美味值）。<br>';
  h += '⑤ <b>文火慢炖</b>：默认 120 分钟 / 锅；「阿空牌核融合猛火灶」每级 −4%（满级 15 级 → 48 分钟）。<br>';
  h += '⑥ <b>自动上菜机</b>（2,500 CP）：炖满 100% 自动开吃续锅；离线期间按锅连续结算（单次最多 1,000 锅），' +
       '有自动撒料勺时每锅按 100% 发光料理结算，余数保留进当前锅，并在离线汇总里提示「夜雀食堂离线自动上菜 X 锅，获得 Y CP！」。<br>';
  h += '⑦ <b>永久光环</b>（按累计美味值，双向永久）：<br>' +
       '&nbsp;&nbsp;· <b>冒险全攻防与血量</b> ×(1 + 0.15 × 美味值<sup>0.55</sup>) × 1.15<sup>秘制大补汤底</sup>（500 → ×5.58，3,000 → ×13.26，15,000 → ×30.71，100,000 → ×85.35）<br>' +
       '&nbsp;&nbsp;· <b>主线推图攻防</b> ×1.15<sup>秘制大补汤底</sup>（每级 +15%，独立乘区）<br>' +
       '&nbsp;&nbsp;· <b>邪恶 NGU 速度</b> ×(1 + 0.08 × 美味值<sup>0.45</sup>) × 1.12<sup>灵力提神鳗鱼饭</sup>（500 → ×2.31，3,000 → ×3.94，15,000 → ×7.06，100,000 → ×15.23）<br>' +
       '&nbsp;&nbsp;· <b>四季魔尘产速 &amp; QP 获取</b> ×(1 + 0.10 × 四季鲜花拼盘)<br>';
  h += '⑧ <b>常客商店</b>：8 项 CP 升级，价格 = 初始价 × 递增倍率<sup>当前等级</sup>；回头客小费罐每级 CP 与美味值 +20%（加算）；另有邪恶奇迹「夜雀连锁分店」每级 +20%（加算）、邪恶微调「夜雀火候」独立乘区（含里程碑 ×1.25），以及能力卡黑市「黑市深夜烧烤许可证」每级 CP/美味 +30%（加算）且炖煮速度 +5%/级（时长 ÷ 1.05^等级），其余按上表。<br>';
  h += '⑨ <b>地狱卷王认证</b>：5 项邪恶挑战全部 3/3（15/15）自动激活 → 全局 EXP ×1.5 + 本食堂美味度保底 +10%（上限仍为 100%）。';
  return h;
}

function buildCookingUI(){
  var view = E('view-cooking');
  if (!view){
    var main = document.querySelector('.col-main');
    if (!main) return;
    view = document.createElement('section');
    view.className = 'view';
    view.id = 'view-cooking';
    view.hidden = true;
    /* 插在「游戏信息」前，保持页面顺序与导航大致一致 */
    var infoView = E('view-info');
    if (infoView && infoView.parentNode === main) main.insertBefore(view, infoView);
    else main.appendChild(view);
  }
  if (COOK_REFS.built) return;
  COOK_REFS.built = true;
  COOK_REFS.refs = {};
  COOK_REFS.ing = [];
  COOK_REFS.shop = {};

  var ingHtml = '';
  for (var i = 0; i < COOKING_INGREDIENTS.length && i < 6; i++){
    var ing = COOKING_INGREDIENTS[i];
    ingHtml +=
      '<div class="cook-ing" data-ing="' + i + '">' +
        '<div class="cook-ing-head">' +
          '<span class="cook-ing-name">' + escapeHtml(ing.name) + '</span>' +
          '<span class="cook-ing-flavor">' + escapeHtml(ing.flavor) + '</span>' +
          '<span class="cook-ing-badge" data-cook-badge="' + i + '" hidden></span>' +
        '</div>' +
        '<div class="cook-ing-ctl">' +
          '<button class="btn btn-mini cook-step" type="button" data-cook-dec="' + i + '" aria-label="减少' + escapeHtml(ing.name) + '">−</button>' +
          '<b class="cook-ing-val" data-cook-val="' + i + '">5</b>' +
          '<button class="btn btn-mini cook-step" type="button" data-cook-inc="' + i + '" aria-label="增加' + escapeHtml(ing.name) + '">+</button>' +
        '</div>' +
      '</div>';
  }

  var shopHtml = '';
  for (var s = 0; s < COOKING_UPGRADES.length; s++){
    var up = COOKING_UPGRADES[s];
    shopHtml +=
      '<div class="cook-shop-row" data-up="' + up.id + '">' +
        '<div class="cook-shop-main">' +
          '<div class="cook-shop-head">' +
            '<b class="cook-shop-name">' + escapeHtml(up.name) + '</b>' +
            '<span class="cook-shop-lv" data-cook-lv="' + up.id + '">Lv.0 / ' + up.max + '</span>' +
          '</div>' +
          '<div class="cook-shop-eff">' + escapeHtml(up.effect) + '</div>' +
          '<div class="cook-shop-now" data-cook-now="' + up.id + '">当前加成：—</div>' +
        '</div>' +
        '<div class="cook-shop-buy">' +
          '<span class="cook-shop-cost" data-cook-cost="' + up.id + '">— CP</span>' +
          '<button class="btn btn-mini btn-gold" type="button" data-cook-buy="' + up.id + '">购买</button>' +
        '</div>' +
      '</div>';
  }

  view.innerHTML =
    '<div class="block-title">' +
      '<span>夜雀食堂</span>' +
      '<span class="block-sum">夜雀好评点数 <b data-cook-cp>0</b> CP</span>' +
      '<button class="btn btn-mini cook-help-btn" type="button" data-cook-help-btn aria-expanded="false" aria-controls="cook-help">该怎么做?</button>' +
    '</div>' +
    '<p class="panel-sub">米斯蒂娅把移动烧烤摊支到了畜生界门口——<b>六种幻想乡食材</b>按隐藏黄金配比调好，文火慢炖，再端上桌开吃赚 CP。' +
      '累计美味值会化成<b>全难度永久双向生效</b>的饱腹光环；食堂升级与 CP 在轮回 / 切换难度 / 挑战重置中 <b>100% 保留</b>。</p>' +
    '<div class="tk-help" id="cook-help" hidden>' + cookingHelpHtml() + '</div>' +
    '<div class="ngu-note" id="cook-lock" hidden></div>' +
    '<div data-cook-body>' +
      '<div class="cook-stats mg-top">' +
        '<div class="mg-stat"><span>当前 CP</span><b data-cook-cp2>0</b></div>' +
        '<div class="mg-stat"><span>累计美味值</span><b data-cook-delicious>0</b></div>' +
        '<div class="mg-stat"><span>已品尝锅数</span><b data-cook-meals>0</b></div>' +
        '<div class="mg-stat cook-stat-aura"><span>当前永久光环</span><b data-cook-aura>—</b></div>' +
      '</div>' +
      '<div class="cook-cert" id="cook-cert" hidden>★ <b>地狱卷王认证</b>：5 项邪恶挑战全部 3/3 → 全局 EXP ×1.5 · 食堂美味度保底 +10%</div>' +

      '<div class="cook-kitchen">' +
        '<div class="cook-kitchen-head">' +
          '<div class="cook-meal-wrap">' +
            '<b class="cook-meal-name" data-cook-meal>—</b>' +
            '<span class="cook-meal-desc" data-cook-mealdesc></span>' +
          '</div>' +
          '<div class="cook-taste">' +
            '<div class="cook-taste-top"><span>米斯蒂娅试吃点评</span><b data-cook-flavor>0%</b></div>' +
            '<div class="cook-taste-comment" data-cook-comment>—</div>' +
          '</div>' +
        '</div>' +
        '<div class="cook-flavor-row">' +
          '<div class="bar cook-flavor-bar"><i data-cook-flavorfill></i></div>' +
          '<span class="cook-glow" id="cook-glow" hidden>★ 发光神级料理 ×1.5</span>' +
        '</div>' +
        '<div class="cook-grid" id="cook-grid">' + ingHtml + '</div>' +
        '<div class="cook-fire">' +
          '<div class="cook-fire-head">' +
            '<span>火候慢炖</span>' +
            '<span class="cook-fire-time" data-cook-firetime>已炖 00:00 / 总计 120:00</span>' +
            '<span class="cook-fire-reward">预计可得 <b data-cook-reward>0</b> CP</span>' +
          '</div>' +
          '<div class="bar cook-fire-bar"><i data-cook-firefill></i></div>' +
        '</div>' +
        '<div class="cook-actions">' +
          '<button class="btn cook-perfect" type="button" data-cook-perfect hidden>一键完美配比</button>' +
          '<button class="btn btn-gold cook-eat" type="button" data-cook-eat disabled>端上桌开吃</button>' +
          '<label class="chk cook-auto" id="cook-auto-wrap" hidden>' +
            '<input type="checkbox" data-cook-autocb checked> 自动上菜：<b data-cook-autostate>开</b>' +
          '</label>' +
        '</div>' +
      '</div>' +

      '<div class="block-title"><span>夜雀食堂常客商店</span><span class="block-sum">CP 升级 · 全难度永久生效</span></div>' +
      '<div class="cook-shop" id="cook-shop">' + shopHtml + '</div>' +
    '</div>';

  function q(sel){ return view.querySelector(sel); }
  var r = COOK_REFS.refs;
  r.body = q('[data-cook-body]');
  r.lock = q('#cook-lock');
  r.cp = q('[data-cook-cp]');
  r.cp2 = q('[data-cook-cp2]');
  r.delicious = q('[data-cook-delicious]');
  r.meals = q('[data-cook-meals]');
  r.aura = q('[data-cook-aura]');
  r.cert = q('#cook-cert');
  r.meal = q('[data-cook-meal]');
  r.mealDesc = q('[data-cook-mealdesc]');
  r.flavor = q('[data-cook-flavor]');
  r.comment = q('[data-cook-comment]');
  r.flavorFill = q('[data-cook-flavorfill]');
  r.glow = q('#cook-glow');
  r.fireTime = q('[data-cook-firetime]');
  r.reward = q('[data-cook-reward]');
  r.fireFill = q('[data-cook-firefill]');
  r.perfect = q('[data-cook-perfect]');
  r.eat = q('[data-cook-eat]');
  r.autoWrap = q('#cook-auto-wrap');
  r.autoCb = q('[data-cook-autocb]');
  r.autoState = q('[data-cook-autostate]');

  for (var ii = 0; ii < 6; ii++){
    COOK_REFS.ing.push({
      node: q('[data-ing="' + ii + '"]'),
      val: q('[data-cook-val="' + ii + '"]'),
      badge: q('[data-cook-badge="' + ii + '"]'),
      dec: q('[data-cook-dec="' + ii + '"]'),
      inc: q('[data-cook-inc="' + ii + '"]')
    });
  }
  for (var ss = 0; ss < COOKING_UPGRADES.length; ss++){
    var uid = COOKING_UPGRADES[ss].id;
    COOK_REFS.shop[uid] = {
      node: q('[data-up="' + uid + '"]'),
      lv: q('[data-cook-lv="' + uid + '"]'),
      now: q('[data-cook-now="' + uid + '"]'),
      cost: q('[data-cook-cost="' + uid + '"]'),
      btn: q('[data-cook-buy="' + uid + '"]')
    };
  }

  if (!COOK_REFS.bound){
    COOK_REFS.bound = true;
    function closestOf(t, sel){
      return (t && t.closest) ? t.closest(sel) : null;
    }
    view.addEventListener('click', function(ev){
      var t = ev.target;
      var el;
      if ((el = closestOf(t, '[data-cook-inc]'))){
        cookingAdjustIngredient(parseInt(el.getAttribute('data-cook-inc'), 10), 1);
        updateCookingView(); return;
      }
      if ((el = closestOf(t, '[data-cook-dec]'))){
        cookingAdjustIngredient(parseInt(el.getAttribute('data-cook-dec'), 10), -1);
        updateCookingView(); return;
      }
      if (closestOf(t, '[data-cook-eat]')){
        cookingEatNow(); updateCookingView(); return;
      }
      if (closestOf(t, '[data-cook-perfect]')){
        cookingPerfectRecipe(); updateCookingView(); return;
      }
      if ((el = closestOf(t, '[data-cook-buy]'))){
        cookingBuyUpgrade(el.getAttribute('data-cook-buy')); updateCookingView(); return;
      }
      if ((el = closestOf(t, '[data-cook-help-btn]'))){
        var box = E('cook-help');
        if (box){
          box.hidden = !box.hidden;
          el.setAttribute('aria-expanded', box.hidden ? 'false' : 'true');
        }
        return;
      }
    });
    view.addEventListener('change', function(ev){
      var cb = ev.target;
      if (cb && cb.getAttribute && cb.getAttribute('data-cook-autocb') !== null){
        var c = cookingEnsureState();
        c.autoServeEnabled = !!cb.checked;
        saveGame(true);
        updateCookingView();
      }
    });
  }
}

function updateCookingView(){
  var view = E('view-cooking');
  if (!view) return;
  if (!COOK_REFS.built) buildCookingUI();
  if (!COOK_REFS.built) return;

  var r = COOK_REFS.refs;
  var c = cookingEnsureState();
  var unlocked = (typeof cookingUnlocked === 'function') && cookingUnlocked();
  if (r.lock){
    if (!unlocked){
      var need = (COOKING_CONFIG && COOKING_CONFIG.unlockEvilStage) || 12;
      var best = intOf(gameState.evil && gameState.evil.bestStage);
      r.lock.hidden = false;
      setText(r.lock, '夜雀食堂尚未解锁：邪恶难度历史击败第 ' + need + ' 关后开放（当前邪恶最高：第 ' + best + ' 关）。');
    } else {
      r.lock.hidden = true;
    }
  }
  if (r.body) r.body.hidden = !unlocked;
  if (!unlocked) return;

  var info = getCookingFlavorInfo();
  var dur = getCookingDurationSec();
  var prog = cookingProgress();
  var elapsed = Math.max(0, numOr(c.cookElapsedSec, 0));
  var meal = cookingMealDef(c.currentMealIndex);
  var reward = getCookingMealReward(prog);
  var pct = Math.max(0, Math.min(100, Math.round(info.flavorScore * 100)));

  setText(r.cp, fmt(c.cp));
  setText(r.cp2, fmt(c.cp) + ' CP');
  setText(r.delicious, fmt(c.totalDeliciousness));
  setText(r.meals, fmt(Math.floor(numOr(c.mealsEaten, 0))) + ' 锅');
  setText(r.aura, cookingAuraSummary());
  if (r.cert) r.cert.hidden = !(typeof evilKingCertOn === 'function' && evilKingCertOn());

  setText(r.meal, meal.name);
  setText(r.mealDesc, meal.desc || '');
  setText(r.flavor, pct + '%');
  setText(r.comment, cookingFlavorComment(info));
  setWidth(r.flavorFill, pct);
  if (r.glow) r.glow.hidden = !info.isGlowing;

  var showTaste = cookingUpgradeLv('chef_taste') >= 1;
  for (var i = 0; i < COOK_REFS.ing.length; i++){
    var ref = COOK_REFS.ing[i];
    if (!ref) continue;
    var cur = Math.max(0, Math.min(10, Math.floor(numOr(c.currentRecipe[i], 5))));
    var tgt = Math.max(0, Math.min(10, Math.floor(numOr(c.targetRecipe[i], 5))));
    setText(ref.val, String(cur));
    if (ref.dec) ref.dec.disabled = (cur <= 0);
    if (ref.inc) ref.inc.disabled = (cur >= 10);
    if (ref.badge){
      if (showTaste){
        var tip = cookingIngredientTip(cur, tgt);
        ref.badge.hidden = false;
        ref.badge.className = 'cook-ing-badge ' + tip.cls;
        setText(ref.badge, tip.txt);
      } else {
        ref.badge.hidden = true;
      }
    }
  }

  setText(r.fireTime, '已炖 ' + mmss(elapsed) + ' / 总计 ' + mmss(dur));
  setText(r.reward, fmt(reward));
  setWidth(r.fireFill, prog * 100);

  var autoSeason = cookingUpgradeLv('auto_season') >= 1;
  var autoServe = cookingUpgradeLv('auto_serve') >= 1;
  if (r.perfect) r.perfect.hidden = !autoSeason;
  if (r.autoWrap) r.autoWrap.hidden = !autoServe;
  if (r.autoCb) r.autoCb.checked = (c.autoServeEnabled !== false);
  if (r.autoState) setText(r.autoState, (c.autoServeEnabled !== false) ? '开' : '关');

  if (r.eat){
    var minP = (COOKING_CONFIG && typeof COOKING_CONFIG.eatMinProgress === 'number') ? COOKING_CONFIG.eatMinProgress : 0.10;
    var canEat = prog >= minP - 1e-9;
    r.eat.disabled = !canEat;
    r.eat.classList.toggle('ready', prog >= 1 - 1e-9);
    r.eat.classList.toggle('cook-eat-early', canEat && prog < 1 - 1e-9);
    r.eat.textContent = (prog >= 1 - 1e-9) ? ('端上桌开吃（已炖满 · +' + fmt(reward) + ' CP）')
      : ('端上桌开吃（火候 ' + Math.round(prog * 100) + '% · +' + fmt(reward) + ' CP）');
  }

  for (var s = 0; s < COOKING_UPGRADES.length; s++){
    var up = COOKING_UPGRADES[s];
    var sr = COOK_REFS.shop[up.id];
    if (!sr) continue;
    var lv = cookingUpgradeLv(up.id);
    var maxed = lv >= up.max;
    var cost = cookingUpgradeCost(up.id);
    setText(sr.lv, 'Lv.' + lv + ' / ' + up.max);
    setText(sr.now, '当前加成：' + cookingUpgradeNowText(up.id, lv));
    setText(sr.cost, maxed ? '已满级' : (fmt(cost) + ' CP'));
    if (sr.btn){
      sr.btn.disabled = maxed || numOr(c.cp, 0) < cost;
      sr.btn.textContent = maxed ? '已满级' : ('购买 Lv.' + (lv + 1));
    }
    if (sr.node) sr.node.classList.toggle('maxed', maxed);
  }
}

/** 常客商店「当前总加成」文案 */
function cookingUpgradeNowText(id, lv){
  lv = Math.max(0, Math.floor(numOr(lv, 0)));
  if (id === 'chef_taste') return lv >= 1 ? '已解锁风味提示（↑偏少 / ✓完美 / ↓过多）' : '未解锁（只显示试吃点评）';
  if (id === 'auto_season') return lv >= 1 ? '已解锁一键完美配比；自动上菜按 100% 发光结算' : '未解锁';
  if (id === 'auto_serve') return lv >= 1 ? '已启用自动续锅与离线多锅结算' : '未解锁';
  if (id === 'fast_fire') return '炖煮时长 ' + mmss(getCookingDurationSec()) + ' / 锅（-' + (4 * lv) + '%）';
  if (id === 'cp_boost') return 'CP 与美味值 ×' + fmtMult(1 + 0.2 * lv);
  if (id === 'evil_atk_buff') return '主线 ×' + fmtMult(Math.pow(1.15, lv)) + ' · 冒险光环再 ×' + fmtMult(Math.pow(1.15, lv));
  if (id === 'evil_ngu_buff') return '邪恶 NGU 速度光环再 ×' + fmtMult(Math.pow(1.12, lv));
  if (id === 'card_mayo_buff') return '四季魔尘与 QP ×' + fmtMult(1 + 0.10 * lv);
  return '—';
}

/* =========================================================
   v0.26.0：能力卡黑市（Ability Card Black Market）· 虹龙洞篇
   - MC 来源：摊位挂机分红（stepMarket，在线 / 离线同一函数）+ 邪恶 30~50 首杀 + 泰坦 11 / 12 击杀。
   - 买断 / 强化 / 扩槽 / 配卡全部花 MC；轮回与切难度 100% 保留（不接 resetRunState）。
   ========================================================= */
function marketEnsure(){
  if (!gameState.market || typeof gameState.market !== 'object'){
    gameState.market = { mc:0, totalMc:0, bought:{}, levels:{}, active:{}, slots:(MARKET_CONFIG && MARKET_CONFIG.baseSlots) || 3 };
  }
  var m = gameState.market;
  if (!m.bought || typeof m.bought !== 'object') m.bought = {};
  if (!m.levels || typeof m.levels !== 'object') m.levels = {};
  if (!m.active || typeof m.active !== 'object') m.active = {};
  if (!(m.slots >= 3)) m.slots = (MARKET_CONFIG && MARKET_CONFIG.baseSlots) || 3;
  if (!isFinite(m.mc) || m.mc < 0) m.mc = 0;
  if (!isFinite(m.totalMc) || m.totalMc < 0) m.totalMc = 0;
  return m;
}

function marketMcFloor(){
  return Math.floor(Math.max(0, numOr(marketEnsure().mc, 0)));
}

/** 增加虹龙币（静默入账；调用方决定是否写战报 / toast）。返回实际入账数量 */
function marketAddCoins(amount){
  var n = Math.floor(numOr(amount, 0));
  if (!(n > 0)) return 0;
  var m = marketEnsure();
  m.mc = Math.min(NUM_MAX, Math.max(0, numOr(m.mc, 0)) + n);
  m.totalMc = Math.min(NUM_MAX, Math.max(0, numOr(m.totalMc, 0)) + n);
  return n;
}

/** 花费虹龙币：余额（向下取整）不足返回 false 且不扣款 */
function marketSpend(cost){
  var c = Math.floor(numOr(cost, 0));
  if (!(c > 0)) return true;
  var m = marketEnsure();
  if (Math.floor(m.mc) < c) return false;
  m.mc = Math.max(0, m.mc - c);
  return true;
}

function marketActiveCount(){
  var m = marketEnsure();
  var n = 0;
  for (var i = 0; i < MARKET_CARDS.length; i++) if (m.active[MARKET_CARDS[i].id]) n++;
  return n;
}

/** 买断价（Lv.1） */
function marketCardBuyCost(id){
  var def = marketCardDef(id);
  return def ? def.buyCost : 0;
}

/** 从当前等级升到下一级的成本：floor(buyCost × 1.65^当前等级)；未买断 / 已满级返回 0 */
function marketUpgradeCost(id){
  var def = marketCardDef(id);
  if (!def) return 0;
  var lv = marketCardLv(id);
  var maxLv = (MARKET_CONFIG && MARKET_CONFIG.maxLevel) || 10;
  if (lv < 1 || lv >= maxLv) return 0;
  var growth = (MARKET_CONFIG && MARKET_CONFIG.upgradeGrowth) || 1.65;
  return Math.floor(def.buyCost * Math.pow(growth, lv));
}

/** 下一卡槽（4 或 5）的价格；已满 5 槽返回 0 */
function marketNextSlotCost(){
  var m = marketEnsure();
  var maxSlots = (MARKET_CONFIG && MARKET_CONFIG.maxSlots) || 5;
  if (m.slots >= maxSlots) return 0;
  var next = m.slots + 1;
  var costs = (MARKET_CONFIG && MARKET_CONFIG.slotCosts) || { 4:800, 5:3500 };
  return costs[next] || 0;
}

/** 摊位挂机分红：每 tick / 每离线步长调用一次；未解锁不产 */
function stepMarket(dt){
  if (!(dt > 0) || !isFinite(dt)) return;
  if (typeof marketUnlocked === 'function' && !marketUnlocked()) return;
  var rate = marketMcPerMin();
  if (!(rate > 0) || !isFinite(rate)) return;
  var gain = rate * dt / 60;
  if (!(gain > 0) || !isFinite(gain)) return;
  var m = marketEnsure();
  m.mc = Math.min(NUM_MAX, Math.max(0, numOr(m.mc, 0)) + gain);
  m.totalMc = Math.min(NUM_MAX, Math.max(0, numOr(m.totalMc, 0)) + gain);
}

function marketBuyCard(id){
  var def = marketCardDef(id);
  if (!def) return false;
  if (typeof marketUnlocked === 'function' && !marketUnlocked()){ toast('能力卡黑市尚未解锁（邪恶第 30 关后开放）'); return false; }
  var m = marketEnsure();
  if (marketCardLv(id) > 0 || m.bought[id] === true){ toast('「' + def.name + '」已经买断过了'); return false; }
  var cost = def.buyCost;
  if (marketMcFloor() < cost){ toast('虹龙币不足：买断「' + def.name + '」需要 ' + fmt(cost) + ' MC（当前 ' + fmt(marketMcFloor()) + '）'); return false; }
  if (!marketSpend(cost)) return false;
  m.levels[id] = 1;
  m.bought[id] = true;
  m.active[id] = false;
  pushLog('能力卡黑市：买断「' + def.name + '」Lv.1（-' + fmt(cost) + ' MC；图鉴收藏被动 +' + ((MARKET_CONFIG && MARKET_CONFIG.collectionPctPerCard) || 10) + '% 全攻防）', 'good');
  toast('已买断「' + def.name + '」Lv.1！收藏被动 +10% 全攻防');
  if (typeof updateUI === 'function') updateUI();
  return true;
}

function marketUpgradeCard(id){
  var def = marketCardDef(id);
  if (!def) return false;
  var lv = marketCardLv(id);
  var maxLv = (MARKET_CONFIG && MARKET_CONFIG.maxLevel) || 10;
  if (lv < 1){ toast('先买断「' + def.name + '」才能强化'); return false; }
  if (lv >= maxLv){ toast('「' + def.name + '」已经满级 Lv.' + maxLv); return false; }
  var cost = marketUpgradeCost(id);
  if (marketMcFloor() < cost){ toast('虹龙币不足：强化「' + def.name + '」到 Lv.' + (lv + 1) + ' 需要 ' + fmt(cost) + ' MC（当前 ' + fmt(marketMcFloor()) + '）'); return false; }
  if (!marketSpend(cost)) return false;
  var m = marketEnsure();
  m.levels[id] = lv + 1;
  m.bought[id] = true;
  pushLog('能力卡黑市：「' + def.name + '」强化到 Lv.' + (lv + 1) + '（-' + fmt(cost) + ' MC）', 'good');
  toast('「' + def.name + '」→ Lv.' + (lv + 1));
  if (typeof updateUI === 'function') updateUI();
  return true;
}

function marketExpandSlot(){
  var m = marketEnsure();
  var maxSlots = (MARKET_CONFIG && MARKET_CONFIG.maxSlots) || 5;
  if (m.slots >= maxSlots){ toast('卡槽已扩到上限 ' + maxSlots + ' 个'); return false; }
  var next = m.slots + 1;
  var cost = marketNextSlotCost();
  if (marketMcFloor() < cost){ toast('虹龙币不足：扩第 ' + next + ' 个卡槽需要 ' + fmt(cost) + ' MC（当前 ' + fmt(marketMcFloor()) + '）'); return false; }
  if (!marketSpend(cost)) return false;
  m.slots = next;
  pushLog('能力卡黑市：卡槽扩至 ' + next + ' 个（-' + fmt(cost) + ' MC）', 'good');
  toast('卡槽已扩至 ' + next + ' 个！');
  if (typeof updateUI === 'function') updateUI();
  return true;
}

function marketToggleCard(id){
  var def = marketCardDef(id);
  if (!def) return false;
  var m = marketEnsure();
  if (marketCardLv(id) < 1){ toast('先买断「' + def.name + '」才能装备'); return false; }
  if (m.active[id] === true){
    m.active[id] = false;
    if (typeof updateUI === 'function') updateUI();
    return true;
  }
  if (marketActiveCount() >= m.slots){
    toast('卡槽已满（' + m.slots + ' 个）：先卸下一张，或花 MC 扩第 ' + (m.slots + 1) + ' 个卡槽');
    return false;
  }
  m.active[id] = true;
  if (typeof updateUI === 'function') updateUI();
  return true;
}

function marketUnequipAll(){
  var m = marketEnsure();
  var n = 0;
  for (var i = 0; i < MARKET_CARDS.length; i++){
    var id = MARKET_CARDS[i].id;
    if (m.active[id]){ m.active[id] = false; n++; }
  }
  if (n > 0) toast('已卸下全部 ' + n + ' 张能力卡');
  if (typeof updateUI === 'function') updateUI();
  return n;
}

/* ---------- 能力卡黑市界面 ---------- */
var MARKET_REFS = { built:false, cards:{}, bound:false };

function buildMarketUI(){
  var host = E('market-cards');
  if (!host) return;
  if (MARKET_REFS.built && host.children.length) return;
  host.innerHTML = '';
  MARKET_REFS = { built:true, cards:{}, bound:MARKET_REFS.bound };

  for (var i = 0; i < MARKET_CARDS.length; i++){
    (function(def){
      var node = document.createElement('div');
      node.className = 'mc-card';
      node.dataset.mc = def.id;
      node.innerHTML =
        '<div class="mc-head">' +
          '<span class="mc-tag">' + def.tag + '</span>' +
          '<b class="mc-name">' + def.name + '</b>' +
          '<span class="mc-char">' + def.char + '</span>' +
        '</div>' +
        '<div class="mc-desc">' + def.desc + '</div>' +
        '<div class="mc-flavor">「' + def.flavor + '」</div>' +
        '<div class="mc-meta"><span data-f="lv">未买断</span><span data-f="state">未装备</span></div>' +
        '<div class="mc-foot">' +
          '<span data-f="cost">—</span>' +
          '<span class="mc-acts">' +
            '<button class="btn btn-mini" data-mc-act="buy">买断</button>' +
            '<button class="btn btn-mini" data-mc-act="up">强化</button>' +
            '<button class="btn btn-mini" data-mc-act="toggle">装备</button>' +
          '</span>' +
        '</div>';
      host.appendChild(node);
      MARKET_REFS.cards[def.id] = {
        node: node,
        lv: node.querySelector('[data-f="lv"]'),
        state: node.querySelector('[data-f="state"]'),
        cost: node.querySelector('[data-f="cost"]'),
        buy: node.querySelector('[data-mc-act="buy"]'),
        up: node.querySelector('[data-mc-act="up"]'),
        toggle: node.querySelector('[data-mc-act="toggle"]')
      };
    })(MARKET_CARDS[i]);
  }

  if (!MARKET_REFS.bound){
    MARKET_REFS.bound = true;
    host.addEventListener('click', function(ev){
      var btn = ev.target.closest('button[data-mc-act]');
      if (!btn) return;
      var card = btn.closest('[data-mc]');
      if (!card) return;
      var id = card.dataset.mc;
      var act = btn.dataset.mcAct;
      if (act === 'buy') marketBuyCard(id);
      else if (act === 'up') marketUpgradeCard(id);
      else if (act === 'toggle') marketToggleCard(id);
    });
    var b4 = E('btn-market-slot4');
    if (b4) b4.addEventListener('click', function(){ marketExpandSlot(); });
    var b5 = E('btn-market-slot5');
    if (b5) b5.addEventListener('click', function(){ marketExpandSlot(); });
    var un = E('btn-market-unequip');
    if (un) un.addEventListener('click', function(){ marketUnequipAll(); });
  }
}

function updateMarketView(){
  if (!E('view-market')) return;
  if (!MARKET_REFS.built || !E('market-cards') || !E('market-cards').children.length) buildMarketUI();
  var m = marketEnsure();
  var unlocked = (typeof marketUnlocked === 'function') ? marketUnlocked() : false;
  var lockEl = E('market-lock'), mainEl = E('market-main');
  if (lockEl){
    lockEl.hidden = unlocked;
    if (!unlocked) setText(lockEl, '能力卡黑市尚未解锁：需要邪恶难度历史最高击败第 ' + ((MARKET_CONFIG && MARKET_CONFIG.unlockEvilStage) || 30) + ' 关（当前最高：第 ' + marketBestEvilStage() + ' 关）。');
  }
  if (mainEl) mainEl.hidden = !unlocked;

  var mc = marketMcFloor();
  var rate = marketMcPerMin();
  var bought = marketBoughtCount();
  var maxLv = (MARKET_CONFIG && MARKET_CONFIG.maxLevel) || 10;
  var total = MARKET_CARDS.length;
  var actN = marketActiveCount();
  setText(E('market-sum'), '虹龙币 ' + fmt(mc) + ' MC · 已买断 ' + bought + ' / ' + total);
  setText(E('market-mc'), fmt(mc) + ' MC');
  setText(E('market-rate'), fmt(rate) + ' MC / 分钟（基础 ' + marketMcBasePerMin() + '）');
  setText(E('market-collect'), bought + ' / ' + total + ' · 全攻防 ×' + fmtMult(marketCollectionMul()));
  setText(E('market-slots'), actN + ' / ' + m.slots);

  /* 已装备摘要 */
  var names = [];
  for (var i = 0; i < MARKET_CARDS.length; i++){
    var d0 = MARKET_CARDS[i];
    if (m.active[d0.id]) names.push(d0.name);
  }
  var actEl = E('market-active');
  if (actEl){
    actEl.innerHTML = '';
    for (var s = 0; s < m.slots; s++){
      var chip = document.createElement('span');
      chip.className = 'mc-slot' + (names[s] ? ' on' : '');
      chip.textContent = names[s] ? ('槽' + (s + 1) + ' · ' + names[s]) : ('槽' + (s + 1) + ' · 空');
      actEl.appendChild(chip);
    }
  }

  /* 扩槽按钮：只显示下一档 */
  var b4 = E('btn-market-slot4'), b5 = E('btn-market-slot5');
  var nextCost = marketNextSlotCost();
  if (b4){
    b4.hidden = (m.slots >= 4);
    b4.disabled = (m.slots >= 4) || (mc < 800);
  }
  if (b5){
    b5.hidden = (m.slots >= 5) || (m.slots < 4);
    b5.disabled = (m.slots >= 5) || (m.slots < 4) || (mc < 3500);
  }
  var unBtn = E('btn-market-unequip');
  if (unBtn) unBtn.disabled = actN < 1;

  var hint = E('market-hint');
  if (hint){
    var nextBase = '';
    var best = marketBestEvilStage();
    if (best < 50) nextBase = '；下一关（邪恶第 ' + (Math.max(30, best + 1)) + ' 关）首杀 +' + (50 + (Math.max(30, best + 1) - 30) * 5) + ' MC';
    setText(hint, '摊位分红随邪恶最高关提升（30 关 1 / 分钟 → 50 关 9 / 分钟），受装备、能力卡与 evil_misc2 套装加成；下一档卡槽：' +
      (nextCost > 0 ? (fmt(nextCost) + ' MC（第 ' + (m.slots + 1) + ' 槽）') : '已满 5 槽') + nextBase + '。');
  }

  for (var j = 0; j < MARKET_CARDS.length; j++){
    var def = MARKET_CARDS[j];
    var ref = MARKET_REFS.cards[def.id];
    if (!ref) continue;
    var lv = marketCardLv(def.id);
    var owned = lv > 0 || m.bought[def.id] === true;
    var active = owned && m.active[def.id] === true;
    var maxed = lv >= maxLv;
    ref.node.classList.toggle('owned', owned);
    ref.node.classList.toggle('active', active);
    ref.node.classList.toggle('maxed', maxed);
    setText(ref.lv, owned ? ('Lv.' + lv + ' / ' + maxLv) : '未买断');
    setText(ref.state, !owned ? '未买断' : (active ? '已装备 · 生效中' : '已买断 · 未装备'));
    ref.state.className = 'mc-state' + (active ? ' on' : '');
    if (!owned){
      setText(ref.cost, '买断价 ' + fmt(def.buyCost) + ' MC');
      ref.buy.hidden = false;
      ref.buy.textContent = '买断 ' + fmt(def.buyCost) + ' MC';
      ref.buy.disabled = mc < def.buyCost;
      ref.up.hidden = true;
      ref.toggle.hidden = true;
    } else {
      setText(ref.cost, maxed ? 'Lv.' + maxLv + ' 已满级' : ('强化到 Lv.' + (lv + 1) + '：' + fmt(marketUpgradeCost(def.id)) + ' MC'));
      ref.buy.hidden = true;
      ref.up.hidden = false;
      ref.up.textContent = maxed ? '已满级' : ('强化 Lv.' + (lv + 1));
      ref.up.disabled = maxed || mc < marketUpgradeCost(def.id);
      ref.toggle.hidden = false;
      ref.toggle.textContent = active ? '卸下' : '装备';
      ref.toggle.disabled = !active && actN >= m.slots;
      ref.toggle.classList.toggle('on', active);
    }
  }
}
