/* =========================================================================
   1. ANATOMY, 8-SLOT BODY SYNC & FUTANARI TRANSFORMATION HELPER
   ========================================================================= */
window.ensureBodyParts = function() {
  var sv = State.variables;
  if (!sv.body) {
    sv.body = { penis: false, vagina: true, breasts: "medium", anus: true };
  }
  var defaults = {
    left_arm:  { name: "Left Arm",  hp: 100, maxHp: 100, status: "ok", enabled: true },
    right_arm: { name: "Right Arm", hp: 100, maxHp: 100, status: "ok", enabled: true },
    legs:      { name: "Legs",      hp: 100, maxHp: 100, status: "ok", enabled: true },
    chest:     { name: "Chest",     hp: 100, maxHp: 100, status: "ok", enabled: true },
    mouth:     { name: "Mouth",     hp: 100, maxHp: 100, status: "ok", enabled: true },
    penis:     { name: "Penis",     hp: 100, maxHp: 100, status: "ok", enabled: !!sv.body.penis },
    vagina:    { name: "Vagina",    hp: 100, maxHp: 100, status: "ok", enabled: !!sv.body.vagina },
    anus:      { name: "Anus",      hp: 100, maxHp: 100, status: "ok", enabled: true }
  };

  if (!sv.body.parts) {
    sv.body.parts = defaults;
  } else {
    Object.keys(defaults).forEach(function(k) {
      if (!sv.body.parts[k]) {
        sv.body.parts[k] = defaults[k];
      }
    });
  }

  sv.body.parts.penis.enabled = !!sv.body.penis && sv.body.parts.penis.status !== "severed";
  sv.body.parts.vagina.enabled = !!sv.body.vagina && sv.body.parts.vagina.status !== "severed";
  return sv.body.parts;
};

/* Автоматично визначає ярлик $gender виключно на основі поточної анатомії $body */
window.syncGenderFromBody = function() {
  var sv = State.variables;
  if (!sv.body) {
    sv.body = { penis: false, vagina: true, breasts: "medium", anus: true };
  }
  var hasPenis = !!sv.body.penis;
  var hasVagina = !!sv.body.vagina;
  var hasBreasts = Boolean(sv.body.breasts && sv.body.breasts !== "flat" && sv.body.breasts !== "none");

  if (hasPenis && hasVagina) {
    sv.gender = "Futanari";
  } else if (hasVagina || (!hasPenis && hasBreasts)) {
    sv.gender = "Female";
  } else if (hasPenis) {
    sv.gender = "Male";
  } else {
    sv.gender = "Androgynous";
  }

  window.ensureBodyParts();
  return sv.gender;
};

/* Пресети для Debug_Console */
window.applyGenderAnatomy = function(gender) {
  var sv = State.variables;
  if (!sv.body) {
    sv.body = { penis: false, vagina: true, breasts: "medium", anus: true };
  }
  if (gender === "Female") {
    sv.body.penis = false;
    sv.body.vagina = true;
    sv.body.breasts = "medium";
    sv.body.anus = true;
  } else if (gender === "Male") {
    sv.body.penis = true;
    sv.body.vagina = false;
    sv.body.breasts = "flat";
    sv.body.anus = true;
  } else {
    sv.body.penis = true;
    sv.body.vagina = true;
    if (!sv.body.breasts || sv.body.breasts === "flat") {
      sv.body.breasts = "medium";
    }
    sv.body.anus = true;
  }
  window.syncGenderFromBody();
};

/* Викликається при прокляттях, зіллях або мутаціях у дарк-фентезі */
window.triggerFutanariTransform = function(breastSize) {
  var sv = State.variables;
  if (!sv.body) {
    sv.body = { penis: true, vagina: true, breasts: "medium", anus: true };
  }
  sv.body.penis = true;
  sv.body.vagina = true;
  sv.body.breasts = breastSize || "medium";
  sv.body.anus = true;
  if (sv.stats && sv.stats.corruption) {
    sv.stats.corruption.mutationsGained = (sv.stats.corruption.mutationsGained || 0) + 1;
  }
  window.syncGenderFromBody();
};

/* =========================================================================
   2. BRANCH SKILL TREE NAVIGATION (Opens only when a sub-branch is clicked)
   ========================================================================= */
window.openBranchTree = function(bKey) {
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var scEngine = (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
  var sv = scState.variables;

  if (sv.activeBranchTree === bKey) {
    sv.activeBranchTree = null;
    sv.selectedSkill = null;
  } else {
    sv.activeBranchTree = bKey;
    var firstSkill = window.getFirstSkillInBranch ? window.getFirstSkillInBranch(bKey) : null;
    sv.selectedSkill = firstSkill ? firstSkill.id : null;
  }
  scEngine.play("Disciplines");
};

window.closeBranchTree = function() {
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var scEngine = (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
  scState.variables.activeBranchTree = null;
  scState.variables.selectedSkill = null;
  scEngine.play("Disciplines");
};

/* Backward alias */
window.selectDisciplineTab = window.openBranchTree;

window.selectSkillNode = function(sId) {
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var scEngine = (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
  scState.variables.selectedSkill = sId;
  scEngine.play("Disciplines");
};
