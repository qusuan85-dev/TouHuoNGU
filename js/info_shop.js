/* =========================================================
   js/info_shop.js —— 经验商店 / 圈钱小店(AP) / 成就统计 / 新手引导 / 游戏信息枢纽
   ========================================================= */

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

/* ---------- 经验商店界面 ---------- */
var SHOP_REFS = {};

function shopItemById(id){
  for (var i = 0; i < SHOP_ITEMS.length; i++) if (SHOP_ITEMS[i].id === id) return SHOP_ITEMS[i];
  return null;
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

/** 顶部倍率 → 「本次想买几次」；MAX 返回 Infinity，交给剩余次数 / 财力去裁 */
function shopWantCount(item){
  /* 一次性解锁项（标了 single 或限购 1 次）固定买 1 次，不受倍率影响 */
  if (item && (item.single === true || item.maxBought === 1)) return 1;
  if (shopMultMode === 'max') return Infinity;
  if (shopMultMode === 'custom') return Math.max(1, (gameState.ui.shopQty | 0) || 1);
  return Math.max(1, shopMultMode | 0);
}

/** 在 cap 次以内、按阶梯价算「EXP 最多够买几次」（也受剩余限购封顶） */
function shopAffordCount(item, cap){
  var exp = gameState.exp.current;
  var left = shopRemaining(item);
  var limit = Math.min(isFinite(cap) ? cap : SHOP_BATCH_LIMIT, left, SHOP_BATCH_LIMIT, shopRoomOf(item));
  if (!(limit > 0)) return 0;
  var n = 0;
  while (n < limit){
    var c = shopUnitCost(item, n);
    if (c > exp) break;
    exp -= c;
    n++;
  }
  return n;
}

/**
 * 预览与购买共用的唯一算路（v0.20.3）：
 * { want 本次倍率, n 真正会买几次, cost 总价, gain 总增量, left 剩余限购,
 *   short 被 EXP 截断, capped 被限购截断, pair 同步购买对象 }
 * 卡片上写的就是这里算的，点下去也走这里，两边不可能对不上。
 */
function shopPlan(item){
  var left = shopRemaining(item);
  var want = shopWantCount(item);
  var partner = shopSyncPartner(item);
  var room = shopRoomOf(item);
  var wantCap = (want === Infinity) ? SHOP_BATCH_LIMIT : want;

  var n = Math.min(want, left, SHOP_BATCH_LIMIT, room);
  if (!isFinite(n)) n = Math.min(left, SHOP_BATCH_LIMIT, room);
  n = Math.max(0, Math.floor(n));
  var target = Math.min(wantCap, left, room);   // 不受 EXP 限制时的目标可购次数

  var afford, cost;
  if (partner){
    var partnerLeft = shopRemaining(partner);
    var partnerRoom = shopRoomOf(partner);
    n = Math.max(0, Math.floor(Math.min(n, partnerLeft, partnerRoom)));
    target = Math.min(target, partnerLeft, partnerRoom);
    afford = shopPairCount(item, partner, n);
    if (n > afford) n = afford;
    cost = (n > 0) ? (shopTotalCost(item, n) + shopTotalCost(partner, n)) : 0;
  } else {
    afford = shopAffordCount(item, n);
    if (n > afford) n = afford;
    cost = (n > 0) ? shopTotalCost(item, n) : 0;
  }

  var short = afford < target;
  return {
    want: want,
    n: n,
    cost: cost,
    gain: item.unit * n,
    left: left,
    room: room,
    short: short && n > 0,
    capped: want !== Infinity && n < want && !short,
    pair: partner ? partner.name : ''
  };
}

/** 买不了时的原因：'maxed' 限购已满 / 'cap' 属性已达存档上限 / '' 其他（EXP 不足等） */
function shopCapBlocked(item, partner){
  if (shopRemaining(item) <= 0 || (partner && shopRemaining(partner) <= 0)) return 'maxed';
  if (shopRoomOf(item) <= 0 || (partner && shopRoomOf(partner) <= 0)) return 'cap';
  return '';
}

/** 保留旧调用点：一次「购买」实际会买几次 */
function shopEffectiveCount(item){
  return shopPlan(item).n;
}

/** 「买到上限」按钮用：不看倍率，直接把 EXP 与限购都榨干（成对购买时两边一起算） */
function shopMaxBuyCount(item){
  var partner = shopSyncPartner(item);
  if (partner) return shopPairCount(item, partner, SHOP_BATCH_LIMIT);
  return shopAffordCount(item, Infinity);
}

/** 单位名：'上限 / 次' → '上限' */
function shopUnitName(item){
  return String(item.unitLabel || '').replace(/\s*\/\s*次$/, '');
}

/** 分类中文名与配色键 */
var SHOP_GROUP_META = {
  energy:  { name: '灵力', cls: 'shop-g-energy' },
  magic:   { name: '魔力', cls: 'shop-g-magic' },
  faith:   { name: '信仰', cls: 'shop-g-faith' },
  adv:     { name: '冒险', cls: 'shop-g-adv' },
  sys:     { name: '系统', cls: 'shop-g-sys' },
  misc:    { name: '背包', cls: 'shop-g-misc' },
  special: { name: '特殊', cls: 'shop-g-special' }
};

/** 成对购买时最多能买几对（两边同时扣 EXP） */
function shopPairCount(a, b, want){
  var exp = gameState.exp.current;
  var limit = Math.min(shopRemaining(a), shopRemaining(b), want, 1000, shopRoomOf(a), shopRoomOf(b));
  if (!(limit > 0)) return 0;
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
  shopClampField(item);
  gameState.expShop.purchased[item.id] = shopBought(item.id) + count;
  return cost;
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
    card.hidden = shopSyncTabOf(id) !== cur || (id === 'diggerSlot' && !diggersUnlocked());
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
    var meta = SHOP_GROUP_META[item.group] || SHOP_GROUP_META.misc;
    var card = document.createElement('div');
    card.className = 'card shop-card ' + meta.cls;
    card.dataset.id = item.id;

    card.innerHTML =
      '<h2 class="card-title">' + item.name + '<span class="shop-grp">' + meta.name + '</span></h2>' +
      '<div class="shop-desc" data-f="desc" hidden></div>' +
      '<div class="shop-val"><span class="num" data-f="val">0</span>' +
        '<span class="shop-unit">' + item.unitLabel + '</span></div>' +
      '<div class="kv"><span>已购买</span><b data-f="bought">0 次</b></div>' +
      '<div class="shop-preview">' +
        '<span>单价 <b data-f="unit">—</b></span>' +
        '<span class="shop-plan" data-f="plan">—</span>' +
        '<span class="shop-note" data-f="note">—</span>' +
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
      plan: card.querySelector('[data-f="plan"]'),
      note: card.querySelector('[data-f="note"]'),
      next: card.querySelector('[data-f="next"]'),
      desc: card.querySelector('[data-f="desc"]'),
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

    /* 按钮上的数字与这里算的必须是同一份：都走 shopPlan / shopMaxBuyCount */
    var count = (btn.dataset.buy === 'max') ? shopMaxBuyCount(item) : shopPlan(item).n;

    var partner = shopSyncPartner(item);
    if (partner){
      if (count < 1){
        var whyP = shopCapBlocked(item, partner);
        toast(whyP === 'maxed' ? '已经买满了'
          : whyP === 'cap' ? '对应属性已达存档上限'
          : 'EXP 不足，一次也买不了');
        return;
      }
      buyShopPair(item, partner, count);
      return;
    }

    if (count < 1){
      var why = shopCapBlocked(item, null);
      toast(why === 'maxed' ? '已经买满了'
        : why === 'cap' ? '对应属性已达存档上限'
        : (shopMultMode === 'max' ? 'EXP 不足，一次也买不了' : 'EXP 不足'));
      return;
    }
    buyShop(item.id, count);
  });

  markShopTabs();
}

var SHOP_RATIO_IDS = {
  energy:['cap','power','bars'], magic:['mcap','mpower','mbars'], faith:['fcap','fpower','fbars']
};
var ratioControls;

// 只针对九个固定单价商品。预算中间值用整数计算，存档仍只写普通数字。
function shopRatioPlan(tab, percent){
  var weights = gameState.ui.shopRatios[tab];
  var exp = gameState.exp.current;
  if (!weights || !SHOP_RATIO_IDS[tab] || (tab === 'magic' && !magicUnlocked()) ||
      (tab === 'faith' && !faithUnlocked()) || ![25,50,100].includes(percent))
    return {error:'资源尚未解锁'};
  var sum = weights[0] + weights[1] + weights[2];
  if (!sum) return {error:'至少一项权重需大于 0'};
  if (!Number.isFinite(exp) || exp < 0) return {error:'EXP 余额异常'};
  var balance = BigInt(Math.floor(exp));
  var budget = balance * BigInt(percent) / 100n;
  var spent = 0, rows = [];
  for (var i = 0; i < 3; i++){
    var item = shopItemById(SHOP_RATIO_IDS[tab][i]);
    if (!item || !stageRequirementMet(item) || item.costOf || !Number.isSafeInteger(item.cost) || item.cost <= 0)
      return {error:'商品暂不可购买'};
    var share = budget * BigInt(weights[i]) / BigInt(sum);
    var room = shopRoomOf(item);
    var count = Math.max(0, Math.min(Number(share / BigInt(item.cost)), room,
      shopRemaining(item), Number.MAX_SAFE_INTEGER - shopBought(item.id)));
    var gain = Number((count * item.unit).toFixed(2));
    rows.push({id:item.id, field:['cap','power','bars'][i], count:count, gain:gain});
    spent += count * item.cost;
  }
  if (!spent) return {error:'EXP 不足或所选属性已满'};
  if (!Number.isSafeInteger(spent) || spent > exp || balance - BigInt(Math.floor(exp - spent)) !== BigInt(spent))
    return {error:'余额过大，无法精确扣费'};
  return {spent:spent, rows:rows};
}

function buyShopRatio(percent){
  var tab = gameState.ui.shopTab;
  var plan = shopRatioPlan(tab, percent);
  if (plan.error) return;
  /* 实际扣款前复核：每项都不得越过属性剩余空间（防止极端浮点边界多买一次） */
  for (var vri = 0; vri < plan.rows.length; vri++){
    var vrow = plan.rows[vri];
    var vitem = shopItemById(vrow.id);
    if (!vitem || vrow.count > shopRoomOf(vitem)) return;
  }
  gameState.exp.current -= plan.spent;
  gameState.stats.totalExpSpent = (gameState.stats.totalExpSpent || 0) + plan.spent;
  plan.rows.forEach(function(row){
    if (!row.count) return;
    var resource = gameState[tab];
    var next = resource[row.field] + row.gain;
    resource[row.field] = row.field === 'power' ? Number(next.toFixed(10)) : next;
    shopClampField(shopItemById(row.id));
    gameState.expShop.purchased[row.id] = shopBought(row.id) + row.count;
  });
  invSigCache = invShellSig = '';
  refreshIdle();
  if (tab === 'magic') refreshMagicIdle();
  if (tab === 'faith') refreshFaithIdle();
  updateUI();
  saveGame(true);
  toast('按比例购买完成，消耗 ' + plan.spent.toLocaleString() + ' EXP');
}

function bindShopRatio(){
  var panel = E('shop-ratio-buy');
  ratioControls = {panel:panel, inputs:panel.querySelectorAll('[data-ratio-weight]'),
    buttons:panel.querySelectorAll('[data-ratio-buy]')};
  ratioControls.inputs.forEach(function(input, i){
    input.addEventListener('input', function(){
      var weights = gameState.ui.shopRatios[gameState.ui.shopTab];
      if (!weights) return;
      weights[i] = clampInt(numOr(input.valueAsNumber, 0), 0, 999);
      if (input.value !== '') input.value = weights[i];
      updateShopRatio();
    });
    input.addEventListener('blur', function(){
      var weights = gameState.ui.shopRatios[gameState.ui.shopTab];
      if (weights) input.value = weights[i];
      saveGame(true);
    });
  });
  ratioControls.buttons.forEach(function(button){
    button.addEventListener('click', function(){ buyShopRatio(Number(button.dataset.ratioBuy)); });
  });
}

