/* =========================================================================
   BRANCH SKILL TREE ENGINE (Physique & Mind Sub-branches)
   ========================================================================= */

window.getBranchRank = function(bKey) {
  var sv = State.variables;
  var info = window.BranchDB[bKey];
  if (!info) return 1;
  var pillarObj = sv[info.pillar];
  return (pillarObj && typeof pillarObj[bKey] === "number") ? pillarObj[bKey] : 1;
};

window.getSkillsInBranch = function(bKey) {
  var list = [];
  for (var id in window.SkillDB) {
    if (Object.prototype.hasOwnProperty.call(window.SkillDB, id)) {
      if (window.SkillDB[id].branch === bKey) {
        list.push(window.SkillDB[id]);
      }
    }
  }
  return list;
};

window.getFirstSkillInBranch = function(bKey) {
  var list = window.getSkillsInBranch(bKey);
  return list.length > 0 ? list[0] : null;
};

window.getFirstSkillInDiscipline = window.getFirstSkillInBranch;

window.getStatByPath = function(path) {
  if (!path) return 0;
  var sv = State.variables;
  if (path === "corruption.corruptionLevel") return sv.corruption || 0;
  var parts = path.split(".");
  var cur = sv.stats;
  for (var i = 0; i < parts.length; i++) {
    if (!cur || typeof cur !== "object") return 0;
    cur = cur[parts[i]];
  }
  return typeof cur === "number" ? cur : 0;
};

window.isSkillUnlocked = function(sId) {
  var sv = State.variables;
  return Array.isArray(sv.unlockedSkills) && sv.unlockedSkills.indexOf(sId) !== -1;
};

window.canUnlockSkill = function(sId) {
  var sk = window.SkillDB[sId];
  if (!sk || window.isSkillUnlocked(sId)) return false;

  if (sk.secretParasite && (State.variables.parasites || 0) < 100 && !window.isSkillUnlocked(sk.parent)) {
    return false;
  }

  if (sk.parent && !window.isSkillUnlocked(sk.parent)) return false;
  if (window.getBranchRank(sk.branch) < (sk.reqRank || 1)) return false;
  if (window.getStatByPath(sk.statPath) < (sk.reqCount || 0)) return false;

  return true;
};

window.unlockSkill = function(sId) {
  if (!window.canUnlockSkill(sId)) return false;
  var sv = State.variables;
  if (!Array.isArray(sv.unlockedSkills)) sv.unlockedSkills = [];
  sv.unlockedSkills.push(sId);
  if (typeof window.syncCoreStats === "function") window.syncCoreStats();
  return true;
};

/* Sum passive bonuses from all awakened skills */
window.getSkillStatBonus = function(statKey) {
  var sv = State.variables;
  if (!Array.isArray(sv.unlockedSkills)) return 0;
  var total = 0;
  for (var i = 0; i < sv.unlockedSkills.length; i++) {
    var sk = window.SkillDB[sv.unlockedSkills[i]];
    if (sk && sk.stats && typeof sk.stats[statKey] === "number") {
      total += sk.stats[statKey];
    }
  }
  return total;
};
