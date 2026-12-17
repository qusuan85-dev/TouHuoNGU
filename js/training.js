/* =========================================================
   js/training.js —— 基础修行 / 异变推图 / 异变轮回 / 经验商店
   （含顶部输入栏、瀑布分流、攻防同步、Boss 战与重生）
   ========================================================= */

/* ---------- Boss 数值：分章节累乘（1~50 关保持原版平滑，51 / 76 / 101 各有一道跨章硬墙） ---------- */
var BOSS_HP_CACHE  = [];

var BOSS_ATK_CACHE = [];

/* ---------- 邪恶难度（Evil Difficulty）1～50 关数值缓存 ----------
   v0.23.0《鬼形兽篇》1～25 关：1 关基准直接写死 HP 3.589e98 / ATK 8.109e91（= 普通 250 关的 10,000 倍）；
   2～25 关每关 HP ×2.55 / ATK ×2.45。
   v0.26.0《虹龙洞篇》26～50 关：26 关相对 25 关跨章 ×25 血 / ×15 攻（HP 5.127e109 / ATK 2.661e102）；
   27～50 关每关 HP ×2.65 / ATK ×2.55，50 关 HP 7.375e119 / ATK 1.521e112。
   邪恶基础修行的能耗 ×1000 与攻防收益 ×1e6 分别在 formulas.js 的 levelCost() / getTotals() 里处理。 */
var EVIL_HP_CACHE  = [];

var EVIL_ATK_CACHE = [];

var EVIL_BASE_HP  = 3.589e98;

var EVIL_BASE_ATK = 8.109e91;

var EVIL_HP_STEP  = 2.55;

var EVIL_ATK_STEP = 2.45;

var EVIL2_HP_STEP  = 2.65;

var EVIL2_ATK_STEP = 2.55;

/** 惰性构建邪恶 1～50 关 HP / ATK 表（只由 bossMaxHp / bossAtk 在邪恶难度下触发） */
function buildEvilBossTables(){
  EVIL_HP_CACHE  = [0];
  EVIL_ATK_CACHE = [0];
  var hp = EVIL_BASE_HP;
  var atk = EVIL_BASE_ATK;
  for (var s = 1; s <= EVIL_BOSS_COUNT; s++){
    if (s > 1){
      if (s === 26){
        /* 虹龙洞篇跨章墙：相对 25 关 ×25 血 / ×15 攻 */
        hp  *= 25;
        atk *= 15;
      } else if (s <= 25){
        hp  *= EVIL_HP_STEP;
        atk *= EVIL_ATK_STEP;
      } else {
        hp  *= EVIL2_HP_STEP;
        atk *= EVIL2_ATK_STEP;
      }
    }
    EVIL_HP_CACHE[s]  = hp;
    EVIL_ATK_CACHE[s] = atk;
  }
}

function buildBossTables(){
  BOSS_HP_CACHE  = [0];
  BOSS_ATK_CACHE = [0];
  var hp = 100;
  var atk = 12;
  for (var s = 1; s <= BOSS_COUNT; s++){
    if (s > 1){
      /* 跨章跳变拆成「硬跳 + 4 关平摊」：
         101 / 126 的额外倍率从 50/30、60/35 降到 20/12、24/14，
         被扣下的 ×2.5 均摊到紧接的 4 关（每关 ×2.5^(1/4) ≈ ×1.257） */
      var spread = Math.pow(2.5, 0.25);
      if (s === 51){ hp *= 4;   atk *= 3.5; }   // 永夜抄入门跨章盾
      if (s === 76){ hp *= 8;   atk *= 6;   }   // 风神录爬山跨章盾
      if (s === 101){ hp *= 20; atk *= 12;  }   // 地灵殿里世界跳档（原 50/30）
      if (s === 126){ hp *= 24; atk *= 14;  }   // 星莲船飞天跳档（原 60/35）
      if (s === 151){ hp *= 25; atk *= 15;  }   // 神灵庙地下跳档（×2.5 平摊到 152~155）
      if ((s > 101 && s <= 105) || (s > 126 && s <= 130) || (s > 151 && s <= 155)){ hp *= spread; atk *= spread; }
      /* 77~100 由 2.02 / 1.95 放缓到 1.96 / 1.90，压缩风神录段约一半血量增幅 */
      /* v0.21.0：176~200《辉针城篇》的步进比神灵庙段再抬一档（2.28 / 2.18 → 2.32 / 2.22） */
      /* 201~225《绀珠传篇》2.36 / 2.26；226~250《天空璋篇》2.40 / 2.30 */
      var hpStep  = s <= 50 ? 1.85 : s <= 75 ? 1.92 : s <= 100 ? 1.96 : s <= 125 ? 2.15 : s <= 150 ? 2.25 : s <= 175 ? 2.28 : s <= 200 ? 2.32 : s <= 225 ? 2.36 : 2.40;
      var atkStep = s <= 50 ? 1.80 : s <= 75 ? 1.86 : s <= 100 ? 1.90 : s <= 125 ? 2.08 : s <= 150 ? 2.16 : s <= 175 ? 2.18 : s <= 200 ? 2.22 : s <= 225 ? 2.26 : 2.30;
      hp  *= hpStep;
      atk *= atkStep;

      /* 天空璋跨章墙：226 关相对 225 关直接 ×25（血）/ ×15（攻）；
         227~230 把跨章多出来的 ×2.5 / ×2.0 拆成 ×1.257 / ×1.189 平摊上去；
         231 起恢复常规步进 2.40 / 2.30。 */
      if (s === 226){ hp *= 25 / hpStep; atk *= 15 / atkStep; }
      if (s > 226 && s <= 230){ hp *= 1.257; atk *= 1.189; }

      /* 绀珠传跨章墙：201 关不吃常规步进，相对 200 关直接 ×25（血）/ ×15（攻）；
         202~205 再把跨章多出来的 ×2.5 / ×2.0 拆成 ×1.257 / ×1.189 平摊上去。
         注意：本段的常规步进是 2.36 / 2.26（见上），不沿用辉针城那套。 */
      if (s === 201){ hp *= 25 / hpStep; atk *= 15 / atkStep; }
      if (s > 201 && s <= 205){ hp *= 1.257; atk *= 1.189; }

      /* 辉针城跨章墙：176 关的「上一关 ×25（血）/ ×15（攻）」是含本关步进在内的总量，
         所以先除掉自己那一步，再乘目标值；剩下的 ×2.5 / ×2.0 拆成 ×1.257 / ×1.189 平摊到 177~180。 */
      if (s === 176){ hp *= 25 / hpStep; atk *= 15 / atkStep; }
      if (s > 176 && s <= 180){ hp *= 1.257; atk *= 1.189; }
    }
    BOSS_HP_CACHE[s]  = Math.floor(hp);
    BOSS_ATK_CACHE[s] = Math.floor(atk);
  }
}

/**
 * 指定关卡 Boss 满血。difficulty 缺省时按当前全局难度（isEvil()）；
 * v0.24.1（审计 P1-02）：读档清洗时必须显式传入「目标存档难度」，
 * 不能拿当前全局难度去查表——跨难度导入会补错关卡的满血。
 */
function bossMaxHp(stage, difficulty){
  var evilMode = (difficulty != null) ? (difficulty === 'evil') : isEvil();
  if (evilMode){
    if (!EVIL_HP_CACHE.length) buildEvilBossTables();
    var en = Math.max(1, Math.min(EVIL_BOSS_COUNT, stage | 0));
    return EVIL_HP_CACHE[en];
  }
  if (!BOSS_HP_CACHE.length) buildBossTables();
  var n = Math.max(1, Math.min(BOSS_COUNT, stage | 0));
  return BOSS_HP_CACHE[n];
}

/** 指定关卡 Boss 攻击（difficulty 口径同 bossMaxHp） */
function bossAtk(stage, difficulty){
  var evilMode = (difficulty != null) ? (difficulty === 'evil') : isEvil();
  if (evilMode){
    if (!EVIL_ATK_CACHE.length) buildEvilBossTables();
    var en = Math.max(1, Math.min(EVIL_BOSS_COUNT, stage | 0));
    return EVIL_ATK_CACHE[en];
  }
  if (!BOSS_ATK_CACHE.length) buildBossTables();
  var n = Math.max(1, Math.min(BOSS_COUNT, stage | 0));
  return BOSS_ATK_CACHE[n];
}

function bossAt(stage){
  if (isEvil()){
    var ei = Math.max(0, Math.min(EVIL_BOSSES.length - 1, (stage | 0) - 1));
    return EVIL_BOSSES[ei];
  }
  var i = Math.max(0, Math.min(BOSS_COUNT - 1, (stage | 0) - 1));
  return BOSSES[i];
}

function currentBoss(){
  return bossAt(gameState.incursion.stage);
}

/** 玩家最大血量 = (100 + 总防御 × 10) × (1 + Boss 战防御加成) */
function playerMaxHp(){
  var eq = equipBonus();
  return Math.floor(Math.min(Number.MAX_VALUE, (100 + getTotals().def * 10) * (1 + eq.bossDefPct / 100)));
}

