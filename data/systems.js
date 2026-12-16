/* =========================================================
   幻想乡 NGU —— 静态配置数据（模块化拆分版）
   由原 data.js 原样拆分，内容与拆分前逐字节一致，仅按主题分文件。
   全部挂载在 window.GAME_DATA 上，供后续 js/*.js 读取。
   ========================================================= */
/* ==== data/systems.js · NGU / 红雾 / 西行妖 / 挑战 / 信仰奇迹微调 ==== */
(function(){
  'use strict';
  window.GAME_DATA = window.GAME_DATA || {};

  /* ---- NGU_DEFS ---- */
  /* ---- NGU_DEFS：6 条灵力 NGU ----
     mode:'growth' → 收益 = getNguBonus(level, rate)（返回小数，0.015 = 1.5%/级）
     mode:'cd'     → 收益 = getNguCooldown(level, maxRed, k)（双曲渐近） */
  var NGU_DEFS = [
    { id:'atk',      name:'符卡增幅', baseCost:2500,  mode:'growth', rate:0.015, label:'主线攻防',
      lateGrowth:true,
      short:'主线攻防（前 100 级 +1.5%/级）',   effect:'每级永久提升异变推图总攻击与总防御' },
    { id:'train',    name:'修行悟性', baseCost:3500,  mode:'growth', rate:0.020, label:'修行速度',
      lateGrowth:true,
      short:'修行速度（前 100 级 +2.0%/级）',   effect:'每级永久提升基础修行速度' },
    { id:'adv',      name:'冒险体魄', baseCost:6000,  mode:'growth', rate:0.010, label:'力量韧性',
      lateGrowth:true,
      short:'冒险力量韧性（前 100 级 +1.0%/级）', effect:'每级永久提升冒险总力量与总韧性' },
    { id:'luck',     name:'寻宝直觉', baseCost:10000, mode:'growth', rate:0.010, label:'掉落率',
      short:'掉落率（前 100 级 +1.0%/级）',     effect:'每级永久提升冒险装备掉率（乘法叠加）' },
    { id:'spawn',    name:'刷怪提速', baseCost:14000, mode:'cd', maxRed:0.75, k:250, label:'刷怪时间',
      short:'刷怪时间 -75% 上限',  effect:'双曲渐近：刷新时间 = 2.0 × (1 − 缩减)，最高缩减 75%' },
    { id:'resonate', name:'异变共鸣', baseCost:22000, mode:'growth', rate:0.008, label:'重生 Number',
      short:'重生 Number（前 100 级 +0.8%/级）', effect:'每级提升异变轮回（重生）的 Number 结算倍率' }
  ];


  /* ---- NGU_MAGIC_DEFS：5 条魔力 NGU ---- */
  var NGU_MAGIC_DEFS = [
    { id:'mBlood',  name:'红雾浓缩', baseCost:3000,  mode:'growth', rate:0.015, label:'红雾产出',
      short:'红雾产出（前 100 级 +1.5%/级）',   effect:'每级永久提升红雾仪式产出' },
    { id:'mBoost',  name:'灵石共鸣', baseCost:5500,  mode:'growth', rate:0.012, label:'灵石强化',
      lateGrowth:true,
      short:'灵石强化（前 100 级 +1.2%/级）',   effect:'每级永久提升强化石（Boosts）的强化数值' },
    { id:'mSakura', name:'樱花催熟', baseCost:9000,  mode:'growth', rate:0.010, label:'西行妖',
      short:'西行妖（前 100 级 +1.0%/级）',     effect:'每级提升西行妖果实生长速度与种子产量' },
    { id:'mCd',     name:'时间褶皱', baseCost:15000, mode:'cd', maxRed:0.50, k:300, label:'泰坦冷却',
      short:'泰坦冷却 -50% 上限',  effect:'双曲渐近：所有泰坦刷新冷却最高缩减 50%' },
    { id:'mExp',    name:'境界洞察', baseCost:25000, mode:'growth', rate:0.008, label:'EXP 获取',
      short:'全局 EXP（前 100 级 +0.8%/级）',   effect:'每级永久提升全来源 EXP 获取' }
  ];

  /* ---- 邪恶 NGU（v0.23.0，邪恶难度专属，邪恶第 3 关解锁）----
     11 项与普通 NGU 完全独立：单级成本 = floor(baseCost × (L + 1))；
     收益由 js/systems.js 的 evilNguBonusOfDef(def, lv) 计算，返回「百分点」数值（r = 5.0 即前 100 级每级 +5%）：
       L <= 100       : pct = L × r
       100 < L <= 1000: pct = 100r + 2.2r × (L − 100)^0.65
       L > 1000       : pct = at1000 + 1.5r × (L − 1000)^0.40
                        at1000 = 100r + 2.2r × 900^0.65
     前 6 项（EVIL_NGU_DEFS）吃闲置灵力，后 5 项（EVIL_NGU_MAGIC_DEFS）吃闲置魔力。 */
  var EVIL_NGU_UNLOCK_STAGE = 3;

  var EVIL_NGU_DEFS = [
    { id:'e_atk', name:'邪恶符卡增幅', baseCost:2.5e8, r:5.0, mode:'growth', label:'主线攻防',
      short:'主线攻防（前 100 级 +5.0%/级）',
      effect:'每级永久提升异变推图总攻击与总防御' },
    { id:'e_train', name:'邪恶修行悟性', baseCost:3.5e8, r:6.0, mode:'growth', label:'修行速度',
      short:'修行速度（前 100 级 +6.0%/级）',
      effect:'每级永久提升基础修行速度' },
    { id:'e_adv', name:'邪恶冒险体魄', baseCost:6.0e8, r:4.0, mode:'growth', label:'冒险攻防血',
      short:'冒险力量 / 韧性 / 生命（前 100 级 +4.0%/级）',
      effect:'每级永久提升冒险总力量、总韧性与生命上限' },
    { id:'e_luck', name:'邪恶寻宝直觉', baseCost:1.0e9, r:2.0, mode:'growth', label:'掉率乘区',
      short:'掉落率（前 100 级 +2.0%/级）',
      effect:'每级永久提升冒险装备掉率（独立乘区）' },
    { id:'e_qp', name:'邪恶委托直觉', baseCost:1.4e9, r:2.5, mode:'growth', label:'QP 获取',
      short:'QP 获取（前 100 级 +2.5%/级）',
      effect:'每级永久提升委托点数（QP）获取' },
    { id:'e_resonate', name:'邪恶异变共鸣', baseCost:2.2e9, r:3.0, mode:'growth', label:'邪恶轮回倍率',
      short:'邪恶轮回倍率（前 100 级 +3.0%/级）',
      effect:'每级提升邪恶异变轮回（重生）的 Number 结算倍率' }
  ];

  var EVIL_NGU_MAGIC_DEFS = [
    { id:'em_blood', name:'邪恶红雾浓缩', baseCost:3.0e8, r:5.0, mode:'growth', label:'红雾产出',
      short:'红雾产出（前 100 级 +5.0%/级）',
      effect:'每级永久提升红雾仪式产出' },
    { id:'em_card', name:'邪恶四季凝卡', baseCost:5.5e8, r:2.5, mode:'growth', label:'卡速与魔尘',
      short:'四季卡牌凝聚速度与魔尘（前 100 级 +2.5%/级）',
      effect:'每级永久提升四季卡牌凝聚速度与四季魔尘产出' },
    { id:'em_beard', name:'邪恶付丧共鸣', baseCost:9.0e8, r:3.5, mode:'growth', label:'付丧与小神灵成长',
      short:'付丧灵气与小神灵成长（前 100 级 +3.5%/级）',
      effect:'每级永久提升付丧灵气生长速度与小神灵成长速度' },
    { id:'em_wish', name:'邪恶祈愿褶皱', baseCost:1.5e9, r:4.0, mode:'growth', label:'奇迹与微调速度',
      short:'守矢奇迹与隙间微调速度（前 100 级 +4.0%/级）',
      effect:'每级永久提升守矢奇迹研发与隙间微调速度' },
    { id:'em_exp', name:'邪恶境界洞察', baseCost:2.5e9, r:2.5, mode:'growth', label:'全局 EXP',
      short:'全局 EXP（前 100 级 +2.5%/级）',
      effect:'每级永久提升全来源 EXP 获取' }
  ];



  /* ---- CHALLENGES ---- */
  var CHALLENGES = [
    { id:'noGear', name:'红白无装挑战', runMax:3, targets:[20, 32, 44],
      limit:'装备属性与全部词条暂时失效（装备仍穿在身上，只是不算数）',
      reward:'主线攻击 / 防御永久 +25%；所有基础修行能耗 ×0.9（下限可到 0.02）',
      short:'攻击防御 +25% / 修行减耗',
      flavor:'灵梦：穿成这样都能打，说明你本来也不靠装备。' },

    { id:'cirno', name:'琪露诺智商挑战', runMax:3, targets:[16, 28, 40],
      limit:'灵力上限与魔力上限被锁死为 99，全部 NGU 加成失效',
      reward:'灵力上限 / 魔力上限 / 全 NGU 速度 各永久 +15%',
      short:'双上限 +15% / NGU 速度 +15%',
      flavor:'⑨＋⑨＝⑨⑨，这就是幻想乡的数学。' },

    { id:'noBlood', name:'无红雾极速挑战', runMax:3, targets:[26, 36, 48], timeLimit:30 * 60,
      limit:'禁用红雾仪式与核爆，30 分钟内必须推完目标关卡',
      reward:'所有泰坦刷新冷却 -10%；全局 EXP 获取 +15%',
      short:'泰坦冷却 -10% / EXP +15%',
      flavor:'帕秋莉把红茶壶收走了，只能靠灵力硬肝。' }
  ];

  /* ---- EVIL_CHALLENGES：邪恶专属挑战（v0.23.0，邪恶第 10 关解锁）----
     独立数组，不混进普通 CHALLENGES；目标关是邪恶难度关卡（1..25），
     完成次数记录在 gameState.evil.challenges = { evilNoGear, evilSpeed }。 */
  var EVIL_CHAL_UNLOCK_STAGE = 10;

  var EVIL_CHALLENGES = [
    { id:'evilNoGear', name:'邪恶无装挑战', runMax:3, targets:[5, 10, 15], gearDisabled:true,
      limit:'装备属性与全部词条暂时失效（装备仍穿在身上，只是不算数）',
      reward:'邪恶 NGU 速度永久 +25%；主线与冒险全攻防永久 +50%',
      short:'邪恶 NGU 速度 +25% / 全攻防 +50%',
      rewardNguSpeedPct:25, rewardAllStatsPct:50,
      flavor:'灵梦：连装备都不让穿？行，反正邪恶难度本来也不讲道理。' },

    { id:'evilSpeed', name:'邪恶极速 20 分钟', runMax:3, targets:[6, 12, 18], timeLimit:20 * 60,
      limit:'20 分钟内推完目标关卡（带挑战专属轮回加速）',
      reward:'四季卡牌产速永久 +20%；全局 EXP 永久 +25%',
      short:'四季卡牌产速 +20% / EXP +25%',
      rewardCardSpeedPct:20, rewardExpPct:25,
      flavor:'咲夜把怀表塞给你：二十分钟，多一秒都没有。' }

    /* v0.24.0：邪恶挑战补齐 5 项完整矩阵（前 2 项键名与进度原样保留，以下 3 项独立 ID 追加）
       unlockEvilStage 为各自解锁门槛；缺省时按 EVIL_CHAL_UNLOCK_STAGE（10）处理。
       完成次数同样记在 gameState.evil.challenges（0..3），全难度永久生效。 */
    ,{ id:'evil_basic', name:'邪恶极简修行', runMax:3, targets:[8, 14, 20], unlockEvilStage:12,
      limit:'红雾科技、守矢奇迹、付丧灵气对主线攻防的倍率强制锁定为 1（回归纯修行与 NGU 硬刚）',
      reward:'夜雀食堂 CP 获取永久 +25%；邪恶基础修行收益永久 ×1.5（叠乘）',
      short:'食堂 CP +25% / 邪恶基础修行 ×1.5',
      rewardCookCPPct:25, rewardEvilBasicTrainMul:1.5,
      flavor:'米斯蒂娅：吃饱了才有力气硬刚，别老想着靠奇迹和灵气走捷径。' }

    ,{ id:'evil_no_magic', name:'邪恶禁魔试炼', runMax:3, targets:[9, 15, 21], unlockEvilStage:14,
      limit:'禁止向任何魔力功能分配魔力（自动收回已分配魔力）；血魔法与普通/邪恶魔力 NGU 进度暂停且倍率锁定为 1',
      reward:'魔力上限与恢复永久 +35%（加算）；邪恶魔力 NGU 速度永久 +30%（加算）',
      short:'魔力上限/恢复 +35% / 邪恶魔力 NGU +30%',
      rewardMagicCapPct:35, rewardEvilMagicNguSpeedPct:30,
      flavor:'帕秋莉把魔导书全锁进了地下室：今天谁也别想碰魔力。' }

    ,{ id:'evil_no_ngu', name:'邪恶断网修行（无 NGU）', runMax:3, targets:[10, 16, 22], unlockEvilStage:16,
      limit:'普通 NGU 与邪恶 NGU 的全部倍率强制锁定为 1，NGU 进度暂停',
      reward:'普通与邪恶 NGU 全局速度永久 +25%（加算）；冒险全攻防永久 +40%（加算）',
      short:'全 NGU 速度 +25% / 冒险全攻防 +40%',
      rewardAllNguSpeedPct:25, rewardAdvAllStatsPct:40,
      flavor:'八云紫把网线拔了：Numbers 暂时不准 Going Up，靠手打吧。' }
  ];

  /* ---- CHALLENGE_REBIRTH：挑战内「轮內重生」加速曲线（v0.20.17） ----
     普通模式的时间系数是「5 → 60 分钟二次曲线」（前 5 分钟恒 0，防秒重生套利），
     限时挑战只有 20~30 分钟，撑不起这条曲线：20 分钟才 0.0744，10 分钟只有 ×1.01，
     于是挑战内单开一条曲线 + 一层挑战专属加速倍率。
     两张表都是 [分钟, 值] 折线：区间内线性插值，超出两端取端点（单调不降）。
     - 时间系数：1.5 分钟起涨，5 分钟 0.78，10 分钟 1.85，12 分钟 2.30，20 分钟封顶 2.90
     - 加速倍率：1.00 起，5 分钟 1.15，10 分钟 1.20，12 分钟 1.24，20 分钟封顶 1.35
     两者相乘后，第 15 关 5 分钟约 ×2.75、10 分钟约 ×5.33；第 21 关 5 分钟约 ×2.98、10 分钟约 ×5.94。 */
  var CHALLENGE_TF_STOPS = [
    [0, 0], [1.5, 0], [3, 0.45], [5, 0.78], [10, 1.85], [12, 2.30], [20, 2.90]
  ];
  var CHALLENGE_ACCEL_STOPS = [
    [0, 1], [1.5, 1], [3, 1.06], [5, 1.15], [10, 1.20], [12, 1.24], [20, 1.35]
  ];


/* ---- SAKURA_FRUITS ---- */
  var SAKURA_GROWTH = 10 * 60;   // 每阶生长所需秒数
  var SAKURA_MAX_TIER = 10;      // 果实最高阶

  var SAKURA_FRUITS = [
    { id:'energy',   name:'灵力之果', type:'energy', baseSeedCost:10, unlockStage:45,
      desc:'吃起来像薄荷糖，灵梦一口气能炫十个。' },
    { id:'wisdom',   name:'智慧之果', type:'exp',    baseSeedCost:15, unlockStage:49,
      desc:'帕秋莉声称里面浓缩了三本魔导书的精华。' },
    { id:'body',     name:'体魄之果', type:'body',   baseSeedCost:20, unlockStage:53,
      desc:'咬一口差点崩掉灵梦的门牙，难怪加韧性。' },
    { id:'crimson',  name:'绯红之果', type:'blood',  baseSeedCost:25, unlockStage:57,
      desc:'蕾米莉亚坚决否认这是从她的红茶壶里长出来的。' },
    { id:'lucky',    name:'幸运之果', type:'luck',   baseSeedCost:30, unlockStage:61,
      desc:'吃了它，你距离全图鉴 Lv.100 又近了 0.5%。' },
    { id:'voidfruit',name:'虚数之果', type:'void',   baseSeedCost:40, unlockStage:65,
      desc:'幽幽子说这是西行妖最好吃的一颗果子，味道像指数函数。' }
  ];

  /* ---- BLOOD_RITUALS：8 阶（按累计红雾解锁，重生清空本轮次数） ----
     v0.20.8：单次所需进度是固定常量（对齐原版 NGU Idle 的 Blood Magic），
     不再随完成次数递增 —— 点一次「上限」就能稳定保持满速，不会几秒后又掉速。
     阶梯：序号越大单次进度与单次产出同步拉高，且「产出 ÷ 进度」逐阶递增
     （0.0033 → 0.1000 红雾每点魔力），魔力够用时应尽量往高阶灌。 */
  var BLOOD_RITUALS = [
    { id:'r1', name:'红茶萃取',       cost:300,         yield:1,      reqBlood:0 },
    { id:'r2', name:'蝙蝠低语',       cost:1200,        yield:6,      reqBlood:10 },
    { id:'r3', name:'红雾扩散',       cost:5000,        yield:35,     reqBlood:100 },
    { id:'r4', name:'猩红月蚀',       cost:20000,       yield:220,    reqBlood:1500 },
    { id:'r5', name:'绯红晚宴',       cost:85000,       yield:1500,   reqBlood:20000 },
    { id:'r6', name:'血色尖塔',       cost:350000,      yield:10000,  reqBlood:250000 },
    { id:'r7', name:'永恒鲜红之月',   cost:1500000,     yield:75000,  reqBlood:3000000 },
    { id:'r8', name:'红魔馆终焉仪式', cost:6000000,      yield:600000, reqBlood:40000000 }
  ];

  /* ---- BLOOD_PERKS：红雾永久科技树（重生保留） ----
     消耗 = floor(base * mul ^ 当前等级) */
  var BLOOD_PERKS = [
    { id:'alchemy',   name:'高效炼丹术',   maxLv:5,  base:2000,  mul:4,
      effect:'灵丹冷却 -5 分钟（60 分钟 → 最低 35 分钟），灵丹永久属性 +20%' },
    { id:'nguFeed',   name:'血雾反哺 NGU', maxLv:10, base:5000,  mul:3,
      effect:'全部 NGU（灵力 + 魔力）速度 +12%' },
    { id:'thrift',    name:'红魔馆节流术', maxLv:5,  base:15000, mul:5,
      effect:'重生时保留本轮红雾存量的 5%（最高 25%）' },
    { id:'wisdom',    name:'猩红智慧',     maxLv:10, base:25000, mul:3.5,
      effect:'全局 EXP 获取 +4%' },
    { id:'sakuraFert',name:'樱树血肥',     maxLv:10, base:50000, mul:3.5,
      effect:'西行妖果实生长速度 +5%' }
  ];

  /* ---- WISH_DEFS：守矢神社奇迹（第 104 关解锁，且需先打赢 4 号泰坦）
     速率按「三资源乘积开方 ×3」收紧后，成本同步回到 1.5e6 ~ 5e7 量级，
     保证刚开时单级十几分钟、高中阶要挂机积累 ---- */
  /* ---- DIGGER_DEFS：娜兹玲寻宝队（第 128 关解锁） ----
     mode:'mul' → 每级 ×(1+perLv)，第 5 级之后每级改按 softPerLv；'lin' 线性；'pct' 加点
     升级：DIGGER_GPS_REF × 分钟数 × upWeight（分钟表在 js/formulas.js）
     运行：DIGGER_DRAIN_REF × drainWeight × 3.4^(actLv-1) 赛钱 / 秒 */
  var DIGGER_SLOT_BASE = 2;      // 初始开工槽
  var DIGGER_SLOT_MAX  = 6;      // 上限（EXP 商店 +2 / AP +1 / 奇迹 +1）

  var DIGGER_DEFS = [
    { id:'exp',   name:'鼠鼠经验探测器', short:'经验', tag:'EXP',     mode:'lin', perLv:0.15,
      upWeight:0.9,  drainWeight:0.8, desc:'每级 +15% EXP 获取（乘区叠加）' },
    { id:'drop',  name:'飞碟掉落雷达',   short:'掉落', tag:'掉率',    mode:'pct', perLv:0.20,
      upWeight:1.0,  drainWeight:1.0, desc:'每有效级提供 20% 相对掉率加成，与同类加成线性相加，本项最多提供 100%（3 级 = ×1.60）。例：基础 1%、无其它加成时，1 级 → 1.2%' },
    { id:'stats', name:'毗沙门攻防炉',   short:'攻防', tag:'主线',    mode:'mul', perLv:0.35, softPerLv:0.12,
      upWeight:1.25, drainWeight:1.5, desc:'每级 ×1.35 基础攻击与防御（第 5 级之后每级 ×1.12）' },
    { id:'adv',   name:'幽灵船冒险锚',   short:'冒险', tag:'冒险',    mode:'mul', perLv:0.28, softPerLv:0.12,
      upWeight:1.1,  drainWeight:1.2, desc:'每级 ×1.28 冒险力量、韧性与生命上限（第 5 级之后 ×1.12）' },
    { id:'engu',  name:'能量 NGU 增幅器', short:'E-NGU', tag:'NGU',  mode:'mul', perLv:0.25, softPerLv:0.12,
      upWeight:1.2,  drainWeight:1.4, desc:'每级 ×1.25 灵力 NGU 进度速度（第 5 级之后 ×1.12）' },
    { id:'mngu',  name:'魔力 NGU 增幅器', short:'M-NGU', tag:'NGU',  mode:'mul', perLv:0.25, softPerLv:0.12,
      upWeight:1.2,  drainWeight:1.4, desc:'每级 ×1.25 魔力 NGU 进度速度（第 5 级之后 ×1.12）' },
    { id:'wish',  name:'信仰奇迹加速器', short:'奇迹', tag:'信仰',    mode:'mul', perLv:0.20, softPerLv:0.10,
      upWeight:1.25, drainWeight:1.6, desc:'每级 ×1.20 守矢奇迹与隙间微调速度（第 5 级之后 ×1.10）' },
    { id:'blood', name:'红雾血池抽水机', short:'红雾', tag:'红雾',    mode:'mul', perLv:0.30, softPerLv:0.12,
      upWeight:1.1,  drainWeight:1.3, desc:'每级 ×1.30 红雾仪式产出（第 5 级之后 ×1.12）' }
  ];

  /* ---- TSUKU_DEFS：付丧灵气（Beards of Power，第 178 关解锁） ----
     零抢占：激活不扣也不占灵力 / 魔力，只看「对应资源的总量（上限 × 效率）」的温和幂次自动生长。
     每条灵气 = 两个等级 + 一个进度池：
       tempLv 本轮临时等级（重生归零）；permLv 永久银行（重生按比例入库）；prog 单级进度池（0 ≤ prog < req(tempLv)）。
     生效倍率 = 1 + k × (permLv + 激活中的 tempLv)^0.65，双段温和，后期不会炸。
     生长（改成「进度池 + 单级需求曲线」，不再按秒直接加等级）：
       gainPerSec   = TSUKU_BASE_SPEED × max(1, totalCap × power)^TSUKU_CAP_POW
       req(tempLv)  = TSUKU_REQ_BASE × TSUKU_REQ_GROW^tempLv × (1 + tempLv × TSUKU_REQ_LIN)
       prog += gainPerSec × dt；while (prog >= req(temp)) { prog -= req(temp); temp += 1 }
     TSUKU_BASE_SPEED 的标定过程写在 js/systems.js 的 tsukuSpeedOf() 注释里。 */
  var TSUKU_UNLOCK_STAGE = 178;        // 击败第 178 关解锁
  var TSUKU_SLOT_BASE = 1;             // 初始激活槽
  var TSUKU_SLOT_MAX = 6;              // 最多 6 槽
  var TSUKU_MIN_MINUTES = 30;          // 本轮 ≥30 分钟才入库（防秒刷）
  var TSUKU_BANK_RATE = 0.10;          // 入库比例 10%
  var TSUKU_BANK_RATE_BONUS = 0.05;    // misc7 毕业套再 +5 个百分点（10% → 15%）
  /* 曲线标定（1e23 为 178 关刚解锁的资源量级基准，1e22~1e24 取中）：
     req 曲线积分后 P(30)=10,131、P(120)=282,994；取「1 小时 30 级」为锚点 → gain(1e23)=2.951/秒，
     此时 24 小时 = 116 级；资源上限再涨一个数量级（1e24，一天推图常态）24 小时即 135 级。
     单个标量无法同时命中「1 小时 15~30 / 24 小时 120~220」两端，原因见 js/systems.js 注释。 */
  var TSUKU_BASE_SPEED = 2.57e-5;      // 每秒入池进度 = base × max(1, 总量)^0.22
  var TSUKU_CAP_POW = 0.22;            // 资源规模幂次
  var TSUKU_REQ_BASE = 120;            // req(0)：升 1 级门槛
  var TSUKU_REQ_GROW = 1.015;          // 每级指数增长
  var TSUKU_REQ_LIN = 0.08;            // 每级线性附加
  var TSUKU_EFF_POW = 0.65;            // 生效倍率幂次
  var TSUKU_MAX_LV = 1e15;             // 等级护栏
  var TSUKU_MAX_STEPS = 10000;         // 单 tick 最多升几级（防大步长卡死）
  /* v0.21.2：进度池的独立护栏。原来 prog 与等级共用 TSUKU_MAX_LV，而下一级需求是
     120 × 1.015^lv ×(1+0.08lv) 的指数曲线：lv 约 2400 之后 req 就超过 1e15，
     进度永远攒不满一级，面板上的进度条会死在同一格。现在进度单独放到 1e300，
     并在需求溢出 double（lv 约 47000，实际不可达）时把 req 收口到同一常量：
     到达该点只继续攒进度、不再升级，明确「最高等级行为」。 */
  var TSUKU_PROG_MAX = 1e300;          // 进度池护栏（同时也是 req 的溢出收口值）
  var TSUKU_REF_TOTAL = 1e23;          // 标定基准总规模（公式不再除它，只做注释 / 自检引用）
  var TSUKU_GROW_POW = TSUKU_CAP_POW;      // 旧名兼容（js/state.js 里有同名别名）
  var TSUKU_BASE_RATE = TSUKU_BASE_SPEED;  // 旧名兼容（同上）

  /* 六条灵气的 id / 驱动资源 / 系数 k 严格照新稿表格：
     gohei 0.08、broom 0.06、teacup 0.04（灵力驱动）；grimoire 0.12、hakkero 0.05、mallet 0.025（魔力驱动）。
     八卦炉的 id 由旧名 furnace 改成 hakkero —— js/formulas.js 早就在调 tsukuMul('hakkero')，
     旧 id 会让那两个乘区一直是哑的；旧存档里的 furnace 由 js/state.js 清洗时整条迁到 hakkero
     （temp / perm / prog / 激活标记一起搬，两个字段同时存在时以 hakkero 为准，不叠加）。 */
  var TSUKU_DEFS = [
    { id:'gohei',    name:'御币之魂',   src:'energy', k:0.080, tag:'攻防',
      desc:'那柄被你拿去敲了十年毛玉的博丽御币。它终于想通了：与其造反，不如帮你涨点攻击防御。' },
    { id:'broom',    name:'扫帚之魂',   src:'energy', k:0.060, tag:'冒险',
      desc:'扫了半辈子神社台阶的老扫帚，飞起来比你还稳。它只负责让冒险力量与韧性好看一点。' },
    { id:'teacup',   name:'茶杯之魂',   src:'energy', k:0.040, tag:'NGU 速度',
      desc:'灵梦喝了十年茶的那只缺角杯子。茶凉了，灵气还在，于是它决定去给 NGU 加速。' },
    { id:'grimoire', name:'魔导书之魂', src:'magic',  k:0.120, tag:'Number',
      desc:'魔理沙借走不还的那本魔导书。它偷偷记住了你的异变倍率，并决定往上再加一层。' },
    { id:'hakkero',  name:'八卦炉之魂', src:'magic',  k:0.050, tag:'赛钱 / 寻宝',
      desc:'迷你八卦炉里那点核反应堆余温。它负责烧钱——这次是帮你多烧点赛钱出来。' },
    { id:'mallet',   name:'万宝槌余韵', src:'magic',  k:0.025, tag:'掉落 / 小神灵',
      desc:'万宝槌掉下来的那点残魔。敲不动世界了，但还能让掉落和小神灵稍微变大一点点。' }
  ];

  /* ---- MACGUFFIN_DEFS：小神灵挂件（第 153 关解锁，对应 NGU Idle 的 MacGuffins） ----
     本轮等级 cur 只在「装备进槽位」时参与计算；永久等级 perm 重生固化后一直生效。
     倍率：mul = 1 + ((cur + perm) × rate)^0.75（幂次平滑，防后期爆炸） */
  var MACGUFFIN_SLOT_BASE = 2;
  var MACGUFFIN_SLOT_MAX  = 6;
  var MACGUFFIN_SOLIDIFY_MIN_MINUTES = 30;   // 本轮时长不足 30 分钟不固化
  var MACGUFFIN_SOLIDIFY_RATE = 0.5;         // 固化比例 50%（misc6 毕业 +10%）
  var MACGUFFIN_MAX_LEVEL = 1e6;             // 本轮/永久等级的硬上限（防固化溢出到 Infinity）

  var MACGUFFIN_DEFS = [
    { id:'red',     name:'赤欲小神灵', short:'赤', color:'#C0392B', eff:'atk',    rate:0.06,
      desc:'基础攻击与防御倍率' },
    { id:'blue',    name:'青欲小神灵', short:'青', color:'#2E86DE', eff:'energy', rate:0.05,
      desc:'灵力上限与回复速度' },
    { id:'green',   name:'翠欲小神灵', short:'翠', color:'#27AE60', eff:'magic',  rate:0.05,
      desc:'魔力上限与回复速度' },
    { id:'purple',  name:'紫欲小神灵', short:'紫', color:'#8E5BC4', eff:'faith',  rate:0.05,
      desc:'信仰上限与回复速度' },
    { id:'gold',    name:'金欲小神灵', short:'金', color:'#C9A227', eff:'money',  rate:0.05,
      desc:'赛钱产出与寻宝队效率' },
    { id:'white',   name:'白欲小神灵', short:'白', color:'#8E8E8E', eff:'adv',    rate:0.05,
      desc:'冒险攻防与生命上限' },
    { id:'orange',  name:'橙欲小神灵', short:'橙', color:'#E67E22', eff:'speed',  rate:0.04,
      desc:'NGU、守矢奇迹与隙间微调速度' },
    { id:'rainbow', name:'虹欲小神灵', short:'虹', color:'#D97894', eff:'luck',   rate:0.05,
      desc:'EXP 获取与掉落率' }
  ];

  var WISH_DEFS = [
    { id:'wish_tsuku_slot', name:'付丧灵气的供奉台', maxLv:1, baseCost:2.5e7, tag:'灵气',
      desc:'付丧灵气激活槽 +1（六槽里唯一由奇迹给的第 5 格）' },
    { id:'auto_sakura', name:'冥界自动园丁', maxLv:1, baseCost:2.0e6, tag:'西行妖',
      desc:'西行妖果实长到满阶时自动收获（可在西行妖页切换「自动食用 / 自动转种子」）' },
    { id:'wish_slot',   name:'双倍愿望位',   maxLv:2, baseCost:5.0e6, tag:'容量',
      desc:'同时激活的奇迹 +1（1 → 2 → 3）',
      costAt:function(lv){ return lv <= 0 ? 5.0e6 : 5.0e7; } },
    { id:'pit_cd',      name:'快速赛钱',     maxLv:5, baseCost:3.0e6, tag:'赛钱箱',
      desc:'博丽赛钱箱冷却每级 -5 分钟（60 → 35 分钟）',
      costAt:function(lv){ return 3.0e6 * (lv + 1); } },
    { id:'wish_atk',    name:'神德加护',     maxLv:10, baseCost:1.2e5, tag:'主线',
      desc:'主线总攻击与总防御每级 ×1.15（满级约 ×4.05）',
      /* 前三阶 12万 / 20万 / 33万：104 关刚解锁后 5~30 分钟就能拿到第一段正反馈 */
      costAt:function(lv){
        if (lv <= 0) return 1.2e5;
        if (lv === 1) return 2.0e5;
        if (lv === 2) return 3.3e5;
        return Math.floor(3.3e5 * Math.pow(1.9, lv - 2));
      } },
    { id:'wish_ngu',    name:'祈愿增幅 NGU', maxLv:10, baseCost:2.0e6, tag:'NGU',
      desc:'全部 NGU 速度每级 +20%',
      costAt:function(lv){ return 2.0e6 * Math.pow(1.7, lv); } },
    { id:'wish_faith',  name:'香火鼎盛',     maxLv:5, baseCost:4.0e6, tag:'信仰',
      desc:'信仰基础恢复与效率每级 +25%',
      costAt:function(lv){ return 4.0e6 * Math.pow(2.0, lv); } },
    { id:'wish_adv',    name:'御柱体魄',     maxLv:10, baseCost:3.0e6, tag:'冒险',
      desc:'冒险力量与韧性每级 ×1.15',
      costAt:function(lv){ return 3.0e6 * Math.pow(1.8, lv); } },
    { id:'wish_automerge', name:'隙间自动合装', maxLv:1, baseCost:1.5e7, tag:'背包',
      desc:'背包内同名未满装备自动向下合并，彻底防爆仓' },
    { id:'wish_digger',  unlockStage:128, name:'寻宝队工头契约', maxLv:1, baseCost:2.4e7, tag:'寻宝',
      desc:'娜兹玲寻宝队同时开工槽位 +1（三路合计最多 6 槽）' },
    { id:'wish_macguffin', unlockStage:153, name:'小神灵供奉台', name:'小神灵供奉台', maxLv:1, baseCost:3.6e7, tag:'挂件',
      desc:'小神灵挂件槽位 +1（三路合计最多 6 槽）' }
  ];


  /* ---- HACK_DEFS：隙间微调（第 115 关解锁 + 奇迹总等级 ≥ 3，纯信仰消耗） ---- */
  var HACK_DEFS = [
    { id:'h_atk',   name:'境界·攻防篡改', baseCost:40000, lin:0.04, msStep:5,  msMul:1.24, tag:'主线',
      desc:'主线总攻防线性 +4% / 级，每 5 级里程碑 ×1.24' },
    { id:'h_adv',   name:'境界·肉体调律', baseCost:48000, lin:0.02, msStep:5,  msMul:1.20, tag:'冒险',
      desc:'冒险力量与韧性线性 +2% / 级，每 5 级里程碑 ×1.20' },
    { id:'h_ngu',   name:'境界·数值加速', baseCost:64000, lin:0.03, msStep:5,  msMul:1.20, tag:'NGU',
      desc:'全局 NGU 速度线性 +3% / 级，每 5 级里程碑 ×1.20' },
    { id:'h_money', name:'境界·赛钱通胀', baseCost:56000, lin:0.05, msStep:5,  msMul:1.30, tag:'赛钱',
      desc:'赛钱每秒产出线性 +5% / 级，每 5 级里程碑 ×1.30' },
    { id:'h_exp',   name:'境界·经验萃取', baseCost:96000, lin:0.02, msStep:10, msMul:1.20, tag:'EXP',
      desc:'全局 EXP 线性 +2% / 级，每 10 级里程碑 ×1.20' },
    { id:'h_wish',  name:'境界·祈愿共鸣', baseCost:80000, lin:0.03, msStep:5,  msMul:1.20, tag:'奇迹',
      desc:'守矢奇迹研发速度线性 +3% / 级，每 5 级里程碑 ×1.20' }
  ];



  /* ---- 四季卡牌（Cards，第 228 关解锁）----
     独立卡组暂存栏（不占背包），默认每 20 分钟凝聚 1 张随机季节卡牌，
     冒险击杀怪物每次额外缩短 2 秒冷却；卡速受装备 / 经验商店 / misc9 加成。
     卡牌带一个季节（稀有度 + 基值）与一个永久属性类型：
       献祭（Cast）消耗四季魔尘，把该季节 base 点基值永久加进对应属性；
       分解（Yeet）返还魔尘；每张卡可锁定保护。
     属性倍率 = 1 + coef × pts^pow（平滑递减，跨重生 / 跨难度永久保留）。 */
  var CARD_SEASONS = [
    { id:'spring', name:'春·樱粉', rarity:'普通', weight:55, base:1.0,  castCost:10,  yeet:6,  color:'#E86FA8',
      desc:'樱花魔力凝成的普通卡，拆尘或献祭都顺手。' },
    { id:'summer', name:'夏·翠绿', rarity:'精良', weight:28, base:2.2,  castCost:22,  yeet:14, color:'#2E9E5B',
      desc:'盛夏魔力凝成的精良卡，基值 ×2.2。' },
    { id:'autumn', name:'秋·枫橙', rarity:'史诗', weight:13, base:5.0,  castCost:48,  yeet:32, color:'#D2691E',
      desc:'漫山红叶烧出的史诗卡，基值 ×5.0。' },
    { id:'winter', name:'冬·冰金', rarity:'传说', weight:4,  base:12.0, castCost:100, yeet:70, color:'#C9A227',
      desc:'严冬暴雪压出的传说金卡，基值 ×12.0。' }
  ];

  var CARD_DEFS = [
    { id:'atk',  name:'主线攻防', short:'攻防', coef:0.030, pow:0.82,
      desc:'主线总攻击与总防御永久提升：1 + 0.03 × 基值^0.82。' },
    { id:'adv',  name:'冒险力量与韧性', short:'冒险', coef:0.025, pow:0.82,
      desc:'冒险力量与韧性永久提升：1 + 0.025 × 基值^0.82。' },
    { id:'cap',  name:'全资源上限', short:'上限', coef:0.030, pow:0.82,
      desc:'灵力 / 魔力 / 信仰上限永久提升：1 + 0.03 × 基值^0.82。' },
    { id:'eff',  name:'全资源效率与恢复', short:'效率', coef:0.025, pow:0.82,
      desc:'灵力 / 魔力 / 信仰的效率与恢复速度永久提升：1 + 0.025 × 基值^0.82。' },
    { id:'ngu',  name:'全部 NGU 速度', short:'NGU', coef:0.030, pow:0.82,
      desc:'灵力 NGU 与魔力 NGU 进度速度永久提升：1 + 0.03 × 基值^0.82。' },
    { id:'wish', name:'奇迹与微调速度', short:'奇迹', coef:0.030, pow:0.82,
      desc:'守矢奇迹与隙间微调速度永久提升：1 + 0.03 × 基值^0.82。' },
    { id:'grow', name:'付丧灵气与小神灵成长', short:'成长', coef:0.025, pow:0.82,
      desc:'付丧灵气生长与小神灵成长速度永久提升：1 + 0.025 × 基值^0.82。' },
    { id:'luck', name:'EXP / QP / 掉率综合', short:'综合', coef:0.015, pow:0.78,
      desc:'EXP 获取、QP 获取与冒险掉率永久提升：1 + 0.015 × 基值^0.78。' }
  ];

  var CARDS_CONFIG = {
    unlockStage: 228,
    capacity: 12,          // 四季卡组暂存栏「基础容量」（12，不占背包；实际容量见 js/systems.js 的 cardCapacity()，可扩到 24）
    genSeconds: 20 * 60,   // 基础凝聚间隔 20 分钟
    killReduceSec: 2,      // 每次冒险击杀额外缩短 2 秒
    dustPerMin: 1,         // 基础四季魔尘自动产出 1 / 分钟
    dustMax: 1e15,
    castMax: 1e15,         // 单属性基值上限（防溢出）
    shopSpeedPerLv: 0.03   // 经验商店「四季卡牌凝聚加速」每级 +3%
  };

  /* —— 导出 —— */
  window.GAME_DATA.NGU_DEFS = NGU_DEFS;
  /* —— 幻想乡委托板（第 203 关解锁）——
     majorSeconds：每 90 分钟补发 1 个重要委托，囤积上限 majorMax
     idleSeconds ：佛系模式每 5 秒自动推进 1 点
     need*       ：委托物需求区间（纯计数，不占背包格）
     major/minorBase/PerStage：奖励 = round((base + bestStage × perStage) × qpGainMul()) */
  window.GAME_DATA.QUEST_CONFIG = {
    unlockStage: 203,
    majorSeconds: 5400,
    majorMax: 6,
    idleSeconds: 5,
    majorNeedMin: 15,
    majorNeedMax: 50,
    minorNeedMin: 15,
    minorNeedMax: 30,
    majorBase: 50,
    majorPerStage: 0.35,
    minorBase: 12,
    minorPerStage: 0.08,
    manualChanceBase: 0.25,
    manualChancePow: 0.25,
    manualChanceCap: 0.8,
    idleRateBase: 0.5,
    idleRatePerLv: 0.07
  };
  /* per = 每级生效的百分点（qp_idle 是自动委托收益，其余见各自说明） */
  window.GAME_DATA.QP_SHOP = [
  {
    "id": "qp_idle",
    "name": "佛系委托精通",
    "maxLv": 5,
    "base": 80,
    "growth": 2,
    "per": 7,
    "desc": "自动委托收益每级 +7 个百分点，50% → 85%"
  },
  {
    "id": "qp_all_cap",
    "name": "全资源上限增幅",
    "maxLv": 20,
    "base": 120,
    "growth": 1.35,
    "per": 15,
    "desc": "灵力、魔力、信仰上限每级 +15%，独立乘区"
  },
  {
    "id": "qp_all_stats",
    "name": "全攻防永久乘区",
    "maxLv": 25,
    "base": 150,
    "growth": 1.35,
    "per": 20,
    "desc": "主线与冒险力量、韧性每级 +20%，独立乘区"
  },
  {
    "id": "qp_tsuku_bank",
    "name": "付丧灵气入库精通",
    "maxLv": 5,
    "base": 300,
    "growth": 2.2,
    "per": 1,
    "desc": "每级重生入库比例 +1 个百分点，最多 +5%"
  },
  {
    "id": "qp_mac_bank",
    "name": "小神灵固化精通",
    "maxLv": 5,
    "base": 300,
    "growth": 2.2,
    "per": 2,
    "desc": "每级重生固化比例 +2 个百分点，最多 +10%"
  },
  {
    "id": "qp_trinket_slot",
    "name": "额外饰品装备槽",
    "maxLv": 1,
    "base": 2500,
    "growth": 1,
    "per": 0,
    "desc": "永久增加 1 个饰品槽，最多同时穿戴 4 件饰品"
  },
  {
    "id": "qp_card_slot",
    "name": "四季卡组扩容",
    "maxLv": 2,
    "base": 600,
    "growth": 2.0,
    "per": 2,
    "desc": "四季卡组暂存栏每级 +2 张卡槽，2 级合计 +4 张（卡槽 12 → 24 的三处来源之一：经验商店 +6、圈钱小店 +2、QP 商店 +4）"
  },
  {
    "id": "qp_mayo",
    "name": "四季魔尘增产",
    "maxLv": 4,
    "base": 400,
    "growth": 1.8,
    "per": 25,
    "desc": "四季魔尘产出每级 +25%（独立乘区，4 级满级 ×2）"
  }
];
  /* =========================================================
     v0.24.0：夜雀食堂（Cooking）数据
     · 解锁：邪恶难度历史最高击败第 12 关（COOKING_CONFIG.unlockEvilStage）
     · 12 道招牌菜（纯风味文案，不影响公式）
     · 6 种食材（对应 6 个配比槽，0~10 整数）
     · 8 项 CP 永久升级（参数严格按设计文档表）
     ========================================================= */
  var COOKING_CONFIG = {
    unlockEvilStage: 12,        // 邪恶第 12 关解锁
    baseDurationSec: 7200,      // 默认 120 分钟 / 锅
    maxOfflineMeals: 1000,      // 单次离线最多安全结算锅数
    eatMinProgress: 0.10,       // 火候 < 10% 不可开吃
    recipeMin: 0,
    recipeMax: 10,
    recipeDefault: 5
  };

  var COOKING_MEALS = [
    { id:'eel',          name:'八目鳗秘制蒲烧',       desc:'米斯蒂娅的镇店之宝：炭火逼出油脂，刷三遍秘制酱汁，香得连幽谷响子都忘了喊麦。' },
    { id:'tea_jelly',    name:'红魔馆特调红茶冻',     desc:'咲夜亲手滤过的红茶凝成琥珀冻，帕秋莉表示冷藏后更接近魔导书的口感。' },
    { id:'mochi_pot',    name:'博丽神社豪华年糕锅',   desc:'灵梦把赛钱箱里最后一枚硬币换成了年糕，汤底意外地很讲究。' },
    { id:'tsukimi',      name:'迷途竹林月见团子',     desc:'辉夜说十五的月亮要配十五颗团子，永远亭的账单也确实是十五位数。' },
    { id:'corn',         name:'守矢风神烤玉米',       desc:'诹访子坚持用风神湖的风烤，焦糖香飘得整个妖怪之山都在排队。' },
    { id:'magma',        name:'地灵殿岩浆火锅',       desc:'阿空用核融合余温慢煮，辣度由地狱鸦认证：吃完能看见地底太阳。' },
    { id:'steak',        name:'畜生界黑市战斧牛排',   desc:'吉吊八千慧的私藏货源，只撒盐就足够嚣张，配得上你刚打下来的邪恶第 12 关。' },
    { id:'clay_chicken', name:'灵长园粘土窑烤鸡',     desc:'把整只鸡裹上灵长园的粘土窑烤，敲开泥壳那一刻像开出金光。' },
    { id:'onigiri',      name:'冥界幽幽子特大号饭团', desc:'幽幽子亲自监工的超大饭团，能当盾牌用，也能三分钟见底。' },
    { id:'soup',         name:'永远亭不老仙丹炖汤',   desc:'八意永琳的方子：药材比例保密，功效大概也许可能延年益寿。' },
    { id:'wings',        name:'妖怪之山天狗辣鸡翅',   desc:'天狗新闻部加班的深夜食堂，辣得你连八卦都写不利索。' },
    { id:'sakura',       name:'白玉楼樱饼拼盘',       desc:'妖梦用刚扫起来的落樱做的，幽幽子说「只吃一碟」，然后端走了整盘。' }
  ];

  var COOKING_INGREDIENTS = [
    { id:'eel',      name:'八目鳗',   flavor:'鲜味', desc:'来自三途川的肥美鳗鱼，鲜味担当。' },
    { id:'mushroom', name:'魔法蘑菇', flavor:'香气', desc:'魔法森林特产，打开锅盖先香一跟头。' },
    { id:'bamboo',   name:'竹林春笋', flavor:'口感', desc:'迷途竹林现挖，爽脆解腻。' },
    { id:'tea',      name:'红魔红茶', flavor:'回甘', desc:'红美铃看门时顺手泡的，后味带点甜。' },
    { id:'chili',    name:'地狱辣椒', flavor:'辛辣', desc:'地底特产，别揉眼睛，真的。' },
    { id:'sake',     name:'守矢神酒', flavor:'提鲜', desc:'八坂神奈子私藏，几滴就能把鲜味吊起来。' }
  ];

  /* 8 项 CP 永久升级：价格 = base × mul^当前等级；上限 1 的是一次性解锁（mul 记 1） */
  var COOKING_UPGRADES = [
    { id:'chef_taste',     name:'米斯蒂娅的黄金味蕾', max:1,  base:80,   mul:1,    short:'风味提示',
      effect:'解锁每项食材的精准风味提示（↑偏少 / ✓完美 / ↓过多）' },
    { id:'auto_season',    name:'响子的自动撒料勺',   max:1,  base:600,  mul:1,    short:'一键完美配比',
      effect:'解锁 [一键完美配比] 按钮；自动上菜时默认按 100% 发光料理结算' },
    { id:'auto_serve',     name:'夜雀自动上菜机',     max:1,  base:2500, mul:1,    short:'自动上菜 + 离线多锅',
      effect:'炖满 100% 自动开吃并续锅，支持离线多锅连续结算（带开关）' },
    { id:'fast_fire',      name:'阿空牌核融合猛火灶', max:15, base:120,  mul:1.55, short:'炖煮时间 -4%/级',
      effect:'每级炖煮时间 -4%（满级 15 级 → 48 分钟/锅）' },
    { id:'cp_boost',       name:'回头客小费罐',       max:20, base:150,  mul:1.50, short:'CP 与美味值 +20%/级',
      effect:'每级夜雀好评点数（CP）与美味值获取 +20%（加算：1 + 0.2 × 等级）' },
    { id:'evil_atk_buff',  name:'秘制大补汤底',       max:30, base:100,  mul:1.45, short:'主线与冒险全攻防 ×1.15/级',
      effect:'每级主线与冒险全攻防 +15%（独立乘区：1.15^等级）' },
    { id:'evil_ngu_buff',  name:'灵力提神鳗鱼饭',     max:25, base:180,  mul:1.50, short:'邪恶 NGU 速度 ×1.12/级',
      effect:'每级邪恶 NGU 速度 +12%（独立乘区：1.12^等级）' },
    { id:'card_mayo_buff', name:'四季鲜花拼盘',       max:20, base:220,  mul:1.55, short:'魔尘与 QP +10%/级',
      effect:'每级四季魔尘产速与 QP 获取 +10%（加算：1 + 0.1 × 等级）' }
  ];

  /* =========================================================
     v0.25.0：信仰（R3）邪恶扩容 · 邪恶隙间微调（Evil Hacks）
     解锁：邪恶难度历史最高击败第 15 关；仅在邪恶难度下可投入信仰；
     等级 / 进度 / 倍率跨重生、挑战重置、难度切换 100% 永久保留，全难度双向生效。
     单级进度成本：baseCost × 1.012^lv；baseCost = 普通隙间微调初始成本 40,000 × 500。
     倍率：linear = 1 + rate × lv；milestones = floor(lv / milestoneStep)；
           totalMul = linear × 1.25^milestones（每档 100 级；紫妈的隙间批处理满级缩到 75 级）。
     ========================================================= */
  var EVIL_HACK_CONFIG = {
    unlockEvilStage: 15,
    maxLevel: 2000,
    costBase: 40000 * 500,       // 20,000,000：普通隙间微调初始成本 40,000 × 500
    costGrowth: 1.012,
    milestoneStep: 100,
    milestoneMinStep: 75,        // ew_hack_milestone 每级 -5（满级 5 → 75）
    milestoneMul: 1.25
  };
  var EVIL_HACKS = [
    { id:'eh_adv',   name:'邪恶冒险潜能微调', rate:0.025, maxLv:2000, tag:'冒险',   desc:'冒险全攻防与血量线性 +2.5% / 级，每档里程碑 ×1.25' },
    { id:'eh_engu',  name:'邪恶 NGU 回路超频', rate:0.030, maxLv:2000, tag:'邪恶 NGU', desc:'邪恶 NGU 速度线性 +3.0% / 级，每档里程碑 ×1.25' },
    { id:'eh_cook',  name:'夜雀火候微调',     rate:0.025, maxLv:2000, tag:'夜雀食堂', desc:'夜雀食堂 CP 与美味值线性 +2.5% / 级，每档里程碑 ×1.25' },
    { id:'eh_card',  name:'四季魔尘共振',     rate:0.020, maxLv:2000, tag:'四季卡牌', desc:'四季魔尘与卡牌产速线性 +2.0% / 级，每档里程碑 ×1.25' },
    { id:'eh_qp',    name:'异变悬赏倍率',     rate:0.020, maxLv:2000, tag:'委托',   desc:'委托 QP 获取线性 +2.0% / 级，每档里程碑 ×1.25' },
    { id:'eh_faith', name:'信仰裂变循环',     rate:0.030, maxLv:2000, tag:'信仰',   desc:'信仰上限与恢复线性 +3.0% / 级，每档里程碑 ×1.25' }
  ];

  /* =========================================================
     v0.25.0：信仰（R3）邪恶扩容 · 邪恶守矢奇迹高阶树（Evil Wishes）
     解锁：邪恶难度历史最高击败第 18 关；与普通奇迹共享研究池与槽位（第 4 槽由 ew_wish_slot 解锁）；
     推进指数：Math.pow(E, 0.14) × Math.pow(M, 0.14) × Math.pow(R3, 0.24) × 3（三池齐投再 ×1.5）。
     设计稿未给邪恶奇迹的成本曲线；本版按普通高阶奇迹同一量级 × 邪恶中后期信仰产出设定，
     统一为 baseCost × growth^lv（可在 costAt 中单独调整）。
     ========================================================= */
  var EVIL_WISH_CONFIG = {
    unlockEvilStage: 18,
    expE: 0.14, expM: 0.14, expF: 0.24
  };
  var EVIL_WISHES = [
    { id:'ew_wish_slot',     name:'第四奇迹神龛',       maxLv:1,  baseCost:2.0e8, unlockEvilStage:0,  tag:'容量',
      desc:'守矢奇迹可同时研究的槽位 +1（3 → 4；与普通奇迹共用槽位）',
      costAt:function(lv){ return 2.0e8; } },
    { id:'ew_faith_power',   name:'信仰实体化',         maxLv:10, baseCost:1.2e8, unlockEvilStage:0,  tag:'信仰',
      desc:'每级信仰（R3）上限与功率 +25%（加算：1 + 0.25 × 等级）',
      costAt:function(lv){ return 1.2e8 * Math.pow(1.65, lv); } },
    { id:'ew_evil_ngu_cap',  name:'邪恶 NGU 突破协议',  maxLv:10, baseCost:2.0e8, unlockEvilStage:0,  tag:'邪恶 NGU',
      desc:'每级邪恶 NGU 速度 +20%（加算：1 + 0.20 × 等级）',
      costAt:function(lv){ return 2.0e8 * Math.pow(1.7, lv); } },
    { id:'ew_cooking_auto',  name:'夜雀连锁分店',       maxLv:10, baseCost:1.5e8, unlockEvilStage:0,  tag:'夜雀食堂',
      desc:'每级夜雀食堂 CP 与美味值获取 +20%（加算：1 + 0.20 × 等级）',
      costAt:function(lv){ return 1.5e8 * Math.pow(1.65, lv); } },
    { id:'ew_hack_milestone',name:'紫妈的隙间批处理',   maxLv:5,  baseCost:5.0e8, unlockEvilStage:0,  tag:'邪恶微调',
      desc:'每级邪恶微调速度 +30%，且里程碑间距 -5 级（满级 5 级时每 75 级触发一次 ×1.25）',
      costAt:function(lv){ return 5.0e8 * Math.pow(2.0, lv); } },
    { id:'ew_acc_slot',      name:'邪恶第五饰品槽',     maxLv:1,  baseCost:3.0e9, unlockEvilStage:22, tag:'装备',
      desc:'装备栏饰品槽再 +1（4 → 5 个饰品槽）',
      costAt:function(lv){ return 3.0e9; } },
    { id:'ew_card_tier',     name:'高阶卡池校准',       maxLv:10, baseCost:2.0e8, unlockEvilStage:0,  tag:'四季卡牌',
      desc:'每级四季魔尘产速 +15%（加算），且抽到高稀有度四季卡牌权重每级 +8%',
      costAt:function(lv){ return 2.0e8 * Math.pow(1.65, lv); } },
    { id:'ew_titan_cd',      name:'泰坦闹钟加速器',     maxLv:10, baseCost:1.8e8, unlockEvilStage:0,  tag:'泰坦',
      desc:'每级全部泰坦刷新冷却 -2%（满级 -20%）',
      costAt:function(lv){ return 1.8e8 * Math.pow(1.6, lv); } },
    { id:'ew_adv_power',     name:'畜生界生存法则',     maxLv:15, baseCost:3.0e8, unlockEvilStage:20, tag:'冒险',
      desc:'每级冒险力量 / 韧性 / 血量 +18%（独立乘区：1.18^等级）',
      costAt:function(lv){ return 3.0e8 * Math.pow(1.75, lv); } },
    { id:'ew_exp_ap_qp',     name:'三币大丰收奇迹',     maxLv:10, baseCost:2.5e8, unlockEvilStage:20, tag:'全局',
      desc:'每级全局 EXP +15%、AP +10%、QP +12%（加算：1 + 0.15/0.10/0.12 × 等级）',
      costAt:function(lv){ return 2.5e8 * Math.pow(1.7, lv); } }
  ];

  /* =========================================================
     v0.25.0：幻想乡成就奖杯墙（36 项 / 6 大类 / 铜银金三档）
     铜 1 点 +25 AP；银 2 点 +60 AP；金 3 点 +150 AP → 共 60 点、2,070 一次性 AP。
     每 1 点永久被动（全难度）：主线与冒险全攻防 +2.0%（满 ×2.20）、
     全局 EXP +1.5%（满 ×1.90）、装备掉落率 +1.0%（满 ×1.60）。
     ========================================================= */
  var TROPHY_TIERS = {
    bronze: { id:'bronze', name:'铜', points:1, ap:25,  color:'#B07A3B' },
    silver: { id:'silver', name:'银', points:2, ap:60,  color:'#8B93A0' },
    gold:   { id:'gold',   name:'金', points:3, ap:150, color:'#C9A227' }
  };
  var TROPHY_CONFIG = {
    totalPoints: 60,
    totalAp: 2070,
    perPoint: { mainPct: 2.0, advPct: 2.0, expPct: 1.5, dropPct: 1.0 }
  };
  var TROPHY_CATS = [
    { id:'stage',   name:'推图历程' },
    { id:'rebirth', name:'轮回与修行' },
    { id:'gear',    name:'装备与泰坦' },
    { id:'system',  name:'系统大师' },
    { id:'evil',    name:'邪恶征途' },
    { id:'egg',     name:'幻想乡彩蛋' }
  ];
  var TROPHIES = [
    /* ① 推图历程 */
    { id:'ach_stage_1',   cat:'stage', tier:'bronze', name:'红白出击！', cond:'击败普通第 1 关迷路毛玉',
      flavor:'恭喜，这只是你未来几百小时挂机生涯的第一秒。' },
    { id:'ach_stage_50',  cat:'stage', tier:'bronze', name:'红魔馆拆迁办', cond:'击败普通第 50 关',
      flavor:'蕾米莉亚：拆可以，红魔馆的修缮费记你账上。' },
    { id:'ach_stage_100', cat:'stage', tier:'silver', name:'百关斩将', cond:'击败普通第 100 关',
      flavor:'一百关砍下来，刀都快卷刃了。' },
    { id:'ach_stage_175', cat:'stage', tier:'silver', name:'幻想乡老油条', cond:'击败普通第 175 关',
      flavor:'新来的妖怪见你，都得先递根烟。' },
    { id:'ach_stage_250', cat:'stage', tier:'gold',   name:'十万円的执念', cond:'击败普通第 250 关，拿到八云紫的漆黑入场券',
      flavor:'为了十万円，把幻想乡翻了个底朝天。' },
    { id:'ach_evil_25',   cat:'stage', tier:'gold',   name:'畜生界新老大', cond:'击败邪恶第 25 关骊驹早鬼',
      flavor:'早鬼：从今天起，畜生界你说了算。' },

    /* ② 轮回与修行 */
    { id:'ach_rebirth_1',   cat:'rebirth', tier:'bronze', name:'第一次轮回', cond:'完成 1 次异变轮回',
      flavor:'变强的秘诀就是把今天的一切统统清零。' },
    { id:'ach_rebirth_25',  cat:'rebirth', tier:'bronze', name:'轮回惯犯', cond:'累计完成 25 次轮回',
      flavor:'灵梦：又是你？这次连茶都懒得倒了。' },
    { id:'ach_rebirth_100', cat:'rebirth', tier:'silver', name:'时间循环受害者', cond:'累计完成 100 次轮回',
      flavor:'咲夜：时停不是让你拿来刷周的。' },
    { id:'ach_num_1e6',     cat:'rebirth', tier:'bronze', name:'百万大关', cond:'任意难度 Number 达到 1e6',
      flavor:'一百万对幻想乡来说，也就是个零头。' },
    { id:'ach_num_1e30',    cat:'rebirth', tier:'silver', name:'天文数字入门', cond:'任意难度 Number 达到 1e30',
      flavor:'永琳：这个数字，药方上都不敢这么写。' },
    { id:'ach_evil_googol', cat:'rebirth', tier:'gold',   name:'百位数纪元（Googol）', cond:'击败邪恶第 5 关，正式击穿 1e100 血条',
      flavor:'1e100 的血条？魔理沙：一发不够就两发。' },

    /* ③ 装备与泰坦 */
    { id:'ach_lv100_1',  cat:'gear', tier:'bronze', name:'满级强迫症初体验', cond:'拥有任意 1 件 Lv.100 装备',
      flavor:'满级那一下，比喝到妹红的酒还爽。' },
    { id:'ach_lv100_25', cat:'gear', tier:'silver', name:'赛钱箱塞不下了', cond:'图鉴累计满级（Lv.100）装备达到 25 件',
      flavor:'八云紫的隙间都快塞不下你的收藏了。' },
    { id:'ach_set_3',    cat:'gear', tier:'bronze', name:'套装收藏家', cond:'完成任意 3 套收集套装毕业',
      flavor:'套装齐了，气质这块拿捏得死死的。' },
    { id:'ach_titan_1',  cat:'gear', tier:'bronze', name:'泰坦初杀', cond:'击败 1 号泰坦雾雨魔理沙',
      flavor:'魔理沙：喂，别拿我的帽子当战利品！' },
    { id:'ach_titan_10', cat:'gear', tier:'silver', name:'后户之神的座上宾', cond:'击败 10 号泰坦摩多罗隐岐奈',
      flavor:'隐岐奈：后户的门，以后对你常开。' },
    { id:'ach_titan_11', cat:'gear', tier:'gold',   name:'天马驯服者', cond:'击败 11 号泰坦骊驹早鬼',
      flavor:'天马：跑得再快，也没快过你的肝。' },

    /* ④ 系统大师 */
    { id:'ach_ngu_1000', cat:'system', tier:'bronze', name:'NGU 永动机', cond:'任意一项普通 NGU 达到 1,000 级',
      flavor:'橙：一千级？蓝大人，我也想学。' },
    { id:'ach_blood_1',  cat:'system', tier:'bronze', name:'鲜红仪式', cond:'累计施放 10 次血魔法法术',
      flavor:'蕾米莉亚：十次？够我喝一下午了。' },
    { id:'ach_quest_25', cat:'system', tier:'bronze', name:'幻想乡跑腿王', cond:'累计完成 25 个委托任务',
      flavor:'茨木华扇：跑腿跑得这么勤，要不要来当仙人？' },
    { id:'ach_card_25',  cat:'system', tier:'silver', name:'四季打牌王', cond:'累计施放或分解 25 张四季卡牌',
      flavor:'四季映姬：打牌归打牌，审判可别迟到。' },
    { id:'ach_wish_10',  cat:'system', tier:'silver', name:'守矢神社金主', cond:'累计完成 10 级守矢奇迹研究',
      flavor:'早苗：守矢神社的香火钱，就靠你了。' },
    { id:'ach_acc_5',    cat:'system', tier:'gold',   name:'十指戴满戒指', cond:'解锁全部 5 个饰品装备槽',
      flavor:'十根手指戴满戒指，抬手就是一道符。' },

    /* ⑤ 邪恶征途 */
    { id:'ach_evil_enter',    cat:'evil', tier:'bronze', name:'地狱入场券', cond:'首次踏入邪恶难度并击败邪恶第 1 关',
      flavor:'欢迎来到邪恶难度，这里没有回头路。' },
    { id:'ach_engu_100',      cat:'evil', tier:'bronze', name:'邪恶回路启动', cond:'任意一项邪恶 NGU 达到 100 级',
      flavor:'邪气回路嗡嗡作响，还挺上头。' },
    { id:'ach_cook_1',        cat:'evil', tier:'bronze', name:'夜雀食堂首单', cond:'在夜雀食堂成功端上桌吃掉第 1 锅料理',
      flavor:'米斯蒂娅：第一单，趁热吃。' },
    { id:'ach_cook_glow',     cat:'evil', tier:'silver', name:'发光神级大厨', cond:'做出并吃掉 1 锅 100% 发光神级料理',
      flavor:'锅盖一掀，连幽幽子都探头了。' },
    { id:'ach_ehack_100',     cat:'evil', tier:'silver', name:'首个 Hack Day', cond:'任意一项邪恶隙间微调达到 100 级触发里程碑暴击',
      flavor:'紫：修改一点数值而已，别声张。' },
    { id:'ach_evil_chal_all', cat:'evil', tier:'gold',   name:'地狱卷王认证', cond:'全部 5 项邪恶挑战均达到 3/3 完成',
      flavor:'五张卷子全交满分，地狱给你盖章。' },

    /* ⑥ 幻想乡彩蛋 */
    { id:'ach_egg_save',    cat:'egg', tier:'bronze', name:'仓鼠的自我修养', cond:'手动点击一次「导出存档」或「手动保存」',
      flavor:'真怕浏览器哪天把你这几百小时给清了。' },
    { id:'ach_egg_help',    cat:'egg', tier:'bronze', name:'认真看说明书的好孩子', cond:'点击任意 1 次绿色的 [该怎么做?] 帮助按钮',
      flavor:'说明书写得这么明白，点一下不亏。' },
    { id:'ach_egg_trash',   cat:'egg', tier:'bronze', name:'断舍离巫女', cond:'使用背包垃圾桶清理任意 1 件不需要的物品',
      flavor:'灵梦：破烂就该痛快地扔。' },
    { id:'ach_egg_loadout', cat:'egg', tier:'bronze', name:'一键变装秀', cond:'使用一次「一键换装预设」功能',
      flavor:'咲夜：换装这种事，一秒就够了。' },
    { id:'ach_egg_cook_50', cat:'egg', tier:'silver', name:'米斯蒂娅的 VIP 金卡', cond:'累计在夜雀食堂吃掉 50 锅料理',
      flavor:'幽幽子在隔壁桌已经看馋了。' },
    { id:'ach_egg_offline', cat:'egg', tier:'silver', name:'摸鱼也能变强', cond:'单次离线挂机追赶超过 1 小时并成功结算',
      flavor:'这才是挂机游戏的究极奥义。' }
  ];

  /* 奖杯墙：补齐卡片展示 / 数据驱动所需字段（pts / ap / desc / flavor / check） */
  for (var _ti = 0; _ti < TROPHIES.length; _ti++){
    var _td = TROPHIES[_ti];
    var _tt = TROPHY_TIERS[_td.tier] || TROPHY_TIERS.bronze;
    _td.pts = _tt.points;
    _td.ap = _tt.ap;
    _td.desc = _td.desc || _td.cond;
    _td.flavor = _td.flavor || '';
  }

  window.GAME_DATA.EVIL_HACK_CONFIG = EVIL_HACK_CONFIG;
  window.GAME_DATA.EVIL_HACKS = EVIL_HACKS;
  window.GAME_DATA.EVIL_HACK_DEFS = EVIL_HACKS;   // 兼容别名
  window.GAME_DATA.EVIL_WISH_CONFIG = EVIL_WISH_CONFIG;
  window.GAME_DATA.EVIL_WISHES = EVIL_WISHES;
  window.GAME_DATA.EVIL_WISH_DEFS = EVIL_WISHES;  // 兼容别名
  window.GAME_DATA.TROPHY_TIERS = TROPHY_TIERS;
  window.GAME_DATA.TROPHY_CONFIG = TROPHY_CONFIG;
  window.GAME_DATA.TROPHY_CATS = TROPHY_CATS;
  window.GAME_DATA.TROPHIES = TROPHIES;
  /* v0.25.0：新的 36 项「幻想乡成就奖杯墙」占用 GAME_DATA.ACHIEVEMENTS；
     旧 31 项成就保留在 GAME_DATA.LEGACY_ACHIEVEMENTS（data/core.js 导出） */
  window.GAME_DATA.ACHIEVEMENTS = TROPHIES;

  window.GAME_DATA.NGU_MAGIC_DEFS = NGU_MAGIC_DEFS;
  window.GAME_DATA.COOKING_CONFIG = COOKING_CONFIG;
  window.GAME_DATA.COOKING_MEALS = COOKING_MEALS;
  window.GAME_DATA.COOKING_INGREDIENTS = COOKING_INGREDIENTS;
  window.GAME_DATA.COOKING_UPGRADES = COOKING_UPGRADES;
  window.GAME_DATA.CHALLENGES = CHALLENGES;
  window.GAME_DATA.EVIL_NGU_UNLOCK_STAGE = EVIL_NGU_UNLOCK_STAGE;
  window.GAME_DATA.EVIL_NGU_DEFS = EVIL_NGU_DEFS;
  window.GAME_DATA.EVIL_NGU_MAGIC_DEFS = EVIL_NGU_MAGIC_DEFS;
  window.GAME_DATA.EVIL_CHAL_UNLOCK_STAGE = EVIL_CHAL_UNLOCK_STAGE;
  window.GAME_DATA.EVIL_CHALLENGES = EVIL_CHALLENGES;
  window.GAME_DATA.CHALLENGE_TF_STOPS = CHALLENGE_TF_STOPS;
  window.GAME_DATA.CHALLENGE_ACCEL_STOPS = CHALLENGE_ACCEL_STOPS;
  window.GAME_DATA.SAKURA_GROWTH = SAKURA_GROWTH;
  window.GAME_DATA.SAKURA_MAX_TIER = SAKURA_MAX_TIER;
  window.GAME_DATA.SAKURA_FRUITS = SAKURA_FRUITS;
  window.GAME_DATA.BLOOD_RITUALS = BLOOD_RITUALS;
  window.GAME_DATA.BLOOD_PERKS = BLOOD_PERKS;
  window.GAME_DATA.TSUKU_DEFS = TSUKU_DEFS;
  window.GAME_DATA.TSUKU_UNLOCK_STAGE = TSUKU_UNLOCK_STAGE;
  window.GAME_DATA.TSUKU_SLOT_BASE = TSUKU_SLOT_BASE;
  window.GAME_DATA.TSUKU_SLOT_MAX = TSUKU_SLOT_MAX;
  window.GAME_DATA.TSUKU_MIN_MINUTES = TSUKU_MIN_MINUTES;
  window.GAME_DATA.TSUKU_BANK_RATE = TSUKU_BANK_RATE;
  window.GAME_DATA.TSUKU_BANK_RATE_BONUS = TSUKU_BANK_RATE_BONUS;
  window.GAME_DATA.TSUKU_BASE_SPEED = TSUKU_BASE_SPEED;
  window.GAME_DATA.TSUKU_CAP_POW = TSUKU_CAP_POW;
  window.GAME_DATA.TSUKU_REQ_BASE = TSUKU_REQ_BASE;
  window.GAME_DATA.TSUKU_REQ_GROW = TSUKU_REQ_GROW;
  window.GAME_DATA.TSUKU_REQ_LIN = TSUKU_REQ_LIN;
  window.GAME_DATA.TSUKU_REF_TOTAL = TSUKU_REF_TOTAL;   // 兼容旧别名，含义改为「标定基准总规模」
  window.GAME_DATA.TSUKU_BASE_RATE = TSUKU_BASE_RATE;   // 兼容旧别名
  window.GAME_DATA.TSUKU_GROW_POW = TSUKU_GROW_POW;     // 兼容旧别名
  window.GAME_DATA.TSUKU_EFF_POW = TSUKU_EFF_POW;
  window.GAME_DATA.TSUKU_MAX_LV = TSUKU_MAX_LV;
  window.GAME_DATA.TSUKU_MAX_STEPS = TSUKU_MAX_STEPS;
  window.GAME_DATA.TSUKU_PROG_MAX = TSUKU_PROG_MAX;
  window.GAME_DATA.MACGUFFIN_DEFS = MACGUFFIN_DEFS;
  window.GAME_DATA.MACGUFFIN_SLOT_BASE = MACGUFFIN_SLOT_BASE;
  window.GAME_DATA.MACGUFFIN_SLOT_MAX = MACGUFFIN_SLOT_MAX;
  window.GAME_DATA.MACGUFFIN_SOLIDIFY_MIN_MINUTES = MACGUFFIN_SOLIDIFY_MIN_MINUTES;
  window.GAME_DATA.MACGUFFIN_SOLIDIFY_RATE = MACGUFFIN_SOLIDIFY_RATE;
  window.GAME_DATA.MACGUFFIN_MAX_LEVEL = MACGUFFIN_MAX_LEVEL;
  window.GAME_DATA.DIGGER_DEFS = DIGGER_DEFS;
  window.GAME_DATA.DIGGER_SLOT_BASE = DIGGER_SLOT_BASE;
  window.GAME_DATA.DIGGER_SLOT_MAX = DIGGER_SLOT_MAX;
  window.GAME_DATA.WISH_DEFS = WISH_DEFS;
  window.GAME_DATA.HACK_DEFS = HACK_DEFS;
  window.GAME_DATA.CARD_SEASONS = CARD_SEASONS;
  window.GAME_DATA.CARD_DEFS = CARD_DEFS;
  window.GAME_DATA.CARDS_CONFIG = CARDS_CONFIG;

  /* =========================================================
     v0.26.0：能力卡黑市（Ability Card Black Market）· 虹龙洞篇
     解锁：邪恶难度历史最高击败第 30 关；代币：虹龙币（MC）。
     所有已买断卡、卡牌等级、卡槽与 MC 在轮回 / 切换难度时 100% 永久保留。
     每张卡：买断价 buyCost 解锁 Lv.1，强化到 Lv.10 的成本 = floor(buyCost × 1.65^当前等级)。
     装备（激活）后主动效果全难度生效；买断即计入图鉴收藏被动（每张主线与冒险全攻防 +10%）。
     ========================================================= */
  var MARKET_CONFIG = {
    unlockEvilStage: 30,
    baseSlots: 3,
    maxSlots: 5,
    slotCosts: { 4: 800, 5: 3500 },
    maxLevel: 10,
    upgradeGrowth: 1.65,
    collectionPctPerCard: 10,
    /* 黑市摊位挂机分红：每分钟 baseRate = 1 + floor(max(0, evilBestStage - 29) × stageStep) */
    baseRate: 1,
    stageMin: 30,
    stageStep: 0.4,
    /* 邪恶第 30～50 关首杀一次性 MC：50 + (stage - 30) × 5 */
    firstClearStageMin: 30,
    firstClearStageMax: 50,
    firstClearBase: 50,
    firstClearPerStage: 5,
    /* 卡槽上限 5；第 4 槽 800 MC、第 5 槽 3,500 MC（见 maxSlots / slotCosts） */
    cardCount: 10
  };

  var MARKET_CARDS = [
    { id:'mc_mike',    name:'招财猫的开运小判',     char:'豪德寺三花', buyCost:120, tag:'经济 / 掉落',
      desc:'黑市 MC 产速 +25% / 级；装备掉落率 +15% / 级',
      flavor:'三花：招财是本职，招客看心情。' },
    { id:'mc_takane',  name:'山童的精算算盘',       char:'山城高岭',   buyCost:150, tag:'修行 / 红雾',
      desc:'邪恶基础修行收益 +30% / 级；红雾科技倍率（血月增幅） +30% / 级',
      flavor:'高岭：算盘一响，黄金万两；算盘再响，你倒欠我三万。' },
    { id:'mc_sannyo',  name:'红烟太夫的赌桌筹码',   char:'驹草山如',   buyCost:180, tag:'委托 / EXP',
      desc:'委托 QP 获取 +25% / 级；全局 EXP +20% / 级',
      flavor:'山如：筹码是你的，赌桌是我的，庄家永远不亏。' },
    { id:'mc_misumaru',name:'原厂阴阳玉蓝图',       char:'玉造魅须丸', buyCost:220, tag:'主线攻防',
      desc:'主线推图攻防 ×(1 + 0.35 × 等级)（独立乘区）',
      flavor:'魅须丸：照着这张蓝图重铸，质保再续一万年。' },
    { id:'mc_tsukasa', name:'管狐的耳边吹风',       char:'菅牧典',     buyCost:260, tag:'NGU 速度',
      desc:'邪恶 NGU 速度 +30% / 级；普通 NGU 速度 +50% / 级',
      flavor:'典：姐姐大人～听说隔壁巫女的 NGU 转得比您快哦？' },
    { id:'mc_megumu',  name:'大天狗的垄断特许证',   char:'饭纲丸龙',   buyCost:320, tag:'信仰 / 微调',
      desc:'信仰（R3）上限与恢复 +30% / 级；邪恶隙间微调速度 +25% / 级',
      flavor:'饭纲丸：特许经营，概不议价；信仰与微调，一律按股权分配。' },
    { id:'mc_chimata', name:'市场之神的无主契约',   char:'天弓千亦',   buyCost:400, tag:'冒险四维',
      desc:'冒险力量 / 韧性 / 血量 ×(1 + 0.30 × 等级)（独立乘区）',
      flavor:'千亦：无主之物，先到先得；有主之物，价高者得。' },
    { id:'mc_momoyo',  name:'食龙大蜈蚣的矿镐',     char:'姬虫百百世', buyCost:500, tag:'泰坦 / 灵石',
      desc:'泰坦刷新冷却 -2% / 级（本卡冷却系数保底 50%）；灵石强化效率 +15% / 级',
      flavor:'百百世：矿镐挥一挥，龙珠、冷却和石头统统碎给我看。' },
    { id:'mc_mystia',  name:'黑市深夜烧烤许可证',   char:'米斯蒂娅联动', buyCost:240, tag:'夜雀食堂',
      desc:'夜雀食堂 CP 与美味值 +30% / 级；炖煮速度 +5% / 级',
      flavor:'米斯蒂娅：黑市逛累了？来一串烤龙珠，隔壁幽幽子都馋哭了。' },
    { id:'mc_okina',   name:'后户四季万能通票',     char:'隐岐奈联动', buyCost:300, tag:'卡牌 / 奇迹',
      desc:'四季魔尘产速 +25% / 级；守矢奇迹研究速度 +25% / 级',
      flavor:'隐岐奈：后户之门通向四季，也通向你的钱包。' }
  ];

  window.GAME_DATA.MARKET_CONFIG = MARKET_CONFIG;
  window.GAME_DATA.MARKET_CARDS = MARKET_CARDS;
})();