function updateShopRatio(){
  var ui = ratioControls;
  if (!ui) return;
  var tab = gameState.ui.shopTab, weights = gameState.ui.shopRatios[tab];
  ui.panel.hidden = !weights;
  if (!weights) return;
  var r = gameState[tab];
  var key = [tab,weights,gameState.exp.current,r.cap,r.power,r.bars].join('|');
  if (key === ui.key) return;
  ui.key = key;
  ui.inputs.forEach(function(input, i){
    if (document.activeElement !== input) input.value = weights[i];
  });
  ui.buttons.forEach(function(button){
    var percent = Number(button.dataset.ratioBuy);
    var plan = shopRatioPlan(tab, percent);
    button.disabled = !!plan.error;
    button.title = plan.error || '预计消耗 ' + plan.spent.toLocaleString() + ' EXP';
    if (percent !== 100) return;
    var details = plan.error || button.title + ' → ' + plan.rows.map(function(row, i){
      return ['上限','效率','恢复'][i] + ' +' + (i === 1 ? row.gain.toFixed(2) : row.gain.toLocaleString()) +
        '（' + row.count.toLocaleString() + '次）';
    }).join(' · ');
    setText(E('shop-ratio-preview'), '全部投入预览：' + details);
  });
}

function updateShopView(){
  var exp = gameState.exp.current;
  setText(E('shop-exp'), fmt(exp));

  var sAdvBox = E('shop-sync-adv');
  if (sAdvBox && sAdvBox.checked !== !!gameState.ui.shopSyncAdv) sAdvBox.checked = !!gameState.ui.shopSyncAdv;
  var sAtkBox = E('shop-sync-atkdef');
  if (sAtkBox && sAtkBox.checked !== !!gameState.ui.shopSyncAtkDef) sAtkBox.checked = !!gameState.ui.shopSyncAtkDef;

  markShopTabs();
  updateShopRatio();

  SHOP_ITEMS.forEach(function(item){
    var refs = SHOP_REFS[item.id];
    if (!refs) return;

    /* 每级效果说明（v0.20.5 新商品都有）——未解锁时也照常显示，方便提前规划 */
    if (refs.desc){
      var hasDesc = !!item.desc;
      if (refs.desc.hidden === hasDesc) refs.desc.hidden = !hasDesc;
      if (hasDesc) setText(refs.desc, item.desc);
    }

    /* 需要解锁关数的商品：未达成时整卡灰掉 */
    if (!stageRequirementMet(item)){
      setText(refs.val, '未解锁');
      setText(refs.bought, '击败第 ' + item.unlockStage + ' 关后开放 · ' + stageChapterName(stageChapter(item.unlockStage)));
      setText(refs.unit, '—');
      setText(refs.plan, '—');
      setText(refs.note, '—');
      setText(refs.next, '—');
      if (refs.b1){ refs.b1.disabled = true; setText(refs.b1, '未解锁'); }
      if (refs.bMax) refs.bMax.disabled = true;
      return;
    }

    var cur = item.get();
    var bought = shopBought(item.id);
    var plan = shopPlan(item);
    var unitCost = plan.left > 0 ? shopUnitCost(item) : 0;
    var unitName = shopUnitName(item);
    var maxCount = shopMaxBuyCount(item);
    var capBlocked = plan.left > 0 && plan.room !== undefined && plan.room <= 0;

    setText(refs.val, item.fmt(cur));
    setText(refs.bought, item.maxBought ? (bought + ' / ' + item.maxBought + ' 次') : (bought + ' 次'));
    setText(refs.unit, plan.left > 0 ? (fmt(unitCost) + ' EXP') : '—');

    /* 本次：倍数 / 总价 / 总增量 —— 与点击结算同一份 shopPlan */
    if (plan.left <= 0){
      setText(refs.plan, '已买满');
    } else if (plan.n <= 0){
      setText(refs.plan, '本次 0 次 · 单价 ' + fmt(unitCost) + ' EXP');
    } else {
      setText(refs.plan, '本次 ×' + plan.n + ' · 扣 ' + fmt(plan.cost) + ' EXP · +' +
                         item.fmt(plan.gain) + ' ' + unitName +
                         (plan.pair ? '（含「' + plan.pair + '」）' : ''));
    }

    setText(refs.note, plan.left <= 0 ? '已达上限'
      : capBlocked ? '属性已达存档上限'
      : plan.n <= 0 ? 'EXP 不足 1 次'
      : plan.short ? ('EXP 只够 ' + plan.n + ' 次，点一次就买这些')
      : plan.capped ? ((plan.room !== undefined && plan.room < plan.left) ? ('属性剩余空间最多再买 ' + plan.room + ' 次') : ('受限购限制（还能买 ' + plan.left + ' 次）'))
      : plan.want === Infinity ? ('MAX：按当前 EXP 买 ' + plan.n + ' 次')
      : '');

    setText(refs.next, (plan.left > 0 && plan.n > 0)
      ? (item.fmt(cur + plan.gain) + ' ' + unitName) : '—');

    if (refs.b1){
      refs.b1.disabled = plan.n < 1;
      /* 走 setText 才能吃到 __v 守卫：这里每 tick 都会执行一次 */
      setText(refs.b1, plan.n > 0 ? ('购买 ×' + plan.n) : (plan.left <= 0 ? '已买满' : (capBlocked ? '属性已达上限' : 'EXP 不足')));
    }
    if (refs.bMax) refs.bMax.disabled = (maxCount < 1 || !item.maxBought || plan.left <= 0);
  });
}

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
  /* v0.23.0：邪恶难度全域红利 AP ×1.5（evilMul 定义在 js/formulas.js，普通难度恒为 1） */
  var m = (typeof evilMul === 'function') ? evilMul('ap') : 1;
  /* v0.25.0：邪恶奇迹「三币大丰收」每级全局 AP +10%（全难度永久；与邪恶难度 ×1.5 相乘） */
  if (typeof evilWishApMul === 'function'){
    var ewM = evilWishApMul();
    if (isFinite(ewM) && ewM > 0) m *= ewM;
  }
  if (isFinite(m) && m > 1) n = Math.floor(n * m);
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

/** 背包容量上限：经验商店两条线 + 里程碑 共 108，隙间口袋再 +8（全解锁 116） */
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

