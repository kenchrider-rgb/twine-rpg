window.BranchDB = {
  might: {
    id: "might", pillar: "physique",
    name: "Might & Steel", shortName: "Might",
    icon: "⚔️", color: "#ef5350", maxTier: 2,
    desc: "Brutal melee offense, physical dominance, and hardened combat conditioning.",
    branches: ["Vanguard", "Iron Frame", "Endurance"]
  },
  grace: {
    id: "grace", pillar: "physique",
    name: "Grace & Wilds", shortName: "Grace",
    icon: "🌿", color: "#66bb6a", maxTier: 2,
    desc: "Reflexes, evasion, stealth, scavenging alleys, and foraging wild herbs.",
    branches: ["Scavenger", "Herbalist", "Stalker"]
  },
  grit: {
    id: "grit", pillar: "physique",
    name: "Grit & Mutation", shortName: "Grit",
    icon: "🧬", color: "#ffee58", maxTier: 2,
    desc: "Pain tolerance, biological resilience, sacred resolve, and symbiotic mutations.",
    branches: ["Light (Resolve)", "Abyss (Blood)", "Flesh (Symbiosis)"]
  },
  influence: {
    id: "influence", pillar: "mind",
    name: "Influence & Desire", shortName: "Influence",
    icon: "🔥", color: "#f06292", maxTier: 3,
    desc: "Sensual mastery, shamelessness, seduction, and turning desire into a weapon.",
    branches: ["Exhibitionism", "Seduction", "Submission"]
  },
  craft: {
    id: "craft", pillar: "mind",
    name: "Craft & Alchemy", shortName: "Craft",
    icon: "⚗️", color: "#4dd0e1", maxTier: 2,
    desc: "Brewing healing tonics and antidotes, building traps, and forging gear.",
    branches: ["Alchemy", "Trapsmith", "Tinker"]
  },
  will: {
    id: "will", pillar: "mind",
    name: "Will & Arcane", shortName: "Will",
    icon: "🔮", color: "#ab47bc", maxTier: 2,
    desc: "Offensive spellcraft, glamour magic, mental focus, and mercantile guile.",
    branches: ["Spellcraft", "Glamour", "Guile"]
  }
};

/* Backward alias so older references don't crash */
window.DisciplineDB = window.BranchDB;

