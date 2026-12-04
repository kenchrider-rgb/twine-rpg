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
   UI NAVIGATION HELPERS (Global scope safe for HTML onclick attributes)
   ========================================================================= */
window.selectDisciplineTab = function(dKey) {
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var scEngine = (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
  scState.variables.activeDiscTab = dKey;
  scState.variables.selectedSkill = window.getFirstSkillInDiscipline(dKey).id;
  scEngine.play("Disciplines");
};

window.selectSkillNode = function(sId) {
  var scState = (typeof State !== "undefined") ? State : SugarCube.State;
  var scEngine = (typeof Engine !== "undefined") ? Engine : SugarCube.Engine;
  scState.variables.selectedSkill = sId;
  scEngine.play("Disciplines");
};