/* ---------- 购买永久特权 ---------- */
function buyPerk(id){
  var def = perkDef(id);
  if (!def || !stageRequirementMet(def)) return;

  var bought = selloutBought(id);
  if (bought >= def.limit){
    toast('「' + def.name + '」已经买满了');
    return;
  }
  if (apNow() < def.cost){
    toast('AP 不足（需要 ' + def.cost + '）');
    return;
  }

  /* 红色之心要占背包格：有空位就正常领；没空位但有溢出区就先暂存（v0.18.0） */
  if (id === 'heart'){
    var free = -1;
    for (var i = 0; i < bagSize(); i++){
      if (!gameState.inventory.bag[i]){ free = i; break; }
    }
    if (free < 0 && overflowList().length >= OVERFLOW_MAX){
      toast('背包与溢出暂存区都满了，先腾一格再来领心脏');
      return;
    }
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

/** 商品归到哪个分类（老数据没有 group 的统一落到「消耗品与整活」） */
function selloutGroupOf(def){
  return (def && def.group) ? def.group : 'misc';
}

/** 分类表兜底：data/core.js 没加载到也还能渲染 */
function selloutGroups(){
  if (typeof SELLOUT_GROUPS !== 'undefined' && SELLOUT_GROUPS && SELLOUT_GROUPS.length) return SELLOUT_GROUPS;
  return [{ id:'qol', name:'便捷功能', sub:'', cls:'' }];
}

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

/* ---------- 高价商品确认（v0.20.3：防手机端误触） ---------- */
var AP_CONFIRM_COST = 200;
var pendingPerk = null;

function apNeedConfirm(def){
  if (!def) return false;
  if (def.cost >= AP_CONFIRM_COST) return true;
  if (selloutGroupOf(def) === 'misc') return true;   // 一次性道具类一律确认
  return false;
}

function requestBuyPerk(id){
  var def = perkDef(id);
  if (!def || !stageRequirementMet(def)) return;

  var bought = selloutBought(id);
  if (bought >= def.limit){ toast('「' + def.name + '」已经买满了'); return; }
  if (apNow() < def.cost){ toast('AP 不足（需要 ' + def.cost + '）'); return; }

  if (!apNeedConfirm(def)){ buyPerk(id); return; }

  pendingPerk = id;
  var body = E('ap-confirm-body');
  if (body){
    body.innerHTML =
      '<div class="off-row"><span>商品</span><b>' + def.name + '</b></div>' +
      '<div class="off-row"><span>花费</span><b>' + def.cost + ' AP</b></div>' +
      '<div class="off-row"><span>购买后剩余</span><b>' + (apNow() - def.cost) + ' AP</b></div>' +
      '<div class="off-note">' + def.desc + '</div>';
  }
  var mask = E('ap-confirm');
  if (mask){ mask.hidden = false; }
  else { pendingPerk = null; buyPerk(id); }   // 理论上不会走到：弹窗缺失就直接买
}

function confirmPerkPurchase(){
  var id = pendingPerk;
  pendingPerk = null;
  var mask = E('ap-confirm');
  if (mask) mask.hidden = true;
  if (id) buyPerk(id);
}

function cancelPerkPurchase(){
  pendingPerk = null;
  var mask = E('ap-confirm');
  if (mask) mask.hidden = true;
}

function buildSelloutUI(){
  var host = E('sellout-grid');
  if (!host) return;
  host.innerHTML = '';
  SELLOUT_REFS = {};

  var groups = selloutGroups();
  groups.forEach(function(g){
    var items = [];
    for (var i = 0; i < SELLOUT_PERKS.length; i++){
      if (selloutGroupOf(SELLOUT_PERKS[i]) === g.id) items.push(SELLOUT_PERKS[i]);
    }
    if (!items.length) return;

    var gh = document.createElement('div');
    gh.className = 'ap-group-title ' + (g.cls || '');
    gh.dataset.group = g.id;
    gh.innerHTML = g.name + '<span class="ap-group-sub">' + (g.sub || '') + '</span>';
    host.appendChild(gh);

    items.forEach(function(def){
      var card = document.createElement('div');
      card.className = 'card ap-card' + (g.id === 'qol' ? ' ap-card-qol' : '');
      card.dataset.perk = def.id;
      card.dataset.group = g.id;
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
    setText(spinBtn, spun ? '今天已抽签' : '免费抽签');
  }
  setText(E('sellout-spin-sub'), spun
    ? ('已连续签到 ' + (sellout().streak || 0) + ' 天 · 明天再来')
    : ('今日可抽 · 连签将达第 ' + spinStreakNext() + ' 天（越连越肥，最多 +105%）'));

  var fakeBtn = E('btn-fake-pay');
  if (fakeBtn){
    fakeBtn.disabled = !!sellout().fakePaid;
    setText(fakeBtn, sellout().fakePaid ? '已假装充值（¥0.00）' : '假装充值 ¥648');
  }

  var hideBox = E('sellout-hide-owned');
  var hideOwned = !!gameState.ui.selloutHideOwned;
  if (hideBox && hideBox.checked !== hideOwned) hideBox.checked = hideOwned;

  var visibleByGroup = {};
  var visibleTotal = 0;

  SELLOUT_PERKS.forEach(function(def){
    var refs = SELLOUT_REFS[def.id];
    if (!refs) return;

    var met = stageRequirementMet(def);
    var bought = selloutBought(def.id);
    var maxed = bought >= def.limit;
    var hide = !met || (hideOwned && maxed);

    refs.card.hidden = hide;
    if (!hide){
      visibleTotal++;
      var gid = selloutGroupOf(def);
      visibleByGroup[gid] = (visibleByGroup[gid] || 0) + 1;
    }

    setText(refs.owned, def.limit > 1
      ? (bought + ' / ' + def.limit + ' 次')
      : (bought > 0 ? (selloutGroupOf(def) === 'qol' ? '已解锁' : '已拥有') : '未购买'));
    refs.card.classList.toggle('owned', bought > 0);
    refs.card.classList.toggle('maxed', maxed);

    if (refs.btn){
      refs.btn.disabled = maxed || ap < def.cost;
      setText(refs.btn, maxed ? '已买满' : (ap < def.cost ? 'AP 不足' : '购买'));
    }
  });

  /* 分类标题跟着显隐：那一组全被藏起来时，标题也不留空壳 */
  var heads = document.querySelectorAll('#sellout-grid .ap-group-title');
  for (var i = 0; i < heads.length; i++){
    heads[i].hidden = !visibleByGroup[heads[i].dataset.group];
  }

  var empty = E('sellout-empty');
  if (empty) empty.hidden = visibleTotal > 0;
  var hideHint = E('sellout-hide-hint');
  if (hideHint){
    hideHint.textContent = hideOwned
      ? ('已收起 ' + (SELLOUT_PERKS.length - visibleTotal) + ' 项已买满 / 未解锁商品')
      : '勾选后收起已买完的一次性权限与槽位商品';
  }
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

/**
 * 设置与存档页。
 * forceExport=false（每 tick 调用）只刷文本字段，体积/导出串最多 2 秒算一次；
 * forceExport=true（进页面、点导出、保存后）才真正重算并写回 textarea。
 * 之前每 100ms 全量 JSON+Base64 并覆盖 textarea，导致玩家框选复制被打断。
 */
var settingsExportAt = 0;

/**
 * 导出串状态（v0.16.0）
 *
 * 旧版把编码异常 try/catch 吞掉，文本框里继续留着上一份「有效」的串。
 * 玩家改完进度点导出，看到复制成功，实际上备份的是几分钟前的档。
 * 现在把「本次是否编码成功」记下来：失败时复制 / 下载 / 首次导出奖励全部中止，
 * 文本框保留旧串（还能救），但会明确标出它的生成时间与「不是最新进度」。
 */
var exportState = { str: '', at: 0, ok: false, err: '' };

/** 生成导出串；成功返回字符串并写回文本框，失败返回 null 并把状态标成 stale */
function buildExportString(){
  var str = '';
  try {
    str = encodeSave(gameState);
  } catch (err){
    exportState.ok = false;
    exportState.err = (err && err.message) ? err.message : '编码异常';
    syncExportUI();
    return null;
  }
  if (typeof str !== 'string' || !str.length){
    exportState.ok = false;
    exportState.err = '编码结果为空';
    syncExportUI();
    return null;
  }
  exportState.str = str;
  exportState.at = Date.now();
  exportState.ok = true;
  exportState.err = '';

  var box = E('exportBox');
  if (box && box.value !== str) box.value = str;
  setText(E('s-size'), (str.length / 1024).toFixed(1) + ' KB');
  syncExportUI();
  return str;
}

/** 导出串状态提示：成功显示生成时间，失败标红说明不是最新进度 */
function syncExportUI(){
  var stamp = E('export-stamp');
  if (stamp){
    if (exportState.ok){
      setText(stamp, '✓ 当前串生成于 ' + fullTime(exportState.at) + '，与本局进度一致');
      stamp.classList.remove('bad');
    } else if (exportState.str){
      setText(stamp, '⚠ 本次编码失败（' + exportState.err + '）：文本框里是 ' +
        fullTime(exportState.at) + ' 生成的旧串，不是最新进度');
      stamp.classList.add('bad');
    } else {
      setText(stamp, '⚠ 本次编码失败（' + exportState.err + '）：还没有可用的导出串');
      stamp.classList.add('bad');
    }
  }
  var size = E('s-size');
  if (size && !exportState.ok) setText(size, exportState.str ? '— 旧串' : '—');
}

function refreshSettings(forceExport){
  var m = gameState.meta;

  setText(E('s-auto'), '每 ' + AUTOSAVE_SEC + ' 秒');
  setText(E('s-last'), m.lastSave ? fullTime(m.lastSave) : '—');
  setText(E('s-created'), fullTime(gameState.createdAt));
  setText(E('s-play'), durStr(m.playTime));
  setText(E('s-cap'), fmt(gameState.energy.cap));
  setText(E('s-num'), '×' + fmtMultPrec(getNumberMult()));
  setText(E('s-exp'), fmt(gameState.exp.total));
  setText(E('s-rebirth'), String(gameState.rebirth.count));

  var now = Date.now();
  if (forceExport || now - settingsExportAt > 2000){
    settingsExportAt = now;
    buildExportString();
  } else {
    syncExportUI();
  }

  markNumFmt();
  refreshCompatSaveBox();
}

/* v0.23.1（审计 P1-03）：设置页「兼容副本」区块（节点在 index.html，初始 hidden） */
var compatBoxBound = false;
function refreshCompatSaveBox(){
  var box = E('compat-save-box');
  if (!box) return;
  var info = (typeof compatSaveInfo === 'function') ? compatSaveInfo() : null;
  if (!info){
    box.hidden = true;
    return;
  }
  box.hidden = false;
  setText(E('compat-save-text'),
    '保存时间 ' + (info.at ? fullTime(info.at) : '未知') + ' · 存档版本 v' + info.version + ' · ' + info.bytes + ' 字节。' +
    '这是主档处于只读保护（主档来自更新版本）期间保存的进度；覆盖前会自动把当前主档原文另存一份，两份都可找回。');
  if (!compatBoxBound){
    compatBoxBound = true;
    box.addEventListener('click', function(ev){
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-compat-act]') : null;
      if (!btn) return;
      var act = btn.getAttribute('data-compat-act');
      if (act === 'export'){
        if (typeof exportCompatSave === 'function') exportCompatSave();
      } else if (act === 'restore'){
        if (typeof window.confirm === 'function' &&
            !window.confirm('用兼容副本覆盖主档？当前主档原文会先另存备份，然后页面重新载入。')) return;
        if (typeof restoreCompatSave === 'function' && restoreCompatSave()){
          try {
            location.reload();
            /* 某些测试 / 内嵌环境 reload 不会真正离开页面：稍后解除离场保护，避免后续保存被一直拦住 */
            setTimeout(function(){
              if (typeof clearRestoreReloadGuard === 'function') clearRestoreReloadGuard();
            }, 3000);
          } catch (e){
            /* 某些环境不允许 reload：至少解除离场保护并刷新界面，让玩家手动刷新 */
            if (typeof clearRestoreReloadGuard === 'function') clearRestoreReloadGuard();
            if (typeof updateUI === 'function') updateUI();
            toast('自动重载不可用，请手动刷新页面以载入已恢复的兼容副本');
          }
        }
      } else if (act === 'discard'){
        if (typeof window.confirm === 'function' && !window.confirm('忽略并删除兼容副本？主档不受影响。')) return;
        if (typeof discardCompatSave === 'function' && discardCompatSave()){
          toast('已忽略兼容副本');
          refreshCompatSaveBox();
        }
      }
    });
  }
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
  /* 与触屏详情共用同一份完整词条映射（含 macPct / mcPct / allAtkPct / cookCpPct） */
  var parts = equipAffixParts(g, gk, false);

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
  koishi: '全满激活：Boss 攻防 +40% · NGU 速度 +30% · 掉落率 +20% · 一次性 900 EXP',
  myouren:'全满激活：寻宝队效率 +15% · 赛钱产出 +10% · 一次性 1,100 EXP',
  senjin: '全满激活：寻宝队效率 +20% · 奇迹速度 +15% · 一次性 1,300 EXP',
  misc5:  '全满激活「毗沙门天的财务庇佑」：赛钱 ×3.0 · 寻宝队 ×1.5 · 全攻防 ×2.5 · EXP +30% · 一次性 2,000 EXP',
  nue:    '全满激活：Boss 攻防 +45% · 隙间微调 +25% · 掉落率 +20% · 一次性 2,200 EXP',
  graveyard:'全满激活：小神灵掉落 +12% · 冒险生命回复 +20% · 一次性 1,100 EXP',
  mausoleum:'全满激活：NGU 速度 +15% · 信仰恢复 +15% · 一次性 1,400 EXP',
  misc6:  '全满激活「十七条宪法的数值红利」：全攻防 ×3.0 · 固化比例 +10% · 奇迹与微调 ×1.5 · EXP +35% · 一次性 2,200 EXP',
  tanuki: '全满激活：Boss 攻防 +50% · 隙间微调 +25% · EXP +20% · 一次性 2,400 EXP',
  dream:  '全满奖励：一次性 3,200 EXP',
  lunar:  '全满奖励：一次性 3,600 EXP',
  misc8:  '全满激活「纯粹无瑕的绀珠神力」：全攻防 ×4.0 · QP +35% · 灵气与小神灵成长 ×1.6 · 全资源上限 +50% · 一次性 4,000 EXP',
  hecatia:'全满奖励：一次性 4,500 EXP',
  seasons:'全满奖励：一次性 4,800 EXP',
  backdoor:'全满奖励：一次性 5,200 EXP',
  okina:  '全满奖励：一次性 6,000 EXP',
  misc9:  '全满激活「四季轮转的后户神权」：全攻防 ×5.0 · 卡牌生成与魔尘 +40% · EXP 与 QP +40% · 全资源上限 +60% · 一次性 5,500 EXP',
  /* v0.23.0：邪恶难度篇 */
  sanzu:  '全满奖励：一次性 6,500 EXP',
  primate:'全满奖励：一次性 7,500 EXP',
  saki:   '全满奖励：一次性 9,000 EXP',
  evil_misc1:'全满激活「畜生界强权法则」：全攻防 ×6.0 · 邪恶 NGU 速度独立 ×2.0 · 四季魔尘与 QP +50% · 一次性 10,000 EXP',
  /* v0.26.0：虹龙洞篇 */
  market: '全满奖励：一次性 10,500 EXP',
  tengu:  '全满奖励：一次性 12,000 EXP',
  momoyo: '全满奖励：一次性 15,000 EXP',
  evil_misc2:'全满激活「彩虹市场永久股东」：全攻防 ×8.0 · 黑市 MC 产速 ×2.0 · 信仰上限与邪恶微调速度 +60% · 一次性 25,000 EXP'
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
  if (sec < 1) return sec.toFixed(3) + ' 秒';        // 高速条：0.126 秒 / 级，别被抹成 0.1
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
  var num = t.number;
  var eqMul = 1 + eq.mainAtkPct / 100;
  var nguMul = 1 + ngu.atkPct / 100;

  var h = tipHeader('总攻击', '当前 ' + fmt(t.atk));
  h += tipLine('基础修行', fmt(t.rawAtk));
  h += tipLine('异变倍率', '×' + fmtMultPrec(num));
  h += tipLine('装备主线加成', '×' + eqMul.toFixed(2) + '（' + tipPct(eq.mainAtkPct) + '）');
  h += tipLine('普通 NGU 符卡增幅', '×' + nguMul.toFixed(2) + '（' + tipPct(ngu.atkPct) + '）');
  h += tipLine('邪恶符卡增幅（独立乘区）', '×' + fmtMult(evilEnergyNguMul('atkPct')));
  h += tipNote(fmt(t.rawAtk) + ' × ' + fmtMult(num) + ' × 综合倍率 ' + fmtMult(t.atkMul) + ' = ' + fmt(t.atk));
  return h;
}

function tipDef(){
  var t = getTotals();
  var eq = equipBonus();
  var ngu = nguEffects();
  var num = t.number;
  var eqMul = 1 + eq.mainDefPct / 100;
  var nguMul = 1 + ngu.atkPct / 100;

  var h = tipHeader('总防御', '当前 ' + fmt(t.def));
  h += tipLine('基础修行', fmt(t.rawDef));
  h += tipLine('异变倍率', '×' + fmtMultPrec(num));
  h += tipLine('装备主线加成', '×' + eqMul.toFixed(2) + '（' + tipPct(eq.mainDefPct) + '）');
  h += tipLine('普通 NGU 符卡增幅', '×' + nguMul.toFixed(2) + '（' + tipPct(ngu.atkPct) + '）');
  h += tipLine('邪恶符卡增幅（独立乘区）', '×' + fmtMult(evilEnergyNguMul('atkPct')));
  h += tipNote(fmt(t.rawDef) + ' × ' + fmtMult(num) + ' × 综合倍率 ' + fmtMult(t.defMul) + ' = ' + fmt(t.def));
  return h;
}

function tipNumberStat(){
  var base = gameState.rebirth.number || 1;
  var bm = (gameState.blood && gameState.blood.numberMult) || 1;
  var total = getNumberMult();

  var h = tipHeader('异变倍率 Number', '当前 ×' + fmtMultPrec(total));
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
  h += tipLine('增长倍数', '×' + fmtMultPrec(mult) + ' (' + growthPctText(mult) + ')');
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
    /* v0.23.0：邪恶篇的图按「邪恶第 N 关」提示，不再一律显示普通关号 */
    var zDef = ZONES[def.zone] || {};
    var lockTxt = (zDef.unlockEvilStage != null)
      ? ('邪恶难度下击败邪恶第 ' + zDef.unlockEvilStage + ' 关')
      : ('历史击败第 ' + zDef.unlockStage + ' 关');
    h += tipLine('解锁条件', lockTxt);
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
  var autoNeed = titanAutoKillsOf(def);
  var kills = st.kills | 0;
  var killOk = kills >= autoNeed;
  h += tipLine('累计击杀', fmt(kills) + ' 杀' + (killOk ? '（已达自动退治门槛）' : '（还差 ' + (autoNeed - kills) + ' 杀）'));
  h += tipLine('自动退治门槛', autoNeed + ' 杀 · 力量 ' + fmt(def.autoPower) + ' · 韧性 ' + fmt(def.autoTough));
  h += tipLine('当前力量', fmt(stt.power) + (stt.power >= def.autoPower ? '（达标）' : '（未达标）'));
  h += tipLine('当前韧性', fmt(stt.toughness) + (stt.toughness >= def.autoTough ? '（达标）' : '（未达标）'));
  if (ok){
    h += tipNote('条件已满足，可以在冒险页勾选自动退治。');
  } else {
    var lacks = [];
    if (!killOk) lacks.push('手动退治 ' + (autoNeed - kills) + ' 次');
    if (stt.power < def.autoPower) lacks.push('力量 ' + fmt(def.autoPower));
    if (stt.toughness < def.autoTough) lacks.push('韧性 ' + fmt(def.autoTough));
    h += tipNote('还差 ' + lacks.join(' · ') + '。' +
                 (killOk ? '去穿装备、升 NGU，把这两个数字顶上去。' : '手动打完这几场，勾选框就会冒出来。'));
  }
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

/** v0.20.15：满级掉落过滤的悬停说明 */
function tipFilterMaxed(){
  var st = gameState.stats.filteredMaxed | 0;
  var h = tipHeader('过滤已满级装备', '掉落过滤器 · ' + (gameState.inventory.filterMaxed ? '已开启' : '已关闭'));
  h += '<div class="tt-desc">开启后，刷怪与泰坦掉出的<b>普通可合并装备</b>如果已经是满级重复件，直接丢掉：不占背包格子，也不进溢出暂存区。</div>';
  h += tipLine('判定条件', '图鉴历史最高已达 Lv.100，或身上 / 背包已有 Lv.100 同名');
  h += tipLine('永不过滤', '强化石 · 小神灵 · 消耗品 · 任何未满级装备');
  h += tipLine('已过滤', fmt(st) + ' 件（累计）');
  h += tipNote('图鉴与套装加成照常计入；关掉开关立刻恢复正常掉落。');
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
  var secRate = trainSecRate();
  var need = tickNeed(cost, secRate);
  /* v0.20.10：速率按硬上限封顶后的实算值显示 */
  var rawSec = t.alloc * secRate;
  var perSec = Math.min(rawSec, cost / TICK_SEC);
  var sec = perSec > 0 ? cost / perSec : Infinity;

  h += tipLine('单级所需进度', fmt(cost));
  h += tipLine('已分配灵力', fmt(t.alloc));
  h += tipLine('每秒进度', fmtRate(perSec) + ' / 秒');
  h += tipLine('升级耗时', perSec > 0 ? tipSec(sec) + ' / 级' : '未分配灵力');
  h += tipLine('当前速率', perSec > 0 ? (fmtSpeedPerSec(perSec / cost) + ' 级 / 秒') : '—');
  h += tipLine('单 tick 满速需', fmt(need) + ' 灵力');
  h += tipLine('当前总加成', '+' + fmt(t.level * def.perLevel) + (def.kind === 'atk' ? ' 攻击' : ' 防御'));
  h += tipLine('能耗系数', Math.round((t.capReduction || 1) * 100) + '%');
  h += tipNote(t.alloc >= need
    ? '已达上限：每 0.1 秒 1 级（10 级/秒）。继续投入不会加速，只会白占闲置灵力。'
    : '分配越多越快；到「单 tick 满速」就是硬上限（10 级/秒），再投也快不了。');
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
  var nguRate = (isMagic ? magicNguSecRate() : nguSecRate());
  var nguCap = allocCapFor(cost, nguRate);
  var perSec = Math.min(t.alloc * nguRate, cost / TICK_SEC);   // 封顶后的实算速率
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

  h += tipLine('单 tick 满速', fmt(nguCap) + (t.alloc >= nguCap ? '（已达上限）' : '（还差 ' + fmt(nguCap - t.alloc) + '）'));
  h += tipLine('当前 ' + t.level + ' 级收益', sign + (Math.round(cur * 10) / 10).toFixed(1) + '%');
  h += tipLine('下一级增量', sign + (Math.round(delta * 1000) / 1000).toFixed(3) + '%');
  var growth100 = nguBonusOfDef(def, t.level + 100) - nguBonusOfDef(def, t.level);
  h += tipLine('接下来 100 级', sign + (growth100 * 100).toFixed(3) + ' 个百分点');
  h += tipLine('说明', def.short || '');

  if (def.mode === 'cd'){
    h += tipNote('冷却缩减随等级逐渐接近上限，等级越高，每级缩短的时间越少。');
  } else if (tier === 2){
    h += tipNote(def.lateGrowth
      ? '1000 级后收益递减，后续每级的成本增量降低，并有额外的长期收益。'
      : '1000 级后仍会增长，每级收益随等级递减。');
  } else if (tier === 1){
    h += tipNote('已超过 100 级一阶软上限：继续升级仍有效但边际收益递减，建议均衡分配。');
  }
  h += tipNote(t.alloc >= nguCap
    ? '已到当前等级的满速（每 0.1 秒 1 级）。再多投的灵力不会让「现在」更快，但会留在这条上——升级后成本变高，这些预投会立刻接上满速。'
    : '满速 = 每 0.1 秒 1 级（10 级/秒）。可以一次投超过满速的量做预投：等级涨上去后自动接上，不用反复补。');
  h += tipNote('重生只回收分配的资源，这里的等级永远不归零。');
  return h;
}

function tipBloodRow(id){
  var def = ritualDef(id);
  if (!def) return '';

  var t = gameState.blood.rituals[id];
  var unlocked = ritualUnlocked(id);
  var h = tipHeader(def.name, '红雾仪式');

  if (!unlocked){
    h += tipLine('解锁条件', '累计红雾 ' + fmt(def.reqBlood));
    h += tipLine('当前累计', fmt(gameState.blood.ever));
    return h + tipNote('先去熬点红茶，仪式自然会开。');
  }

  var cost = ritualCost(id);
  var secRate = ritualSecRate();   // v0.20.9：与实算/「上限」同一口径（含仪式充能）
  var perSec = Math.min(t.alloc * secRate, cost / TICK_SEC);   // v0.20.10：封顶后的实算速率
  var sec = perSec > 0 ? cost / perSec : Infinity;
  var each = def.yield * bloodYieldMul();
  var need = tickNeed(cost, secRate);
  var thrift = bloodPerkEffects().thriftPct;

  h += tipLine('本轮已完成', fmt(t.level) + ' 次');
  h += tipLine('单次所需进度', fmt(cost) + '（固定）');
  h += tipLine('每次产出', fmt(each) + ' 红雾');
  h += tipLine('每点魔力产出', (cost > 0 ? each / cost : 0).toFixed(4) + ' 红雾');
  h += tipLine('已分配魔力', fmt(t.alloc));
  h += tipLine('每秒进度', fmtRate(perSec) + ' / 秒');
  h += tipLine('完成一次', perSec > 0 ? tipSec(sec) : '未分配魔力');
  h += tipLine('当前产速', perSec > 0
    ? (fmtSpeedPerSec(perSec / cost) + ' 次 / 秒 · ' + fmtRate(each / sec) + ' 红雾 / 秒') : '—');
  h += tipLine('单 tick 满速', fmt(need) + (t.alloc >= need ? '（已达上限）' : '（还差 ' + fmt(need - t.alloc) + '）'));
  h += tipLine('轮回保留', thrift > 0 ? ('红雾 ×' + thrift + '%（红魔馆节流术）') : '清空（未研究节流术）');
  h += tipNote(t.alloc >= need
    ? '已达上限：每 0.1 秒 1 次（10 次/秒）。继续投入不会加速，只会白占闲置魔力。'
    : '到「单 tick 满速」就是硬上限（10 次/秒）；换装降低魔力效率后上限会变高，需要再点一次「上限」。');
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
  h += tipLine('每个 tick', isBlood ? (TICK_SEC + ' 秒完成 1 次') : (TICK_SEC + ' 秒升 1 级'));
  h += tipLine('所需总量', fmt(need));
  if (need > cur) h += tipLine('还差', fmt(need - cur));
  else h += tipLine('状态', '已达上限（10 次/秒）');
  h += tipNote('只校准到「每 0.1 秒 1 次」这一档：不足就补差额，超出就退回闲置池。');
  if (isNgu || isMagicNgu){
    h += tipNote('这一条的成本随等级增长，所以「满速」只对应当前等级；想省事就直接用 + 多投一截做预投。');
  } else if (isBlood){
    h += tipNote('这是当前魔力效率下每 0.1 秒完成 1 次所需的分配量，也是硬上限：再投不会更快。换装降低效率后上限会变高，需要再补一次。');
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
  /* 未发现的套装不泄露名称与部件：和物品栏里的"未知条目"保持一致 */
  if (typeof setDiscovered === 'function' && !setDiscovered(key)){
    return tipHeader('未知套装', '？？？') +
           tipNote('尚未发现：解锁对应冒险地图，或获得任意一件该套装部件后才会显示。');
  }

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

/** 灵石提示的目标装备：优先用显式传入；否则取当前选中的装备（触屏选中装备后悬停灵石即可预览） */
function stoneTipTarget(explicitTarget){
  if (explicitTarget && !isStone(explicitTarget) && ITEM_MAP[explicitTarget.id]) return explicitTarget;
  var inv = gameState && gameState.inventory;
  var sel = inv && inv.selected;
  if (!sel) return null;
  var it = sel.where === 'bag' ? inv.bag[sel.key] : inv.equipped[sel.key];
  return (it && !isStone(it) && ITEM_MAP[it.id]) ? it : null;
}

function tipStone(st, previewTarget){
  var tierDef = stoneTierDef(st.tier);
  var typeName = st.type === 'tough' ? '韧性灵石' : '力量灵石';
  var nguPct = (nguMagicEffects() && isFinite(nguMagicEffects().boostPct)) ? nguMagicEffects().boostPct : 0;
  var cardPct = (typeof marketCardStonePct === 'function') ? (marketCardStonePct() || 0) : 0;
  var fixedVal = stoneValue(st);
  var dirName = st.type === 'tough' ? '韧性' : '力量';

  var h = tipHeader(stoneLabel(st) + '　' + typeName, tierDef.name);
  h += tipLine('基础强化值', '+' + tierDef.base);
  /* 固定值加成 = 魔力 NGU 共鸣 + 能力卡「食龙大蜈蚣的矿镐」；两处来源都列出，避免只显示 NGU 半边 */
  h += tipLine('灵石共鸣加成（魔力 NGU）', '+' + nguPct.toFixed(1) + '%');
  h += tipLine('能力卡加成（食龙大蜈蚣的矿镐）', '+' + cardPct.toFixed(1) + '%');
  h += tipLine('固定强化值', '+' + fixedVal + '（未计目标装备百分比保底）');
  h += tipLine('强化方向', dirName);

  var target = stoneTipTarget(previewTarget);
  if (target){
    /* 已选定目标：直接调用实际注入同款公式 stoneGainFor 预览首颗实际增益 */
    var cap = boostCapOf(target);
    var capV = st.type === 'tough' ? cap.toughness : cap.power;
    var cur = st.type === 'tough' ? itemBoostT(target) : itemBoostP(target);
    var remain = Math.max(0, capV - cur);
    h += tipLine('目标装备', itemLabel(target) + '（' + dirName + ' ' + fmt(cur) + ' / ' + fmt(capV) + '）');
    if (remain <= 0){
      h += tipLine('实际强化值', '已达上限，不会消耗灵石');
    } else {
      var per = stoneGainFor(target, st);
      var after = Math.min(capV, cur + per);
      var actual = after - cur;
      if (!(actual > 0)){
        h += tipLine('实际强化值', '无可表示的增长，不会消耗灵石');
      } else {
        var src = (per > fixedVal) ? '（按目标上限百分比保底取较大值）' : '（固定值）';
        h += tipLine('实际强化值', '+' + fmt(actual) + ' / 颗' + src);
        h += tipLine('预计灌满', '约 ' + fmt(Math.ceil(remain / per)) + ' 颗，还差 ' + fmt(remain));
      }
    }
  } else {
    h += tipNote('未选定目标装备：以上为固定强化值。实际注入还会与「目标该方向上限 × 阶差百分比 × 固定值加成」取较大值；选中一件装备后再悬停灵石即可预览实际首颗增益。');
  }

  h += tipLine('持有数量', '×' + stoneCount(st) + ' 颗（拖到装备上一次灌至上限，多余自动保留）');
  if (tierDef.desc) h += tipNote(tierDef.desc);
  /* v0.22.1：高阶灵石百分比保底说明 */
  if (stoneTierDef(st.tier).tier >= 6){
    h += tipNote('高阶保底（Ⅵ 级及以上，或目标装备该方向上限 ≥ 1e7 时）：对同阶 / 低阶装备额外按上限百分比注入——同阶每颗 ≈ 1.5%（约 67 颗灌满），高 1 阶 3.75%，高 2 阶 9.4%，最高 25%/颗；低 1 阶 0.25%，低 ≥2 阶只给固定值。');
  }
  h += tipNote('拖到任意装备上一次灌到该方向的上限，只扣刚好用得掉的颗数；装备已满上限时一颗都不会扣。');
  h += tipNote('可强化上限 = 该装备当前属性值，灌满即翻倍。');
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
      case 'filter-maxed': return tipFilterMaxed();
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

/**
 * v0.20.12：立刻重算当前打开着的悬停浮窗。
 * 点击 + / − / 上限、主循环 tick、以及任何会改数值的操作都可以直接调它，
 * 不再被 250ms 节流挡住（旧的节流让「点了 + 浮窗还是 0」）。
 */
function refreshTooltipNow(){
  if (isTouchUI()) return;
  if (!tooltipNode || tooltipNode.hidden || !tipState.el || dragSrc) return;
  if (!document.body.contains(tipState.el)){ hideTooltip(); return; }

  var html = tipHtmlFor(tipState.key, tipState.el);
  tipState.at = Date.now();

  if (!html){ hideTooltip(); return; }
  if (html !== tipState.html){
    tipState.html = html;
    tooltipNode.innerHTML = html;
  }
  moveTooltip(tipPointer);
}

/** 悬停期间定时刷新内容（鼠标不动也能看到实时数值） */
function tickTooltip(){
  refreshTooltipNow();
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

  /* v0.20.12：任何点击之后都重算一次当前浮窗 —— 分配、购买、切换都算，
     即使那个按钮没走 updateUI()，浮窗也不会停在点击前的旧数字上 */
  document.addEventListener('click', function(){
    if (!tipState.el) return;
    setTimeout(refreshTooltipNow, 0);
  }, false);

  /* 触屏设备直接收起浮窗（详情改看物品栏右侧面板） */
  if (isTouchUI()) hideTooltip();
}

/* =========================================================
   QoL：经验商店购买倍率（×1 / ×10 / MAX / 自定义数量）
   ========================================================= */
var shopMultMode = 1;   // 1 / 10 / 'max' / 'custom'

/** 成就永久加成（每个成就：EXP +1.5% / 掉率 +1.0%） */
function achCount(){
  var a = gameState.legacyAchievements || {};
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
  return !!(gameState.legacyAchievements && gameState.legacyAchievements[id]);
}

/* ---------- 达成条件 ---------- */
var ACH_CHECKS = {
  first_blood: function(){ return unlockBestStage() >= 1; },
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

  stage10: function(){ return unlockBestStage() >= 28; },
  stage20: function(){ return unlockBestStage() >= 50; },
  titan1: function(){ return (titanState(TITANS[0]).kills | 0) >= 1; },
  time_machine: function(){ return (moneyState().speedLv | 0) >= 1; },
  money_pit5: function(){ return (moneyState().pitBestTier | 0) >= 5; },
  titan3: function(){ return TITANS[2] ? ((titanState(TITANS[2]).kills | 0) >= 2) : false; },
  stage75: function(){ return unlockBestStage() >= 75; },
  faith_on: function(){ return faithUnlocked(); },
  first_wish: function(){
    for (var wi = 0; wi < WISH_DEFS.length; wi++) if (wishLv(WISH_DEFS[wi].id) >= 1) return true;
    for (var ew = 0; ew < EVIL_WISHES.length; ew++) if (wishLv(EVIL_WISHES[ew].id) >= 1) return true;
    return false;
  },
  hack_ms: function(){
    for (var hi = 0; hi < HACK_DEFS.length; hi++) if (hackLv(HACK_DEFS[hi].id) >= 5) return true;
    return false;
  },
  titan4: function(){ return TITANS[3] ? ((titanState(TITANS[3]).kills | 0) >= 1) : false; },
  stage100: function(){ return unlockBestStage() >= 100; },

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
  atk100m: function(){ return getTotals().atk >= 100000000; },
  stage125: function(){ return (gameState.incursion.bestStageEver | 0) >= 125; },
  stage150: function(){ return (gameState.incursion.bestStageEver | 0) >= 150; },
  stage175: function(){ return (gameState.incursion.bestStageEver | 0) >= 175; },
  backup: function(){ return gameState.firstExportRewarded === true; }
};

/** 检查旧 31 项成就（legacyAchievements）；silent=true 时不弹提示（读旧档补发用）。
    v0.25.0 起新 36 项奖杯墙的检测走 checkAchievements()（见文件末尾）。 */
function checkLegacyAchievements(silent){
  if (!gameState.legacyAchievements) gameState.legacyAchievements = {};

  var newly = [];
  for (var i = 0; i < ACHIEVEMENTS.length; i++){
    var def = ACHIEVEMENTS[i];
    if (achUnlocked(def.id)) continue;

    var fn = ACH_CHECKS[def.id];
    var ok = false;
    try { ok = fn ? !!fn() : false; } catch (e){ ok = false; }
    if (!ok) continue;

    gameState.legacyAchievements[def.id] = Date.now();
    newly.push(def);
  }

  if (newly.length === 0) return 0;

  if (!silent){
    for (var j = 0; j < newly.length; j++) achToast(newly[j].name);
    /* 这里不再回调 updateUI()：本函数就是 updateUI 调进来的，下一次 tick 自然会刷新；
       之前每次解锁成就都会整屏刷两遍（靠 1 秒闸门才没递归）。 */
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

/* ---------- 界面 ---------- */
var achCheckAt = 0;


var ACH_REFS = null;

/** 首次导出徽章：领过就隐藏 */
function syncFirstExportUI(){
  var badge = E('first-export-badge');
  if (badge) badge.hidden = gameState.firstExportRewarded === true;
  var tip = E('first-export-done');
  if (tip) tip.hidden = gameState.firstExportRewarded !== true;
}

function achById(id){
  for (var i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i];
  return null;
}

/** 已建卡片的真实文案缓存（id → { name, cond, flavor, el }） */
var ACH_STATIC = null;

function achFlavorText(def){ return '「' + def.flavor + '」'; }

/** 这个成就该不该揭晓：已解锁，或者已经推进到它所在的剧情节点 */
function achRevealed(def){
  if (!def) return true;
  if (achUnlocked(def.id)) return true;
  var at = intOf(ACH_REVEAL_AT[def.id]);
  return intOf(gameState.incursion.bestStageEver) >= at;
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

  /* 真实文案只存在 JS 里，未揭晓时网格里显示占位 —— devtools 里也看不到剧透 */
  ACH_STATIC = {};
  var cards = host.querySelectorAll('.ach-card');
  for (var c = 0; c < cards.length; c++){
    var id = cards[c].dataset.ach;
    var def = achById(id);
    ACH_STATIC[id] = {
      name: def ? def.name : '？？？',
      cond: def ? def.cond : '',
      flavor: def ? achFlavorText(def) : '',
      el: {
        name: cards[c].querySelector('.ach-name'),
        cond: cards[c].querySelector('.ach-cond'),
        flavor: cards[c].querySelector('.ach-flavor')
      }
    };
  }
}

function updateAchievementsView(){
  var ab = achBonus();

  setText(E('ach-count2'), ab.count + ' / ' + ab.total);
  setText(E('ach-bonus2'), '+' + ab.expPct.toFixed(1) + '% EXP · +' + ab.dropPct.toFixed(1) + '% 掉率');

  /* 成就卡片状态 + 未揭晓占位 */
  var cards = document.querySelectorAll('#ach-grid .ach-card');
  for (var i = 0; i < cards.length; i++){
    var id = cards[i].dataset.ach;
    var def = achById(id);
    var on = achUnlocked(id);
    var show = achRevealed(def);
    cards[i].classList.toggle('on', on);
    cards[i].classList.toggle('masked', !show);

    var st = ACH_STATIC ? ACH_STATIC[id] : null;
    if (!st) continue;
    setText(st.el.name, show ? st.name : '？？？');
    setText(st.el.cond, show ? st.cond : '继续推进主线后揭晓');
    setText(st.el.flavor, show ? st.flavor : '「这一页还没写」');
  }
}

var STAT_REFS = {};

/**
 * 杂项统计的聚合值（v0.16.0）
 *
 * 图鉴全表、历史首杀、挑战次数、AP 商店逐项累加这几件事每次刷新都要全表扫一遍，
 * 而它们变化极慢。做成 800ms 缓存：切到统计页时强制重算一次，
 * 站在这页上时最多慢 0.8 秒，不会漏掉当次变化。
 */
var STAT_AGG = {
  at: 0, bossKills: 0, figDone: 0, figTotal: 0, figSum: 0,
  titanSum: 0, chDone: 0, apBought: 0
};
var STAT_AGG_TTL = 800;

function statsAggregates(force){
  var now = Date.now();
  if (!force && STAT_AGG.at && now - STAT_AGG.at < STAT_AGG_TTL) return STAT_AGG;

  var inc = gameState.incursion;

  var figDone = 0, figTotal = 0, figSum = 0;
  for (var sk in EQUIP_SETS){
    if (!Object.prototype.hasOwnProperty.call(EQUIP_SETS, sk)) continue;
    var items = EQUIP_SETS[sk].items || [];
    for (var si = 0; si < items.length; si++){
      figTotal++;
      var flv = intOf(gameState.collection[items[si].id]);
      figSum += flv;
      if (flv >= EQUIP_MAX_LEVEL) figDone++;
    }
  }

  var titanSum = 0;
  for (var ti = 0; ti < TITANS.length; ti++) titanSum += intOf(titanState(TITANS[ti]).kills);

  var bossKills = 0;
  for (var bk in inc.killsEver){ if (inc.killsEver[bk]) bossKills++; }

  var chDone = 0;
  for (var cid in gameState.challenge.done) chDone += intOf(gameState.challenge.done[cid]);

  var apBought = 0;
  for (var bid in gameState.sellout.bought) apBought += intOf(gameState.sellout.bought[bid]);

  STAT_AGG.at = now;
  STAT_AGG.figDone = figDone;
  STAT_AGG.figTotal = figTotal;
  STAT_AGG.figSum = figSum;
  STAT_AGG.titanSum = titanSum;
  STAT_AGG.bossKills = bossKills;
  STAT_AGG.chDone = chDone;
  STAT_AGG.apBought = apBought;
  return STAT_AGG;
}

/** 杂项统计的行定义：标签 + 取值函数（顺序即展示顺序）。定义只建一次，取值时才读实时数据 */
var STAT_DEFS = null;

function statsRowDefs(){
  if (STAT_DEFS) return STAT_DEFS;
  STAT_DEFS = [
    { k:'play',    label:'累计游玩时长',       val:function(){ return durHMS(gameState.stats.totalPlaySeconds); } },
    { k:'cycle',   label:'本次重生时长',       val:function(){ return mmss(gameState.rebirth.elapsed); } },
    { k:'best',    label:'历史最高关卡',       val:function(){ return intOf(gameState.incursion.bestStageEver) + ' / ' + BOSS_COUNT; } },
    { k:'rebirth', label:'异变轮回次数',       val:function(){ return fmt(gameState.rebirth.count); } },
    { k:'boss',    label:'历史击败 Boss 总数', val:function(){ return statsAggregates().bossKills + ' / ' + BOSS_COUNT; } },
    { k:'monster', label:'冒险击杀数',         val:function(){ return fmt(gameState.stats.totalMonstersKilled || 0); } },
    { k:'filtered',label:'已过滤满级掉落',     val:function(){ return fmt(gameState.stats.filteredMaxed || 0) + ' 件'; } },
    { k:'titan',   label:'泰坦击杀总数',       val:function(){ return fmt(statsAggregates().titanSum); } },
    { k:'expGet',  label:'累计获得 EXP',       val:function(){ return fmt(gameState.exp.total); } },
    { k:'expSpend',label:'累计花费 EXP',       val:function(){ return fmt(gameState.stats.totalExpSpent || 0); } },
    { k:'money',   label:'当前赛钱',           val:function(){ return fmt(moneyState().current); } },
    { k:'pit',     label:'赛钱箱投币次数',     val:function(){ var mo = moneyState(); return fmt(mo.pitThrows) + ' 次 · 最高 ' + mo.pitBestTier + ' 档'; } },
    { k:'ap',      label:'当前 AP / 已购特权', val:function(){ return fmt(apNow()) + ' AP · ' + statsAggregates().apBought + ' 项'; } },
    { k:'codex',   label:'装备图鉴（Lv.100）', val:function(){ var a = statsAggregates(); return a.figDone + ' / ' + a.figTotal; } },
    { k:'codexPct',label:'图鉴总进度',         val:function(){ var a = statsAggregates(); return (a.figTotal > 0 ? (a.figSum / (a.figTotal * EQUIP_MAX_LEVEL) * 100).toFixed(1) : '0.0') + '%'; } },
    { k:'chal',    label:'已完成挑战次数',     val:function(){ return String(statsAggregates().chDone); } },
    { k:'fruit',   label:'果实收获次数',       val:function(){ return fmt(gameState.stats.totalFruitsHarvested || 0); } },
    { k:'wish',    label:'守矢奇迹总等级',     val:function(){ return String(wishLevelSum()) + '（普通）+ ' + String(evilWishLevelSum()) + '（邪恶）'; } },
    { k:'hack',    label:'隙间微调总等级',     val:function(){ return String(hackLevelSum()) + '（普通）+ ' + String(evilHackLevelSum()) + '（邪恶）'; } },
    { k:'tro',     label:'成就奖杯墙',         val:function(){ var t = trophyStats(); return t.count + ' / ' + t.total + ' 项 · ' + t.points + ' / ' + t.maxPoints + ' 点 · ' + t.ap + ' AP'; } },
    { k:'market',  label:'能力卡黑市',         val:function(){ var m = marketEnsure(); return fmt(marketMcFloor()) + ' MC · 买断 ' + marketBoughtCount() + ' / ' + MARKET_CARDS.length + ' · 卡槽 ' + m.slots; } },
    { k:'seeds',   label:'樱之种子存量',       val:function(){ return fmt(gameState.sakura.seeds); } },
    { k:'macCur',  label:'小神灵本轮总等级',   val:function(){ var n = 0; for (var i = 0; i < MACGUFFIN_DEFS.length; i++) n += intOf(macState(MACGUFFIN_DEFS[i].id).cur); return String(n); } },
    { k:'macPerm', label:'小神灵永久总等级',   val:function(){ var n = 0; for (var i = 0; i < MACGUFFIN_DEFS.length; i++) n += intOf(macState(MACGUFFIN_DEFS[i].id).perm); return String(n); } },
    { k:'digger',  label:'寻宝队运行总等级',   val:function(){ var s = 0; for (var i = 0; i < DIGGER_DEFS.length; i++) s += intOf(diggerState(DIGGER_DEFS[i].id).act); return String(s); } },
    { k:'ach',     label:'已解锁成就',         val:function(){ return achCount() + ' / ' + ACHIEVEMENTS.length; } }
  ];
  return STAT_DEFS;
}

/** 只刷新数值，不动 DOM 结构 */
function refreshStatsValues(){
  var defs = statsRowDefs();
  for (var i = 0; i < defs.length; i++){
    var node = STAT_REFS[defs[i].k];
    if (node) setText(node, defs[i].val());
  }
}

var MULT_TABLE_REFS = [];

function multCellText(row, index){
  var value = row.parts[index];
  if (!Number.isFinite(value) || Math.abs(value) < 0.05) return '—';
  var inPoints = row.points !== undefined && !row.pointsMul && [3, 4, 5, 10].indexOf(index) >= 0;
  return (value > 0 ? '+' : '') + fmtRate(value) + (inPoints ? ' 点' : '%');
}

function multFinalText(row){
  var text = '×' + fmtMult(row.factor);
  if (row.points && !row.pointsMul) text += ' + ' + fmtRate(row.points) + ' 点';
  return text;
}

function renderAchStats(){
  var box = E('ach-stats-grid');
  if (box && !box.firstElementChild){
    var defs = statsRowDefs();
    box.innerHTML = defs.map(function(def){
      return '<div class="stat-cell"><span>' + def.label + '</span><b data-stat="' + def.k + '"></b></div>';
    }).join('');
    var nodes = box.querySelectorAll('[data-stat]');
    for (var i = 0; i < nodes.length; i++) STAT_REFS[nodes[i].dataset.stat] = nodes[i];
  }
  refreshStatsValues();

  var table = E('ach-mult-table');
  if (!table) return;
  var list = multRows();
  var columns = INFO_DETAIL_SRC.length;
  if (!MULT_TABLE_REFS.length){
    var heading = INFO_DETAIL_SRC.map(function(label){ return '<span>' + label + '</span>'; }).join('');
    var head = '<div class="mt-row mt-head"><span class="mt-name">乘区</span>' + heading +
      '<span class="mt-total">最终</span></div>';
    var body = list.map(function(row){
      return '<div class="mt-row"><span class="mt-name">' + row.label + '</span>' +
        '<span data-part></span>'.repeat(columns) + '<span class="mt-total"></span></div>';
    }).join('');
    table.innerHTML = head + body;
    var rows = table.querySelectorAll('.mt-row:not(.mt-head)');
    for (var r = 0; r < rows.length; r++){
      MULT_TABLE_REFS.push({ parts: rows[r].querySelectorAll('[data-part]'), total: rows[r].querySelector('.mt-total') });
    }
    setText(E('ach-mult-note'), '主线攻防、修行、冒险、掉率与共鸣的 NGU 列按普通 × 邪恶独立乘区汇总。普通冒险装备掉率先乘基础概率，再加固定百分点，最高 100%。');
  }

  for (var j = 0; j < list.length; j++){
    var row = list[j];
    var refs = MULT_TABLE_REFS[j];
    setText(refs.total, multFinalText(row));
    for (var p = 0; p < columns; p++){
      var v = row.parts[p];
      setText(refs.parts[p], multCellText(row, p));
      refs.parts[p].classList.toggle('up', v > 0.05);
      refs.parts[p].classList.toggle('down', v < -0.05);
    }
  }
}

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
      text:'分配灵力开始修行：点顶部输入栏 <b>1/2</b> 或 <b>上限</b>，再点「基础灵弹 / 基础擦弹」旁的 <b>+</b>（进度条跑满就涨攻防）',
      done:function(){
        var any = false;
        for (var i = 0; i < ALL_IDS.length; i++){ if ((gameState.training[ALL_IDS[i]].alloc | 0) > 0) any = true; }
        return any;
      },
      go:function(){ showView('training'); }
    },
    {
      id:'s2',
      text:'击败第 1 关 Boss：切到「异变推图」打掉那只毛玉，推图之旅就开始了',
      done:function(){ return (gameState.incursion.bestStageEver | 0) >= 1; },
      go:function(){ showView('incursion'); }
    },
    {
      id:'s3',
      text:'推到第 5 关解锁「异变轮回」：继续挂修行往前推，顺便攒首杀 EXP 与异变倍率',
      done:function(){ return (gameState.incursion.bestStageEver | 0) >= 5; },
      go:function(){ showView('incursion'); }
    },
    {
      id:'s4',
      text:'首次异变轮回：推到打不动、左侧「异变倍率」攒到 <b>×1.25</b> 以上（或本轮满 20~30 分钟）就可以点重生——倍率会保留到下一世，越早滚起来越划算',
      done:function(){ return (gameState.rebirth.count | 0) >= 1; },
      go:function(){ showView(gameState.incursion.rebirthUnlocked ? 'rebirth' : 'incursion'); }
    },
    {
      id:'s5',
      text:'在经验商店消费：点左下角黄色「花费经验」，买至少 1 次能量上限或回复速度',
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
      id:'s6',
      text:'冒险刷宝与装备合并（第 10 关解锁）：去「幻想乡冒险」刷怪（打不过点「安全区」回血），再到「物品栏」把两件同名装备拖到一起合并',
      done:function(){
        if ((gameState.incursion.bestStageEver | 0) < 10) return false;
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
        if ((gameState.incursion.bestStageEver | 0) < 10){ showView('incursion'); return; }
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
      '<button class="btn btn-mini tut-go" data-tut-go="' + step.id + '">去看看</button>';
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

  /* 6 步首次全完成：短暂变绿 + 提示 + 收起 */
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
  refreshWelcome();
}

/* ---------- 模块一之二：首次游玩欢迎卡 ---------- */
function welcomeShouldShow(){
  var st = tutState();
  if (st.welcomeDismissed) return false;
  var best = gameState.incursion.bestStageEver | 0;
  var reb = gameState.rebirth.count | 0;
  return best <= 1 && reb === 0;
}

function refreshWelcome(){
  var box = E('tut-welcome');
  if (!box) return;
  if (box.hidden && welcomeShouldShow()) box.hidden = false;
}

function openWelcome(){
  var box = E('tut-welcome');
  if (!box) return;
  box.hidden = false;
  closeHelp();
  var more = E('m-more');
  if (more) more.hidden = true;
}

function closeWelcome(){
  var box = E('tut-welcome');
  if (box) box.hidden = true;
  var st = tutState();
  if (!st.welcomeDismissed){
    st.welcomeDismissed = true;
    saveGame(true);
  }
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
      text:'新解锁【隙间微调】：去「信仰与奇迹 → 隙间微调」页签把信仰直接变成线性 + 里程碑乘区！' },
    { key:'digger128', on: diggersUnlocked(), view:'diggers',
      text:'新解锁【娜兹玲寻宝队】：用赛钱升级机器，再点「一键匹配可持续上限」' }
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
      btn.textContent = '该怎么做？';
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
    b2.textContent = '该怎么做？';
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
      b3.textContent = '该怎么做？';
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
      b4.textContent = '该怎么做？';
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

var INFO_PAGES = ['author', 'ach', 'stats', 'settings', 'guide', 'log', 'detail', 'cert', 'credits'];

var infoPage = 'author';

var INFO_DETAIL_SRC = ['装备', '套装', 'NGU', '成就', '西行妖', '红雾', '挑战', '奇迹', '微调', '特殊', '寻宝队', '小神灵', '付丧灵气', '四季卡牌', '夜雀食堂', '邪恶微调', '邪恶奇迹', '成就奖杯', '能力卡黑市'];

var infoRefs = { detailRefs:[], quip:'' };

function infoPageEl(page){ return E('info-page-' + page); }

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

  if (page === 'stats'){ statsAggregates(true); renderAchStats(); }
  if (page === 'settings') refreshSettings(true);
  if (page === 'log') renderInfoLog(true);
  if (page === 'detail') renderInfoDetail();
  if (page === 'cert') renderCertPage();
  if (page === 'author') refreshFreeApButton();
}

/* =========================================================
   v0.22.1：普通难度 250 关通关纪念证书
   · 首次击败第 250 关时自动弹窗（由 js/training.js 的 awardBossKill 触发）
   · 之后可在「游戏信息 → 通关证书」随时重看
   ========================================================= */
function certStats(){
  var st = gameState.stats || {};
  var totalSec = Math.max(0, numOr(st.totalPlaySeconds, 0));
  var reb = Math.max(0, Math.floor(numOr(gameState.rebirth.count, 0)));
  var num = Math.max(1, numOr(st.bestNumber, 1));
  if (typeof getNumberMult === 'function'){
    var cur = getNumberMult();
    if (isFinite(cur) && cur > num) num = cur;
  }
  var figDone = 0, figTotal = 0, figSum = 0;
  var col = gameState.collection || {};
  for (var id in ITEM_MAP){
    if (!Object.prototype.hasOwnProperty.call(ITEM_MAP, id)) continue;
    figTotal++;
    var lv = Math.max(0, Math.min(EQUIP_MAX_LEVEL, numOr(col[id], 0)));
    figSum += lv;
    if (lv >= EQUIP_MAX_LEVEL) figDone++;
  }
  var pct = figTotal > 0 ? (figSum / (figTotal * EQUIP_MAX_LEVEL) * 100) : 0;
  var best = Math.max(0, Math.floor(numOr(gameState.incursion.bestStageEver, 0)));
  return {
    totalSec: totalSec, reb: reb, num: num,
    figDone: figDone, figTotal: figTotal, figPct: pct,
    best: best, date: (typeof st.normalClearAt === 'string' && st.normalClearAt) ? st.normalClearAt : '—'
  };
}

function certHtml(){
  var c = certStats();
  return (
    '<div class="cert-frame">' +
      '<div class="cert-seal">普通难度 · 第 1~250 关 · 圆满通关</div>' +
      '<p class="cert-lead">兹证明 <b>博丽灵梦</b>（就是屏幕前的你）已把《幻想乡 NGU》普通难度 250 关全部打穿，<br>' +
        '八云紫欠下的十万円连本带利如数奉还。</p>' +
      '<div class="cert-grid">' +
        '<div class="cert-row"><span>总挂机时长</span><b>' + durHMS(c.totalSec) + '</b></div>' +
        '<div class="cert-row"><span>累计轮回次数</span><b>' + fmt(c.reb) + ' 次</b></div>' +
        '<div class="cert-row"><span>历史最高 Number</span><b>×' + fmtMult(c.num) + '</b></div>' +
        '<div class="cert-row"><span>图鉴收集进度</span><b>' + c.figDone + ' / ' + c.figTotal + ' 件满级 · 总进度 ' + c.figPct.toFixed(1) + '%</b></div>' +
        '<div class="cert-row"><span>历史最高关卡</span><b>' + c.best + ' / ' + BOSS_COUNT + '</b></div>' +
        '<div class="cert-row"><span>通关日期</span><b>' + c.date + '</b></div>' +
      '</div>' +
      '<div class="cert-evil">' +
        '<span class="cert-evil-tag">邪恶难度 · Evil Difficulty</span>' +
        '<span class="cert-evil-note">二周目入场券已到手 · 敬请期待</span>' +
      '</div>' +
      '<p class="cert-sign">—— 幻想乡 NGU · 普通难度收官纪念</p>' +
    '</div>'
  );
}

var CERT_MODAL = null;

function ensureCertModal(){
  if (CERT_MODAL && document.body.contains(CERT_MODAL)) return CERT_MODAL;
  var mask = document.createElement('div');
  mask.className = 'modal-mask';
  mask.id = 'cert-modal';
  mask.hidden = true;
  mask.innerHTML =
    '<div class="modal panel cert-card" role="dialog" aria-modal="true" aria-labelledby="cert-modal-title">' +
      '<div class="modal-title" id="cert-modal-title">普通难度 250 关 · 通关纪念证书</div>' +
      '<div class="modal-body" id="cert-modal-body"></div>' +
      '<div class="modal-actions"><button class="btn btn-wide" id="cert-modal-close" type="button">收下证书</button></div>' +
    '</div>';
  document.body.appendChild(mask);
  mask.addEventListener('click', function(ev){ if (ev.target === mask) closeCertModal(); });
  var btn = mask.querySelector('#cert-modal-close');
  if (btn) btn.addEventListener('click', closeCertModal);
  /* Esc 关闭（自带一份监听，不依赖 main.js 的热键分发顺序） */
  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape' && CERT_MODAL && !CERT_MODAL.hidden){
      CERT_MODAL.hidden = true;
      if (ev.preventDefault) ev.preventDefault();
    }
  });
  CERT_MODAL = mask;
  return mask;
}

function showNormalClearCert(){
  var mask = ensureCertModal();
  var body = mask.querySelector('#cert-modal-body');
  if (body) body.innerHTML = certHtml();
  mask.hidden = false;
}

function closeCertModal(){
  if (CERT_MODAL) CERT_MODAL.hidden = true;
}

function renderCertPage(){
  var host = E('cert-page-body');
  if (host) host.innerHTML = certHtml();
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

  if (infoPage === 'ach') updateAchievementsView();

  if (infoPage === 'stats'){
    /* 统计每帧刷新，乘区每秒更新一次。 */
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
  /* 只抽已经打到的关卡台词：否则 0 关就能刷出终盘 Boss 的台词（剧透） */
  var best = Math.min(BOSS_COUNT, gameState.incursion.bestStageEver | 0);
  for (var i = 0; i < best; i++){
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
  setText(E('info-log-total'), String(BOSS_COUNT));

  var q = E('info-log-quip');
  if (q && (force || !infoRefs.quip)){
    infoRefs.quip = infoRandomQuip();
    q.textContent = infoRefs.quip;
  }
}

/* ---------- 数值明细 ---------- */
function infoDetailMetrics(){
  var totals = getTotals();
  var rows = multRows(totals);
  var normal = nguEffects();
  function nguText(key){
    return '普通 NGU ×' + fmtMult(1 + normal[key] / 100) + ' · 邪恶 NGU ×' + fmtMult(evilEnergyNguMul(key)) + '（独立乘区）';
  }
  var by = {};
  for (var i = 0; i < rows.length; i++) by[rows[i].label] = rows[i];

  return [
    { key:'atk',    name:'总攻击力',     base: fmt(totals.rawAtk) + ' × Number ' + fmtMult(totals.number) + ' · ' + nguText('atkPct'), row: by['主线攻击'] },
    { key:'def',    name:'总防御力',     base: fmt(totals.rawDef) + ' × Number ' + fmtMult(totals.number) + ' · ' + nguText('atkPct'), row: by['主线防御'] },
    { key:'drop',   name:'掉落率',       base:'地图基础掉率 · ' + nguText('luckPct'), row: by['冒险掉率'] },
    { key:'trainNgu', name:'基础修行悟性', base:nguText('trainPct'), row:by['基础修行悟性'] },
    { key:'resonate', name:'异变共鸣', base:nguText('resonatePct'), row:by['异变共鸣'] },
    { key:'evilSet', name:'畜生界收集套·邪恶 NGU 速度', base:'套装独立乘区', row:by['畜生界收集套·邪恶 NGU 速度'] },
    { key:'engu',   name:'灵力 NGU 速度', base:fmtRate(energyPowerEff()) + ' 灵力效率', row: by['灵力 NGU 速度'] },
    { key:'mngu',   name:'魔力 NGU 速度', base:fmtRate(magicPowerEff()) + ' 魔力效率', row: by['魔力 NGU 速度'] },
    { key:'exp',    name:'EXP 倍率',     base:'×1.00', row: by['EXP 获取'] },
    { key:'money',  name:'赛钱产出倍率', base:'怀表流速、倍率与本轮进度', row: by['赛钱产出'] },
    { key:'adv',    name:'冒险力量 / 韧性', base:'冒险基底与装备 · ' + nguText('advPct'), row: by['冒险力量 / 韧性'] },
    { key:'wish',   name:'奇迹研发速度', base:'三资源研究池', row: by['奇迹研发速度'] },
    { key:'hack',   name:'隙间微调速度', base:'信仰效率', row: by['隙间微调速度'] },
    { key:'blood',  name:'红雾仪式产出', base:'各仪式基础产出', row: by['红雾仪式产出'] },
    { key:'bloodspd', name:'红雾仪式充能', base: fmtRate(magicPowerEff()) + ' 魔力效率', row: by['红雾仪式充能'] },
    { key:'digger', name:'寻宝队效率',   base:'各寻宝机运行等级', row: by['寻宝队效率'] }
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
    var rowRefs = { total: null, base: null, parts: [] };

    html += '<div class="detail-block" data-metric="' + metric.key + '">' +
              '<div class="detail-head"><span>' + metric.name + '</span>' +
                '<b data-k="total">×1.00</b></div>' +
              '<div class="detail-base">基础：<b data-k="base">—</b></div>' +
              '<div class="detail-base">' + escapeHtml(metric.row.note) + '</div>' +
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
    setText(refs.total, multFinalText(row));

    for (var s = 0; s < refs.parts.length; s++){
      var v = row.parts[s];
      setText(refs.parts[s], multCellText(row, s));
      refs.parts[s].classList.toggle('up', v > 0.05);
      refs.parts[s].classList.toggle('down', v < -0.05);
    }
  }
}

/* =========================================================
   v0.25.0：幻想乡成就奖杯墙（36 项 / 6 大类）
   · 老档自动追溯：init / 导入 / 首次导出奖励后静默扫描，达标即点亮并补发 AP
   · 新达成：右上角 3.5 秒复古金色横幅（不阻塞点击）
   · AP 奖励为固定值（25 / 60 / 150），不吃邪恶难度 AP ×1.5 与三币大丰收，保证总计 2,070
   ========================================================= */
function normalBestStageEver(){
  var ns = gameState.normalStash || {};
  var n = Math.max(0, Math.floor(numOr(ns.bestStage, 0)));
  if (!(typeof isEvil === 'function' && isEvil())){
    n = Math.max(n, Math.floor(numOr(gameState.incursion && gameState.incursion.bestStageEver, 0)));
  }
  return n;
}

function anyNumberEver(){
  var mx = 1;
  if (gameState.rebirth) mx = Math.max(mx, numOr(gameState.rebirth.number, 1));
  if (gameState.normalStash) mx = Math.max(mx, numOr(gameState.normalStash.number, 1));
  if (gameState.evil) mx = Math.max(mx, numOr(gameState.evil.number, 1));
  if (gameState.challenge && isFinite(gameState.challenge.savedNumber)) mx = Math.max(mx, numOr(gameState.challenge.savedNumber, 1));
  if (gameState.stats) mx = Math.max(mx, numOr(gameState.stats.bestNumber, 1));
  return mx;
}

function countCollectionLv100(){
  var col = gameState.collection || {};
  var n = 0;
  for (var k in col){
    if (!Object.prototype.hasOwnProperty.call(col, k)) continue;
    if (numOr(col[k], 0) >= EQUIP_MAX_LEVEL) n++;
  }
  return n;
}

function hasAnyLv100Equip(){
  if (countCollectionLv100() > 0) return true;
  var inv = gameState.inventory;
  if (!inv) return false;
  for (var s in inv.equipped){
    var it = inv.equipped[s];
    if (it && it.kind !== 'stone' && (it.level | 0) >= EQUIP_MAX_LEVEL) return true;
  }
  var bag = inv.bag || [];
  for (var i = 0; i < bag.length; i++){
    var b = bag[i];
    if (b && b.kind !== 'stone' && (b.level | 0) >= EQUIP_MAX_LEVEL) return true;
  }
  var ov = inv.overflow || [];
  for (var o = 0; o < ov.length; o++){
    var oi = ov[o];
    if (oi && oi.kind !== 'stone' && (oi.level | 0) >= EQUIP_MAX_LEVEL) return true;
  }
  return false;
}

function countGraduatedSets(){
  var n = 0;
  for (var k in gameState.setBonus) if (gameState.setBonus[k] === true) n++;
  return n;
}

function titanKillsAt(idx){
  var t = TITANS[idx];
  return t ? Math.max(0, intOf(titanState(t).kills)) : 0;
}

function anyNormalNguLv(need){
  for (var i = 0; i < NGU_DEFS.length; i++){
    var st = gameState.ngu && gameState.ngu[NGU_DEFS[i].id];
    if (st && Math.max(0, intOf(st.level)) >= need) return true;
  }
  return false;
}

function anyEvilNguLv(need){
  var ev = gameState && gameState.evil;
  if (!ev || !ev.ngus) return false;
  var lvMap = ev.ngus.lv || {};
  for (var id in lvMap){
    if (!Object.prototype.hasOwnProperty.call(lvMap, id)) continue;
    if (Math.max(0, intOf(lvMap[id])) >= need) return true;
  }
  return false;
}

function bloodCastCount(){
  return Math.max(0, intOf(gameState.stats && gameState.stats.totalRituals));
}

function cardsUsedCount(){
  var c = gameState.cards || {};
  return Math.max(0, intOf(c.castCount)) + Math.max(0, intOf(c.yeetCount));
}

function cookMealsEaten(){
  return Math.max(0, intOf(gameState.cooking && gameState.cooking.mealsEaten));
}

function anyEvilHackLv100(){
  for (var i = 0; i < EVIL_HACKS.length; i++){
    if (evilHackLv(EVIL_HACKS[i].id) >= 100) return true;
  }
  return false;
}

/* ---------- 36 项成就判定（与 TROPHIES 一一对应） ---------- */
var TROPHY_CHECKS = {
  /* ① 推图历程 */
  ach_stage_1:      function(){ return normalBestStageEver() >= 1; },
  ach_stage_50:     function(){ return normalBestStageEver() >= 50; },
  ach_stage_100:    function(){ return normalBestStageEver() >= 100; },
  ach_stage_175:    function(){ return normalBestStageEver() >= 175; },
  ach_stage_250:    function(){ return normalBestStageEver() >= 250; },
  ach_evil_25:      function(){ return evilBestStageHist() >= 25; },

  /* ② 轮回与修行 */
  ach_rebirth_1:    function(){ return Math.max(0, intOf(gameState.rebirth && gameState.rebirth.count)) >= 1; },
  ach_rebirth_25:   function(){ return Math.max(0, intOf(gameState.rebirth && gameState.rebirth.count)) >= 25; },
  ach_rebirth_100:  function(){ return Math.max(0, intOf(gameState.rebirth && gameState.rebirth.count)) >= 100; },
  ach_num_1e6:      function(){ return anyNumberEver() >= 1e6; },
  ach_num_1e30:     function(){ return anyNumberEver() >= 1e30; },
  ach_evil_googol:  function(){ return evilBestStageHist() >= 5; },

  /* ③ 装备与泰坦 */
  ach_lv100_1:      function(){ return hasAnyLv100Equip(); },
  ach_lv100_25:     function(){ return countCollectionLv100() >= 25; },
  ach_set_3:        function(){ return countGraduatedSets() >= 3; },
  ach_titan_1:      function(){ return titanKillsAt(0) >= 1; },
  ach_titan_10:     function(){ return titanKillsAt(9) >= 1; },
  ach_titan_11:     function(){ return titanKillsAt(10) >= 1; },

  /* ④ 系统大师 */
  ach_ngu_1000:     function(){ return anyNormalNguLv(1000); },
  ach_blood_1:      function(){ return bloodCastCount() >= 10; },
  ach_quest_25:     function(){ return Math.max(0, intOf(gameState.quests && gameState.quests.completed)) >= 25; },
  ach_card_25:      function(){ return cardsUsedCount() >= 25; },
  ach_wish_10:      function(){ return wishAllLevelSum() >= 10; },
  ach_acc_5:        function(){ return (typeof trinketSlotCount === 'function') && trinketSlotCount() >= 5; },

  /* ⑤ 邪恶征途 */
  ach_evil_enter:   function(){ return evilBestStageHist() >= 1; },
  ach_engu_100:     function(){ return anyEvilNguLv(100); },
  ach_cook_1:       function(){ return cookMealsEaten() >= 1; },
  ach_cook_glow:    function(){ return !!achFlag('cookedGlow') || Math.max(0, intOf(gameState.cooking && gameState.cooking.glowMealsEaten)) >= 1; },
  ach_ehack_100:    function(){ return anyEvilHackLv100(); },
  ach_evil_chal_all:function(){ return (typeof evilKingCertOn === 'function') && evilKingCertOn(); },

  /* ⑥ 幻想乡彩蛋 */
  ach_egg_save:     function(){ return !!achFlag('savedOnce') || (gameState.firstExportRewarded === true) || Math.max(0, intOf(gameState.stats && gameState.stats.manualSaves)) >= 1; },
  ach_egg_help:     function(){ return !!achFlag('openedHelp') || Math.max(0, intOf(gameState.stats && gameState.stats.helpClicks)) >= 1; },
  ach_egg_trash:    function(){ return !!achFlag('trashedItem') || Math.max(0, intOf(gameState.stats && gameState.stats.trashUsed)) >= 1; },
  ach_egg_loadout:  function(){ return !!achFlag('usedLoadout') || Math.max(0, intOf(gameState.stats && gameState.stats.loadoutUsed)) >= 1; },
  ach_egg_cook_50:  function(){ return cookMealsEaten() >= 50; },
  ach_egg_offline:  function(){ return !!achFlag('offlineHour') || numOr(gameState.stats && gameState.stats.maxOfflineSec, 0) >= 3600; }
};

/* ---------- 奖杯墙事件埋点 flags ---------- */
function achFlag(key){
  var a = gameState && gameState.achievements;
  return !!(a && a.flags && a.flags[key] === true);
}

/** 打上一次性彩蛋标记（手动保存 / 帮助按钮 / 垃圾桶 / 一键换装 / 离线 ≥1h / 发光料理） */
function markAchFlag(key){
  if (!gameState) return;
  if (!gameState.achievements || typeof gameState.achievements !== 'object') gameState.achievements = { unlocked:{}, flags:{} };
  if (!gameState.achievements.flags || typeof gameState.achievements.flags !== 'object') gameState.achievements.flags = {};
  gameState.achievements.flags[key] = true;
}

/** 奖杯 AP 固定入账（不吃 AP 倍率，保证 36 项合计恰好 2,070 AP） */
function grantTrophyApRaw(n){
  n = Math.floor(numOr(n, 0));
  if (!(n > 0)) return 0;
  var s = sellout();
  s.ap = apNow() + n;
  return n;
}

/** 复古金色小横幅：3.5 秒，右上角滑出，不阻塞点击 */
function trophyToast(def){
  if (!def) return;
  var host = E('trophy-toasts');
  if (!host){
    host = document.createElement('div');
    host.id = 'trophy-toasts';
    host.className = 'trophy-toasts';
    document.body.appendChild(host);
  }
  var tier = trophyTierOf(def);
  var node = document.createElement('div');
  node.className = 'trophy-toast tier-' + (def.tier || 'bronze');
  node.innerHTML =
    '<span class="tro-toast-tier">' + tier.name + '</span>' +
    '<span class="tro-toast-main"><b>成就达成</b> · ' + def.name + '</span>' +
    '<span class="tro-toast-ap">+' + tier.points + ' 点 · +' + tier.ap + ' AP</span>';
  host.appendChild(node);
  requestAnimationFrame(function(){ node.classList.add('show'); });
  setTimeout(function(){
    node.classList.remove('show');
    setTimeout(function(){
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 500);
  }, 3500);
}

/**
 * 扫描并点亮所有已达标奖杯（v0.25.0 的成就奖杯墙，36 项）。
 * silent=true 用于读档 / 导入时的老档追溯：不逐项弹横幅，改为一条汇总提示；
 * silent=false 用于平时（约每秒 / 关键事件后）：新解锁逐项弹 3.5 秒复古金色横幅。
 */
function checkAchievements(silent){
  if (!gameState.achievements || typeof gameState.achievements !== 'object') gameState.achievements = { unlocked:{}, flags:{} };
  if (!gameState.achievements.unlocked || typeof gameState.achievements.unlocked !== 'object') gameState.achievements.unlocked = {};
  if (!gameState.achievements.flags || typeof gameState.achievements.flags !== 'object') gameState.achievements.flags = {};
  var u = gameState.achievements.unlocked;
  var newly = [], apGain = 0, ptsGain = 0;

  for (var i = 0; i < TROPHIES.length; i++){
    var def = TROPHIES[i];
    if (!def || !def.id || u[def.id]) continue;
    var fn = TROPHY_CHECKS[def.id];
    if (!fn) continue;
    var ok = false;
    try { ok = !!fn(); } catch (e){ ok = false; }
    if (!ok) continue;
    u[def.id] = Date.now();
    var tier = trophyTierOf(def);
    var got = grantTrophyApRaw(tier.ap);
    apGain += got;
    ptsGain += tier.points;
    newly.push(def);
  }
  if (!newly.length) return 0;

  if (silent){
    if (typeof pushLog === 'function') pushLog('已自动追溯解锁 ' + newly.length + ' 项成就，补发 ' + apGain + ' AP！（+' + ptsGain + ' 成就点）', 'good');
    /* 不逐项刷屏：延迟一条汇总提示（读档 / 导入完成后才弹） */
    setTimeout(function(){
      try { if (typeof toast === 'function') toast('已自动追溯解锁 ' + newly.length + ' 项成就，补发 ' + apGain + ' AP！'); } catch (e){ /* 忽略 */ }
    }, 900);
  } else {
    for (var j = 0; j < newly.length; j++) trophyToast(newly[j]);
  }
  return newly.length;
}

/** 兼容别名（内部旧调用 / 调试用） */
function checkTrophies(silent){ return checkAchievements(silent); }

/* ---------- 奖杯墙界面 ---------- */
var TROPHY_REFS = { built:false, cards:{}, cats:{}, filtersBound:false };
var trophyFilter = 'all';

function setTrophyFilter(f){ trophyFilter = f || 'all'; updateTrophyView(); }

function buildTrophyUI(){
  var host = E('tro-cats');
  if (!host) return;

  /* 分类筛选标签：全部 / 6 大分类 */
  var fHost = E('tro-filters');
  if (fHost && !fHost.children.length){
    var fHtml = '<button class="ach-tab on" data-tro-filter="all">全部</button>';
    for (var fc = 0; fc < TROPHY_CATS.length; fc++){
      fHtml += '<button class="ach-tab" data-tro-filter="' + TROPHY_CATS[fc].id + '">' + TROPHY_CATS[fc].name + '</button>';
    }
    fHost.innerHTML = fHtml;
  }
  if (fHost && !TROPHY_REFS.filtersBound){
    TROPHY_REFS.filtersBound = true;
    fHost.addEventListener('click', function(ev){
      var btn = ev.target.closest('button[data-tro-filter]');
      if (!btn) return;
      setTrophyFilter(btn.dataset.troFilter);
    });
  }

  if (TROPHY_REFS.built && host.children.length) return;
  host.innerHTML = '';
  TROPHY_REFS = { built:true, cards:{}, cats:{}, filtersBound:true };

  for (var c = 0; c < TROPHY_CATS.length; c++){
    var cat = TROPHY_CATS[c];
    var list = [];
    for (var i = 0; i < TROPHIES.length; i++) if (TROPHIES[i].cat === cat.id) list.push(TROPHIES[i]);

    var block = document.createElement('div');
    block.className = 'tro-cat';
    block.dataset.cat = cat.id;
    block.innerHTML =
      '<div class="tro-cat-head"><b>' + cat.name + '</b>' +
        '<span class="tro-cat-sum"><b data-f="cnt">0</b> / ' + list.length + '</span></div>' +
      '<div class="tro-cat-bar"><i data-f="fill" style="width:0%"></i></div>' +
      '<div class="tro-grid"></div>';
    host.appendChild(block);
    var grid = block.querySelector('.tro-grid');
    var catRef = { block: block, cnt: block.querySelector('[data-f="cnt"]'), fill: block.querySelector('[data-f="fill"]'), cards: [] };

    for (var j = 0; j < list.length; j++){
      (function(def){
        var tier = trophyTierOf(def);
        var card = document.createElement('div');
        card.className = 'tro-card tier-' + def.tier + ' locked';
        card.dataset.tro = def.id;
        card.innerHTML =
          '<div class="tro-card-top">' +
            '<span class="tro-tier ' + def.tier + '">' + tier.name + '</span>' +
            '<span class="tro-pts">' + tier.points + ' 点 · ' + tier.ap + ' AP</span>' +
          '</div>' +
          '<div class="tro-name">' + def.name + '</div>' +
          '<div class="tro-cond">' + (def.desc || def.cond) + '</div>' +
          (def.flavor ? ('<div class="tro-flavor">「' + def.flavor + '」</div>') : '') +
          '<div class="tro-state" data-f="state">未达成</div>';
        grid.appendChild(card);
        var ref = { node: card, state: card.querySelector('[data-f="state"]'), def: def, tier: tier };
        TROPHY_REFS.cards[def.id] = ref;
        catRef.cards.push(ref);
      })(list[j]);
    }
    TROPHY_REFS.cats[cat.id] = catRef;
  }
}

function updateTrophyView(){
  if (!E('view-trophies')) return;
  if (!TROPHY_REFS.built || !E('tro-cats') || !E('tro-cats').children.length) buildTrophyUI();
  var st = trophyStats();
  setText(E('tro-points'), String(st.points));
  setText(E('tro-count'), String(st.count));
  setText(E('tro-ap'), fmt(st.ap));
  var pass = E('tro-passives');
  if (pass){
    setText(pass,
      '当前被动（全难度永久）：主线与冒险全攻防 ×' + fmtMult(st.mainMul) +
      ' · 全局 EXP ×' + fmtMult(st.expMul) +
      ' · 装备掉落率 ×' + fmtMult(st.dropMul) +
      ' ｜ 每 1 点：主线与冒险全攻防 +2.0% / EXP +1.5% / 掉率 +1.0%（60 点满：×2.20 / ×1.90 / ×1.60）');
  }

  var unlockedMap = (gameState.achievements && gameState.achievements.unlocked) ? gameState.achievements.unlocked : {};
  for (var id in TROPHY_REFS.cards){
    var ref = TROPHY_REFS.cards[id];
    var on = !!unlockedMap[id];
    ref.node.classList.toggle('locked', !on);
    ref.node.classList.toggle('done', on);
    setText(ref.state, on ? ('已达成 · +' + ref.tier.ap + ' AP') : '未达成');
  }
  for (var cid in TROPHY_REFS.cats){
    var cat = TROPHY_REFS.cats[cid];
    cat.block.hidden = (trophyFilter !== 'all' && cid !== trophyFilter);
    var done = 0;
    for (var k = 0; k < cat.cards.length; k++) if (unlockedMap[cat.cards[k].def.id]) done++;
    setText(cat.cnt, String(done));
    setBar(cat.fill, cat.cards.length ? (done / cat.cards.length * 100) : 0, done >= cat.cards.length);
  }
  /* 筛选标签高亮 */
  var fBtns = document.querySelectorAll('#tro-filters [data-tro-filter]');
  for (var fb = 0; fb < fBtns.length; fb++) fBtns[fb].classList.toggle('on', fBtns[fb].dataset.troFilter === trophyFilter);
}

/* 数据驱动收尾：为 36 项奖杯补齐 pts / ap / desc / flavor / check(state)（v0.25.0 实装提示词要求） */
(function(){
  for (var i = 0; i < TROPHIES.length; i++){
    (function(def){
      var tier = trophyTierOf(def);
      def.pts = tier.points;
      def.ap = tier.ap;
      def.desc = def.desc || def.cond || '';
      def.flavor = def.flavor || '';
      def.check = function(state){
        var fn = TROPHY_CHECKS[def.id];
        if (!fn) return false;
        if (!state || state === gameState) return !!fn();
        var prev = gameState;
        gameState = state;
        try { return !!fn(); } catch (e){ return false; } finally { gameState = prev; }
      };
    })(TROPHIES[i]);
  }
})();