window.SkillDB = {
  /* --- 1. MIGHT (Physique: 3 Columns x 2 Tiers = 6 Skills) --- */
  "bdy_t1_atk": {
    id: "bdy_t1_atk", branch: "might", tier: 1, col: 0, parent: null,
    name: "Crushing Blows", icon: "🗡️", typeLabel: "PASSIVE",
    desc: "Increases physical melee damage and Guard break by +4 (+2 Might).",
    reqRank: 1, statPath: "combat.attacksMade", reqCount: 5, reqLabel: "Attacks made",
    stats: { might: 2 }
  },
  "bdy_t1_def": {
    id: "bdy_t1_def", branch: "might", tier: 1, col: 1, parent: null,
    name: "Calloused Hide", icon: "🛡️", typeLabel: "PASSIVE",
    desc: "Reduces incoming physical damage by 3 and lowers pain gained from strikes.",
    reqRank: 1, statPath: "combat.hitsTaken", reqCount: 3, reqLabel: "Hits endured",
    stats: { damageReduce: 3 }
  },
  "bdy_t1_med": {
    id: "bdy_t1_med", branch: "might", tier: 1, col: 2, parent: null,
    name: "Battle Hardened", icon: "🩹", typeLabel: "PASSIVE",
    desc: "Wound treatment and recovery are more effective (+1 Might).",
    reqRank: 1, statPath: "survival.injuriesTreated", reqCount: 1, reqLabel: "Injuries treated",
    stats: { might: 1 }
  },
  "bdy_t2_war": {
    id: "bdy_t2_war", branch: "might", tier: 2, col: 0, parent: "bdy_t1_atk",
    name: "Relentless Cleave", icon: "🪓", typeLabel: "PASSIVE",
    desc: "Victories harden your body: +3 Might and +25% critical strike chance.",
    reqRank: 2, statPath: "combat.combatsWon", reqCount: 2, reqLabel: "Combats won",
    stats: { might: 3 }
  },
  "bdy_t2_iron": {
    id: "bdy_t2_iron", branch: "might", tier: 2, col: 1, parent: "bdy_t1_def",
    name: "Unbreakable Frame", icon: "🏰", typeLabel: "PASSIVE",
    desc: "Reduces physical damage by an additional 4.",
    reqRank: 2, statPath: "combat.hitsTaken", reqCount: 8, reqLabel: "Hits endured",
    stats: { damageReduce: 4 }
  },
  "bdy_t2_titan": {
    id: "bdy_t2_titan", branch: "might", tier: 2, col: 2, parent: "bdy_t1_med",
    name: "Iron Vitality", icon: "❤️", typeLabel: "PASSIVE",
    desc: "+2 Might and +2 Grace from sheer physical conditioning.",
    reqRank: 2, statPath: "survival.injuriesTreated", reqCount: 3, reqLabel: "Injuries treated",
    stats: { might: 2, grace: 2 }
  },

  /* --- 2. GRACE (Physique: 3 Columns x 2 Tiers = 6 Skills) --- */
  "srv_t1_scav": {
    id: "srv_t1_scav", branch: "grace", tier: 1, col: 0, parent: null,
    name: "Trash Hound", icon: "🗑️", typeLabel: "PASSIVE",
    desc: "Significantly increases chance of finding coins, scrap metal, and empty glass vials when rummaging alleys (+1 Grace).",
    reqRank: 1, statPath: "survival.spotsScavenged", reqCount: 1, reqLabel: "Spots scavenged",
    stats: { grace: 1 }
  },
  "srv_t1_herb": {
    id: "srv_t1_herb", branch: "grace", tier: 1, col: 1, parent: null,
    name: "Wild Botanist", icon: "🌿", typeLabel: "PASSIVE",
    desc: "+1 herb gathered per forage and unlocks a second daily deep-thicket herb search (+1 Craft).",
    reqRank: 1, statPath: "survival.herbsGathered", reqCount: 1, reqLabel: "Herbs gathered",
    stats: { craft: 1 }
  },
  "srv_t1_evd": {
    id: "srv_t1_evd", branch: "grace", tier: 1, col: 2, parent: null,
    name: "Slippery Eel", icon: "💨", typeLabel: "PASSIVE",
    desc: "+2 Grace; greatly improves chance to escape grapples and evade enemy lunges.",
    reqRank: 1, statPath: "combat.dodges", reqCount: 1, reqLabel: "Successful dodges",
    stats: { grace: 2 }
  },
  "srv_t2_yield": {
    id: "srv_t2_yield", branch: "grace", tier: 2, col: 0, parent: "srv_t1_scav",
    name: "Master Forager", icon: "🎒", typeLabel: "PASSIVE",
    desc: "+1 bonus item to ALL scavenging and herbal foraging hauls across every location (+2 Grace).",
    reqRank: 2, statPath: "survival.spotsScavenged", reqCount: 4, reqLabel: "Spots scavenged",
    stats: { grace: 2 }
  },
  "srv_t2_endur": {
    id: "srv_t2_endur", branch: "grace", tier: 2, col: 1, parent: "srv_t1_herb",
    name: "Wasteland Endurance", icon: "🌲", typeLabel: "PASSIVE",
    desc: "Reduces stamina drain in combat by 25% (+1 Grit).",
    reqRank: 2, statPath: "survival.herbsGathered", reqCount: 5, reqLabel: "Herbs gathered",
    stats: { grit: 1, energyDrainMult: 0.75 }
  },
  "srv_t2_vanish": {
    id: "srv_t2_vanish", branch: "grace", tier: 2, col: 2, parent: "srv_t1_evd",
    name: "Shadow Step", icon: "🌑", typeLabel: "PASSIVE",
    desc: "+3 Grace; fleeing during the Stance phase almost always succeeds.",
    reqRank: 2, statPath: "combat.dodges", reqCount: 4, reqLabel: "Successful dodges",
    stats: { grace: 3 }
  },

  /* --- 3. GRIT (Physique: Light / Abyss / Secret Flesh Parasite = 6 Skills) --- */
  "sol_t1_will": {
    id: "sol_t1_will", branch: "grit", tier: 1, col: 0, parent: null,
    name: "Dawn's Resolve", icon: "☀️", typeLabel: "PASSIVE (LIGHT)",
    desc: "Reduces arousal gained from enemy groping by 25% and grants +1 Grit.",
    reqRank: 1, statPath: "faith.prayersOffered", reqCount: 1, reqLabel: "Prayers offered",
    stats: { grit: 1 }
  },
  "sol_t1_abyss": {
    id: "sol_t1_abyss", branch: "grit", tier: 1, col: 1, parent: null,
    name: "Mark of the Abyss", icon: "😈", typeLabel: "PASSIVE (ABYSS)",
    desc: "Embracing dark blood rites grants +2 Will and +1 Might.",
    reqRank: 1, statPath: "corruption.corruptionLevel", reqCount: 5, reqLabel: "Corruption level",
    stats: { will: 2, might: 1 }
  },
  "sol_t1_flesh": {
    id: "sol_t1_flesh", branch: "grit", tier: 1, col: 2, parent: null, secretParasite: true,
    name: "Symbiotic Host", icon: "🦠", typeLabel: "SECRET (FLESH)",
    desc: "[Unlocked at 100% Parasite Load] Hive-parasites merge with your nerves: +2 Might, +2 Grace, +2 Grit.",
    reqRank: 1, statPath: "corruption.mutationsGained", reqCount: 0, reqLabel: "Parasite symbiosis",
    stats: { might: 2, grace: 2, grit: 2 }
  },
  "sol_t2_smite": {
    id: "sol_t2_smite", branch: "grit", tier: 2, col: 0, parent: "sol_t1_will",
    name: "Archon's Smite", icon: "⚔️", typeLabel: "ACTIVE (LIGHT)",
    desc: "Unlocks 'Dawn Smite' (15 Mana): radiant damage with heavy bonus against Orcs and Flesh spawn (+2 Might).",
    reqRank: 2, statPath: "faith.prayersOffered", reqCount: 3, reqLabel: "Prayers offered",
    stats: { might: 2 }
  },
  "sol_t2_ascetic": {
    id: "sol_t2_ascetic", branch: "grit", tier: 2, col: 1, parent: "sol_t1_abyss",
    name: "Demonic Glamour", icon: "🦇", typeLabel: "PASSIVE (ABYSS)",
    desc: "High arousal no longer penalizes your concentration; +3 Will and +2 Influence.",
    reqRank: 2, statPath: "corruption.corruptionLevel", reqCount: 10, reqLabel: "Corruption level",
    stats: { will: 3, influence: 2 }
  },
  "sol_t2_apostle": {
    id: "sol_t2_apostle", branch: "grit", tier: 2, col: 2, parent: "sol_t1_flesh", secretParasite: true,
    name: "Apostle of Flesh", icon: "🧬", typeLabel: "TRANSFORMATION",
    desc: "Complete metamorphosis into a Flesh-Demon: -4 physical damage taken and +3 to all sub-attributes.",
    reqRank: 3, statPath: "adult.sexCount", reqCount: 3, reqLabel: "Intimate encounters",
    stats: { might: 3, grace: 3, grit: 3, influence: 3, craft: 3, will: 3, damageReduce: 4 }
  },

  /* --- 4. INFLUENCE (Mind: 3 Columns x 3 Tiers = 9 Skills) --- */
  "lst_t1_exh": {
    id: "lst_t1_exh", branch: "influence", tier: 1, col: 0, parent: null,
    name: "Brazen Poise", icon: "👁️", typeLabel: "PASSIVE",
    desc: "No longer flustered by displaced clothes. Baring skin in combat lowers enemy Guard by an extra +10 (+1 Influence).",
    reqRank: 1, statPath: "adult.publicExposures", reqCount: 2, reqLabel: "Public exposures",
    stats: { influence: 1 }
  },
  "lst_t1_sed": {
    id: "lst_t1_sed", branch: "influence", tier: 1, col: 1, parent: null,
    name: "Alluring Gaze", icon: "💋", typeLabel: "ACTIVE + PASSIVE",
    desc: "Unlocks 'Sultry Taunt' in combat even at 0% Lewdness, and grants +1 Influence.",
    reqRank: 1, statPath: "adult.seductionsUsed", reqCount: 1, reqLabel: "Seduction actions used",
    stats: { influence: 1 }
  },
  "lst_t1_sub": {
    id: "lst_t1_sub", branch: "influence", tier: 1, col: 2, parent: null,
    name: "Tactical Yield", icon: "⛓️", typeLabel: "ACTIVE",
    desc: "Unlocks 'Invite Clinch' in Stance phase to lure an opponent into close quarters while dropping their Guard.",
    reqRank: 1, statPath: "adult.submissionCount", reqCount: 1, reqLabel: "Submissive encounters",
    stats: {}
  },
  "lst_t2_night": {
    id: "lst_t2_night", branch: "influence", tier: 2, col: 0, parent: "lst_t1_exh",
    name: "Midnight Exhibitionist", icon: "🌙", typeLabel: "PASSIVE",
    desc: "Walking exposed at night fuels your confidence: +2 Grace, +2 Influence, and +25% arousal dealt when exposed.",
    reqRank: 2, statPath: "adult.nightExposedWalks", reqCount: 3, reqLabel: "Night semi-nude walks",
    stats: { grace: 2, influence: 2 }
  },
  "lst_t2_siphon": {
    id: "lst_t2_siphon", branch: "influence", tier: 2, col: 1, parent: "lst_t1_sed",
    name: "Essence Siphon", icon: "🔮", typeLabel: "ACTIVE GRAPPLE",
    desc: "Unlocks 'Essence Kiss' in grapple: steals +18 Mana and +10 Stamina from aroused foes (+1 Will).",
    reqRank: 2, statPath: "adult.sexCount", reqCount: 2, reqLabel: "Intimate encounters",
    stats: { will: 1 }
  },
  "lst_t2_maso": {
    id: "lst_t2_maso", branch: "influence", tier: 2, col: 2, parent: "lst_t1_sub",
    name: "Sweet Agony", icon: "🩸", typeLabel: "PASSIVE",
    desc: "Pain awakens dark vitality: taking physical damage restores +6 Stamina and converts pain into arousal.",
    reqRank: 2, statPath: "adult.orgasmCount", reqCount: 2, reqLabel: "Orgasms experienced",
    stats: {}
  },
  "lst_t3_shameless": {
    id: "lst_t3_shameless", branch: "influence", tier: 3, col: 0, parent: "lst_t2_night",
    name: "Avatar of Temptation", icon: "👑", typeLabel: "PASSIVE",
    desc: "Your bare body radiates hypnotic aura: enemies attracted to you lose 12 Guard automatically every turn (+3 Influence).",
    reqRank: 3, statPath: "adult.publicExposures", reqCount: 6, reqLabel: "Public exposures",
    stats: { influence: 3 }
  },
  "lst_t3_rhythm": {
    id: "lst_t3_rhythm", branch: "influence", tier: 3, col: 1, parent: "lst_t2_siphon",
    name: "Serpent's Rhythm", icon: "🐍", typeLabel: "ACTIVE GRAPPLE",
    desc: "Unlocks 'Serpent's Rhythm' during intimate grapple: deals massive arousal to the enemy while halving your own.",
    reqRank: 3, statPath: "adult.dominationCount", reqCount: 2, reqLabel: "Dominant encounters",
    stats: { grace: 2, influence: 2 }
  },
  "lst_t3_resilient": {
    id: "lst_t3_resilient", branch: "influence", tier: 3, col: 2, parent: "lst_t2_maso",
    name: "Endless Stamina", icon: "♾️", typeLabel: "PASSIVE",
    desc: "Climax no longer stuns you in combat; instead, reaching climax restores +25 Mana and +20 HP (+1 Grit, +1 Influence).",
    reqRank: 3, statPath: "adult.orgasmCount", reqCount: 5, reqLabel: "Orgasms experienced",
    stats: { grit: 1, influence: 1 }
  },

  /* --- 5. CRAFT (Mind: 3 Columns x 2 Tiers = 6 Skills) --- */
  "crf_t1_alch": {
    id: "crf_t1_alch", branch: "craft", tier: 1, col: 0, parent: null,
    name: "Field Alchemist", icon: "⚗️", typeLabel: "PASSIVE",
    desc: "+1 Craft; prepares you to brew healing tonics and parasite antidotes from gathered herbs.",
    reqRank: 1, statPath: "survival.herbsGathered", reqCount: 2, reqLabel: "Herbs gathered",
    stats: { craft: 1 }
  },
  "crf_t1_trap": {
    id: "crf_t1_trap", branch: "craft", tier: 1, col: 1, parent: null,
    name: "Snare Maker", icon: "🪤", typeLabel: "PASSIVE",
    desc: "+1 Grace; enables assembling spring-traps from scrap metal and rags.",
    reqRank: 1, statPath: "survival.spotsScavenged", reqCount: 2, reqLabel: "Spots scavenged",
    stats: { grace: 1 }
  },
  "crf_t1_tink": {
    id: "crf_t1_tink", branch: "craft", tier: 1, col: 2, parent: null,
    name: "Scrap Salvager", icon: "🔧", typeLabel: "PASSIVE",
    desc: "+1 Craft; reinforces improvised gear and reduces physical damage taken by 1.",
    reqRank: 1, statPath: "survival.spotsScavenged", reqCount: 3, reqLabel: "Spots scavenged",
    stats: { craft: 1, damageReduce: 1 }
  },
  "crf_t2_elixir": {
    id: "crf_t2_elixir", branch: "craft", tier: 2, col: 0, parent: "crf_t1_alch",
    name: "Potent Distiller", icon: "🧪", typeLabel: "PASSIVE",
    desc: "+2 Craft; crafted potions restore +35% more resources.",
    reqRank: 2, statPath: "craft.potionsBrewed", reqCount: 2, reqLabel: "Potions brewed",
    stats: { craft: 2 }
  },
  "crf_t2_ambush": {
    id: "crf_t2_ambush", branch: "craft", tier: 2, col: 1, parent: "crf_t1_trap",
    name: "Master Trapsmith", icon: "💣", typeLabel: "PASSIVE",
    desc: "+2 Grace, +1 Craft; traps deal double Guard shatter.",
    reqRank: 2, statPath: "survival.trapsSet", reqCount: 2, reqLabel: "Traps deployed",
    stats: { grace: 2, craft: 1 }
  },
  "crf_t2_smith": {
    id: "crf_t2_smith", branch: "craft", tier: 2, col: 2, parent: "crf_t1_tink",
    name: "Artisan Armorer", icon: "🛡️", typeLabel: "PASSIVE",
    desc: "Reduces incoming physical damage by 3 (+1 Craft).",
    reqRank: 2, statPath: "craft.itemsCrafted", reqCount: 2, reqLabel: "Items crafted",
    stats: { craft: 1, damageReduce: 3 }
  },

  /* --- 6. WILL (Mind: 3 Columns x 2 Tiers = 6 Skills) --- */
  "mnd_t1_bolt": {
    id: "mnd_t1_bolt", branch: "will", tier: 1, col: 0, parent: null,
    name: "Focused Conduit", icon: "⚡", typeLabel: "PASSIVE",
    desc: "+2 Will; increases Arcane Bolt and spell damage.",
    reqRank: 1, statPath: "corruption.spellsCast", reqCount: 2, reqLabel: "Combat spells cast",
    stats: { will: 2 }
  },
  "mnd_t1_glam": {
    id: "mnd_t1_glam", branch: "will", tier: 1, col: 1, parent: null,
    name: "Veil of Desire", icon: "🌫️", typeLabel: "PASSIVE",
    desc: "Charm Mist shatters an extra +15 Guard and inflicts +10 Arousal (+1 Influence).",
    reqRank: 1, statPath: "corruption.spellsCast", reqCount: 3, reqLabel: "Combat spells cast",
    stats: { influence: 1 }
  },
  "mnd_t1_mer": {
    id: "mnd_t1_mer", branch: "will", tier: 1, col: 2, parent: null,
    name: "Silver Tongue", icon: "🪙", typeLabel: "PASSIVE",
    desc: "+2 Influence and -10% merchant prices.",
    reqRank: 1, statPath: "social.itemsBought", reqCount: 2, reqLabel: "Items purchased",
    stats: { influence: 2, priceMult: 0.9 }
  },
  "mnd_t2_storm": {
    id: "mnd_t2_storm", branch: "will", tier: 2, col: 0, parent: "mnd_t1_bolt",
    name: "Arcane Overload", icon: "☄️", typeLabel: "PASSIVE",
    desc: "+3 Will; spells have a 30% chance to stagger the target.",
    reqRank: 2, statPath: "corruption.spellsCast", reqCount: 6, reqLabel: "Combat spells cast",
    stats: { will: 3 }
  },
  "mnd_t2_blood": {
    id: "mnd_t2_blood", branch: "will", tier: 2, col: 1, parent: "mnd_t1_glam",
    name: "Blood Lash", icon: "💉", typeLabel: "ACTIVE SPELL",
    desc: "Unlocks 'Blood Lash' in combat: spend 10 HP instead of Mana for heavy magic damage (+2 Will).",
    reqRank: 2, statPath: "corruption.bloodMagicCast", reqCount: 1, reqLabel: "Blood rituals performed",
    stats: { will: 2 }
  },
  "mnd_t2_broker": {
    id: "mnd_t2_broker", branch: "will", tier: 2, col: 2, parent: "mnd_t1_mer",
    name: "Master Haggler", icon: "⚖️", typeLabel: "PASSIVE",
    desc: "+2 Influence and an additional -15% shop discount.",
    reqRank: 2, statPath: "social.successfulHaggles", reqCount: 1, reqLabel: "Successful haggles",
    stats: { influence: 2, priceMult: 0.85 }
  }
};
