/* =========================================================================
   1. ANATOMY & GENDER HELPER
   ========================================================================= */
window.applyGenderAnatomy = function(gender) {
  var sv = State.variables;
  if (gender === "Female") {
    sv.body = { penis: false, vagina: true, breasts: "medium", anus: true };
  } else if (gender === "Male") {
    sv.body = { penis: true, vagina: false, breasts: "flat", anus: true };
  } else {
    sv.body = { penis: true, vagina: true, breasts: "small", anus: true };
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
