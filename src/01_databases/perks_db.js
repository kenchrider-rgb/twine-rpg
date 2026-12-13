window.PerkDB = {
  "iron_muscle": {
    name: "Iron Muscle",
    desc: "+2 to Might.",
    icon: "🏋️",
    stats: { might: 2 },
    check: function() { return State.variables.stats.combat.hitsTaken >= 5; }
  },
  "iron_skin": {
    name: "Iron Skin",
    desc: "-5 Physical damage taken.",
    icon: "🛡️",
    stats: { damageReduce: 5 },
    check: function() { return State.variables.stats.combat.hitsTaken >= 10; }
  },
  "efficient_metabolism": {
    name: "Efficient Metabolism",
    desc: "-50% Energy drain per action.",
    icon: "🍖",
    stats: { energyDrainMult: 0.5 },
    check: function() { return State.variables.stats.survival.exhaustionCount >= 2; }
  },
  "frugal_trader": {
    name: "Frugal Trader",
    desc: "-20% Price discount at all market stalls.",
    icon: "🪙",
    stats: { priceMult: 0.8 },
    check: function() { return State.variables.stats.social.itemsBought >= 3; }
  },
  "carnal_intuition": {
    name: "Carnal Intuition",
    desc: "Read an opponent's gender, orientation, attraction, and combat weakness in battle.",
    icon: "👁️",
    stats: { influence: 1 },
    check: function() {
      var sv = State.variables;
      var sedUsed = (sv.stats && sv.stats.adult) ? (sv.stats.adult.seductionsUsed || 0) : 0;
      var inf = (sv.mind && sv.mind.influence) ? sv.mind.influence : 1;
      return sedUsed >= 3 || inf >= 4;
    }
  },
  "abyssal_taint": {
    name: "Abyssal Taint",
    desc: "Dark power sharpens your Will (+2 Will), but mortals recoil (-2 Influence) and Light Altars reject you.",
    icon: "🩸",
    stats: { will: 2, influence: -2 },
    check: function() { return State.variables.stats.corruption.corruptionLevel >= 10; }
  }
};