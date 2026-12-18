if (!Math.clamp) {
  Math.clamp = function(val, min, max) {
    return Math.min(Math.max(val, min), max);
  };
}

/* Safe SugarCube scope helpers */
function getSCState() {
  return (typeof State !== "undefined") ? State : SugarCube.State;
}
function getSCEngine() {
  return (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
}
function getSCStory() {
  return (typeof Story !== "undefined") ? Story : SugarCube.Story;
}
function getSCWikifier() {
  return (typeof Wikifier !== "undefined") ? Wikifier : SugarCube.Wikifier;
}
function getSCMacro() {
  return (typeof Macro !== "undefined") ? Macro : SugarCube.Macro;
}

window.escCombatHtml = function(str) {
  return String(str === undefined || str === null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

/* Execute <<advanceTime mins>> silently without passage reload */
window.safeAdvanceTime = function(mins) {
  var m = Math.max(0, Math.round(mins || 0));
  if (m <= 0) return;
  try {
    var MacroApi = getSCMacro();
    var WikiApi = getSCWikifier();
    if (MacroApi && typeof MacroApi.has === "function" && MacroApi.has("advanceTime") && WikiApi) {
      new WikiApi(null, "<<advanceTime " + m + ">>");
    } else if (typeof $ !== "undefined" && typeof $.wiki === "function") {
      $.wiki("<<advanceTime " + m + ">>");
    }
  } catch (err) {
    console.warn("safeAdvanceTime skipped:", err);
  }
};

/* Refresh left SugarCube sidebar caption without reloading passage */
window.refreshSidebarCaption = function() {
  try {
    var capEl = document.getElementById("story-caption");
    var StoryApi = getSCStory();
    var WikiApi = getSCWikifier();
    if (capEl && StoryApi && StoryApi.has("StoryCaption") && WikiApi) {
      capEl.innerHTML = "";
      new WikiApi(capEl, StoryApi.get("StoryCaption").processText());
    }
  } catch (err) {
    console.warn("refreshSidebarCaption skipped:", err);
  }
};

/* Lock browser/sidebar Undo/Redo arrows visually during active combat */
window.syncCombatLockClass = function() {
  var sv = getSCState().variables;
  var lock = !!(sv && sv.inCombat && sv.combat && !sv.combat.outcome);
  if (document && document.body) {
    document.body.classList.toggle("in-combat-lock", lock);
  }
};

window.hasSkill = function(skillId) {
  if (typeof window.isSkillUnlocked === "function") {
    return window.isSkillUnlocked(skillId);
  }
  var list = getSCState().variables.unlockedSkills;
  return Array.isArray(list) && list.includes(skillId);
};

window.getCombatStat = function(branch) {
  var sv = getSCState().variables;
  var base = 1;
  if (branch === "might" || branch === "grace" || branch === "grit") {
    base = (sv.physique && typeof sv.physique[branch] === "number") ? sv.physique[branch] : 1;
  } else if (branch === "influence" || branch === "craft" || branch === "will") {
    base = (sv.mind && typeof sv.mind[branch] === "number") ? sv.mind[branch] : 1;
  }
  var bonus = (typeof window.getSkillStatBonus === "function") ? (window.getSkillStatBonus(branch) || 0) : 0;
  return base + bonus;
};

/* Lewdness / Corruption Gate for proactive Pink actions:
   0 = Pure/Innocent (hides locked proactive teasing moves)
   1 = Basic teasing (Lewd >= 15% OR Corruption >= 5 OR Seduction skill)
   2 = Explicit intimate moves (Lewd >= 35% OR Corruption >= 12 OR Tier 2+ Lust skill) */
window.getLewdActionTier = function() {
  var sv = getSCState().variables;
  var lewd = Math.round(sv.lewdness || 0);
  var corr = (sv.stats && sv.stats.corruption) ? Math.round(sv.stats.corruption.corruptionLevel || 0) : 0;

  if (lewd >= 35 || corr >= 12 || window.hasSkill("lst_t2_siphon") || window.hasSkill("lst_t3_rhythm")) {
    return 2;
  }
  if (lewd >= 15 || corr >= 5 || window.hasSkill("lst_t1_sed")) {
    return 1;
  }
  return 0;
};

window.canAnalyzeEnemy = function() {
  var sv = getSCState().variables;
  var passives = Array.isArray(sv.passives) ? sv.passives : [];
  if (passives.includes("carnal_intuition")) return true;
  if (window.hasSkill("lst_t1_sed")) return true;
  if (window.getCombatStat("influence") >= 4 || window.getCombatStat("will") >= 4) return true;
  return false;
};

window.getEnemyStatus = function(e) {
  if (!e) return { key: "guarded", label: "READY" };
  if (e.lustStunned || e.arousal >= 100) return { key: "aroused", label: "LUST-STUNNED" };
  if (e.staggered > 0) return { key: "staggered", label: "STAGGERED" };
  if (e.guard <= 0) return { key: "broken", label: "WINDED" };
  if (e.arousal >= 55) return { key: "aroused", label: "HORNY" };
  if (e.anger >= 65) return { key: "aggressive", label: "AGGRESSIVE" };
  return { key: "guarded", label: "READY" };
};

window.isEnemyDefeated = function(e) {
  return !e || e.hp <= 0 || e.arousal >= 100 || !!e.lustStunned;
};

window.syncCombatTarget = function(c) {
  if (!c || !Array.isArray(c.enemies) || c.enemies.length === 0) return;
  if (typeof c.targetIndex !== "number" || !c.enemies[c.targetIndex] || window.isEnemyDefeated(c.enemies[c.targetIndex])) {
    var nextIdx = -1;
    for (var i = 0; i < c.enemies.length; i++) {
      if (!window.isEnemyDefeated(c.enemies[i])) {
        nextIdx = i;
        break;
      }
    }
    c.targetIndex = (nextIdx !== -1) ? nextIdx : 0;
  }
  c.enemy = c.enemies[c.targetIndex];
  c.enemyId = c.enemy.id;
  c.attraction = c.enemy.attraction;
};

/* Pure-DOM target switch — NO page reload, NO history push */
window.selectCombatTarget = function(index) {
  var c = getSCState().variables.combat;
  if (!c || !Array.isArray(c.enemies) || !c.enemies[index]) return;
  if (window.isEnemyDefeated(c.enemies[index])) return;
  c.targetIndex = index;
  window.syncCombatTarget(c);

  var cards = document.querySelectorAll("#combat-enemy-zone .enemy-card[data-enemy-idx]");
  for (var i = 0; i < cards.length; i++) {
    var card = cards[i];
    var cIdx = parseInt(card.getAttribute("data-enemy-idx"), 10);
    var isT = (cIdx === index);
    card.classList.toggle("is-targeted", isT);
    var marker = card.querySelector(".target-marker");
    if (marker) {
      marker.textContent = isT ? "🎯 " : "";
    }
  }
};

/* Pure-DOM tab switchers — NO page reload, NO DOM destruction */
window.selectPhase1Tab = function(tabName) {
  var c = getSCState().variables.combat;
  if (!c) return;
  c.phase1Tab = tabName;

  var btns = document.querySelectorAll(".kp-tab-btn[data-p1-tab]");
  for (var i = 0; i < btns.length; i++) {
    var b = btns[i];
    var t = b.getAttribute("data-p1-tab");
    b.classList.remove("active-combat", "active-seduce", "active-control");
    if (t === tabName) {
      b.classList.add("active-" + t);
    }
  }
  var panels = document.querySelectorAll(".kp-tab-panel[data-p1-panel]");
  for (var j = 0; j < panels.length; j++) {
    var p = panels[j];
    p.classList.toggle("is-hidden", p.getAttribute("data-p1-panel") !== tabName);
  }
};

window.selectPhase2Tab = function(tabName) {
  var c = getSCState().variables.combat;
  if (!c) return;
  if (tabName === "talk" && window.isMouthBlocked(c)) return;
  c.phase2Tab = tabName;

  var btns = document.querySelectorAll(".kp-tab-btn[data-p2-tab]");
  for (var i = 0; i < btns.length; i++) {
    var b = btns[i];
    var t = b.getAttribute("data-p2-tab");
    b.classList.remove("active-control", "active-talk");
    if (t === tabName) {
      b.classList.add(t === "talk" ? "active-talk" : "active-control");
    }
  }
  var panels = document.querySelectorAll(".kp-tab-panel[data-p2-panel]");
  for (var j = 0; j < panels.length; j++) {
    var p = panels[j];
    p.classList.toggle("is-hidden", p.getAttribute("data-p2-panel") !== tabName);
  }
};

window.ensureCombatStats = function() {
  var sv = getSCState().variables;
  sv.maxHealth = Math.round(sv.maxHealth || 100);
  sv.maxStamina = Math.round(sv.maxStamina || 100);
  sv.maxMana = Math.round(sv.maxMana || 100);
  sv.maxArousal = Math.round(sv.maxArousal || 100);
  sv.arousal = Math.round(sv.arousal || 0);
  sv.pain = Math.round(sv.pain || 0);
  sv.lewdness = Math.round(sv.lewdness || 0);
  sv.health = Math.round(sv.health || 0);
  sv.stamina = Math.round(sv.stamina || 0);
  sv.mana = Math.round(sv.mana || 0);

  if (!sv.stats) sv.stats = {};
  if (!sv.stats.combat) sv.stats.combat = {};
  if (!sv.stats.adult) sv.stats.adult = {};
  if (!sv.stats.corruption) sv.stats.corruption = {};
  if (!sv.stats.trauma) sv.stats.trauma = {};
  if (!sv.stats.morality) sv.stats.morality = {};

  var defaults = {
    combat: ["combatsWon", "kills", "criticalHits", "attacksMade", "dodges", "hitsTaken", "damageTaken"],
    adult: ["seductionsUsed", "orgasmCount", "sexCount", "submissionCount", "dominationCount", "creampiesReceived"],
    corruption: ["spellsCast", "bloodMagicCast", "corruptionLevel"],
    trauma: ["nearDeathEvents", "scarsAcquired"],
    morality: ["sanityLossEvents"]
  };

  Object.keys(defaults).forEach(function(cat) {
    defaults[cat].forEach(function(key) {
      if (typeof sv.stats[cat][key] !== "number") sv.stats[cat][key] = 0;
    });
  });
};

window.awardCombatPillarXP = function(pillar, amount) {
  var cleanAmt = Math.round(amount);
  if (typeof window.gainPillarXP === "function") {
    return window.gainPillarXP(pillar, cleanAmt);
  }
  var sv = getSCState().variables;
  var target = sv[pillar];
  if (target && typeof target.xp === "number") {
    target.xp += cleanAmt;
  }
  return cleanAmt;
};

window.calcAttraction = function(enemy) {
  var sv = getSCState().variables;
  if (typeof window.syncGenderFromBody === "function") {
    window.syncGenderFromBody();
  }
  var b = sv.body || { penis: false, vagina: true, breasts: "medium", anus: true };
  var hasBreasts = Boolean(b.breasts && b.breasts !== "flat" && b.breasts !== "none");
  var hasFemTraits = Boolean(b.vagina || hasBreasts);
  var hasMascTraits = Boolean(b.penis);

  var mult = 0;
  if (enemy.orientation === "bi" || enemy.orientation === "predator") {
    mult = 1.0;
  } else if (enemy.orientation === "straight") {
    if (enemy.gender === "male") mult = hasFemTraits ? 1.15 : 0.0;
    if (enemy.gender === "female") mult = hasMascTraits ? 1.15 : 0.0;
  } else if (enemy.orientation === "gay") {
    if (enemy.gender === "male") mult = hasMascTraits ? 1.15 : 0.0;
    if (enemy.gender === "female") mult = hasFemTraits ? 1.15 : 0.0;
  }

  if (mult > 0 && (b.breasts === "medium" || b.breasts === "large")) {
    mult += 0.15;
  }
  if (mult > 0 && (sv.hygiene !== undefined && sv.hygiene <= 25) && enemy.orientation !== "predator") {
    mult *= 0.6;
  }
  return mult;
};

window.restoreClothes = function() {
  getSCState().variables.clothes = {
    upper: "dressed",
    lower: "dressed",
    under: "dressed"
  };
};

/* =========================================================================
   8-SLOT BODY & SPATIAL CLINCH MATRIX (Target-Driven Inline KP Style)
   ========================================================================= */
window.BODY_SLOT_KEYS = ["left_arm", "right_arm", "legs", "chest", "mouth", "penis", "vagina", "anus"];

window.CLINCH_CONFIG = {
  holdTurnsToActive: 2,
  positionOrder: ["front", "back", "left", "right"],
  positionRules: {
    front: {
      label: "FRONT",
      hold: ["left_arm", "right_arm"],
      active: ["vagina", "penis", "mouth", "chest"]
    },
    back: {
      label: "BACK",
      hold: ["left_arm", "right_arm", "legs"],
      active: ["anus", "chest"]
    },
    left: {
      label: "LEFT",
      hold: ["left_arm"],
      active: ["mouth", "chest"]
    },
    right: {
      label: "RIGHT",
      hold: ["right_arm"],
      active: ["mouth", "chest"]
    }
  }
};

/* Extensible Talk tab scaffold (active ONLY when mouth is free).
   Plug future fetish/direction progression into onTrigger(c, sv) */
window.CLINCH_TALK_OPTIONS = [
  {
    id: "talk_rough",
    label: "Ask for Rougher",
    hint: "Scaffold: masochism / harsher pace",
    trait: "masochism",
    targetSlot: null,
    minLewd: 0,
    escalateHold: true,
    onTrigger: function(c, sv) {
      c.enemies.forEach(function(foe) {
        if (!window.isEnemyDefeated(foe)) {
          foe.anger = Math.clamp(Math.round(foe.anger + 8), 0, 100);
        }
      });
    }
  },
  {
    id: "talk_choke",
    label: "Bait Neck / Chest",
    hint: "Scaffold: choking / chest branch",
    trait: "choking",
    targetSlot: "chest",
    minLewd: 0,
    escalateHold: true,
    onTrigger: null
  },
  {
    id: "talk_oral",
    label: "Tease Mouth Focus",
    hint: "Directs front/flank foe to Mouth",
    trait: "oral",
    targetSlot: "mouth",
    minLewd: 10,
    escalateHold: true,
    onTrigger: null
  },
  {
    id: "talk_plead",
    label: "Plead to Slow Down",
    hint: "Calms enemy Anger slightly",
    trait: "submission",
    targetSlot: null,
    minLewd: 0,
    escalateHold: false,
    onTrigger: function(c, sv) {
      c.enemies.forEach(function(foe) {
        if (!window.isEnemyDefeated(foe)) {
          foe.anger = Math.clamp(Math.round(foe.anger - 10), 0, 100);
          foe.arousal = Math.clamp(Math.round(foe.arousal - 4), 0, 100);
        }
      });
    }
  }
];

window.buildCombatSlots = function() {
  var sv = getSCState().variables;
  var parts = (typeof window.ensureBodyParts === "function") ? window.ensureBodyParts() : (sv.body && sv.body.parts) || {};
  var slots = {};

  window.BODY_SLOT_KEYS.forEach(function(k) {
    var p = parts[k] || { name: k, status: "ok", enabled: (k !== "penis") };
    slots[k] = {
      key: k,
      name: p.name,
      enabled: !!p.enabled && p.status !== "severed",
      injured: (p.status === "injured"),
      grabbedBy: null,
      state: "free",
      shielded: false
    };
  });
  return slots;
};

window.createClinchSlots = window.buildCombatSlots;

window.getActiveBodySlots = function(c) {
  if (!c || !c.slots) return [];
  return window.BODY_SLOT_KEYS
    .map(function(k) { return c.slots[k]; })
    .filter(function(s) { return s && s.enabled; });
};

window.isSlotCoveredByClothes = function(slotKey) {
  var cl = getSCState().variables.clothes || { upper: "dressed", lower: "dressed", under: "dressed" };
  if (slotKey === "chest") {
    return cl.upper === "dressed";
  }
  if (slotKey === "penis" || slotKey === "vagina" || slotKey === "anus") {
    return (cl.lower === "dressed" || cl.under === "dressed");
  }
  return false;
};

window.getSlotClothingLabel = function(slotKey) {
  var cl = getSCState().variables.clothes || { upper: "dressed", lower: "dressed", under: "dressed" };
  if (slotKey === "chest") {
    return (cl.upper === "dressed") ? "Top" : "Bare";
  }
  if (slotKey === "penis" || slotKey === "vagina" || slotKey === "anus") {
    if (cl.lower === "dressed") return "Bottom+Under";
    if (cl.under === "dressed") return "Underwear";
    return "Bare";
  }
  return "—";
};

window.isMouthBlocked = function(c) {
  if (!c || !c.slots || !c.slots.mouth) return false;
  var m = c.slots.mouth;
  return (m.grabbedBy !== null || m.state === "kissed" || m.state === "penetrated");
};

/* Checks $inventory & window.ItemDB dynamically for future escape items (clinchEscape: true) */
window.getClinchEscapeItem = function() {
  var sv = getSCState().variables;
  var inv = sv.inventory;
  var db = window.ItemDB;
  if (!inv || !db) return null;

  var keys = Object.keys(inv);
  for (var i = 0; i < keys.length; i++) {
    var id = keys[i];
    var qty = Number(inv[id] || 0);
    if (qty <= 0) continue;
    var item = db[id];
    if (!item) continue;
    var tags = Array.isArray(item.tags) ? item.tags : [];
    if (item.clinchEscape === true || item.escapeClinch === true || tags.includes("clinch_escape")) {
      return { id: id, name: item.name || id, qty: qty };
    }
  }
  return null;
};

window.getEnemyOccupiedSlots = function(c, enemyIdx) {
  var out = [];
  window.BODY_SLOT_KEYS.forEach(function(k) {
    if (c.slots[k] && c.slots[k].grabbedBy === enemyIdx) out.push(k);
  });
  return out;
};

window.countEnemyOccupiedSlots = function(c, enemyIdx) {
  return window.getEnemyOccupiedSlots(c, enemyIdx).length;
};

window.countEnemiesInClinch = function(c) {
  if (!c || !Array.isArray(c.enemies)) return 0;
  var cnt = 0;
  c.enemies.forEach(function(foe) {
    if (!window.isEnemyDefeated(foe) && foe.inClinch) cnt += 1;
  });
  return cnt;
};

window.ensureClinchState = function(c) {
  if (!c) return;
  if (!c.clinchPositions) {
    c.clinchPositions = { front: null, back: null, left: null, right: null };
  }
  if (!c.phase1Tab) c.phase1Tab = "combat";
  if (!c.phase2Tab) c.phase2Tab = "actions";
  if (!c.slots) c.slots = window.buildCombatSlots();
  if (!Array.isArray(c.enemies)) c.enemies = [];

  c.enemies.forEach(function(foe, idx) {
    if (typeof foe.inClinch !== "boolean") {
      var hasSlots = window.countEnemyOccupiedSlots(c, idx) > 0;
      foe.inClinch = hasSlots;
      foe.clinchStage = hasSlots ? "active" : "outside";
      foe.clinchPos = null;
      foe.holdTurns = 0;
      foe.activeSlot = hasSlots ? window.getEnemyOccupiedSlots(c, idx)[0] : null;
      if (hasSlots) {
        var freeP = window.CLINCH_CONFIG.positionOrder.find(function(p) { return c.clinchPositions[p] === null; });
        if (freeP) {
          c.clinchPositions[freeP] = idx;
          foe.clinchPos = freeP;
        }
      }
    }
  });

  if (window.isMouthBlocked(c) && c.phase2Tab === "talk") {
    c.phase2Tab = "actions";
  }
};

window.releaseEnemySlots = function(c, enemyIdx) {
  if (!c || !c.slots) return;
  window.BODY_SLOT_KEYS.forEach(function(k) {
    var s = c.slots[k];
    if (s && s.grabbedBy === enemyIdx) {
      s.grabbedBy = null;
      s.state = "free";
    }
  });
  if (c.clinchPositions) {
    window.CLINCH_CONFIG.positionOrder.forEach(function(p) {
      if (c.clinchPositions[p] === enemyIdx) c.clinchPositions[p] = null;
    });
  }
  if (c.enemies && c.enemies[enemyIdx]) {
    var foe = c.enemies[enemyIdx];
    foe.inClinch = false;
    foe.clinchStage = "outside";
    foe.clinchPos = null;
    foe.holdTurns = 0;
    foe.activeSlot = null;
  }
};

window.clearAllClinchSlots = function(c) {
  if (!c || !c.slots) return;
  window.BODY_SLOT_KEYS.forEach(function(k) {
    var s = c.slots[k];
    if (s) {
      s.grabbedBy = null;
      s.state = "free";
      s.shielded = false;
    }
  });
  c.clinchPositions = { front: null, back: null, left: null, right: null };
  c.requestedDirective = null;
  c.phase2Tab = "actions";
  if (Array.isArray(c.enemies)) {
    c.enemies.forEach(function(foe) {
      foe.inClinch = false;
      foe.clinchStage = "outside";
      foe.clinchPos = null;
      foe.holdTurns = 0;
      foe.activeSlot = null;
    });
  }
};

/* Assigns hold arms when an enemy steps into a clinch position */
window.assignHoldLimbs = function(c, enemyIdx, preferredSlot) {
  var foe = c.enemies[enemyIdx];
  if (!foe || !foe.clinchPos) return [];
  var posRule = window.CLINCH_CONFIG.positionRules[foe.clinchPos];
  var holdChoices = posRule ? posRule.hold.slice() : ["left_arm", "right_arm"];
  if (preferredSlot && holdChoices.includes(preferredSlot)) {
    holdChoices = [preferredSlot].concat(holdChoices.filter(function(k) { return k !== preferredSlot; }));
  }

  var maxHold = (window.countEnemiesInClinch(c) <= 1) ? 2 : 1;
  var grabbed = [];

  for (var i = 0; i < holdChoices.length; i++) {
    var sk = holdChoices[i];
    var s = c.slots[sk];
    if (s && s.enabled && s.grabbedBy === null && grabbed.length < maxHold) {
      s.grabbedBy = enemyIdx;
      s.state = "held";
      grabbed.push(sk);
    }
  }

  /* If all arms are taken by a single enemy holding 2 limbs, transfer 1 limb cleanly */
  if (grabbed.length === 0) {
    for (var j = 0; j < holdChoices.length; j++) {
      var tk = holdChoices[j];
      var ts = c.slots[tk];
      if (!ts || !ts.enabled || ts.grabbedBy === null || ts.grabbedBy === enemyIdx) continue;
      var ownerIdx = ts.grabbedBy;
      var ownerSlots = window.getEnemyOccupiedSlots(c, ownerIdx);
      if (ownerSlots.length > 1) {
        ts.grabbedBy = enemyIdx;
        ts.state = "held";
        grabbed.push(tk);
        break;
      }
    }
  }
  return grabbed;
};

window.addEnemyToClinch = function(c, enemyIdx, preferredSlot) {
  window.ensureClinchState(c);
  var foe = c.enemies[enemyIdx];
  if (!foe || window.isEnemyDefeated(foe)) return false;
  if (foe.inClinch) return true;

  var freePos = window.CLINCH_CONFIG.positionOrder.find(function(p) {
    return c.clinchPositions[p] === null;
  });
  if (!freePos) return false;

  c.clinchPositions[freePos] = enemyIdx;
  foe.inClinch = true;
  foe.clinchPos = freePos;
  foe.clinchStage = "hold";
  foe.holdTurns = 0;
  foe.activeSlot = null;

  window.assignHoldLimbs(c, enemyIdx, preferredSlot);
  return true;
};

window.enterClinchPhase = function(c, initiatorIdx, initialSlotKey) {
  window.ensureClinchState(c);
  c.range = "clinch";
  c.phase1Tab = "combat";
  c.phase2Tab = "actions";
  window.addEnemyToClinch(c, initiatorIdx, initialSlotKey || "left_arm");
};

/* Transitions an enemy from HOLD -> ACTIVE (or ASSIST) strictly respecting front/back/flank geometry */
window.tryEnterActiveStage = function(c, enemyIdx, log) {
  var sv = getSCState().variables;
  var foe = c.enemies[enemyIdx];
  if (!foe || !foe.inClinch || !foe.clinchPos) return false;

  var posRule = window.CLINCH_CONFIG.positionRules[foe.clinchPos];
  var reachable = posRule ? posRule.active.slice() : ["chest"];

  /* Map EnemyDB preferredSlots names if present */
  var order = reachable.slice();
  if (Array.isArray(foe.preferredSlots) && foe.preferredSlots.length > 0) {
    var mapped = foe.preferredSlots.map(function(pk) {
      if (pk === "breasts") return "chest";
      if (pk === "anal") return "anus";
      return pk;
    }).filter(function(pk) { return reachable.includes(pk); });
    order = mapped.concat(reachable.filter(function(pk) { return !mapped.includes(pk); }));
  }

  /* Honor Talk directive targetSlot if geometrically reachable */
  if (c.requestedDirective && c.requestedDirective.targetSlot && order.includes(c.requestedDirective.targetSlot)) {
    var reqSlot = c.requestedDirective.targetSlot;
    order = [reqSlot].concat(order.filter(function(pk) { return pk !== reqSlot; }));
  }

  /* Filter open, enabled, uncovered, orientation-compatible slots */
  var openCandidates = order.filter(function(sk) {
    var s = c.slots[sk];
    if (!s || !s.enabled || s.grabbedBy !== null) return false;
    if (window.isSlotCoveredByClothes(sk)) return false;
    if ((sk === "penis" || sk === "vagina" || sk === "anus") && foe.attraction <= 0) return false;
    return true;
  });

  /* If all reachable slots are merely covered by clothes, pull one layer aside first */
  if (openCandidates.length === 0) {
    var coveredReachable = order.filter(function(sk) {
      var s = c.slots[sk];
      if (!s || !s.enabled || s.grabbedBy !== null) return false;
      if ((sk === "penis" || sk === "vagina" || sk === "anus") && foe.attraction <= 0) return false;
      return window.isSlotCoveredByClothes(sk);
    });
    if (coveredReachable.length > 0) {
      var need = coveredReachable[0];
      if (need === "chest" && sv.clothes.upper === "dressed") {
        sv.clothes.upper = "displaced";
        log.push("👕 " + foe.name + " (" + posRule.label + ") yanks your upper clothes aside, baring your chest!");
        return true;
      }
      if ((need === "vagina" || need === "penis" || need === "anus") && sv.clothes.lower === "dressed") {
        sv.clothes.lower = "displaced";
        log.push("👖 " + foe.name + " (" + posRule.label + ") tugs your lower clothes down past your hips!");
        return true;
      }
      if ((need === "vagina" || need === "penis" || need === "anus") && sv.clothes.under === "dressed") {
        sv.clothes.under = "displaced";
        log.push("🩲 " + foe.name + " (" + posRule.label + ") pulls your underwear aside!");
        return true;
      }
    }

    /* All reachable active zones are occupied by others — stay on ASSIST gripping a limb */
    var heldNow = window.getEnemyOccupiedSlots(c, enemyIdx);
    foe.clinchStage = "assist";
    foe.activeSlot = heldNow.length > 0 ? heldNow[0] : null;
    log.push("🔒 " + foe.name + " (" + posRule.label + ") holds position to keep you pinned!");
    return false;
  }

  /* Release prior hold arms so the enemy card cleanly maps to 1 active zone */
  window.BODY_SLOT_KEYS.forEach(function(k) {
    var s = c.slots[k];
    if (s && s.grabbedBy === enemyIdx) {
      s.grabbedBy = null;
      s.state = "free";
    }
  });

  var chosenKey = openCandidates[0];
  var targetSlot = c.slots[chosenKey];
  targetSlot.grabbedBy = enemyIdx;
  targetSlot.state = (chosenKey === "mouth") ? "kissed" : "groped";

  foe.clinchStage = "active";
  foe.activeSlot = chosenKey;

  if (chosenKey === "mouth") {
    log.push("👄 " + foe.name + " (" + posRule.label + ") shifts in and presses onto your lips!");
  } else {
    log.push("🔥 " + foe.name + " (" + posRule.label + ") moves onto your " + targetSlot.name.toLowerCase() + "!");
  }
  return true;
};

/* Inline action buttons rendered directly inside an enemy's card in Phase 2.
   EMPTY during 'hold' stage! Appears only in 'active' or 'assist'. */
window.getEnemyCardActions = function(c, enemyIdx, lewdTier, canAct) {
  var foe = c.enemies[enemyIdx];
  if (!foe || !foe.inClinch) return [];
  if (foe.clinchStage !== "active" && foe.clinchStage !== "assist") return [];

  var slotKey = foe.activeSlot;
  if (!slotKey || !c.slots[slotKey] || !c.slots[slotKey].enabled) return [];
  var slot = c.slots[slotKey];
  var isPen = (slot.state === "penetrated");

  var list = [];
  if (slotKey === "mouth") {
    list.push({ act: "part_bite", label: "Bite", cls: "c-btn-red", disabled: !canAct });
    list.push({ act: "part_endure", label: "Keep Shut", cls: "c-btn-orange", disabled: false });
    if (lewdTier >= 1) {
      list.push({ act: "part_kiss", label: "Kiss Back", cls: "c-btn-pink", disabled: false });
    }
    list.push({ act: "part_submit", label: "Part Lips", cls: "c-btn-purple", disabled: false });
  } else if (slotKey === "chest") {
    list.push({ act: "part_buck", label: "Shove", cls: "c-btn-red", disabled: !canAct });
    list.push({ act: "part_endure", label: "Brace", cls: "c-btn-orange", disabled: false });
    if (lewdTier >= 2) {
      list.push({ act: "part_grind", label: "Press In", cls: "c-btn-pink", disabled: false });
    }
    list.push({ act: "part_submit", label: "Yield", cls: "c-btn-purple", disabled: false });
  } else if (slotKey === "vagina" || slotKey === "anus" || slotKey === "penis") {
    list.push({ act: "part_buck", label: isPen ? "Buck Off" : "Push Away", cls: "c-btn-red", disabled: !canAct });
    list.push({ act: "part_endure", label: "Endure", cls: "c-btn-orange", disabled: false });
    if (lewdTier >= 2) {
      list.push({ act: "part_grind", label: isPen ? "Ride" : "Grind", cls: "c-btn-pink", disabled: false });
    }
    list.push({ act: "part_submit", label: "Yield", cls: "c-btn-purple", disabled: false });
  } else if (slotKey === "left_arm" || slotKey === "right_arm" || slotKey === "legs") {
    list.push({ act: "part_wrench", label: (slotKey === "legs" ? "Kick Free" : "Wrench Free"), cls: "c-btn-red", disabled: !canAct });
    list.push({ act: "part_endure", label: "Brace", cls: "c-btn-orange", disabled: false });
    if (slotKey !== "legs" && lewdTier >= 1) {
      list.push({ act: "part_tease", label: "Caress", cls: "c-btn-pink", disabled: false });
    }
    list.push({ act: "part_submit", label: "Let Hold", cls: "c-btn-purple", disabled: false });
  }
  return list;
};

/* =========================================================================
   ENEMY FACTORY & ENCOUNTER LIFECYCLE
   ========================================================================= */
window.buildCombatEnemy = function(enemyId, tier, milestoneLootMult) {
  var tpl = (window.EnemyDB && (window.EnemyDB[enemyId] || window.EnemyDB["cutthroat"])) || {
    name: "Alley Cutthroat",
    desc: "A street thug with a dagger.",
    gender: "male",
    orientation: "straight",
    trait: "Standard",
    intent: "slaver",
    tags: ["human"],
    level: 1,
    baseXp: 35,
    zone: "town",
    maxHp: 65,
    maxGuard: 45,
    anger: 20,
    lustGain: 15,
    lustThreshold: 50,
    roughness: 1.0,
    difficulty: 5,
    lootCoins: 10,
    isBoss: false
  };

  var prefix = (tier === 2) ? "Elite " : (tier === 1 ? "Veteran " : "");
  var hpMult = (tier === 2) ? 1.6 : (tier === 1 ? 1.25 : 1.0);
  var dmgMult = (tier === 2) ? 1.35 : (tier === 1 ? 1.15 : 1.0);
  var lvlBonus = (tier === 2) ? 4 : (tier === 1 ? 2 : 0);
  var xpMult = (tier === 2) ? 1.75 : (tier === 1 ? 1.3 : 1.0);
  var lootMult = (tier === 2) ? 2.0 : (tier === 1 ? 1.4 : 1.0);

  var finalLevel = (tpl.level || 1) + lvlBonus;
  var finalMaxHp = Math.round(tpl.maxHp * hpMult);
  var finalXp = Math.round((tpl.baseXp || 40) * xpMult);
  var finalCoins = Math.round(tpl.lootCoins * lootMult * milestoneLootMult);
  var att = window.calcAttraction(tpl);

  return {
    id: enemyId,
    rawName: prefix + tpl.name,
    name: prefix + tpl.name,
    desc: tpl.desc,
    gender: tpl.gender,
    orientation: tpl.orientation,
    trait: tpl.trait || "Standard",
    intent: tpl.intent || "predator",
    tags: Array.isArray(tpl.tags) ? tpl.tags.slice() : ["human"],
    preferredSlots: Array.isArray(tpl.preferredSlots) ? tpl.preferredSlots.slice() : null,
    lustThreshold: (typeof tpl.lustThreshold === "number") ? tpl.lustThreshold : 50,
    packSize: tpl.packSize || 1,
    attraction: att,
    isBoss: !!tpl.isBoss,
    level: finalLevel,
    tier: tier,
    baseXp: finalXp,
    dmgMult: dmgMult,
    hp: finalMaxHp,
    maxHp: finalMaxHp,
    guard: tpl.maxGuard,
    maxGuard: tpl.maxGuard,
    arousal: 5,
    anger: tpl.anger,
    lustGain: tpl.lustGain,
    roughness: tpl.roughness,
    difficulty: tpl.difficulty + tier,
    lootCoins: finalCoins,
    staggered: 0,
    lustStunned: false,
    inClinch: false,
    clinchStage: "outside",
    clinchPos: null,
    holdTurns: 0,
    activeSlot: null
  };
};

window.startEncounter = function(enemyIds, returnPassage, inTown, zoneOverride) {
  var sv = getSCState().variables;
  window.ensureCombatStats();
  if (typeof window.ensureBodyParts === "function") window.ensureBodyParts();
  if (!sv.clothes) window.restoreClothes();

  var idList = Array.isArray(enemyIds) ? enemyIds.slice(0, 3) : [enemyIds || "cutthroat"];
  var firstTpl = (window.EnemyDB && window.EnemyDB[idList[0]]) || { zone: "town" };
  var zone = zoneOverride || firstTpl.zone || (inTown ? "town" : "forest");

  if (!sv.regionThreat) sv.regionThreat = { town: 0, forest: 0, ruins: 0 };
  var threat = sv.regionThreat[zone] || 0;
  var tier = (threat >= 71) ? 2 : (threat >= 31 ? 1 : 0);

  var heroLv = (typeof window.getHeroLevel === "function")
    ? window.getHeroLevel()
    : Math.max((sv.physique ? sv.physique.level : 1), (sv.mind ? sv.mind.level : 1));
  var milestoneTier = (typeof window.getHeroMilestoneTier === "function")
    ? window.getHeroMilestoneTier()
    : Math.floor(heroLv / 5);
  var milestoneLootMult = 1 + (milestoneTier * 0.10);

  var enemies = [];
  var nameCounts = {};
  for (var i = 0; i < idList.length; i++) {
    var built = window.buildCombatEnemy(idList[i], tier, milestoneLootMult);
    nameCounts[built.rawName] = (nameCounts[built.rawName] || 0) + 1;
    enemies.push(built);
  }

  var seenNames = {};
  enemies.forEach(function(en) {
    if (nameCounts[en.rawName] > 1) {
      seenNames[en.rawName] = (seenNames[en.rawName] || 0) + 1;
      en.name = en.rawName + " #" + seenNames[en.rawName];
    }
  });

  var primary = enemies[0];
  var canQuickDispatch = (enemies.length === 1) && !primary.isBoss && ((heroLv - primary.level) >= 3);
  var introLine = (enemies.length === 1)
    ? (primary.name + " (Lv." + primary.level + ") steps into your path, eyes sizing you up!")
    : ("Hostiles surround you (" + enemies.map(function(x) { return x.name; }).join(", ") + ")!");

  sv.inCombat = true;
  sv.combat = {
    enemyId: primary.id,
    returnPassage: returnPassage || "Town_Square",
    inTown: !!inTown,
    zone: zone,
    range: "distant",
    phase1Tab: "combat",
    phase2Tab: "actions",
    selectedSlot: "left_arm",
    clinchPositions: { front: null, back: null, left: null, right: null },
    requestedDirective: null,
    turn: 1,
    outcome: null,
    outcomeText: "",
    enemies: enemies,
    targetIndex: 0,
    enemy: primary,
    attraction: primary.attraction,
    canQuickDispatch: canQuickDispatch,
    submissiveActs: 0,
    dominantActs: 0,
    evading: false,
    slots: window.buildCombatSlots(),
    stunned: 0,
    screamProgress: 0,
    log: [introLine]
  };
  window.syncCombatLockClass();
};

window.quickDispatchEncounter = function() {
  var sv = getSCState().variables;
  var c = sv.combat;
  if (!c || c.outcome || !c.canQuickDispatch) return;

  window.ensureCombatStats();
  window.syncCombatTarget(c);
  var e = c.enemy;
  var grit = window.getCombatStat("grit");
  var stamCost = (grit >= 6) ? 4 : 8;
  sv.stamina = Math.max(0, Math.round((sv.stamina || 0) - stamCost));
  sv.money = Math.round((sv.money || 0) + e.lootCoins);
  sv.stats.combat.combatsWon += 1;
  sv.stats.combat.kills += 1;

  if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
    sv.regionThreat[c.zone] = Math.clamp(Math.round(sv.regionThreat[c.zone] + 3), 0, 100);
  }

  var scaledXp = (typeof window.calcScaledCombatXP === "function")
    ? window.calcScaledCombatXP(e.baseXp, e.level)
    : Math.max(1, Math.round(e.baseXp * 0.20));
  var gainedXp = window.awardCombatPillarXP("physique", scaledXp);

  c.outcome = "victory";
  c.outcomeText = "Overwhelmingly outmatched, " + e.name + " falls in seconds without landing a scratch. You recover " + e.lootCoins + " coins and +" + gainedXp + " Physique XP.";
  c.log = ["⚡ Quick Dispatch: You dismantle " + e.name + " effortlessly (-" + stamCost + " Stamina)."];
  window.syncCombatLockClass();
};

window.endEncounter = function() {
  var sv = getSCState().variables;
  sv.inCombat = false;
  sv.combat = null;
  window.syncCombatLockClass();
  if (typeof window.checkPassives === "function") {
    window.checkPassives();
  }
};

window.applyEnemyArousal = function(enemyObj, baseLust, isPhysicalContact) {
  var sv = getSCState().variables;
  var att = (typeof enemyObj.attraction === "number") ? enemyObj.attraction : 0;
  if (att <= 0 && !isPhysicalContact) {
    return 0;
  }
  var attMult = (att > 0) ? att : 0.30;
  var staminaFactor = (enemyObj.guard > 60) ? 0.40 : (enemyObj.guard > 30 ? 0.75 : 1.20);
  var expBonus = 1.0;
  if (sv.clothes.upper !== "dressed") expBonus += 0.15;
  if (sv.clothes.lower !== "dressed") expBonus += 0.20;
  if (sv.clothes.under !== "dressed") expBonus += 0.20;
  if (window.hasSkill("lst_t2_night") && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    expBonus += 0.25;
  }

  var finalGain = Math.max(1, Math.round(baseLust * attMult * staminaFactor * expBonus));
  enemyObj.arousal = Math.clamp(Math.round(enemyObj.arousal + finalGain), 0, 100);
  return finalGain;
};

/* =========================================================================
   DEFEAT & LONA-RPG HARDCORE CONSEQUENCE RESOLVER
   ========================================================================= */
window.resolveHardcoreDefeat = function(c, log, forcedDeath) {
  var sv = getSCState().variables;
  sv.stats.trauma.nearDeathEvents += 1;
  sv.stats.morality.sanityLossEvents += 1;

  if (forcedDeath || sv.health <= 0) {
    sv.health = 0;
    c.outcome = "death";
    c.outcomeText = "Your vision fades into cold darkness as fatal wounds claim your life. In this unforgiving world, not every traveler wakes up.";
    c.log = log;
    window.syncCombatLockClass();
    return;
  }

  var activeFoes = c.enemies.filter(function(foe) { return foe.hp > 0; });
  var mainFoe = activeFoes[0] || c.enemy;
  var intent = mainFoe ? (mainFoe.intent || "predator") : "predator";

  sv.health = Math.max(5, Math.round(sv.health));
  sv.stamina = 10;
  sv.mana = Math.max(5, Math.round(sv.mana));
  sv.lewdness = Math.clamp(Math.round(sv.lewdness + 6), 0, 100);

  if (intent === "slaver") {
    var stolenAll = Math.round(sv.money || 0);
    sv.money = 0;
    sv.isEnslaved = true;
    sv.slaveCaptor = mainFoe.id;
    sv.clothes = { upper: "stripped", lower: "stripped", under: "stripped" };
    c.outcome = "enslaved";
    c.outcomeText = "Broken and helpless, heavy iron shackles and a cold slave collar are locked around your neck by " + mainFoe.name + ". All " + stolenAll + " coins and your dignity are stripped away as you are dragged into captivity.";
  } else if (intent === "lethal" || intent === "corruptor") {
    sv.parasiteLoad = Math.clamp(Math.round((sv.parasiteLoad || 0) + 35), 0, 100);
    sv.worldFleshCorruption = Math.clamp(Math.round((sv.worldFleshCorruption || 5) + 4), 0, 100);
    sv.stats.trauma.scarsAcquired += 1;
    c.outcome = "corrupted_defeat";
    c.outcomeText = "Left for dead in the filth after " + mainFoe.name + " finishes with you, dark blight festers in your veins (+35% Parasite Load, +4% World Corruption).";
  } else {
    var stolen = Math.min(Math.round(sv.money || 0), 15);
    sv.money = Math.round((sv.money || 0) - stolen);
    if (sv.clothes.upper === "dressed") sv.clothes.upper = "displaced";
    if (sv.clothes.lower === "dressed") sv.clothes.lower = "displaced";
    c.outcome = "defeat_robbed";
    c.outcomeText = "Exhausted and overwhelmed, you collapse as your attackers take their pleasure and rifle through your belongings" + (stolen > 0 ? " (-" + stolen + " coins)." : ".");
  }
  c.log = log;
  window.syncCombatLockClass();
};

/* Helper: Execute one immediate Phase 2 card action (1 click = 1 full turn) */
window.executeSinglePartAction = function(c, slotKey, command, ctx, forcedHolderIdx) {
  var sv = getSCState().variables;
  var slot = c.slots[slotKey];
  if (!slot || !slot.enabled) return false;

  var holderIdx = (typeof forcedHolderIdx === "number") ? forcedHolderIdx : slot.grabbedBy;
  var holder = (holderIdx !== null && c.enemies[holderIdx] && !window.isEnemyDefeated(c.enemies[holderIdx]))
    ? c.enemies[holderIdx]
    : c.enemy;
  if (!holder || window.isEnemyDefeated(holder)) return false;

  var isExhausted = (sv.stamina <= 0);
  var isMindBroken = (sv.mana <= 0);

  if (command === "part_wrench" || command === "part_strike" || command === "part_bite" || command === "part_buck") {
    if (isExhausted || isMindBroken) {
      ctx.log.push("[" + slot.name + "] Too exhausted to resist.");
      return false;
    }
    sv.stamina = Math.max(0, Math.round(sv.stamina - Math.max(3, Math.round(5 * ctx.drainMult))));
    c.dominantActs += 1;

    if (command === "part_bite") {
      var bDmg = Math.max(4, Math.round((ctx.might + 3 + Math.floor(Math.random() * 4) - ctx.painPenalty) * 0.85));
      holder.hp = Math.max(0, Math.round(holder.hp - bDmg));
      holder.guard = Math.max(0, Math.round(holder.guard - 12));
      holder.anger = Math.clamp(Math.round(holder.anger + 12), 0, 100);
      holder.staggered = 1;
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 3);
      if (holderIdx !== null) {
        window.releaseEnemySlots(c, holderIdx);
      } else {
        slot.grabbedBy = null;
        slot.state = "free";
      }
      ctx.log.push("🦷 [Mouth] You bite down hard on " + holder.name + " (-" + bDmg + " HP, Staggered, Mouth freed)!");
      return true;
    }

    var heldLimbs = 0;
    if (c.slots.left_arm.grabbedBy !== null) heldLimbs++;
    if (c.slots.right_arm.grabbedBy !== null) heldLimbs++;
    if (c.slots.legs.grabbedBy !== null) heldLimbs++;

    var stamDrop = 10 + ctx.might * 2;
    holder.guard = Math.max(0, Math.round(holder.guard - stamDrop));
    var limbPenalty = Math.max(0, heldLimbs - 1) * 2;
    var breakRoll = ctx.might + ctx.grace + Math.floor(Math.random() * 7) - ctx.painPenalty - limbPenalty;

    if (breakRoll >= holder.difficulty * 2 - 2 || holder.guard <= 0) {
      if (holderIdx !== null) {
        window.releaseEnemySlots(c, holderIdx);
        holder.staggered = 1;
      } else {
        slot.grabbedBy = null;
        slot.state = "free";
      }
      window.awardCombatPillarXP("physique", 4);
      ctx.log.push("💥 [" + slot.name + "] You force " + holder.name + " off your " + slot.name.toLowerCase() + " (-" + stamDrop + " enemy Stamina)!");
      return true;
    } else {
      holder.anger = Math.clamp(Math.round(holder.anger + 6), 0, 100);
      ctx.log.push("⚔️ [" + slot.name + "] You struggle hard against " + holder.name + " (-" + stamDrop + " enemy Stamina), but stay pinned.");
      return false;
    }
  }
  else if (command === "part_endure" || command === "part_cover" || command === "part_clothes") {
    slot.shielded = true;
    sv.pain = Math.max(0, Math.round(sv.pain - 3));
    var endArousal = Math.max(1, Math.round(4 - ctx.willArousalResist));
    sv.arousal = Math.clamp(Math.round(sv.arousal + endArousal), 0, ctx.maxArousal);
    window.awardCombatPillarXP("physique", 2);
    ctx.log.push("🛡️ [" + slot.name + "] You brace against " + holder.name + " (-3% Pain, +" + endArousal + "% Arousal).");
    return true;
  }
  else if (command === "part_tease" || command === "part_kiss" || command === "part_grind") {
    var reqTier = (slot.key === "left_arm" || slot.key === "right_arm" || slot.key === "mouth") ? 1 : 2;
    if (ctx.lewdTier < reqTier) return false;

    sv.stats.adult.seductionsUsed += 1;
    c.dominantActs += 1;
    sv.lewdness = Math.clamp(Math.round(sv.lewdness + 1), 0, 100);
    window.awardCombatPillarXP("mind", 3);

    var lustPower = 12 + ctx.influence * 2;
    if (slot.key === "mouth" && window.hasSkill("lst_t2_siphon")) {
      var siph = window.applyEnemyArousal(holder, lustPower + 4, true);
      sv.mana = Math.clamp(Math.round(sv.mana + 12), 0, sv.maxMana);
      sv.stamina = Math.clamp(Math.round(sv.stamina + 6), 0, sv.maxStamina);
      ctx.log.push("💋 [Mouth] Essence Kiss drains " + holder.name + " (+12 Will, +" + siph + "% Lust).");
    } else {
      var gained = window.applyEnemyArousal(holder, lustPower, true);
      holder.anger = Math.clamp(Math.round(holder.anger - 6), 0, 100);
      var selfLust = Math.max(2, 7 - ctx.willArousalResist);
      sv.arousal = Math.clamp(Math.round(sv.arousal + selfLust), 0, ctx.maxArousal);
      ctx.log.push("💋 [" + slot.name + "] You actively tease " + holder.name + " (+" + gained + "% Enemy Lust, +" + selfLust + "% Arousal).");
    }
    return true;
  }
  else if (command === "part_submit") {
    c.submissiveActs += 1;
    sv.lewdness = Math.clamp(Math.round(sv.lewdness + 1), 0, 100);
    window.awardCombatPillarXP("mind", 2);
    var subLust = window.applyEnemyArousal(holder, 11 + ctx.influence, true);
    holder.anger = Math.clamp(Math.round(holder.anger - 8), 0, 100);
    sv.pain = Math.max(0, Math.round(sv.pain - 4));
    var selfRise = Math.max(3, 10 - ctx.willArousalResist);
    if (isMindBroken) selfRise *= 2;
    sv.arousal = Math.clamp(Math.round(sv.arousal + selfRise), 0, ctx.maxArousal);
    ctx.log.push("💜 [" + slot.name + "] You relax and yield to " + holder.name + " (+" + subLust + "% Enemy Lust, +" + selfRise + "% Arousal).");
    return true;
  }
  return false;
};

/* =========================================================================
   MAIN COMBAT TURN PROCESSOR (Phase 1 KP + Phase 2 Target-Driven KP Clinch)
   Signature preserved so 06_crafting_engine.js hooks keep working seamlessly!
   ========================================================================= */
window.processCombatTurn = function(command, extraArg) {
  var sv = getSCState().variables;
  var c = sv.combat;
  if (!c || c.outcome) return;

  window.ensureCombatStats();
  if (!sv.clothes) window.restoreClothes();
  window.ensureClinchState(c);
  window.syncCombatTarget(c);

  if (command === "quick_dispatch") {
    window.quickDispatchEncounter();
    return;
  }

  var maxArousal = Math.round(sv.maxArousal || 100);
  var lewdTier = window.getLewdActionTier();
  var e = c.enemy;
  var log = [];
  var skipAiFor = {}; // enemy indices already resolved directly by player click this turn
  c.evading = false;

  /* Reset per-turn slot shields */
  window.BODY_SLOT_KEYS.forEach(function(k) {
    if (c.slots[k]) c.slots[k].shielded = false;
  });

  var might = window.getCombatStat("might");
  var grace = window.getCombatStat("grace");
  var grit = window.getCombatStat("grit");
  var influence = window.getCombatStat("influence");
  var will = window.getCombatStat("will");

  var milestoneTier = (typeof window.getHeroMilestoneTier === "function") ? window.getHeroMilestoneTier() : 0;

  var dmgReduce = Math.floor(grit / 3) + milestoneTier;
  var passives = Array.isArray(sv.passives) ? sv.passives : [];
  for (var pkIdx = 0; pkIdx < passives.length; pkIdx++) {
    var pk = window.PerkDB && window.PerkDB[passives[pkIdx]];
    if (pk && pk.stats && pk.stats.damageReduce) dmgReduce += pk.stats.damageReduce;
  }
  var unlocked = Array.isArray(sv.unlockedSkills) ? sv.unlockedSkills : [];
  for (var skIdx = 0; skIdx < unlocked.length; skIdx++) {
    var sk = window.SkillDB && window.SkillDB[unlocked[skIdx]];
    if (sk && sk.stats && sk.stats.damageReduce) dmgReduce += sk.stats.damageReduce;
  }

  var willArousalResist = Math.floor(will / 3) + milestoneTier;
  var isExhausted = (sv.stamina <= 0);
  var isMindBroken = (sv.mana <= 0);

  var drainMult = (typeof window.getStatMult === "function") ? window.getStatMult("energyDrainMult") : 1;
  var painPenalty = (sv.pain >= 70) ? 3 : (sv.pain >= 35 ? 1 : 0);
  var isMagicFinish = ["arcane_bolt", "blood_lash", "dawn_smite", "escape_magic"].includes(command);

  /* Passive Aura: Avatar of Temptation */
  if (window.hasSkill("lst_t3_shameless") && e.attraction > 0 && (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed")) {
    e.guard = Math.max(0, Math.round(e.guard - 12));
    log.push("👑 Your shameless aura drains " + e.name + "'s composure (-12 Stamina).");
  }

  /* =====================================================================
     1. PLAYER ACTION RESOLUTION
     ===================================================================== */
  if (command === "stunned" || c.stunned > 0) {
    if (c.stunned > 0) c.stunned -= 1;
    log.push("Aftershocks of climax tremble through your limbs, leaving you defenseless this turn.");
  }
  /* ---------------------------------------------------------------------
     PHASE 1: KARRYN'S PRISON TACTICAL STANCE (3 TABS)
     --------------------------------------------------------------------- */
  else if (c.range === "distant") {
    if (command === "heavy_strike") {
      if (isExhausted) {
        log.push("⚠️ Exhausted (0 Stamina)! Your swing lacks force and deals minimal damage.");
      }
      var bonusDmg = window.hasSkill("bdy_t1_atk") ? 4 : 0;
      var crit = (!isExhausted && window.hasSkill("bdy_t2_war") && Math.random() < 0.25);
      var dmg = isExhausted
        ? Math.max(2, Math.floor(might * 0.8))
        : Math.max(5, (might * 2) + bonusDmg + Math.floor(Math.random() * 6) - painPenalty);
      if (crit) {
        dmg = Math.round(dmg * 1.5);
        sv.stats.combat.criticalHits += 1;
      }
      var stamDrain = isExhausted ? 5 : (14 + might);
      e.hp = Math.max(0, Math.round(e.hp - dmg));
      e.guard = Math.max(0, Math.round(e.guard - stamDrain));
      e.anger = Math.clamp(Math.round(e.anger + 10), 0, 100);
      sv.stamina = Math.max(0, Math.round(sv.stamina - (6 * drainMult)));
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 3);
      log.push((crit ? "💥 CRITICAL! " : "⚔️ ") + "You strike " + e.name + " (-" + dmg + " HP, -" + stamDrain + " Stamina).");
    }
    else if (command === "feint_jab") {
      var jDmg = Math.max(2, might + Math.floor(Math.random() * 4) - (isExhausted ? 2 : 0));
      var jStam = isExhausted ? 10 : (22 + grace * 2);
      e.hp = Math.max(0, Math.round(e.hp - jDmg));
      e.guard = Math.max(0, Math.round(e.guard - jStam));
      if (!isExhausted) c.evading = true;
      sv.stamina = Math.max(0, Math.round(sv.stamina - (4 * drainMult)));
      sv.stats.combat.attacksMade += 1;
      window.awardCombatPillarXP("physique", 4);
      log.push("🗡️ Quick feint against " + e.name + " (-" + jDmg + " HP, -" + jStam + " Stamina" + (!isExhausted ? ", +Evasion" : "") + ").");
    }
    else if (command === "evade") {
      if (!isExhausted) c.evading = true;
      var stamRec = 14 + grit;
      sv.stamina = Math.clamp(Math.round(sv.stamina + stamRec), 0, sv.maxStamina);
      window.awardCombatPillarXP("physique", 3);
      log.push("🛡️ You raise your guard and steady your breathing (+" + stamRec + " Stamina, +Evasion).");
    }
    else if (command === "calm_mind") {
      if (sv.mana >= 12) {
        sv.mana = Math.max(0, Math.round(sv.mana - 12));
        var arousalDrop = 22 + will * 3;
        var painDrop = 10 + will;
        sv.arousal = Math.max(0, Math.round(sv.arousal - arousalDrop));
        sv.pain = Math.max(0, Math.round(sv.pain - painDrop));
        window.awardCombatPillarXP("mind", 4);
        log.push("🧘 You focus your Will, suppressing bodily heat and agony (-12 Will, -" + arousalDrop + "% Arousal, -" + painDrop + "% Pain).");
      } else {
        log.push("⚠️ Not enough Will (12 required) to steady your mind!");
      }
    }
    else if (command === "flee") {
      if (isExhausted) {
        log.push("⚠️ Your legs are too exhausted (0 Stamina) to outrun them!");
      } else {
        var fleeBonus = window.hasSkill("srv_t2_vanish") ? 5 : 0;
        if (grace + fleeBonus + Math.floor(Math.random() * 6) >= e.difficulty + 2) {
          sv.stats.combat.dodges += 1;
          window.awardCombatPillarXP("physique", 5);
          c.outcome = "escaped";
          c.outcomeText = "You outmaneuver your foes and vanish from sight before they can close in!";
          c.log = log;
          window.syncCombatLockClass();
          return;
        } else {
          sv.stamina = Math.max(0, Math.round(sv.stamina - 5));
          log.push("🏃 You try to break away, but " + e.name + " cuts off your escape (-5 Stamina)!");
        }
      }
    }
    else if (command === "arcane_bolt") {
      if (sv.mana >= 15) {
        sv.mana = Math.max(0, Math.round(sv.mana - 15));
        var mBonus = window.hasSkill("mnd_t1_bolt") ? 6 : 0;
        var mDmg = Math.max(7, (will * 2) + mBonus + Math.floor(Math.random() * 7));
        e.hp = Math.max(0, Math.round(e.hp - mDmg));
        e.guard = Math.max(0, Math.round(e.guard - 15));
        e.anger = Math.clamp(Math.round(e.anger + 8), 0, 100);
        sv.stats.corruption.spellsCast += 1;
        window.awardCombatPillarXP("mind", 4);
        if (window.hasSkill("mnd_t2_storm") && Math.random() < 0.30) {
          e.staggered = 1;
          log.push("⚡ Arcane Overload! Your bolt staggers " + e.name + " (-" + mDmg + " HP)!");
        } else {
          log.push("🔮 You hurl a crackling Arcane Bolt into " + e.name + " (-" + mDmg + " HP, -15 Stamina).");
        }
      }
    }
    else if (command === "charm_mist") {
      if (sv.mana >= 20) {
        sv.mana = Math.max(0, Math.round(sv.mana - 20));
        var gDrop = (window.hasSkill("mnd_t1_glam") ? 45 : 30) + will * 2;
        e.guard = Math.max(0, Math.round(e.guard - gDrop));
        e.anger = Math.clamp(Math.round(e.anger - 12), 0, 100);
        sv.stats.corruption.spellsCast += 1;
        window.awardCombatPillarXP("mind", 4);
        var baseCharmLust = window.hasSkill("mnd_t1_glam") ? 20 : 12;
        var gainedLust = window.applyEnemyArousal(e, baseCharmLust, false);
        if (e.attraction > 0) {
          log.push("🌫️ Pink glamour mist clouds " + e.name + "'s senses (-" + gDrop + " Stamina, +" + gainedLust + "% Lust).");
        } else {
          log.push("🌫️ Glamour mist drains " + e.name + "'s stamina (-" + gDrop + " Stamina), though their orientation resists the charm.");
        }
      }
    }
    else if (command === "blood_lash") {
      sv.health = Math.max(1, Math.round(sv.health - 10));
      var bDmg = Math.max(13, (will * 3) + 8);
      e.hp = Math.max(0, Math.round(e.hp - bDmg));
      e.guard = Math.max(0, Math.round(e.guard - 20));
      sv.stats.corruption.bloodMagicCast += 1;
      sv.stats.corruption.spellsCast += 1;
      sv.stats.corruption.corruptionLevel += 1;
      window.awardCombatPillarXP("mind", 6);
      log.push("💉 You slice your palm and lash " + e.name + " with boiling blood (-10 HP, -" + bDmg + " Enemy HP)!");
    }
    else if (command === "dawn_smite") {
      if (sv.mana >= 15) {
        sv.mana = Math.max(0, Math.round(sv.mana - 15));
        var hasEvilTag = Array.isArray(e.tags) && (e.tags.includes("orc") || e.tags.includes("flesh") || e.tags.includes("corrupted"));
        var vsEvil = (hasEvilTag || e.id === "orc_scout" || e.id === "corrupted_knight") ? 14 : 0;
        var sDmg = Math.max(9, might + will + 6 + vsEvil);
        e.hp = Math.max(0, Math.round(e.hp - sDmg));
        e.guard = Math.max(0, Math.round(e.guard - 25));
        window.awardCombatPillarXP("mind", 5);
        log.push("☀️ Radiant light sears " + e.name + " (-" + sDmg + " HP, -25 Stamina)!");
      }
    }
    else if (command === "flash_clothes") {
      if (sv.clothes.upper === "dressed") {
        sv.clothes.upper = "displaced";
      } else if (sv.clothes.lower === "dressed") {
        sv.clothes.lower = "displaced";
      } else if (sv.clothes.under === "dressed") {
        sv.clothes.under = "displaced";
      }
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(Math.round(sv.lewdness + 2), 0, 100);
      window.awardCombatPillarXP("mind", 4);

      if (e.attraction > 0) {
        var gLoss = (window.hasSkill("lst_t1_exh") ? 28 : 18) + influence;
        e.guard = Math.max(0, Math.round(e.guard - gLoss));
        var lust = window.applyEnemyArousal(e, 18, false);
        log.push("👁️ You pull your clothes aside, baring skin! " + e.name + " stares hungrily (-" + gLoss + " Stamina, +" + lust + "% Lust).");
      } else {
        e.anger = Math.clamp(Math.round(e.anger + 15), 0, 100);
        log.push("👁️ You bare your skin, but " + e.name + " scowls at the provocation (+15 Anger)!");
      }
    }
    else if (command === "sultry_taunt") {
      sv.stats.adult.seductionsUsed += 1;
      sv.lewdness = Math.clamp(Math.round(sv.lewdness + 2), 0, 100);
      window.awardCombatPillarXP("mind", 4);
      if (e.attraction > 0) {
        var tStam = 18 + influence * 2;
        e.guard = Math.max(0, Math.round(e.guard - tStam));
        e.anger = Math.clamp(Math.round(e.anger - 10), 0, 100);
        var tLust = window.applyEnemyArousal(e, 16 + influence, false);
        log.push("💋 You trace a hand down your body with an inviting smirk (-" + tStam + " Stamina, +" + tLust + "% Lust).");
      } else {
        e.anger = Math.clamp(Math.round(e.anger + 12), 0, 100);
        log.push("💋 Your seductive taunt falls flat against " + e.name + "'s preferences (+12 Anger).");
      }
    }
    else if (command === "invite_clinch") {
      window.enterClinchPhase(c, c.targetIndex, "left_arm");
      e.guard = Math.max(0, Math.round(e.guard - 25));
      e.anger = Math.clamp(Math.round(e.anger - 15), 0, 100);
      c.submissiveActs += 1;
      sv.lewdness = Math.clamp(Math.round(sv.lewdness + 2), 0, 100);
      window.awardCombatPillarXP("mind", 4);
      skipAiFor[c.targetIndex] = true;
      log.push("⛓️ You lower your guard and step into " + e.name + "'s reach! " + e.name + " grabs your arms from the " + (e.clinchPos || "front").toUpperCase() + ".");
    }
  }
  /* ---------------------------------------------------------------------
     PHASE 2: TARGET-DRIVEN INLINE CLINCH (1 CLICK = 1 FULL TURN)
     --------------------------------------------------------------------- */
  else {
    var execCtx = {
      might: might,
      grace: grace,
      influence: influence,
      willArousalResist: willArousalResist,
      drainMult: drainMult,
      painPenalty: painPenalty,
      lewdTier: lewdTier,
      maxArousal: maxArousal,
      log: log
    };

    /* Pick primary clinching enemy: prefer targeted enemy if inside clinch */
    var pickClinchEnemyIdx = function() {
      if (c.enemies[c.targetIndex] && !window.isEnemyDefeated(c.enemies[c.targetIndex]) && c.enemies[c.targetIndex].inClinch) {
        return c.targetIndex;
      }
      for (var ci = 0; ci < c.enemies.length; ci++) {
        if (!window.isEnemyDefeated(c.enemies[ci]) && c.enemies[ci].inClinch) return ci;
      }
      return -1;
    };

    if (command === "clinch_card_action" && extraArg) {
      var actedIdx = extraArg.enemyIndex;
      var actedFoe = c.enemies[actedIdx];
      if (actedFoe && !window.isEnemyDefeated(actedFoe)) {
        var resolvedDirect = window.executeSinglePartAction(c, extraArg.slotKey, extraArg.actId, execCtx, actedIdx);
        if (resolvedDirect) {
          skipAiFor[actedIdx] = true;
        }
      }
    }
    else if (command === "break_clinch") {
      if (isExhausted) {
        log.push("⚠️ You have 0 Stamina and cannot struggle free!");
      } else {
        var fIdx = pickClinchEnemyIdx();
        var stamCost = Math.max(4, Math.round(8 * drainMult));
        sv.stamina = Math.max(0, Math.round(sv.stamina - stamCost));

        if (fIdx === -1) {
          window.clearAllClinchSlots(c);
          c.range = "distant";
          sv.stats.combat.dodges += 1;
          window.awardCombatPillarXP("physique", 5);
          log.push("💨 You scramble back to your feet, restoring tactical distance!");
        } else {
          var tFoe = c.enemies[fIdx];
          var extraFoes = Math.max(0, window.countEnemiesInClinch(c) - 1);
          var gDmg = 14 + might * 2;
          tFoe.guard = Math.max(0, Math.round(tFoe.guard - gDmg));
          var brRoll = might + grace + Math.floor(Math.random() * 7) - painPenalty - (extraFoes * 2);

          if (brRoll >= tFoe.difficulty * 2 - 2 || tFoe.guard <= 0) {
            window.releaseEnemySlots(c, fIdx);
            tFoe.staggered = 1;
            skipAiFor[fIdx] = true;
            sv.stats.combat.dodges += 1;
            window.awardCombatPillarXP("physique", 5);
            log.push("💨 You violently shake off " + tFoe.name + "'s grip (-" + gDmg + " enemy Stamina, -" + stamCost + " Stamina)!");
          } else {
            tFoe.anger = Math.clamp(Math.round(tFoe.anger + 5), 0, 100);
            log.push("⚔️ You thrash against " + tFoe.name + " (-" + gDmg + " enemy Stamina, -" + stamCost + " Stamina), but stay held.");
          }
        }
      }
    }
    else if (command === "escape_magic") {
      if (sv.mana >= 20) {
        sv.mana = Math.max(0, Math.round(sv.mana - 20));
        sv.stats.corruption.spellsCast += 1;
        window.awardCombatPillarXP("mind", 5);
        var mIdx = pickClinchEnemyIdx();
        var waveDmg = Math.max(5, will + 4);
        var waveGuard = 18 + will * 2;

        c.enemies.forEach(function(foe, idx) {
          if (!window.isEnemyDefeated(foe) && foe.inClinch) {
            foe.hp = Math.max(0, Math.round(foe.hp - waveDmg));
            foe.guard = Math.max(0, Math.round(foe.guard - waveGuard));
            if (idx === mIdx || foe.guard <= 0) {
              window.releaseEnemySlots(c, idx);
              foe.staggered = 1;
              skipAiFor[idx] = true;
            }
          }
        });
        log.push("🔮 A pulse of arcane force erupts around you (-20 Will, -" + waveDmg + " HP, -" + waveGuard + " Stamina to clinching foes)!");
      } else {
        log.push("⚠️ Not enough Will (20 required) for Escape Magic!");
      }
    }
    else if (command === "escape_item") {
      var escItem = window.getClinchEscapeItem();
      if (escItem) {
        if (typeof window.useItem === "function") {
          window.useItem(escItem.id);
        } else {
          sv.inventory[escItem.id] = Math.max(0, Number(sv.inventory[escItem.id] || 1) - 1);
        }
        var itIdx = pickClinchEnemyIdx();
        if (itIdx !== -1) {
          var pushedName = c.enemies[itIdx].name;
          window.releaseEnemySlots(c, itIdx);
          c.enemies[itIdx].staggered = 1;
          skipAiFor[itIdx] = true;
          log.push("🎒 You trigger " + escItem.name + ", breaking free from " + pushedName + "!");
        } else {
          log.push("🎒 You use " + escItem.name + "!");
        }
      } else {
        log.push("⚠️ No escape item available.");
      }
    }
    else if (command === "wait_clinch") {
      var waitRec = Math.max(4, 6 + Math.floor(grit / 2));
      sv.stamina = Math.clamp(Math.round(sv.stamina + waitRec), 0, sv.maxStamina);
      log.push("⏳ You conserve your strength and stay still (+" + waitRec + " Stamina).");
    }
    else if (command === "clinch_talk") {
      if (window.isMouthBlocked(c)) {
        c.phase2Tab = "actions";
        log.push("⚠️ Your mouth is blocked — you cannot speak!");
      } else if (extraArg === "scream_help" && c.inTown) {
        c.screamProgress = Math.clamp(Math.round((c.screamProgress || 0) + 35), 0, 100);
        e.anger = Math.clamp(Math.round(e.anger + 10), 0, 100);
        c.phase2Tab = "actions";
        log.push("🗣️ You cry out loudly for the Town Watch! (" + c.screamProgress + "% Guard Alert)");
      } else {
        var opt = window.CLINCH_TALK_OPTIONS.find(function(o) { return o.id === extraArg; });
        if (opt) {
          c.requestedDirective = {
            id: opt.id,
            trait: opt.trait,
            targetSlot: opt.targetSlot,
            label: opt.label
          };
          if (typeof opt.onTrigger === "function") {
            opt.onTrigger(c, sv);
          }
          if (opt.escalateHold) {
            c.enemies.forEach(function(foe) {
              if (!window.isEnemyDefeated(foe) && foe.inClinch && foe.clinchStage === "hold") {
                foe.holdTurns += 1;
              }
            });
          }
          c.phase2Tab = "actions";
          log.push("💬 You speak up: \"" + opt.label + "\" (" + opt.hint + ").");
        }
      }
    }
    /* Kept dormant for backward compatibility if called externally */
    else if (command === "clinch_calm") {
      if (sv.mana >= 12) {
        sv.mana = Math.max(0, Math.round(sv.mana - 12));
        var cDrop = 20 + will * 3;
        sv.arousal = Math.max(0, Math.round(sv.arousal - cDrop));
        sv.pain = Math.max(0, Math.round(sv.pain - 8));
        log.push("🧘 Amid the struggle, you center your Will (-12 Will, -" + cDrop + "% Arousal).");
      } else {
        log.push("⚠️ Not enough Will (12 required)!");
      }
    }
    else if (command === "scream_help") {
      if (!window.isMouthBlocked(c)) {
        c.screamProgress = Math.clamp(Math.round((c.screamProgress || 0) + 35), 0, 100);
        e.anger = Math.clamp(Math.round(e.anger + 10), 0, 100);
        log.push("🗣️ You cry out loudly for the Town Watch! (" + c.screamProgress + "% Guard Alert)");
      } else {
        log.push("⚠️ Your mouth is blocked — you cannot scream!");
      }
    }

    /* If nobody remains inside clinch after player's action, drop cleanly back to Phase 1 */
    if (window.countEnemiesInClinch(c) === 0 && c.range === "clinch") {
      window.clearAllClinchSlots(c);
      c.range = "distant";
      log.push("✨ You break completely clear of the clinch!");
    }
  }

  /* =====================================================================
     2. CHECK ENEMY DEFEATS (HP <= 0 OR LUST >= 100%)
     ===================================================================== */
  for (var idx = 0; idx < c.enemies.length; idx++) {
    var foe = c.enemies[idx];
    if (!foe._countedDefeat && (foe.hp <= 0 || foe.arousal >= 100)) {
      foe._countedDefeat = true;
      sv.money = Math.round((sv.money || 0) + foe.lootCoins);
      window.releaseEnemySlots(c, idx);

      if (foe.arousal >= 100 && foe.hp > 0) {
        foe.lustStunned = true;
        sv.stats.adult.sexCount += 1;
        sv.lewdness = Math.clamp(Math.round(sv.lewdness + 3), 0, 100);
        if (c.submissiveActs >= c.dominantActs) {
          sv.stats.adult.submissionCount += 1;
        } else {
          sv.stats.adult.dominationCount += 1;
        }
        var hadPen = ["vagina", "anus"].some(function(zk) {
          return c.slots[zk] && c.slots[zk].enabled && c.slots[zk].state === "penetrated";
        });
        if (foe.gender !== "female" && hadPen) {
          sv.stats.adult.creampiesReceived += 1;
          log.push("💦 " + foe.name + " shudders violently, climaxes deep inside you, and collapses in a daze!");
        } else {
          log.push("💦 " + foe.name + " groans uncontrollably, hits climax, and drops out of the fight (LUST-STUNNED)!");
        }
      } else {
        sv.stats.combat.kills += 1;
        log.push("💀 " + foe.name + " collapses onto the ground, defeated!");
      }
    }
  }

  var remaining = c.enemies.filter(function(foe) { return !window.isEnemyDefeated(foe); });
  if (remaining.length === 0) {
    window.clearAllClinchSlots(c);
    sv.stats.combat.combatsWon += 1;
    var anyLustWin = c.enemies.some(function(foe) { return foe.lustStunned; });
    if (sv.regionThreat && sv.regionThreat[c.zone] !== undefined) {
      sv.regionThreat[c.zone] = Math.clamp(Math.round(sv.regionThreat[c.zone] + (anyLustWin ? 3 : 5)), 0, 100);
    }

    var totalCoins = 0;
    var totalBaseXp = 0;
    var maxEnemyLv = 1;
    for (var j = 0; j < c.enemies.length; j++) {
      totalCoins += c.enemies[j].lootCoins;
      totalBaseXp += c.enemies[j].baseXp;
      if (c.enemies[j].level > maxEnemyLv) maxEnemyLv = c.enemies[j].level;
    }

    var winPillar = (anyLustWin || isMagicFinish) ? "mind" : "physique";
    var scaledWinXp = (typeof window.calcScaledCombatXP === "function")
      ? window.calcScaledCombatXP(totalBaseXp, maxEnemyLv)
      : totalBaseXp;
    var gainedWinXp = window.awardCombatPillarXP(winPillar, scaledWinXp);
    var pillarLabel = (winPillar === "mind") ? "Mind XP" : "Physique XP";

    c.outcome = anyLustWin ? "npc_climax" : "victory";
    c.outcomeText = "All opponents are incapacitated! You recover " + Math.round(totalCoins) + " coins and +" + gainedWinXp + " " + pillarLabel + ".";
    c.log = log;
    window.syncCombatLockClass();
    return;
  }

  window.syncCombatTarget(c);

  if (c.inTown && c.screamProgress >= 100) {
    window.clearAllClinchSlots(c);
    c.outcome = "rescued";
    c.outcomeText = "Town Watchmen round the corner with raised halberds! Your attackers curse and scatter into the alleys.";
    c.log = log;
    window.syncCombatLockClass();
    return;
  }

  if (c.range === "clinch" && window.countEnemiesInClinch(c) === 0) {
    c.range = "distant";
  }

  /* =====================================================================
     3. ENEMY AI TURN (MULTI-ENEMY SPATIAL COORDINATION)
     ===================================================================== */
  for (var aiIdx = 0; aiIdx < c.enemies.length; aiIdx++) {
    var aiFoe = c.enemies[aiIdx];
    if (window.isEnemyDefeated(aiFoe)) continue;
    if (skipAiFor[aiIdx]) continue;

    if (aiFoe.staggered > 0) {
      aiFoe.staggered -= 1;
      log.push("💫 " + aiFoe.name + " reels and recovers their balance.");
      continue;
    }

    /* --- PHASE 1 AI (DISTANT) --- */
    if (c.range === "distant" || !aiFoe.inClinch) {
      if (c.evading && !isExhausted && Math.random() < (0.45 + grace * 0.03)) {
        sv.stats.combat.dodges += 1;
        window.awardCombatPillarXP("physique", 2);
        log.push("💨 You sidestep " + aiFoe.name + "'s attack!");
        continue;
      }

      var threshold = (typeof aiFoe.lustThreshold === "number") ? aiFoe.lustThreshold : 50;
      var playerWeakened = (sv.stamina <= 25 || sv.mana <= 0 || sv.health <= Math.round(sv.maxHealth * 0.30));
      var clothesExposed = (sv.clothes.upper !== "dressed" || sv.clothes.lower !== "dressed");
      var enemyHorny = (aiFoe.arousal >= threshold);
      var wantsGrapple = (c.range === "clinch") ||
                         ((aiFoe.intent !== "lethal" || enemyHorny) && (playerWeakened || sv.arousal >= 50 || (enemyHorny && aiFoe.guard <= Math.round(aiFoe.maxGuard * 0.6)) || (clothesExposed && enemyHorny)));

      if (wantsGrapple && Math.random() < (c.range === "clinch" ? 0.65 : (playerWeakened ? 0.75 : 0.45))) {
        var added = window.addEnemyToClinch(c, aiIdx, null);
        if (added) {
          c.range = "clinch";
          var posLbl = aiFoe.clinchPos ? aiFoe.clinchPos.toUpperCase() : "FRONT";
          var heldNow = window.getEnemyOccupiedSlots(c, aiIdx).map(function(k) { return c.slots[k].name.toLowerCase(); }).join(", ");
          log.push("⛓️ " + aiFoe.name + " closes in from the " + posLbl + (heldNow ? ", grabbing your " + heldNow : "") + "!");
          continue;
        }
      }

      var nonLethalCap = (aiFoe.intent !== "lethal" && sv.health <= Math.round(sv.maxHealth * 0.25));
      var rDmg = Math.max(1, Math.round((8 + Math.floor(Math.random() * 6)) * aiFoe.roughness * (aiFoe.dmgMult || 1)) - dmgReduce);
      if (nonLethalCap) {
        rDmg = Math.min(rDmg, Math.max(0, sv.health - 5));
        sv.stamina = Math.max(0, Math.round(sv.stamina - 14));
        log.push("🔨 " + aiFoe.name + " strikes to subdue you rather than kill (-" + rDmg + " HP, -14 Stamina)!");
      } else {
        sv.health = Math.max(0, Math.round(sv.health - rDmg));
        log.push("⚔️ " + aiFoe.name + " slashes at you (-" + rDmg + " HP, +Pain)!");
      }
      sv.pain = Math.clamp(Math.round(sv.pain + (10 * aiFoe.roughness)), 0, 100);
      sv.stats.combat.hitsTaken += 1;
      sv.stats.combat.damageTaken += rDmg;
      if (window.hasSkill("lst_t2_maso")) {
        sv.stamina = Math.clamp(Math.round(sv.stamina + 6), 0, sv.maxStamina);
        sv.arousal = Math.clamp(Math.round(sv.arousal + 10), 0, maxArousal);
      }
    }
    /* --- PHASE 2 AI (HOLD -> ACTIVE/ASSIST ON SPATIAL POSITION) --- */
    else {
      if (aiFoe.intent === "lethal" && aiFoe.anger >= 75 && Math.random() < 0.45) {
        var cRaw = Math.round((7 + Math.floor(Math.random() * 5)) * aiFoe.roughness * (aiFoe.dmgMult || 1));
        var cFinal = Math.max(1, cRaw - dmgReduce);
        sv.health = Math.max(0, Math.round(sv.health - cFinal));
        sv.pain = Math.clamp(Math.round(sv.pain + 10), 0, 100);
        if (window.hasSkill("lst_t2_maso")) {
          sv.stamina = Math.clamp(Math.round(sv.stamina + 6), 0, sv.maxStamina);
          sv.arousal = Math.clamp(Math.round(sv.arousal + 10), 0, maxArousal);
        }
        log.push("⚔️ Enraged, " + aiFoe.name + " batters you brutally (-" + cFinal + " HP, +Pain)!");
        continue;
      }

      if (aiFoe.clinchStage === "hold") {
        aiFoe.holdTurns += 1;
        var holdLust = window.applyEnemyArousal(aiFoe, Math.max(5, Math.round(aiFoe.lustGain * 0.6)), true);
        var holdArousal = Math.max(2, Math.round(4 - willArousalResist));
        sv.arousal = Math.clamp(Math.round(sv.arousal + holdArousal), 0, maxArousal);

        if (aiFoe.holdTurns >= window.CLINCH_CONFIG.holdTurnsToActive) {
          window.tryEnterActiveStage(c, aiIdx, log);
        } else {
          log.push("🔒 " + aiFoe.name + " tightens their grip (" + aiFoe.holdTurns + "/" + window.CLINCH_CONFIG.holdTurnsToActive + ", +" + holdArousal + "% Arousal, +" + holdLust + "% Lust).");
        }
      } else if (aiFoe.clinchStage === "active" && aiFoe.activeSlot && c.slots[aiFoe.activeSlot]) {
        var targetSlot = c.slots[aiFoe.activeSlot];
        var baseRise = targetSlot.shielded ? 7 : 13;
        if (window.hasSkill("sol_t1_will")) baseRise = Math.round(baseRise * 0.75);
        baseRise = Math.max(3, Math.round(baseRise - willArousalResist));
        if (isMindBroken) baseRise *= 2;

        sv.arousal = Math.clamp(Math.round(sv.arousal + baseRise), 0, maxArousal);
        var eLust = window.applyEnemyArousal(aiFoe, aiFoe.lustGain + 4, true);

        if (targetSlot.key === "mouth") {
          targetSlot.state = "kissed";
          log.push("👄 " + aiFoe.name + " kisses you relentlessly (+" + baseRise + "% Arousal, +" + eLust + "% Lust).");
        } else if (targetSlot.key === "chest") {
          targetSlot.state = "groped";
          log.push("🤲 " + aiFoe.name + " kneads your bare chest (+" + baseRise + "% Arousal, +" + eLust + "% Lust).");
        } else {
          if (targetSlot.state !== "penetrated" && aiFoe.arousal >= 35 && !targetSlot.shielded) {
            targetSlot.state = "penetrated";
            var entryPain = (aiFoe.gender !== "female" && targetSlot.key !== "penis") ? Math.round(9 * aiFoe.roughness) : 0;
            sv.pain = Math.clamp(Math.round(sv.pain + entryPain), 0, 100);
            if (targetSlot.key === "penis" || aiFoe.gender === "female") {
              log.push("🔥 " + aiFoe.name + " mounts your " + targetSlot.name.toLowerCase() + "! (+" + baseRise + "% Arousal, +" + eLust + "% Lust)");
            } else {
              log.push("🔥 " + aiFoe.name + " penetrates your " + targetSlot.name.toLowerCase() + "! (+" + baseRise + "% Arousal, +" + entryPain + "% Pain)");
            }
          } else if (targetSlot.state === "penetrated") {
            var thrustPain = (aiFoe.anger >= 55 && targetSlot.key !== "penis") ? Math.round(6 * aiFoe.roughness) : 0;
            sv.pain = Math.clamp(Math.round(sv.pain + thrustPain), 0, 100);
            log.push("🔥 " + aiFoe.name + " thrusts against your " + targetSlot.name.toLowerCase() + " (+" + baseRise + "% Arousal, +" + eLust + "% Lust).");
          } else {
            targetSlot.state = "groped";
            log.push("🖐️ " + aiFoe.name + " stimulates your " + targetSlot.name.toLowerCase() + " (+" + baseRise + "% Arousal, +" + eLust + "% Lust).");
          }
        }
      } else {
        /* Assist stage — keeps pressure up & checks if an active slot opened */
        var assistArousal = Math.max(2, Math.round(5 - willArousalResist));
        sv.arousal = Math.clamp(Math.round(sv.arousal + assistArousal), 0, maxArousal);
        window.applyEnemyArousal(aiFoe, Math.max(4, Math.round(aiFoe.lustGain * 0.5)), true);
        if (!window.tryEnterActiveStage(c, aiIdx, log)) {
          log.push("👥 " + aiFoe.name + " keeps pinning you down (+" + assistArousal + "% Arousal).");
        }
      }
    }
  }

  /* Auto-close Talk tab if mouth got grabbed during AI turn */
  if (window.isMouthBlocked(c) && c.phase2Tab === "talk") {
    c.phase2Tab = "actions";
  }

  /* =====================================================================
     4. ORGASM, DEATH & HARDCORE DEFEAT CHECKS
     ===================================================================== */
  if (sv.arousal >= maxArousal) {
    sv.arousal = 25;
    sv.stats.adult.orgasmCount += 1;
    sv.lewdness = Math.clamp(Math.round(sv.lewdness + 4), 0, 100);
    window.awardCombatPillarXP("mind", 4);

    for (var m = 0; m < c.enemies.length; m++) {
      if (!window.isEnemyDefeated(c.enemies[m])) {
        c.enemies[m].arousal = Math.clamp(Math.round(c.enemies[m].arousal + 14), 0, 100);
      }
    }

    if (window.hasSkill("lst_t3_resilient")) {
      sv.mana = Math.clamp(Math.round(sv.mana + 25), 0, sv.maxMana);
      sv.health = Math.clamp(Math.round(sv.health + 15), 0, sv.maxHealth);
      log.push("♾️ Endless Stamina! You climax in a wave of dark euphoria without losing focus (+1 Orgasm, +25 Will, +15 HP)!");
    } else {
      sv.stamina = Math.max(0, Math.round(sv.stamina - 18));
      sv.mana = Math.max(0, Math.round(sv.mana - 12));
      c.stunned = 1;
      log.push("🔥 Overwhelmed by stimulation, you climax involuntarily! (-18 Stamina, -12 Will, Stunned 1 turn).");
    }
  }

  if (sv.health <= 0) {
    window.clearAllClinchSlots(c);
    window.resolveHardcoreDefeat(c, log, true);
    return;
  }

  if ((sv.stamina <= 0 && sv.mana <= 0) || (sv.stamina <= 0 && sv.pain >= 85)) {
    window.clearAllClinchSlots(c);
    window.resolveHardcoreDefeat(c, log, false);
    return;
  }

  c.turn += 1;
  c.log = log;
};

/* =========================================================================
   IN-PLACE ACTION RUNNER & UI RENDERER (ZERO <<goto>>, ZERO RELOAD)
   ========================================================================= */
window.executeCombatAction = function(command, extraArg, timeCost) {
  window.safeAdvanceTime(typeof timeCost === "number" ? timeCost : 1);
  window.processCombatTurn(command, extraArg);
  window.refreshSidebarCaption();
  window.renderCombatUI();
};

function renderEnemyCardHtml(c, foe, idx, activeCount, canAnalyze, lewdTier, canAct) {
  var esc = window.escCombatHtml;
  var isTarget = (c.targetIndex === idx);
  var status = window.getEnemyStatus(foe);
  var maxStam = Math.round(foe.maxGuard || 100);
  var hpPct = Math.clamp(Math.round((foe.hp / foe.maxHp) * 100), 0, 100);
  var stamPct = Math.clamp(Math.round((foe.guard / maxStam) * 100), 0, 100);
  var lustPct = Math.clamp(Math.round(foe.arousal), 0, 100);

  var stageCls = "";
  var stagePill = "";
  var slotSummary = "";
  var cardActionsHtml = "";

  if (c.range === "clinch") {
    if (foe.inClinch) {
      var posCfg = foe.clinchPos ? window.CLINCH_CONFIG.positionRules[foe.clinchPos] : null;
      var posLbl = posCfg ? posCfg.label : "CLOSE";
      var occupied = window.getEnemyOccupiedSlots(c, idx).map(function(k) {
        return c.slots[k] ? c.slots[k].name : k;
      });

      if (foe.clinchStage === "hold") {
        stageCls = " stage-hold";
        stagePill = '<span class="clinch-pos-badge">' + esc(posLbl) + '</span>' +
                    '<span class="enemy-badge badge-hold">HOLD ' + foe.holdTurns + '/' + window.CLINCH_CONFIG.holdTurnsToActive + '</span>';
        slotSummary = occupied.length > 0 ? ('Holding: ' + esc(occupied.join(", "))) : "Closing in";
      } else if (foe.clinchStage === "active") {
        stageCls = " stage-active";
        var actSlot = (foe.activeSlot && c.slots[foe.activeSlot]) ? c.slots[foe.activeSlot] : null;
        var stLabel = (actSlot && actSlot.state === "penetrated") ? "PENETRATED" : "ACTIVE";
        stagePill = '<span class="clinch-pos-badge">' + esc(posLbl) + '</span>' +
                    '<span class="enemy-badge badge-aroused">' + stLabel + '</span>';
        slotSummary = actSlot ? ('Using: <b>' + esc(actSlot.name) + '</b>') : "Active";
      } else {
        stageCls = " stage-assist";
        stagePill = '<span class="clinch-pos-badge">' + esc(posLbl) + '</span>' +
                    '<span class="enemy-badge badge-guarded">ASSIST</span>';
        slotSummary = occupied.length > 0 ? ('Pinning: ' + esc(occupied.join(", "))) : "Flanking";
      }

      var cardActs = window.getEnemyCardActions(c, idx, lewdTier, canAct);
      if (cardActs.length > 0) {
        cardActionsHtml = '<div class="clinch-card-actions">';
        cardActs.forEach(function(a) {
          cardActionsHtml += '<button type="button" class="c-inline-btn ' + a.cls + '"' +
            (a.disabled ? ' disabled' : '') +
            ' data-clinch-card-act="' + esc(a.act) + '"' +
            ' data-enemy-idx="' + idx + '"' +
            ' data-slot-key="' + esc(foe.activeSlot || "") + '">' +
            esc(a.label) + '</button>';
        });
        cardActionsHtml += '</div>';
      }
    } else {
      stageCls = " stage-outside";
      stagePill = '<span class="clinch-pos-badge badge-muted">OUTSIDE</span>' +
                  '<span class="enemy-badge badge-' + status.key + '">' + esc(status.label) + '</span>';
    }
  } else {
    stagePill = '<span class="enemy-badge badge-' + status.key + '">' + esc(status.label) + '</span>';
  }

  var parens = canAnalyze
    ? ('(' + esc((foe.gender || "?").toUpperCase()) + ' · ' + esc((foe.orientation || "bi").toUpperCase()) + ' · 💗 ' + Math.round((foe.attraction || 0) * 100) + '% · ' + esc(foe.trait) + ')')
    : '(???)';

  var targetCls = (isTarget && activeCount > 1) ? " is-targeted" : "";
  var targetMark = (activeCount > 1 && isTarget) ? "🎯 " : "";
  var packTxt = (foe.packSize && foe.packSize > 1) ? (' <span style="color:#ffd54f;">(x' + foe.packSize + ')</span>') : "";
  var descHtml = (c.turn === 1 && isTarget && foe.desc) ? ('<div class="enemy-desc-line">' + esc(foe.desc) + '</div>') : "";
  var slotLineHtml = slotSummary ? ('<div class="clinch-slot-line">' + slotSummary + '</div>') : "";

  return '<div class="enemy-card' + targetCls + stageCls + '" data-enemy-idx="' + idx + '">' +
    '<div class="enemy-card-top">' +
      '<div class="enemy-name-row">' +
        '<span class="enemy-name"><span class="target-marker">' + targetMark + '</span>' + esc(foe.name) + packTxt + '</span>' +
        '<span class="enemy-lv">[Lv.' + foe.level + ']</span>' +
      '</div>' +
      '<div class="enemy-status-row">' + stagePill + '</div>' +
      '<div class="enemy-parens">' + parens + '</div>' +
    '</div>' +
    slotLineHtml +
    '<div class="enemy-bars-grid">' +
      '<div class="enemy-bar-item">' +
        '<div class="enemy-bar-label"><span>HP</span><span>' + Math.round(foe.hp) + '/' + Math.round(foe.maxHp) + '</span></div>' +
        '<div class="enemy-bar-track"><div class="enemy-bar-fill fill-hp" style="width:' + hpPct + '%"></div></div>' +
      '</div>' +
      '<div class="enemy-bar-item">' +
        '<div class="enemy-bar-label"><span>STAMINA</span><span>' + Math.round(foe.guard) + '/' + maxStam + '</span></div>' +
        '<div class="enemy-bar-track"><div class="enemy-bar-fill fill-guard" style="width:' + stamPct + '%"></div></div>' +
      '</div>' +
      '<div class="enemy-bar-item">' +
        '<div class="enemy-bar-label"><span>LUST</span><span>' + lustPct + '%</span></div>' +
        '<div class="enemy-bar-track"><div class="enemy-bar-fill fill-lust" style="width:' + lustPct + '%"></div></div>' +
      '</div>' +
    '</div>' +
    cardActionsHtml +
    descHtml +
  '</div>';
}

function renderPhase1Html(sv, c, lewdTier) {
  var tab = c.phase1Tab || "combat";
  var hasClothesToFlash = sv.clothes && (sv.clothes.upper === "dressed" || sv.clothes.lower === "dressed" || sv.clothes.under === "dressed");

  var combatBtns =
    '<button type="button" data-combat-cmd="heavy_strike">⚔️ Heavy Strike</button>' +
    '<button type="button" data-combat-cmd="feint_jab">🗡️ Feint (-Stamina)</button>' +
    (sv.mana >= 15
      ? '<button type="button" data-combat-cmd="arcane_bolt">🔮 Arcane Bolt (15 Will)</button>'
      : '<button type="button" disabled>🔮 Bolt (15 Will)</button>') +
    ((window.hasSkill("mnd_t2_blood") && sv.health > 12)
      ? '<button type="button" data-combat-cmd="blood_lash">💉 Blood Lash (-10 HP)</button>' : "") +
    ((window.hasSkill("sol_t2_smite") && sv.mana >= 15)
      ? '<button type="button" data-combat-cmd="dawn_smite">☀️ Dawn Smite (15 Will)</button>' : "");

  var seduceBtns =
    (hasClothesToFlash ? '<button type="button" data-combat-cmd="flash_clothes">👁️ Flash Skin</button>' : "") +
    (lewdTier >= 1
      ? '<button type="button" data-combat-cmd="sultry_taunt">💋 Sultry Taunt</button>'
      : '<button type="button" disabled>Taunt (Lewd 15%)</button>') +
    (sv.mana >= 20
      ? '<button type="button" data-combat-cmd="charm_mist">🌫️ Charm Mist (20 Will)</button>'
      : '<button type="button" disabled>🌫️ Mist (20 Will)</button>');

  var controlBtns =
    '<button type="button" data-combat-cmd="evade">🛡️ Guard &amp; Recover (+Stam)</button>' +
    (sv.mana >= 12
      ? '<button type="button" data-combat-cmd="calm_mind">🧘 Calm Mind (-Arousal, 12 Will)</button>'
      : '<button type="button" disabled>🧘 Calm Mind (12 Will)</button>') +
    '<button type="button" data-combat-cmd="invite_clinch">⛓️ Invite Clinch (Phase 2)</button>' +
    '<button type="button" data-combat-cmd="flee">🏃 Disengage / Flee</button>';

  return '<div class="combat-panel">' +
    '<div class="kp-tabs">' +
      '<button type="button" class="kp-tab-btn' + (tab === "combat" ? " active-combat" : "") + '" data-p1-tab="combat">⚔️ Combat / Magic</button>' +
      '<button type="button" class="kp-tab-btn' + (tab === "seduce" ? " active-seduce" : "") + '" data-p1-tab="seduce">💋 Seduce / Charm</button>' +
      '<button type="button" class="kp-tab-btn' + (tab === "control" ? " active-control" : "") + '" data-p1-tab="control">🛡️ Guard / Control</button>' +
    '</div>' +
    '<div class="kp-tab-panel' + (tab !== "combat" ? " is-hidden" : "") + '" data-p1-panel="combat"><div class="combat-btn-grid">' + combatBtns + '</div></div>' +
    '<div class="kp-tab-panel' + (tab !== "seduce" ? " is-hidden" : "") + '" data-p1-panel="seduce"><div class="combat-btn-grid">' + seduceBtns + '</div></div>' +
    '<div class="kp-tab-panel' + (tab !== "control" ? " is-hidden" : "") + '" data-p1-panel="control"><div class="combat-btn-grid">' + controlBtns + '</div></div>' +
  '</div>';
}

function renderPhase2Html(sv, c, lewdTier) {
  var esc = window.escCombatHtml;
  var mouthBlocked = window.isMouthBlocked(c);
  var tab = (mouthBlocked && c.phase2Tab === "talk") ? "actions" : (c.phase2Tab || "actions");
  c.phase2Tab = tab;

  var escItem = window.getClinchEscapeItem();
  var freeSlots = window.getActiveBodySlots(c)
    .filter(function(s) { return s.grabbedBy === null; })
    .map(function(s) { return s.name; });

  var reqHtml = c.requestedDirective
    ? ('<span class="clinch-directive-pill">Requested: ' + esc(c.requestedDirective.label) + '</span>')
    : "";

  var actionBtns =
    '<button type="button" class="c-bottom-red" data-combat-cmd="break_clinch"' + (sv.stamina <= 0 ? ' disabled' : '') + '>💨 Break Free (-8 Stam)</button>' +
    '<button type="button" class="c-bottom-blue" data-combat-cmd="escape_magic"' + (sv.mana < 20 ? ' disabled' : '') + '>🔮 Escape Magic (20 Will)</button>' +
    (escItem
      ? '<button type="button" class="c-bottom-gold" data-combat-cmd="escape_item">🎒 ' + esc(escItem.name) + ' (x' + escItem.qty + ')</button>'
      : '<button type="button" disabled>🎒 No Escape Item</button>') +
    '<button type="button" data-combat-cmd="wait_clinch">⏳ Do Nothing (+Stamina)</button>';

  var talkBtns = "";
  window.CLINCH_TALK_OPTIONS.forEach(function(opt) {
    if (lewdTier < opt.minLewd) return;
    talkBtns += '<button type="button" class="c-bottom-talk" data-talk-id="' + esc(opt.id) + '" title="' + esc(opt.hint) + '">💬 ' + esc(opt.label) + '</button>';
  });
  if (c.inTown) {
    talkBtns += '<button type="button" class="c-bottom-gold" data-talk-id="scream_help">🗣️ Scream for Watch (' + Math.round(c.screamProgress || 0) + '%)</button>';
  }

  return '<div class="combat-panel">' +
    '<div class="clinch-meta-bar">' +
      '<span class="clinch-free-line">Free: ' + (freeSlots.length > 0 ? esc(freeSlots.join(" · ")) : "None") + '</span>' +
      reqHtml +
    '</div>' +
    '<div class="kp-tabs kp-tabs-2">' +
      '<button type="button" class="kp-tab-btn' + (tab === "actions" ? " active-control" : "") + '" data-p2-tab="actions">🛡️ Actions</button>' +
      '<button type="button" class="kp-tab-btn' + (tab === "talk" ? " active-talk" : "") + '" data-p2-tab="talk"' + (mouthBlocked ? ' disabled' : '') + '>' +
        (mouthBlocked ? '🔇 Talk (Mouth Blocked)' : '💬 Talk') +
      '</button>' +
    '</div>' +
    '<div class="kp-tab-panel' + (tab !== "actions" ? " is-hidden" : "") + '" data-p2-panel="actions"><div class="combat-btn-grid">' + actionBtns + '</div></div>' +
    '<div class="kp-tab-panel' + (tab !== "talk" ? " is-hidden" : "") + '" data-p2-panel="talk"><div class="combat-btn-grid">' + talkBtns + '</div></div>' +
  '</div>';
}

function renderOutcomeHtml(c) {
  var esc = window.escCombatHtml;
  if (c.outcome === "death") {
    return '<div class="outcome-box outcome-death">' +
      '<b style="color:#ef5350; font-size:1.1em;">💀 YOU HAVE DIED</b><br>' + esc(c.outcomeText) +
      '</div><button type="button" class="outcome-btn" data-combat-exit="restart">Restart Journey</button>';
  }
  if (c.outcome === "enslaved") {
    return '<div class="outcome-box outcome-enslaved">' +
      '<b style="color:#ce93d8; font-size:1.05em;">⛓️ CAPTURED &amp; ENSLAVED</b><br>' + esc(c.outcomeText) +
      '</div><button type="button" class="outcome-btn" data-combat-exit="return">Accept Your Fate &amp; Continue</button>';
  }
  if (c.outcome === "defeat_robbed" || c.outcome === "corrupted_defeat") {
    return '<div class="outcome-box outcome-defeat">' +
      '<b style="color:#ffb74d; font-size:1.05em;">⚠️ OVERWHELMED &amp; DEFEATED</b><br>' + esc(c.outcomeText) +
      '</div><button type="button" class="outcome-btn" data-combat-exit="return">Drag Yourself Up</button>';
  }
  return '<div class="outcome-box outcome-win">' +
    '<b style="color:#81c784;">✔ Encounter Concluded:</b> ' + esc(c.outcomeText) +
    '</div><button type="button" class="outcome-btn" data-combat-exit="return">Continue</button>';
}

window.renderCombatUI = function() {
  var root = document.getElementById("combat-root");
  if (!root) return;

  var sv = getSCState().variables;
  var c = sv.combat;
  if (!c) {
    getSCEngine().play("Town_Square");
    return;
  }

  window.ensureClinchState(c);
  window.syncCombatTarget(c);
  window.syncCombatLockClass();

  var esc = window.escCombatHtml;
  var enemies = c.enemies || [c.enemy];
  var canAnalyze = window.canAnalyzeEnemy();
  var lewdTier = window.getLewdActionTier();
  var canAct = (sv.stamina > 0 && sv.mana > 0);
  var threatPct = Math.round(sv.regionThreat ? (sv.regionThreat[c.zone] || 0) : 0);

  var activeCount = 0;
  enemies.forEach(function(foe) {
    if (!window.isEnemyDefeated(foe)) activeCount += 1;
  });

  var activeCardsHtml = "";
  var fallenHtml = "";
  enemies.forEach(function(foe, idx) {
    if (!window.isEnemyDefeated(foe)) {
      activeCardsHtml += renderEnemyCardHtml(c, foe, idx, activeCount, canAnalyze, lewdTier, canAct);
    } else if (foe.lustStunned) {
      fallenHtml += '<div class="fallen-lust-line">💦 <b>' + esc(foe.name) + '</b> — <i>Lust-Stunned &amp; Incapacitated (100% Lust)</i></div>';
    }
  });

  var phaseBadge = (c.range === "distant")
    ? '<span style="color:#66bb6a; font-weight:bold;">PHASE 1: STANCE</span>'
    : '<span style="color:#f48fb1; font-weight:bold;">PHASE 2: CLINCH</span>';

  var logHtml = (c.log || []).map(function(line) {
    return '<div class="log-line">• ' + esc(line) + '</div>';
  }).join("");

  var bottomHtml = "";
  if (c.outcome) {
    bottomHtml = renderOutcomeHtml(c);
  } else {
    if (c.turn === 1 && c.canQuickDispatch) {
      var qdCost = ((sv.physique && sv.physique.grit >= 6) ? 4 : 8);
      bottomHtml += '<div class="quick-dispatch-bar">' +
        '<span><b>⚡ Outmatched Foe</b></span>' +
        '<button type="button" data-combat-cmd="quick_dispatch" data-time-cost="5">Quick Dispatch (-' + qdCost + ' Stam)</button>' +
      '</div>';
    }

    if (c.stunned > 0) {
      bottomHtml += '<div class="stun-banner"><i>Climax tremors leave you defenseless this turn!</i></div>' +
        '<button type="button" class="outcome-btn" data-combat-cmd="stunned">▶ Continue</button>';
    } else if (c.range === "distant") {
      bottomHtml += renderPhase1Html(sv, c, lewdTier);
    } else {
      bottomHtml += renderPhase2Html(sv, c, lewdTier);
    }
  }

  root.innerHTML =
    '<div id="combat-enemy-zone" class="enemy-list' + (c.range === "clinch" ? ' is-clinch-mode' : '') + '">' +
      activeCardsHtml +
    '</div>' +
    fallenHtml +
    '<div class="combat-panel player-vitals-bar">' +
      '<div class="vitals-top">' +
        '<div>' +
          '<b>YOU:</b> ' +
          '<span style="color:#ef5350;">HP ' + Math.round(sv.health) + '/' + Math.round(sv.maxHealth) + '</span> · ' +
          '<span style="color:#66bb6a;">Stamina ' + Math.round(sv.stamina) + '/' + Math.round(sv.maxStamina) + '</span>' +
          (sv.stamina <= 0 ? '<span style="color:#ff7043; font-weight:bold;"> [EXHAUSTED]</span>' : '') + ' · ' +
          '<span style="color:#42a5f5;">Will ' + Math.round(sv.mana) + '/' + Math.round(sv.maxMana) + '</span>' +
          (sv.mana <= 0 ? '<span style="color:#ce93d8; font-weight:bold;"> [MIND BROKEN]</span>' : '') +
        '</div>' +
        '<div style="color:#90a4ae;">⚠️ Threat ' + threatPct + '%</div>' +
      '</div>' +
      '<div class="vitals-sub">' +
        phaseBadge + ' &nbsp;|&nbsp; ' +
        'Arousal: <b style="color:#f06292;">' + Math.round(sv.arousal) + '%</b> · ' +
        'Pain: <b style="color:#ff7043;">' + Math.round(sv.pain) + '%</b> · ' +
        'Lewd: <b style="color:#ce93d8;">' + Math.round(sv.lewdness) + '%</b> &nbsp;|&nbsp; ' +
        '<b>Clothes:</b> ' +
        'Top: <span style="color:#ce93d8;">' + esc(sv.clothes.upper) + '</span> · ' +
        'Bottom: <span style="color:#ce93d8;">' + esc(sv.clothes.lower) + '</span> · ' +
        'Under: <span style="color:#ce93d8;">' + esc(sv.clothes.under) + '</span>' +
      '</div>' +
    '</div>' +
    '<div class="combat-log">' + logHtml + '</div>' +
    bottomHtml;
};

/* =========================================================================
   DELEGATED EVENT LISTENERS (NO INLINE ONCLICK, NO RELOADS)
   ========================================================================= */
$(document)
  .off("click.twCombat")
  .on("click.twCombat", "#combat-root [data-p1-tab]", function(e) {
    e.preventDefault();
    window.selectPhase1Tab(this.getAttribute("data-p1-tab"));
  })
  .on("click.twCombat", "#combat-root [data-p2-tab]", function(e) {
    e.preventDefault();
    if (this.disabled) return;
    window.selectPhase2Tab(this.getAttribute("data-p2-tab"));
  })
  .on("click.twCombat", "#combat-root [data-clinch-card-act]", function(e) {
    e.preventDefault();
    e.stopPropagation();
    if (this.disabled) return;
    var actId = this.getAttribute("data-clinch-card-act");
    var enemyIdx = parseInt(this.getAttribute("data-enemy-idx"), 10);
    var slotKey = this.getAttribute("data-slot-key");
    window.executeCombatAction("clinch_card_action", { enemyIndex: enemyIdx, slotKey: slotKey, actId: actId }, 1);
  })
  .on("click.twCombat", "#combat-root [data-talk-id]", function(e) {
    e.preventDefault();
    if (this.disabled) return;
    window.executeCombatAction("clinch_talk", this.getAttribute("data-talk-id"), 1);
  })
  .on("click.twCombat", "#combat-root [data-combat-cmd]", function(e) {
    e.preventDefault();
    if (this.disabled) return;
    var cmd = this.getAttribute("data-combat-cmd");
    var tCost = this.hasAttribute("data-time-cost") ? parseInt(this.getAttribute("data-time-cost"), 10) : 1;
    window.executeCombatAction(cmd, null, tCost);
  })
  .on("click.twCombat", "#combat-root [data-combat-exit]", function(e) {
    e.preventDefault();
    var mode = this.getAttribute("data-combat-exit");
    if (mode === "restart") {
      getSCEngine().restart();
      return;
    }
    var c = getSCState().variables.combat;
    var ret = (c && c.returnPassage) ? c.returnPassage : "Town_Square";
    window.endEncounter();
    getSCEngine().play(ret);
  })
  .on("click.twCombat", "#combat-enemy-zone .enemy-card[data-enemy-idx]", function(e) {
    if (e.target && e.target.closest("button")) return;
    var idx = parseInt(this.getAttribute("data-enemy-idx"), 10);
    window.selectCombatTarget(idx);
  });

$(document)
  .off(":passagedisplay.twCombat")
  .on(":passagedisplay.twCombat", function() {
    window.syncCombatLockClass();
  });