/** Boss 战里的玩家攻击（含装备加成） */
function bossFightAtk(){
  var eq = equipBonus();
  return Math.min(Number.MAX_VALUE, getTotals().atk * (1 + eq.bossAtkPct / 100));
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
    /* v0.21.4：倒地只能靠自然回血（非战斗每秒 20%）爬起来。
       以前静默开战会直接给 1 点血，等于绕过了回血节奏；现在两条分支都只提示、不开战。 */
    if (!silent) toast('血量不足，等待灵力恢复');
    return;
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

/** 历史首杀奖励：1~3 关 1 EXP；4~10 关 n-2；辉针城 176~200 关 620 → 1,200 EXP；绀珠传 201~225 关 1,250 → 2,400 EXP；天空璋 226~250 关 2,500 → 4,800 EXP */
function bossExpFirst(stage){
  if (isEvil()) return evilBossExpFirst(stage);
  var n = Math.max(1, stage | 0);
  if (n >= 226) return Math.round(2500 + (Math.min(n, 250) - 226) * 2300 / 24);
  if (n >= 201) return Math.round(1250 + (Math.min(n, 225) - 201) * 1150 / 24);
  if (n >= 176) return Math.round(620 + (Math.min(n, 200) - 176) * (1200 - 620) / 24);
  return n <= 4 ? 1 : Math.max(1, Math.floor(n * 0.6));
}

/** 本轮重打奖励：1~3 关 0 EXP；4~10 关 max(1, floor((n-3)/2))；辉针城按首杀的 15%（90~180 EXP）；绀珠传 15%（188~360）；天空璋 15%（375~720） */
function bossExpRebirth(stage){
  if (isEvil()) return evilBossExpRebirth(stage);
  var n = Math.max(1, stage | 0);
  if (n >= 226) return Math.round(bossExpFirst(n) * 0.15);
  if (n >= 201) return Math.round(bossExpFirst(n) * 0.15);
  if (n >= 176) return Math.max(90, Math.min(180, Math.round(bossExpFirst(n) * 0.15)));
  return n <= 4 ? 0 : Math.max(1, Math.floor((n - 4) / 4));
}

/** 邪恶首杀基础 EXP：1～25 关 5,000 → 10,000；26～50 关 10,500 → 22,500（每关 +500；再乘 expGainMul() 里的邪恶 ×2.5 等） */
function evilBossExpFirst(s){
  var n = Math.max(1, Math.min(EVIL_BOSS_COUNT, s | 0));
  if (n >= 26) return 10000 + (n - 25) * 500;
  return Math.round(5000 + (n - 1) * 5000 / 24);
}

/** 邪恶本轮重打奖励：首杀的 15%（1 关 750 → 25 关 1,500 → 50 关 3,375） */
function evilBossExpRebirth(s){
  return Math.round(evilBossExpFirst(s) * 0.15);
}

/** 结算一关击杀奖励，返回获得的 EXP */
function awardBossKill(stage){
  var inc = gameState.incursion;
  var evilNow = isEvil();
  /* 邪恶难度首杀记录 key 加 'e' 前缀（'e1'..'e50'），避免与普通 1～50 关撞车；普通难度保持纯数字（老档兼容） */
  var killKey = evilNow ? ('e' + stage) : stage;
  var firstEver = !inc.killsEver[killKey];
  var firstThis = !inc.killsThisRebirth[killKey];

  /* 先算奖励并校验，确认能安全入账后再写首杀记录：
     否则一次溢出会留下"记了首杀却没给奖励"的半提交状态。 */
  var baseGain = 0;
  if (firstEver) baseGain = bossExpFirst(stage);
  else if (firstThis) baseGain = bossExpRebirth(stage);

  var gain = 0;
  if (baseGain > 0){
    var raw = baseGain * expGainMul();
    if (isFinite(raw) && raw > 0) gain = Math.floor(clampNum(raw, NUM_MAX));
  }
  /* 余额余量：入账后必须仍然是有限数 */
  var room = Math.min(NUM_MAX - gameState.exp.current, NUM_MAX - gameState.exp.total);
  if (!isFinite(room) || room < 0) room = 0;
  if (gain > room) gain = Math.floor(room);
  if (!(gain > 0)) gain = 0;

  /* 校验通过：首杀记录与奖励一次性提交 */
  inc.killsEver[killKey] = true;
  inc.killsThisRebirth[killKey] = true;

  /* 历史首杀额外送 AP（每关只有一次） */
  if (firstEver){
    addAp(AP_BOSS_FIRST);
    pushLog((evilNow ? '邪恶第 ' : '第 ') + stage + ' 关历史首杀：+' + AP_BOSS_FIRST + ' AP', 'good');
  }

  /* v0.26.0：邪恶第 30～50 关历史首杀一次性奖励虹龙币：50 + (stage - 30) × 5 MC（共 21 关合计 2,100 MC） */
  if (evilNow && firstEver && stage >= 30 && stage <= 50 && typeof marketAddCoins === 'function'){
    var mcFirst = 50 + (stage - 30) * 5;
    var mcGot = marketAddCoins(mcFirst);
    if (mcGot > 0) pushLog('邪恶第 ' + stage + ' 关历史首杀：+' + mcGot + ' 虹龙币（MC）', 'good');
  }

  if (gain > 0){
    gameState.exp.current = clampNum(gameState.exp.current + gain, NUM_MAX);
    gameState.exp.total = clampNum(gameState.exp.total + gain, NUM_MAX);
  }

  if (stage > inc.bestStageThisRebirth) inc.bestStageThisRebirth = stage;

  challengeCheckProgress(stage);

  if (stage > inc.bestStageEver){
    var prevBest = inc.bestStageEver;
    inc.bestStageEver = stage;

    /* —— v0.23.0：邪恶难度《鬼形兽篇》里程碑（只广播邪恶节点，绝不触发普通难度的解锁 / 回满资源逻辑） —— */
    if (evilNow){
      /* evil.bestStage 同步为实时最高关（离开邪恶难度时还会再写回一次） */
      if (inc.bestStageEver > gameState.evil.bestStage) gameState.evil.bestStage = inc.bestStageEver;
      /* v0.25.0：evilBestStage 镜像同步（邪恶微调 15 关 / 邪恶奇迹 18 关解锁判定） */
      gameState.evilBestStage = Math.max(numOr(gameState.evilBestStage, 0), gameState.evil.bestStage);
      if (inc.bestStageEver >= 3 && prevBest < 3){
        pushLog('——【邪恶 NGU（Evil NGU）】正式解锁！独立乘区，普通与邪恶难度双向永久生效！', 'good');
        toast('邪恶 NGU 已解锁');
      }
      if (inc.bestStageEver >= 5 && prevBest < 5){
        pushLog('——邪恶第 5 关突破 1e100（Googol）血量门槛', 'good');
      }
      if (inc.bestStageEver >= 7 && prevBest < 7){
        pushLog('——【Zone 31：赛之河原·三途川岸】正式解锁！', 'good');
        toast('新地图：赛之河原·三途川岸');
      }
      if (inc.bestStageEver >= 10 && prevBest < 10){
        pushLog('——【邪恶专属挑战（Evil Challenges）】正式解锁！', 'good');
        toast('邪恶专属挑战已解锁');
      }
      if (inc.bestStageEver >= 16 && prevBest < 16){
        pushLog('——【Zone 32：灵长园·畜生界】正式解锁！', 'good');
        toast('新地图：灵长园·畜生界');
      }
      if (inc.bestStageEver >= 25 && prevBest < 25){
        pushLog('——【11 号泰坦：骊驹早鬼】与【Zone 33：劲牙组演武场】正式解锁！下一关开启邪恶第二章《虹龙洞篇》。', 'good');
        toast('新泰坦：骊驹早鬼 · 新地图：劲牙组演武场');
      }
      /* v0.26.0：邪恶第二章《虹龙洞篇》（26～50 关）解锁节点 */
      if (inc.bestStageEver >= 26 && prevBest < 26){
        pushLog('——【邪恶第二章《虹龙洞篇》】正式开启！（邪恶第 26～50 关：山麓黑市、天狗财团与虹龙洞深渊）', 'good');
        toast('《虹龙洞篇》开启');
      }
      if (inc.bestStageEver >= 30 && prevBest < 30){
        pushLog('——【能力卡黑市（Ability Card Black Market）】正式解锁！（左侧导航新增页签：用虹龙币买断 / 强化 10 张能力卡，卡槽初始 3 个）', 'good');
        toast('能力卡黑市已解锁');
      }
      if (inc.bestStageEver >= 32 && prevBest < 32){
        pushLog('——【Zone 34：妖怪之山·暗黑自由市场】正式解锁！', 'good');
        toast('新地图：妖怪之山·暗黑自由市场');
      }
      if (inc.bestStageEver >= 40 && prevBest < 40){
        pushLog('——【Zone 35：天狗财团·虹龙矿道】正式解锁！（可刷 Tier ⅩⅤ 灵石与 evil_misc2 套装部件）', 'good');
        toast('新地图：天狗财团·虹龙矿道');
      }
      if (inc.bestStageEver >= 50 && prevBest < 50){
        pushLog('——【12 号泰坦：姬虫百百世】与【Zone 36：虹龙洞最深矿坑】正式解锁！邪恶第二章《虹龙洞篇》制霸！（每 110 分钟可赢取 Tier ⅩⅥ 灵石与 +100 虹龙币；邪恶第三章《兽王园篇》敬请期待！）', 'good');
        toast('新泰坦：姬虫百百世 · 新地图：虹龙洞最深矿坑');
      }
    }

    /* —— 普通难度里程碑（邪恶难度下整段跳过，保证普通 1～250 的解锁逻辑逐位不变） —— */
    if (!evilNow){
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
    /* v0.21.3：绀珠传篇四个解锁节点（只做广播；页签与地图的实际开放各自读 bestStageEver / zone.unlockStage） */
    /* v0.22.0：天空璋篇四个解锁节点（226 开篇 / 228 四季卡牌 / 232 Zone 28 / 241 Zone 29 / 250 10 号泰坦 + Zone 30） */
    if (inc.bestStageEver >= 226 && prevBest < 226){
      pushLog('——第 226 关《天空璋篇》正式开启：四季错乱与后户秘神的终局拉开了帷幕', 'good');
      toast('《天空璋篇》开启');
    }
    if (inc.bestStageEver >= 228 && prevBest < 228){
      pushLog('——【四季卡牌（Cards）】正式解锁！（左侧导航新增页签：凝聚四季卡牌，献祭入库换永久乘区）', 'good');
      toast('四季卡牌已解锁');
    }
    if (inc.bestStageEver >= 232 && prevBest < 232){
      pushLog('——【28 号冒险地图：四季狂乱之森】正式解锁！', 'good');
      toast('新地图：四季狂乱之森');
    }
    if (inc.bestStageEver >= 241 && prevBest < 241){
      pushLog('——【29 号冒险地图：后户之国】正式解锁！', 'good');
      toast('新地图：后户之国');
    }
    if (inc.bestStageEver >= 250 && prevBest < 250){
      pushLog('——【10 号泰坦：摩多罗隐岐奈】与【30 号冒险地图：秘神之门】正式解锁！（普通难度主线圆满收官，「邪恶难度 Evil Difficulty」入场券已到手）', 'good');
      toast('新泰坦：摩多罗隐岐奈 · 新地图：秘神之门');
    }
    if (inc.bestStageEver >= 203 && prevBest < 203){
      pushLog('——【幻想乡委托板（Quests & QP 商店）】正式解锁！（左侧导航新增页签）', 'good');
      toast('幻想乡委托板已解锁');
    }
    if (inc.bestStageEver >= 207 && prevBest < 207){
      pushLog('——【25 号冒险地图：梦境世界】正式解锁！', 'good');
      toast('新地图：梦境世界');
    }
    if (inc.bestStageEver >= 216 && prevBest < 216){
      pushLog('——【26 号冒险地图：静海·月球都市】正式解锁！', 'good');
      toast('新地图：静海·月球都市');
    }
    if (inc.bestStageEver >= 225 && prevBest < 225){
      pushLog('——【9 号泰坦：赫卡提亚·拉碧斯拉祖利】与【27 号冒险地图：地狱三界月】正式解锁！（第 226 关《天空璋篇》正式开启！）', 'good');
      toast('新泰坦：赫卡提亚 · 新地图：地狱三界月');
    }
    /* v0.21.1：辉针城篇四个解锁节点 */
    if (inc.bestStageEver >= TSUKU_UNLOCK_STAGE && prevBest < TSUKU_UNLOCK_STAGE){
      pushLog('付丧灵气已解锁（左侧导航新增页签）', 'good');
      toast('付丧灵气已解锁');
    }
    if (inc.bestStageEver >= 182 && prevBest < 182){
      pushLog('冒险地图「逆转溪流」（22 号区）已解锁', 'good');
      toast('新地图：逆转溪流');
    }
    if (inc.bestStageEver >= 191 && prevBest < 191){
      pushLog('冒险地图「倒悬辉针城」（23 号区）已解锁', 'good');
      toast('新地图：倒悬辉针城');
    }
    if (inc.bestStageEver >= 200 && prevBest < 200){
      pushLog('8 号泰坦「堀川雷鼓」与「和太鼓异空间」（24 号区）已解锁', 'good');
      toast('新泰坦：堀川雷鼓');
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
    if (inc.bestStageEver >= 125 && prevBest < 125){
      pushLog('《地灵殿篇》通关：前 125 关贯通——地底太阳熄了，宝船升空了', 'good');
      toast('地灵殿篇通关');
    }
    if (inc.bestStageEver >= 128 && prevBest < 128){
      pushLog('娜兹玲寻宝队已解锁：花赛钱雇老鼠，用赛钱维持运行加成', 'good');
      toast('寻宝队已解锁');
    }
    if (inc.bestStageEver >= 132 && prevBest < 132){
      pushLog('命莲寺境内已开放（16 号冒险地图 · 命莲寺套）', 'good');
      toast('命莲寺境内已开放');
    }
    if (inc.bestStageEver >= 140 && prevBest < 140){
      pushLog('圣辇船甲板已开放（17 号冒险地图 · 圣辇船套）', 'good');
      toast('圣辇船甲板已开放');
    }
    if (inc.bestStageEver >= 153 && prevBest < 153){
      pushLog('小神灵挂件已解锁：把欲望小神灵塞进槽位，重生时固化永久倍率', 'good');
      toast('小神灵挂件已解锁');
    }
    if (inc.bestStageEver >= 157 && prevBest < 157){
      pushLog('命莲寺墓地已开放（19 号冒险地图 · 墓地套）', 'good');
      toast('命莲寺墓地已开放');
    }
    if (inc.bestStageEver >= 166 && prevBest < 166){
      pushLog('梦殿大祀庙已开放（20 号冒险地图 · 大祀庙套）', 'good');
      toast('梦殿大祀庙已开放');
    }
    if (inc.bestStageEver >= 150 && prevBest < 150){
      pushLog('《星莲船篇》通关：前 150 关贯通——宝船落地了，账本翻到了下一座大祀庙', 'good');
      toast('星莲船篇通关');
    }
    if (inc.bestStageEver >= 200 && prevBest < 200){
      pushLog('《辉针城篇》通关：前 200 关贯通——万宝槌的余韵散尽，倒挂的城又正了过来', 'good');
      toast('辉针城篇通关');
    }
    if (inc.bestStageEver >= BOSS_COUNT && prevBest < BOSS_COUNT){
      pushLog('《天空璋篇》通关：全 ' + BOSS_COUNT + ' 关贯通——普通难度圆满收官，后户之门后的邪恶难度正等着你', 'good');
      toast('《天空璋篇》通关！');
    }

    /* —— 资源解锁提示（跨关卡通用，按 bestStageEver 首次越过时触发一次） —— */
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

    /* —— 背包里程碑扩容（v0.17.0）：到关自动加格，不需要购买 —— */
    for (var bmi = 0; bmi < BAG_MILESTONES.length; bmi++){
      var bm = BAG_MILESTONES[bmi];
      if (inc.bestStageEver >= bm.stage && prevBest < bm.stage){
        var gained = syncBagSlots();
        if (gained > 0){
          pushLog('背包扩容：+' + gained + ' 格（第 ' + bm.stage + ' 关里程碑 · ' + bm.why + '）', 'good');
          toast('背包扩容 +' + gained + ' 格');
        }
      }
    }
    }
  }

  /* —— 普通难度通关第 250 关：解锁邪恶难度 + 入场券广播（只发一次） —— */
  if (!evilNow && inc.bestStageEver >= BOSS_COUNT && !gameState.evil.unlocked){
    gameState.evil.unlocked = true;
    pushLog('——【邪恶难度（Evil Difficulty）】入场券已到手，去「异变轮回」底部切换周目', 'good');
    toast('邪恶难度已解锁！去「异变轮回」底部切换周目');
  }

  /* v0.22.1：记录历史最高 Number（通关纪念证书用；Boss 击杀时采样，足够覆盖全流程高点） */
  try {
    var nmNow = (typeof getNumberMult === 'function') ? getNumberMult() : 1;
    if (isFinite(nmNow) && nmNow > (gameState.stats.bestNumber || 1)) gameState.stats.bestNumber = nmNow;
  } catch (e) {}

  /* v0.22.1：首次击败第 250 关 → 弹《普通难度 250 关通关纪念证书》（旗标写进 stats，可在游戏信息里重看） */
  if (!evilNow && stage === 250 && gameState.stats && !gameState.stats.normalClearShown){
    gameState.stats.normalClearShown = true;
    if (typeof showNormalClearCert === 'function') showNormalClearCert();
  }

  storyDirty = true;
  return gain;
}

/** 进入下一关（通关第 10 关后回到第 1 关） */
function advanceStage(){
  var inc = gameState.incursion;
  var c = gameState.combat;
  var evilNow = isEvil();
  var cap = evilNow ? EVIL_BOSS_COUNT : BOSS_COUNT;

  if (inc.stage >= cap){
    inc.cleared = true;
    inc.stage = 1;
    if (evilNow){
      pushLog('邪恶全 ' + cap + ' 关贯通（《鬼形兽篇》与《虹龙洞篇》制霸），邪恶化身重临——自邪恶第 1 关重新开始', 'good');
    } else {
      pushLog('全 ' + cap + ' 关贯通，异变重临——自第 1 关重新开始', 'good');
    }
  } else {
    inc.stage += 1;
  }

  c.bossStage = inc.stage;
  c.bossHp = bossMaxHp(inc.stage);
  /* 保留本步尚未用完的攻击时间：自动连战 / 后台大步长追赶换关时不能把剩余 atkAcc 丢掉
     （v0.26.0 审计 P1-06）。停战、重置、倒地、核爆等边界仍各自显式清零。 */
  c.taunt = Math.floor(Math.random() * (currentBoss().taunts.length || 1));

  pushLog((evilNow ? '邪恶第 ' : '第 ') + inc.stage + ' 关：「' + currentBoss().name + '」出现', '');
}

function onBossDefeated(){
  var inc = gameState.incursion;
  var stage = inc.stage;
  var boss = bossAt(stage);
  var gain = awardBossKill(stage);

  pushLog('击败「' + boss.name + '」' + (gain > 0 ? '，获得 ' + gain + ' EXP' : '（本轮奖励已领取）'), gain > 0 ? 'good' : '');

  advanceStage();
}

/** 核爆判定：攻击 ≥ 该关血量 ×1.5 且 防御 ≥ 该关攻击 ×1.5 */
function nukeCanBreak(stage, atk, def){
  var hp = bossMaxHp(stage);
  var bAtk = bossAtk(stage);
  return atk >= hp * 1.5 && def >= bAtk * 1.5;
}

/* 核爆失败提示的日志节流：同一关只记一次，避免狂点时刷屏 */
var nukeFailStage = 0;

/**
 * 核爆：连续瞬秒满足「攻击 ≥ 血量×1.5 且 防御 ≥ 攻击×1.5」的关卡，
 * 正常结算首杀与本轮 EXP，直到遇到打不过的 Boss 停下。
 *
 * v0.21.4：**先判定，再动手**。
 * 以前不管有没有秒掉关卡，函数末尾都会无条件 `c.playerHp = playerMaxHp()`，
 * 于是「数值不足 → 只弹提示 → 但血还是满了」，狂点核爆等于无限满血药，
 * 打不过的 Boss 也能靠着无限回血磨死。现在：
 *   · 数值不足：只写一条日志 + 弹提示，然后立刻 return，不碰血量 / 战斗状态 / boss 血量；
 *   · 只有真的连破 ≥1 关，才刷新战斗状态（新 Boss 满血、玩家满血迎战、连击计时归零）。
 */
function nukeRun(){
  if (challengeBonus().bloodDisabled){ toast('无红雾挑战中禁用核爆'); return 0; }
  var inc = gameState.incursion;
  var c = gameState.combat;
  var atk = bossFightAtk();
  var def = getTotals().def * (1 + equipBonus().bossDefPct / 100);

  /* ① 先判定当前这一关：不满足阈值就直接收手，什么都不写 */
  if (!nukeCanBreak(inc.stage, atk, def)){
    /* 日志只提示一次（狂点核爆时不要刷屏），阈值写在日志里，toast 保持规格原文 */
    if (nukeFailStage !== inc.stage){
      nukeFailStage = inc.stage;
      pushLog('核爆失败：第 ' + inc.stage + ' 关需要攻击 ≥ ' + fmt(Math.ceil(bossMaxHp(inc.stage) * 1.5)) +
              ' 且防御 ≥ ' + fmt(Math.ceil(bossAtk(inc.stage) * 1.5)), 'bad');
    }
    toast('数值不足，无法核爆第 ' + inc.stage + ' 关');
    return 0;
  }
  nukeFailStage = 0;

  var broke = 0;
  var gain = 0;
  var guard = 0;

  while (guard++ < 200){
    var stage = inc.stage;
    if (!nukeCanBreak(stage, atk, def)) break;

    gain += awardBossKill(stage);
    broke++;
    advanceStage();
  }

  /* ② 真的跨过关才刷新战斗状态；broke === 0 这个分支理论上到不了，留着当护栏 */
  if (broke > 0){
    c.playerHp = playerMaxHp();
    c.atkAcc = 0;
    pushLog('核爆连破 ' + broke + ' 关，获得 ' + gain + ' EXP', 'good');
    toast('核爆连破 ' + broke + ' 关，+' + gain + ' EXP');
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

/**
 * 新手倍率系数 λ(关数)（v0.13.2）
 *
 * 公式：mult = 1 + 基础增益 × 时间系数 × 共鸣 × (1 + λ)
 * - 25 关及以上 λ = 0 → 中后期曲线一个数字都不变（连乘 1 不改精度）
 * - 时间系数 ≤5 分钟为 0 → 秒重生依旧恒 ×1.00，防刷分不受影响
 * - λ 随关数单调递减到 0，因此【任意同一时间点】都严格满足
 *   第 5 关 < 第 8 关 < 第 10 关 < 第 15 关 < 第 20 关 < 第 25 关，不存在倒挂
 *
 * λ 的五个锚点由「30 分钟」的目标手感反解得到：
 * 5 关 ×1.225 / 10 关 ×1.326 / 15 关 ×1.404 / 20 关 ×1.447 → 25 关原值 ×1.4854
 */
/**
 * 前 5 分钟「微启动」系数（v0.13.3）
 *
 * 让新手从第 1 秒起就能看到时间系数在极缓地往上爬，不再死锁在 0.000。
 * 上限 0.005（相对 60 分钟满系数 1.0 只有 0.5%），5～6 分钟保持满值，
 * 之后线性收敛，46 分钟以后归零。
 *
 * v0.16.0：注释以前写「只作用于 5～24 关」，代码其实对所有关卡生效。
 * 试过关卡门槛，但那会在 24→25 关造出恒定倒挂（见 rebirthTfEff 的推导），
 * 所以保留全局生效，把注释改成事实，并统一由 rebirthTfEff() 出口。
 */
function newbieTimeRamp(minutes){
  var m = Math.max(0, minutes);
  if (m <= 5){
    var u = m / 5;
    return 0.005 * (u * u * (3 - 2 * u));        // 0 → 0.005（smoothstep）
  }
  if (m <= 6) return 0.005;                      // 5~6 分保持满值，避免立刻回落
  return 0.005 * Math.max(0, (46 - m) / 40);     // 6→46 分：0.005 → 0（46 分后归零）
}

/**
 * 有效时间系数（v0.16.0）：预览、历史快照、真实结算共用同一个入口，
 * 面板显示的数字就是真正参与乘法的数字（以前三处各算各的，容易对不上）。
 *
 * 为什么【不】按关卡给新手门槛（这条被审查报告点过，实测后决定不加）：
 * 把 ramp 只给 5~24 关，24→25 关会出现恒定的倒挂 ——
 *   24 关 = 1 + bossBonus(24)×(tf+0.005)×(1+λ33) = 1 + 2.3243×(tf+0.005)
 *   25 关 = 1 + bossBonus(25)×tf            = 1 + 2.3490×tf
 * 两者只在 tf > 0.47（约 42 分钟）之后才恢复正序，也就是 0~42 分钟内
 * 24 关永远比 25 关高 0.5%~1.2%。这违反「关卡越高倍率不得下降」的硬规矩，
 * 而且 25 关以上在 5 分钟时干脆被 ×1.0000 硬锁，观感更差。
 * 因此微启动对所有关卡一致生效：≥25 关的曲线与 v0.15.0 逐位相同（一位数字都没动），
 * 全关卡单调性由 probe 扫描（0.1~600 分钟 × 0~175 关）验证通过。
 */
function rebirthTfEff(best, minutes){
  var tf = rebirthTimeFactor(minutes);
  tf += newbieTimeRamp(minutes);
  return tf;
}

function newbieLambda(best){
  if (best < 5 || best >= 25) return 0;
  var P = [[5, 1.51], [10, 0.752], [15, 0.419], [20, 0.164], [25, 0]];
  for (var i = 0; i < P.length - 1; i++){
    if (best <= P[i + 1][0]){
      var span = P[i + 1][0] - P[i][0];
      var r = span > 0 ? (best - P[i][0]) / span : 0;
      return P[i][1] + (P[i + 1][1] - P[i][1]) * r;
    }
  }
  return 0;
}

/** 面板与实际结算共用的「有效时间系数」：挑战内取挑战曲线（越陡的那条） */
function rebirthTfShown(best, minutes){
  var tf = rebirthTfEff(best, minutes);
  var chal = (typeof challengeRebirthCurve === 'function') ? challengeRebirthCurve(minutes) : null;
  if (chal && chal.tf > tf) tf = chal.tf;
  return tf;
}

/**
 * v0.23.0：普通遗产底力（仅邪恶难度生效）
 * normalLegacyMul = max(1, 普通难度永久 Number ^ 0.90)，普通永久 Number 在邪恶难度下读 normalStash.number。
 * 普通难度恒返回 1（formulas.js 的 getNumberMult() 会无条件乘它，普通难度必须逐位不变）。
 */
function normalLegacyMul(){
  if (!isEvil()) return 1;
  var n = (gameState.normalStash && isFinite(gameState.normalStash.number)) ? gameState.normalStash.number : 1;
  if (!(n > 1)) return 1;
  var m = Math.pow(n, 0.90);
  return (isFinite(m) && m > 1) ? m : 1;
}

/** 邪恶轮回加成：0.25 × 本轮邪恶最高击败^1.15（仅邪恶难度；普通难度为 0，与普通 bossBonus 同吃 tfEff） */
function evilBossBonusOf(best){
  if (!isEvil()) return 0;
  var b = Math.max(0, numOr(best, 0));
  if (b <= 0) return 0;
  var v = 0.25 * Math.pow(b, 1.15);
  return (isFinite(v) && v > 0) ? v : 0;
}

/**
 * 邪恶异变共鸣百分点（由 evilNguEffects().resonatePct 提供，缺函数 / 缺字段按 0 防御）。
 * 设计稿 §三.1：邪恶 NGU 升级后的倍率在普通与邪恶难度双向永久生效，因此这里**不按难度门控**；
 * 未升级时恒为 0，普通难度下 (普通共鸣 + 0) 与旧值逐位相等。
 */
function evilResonatePctNow(){
  if (typeof evilNguEffects !== 'function') return 0;
  var e = evilNguEffects();
  if (!e) return 0;
  var v = (typeof e.resonatePct === 'number') ? e.resonatePct
        : (typeof e.eResonatePct === 'number') ? e.eResonatePct : 0;
  return (isFinite(v) && v > 0) ? v : 0;
}

function rebirthMult(){
  var minutes = rebirthMinutes();
  var best = gameState.incursion.bestStageThisRebirth;
  var bossBonus = 0.08 * Math.pow(best, 1.05);
  /* v0.23.0：邪恶难度额外 +0.25×best^1.15（与普通 bossBonus 同吃 tfEff，秒重生照样刷不动）；
     共鸣乘区同时吃邪恶异变共鸣（邪恶 NGU 双向永久生效，不按难度门控；未升级时为 0，普通难度逐位不变）。 */
  if (isEvil()) bossBonus += evilBossBonusOf(best);
  var resoPct = nguEffects().resonatePct + evilResonatePctNow();   // 普通异变共鸣 + 邪恶异变共鸣
  var reso = 1 + resoPct / 100;
  /* 共鸣乘在时间系数「内部」：高共鸣不能靠秒重生刷 Number。
     新手期（5~24 关）额外叠加一个极小的启动系数，让前 5 分钟也能看到系数在跳。 */
  var lambda = newbieLambda(best);
  var tfEff = rebirthTfShown(best, minutes);
  /* v0.20.17：挑战进行中额外乘「挑战加速倍率」；不在挑战里 accel 恒为 1、
     tfEff 就是原来的 rebirthTfEff，因此非挑战数值逐位与旧版相同。 */
  var chal = (typeof challengeRebirthCurve === 'function') ? challengeRebirthCurve(minutes) : null;
  var accel = chal ? chal.accel : 1;
  return Math.max(1, 1 + bossBonus * tfEff * reso * (1 + lambda) * accel);
}

/** 轮回减耗倍率：本轮该修行项等级越高，永久能耗越低（预览与实际结算共用） */
function rebirthReduceMul(level){
  var lv = intOf(level);   // 不用 |0：那是 32 位截断，等级到 2^31 会翻负并恒返回 ×1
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

function macSolidToast(res){
  if (!res || res.skipped) return;
  if (res.gained > 0){
    toast('小神灵固化 +' + res.gained + ' 永久等级');
  } else if (res.minutes < MACGUFFIN_SOLIDIFY_MIN_MINUTES){
    toast('本轮不足 30 分钟：小神灵未固化（本轮等级已清零）');
  }
}

function doRebirth(){
  /* v0.20.17：限时挑战里允许「轮內重生」—— Number 只滚在挑战这一轮里，
     完成 / 失败 / 放弃后一律恢复开战前的永久 Number（见 finishChallenge）。 */
  var chalAct = (typeof challengeActiveChallenge === 'function') ? challengeActiveChallenge() : null;
  var inChal = !!chalAct;
  var inc = gameState.incursion;
  var reb = gameState.rebirth;
  var mult = rebirthMult();
  var oldNumber = reb.number;
  var newNumber = oldNumber * mult;

  if (!Number.isFinite(newNumber)){
    toast('轮回倍率已达数值上限，本轮进度已保留');
    return;
  }
  if (mult <= 1.0001){
    toast('增长倍数不足，先推进更多关卡或延长本轮时间');
    return;
  }

  var minutes = Math.max(0, reb.elapsed) / 60;

  /* 小神灵挂件：本轮 ≥30 分钟才固化，否则本轮等级清零（防秒重刷）。
     挑战内重生既不固化也不清零 —— 挑战只借一条临时 Number，不产生任何永久收益。 */
  var macSolid = null;
  if (!inChal && typeof macguffinSolidify === 'function'){
    macSolid = macguffinSolidify(minutes);
  }

  /* v0.21.0：付丧灵气入库（本轮 ≥30 分钟才存；tempLv 无论如何清零） */
  var tsukuRes = (typeof tsukuSolidify === 'function') ? tsukuSolidify(minutes) : null;

  /* 存一份「上次重生」快照，供面板拆解单对比 */
  var bestNow = intOf(gameState.incursion.bestStageThisRebirth);
  gameState.lastRebirth = {
    best: bestNow,
    tf: rebirthTfShown(bestNow, minutes),
    mult: mult,
    minutes: minutes,
    upgraded: upgradedCount(),
    chal: inChal,
    at: Date.now()
  };

  reb.number = newNumber;
  /* 挑战内的重生只滚临时倍率，不计入永久「异变轮回次数」 */
  if (!inChal) reb.count += 1;

  /* 修行减耗结算（只结算减耗；等级 / 进度 / 分配归零由 resetRunState 统一处理） */
  for (var i = 0; i < ALL_IDS.length; i++){
    var t = gameState.training[ALL_IDS[i]];
    if (t.level > 0 && !inChal){
      /* 本轮等级越高，永久减耗越猛：50 / 500 / 2000 级三档（与预览共用 rebirthReduceMul）。
         挑战内重生不结算减耗：挑战只借一条临时 Number，不产生任何永久收益。 */
      var mul = rebirthReduceMul(t.level);
      if (mul < 1) t.capReduction = Math.max(0.0001, t.capReduction * mul);
    }
  }

  /* 本轮状态重置（修行 / 红雾 / 怀表 / 推图 / 战斗等；与 switchDifficulty 共用同一口径） */
  reb.elapsed = 0;
  resetRunState();

  if (inChal){
    pushLog('【挑战】轮內重生：Number ×' + fmtMult(oldNumber) + ' → ×' + fmtMult(newNumber) +
            '（结束后恢复 ×' + fmtMult(gameState.challenge.savedNumber || 1) + '）', 'good');
  } else {
    pushLog('异变轮回：Number ×' + fmtMult(oldNumber) + ' → ×' + fmtMult(newNumber), 'good');
  }

  /* v0.20.5：轮回初始资源保底（经验商店，只对普通轮回发放）；挑战内不发，免得刷保底 */
  if (!inChal) applyRebirthStartBonus();

  updateUI();
  saveGame(true);
  toast(inChal ? ('挑战内重生完成 ×' + fmtMult(mult) + '（本轮推图归零，Number 结束后恢复）')
               : ('轮回完成，Number 增长 ×' + fmtMult(mult)));
  macSolidToast(macSolid);
  if (tsukuRes && tsukuRes.gained > 0) toast('付丧灵气入库 +' + fmt(tsukuRes.gained) + ' 永久等级');
}

/** 邪恶 NGU 的本轮回收：progress 与 alloc 清零，lv 永久保留（doRebirth / switchDifficulty 共用） */
function resetEvilNguRun(){
  if (gameState.evil && gameState.evil.ngus){
    var eg = gameState.evil.ngus;
    for (var egk in eg.prog) eg.prog[egk] = 0;
    for (var ega in eg.alloc) eg.alloc[ega] = 0;
  }
}

/**
 * 标准轮回重置（纯重置）：v0.23.0 从 doRebirth() 抽出，doRebirth() 与 switchDifficulty() 共用。
 * 只负责把「本轮」状态清零 / 还原：
 *   修行等级·进度·分配、已分配灵力/魔力、红雾仪式与寻宝投入、怀表与赛钱、信仰存量与分配、
 *   推图当前关 / 本轮最高击败 / 本轮首杀 / 通关标记、战斗运行态、邪恶 NGU 的 prog/alloc（lv 保留）。
 * 不负责：Number 结算、减耗结算、EXP 结算、小神灵固化、付丧灵气入库、轮回开场保底、战报 / 存档 / 弹窗。
 * 永久资产（装备、背包、图鉴、EXP/AP/QP 商店、红雾科技、奇迹、微调、寻宝队、小神灵永久级、
 * 付丧永久级、四季卡牌、换装预设、成就、两条轨道的永久 Number）一律不碰。
 */
function resetRunState(){
  var inc = gameState.incursion;
  var c = gameState.combat;
  var i;

  /* 修行：等级 / 进度 / 分配清零（减耗 capReduction 永久保留） */
  for (i = 0; i < ALL_IDS.length; i++){
    var t = gameState.training[ALL_IDS[i]];
    t.level = 0;
    t.progress = 0;
    t.alloc = 0;
  }

  gameState.energy.current = 0;

  /* NGU：只回收已分配灵力，等级与进度永久保留；邪恶 NGU 同样只回收 prog / alloc */
  for (var nk in gameState.ngu){
    gameState.ngu[nk].alloc = 0;
  }
  for (var mk in gameState.nguMagic){
    gameState.nguMagic[mk].alloc = 0;
  }
  resetEvilNguRun();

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
  gameState.blood.bloodDropSpent = 0;   // v0.21.3：红雾寻宝投入量同样只保本轮

  /* 怀表：等级与赛钱清零，赛钱箱冷却/投币记录跨重生保留 */
  var ms = moneyState();
  ms.current = 0;
  ms.speedLv = 0; ms.speedProg = 0; ms.speedAlloc = 0;
  ms.multLv = 0; ms.multProg = 0; ms.multAlloc = 0;
  diggerPauseAll('轮回已重置怀表与赛钱');

  /* 信仰：清空存量与所有分配；奇迹/微调的等级与进度永久保留 */
  gameState.faith.current = 0;
  if (gameState.wish){ gameState.wish.eAlloc = 0; gameState.wish.mAlloc = 0; gameState.wish.fAlloc = 0; }
  if (gameState.hack){ for (var hk in gameState.hack.alloc) gameState.hack.alloc[hk] = 0; }
  if (gameState.evilHacks && gameState.evilHacks.allocated){ for (var ehk in gameState.evilHacks.allocated) gameState.evilHacks.allocated[ehk] = 0; }
  refreshFaithIdle();
  refreshMagicIdle();

  refreshIdle();

  /* 推图重置 */
  inc.stage = 1;
  inc.bestStageThisRebirth = 0;
  inc.killsThisRebirth = {};
  inc.cleared = false;

  /* 战斗重置 */
  c.fighting = false;
  c.auto = false;
  c.atkAcc = 0;
  c.bossStage = 1;
  c.bossHp = bossMaxHp(1);
  c.playerHp = Math.min(c.playerHp, playerMaxHp());
}

/**
 * v0.23.0：普通 / 邪恶难度双轨切换（返回是否切换成功）。
 * 1) 把当前轨的永久值存回当前难度的暂存处：
 *      number = rebirth.number；bestStage = max(旧暂存 bestStage, inc.bestStageEver)；
 * 2) 切轨并把目标轨的永久值写进活动字段（rebirth.number / inc.bestStageEver）；
 * 3) 跑一次标准轮回重置 resetRunState()（与 doRebirth 同口径；不结算 Number / EXP，永久资产 100% 保留）：
 *      修行 / 红雾 / 怀表 / 本轮击杀 / 战斗等清零，Boss 当前关一律回到第 1 关（inc.stage = 1）。
 * stashStage 字段保留在存档结构里但恒为 1（兼容用），不再参与逻辑。
 */
function switchDifficulty(target){
  if (target !== 'evil' && target !== 'normal') return false;
  if (target === gameState.difficulty) return false;
  if (target === 'evil' && !gameState.evil.unlocked){
    toast('击败普通第 250 关后解锁邪恶难度');
    return false;
  }
  /* 限时挑战进行中不切换：挑战借用的临时 Number 与推图状态由挑战框架收尾 */
  if (typeof challengeActiveChallenge === 'function' && challengeActiveChallenge()){
    toast('挑战进行中，无法切换难度');
    return false;
  }

  var inc = gameState.incursion;
  var reb = gameState.rebirth;

  /* 1) 存当前轨 */
  if (gameState.difficulty === 'evil'){
    gameState.evil.number = reb.number;
    gameState.evil.bestStage = Math.max(gameState.evil.bestStage, inc.bestStageEver);
    gameState.evilBestStage = Math.max(numOr(gameState.evilBestStage, 0), gameState.evil.bestStage);
    gameState.evil.stashStage = 1;
  } else {
    gameState.normalStash.number = reb.number;
    gameState.normalStash.bestStage = Math.max(gameState.normalStash.bestStage, inc.bestStageEver);
    gameState.normalStash.stage = 1;
  }

  /* 2) 切轨 */
  gameState.difficulty = target;

  /* 3) 载入目标轨的永久值（邪恶首次进入：number 1 / bestStage 0） */
  if (target === 'evil'){
    reb.number = gameState.evil.number;
    inc.bestStageEver = gameState.evil.bestStage;
    gameState.evilBestStage = Math.max(numOr(gameState.evilBestStage, 0), gameState.evil.bestStage);
  } else {
    reb.number = gameState.normalStash.number;
    inc.bestStageEver = gameState.normalStash.bestStage;
  }
  /* 载入后收口到合法区间（防御坏档；正常档不会触发） */
  var isEv = isEvil();
  var cap = isEv ? EVIL_BOSS_COUNT : BOSS_COUNT;
  inc.bestStageEver = Math.max(0, Math.min(cap, inc.bestStageEver | 0));
  if (!(reb.number >= 1) || !isFinite(reb.number)) reb.number = 1;

  /* 4) 标准轮回重置：Boss 当前关回到第 1 关，战斗复位为 bossStage=1 / bossHp=bossMaxHp(1)；
        不结算 Number / EXP；邪恶 NGU 的 prog/alloc 清零、lv 保留 */
  reb.elapsed = 0;
  resetRunState();

  /* 档案 / 卷册跟随新难度 */
  storyStage = 1;
  storyLastStage = -1;
  storyDirty = true;

  if (isEv){
    pushLog('——难度切换：进入【邪恶难度（Evil Difficulty）】· 本轮已重置，自邪恶第 1 关开始（普通难度永久 Number ×' +
            fmtMult(gameState.normalStash.number) + ' 已暂存，普通遗产底力生效）', 'good');
  } else {
    pushLog('——难度切换：返回【普通难度】· 本轮已重置，自第 1 关开始（邪恶难度永久 Number ×' +
            fmtMult(gameState.evil.number) + ' 已暂存）', 'good');
  }

  updateUI();
  saveGame(true);
  toast(isEv ? '已切换到邪恶难度：本轮已重置，永久资产与普通永久 Number 全部保留'
             : '已切回普通难度：本轮已重置，永久资产与邪恶永久 Number 全部保留');
  return true;
}

/**
 * 轮回开场保底：min(等级 × 每级保底, floor(有效上限 × 50%))。
 * 只由 doRebirth 调用——挑战重置 / 导入 / 读档 / 换装都不发放。
 */
function applyRebirthStartBonus(){
  var lvE = shopLevel('rebirthEnergyStart');
  var lvM = shopLevel('rebirthMagicStart');
  var gaveE = 0, gaveM = 0;

  if (lvE > 0){
    var capE = energyCapEff();
    gaveE = Math.max(0, Math.min(lvE * 25, Math.floor(capE * 0.5)));
    if (gaveE > 0) gameState.energy.current = gaveE;
  }
  if (lvM > 0){
    var capM = magicCapEff();
    gaveM = Math.max(0, Math.min(lvM * 20, Math.floor(capM * 0.5)));
    if (gaveM > 0) gameState.magic.current = gaveM;
  }

  refreshIdle();
  if (typeof refreshMagicIdle === 'function') refreshMagicIdle();

  if (gaveE > 0 || gaveM > 0){
    var parts = [];
    if (gaveE > 0) parts.push('灵力 ' + fmt(gaveE));
    if (gaveM > 0) parts.push('魔力 ' + fmt(gaveM));
    pushLog('轮回保底：开场获得 ' + parts.join(' · ') + '（已进闲置）', 'good');
  }
  return { energy: gaveE, magic: gaveM };
}

/* ---------- 经验商店：单价 / 限购 ---------- */
function shopBought(id){
  var n = gameState.expShop.purchased[id];
  return (typeof n === 'number' && isFinite(n)) ? Math.max(0, Math.floor(n)) : 0;
}

/** 商品等级上限索引：只建一次（v0.20.9，别每帧遍历商品表） */
var SHOP_LV_CAP = null;
function shopLvCapOf(id){
  if (!SHOP_LV_CAP){
    SHOP_LV_CAP = {};
    for (var i = 0; i < SHOP_ITEMS.length; i++){
      var it = SHOP_ITEMS[i];
      if (it && it.id) SHOP_LV_CAP[it.id] = it.maxBought || 0;
    }
  }
  return SHOP_LV_CAP[id] || 0;
}

/** 商品当前等级：已买次数，按该商品自己的上限裁一次（派生加成统一读这个） */
function shopLevel(id){
  var lv = shopBought(id);
  var cap = shopLvCapOf(id);
  return cap > 0 ? Math.min(lv, cap) : lv;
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

/**
 * 写入「有存档硬上限的基础属性」的 EXP 商品：属性剩余空间还能买几次（v0.26.0 审计 P1-11）。
 * 存档清洗对灵力 / 魔力 / 信仰的 9 项基础属性有硬上限（见 state.js clampUsageFields）；
 * 可购次数必须同时受该上限约束，否则买到的属性会在下次读档时被裁掉而 EXP 不退。
 * 其余商品不受此限，返回 Infinity。
 */
var SHOP_ROOM_FIELDS = {
  cap:    { get:function(){ return gameState.energy.cap; },    set:function(v){ gameState.energy.cap = v; },    max:FIELD_MAX, unit:25 },
  power:  { get:function(){ return gameState.energy.power; },  set:function(v){ gameState.energy.power = v; },  max:POWER_MAX, unit:0.2 },
  bars:   { get:function(){ return gameState.energy.bars; },   set:function(v){ gameState.energy.bars = v; },   max:POWER_MAX, unit:1 },
  mcap:   { get:function(){ return gameState.magic.cap; },     set:function(v){ gameState.magic.cap = v; },     max:FIELD_MAX, unit:25 },
  mpower: { get:function(){ return gameState.magic.power; },   set:function(v){ gameState.magic.power = v; },   max:POWER_MAX, unit:0.2 },
  mbars:  { get:function(){ return gameState.magic.bars; },    set:function(v){ gameState.magic.bars = v; },    max:POWER_MAX, unit:1 },
  fcap:   { get:function(){ return gameState.faith.cap; },     set:function(v){ gameState.faith.cap = v; },     max:FIELD_MAX, unit:10 },
  fpower: { get:function(){ return gameState.faith.power; },   set:function(v){ gameState.faith.power = v; },   max:POWER_MAX, unit:0.1 },
  fbars:  { get:function(){ return gameState.faith.bars; },    set:function(v){ gameState.faith.bars = v; },    max:POWER_MAX, unit:1 }
};

/** 某 EXP 商品受存档硬上限约束时，还能购买几次；不受限返回 Infinity */
function shopRoomOf(item){
  var slot = item && SHOP_ROOM_FIELDS[item.id];
  if (!slot) return Infinity;
  var cur = numOr(slot.get(), 0);
  var unit = (item.unit > 0 && isFinite(item.unit)) ? item.unit : slot.unit;
  if (!(unit > 0)) return Infinity;
  if (!(cur < slot.max)) return 0;
  var room = Math.floor((slot.max - cur) / unit + 1e-9);
  if (!(room > 0)) return 0;
  /* 按「买 room 次后的累计值」复核，防止浮点乘法 / 累加误差让买满后越过硬上限被读档裁掉 */
  while (room > 0 && cur + room * unit > slot.max) room--;
  while (room < Number.MAX_SAFE_INTEGER && cur + (room + 1) * unit <= slot.max) room++;
  return room;
}

/** 购买后把对应基础属性夹回硬上限：只修掉浮点累加造成的 1e-7 级越界，保证内存值与读档值一致 */
function shopClampField(item){
  var slot = item && SHOP_ROOM_FIELDS[item.id];
  if (!slot || typeof slot.set !== 'function') return;
  var cur = slot.get();
  if (typeof cur === 'number' && isFinite(cur) && cur > slot.max) slot.set(slot.max);
}

/** count 次的总价（自动按阶梯累加，并裁到剩余次数） */
function shopTotalCost(item, count){
  var units = Math.min(count, shopRemaining(item));
  if (!item.costOf) return item.cost * units;
  var sum = 0;
  for (var i = 0; i < units; i++) sum += shopUnitCost(item, i);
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

var SHOP_BATCH_LIMIT = 1000;

function stageRequirementMet(item){
  return !item.unlockStage || unlockBestStage() >= item.unlockStage;
}

function buyShop(id, count){
  var item = null;
  for (var i = 0; i < SHOP_ITEMS.length; i++){
    if (SHOP_ITEMS[i].id === id) item = SHOP_ITEMS[i];
  }
  if (!item) return;

  if (!stageRequirementMet(item)) return;
  count = clampInt(numOr(count, 1), 1, SHOP_BATCH_LIMIT);

  var left = shopRemaining(item);
  if (left <= 0){
    toast('「' + item.name + '」已经买满了');
    return;
  }
  if (count > left) count = left;
  /* 实际扣款前按属性剩余空间复核：买满会越过存档硬上限的部分一颗都不买 */
  var room = shopRoomOf(item);
  if (count > room) count = room;
  if (count < 1){
    toast('「' + item.name + '」已达存档上限，无需继续购买');
    return;
  }

  var cost = shopTotalCost(item, count);
  if (gameState.exp.current < cost){
    toast('EXP 不足（需要 ' + fmt(cost) + '）');
    return;
  }

  gameState.exp.current -= cost;
  gameState.stats.totalExpSpent = (gameState.stats.totalExpSpent || 0) + cost;
  for (var k = 0; k < count; k++) item.apply();
  shopClampField(item);
  gameState.expShop.purchased[id] = shopBought(id) + count;

  invSigCache = '';
  invShellSig = '';
  refreshIdle();
  updateUI();
  toast('已购买「' + item.name + '」×' + count);
}

var CARD_REFS = {};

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

function renderQuickCustom(){
  var host = E('quick-custom');
  if (!host) return;
  var arr = (gameState.customInputs && gameState.customInputs.length === 4)
    ? gameState.customInputs : DEFAULT_CUSTOM_INPUTS;
  var html = '';
  for (var i = 0; i < 4; i++){
    var v = Math.max(1, Math.floor(arr[i] || DEFAULT_CUSTOM_INPUTS[i]));
    html += '<button class="btn btn-mini qc" data-custom="' + i + '"' +
              ' title="左键填入 ' + v + ' · 右键修改预设">' + v + '</button>';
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

  /* 右键直接改预设（不再需要按钮上的「改」字贴纸） */
  host.addEventListener('contextmenu', function(ev){
    var cq = ev.target.closest('button[data-custom]');
    if (!cq) return;
    ev.preventDefault();
    editCustomInput(parseInt(cq.dataset.custom, 10) || 0);
  });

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
    '<button class="btn btn-cap" data-act="cap" data-tip="cap-btn" title="补足到每 0.1 秒 1 次所需的差额">上限</button>' +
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

function doAllocSync(id, dir){
  var mid = mirrorTrainId(id);
  if (!mid || !isUnlocked(id) || !isUnlocked(mid)){ doAllocOne(id, dir); return; }

  var a = gameState.training[id];
  var b = gameState.training[mid];
  var e = gameState.energy;

  if (dir > 0){
    var idle = Math.floor(e.idle);
    if (idle < 1){ toast('没有闲置灵力可分配'); return; }

    /* v0.20.10：两侧各自还剩多少空间（硬上限） */
    var roomA = trainRoomOf(id);
    var roomB = trainRoomOf(mid);
    if (roomA + roomB <= 0){ toast('攻防两侧都已满速（每 0.1 秒 1 级）'); return; }

    /* 本次额度（受顶部预设决定），不会超过闲置总量与两侧剩余空间 */
    var want = Math.max(1, Math.min(allocAmountFor(id, 1), idle, roomA + roomB));

    /* ① 先把落后的一边补平，避免越加越歪；满速的一侧不再增加 */
    var gap = Math.abs(a.alloc - b.alloc);
    if (gap > 0){
      var lagIsA = (a.alloc < b.alloc);
      var fix = Math.min(gap, want, lagIsA ? roomA : roomB);
      if (fix > 0){
        if (lagIsA){ a.alloc += fix; roomA -= fix; }
        else { b.alloc += fix; roomB -= fix; }
        want -= fix;
      }
    }

    /* ② 剩下的再两边平分，多出的给仍有空间的一边 */
    if (want > 0){
      var each = Math.floor(want / 2);
      var gA = Math.min(each, roomA);
      var gB = Math.min(each, roomB);
      a.alloc += gA; roomA -= gA;
      b.alloc += gB; roomB -= gB;
      var rest = want - gA - gB;
      if (rest > 0){
        var giveA = Math.min(rest, roomA);
        a.alloc += giveA; rest -= giveA; roomA -= giveA;
      }
      if (rest > 0) b.alloc += Math.min(rest, roomB);
    }
  } else {
    if (a.alloc < 1 && b.alloc < 1) return;

    /* 两边各自按步长减：即使另一边已经是 0，也能把有灵力那侧顺利取出来 */
    var step = Math.max(1, allocAmountFor(id, -1));
    if (a.alloc > 0) a.alloc = Math.max(0, a.alloc - Math.min(step, a.alloc));
    if (b.alloc > 0) b.alloc = Math.max(0, b.alloc - Math.min(step, b.alloc));
  }

  /* v0.20.10：兜底再压一次，快连点也超不过硬上限 */
  clampTrainAlloc(id);
  clampTrainAlloc(mid);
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
    /* v0.20.10：先按硬上限算还剩多少空间，多一点都不给 */
    var room = trainRoomOf(id);
    if (room <= 0){ toast('「' + TRAINING_DEFS[id].name + '」已达上限（每 0.1 秒 1 级）'); return; }
    var add = Math.min(allocAmountFor(id, 1), idle, room);
    if (add < 1) add = Math.min(1, idle, room);
    t.alloc += add;
  } else {
    if (t.alloc < 1) return;
    var sub = Math.min(allocAmountFor(id, -1), t.alloc);
    t.alloc = Math.max(0, t.alloc - sub);
  }

  refreshIdle();
}

/** 一条修行还剩多少可分配空间 */
function trainRoomOf(id){
  var t = gameState.training[id];
  if (!t) return 0;
  var cap = allocCapFor(levelCost(id), trainSecRate());
  return cap > 0 ? Math.max(0, cap - t.alloc) : 0;
}

/** 把一条修行压回硬上限，返回收回的点数 */
function clampTrainAlloc(id){
  var t = gameState.training[id];
  if (!t) return 0;
  var cap = allocCapFor(levelCost(id), trainSecRate());
  if (cap > 0 && t.alloc > cap){
    var back = t.alloc - cap;
    t.alloc = cap;
    return back;
  }
  return 0;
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
    toast('攻防两侧都已达到单 tick 满速（硬上限）' + (over > 0 ? ('，回收 ' + fmt(over) + ' 点') : ''));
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
  var trimmed = 0;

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

        /* 找下一个「已解锁且还没达标」的条目，已达标的跳过继续往后流 */
        var target = null;
        for (var j = i + 1; j < chain.length; j++){
          var nid = chain[j];
          if (!isUnlocked(nid)) continue;
          var nt = gameState.training[nid];
          if (!nt) continue;
          var nNeed = tickNeed(levelCost(nid), trainSecRate());
          if (nNeed > 0 && nt.alloc >= nNeed) continue;   // 已经达标，继续往后找
          target = nt;
          break;
        }
        if (!target) break;        // 后面全满速：溢出就先留在原地（等解锁）

        t.alloc = need;            // 超出硬上限的部分先收回
        trimmed += over;
        /* v0.20.10：接收方也按自身上限截断，装不下的留在闲置池 */
        var room = Math.max(0, nNeed - target.alloc);
        var move = over < room ? over : room;
        if (move > 0){
          target.alloc += move;
          passMoved += move;
        }
      }
    }

    moved += passMoved;
    if (!passMoved) break;
  }

  if (moved > 0 || trimmed > 0) refreshIdle();
}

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
      setBar(refs.fill, 0, false);      // 重生回锁：顺手把满条高亮摘掉
      refs.node.classList.remove('fullspeed');
      continue;
    }

    var cost = levelCost(id);
    var pct = cost > 0 ? Math.min(100, (t.progress / cost) * 100) : 0;

    /* 三态：≥4 级/秒锁满条，但「满速」只留给分配 ≥ 单 tick 满速的条目 */
    var trainRate = trainSecRate();
    var state = speedStateOf(cost, trainRate, t.alloc);
    var fullSpeed = state !== 'pct';
    if (fullSpeed) pct = 100;

    var tag = '+' + def.perLevel + (def.kind === 'atk' ? ' 攻/级' : ' 防/级');
    var rowCap = allocCapFor(cost, trainRate);
    var atCap = rowCap > 0 && t.alloc >= rowCap;
    var stateTxt = atCap ? capSpeedLabel('级/秒')
                 : state === 'fast' ? ('高速 · ' + fmtSpeedPerSec(cost > 0 ? Math.min(trainRate * t.alloc, cost / TICK_SEC) / cost : 0) + ' 级/秒')
                 : pct.toFixed(1) + '%';

    /* 满速时省掉加成段：窄屏上「名字 + +N 攻/级 + 单 tick 满速 · 10 级/秒」会溢出 */
    setText(refs.label, atCap ? (def.name + '　' + stateTxt)
                             : (def.name + '　' + tag + '　' + stateTxt));
    refs.node.classList.toggle('fullspeed', fullSpeed);
    setText(refs.lv, 'Lv.' + t.level);
    setText(refs.cost, '能耗 ' + Math.round((t.capReduction || 1) * 100) + '%');
    setText(refs.alloc, String(t.alloc));
    setBar(refs.fill, pct, fullSpeed);

    refs.sub.disabled = t.alloc < 1;
    refs.add.disabled = idle < 1 || atCap;
    refs.add.title = atCap ? '已达上限（每 0.1 秒 1 级）' : '分配灵力';
    refs.cap.disabled = idle < 1 || atCap;
  }
}

/* ---------- 异变推图界面 ---------- */
/** 当前所处的章节（10 关一章） */
function stageChapter(stage){
  var n = Math.max(1, stage | 0);
  var vols = isEvil() ? EVIL_VOLUMES : VOLUMES;
  for (var i = 0; i < vols.length; i++){
    if (n >= vols[i].start && n <= vols[i].end) return vols[i].id;
  }
  return vols.length;
}

function volumeOf(ch){
  var vols = isEvil() ? EVIL_VOLUMES : VOLUMES;
  for (var i = 0; i < vols.length; i++) if (vols[i].id === ch) return vols[i];
  return null;
}

function stageChapterName(ch){
  var vols = isEvil() ? EVIL_VOLUMES : VOLUMES;
  for (var i = 0; i < vols.length; i++){
    if (vols[i].id === ch) return vols[i].name;
  }
  return '第 ' + ch + ' 卷';
}

function renderStageStrip(){
  var host = E('stage-strip');
  if (!host) return;

  var inc = gameState.incursion;
  var evilNow = isEvil();
  var bossList = evilNow ? EVIL_BOSSES : BOSSES;
  var bossCap = evilNow ? EVIL_BOSS_COUNT : BOSS_COUNT;
  var ch = stageChapter(inc.stage);
  var vol = volumeOf(ch);
  var start = vol ? vol.start : (ch - 1) * 10 + 1;
  var end = vol ? vol.end : (start + 9);

  /* v0.20.9：没遇到的关卡不剧透 Boss 名，发现边界与剧情档案共用 storySeenMax() */
  var seenMax = storySeenMax();
  var sig = (evilNow ? 'E' : 'N') + '|' + ch + '|' + inc.stage + '|' + seenMax + '|';
  for (var i = start; i <= end; i++) sig += inc.killsThisRebirth[evilNow ? ('e' + i) : i] ? '1' : '0';
  if (host.__sig === sig) return;
  host.__sig = sig;

  var html = '';
  for (var n = start; n <= end; n++){
    if (n > bossCap) break;                    // 末卷不满 10 关时不能越界
    if (!bossList[n - 1]) break;
    var cls = 'cell';
    if (inc.killsThisRebirth[evilNow ? ('e' + n) : n]) cls += ' done';
    if (n === inc.stage) cls += ' cur';
    var cellTip = n <= seenMax ? ((evilNow ? '邪恶第 ' : '第 ') + n + ' 关 · ' + bossList[n - 1].name)
                               : ((evilNow ? '邪恶第 ' : '第 ') + n + ' 关');
    html += '<span class="' + cls + '" title="' + cellTip + '"></span>';
  }
  host.innerHTML = html;

  var capNode = E('stage-chapter');
  if (capNode) setText(capNode, stageChapterName(ch) + '　·　第 ' + start + '–' + Math.min(bossCap, end) + ' 关');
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

/* ---------- 异变档案（吐槽剧情） ---------- */
var storyStage = 1;

var storyLastStage = -1;

var storyDirty = true;

/** 已解锁（遇到过）的最大关卡：历史最高击败的下一关，或当前关卡 */
function storySeenMax(){
  var inc = gameState.incursion;
  return Math.min(bossCountNow(), Math.max(1, inc.bestStageEver + 1, inc.stage));
}

function renderStory(){
  var evilNow = isEvil();
  var stage = Math.max(1, Math.min(bossCountNow(), storyStage));
  var b = (evilNow ? EVIL_BOSSES : BOSSES)[stage - 1];
  var inc = gameState.incursion;

  setText(E('story-title'), (evilNow ? '邪恶异变档案' : '异变档案') + ' · 第 ' + stage + ' 关（' + b.name + '）');
  setText(E('b-taunt'), b.quote);
  setText(E('story-text'), b.story);

  var afterNode = E('story-after');
  if (afterNode){
    var done = !!inc.killsEver[evilNow ? ('e' + stage) : stage];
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

  var evilNow = isEvil();
  setText(E('inc-stage'), (evilNow ? '邪恶第 ' : '第 ') + inc.stage + ' / ' + bossCountNow() + ' 关');

  setText(E('p-hp'), fmt(c.playerHp) + ' / ' + fmt(maxHp));
  setWidth(E('p-fill'), maxHp > 0 ? (c.playerHp / maxHp) * 100 : 0);
  setText(E('p-atk'), fmt(totals.atk));
  setText(E('p-def'), fmt(totals.def));

  setText(E('b-name'), boss.name);
  setText(E('b-title'), boss.title);
  setText(E('b-hp'), fmt(c.bossHp) + ' / ' + fmt(bossMax));
  setWidth(E('b-fill'), bossMax > 0 ? (c.bossHp / bossMax) * 100 : 0);
  setText(E('b-atk'), fmt(bossAtk(inc.stage)));
  setText(E('b-sub'), (evilNow ? '邪恶第 ' : '第 ') + inc.stage + ' 关');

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

/* ---------- 轮回面板：大箭头对比 + 倍率构成拆解单 ---------- */
var REB_ROWS = [
  { k:'best',   label:'首领关卡加成',        last:true },
  { k:'tf',     label:'时间系数 TimeFactor', last:true, mono:true },
  { k:'chal',   label:'挑战加速倍率',       last:true,
    on:function(){ return !!challengeRebirthCurve(rebirthMinutes()); } },
  { k:'reso',   label:'异变共鸣（NGU）',     last:true,
    on:function(){ return nguEffects().resonatePct > 0 || (gameState.ngu.resonate && gameState.ngu.resonate.level > 0) || evilResonatePctNow() > 0; } },
  { k:'tsuku',  label:'付丧灵气（合计）',  star:true,
    on:function(){ return typeof tsukuUnlocked === 'function' && tsukuUnlocked() && tsukuTotalMul() > 1.0001; } },
  { k:'newbie', label:'新手加速系数 λ',
    on:function(){ return newbieLambda(gameState.incursion.bestStageThisRebirth) > 0; } },
  { k:'mult',   label:'轮回倍率合计',        last:true, hi:true },
  { k:'upg',    label:'本轮升级修行项',      last:true },
  { k:'blood',  label:'血月增幅（红雾）',    star:true,
    on:function(){ return gameState.blood && gameState.blood.numberMult > 1; } },
  { k:'void',   label:'虚数之果（西行妖）',  star:true,
    on:function(){ return gameState.sakura && gameState.sakura.voidMult > 1; } },
  { k:'ngu',    label:'NGU 总等级',          star:true,
    on:function(){ return unlockBestStage() >= NGU_UNLOCK_STAGE; } },
  { k:'digger', label:'寻宝队运行总等级',    star:true,
    on:function(){ return typeof diggersUnlocked === 'function' && diggersUnlocked(); } },
  { k:'mac',    label:'小神灵永久总等级',    star:true,
    on:function(){ return typeof macguffinsUnlocked === 'function' && macguffinsUnlocked(); } }
];
var REB_REFS = { built:false, map:{} };

function nguLevelSum(){
  var n = 0;
  for (var i = 0; i < NGU_DEFS.length; i++){
    var st = gameState.ngu[NGU_DEFS[i].id];
    if (st) n += intOf(st.level);   // 不用 |0：2^31 级会被截成负数
  }
  for (var j = 0; j < NGU_MAGIC_DEFS.length; j++){
    var mg = gameState.nguMagic[NGU_MAGIC_DEFS[j].id];
    if (mg) n += intOf(mg.level);
  }
  return n;
}

function diggerActSum(){
  var n = 0;
  for (var i = 0; i < DIGGER_DEFS.length; i++){
    var st = gameState.diggers[DIGGER_DEFS[i].id];
    if (st) n += intOf(st.act);
  }
  return n;
}

function macPermSum(){
  var n = 0;
  for (var i = 0; i < MACGUFFIN_DEFS.length; i++){
    var st = gameState.macguffins[MACGUFFIN_DEFS[i].id];
    if (st) n += intOf(st.perm);
  }
  return n;
}

function buildRebirthBreak(){
  var host = E('r-break');
  if (!host || REB_REFS.built) return;
  host.innerHTML = '';
  REB_REFS.map = {};
  for (var i = 0; i < REB_ROWS.length; i++){
    var row = REB_ROWS[i];
    var el = document.createElement('div');
    el.className = 'reb-bk-row' + (row.star ? ' star' : '') + (row.hi ? ' hi' : '');
    el.dataset.rk = row.k;
    el.innerHTML = '<span class="reb-bk-k">' + row.label + (row.star ? '<i>*</i>' : '') + '</span>' +
                   '<span class="reb-bk-v" data-v="cur">—</span>' +
                   '<span class="reb-bk-l" data-v="last">—</span>';
    host.appendChild(el);
    REB_REFS.map[row.k] = {
      el: el,
      cur: el.querySelector('[data-v="cur"]'),
      last: el.querySelector('[data-v="last"]')
    };
  }
  REB_REFS.built = true;
}

function updateRebirthView(){
  var inc = gameState.incursion;
  var reb = gameState.rebirth;

  var sec = Math.max(0, Math.floor(reb.elapsed));
  var mm = Math.floor(sec / 60);
  var ss = sec % 60;
  var timeText = (mm < 10 ? '0' + mm : String(mm)) + ':' + ('0' + ss).slice(-2);

  var minutes = rebirthMinutes();
  var best = intOf(inc.bestStageThisRebirth);
  var tf = rebirthTfShown(best, minutes);               // 面板显示与实际生效同一口径（挑战内取挑战曲线）
  var chalCurve = challengeRebirthCurve(minutes);
  var mult = rebirthMult();
  /* v0.16.0：结算只对「永久」rebirth.number 乘增长倍率，血月 / 虚数之果 / 推图倍率会被清零。
     所以预览必须用永久倍率，否则会把马上要清掉的临时乘区算给玩家（曾差出 6 倍）。 */
  var permNum = Math.max(1, numOr(reb.number, 1));
  var combatNum = getNumberMult();
  var newNum = permNum * mult;
  var bloodM = Math.max(1, numOr(gameState.blood && gameState.blood.numberMult, 1));
  var voidM = Math.max(1, numOr(gameState.sakura && gameState.sakura.voidMult, 1));
  var incM = Math.max(1, numOr(inc.numberMult, 1));
  var bossBase = 0.08 * Math.pow(best, 1.05);
  var resoPct = nguEffects().resonatePct;
  resoPct += evilResonatePctNow();   // 邪恶异变共鸣双向永久生效，不按难度门控
  if (isEvil()){
    bossBase += evilBossBonusOf(best);   // 邪恶轮回加成与普通 bossBonus 同吃 tfEff
  }
  var reso = 1 + resoPct / 100;
  var lambda = newbieLambda(best);
  var upg = upgradedCount();

  /* 顶部摘要 */
  setText(E('r-time'), timeText);
  setText(E('r-best'), best + ' / ' + bossCountNow());
  setText(E('r-count'), String(reb.count));

  /* 大箭头对比（永久倍率） */
  setText(E('r-num'), '×' + fmtMultPrec(permNum));
  setText(E('r-newnum'), '×' + fmtMultPrec(newNum));
  var arrow = E('r-arrow');
  var up = mult > 1.0001;
  if (arrow){
    arrow.classList.toggle('up', up);
    arrow.classList.toggle('flat', !up);
    setText(arrow, up ? '➜' : '➜');
  }

  var combatNote = E('r-combat-note');
  if (combatNote){
    if (combatNum > permNum * 1.0005){
      var parts = [];
      if (bloodM > 1) parts.push('血月 ×' + fmtMult(bloodM));
      if (voidM > 1) parts.push('虚数之果 ×' + fmtMult(voidM));
      if (incM > 1) parts.push('推图 ×' + fmtMult(incM));
      setText(combatNote, '当前实战倍率 ×' + fmtMult(combatNum) +
        '（永久 ×' + fmtMult(permNum) + ' × ' + parts.join(' · ') + '）——这些临时乘区轮回后清零，不进新 Number');
    } else {
      setText(combatNote, '当前实战倍率 ×' + fmtMult(combatNum) + '，没有额外的临时乘区');
    }
  }

  var verdict = E('r-verdict');
  if (verdict){
    if (up){
      var txt = '重生后，永久 Number 将提升 ×' + fmtMultPrec(mult) + '（' + growthPctText(mult) + '） → ×' + fmtMultPrec(newNum);
      if (permNum < 1.25) txt += ' · 建议攒到 ×1.25 以上或本轮满 20~30 分钟再重生';
      setText(verdict, txt);
    } else {
      setText(verdict, '重生后，异变倍率暂无提升 / 将降低 —— 先推进关卡或多挂一会儿（时间系数正在爬坡）。');
    }
    verdict.classList.toggle('up', up);
    verdict.classList.toggle('flat', !up);
  }

  /* 拆解单 */
  buildRebirthBreak();
  var last = gameState.lastRebirth;
  for (var i = 0; i < REB_ROWS.length; i++){
    var def = REB_ROWS[i];
    var refs = REB_REFS.map[def.k];
    if (!refs) continue;
    var show = def.on ? !!def.on() : true;
    refs.el.hidden = !show;
    if (!show) continue;

    var curText = '—', lastText = '—';
    if (def.k === 'best'){
      curText = best + ' 关 → ×' + fmtMult(bossBase);
      if (last) lastText = last.best + ' 关 → ×' + fmtMult(0.08 * Math.pow(last.best, 1.05));
    } else if (def.k === 'tf'){
      curText = tf.toFixed(8) + (chalCurve ? '（挑战曲线）' : '');
      if (last) lastText = last.tf.toFixed(8) + (last.chal ? '（挑战）' : '');
    } else if (def.k === 'chal'){
      curText = chalCurve
        ? ('×' + chalCurve.accel.toFixed(2) + '（挑战 TF ' + chalCurve.tf.toFixed(3) + '）')
        : '—';
    } else if (def.k === 'reso'){
      curText = '×' + fmtMult(reso);
      if (last) lastText = '×1.00';
    } else if (def.k === 'tsuku'){
      curText = '×' + fmtMult(tsukuTotalMul()) + '（6 条合计 · 永久 ' + fmt(Math.floor(tsukuPermSum())) + ' Lv）';
    } else if (def.k === 'newbie'){
      curText = '×' + lambda.toFixed(2) + '（5~24 关专用）';
    } else if (def.k === 'mult'){
      curText = '×' + fmtMultPrec(mult) + '（' + growthPctText(mult) + '）';
      if (last) lastText = '×' + fmtMultPrec(last.mult);
    } else if (def.k === 'upg'){
      curText = upg + ' 项';
      if (last) lastText = last.upgraded + ' 项';
    } else if (def.k === 'blood'){
      curText = '×' + fmtMult(gameState.blood.numberMult || 1);
    } else if (def.k === 'void'){
      curText = '×' + fmtMult(gameState.sakura.voidMult || 1);
    } else if (def.k === 'ngu'){
      curText = nguLevelSum() + ' Lv';
    } else if (def.k === 'digger'){
      curText = diggerActSum() + ' 级';
    } else if (def.k === 'mac'){
      curText = macPermSum() + ' Lv';
    }
    setText(refs.cur, curText);
    setText(refs.last, def.last ? lastText : '—');
  }
  setText(E('r-break-sum'), last ? ('上次重生：' + (last.minutes ? Math.round(last.minutes) + ' 分钟' : '—')) : '还没有上一次记录');

  /* 按钮与提示 */
  var ok = mult > 1.0001;
  var armed = Date.now() < rebirthArmedUntil;
  var btn = E('btn-rebirth');
  if (btn){
    btn.disabled = !ok;
    setText(btn, armed ? '再次点击确认轮回'
                      : (chalCurve ? '挑战内重生（本轮推图归零）' : '开启新一轮异变'));
  }

  var chBtn = E('btn-challenge-jump');
  if (chBtn){
    var chOpen = unlockBestStage() >= CHAL_UNLOCK_STAGE;
    chBtn.disabled = !chOpen;
    setText(chBtn, chOpen ? '东方挑战模式' : '东方挑战模式（第 ' + CHAL_UNLOCK_STAGE + ' 关解锁）');
  }

  setText(E('r-hint'), ok
    ? (chalCurve
        ? ('挑战内重生：Number 只在挑战这一轮里临时滚动（结束后恢复开战前的 ×' +
           fmtMult(gameState.challenge.savedNumber || 1) + '），本轮修行等级与推图进度照常清零。')
        : '确认后将清空本轮修行等级、进度、已分配灵力与推图进度；Number、EXP 与经验商店强化保留。')
    : '当前增长倍数不足 ×1.00，先推进更多关卡或延长本轮时间。');

  renderReductionPreview();
  refreshRebirthWarn();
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
    toast(head ? (head + '其余已满速') : '所有已解锁修行都已满速');
  } else if (short > 0){
    toast(head + '拉满 ' + filled + ' 项，' + short + ' 项灵力不足');
  } else {
    toast(head + '已把 ' + filled + ' 项修行拉满');
  }
}

var MS_ITEMS = null;

/** 里程碑名字的提前揭晓窗口（关）：超过这么远只显示关卡号，避免提前剧透地图 / 泰坦 / 系统 */
var MS_REVEAL_AHEAD = 15;

/** 这条里程碑该不该显示名字 */
function msRevealed(it, best){
  if (best >= it.n) return true;
  return (it.n - best) <= MS_REVEAL_AHEAD;
}

/** 全部里程碑弹窗 */
function openMilestoneModal(){
  var box = E('milestone-modal');
  var list = E('milestone-modal-list');
  if (!box || !list) return;
  if (MS_ITEMS){
    var inc = gameState.incursion;
    var best = intOf(inc.bestStageEver);
    var html = '';
    for (var i = 0; i < MS_ITEMS.length; i++){
      var it = MS_ITEMS[i];
      var stageOk = best >= it.n;
      var extraOk = it.need ? !!it.need() : true;
      var on = stageOk && extraOk;
      var show = msRevealed(it, best);
      var lack = (!on && stageOk && !extraOk && it.needText) ? ('（' + it.needText + '）') : '';
      html += '<div class="ms-row' + (on ? ' on' : '') + (show ? '' : ' unknown') + '">' +
                '<span class="ms-dot"></span>' +
                '<span>第 ' + it.n + ' 关 → ' + (show ? (it.label + lack) : '？？？') + '</span>' +
              '</div>';
    }
    list.innerHTML = html;
  }
  box.hidden = false;
}

function closeMilestoneModal(){
  var box = E('milestone-modal');
  if (box) box.hidden = true;
}

/** 邪恶难度里程碑（左栏紧凑块 / 全部里程碑弹窗共用；含 26～50 关《虹龙洞篇》节点） */
function evilMilestoneItems(){
  return [
    { n:3,  label:'邪恶 NGU（Evil NGU）' },
    { n:7,  label:'Zone 31：赛之河原·三途川岸' },
    { n:10, label:'邪恶专属挑战（Evil Challenges）' },
    { n:16, label:'Zone 32：灵长园·畜生界' },
    { n:25, label:'11 号泰坦：骊驹早鬼 · Zone 33：劲牙组演武场' },
    { n:26, label:'邪恶第二章《虹龙洞篇》开启（第 26～50 关）' },
    { n:30, label:'能力卡黑市（Ability Card Black Market）' },
    { n:32, label:'Zone 34：妖怪之山·暗黑自由市场' },
    { n:40, label:'Zone 35：天狗财团·虹龙矿道' },
    { n:50, label:'12 号泰坦：姬虫百百世 · Zone 36：虹龙洞最深矿坑' }
  ];
}

/* ---------- 左栏：异变推图信息块 ---------- */
function updateIncursionInfo(){
  var inc = gameState.incursion;
  var stage = inc.stage;
  var evilNow = isEvil();
  var killKey = evilNow ? ('e' + stage) : stage;
  var boss = bossAt(stage);

  setText(E('info-stage'), (evilNow ? '邪恶第 ' : '第 ') + stage + ' 关 · ' + boss.name);
  var firstExp = Math.max(1, Math.floor(clampNum(bossExpFirst(stage) * expGainMul(), NUM_MAX)));
  var rebExp = Math.max(0, Math.floor(clampNum(bossExpRebirth(stage) * expGainMul(), NUM_MAX)));
  setText(E('info-kill'), inc.killsEver[killKey] ? '已领取' : '+' + fmt(firstExp) + ' EXP');
  setText(E('info-kill2'), inc.killsThisRebirth[killKey] ? '已领取' : '+' + fmt(rebExp) + ' EXP');

  /* 里程碑还要看 4 号泰坦首杀与奇迹总等级，所以 sig 一并带上 */
  var msTitan4 = 0;
  if (TITANS[3] && gameState.adventure && gameState.adventure.titans && gameState.adventure.titans[TITANS[3].id]){
    msTitan4 = gameState.adventure.titans[TITANS[3].id].kills | 0;
  }
  var msWishSum = (typeof wishLevelSum === 'function') ? wishLevelSum() : 0;
  var sig = (evilNow ? 'E' : 'N') + '|' + (inc.bestStageEver | 0) + '|' +
            (evilNow ? 0 : Math.min(1, msTitan4)) + '|' + (evilNow ? 0 : (msWishSum >= 3 ? 1 : 0));
  var host = E('info-milestones');
  if (host && host.__sig !== sig){
    host.__sig = sig;
    var items = evilNow ? evilMilestoneItems() : [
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
      { n:104, label:'守矢奇迹', need:function(){ return msTitan4 >= 1; }, needText:'还需击败 1 次 4 号泰坦' },
      { n:108, label:'旧地狱街道地图' },
      { n:115, label:'隙间微调', need:function(){ return msWishSum >= 3; }, needText:'还需奇迹总等级 ≥ 3' },
      { n:116, label:'地灵殿地图' },
      { n:125, label:'地灵殿篇通关 · 5 号泰坦' },
      { n:128, label:'娜兹玲寻宝队' },
      { n:132, label:'命莲寺地图' },
      { n:140, label:'圣辇船甲板地图' },
      { n:150, label:'星莲船篇通关 · 6 号泰坦' },
      { n:153, label:'小神灵挂件' },
      { n:157, label:'命莲寺墓地地图' },
      { n:166, label:'梦殿大祀庙地图' },
      { n:175, label:'神灵庙篇通关 · 7 号泰坦' }
    ];
    MS_ITEMS = items;
    var done = 0, curLabel = null, nextList = [];
    for (var i = 0; i < items.length; i++){
      var stageOk = inc.bestStageEver >= items[i].n;
      var extraOk = items[i].need ? !!items[i].need() : true;
      var on = stageOk && extraOk;
      if (on){ done++; curLabel = items[i]; }
      else if (nextList.length < 2) nextList.push({ item: items[i], stageOk: stageOk, extraOk: extraOk });
    }

    var html = '<div class="ms-compact-top">已解锁 <b>' + done + '</b> / ' + items.length + ' 个里程碑</div>';
    html += curLabel
      ? ('<div class="ms-row on"><span class="ms-dot"></span><span>当前：第 ' + curLabel.n + ' 关 → ' + curLabel.label + '</span></div>')
      : ('<div class="ms-row"><span class="ms-dot"></span><span>当前：还没有达成任何里程碑</span></div>');

    for (var q = 0; q < nextList.length; q++){
      var e = nextList[q], it = e.item;
      var lack = (!e.stageOk) ? ('还差 ' + (it.n - inc.bestStageEver) + ' 关')
               : (e.stageOk && !e.extraOk && it.needText ? ('（' + it.needText + '）') : '');
      html += '<div class="ms-row next"><span class="ms-dot"></span><span>接下来：第 ' + it.n + ' 关 → ' + it.label + ' · ' + lack + '</span></div>';
    }

    html += '<button class="btn btn-mini ms-all" id="btn-ms-all">查看全部里程碑</button>';
    host.innerHTML = html;
    var allBtn = host.querySelector('#btn-ms-all');
    if (allBtn) allBtn.onclick = openMilestoneModal;
  }
}
