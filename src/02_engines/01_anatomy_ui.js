/* =========================================================================
   1. ANATOMY & FUTANARI EVOLUTION HELPER
   ========================================================================= */
window.applyGenderAnatomy = function(mode) {
  var sv = State.variables;
  if (mode === "Futanari" || (sv.body && sv.body.futanariStage > 0)) {
    sv.gender = "Futanari";
    sv.body = {
      vagina: true,
      breasts: (sv.body && sv.body.breasts) ? sv.body.breasts : "medium",
      anus: true,
      penis: true,
      futanariStage: Math.max(1, (sv.body && sv.body.futanariStage) ? sv.body.futanariStage : 1)
    };
  } else {
    sv.gender = "Female";
    sv.body = {
      vagina: true,
      breasts: (sv.body && sv.body.breasts) ? sv.body.breasts : "medium",
      anus: true,
      penis: false,
      futanariStage: 0
    };
  }
};

window.applyFutanariStage = function(stage) {
  var sv = State.variables;
  if (!sv.body) window.applyGenderAnatomy("Female");
  var st = Math.max(0, Math.floor(stage || 0));
  sv.body.futanariStage = st;
  if (st >= 1) {
    sv.gender = "Futanari";
    sv.body.penis = true;
  } else {
    sv.gender = "Female";
    sv.body.penis = false;
  }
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
