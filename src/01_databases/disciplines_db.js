window.DisciplineDB = {
  lust: {
    name: "Lust & Vice",
    shortName: "Lust",
    icon: "🔥",
    color: "#f06292",
    maxTier: 3,
    desc: "Sensual mastery, shamelessness, and turning desire into a combat weapon.",
    branches: ["Exhibitionism", "Seduction", "Submission"]
  },
  survival: {
    name: "Survival & Wilds",
    shortName: "Survival",
    icon: "🌿",
    color: "#66bb6a",
    maxTier: 2,
    desc: "Scavenging city alleys, foraging wild herbs, stealth, and terrain mastery.",
    branches: ["Scavenger", "Herbalist", "Stalker"]
  },
  soul: {
    name: "Path of Soul",
    shortName: "Soul",
    icon: "✨",
    color: "#ffee58",
    maxTier: 2,
    desc: "Spiritual and biological evolution: ascend to Light (Archon/Seraph), fall to Abyss (Demon), or mutate via Flesh Parasites.",
    branches: ["Light (God)", "Abyss (Demon)", "Flesh (Parasite)"]
  },
  craft: {
    name: "Craft & Alchemy",
    shortName: "Craft",
    icon: "⚗️",
    color: "#4dd0e1",
    maxTier: 2,
    desc: "Brewing healing tonics and parasite antidotes, building traps, and forging gear.",
    branches: ["Alchemy", "Trapsmith", "Tinker"]
  },
  body: {
    name: "Body & Steel",
    shortName: "Body",
    icon: "⚔️",
    color: "#ef5350",
    maxTier: 2,
    desc: "Brutal melee offense, physical endurance, and hardened vitality.",
    branches: ["Vanguard", "Iron Frame", "Endurance"]
  },
  mind: {
    name: "Mind & Arcane",
    shortName: "Mind",
    icon: "🔮",
    color: "#ab47bc",
    maxTier: 2,
    desc: "Offensive spellcraft, glamour magic, persuasion, and mercantile guile.",
    branches: ["Spellcraft", "Glamour", "Guile"]
  }
};

window.SkillDB = {
  /* --- 1. LUST & VICE (3 Columns x 3 Tiers = 9 Skills) --- */
  "lst_t1_exh": {
    id: "lst_t1_exh", discipline: "lust", tier: 1, col: 0, parent: null,
    name: "Brazen Poise", icon: "👁️", typeLabel: "PASSIVE",
    desc: "No longer flustered by displaced clothes. Baring skin in combat lowers enemy Guard by an extra +10.",
    reqLevel: 1, statPath: "adult.publicExposures", reqCount: 2, reqLabel: "Public exposures",
    stats: { charisma: 1 }
  },
  "lst_t1_sed": {
    id: "lst_t1_sed", discipline: "lust", tier: 1, col: 1, parent: null,
    name: "Alluring Gaze", icon: "💋", typeLabel: "ACTIVE + PASSIVE",
    desc: "Unlocks 'Sultry Taunt' in combat even at 0% Lewdness, and grants +1 Charisma.",
    reqLevel: 1, statPath: "adult.seductionsUsed", reqCount: 1, reqLabel: "Seduction actions used",
    stats: { charisma: 1 }
  },
  "lst_t1_sub": {
    id: "lst_t1_sub", discipline: "lust", tier: 1, col: 2, parent: null,
    name: "Tactical Yield", icon: "⛓️", typeLabel: "ACTIVE",
    desc: "Unlocks 'Invite Clinch' at range to lure an opponent into close quarters while dropping their Guard.",
    reqLevel: 1, statPath: "adult.submissionCount", reqCount: 1, reqLabel: "Submissive encounters",
    stats: {}
  },
  "lst_t2_night": {
    id: "lst_t2_night", discipline: "lust", tier: 2, col: 0, parent: "lst_t1_exh",
    name: "Midnight Exhibitionist", icon: "🌙", typeLabel: "PASSIVE",
    desc: "Walking exposed at night fuels your confidence: +2 Agility, +2 Charisma, and +25% arousal dealt when exposed.",
    reqLevel: 2, statPath: "adult.nightExposedWalks", reqCount: 3, reqLabel: "Night semi-nude walks",
    stats: { agility: 2, charisma: 2 }
  },
  "lst_t2_siphon": {
    id: "lst_t2_siphon", discipline: "lust", tier: 2, col: 1, parent: "lst_t1_sed",
    name: "Essence Siphon", icon: "🔮", typeLabel: "ACTIVE CLINCH",
    desc: "Unlocks 'Essence Kiss' in clinch: steals +18 Mana and +10 Stamina from aroused foes.",
    reqLevel: 2, statPath: "adult.sexCount", reqCount: 2, reqLabel: "Intimate encounters",
    stats: { intelligence: 1 }
  },
  "lst_t2_maso": {
    id: "lst_t2_maso", discipline: "lust", tier: 2, col: 2, parent: "lst_t1_sub",
    name: "Sweet Agony", icon: "🩸", typeLabel: "PASSIVE",
    desc: "Pain awakens dark vitality: taking physical damage restores +6 Stamina and converts pain into arousal.",
    reqLevel: 2, statPath: "adult.orgasmCount", reqCount: 2, reqLabel: "Orgasms experienced",
    stats: {}
  },
  "lst_t3_shameless": {
    id: "lst_t3_shameless", discipline: "lust", tier: 3, col: 0, parent: "lst_t2_night",
    name: "Avatar of Temptation", icon: "👑", typeLabel: "PASSIVE",
    desc: "Your bare body radiates hypnotic aura: enemies attracted to you lose 12 Guard automatically every turn.",
    reqLevel: 3, statPath: "adult.publicExposures", reqCount: 6, reqLabel: "Public exposures",
    stats: { charisma: 3 }
  },
  "lst_t3_rhythm": {
    id: "lst_t3_rhythm", discipline: "lust", tier: 3, col: 1, parent: "lst_t2_siphon",
    name: "Serpent's Rhythm", icon: "🐍", typeLabel: "ACTIVE CLINCH",
    desc: "Unlocks 'Serpent's Rhythm' during penetration: deals massive arousal to the enemy while halving your own.",
    reqLevel: 3, statPath: "adult.dominationCount", reqCount: 2, reqLabel: "Dominant encounters",
    stats: { agility: 2, charisma: 2 }
  },
  "lst_t3_resilient": {
    id: "lst_t3_resilient", discipline: "lust", tier: 3, col: 2, parent: "lst_t2_maso",
    name: "Endless Stamina", icon: "♾️", typeLabel: "PASSIVE",
    desc: "Climax no longer stuns you in combat; instead, reaching climax restores +25 Mana and +20 HP.",
    reqLevel: 3, statPath: "adult.orgasmCount", reqCount: 5, reqLabel: "Orgasms experienced",
    stats: { strength: 1, charisma: 1 }
  },

  /* --- 2. SURVIVAL & WILDS (3 Columns x 2 Tiers = 6 Skills) --- */
  "srv_t1_scav": {
    id: "srv_t1_scav", discipline: "survival", tier: 1, col: 0, parent: null,
    name: "Trash Hound", icon: "🗑️", typeLabel: "PASSIVE",
    desc: "Significantly increases chance of finding coins, scrap metal, and empty glass vials when rummaging city alleys.",
    reqLevel: 1, statPath: "survival.spotsScavenged", reqCount: 1, reqLabel: "Spots scavenged",
    stats: { agility: 1 }
  },
  "srv_t1_herb": {
    id: "srv_t1_herb", discipline: "survival", tier: 1, col: 1, parent: null,
    name: "Wild Botanist", icon: "🌿", typeLabel: "PASSIVE",
    desc: "+1 herb gathered per forage and unlocks a second daily deep-thicket herb search in the forest.",
    reqLevel: 1, statPath: "survival.herbsGathered", reqCount: 1, reqLabel: "Herbs gathered",
    stats: { intelligence: 1 }
  },
  "srv_t1_evd": {
    id: "srv_t1_evd", discipline: "survival", tier: 1, col: 2, parent: null,
    name: "Slippery Eel", icon: "💨", typeLabel: "PASSIVE",
    desc: "+2 Agility; greatly improves chance to escape grapples and evade enemy lunges.",
    reqLevel: 1, statPath: "combat.dodges", reqCount: 1, reqLabel: "Successful dodges",
    stats: { agility: 2 }
  },
  "srv_t2_yield": {
    id: "srv_t2_yield", discipline: "survival", tier: 2, col: 0, parent: "srv_t1_scav",
    name: "Master Forager", icon: "🎒", typeLabel: "PASSIVE",
    desc: "+1 bonus item to ALL scavenging and herbal foraging hauls across every location.",
    reqLevel: 2, statPath: "survival.spotsScavenged", reqCount: 4, reqLabel: "Spots scavenged",
    stats: { agility: 2 }
  },
  "srv_t2_endur": {
    id: "srv_t2_endur", discipline: "survival", tier: 2, col: 1, parent: "srv_t1_herb",
    name: "Wasteland Endurance", icon: "🌲", typeLabel: "PASSIVE",
    desc: "Reduces stamina drain in combat by 25% (+1 Strength).",
    reqLevel: 2, statPath: "survival.herbsGathered", reqCount: 5, reqLabel: "Herbs gathered",
    stats: { strength: 1, energyDrainMult: 0.75 }
  },
  "srv_t2_vanish": {
    id: "srv_t2_vanish", discipline: "survival", tier: 2, col: 2, parent: "srv_t1_evd",
    name: "Shadow Step", icon: "🌑", typeLabel: "PASSIVE",
    desc: "+3 Agility; fleeing from distant combat almost always succeeds.",
    reqLevel: 2, statPath: "combat.dodges", reqCount: 4, reqLabel: "Successful dodges",
    stats: { agility: 3 }
  },

  /* --- 3. PATH OF SOUL (Light / Abyss / Secret Flesh Parasite) --- */
  "sol_t1_will": {
    id: "sol_t1_will", discipline: "soul", tier: 1, col: 0, parent: null,
    name: "Dawn's Resolve", icon: "☀️", typeLabel: "PASSIVE (LIGHT)",
    desc: "Reduces arousal gained from enemy groping by 25% and grants +1 Charisma.",
    reqLevel: 1, statPath: "faith.prayersOffered", reqCount: 1, reqLabel: "Prayers offered",
    stats: { charisma: 1 }
  },
  "sol_t1_abyss": {
    id: "sol_t1_abyss", discipline: "soul", tier: 1, col: 1, parent: null,
    name: "Mark of the Abyss", icon: "😈", typeLabel: "PASSIVE (ABYSS)",
    desc: "Embracing dark blood rites grants +2 Intelligence and +1 Strength.",
    reqLevel: 1, statPath: "corruption.corruptionLevel", reqCount: 5, reqLabel: "Corruption level",
    stats: { intelligence: 2, strength: 1 }
  },
  "sol_t1_flesh": {
    id: "sol_t1_flesh", discipline: "soul", tier: 1, col: 2, parent: null, secretParasite: true,
    name: "Symbiotic Host", icon: "🦠", typeLabel: "SECRET (FLESH)",
    desc: "[Unlocked at 100% Parasite Load] The hive-parasites merge with your nerves: +2 Strength, +2 Agility, +2 Charisma.",
    reqLevel: 1, statPath: "corruption.mutationsGained", reqCount: 0, reqLabel: "Parasite symbiosis",
    stats: { strength: 2, agility: 2, charisma: 2 }
  },
  "sol_t2_smite": {
    id: "sol_t2_smite", discipline: "soul", tier: 2, col: 0, parent: "sol_t1_will",
    name: "Archon's Smite", icon: "⚔️", typeLabel: "ACTIVE (LIGHT)",
    desc: "Unlocks 'Dawn Smite' (15 Mana): radiant damage with heavy bonus against Orcs and Flesh spawn (+2 STR).",
    reqLevel: 2, statPath: "faith.prayersOffered", reqCount: 3, reqLabel: "Prayers offered",
    stats: { strength: 2 }
  },
  "sol_t2_ascetic": {
    id: "sol_t2_ascetic", discipline: "soul", tier: 2, col: 1, parent: "sol_t1_abyss",
    name: "Demonic Glamour", icon: "🦇", typeLabel: "PASSIVE (ABYSS)",
    desc: "High arousal no longer penalizes your concentration; +3 Intelligence and +2 Charisma.",
    reqLevel: 2, statPath: "corruption.corruptionLevel", reqCount: 10, reqLabel: "Corruption level",
    stats: { intelligence: 3, charisma: 2 }
  },
  "sol_t2_apostle": {
    id: "sol_t2_apostle", discipline: "soul", tier: 2, col: 2, parent: "sol_t1_flesh", secretParasite: true,
    name: "Apostle of Flesh", icon: "🧬", typeLabel: "TRANSFORMATION",
    desc: "Complete biological metamorphosis into a Flesh-Demon: -4 physical damage taken and +3 to all attributes.",
    reqLevel: 3, statPath: "adult.sexCount", reqCount: 3, reqLabel: "Intimate encounters",
    stats: { strength: 3, agility: 3, intelligence: 3, charisma: 3, damageReduce: 4 }
  },

  /* --- 4. CRAFT & ALCHEMY (3 Columns x 2 Tiers = 6 Skills) --- */
  "crf_t1_alch": {
    id: "crf_t1_alch", discipline: "craft", tier: 1, col: 0, parent: null,
    name: "Field Alchemist", icon: "⚗️", typeLabel: "PASSIVE",
    desc: "+1 Intelligence; prepares you to brew healing tonics and parasite antidotes from gathered herbs.",
    reqLevel: 1, statPath: "survival.herbsGathered", reqCount: 2, reqLabel: "Herbs gathered",
    stats: { intelligence: 1 }
  },
  "crf_t1_trap": {
    id: "crf_t1_trap", discipline: "craft", tier: 1, col: 1, parent: null,
    name: "Snare Maker", icon: "🪤", typeLabel: "PASSIVE",
    desc: "+1 Agility; enables assembling spring-traps from scrap metal and rags.",
    reqLevel: 1, statPath: "survival.spotsScavenged", reqCount: 2, reqLabel: "Spots scavenged",
    stats: { agility: 1 }
  },
  "crf_t1_tink": {
    id: "crf_t1_tink", discipline: "craft", tier: 1, col: 2, parent: null,
    name: "Scrap Salvager", icon: "🔧", typeLabel: "PASSIVE",
    desc: "+1 Strength; reinforces improvised gear and reduces physical damage taken by 1.",
    reqLevel: 1, statPath: "survival.spotsScavenged", reqCount: 3, reqLabel: "Spots scavenged",
    stats: { strength: 1, damageReduce: 1 }
  },
  "crf_t2_elixir": {
    id: "crf_t2_elixir", discipline: "craft", tier: 2, col: 0, parent: "crf_t1_alch",
    name: "Potent Distiller", icon: "🧪", typeLabel: "PASSIVE",
    desc: "+2 Intelligence; crafted potions restore +35% more resources.",
    reqLevel: 2, statPath: "craft.potionsBrewed", reqCount: 2, reqLabel: "Potions brewed",
    stats: { intelligence: 2 }
  },
  "crf_t2_ambush": {
    id: "crf_t2_ambush", discipline: "craft", tier: 2, col: 1, parent: "crf_t1_trap",
    name: "Master Trapsmith", icon: "💣", typeLabel: "PASSIVE",
    desc: "+2 Agility, +1 Strength; traps deal double Guard shatter.",
    reqLevel: 2, statPath: "survival.trapsSet", reqCount: 2, reqLabel: "Traps deployed",
    stats: { agility: 2, strength: 1 }
  },
  "crf_t2_smith": {
    id: "crf_t2_smith", discipline: "craft", tier: 2, col: 2, parent: "crf_t1_tink",
    name: "Artisan Armorer", icon: "🛡️", typeLabel: "PASSIVE",
    desc: "Reduces incoming physical damage by 3 (+1 Strength).",
    reqLevel: 2, statPath: "craft.itemsCrafted", reqCount: 2, reqLabel: "Items crafted",
    stats: { strength: 1, damageReduce: 3 }
  },

  /* --- 5. BODY & STEEL (3 Columns x 2 Tiers = 6 Skills) --- */
  "bdy_t1_atk": {
    id: "bdy_t1_atk", discipline: "body", tier: 1, col: 0, parent: null,
    name: "Crushing Blows", icon: "🗡️", typeLabel: "PASSIVE",
    desc: "Increases physical melee damage and Guard break by +4 (+2 Strength).",
    reqLevel: 1, statPath: "combat.attacksMade", reqCount: 5, reqLabel: "Attacks made",
    stats: { strength: 2 }
  },
  "bdy_t1_def": {
    id: "bdy_t1_def", discipline: "body", tier: 1, col: 1, parent: null,
    name: "Calloused Hide", icon: "🛡️", typeLabel: "PASSIVE",
    desc: "Reduces incoming physical damage by 3 and lowers pain gained from strikes.",
    reqLevel: 1, statPath: "combat.hitsTaken", reqCount: 3, reqLabel: "Hits endured",
    stats: { damageReduce: 3 }
  },
  "bdy_t1_med": {
    id: "bdy_t1_med", discipline: "body", tier: 1, col: 2, parent: null,
    name: "Battle Hardened", icon: "🩹", typeLabel: "PASSIVE",
    desc: "Wound treatment and recovery are more effective (+1 Strength).",
    reqLevel: 1, statPath: "survival.injuriesTreated", reqCount: 1, reqLabel: "Injuries treated",
    stats: { strength: 1 }
  },
  "bdy_t2_war": {
    id: "bdy_t2_war", discipline: "body", tier: 2, col: 0, parent: "bdy_t1_atk",
    name: "Relentless Cleave", icon: "🪓", typeLabel: "PASSIVE",
    desc: "Victories harden your body: +3 Strength and +25% critical strike chance.",
    reqLevel: 2, statPath: "combat.combatsWon", reqCount: 2, reqLabel: "Combats won",
    stats: { strength: 3 }
  },
  "bdy_t2_iron": {
    id: "bdy_t2_iron", discipline: "body", tier: 2, col: 1, parent: "bdy_t1_def",
    name: "Unbreakable Frame", icon: "🏰", typeLabel: "PASSIVE",
    desc: "Reduces physical damage by an additional 4.",
    reqLevel: 2, statPath: "combat.hitsTaken", reqCount: 8, reqLabel: "Hits endured",
    stats: { damageReduce: 4 }
  },
  "bdy_t2_titan": {
    id: "bdy_t2_titan", discipline: "body", tier: 2, col: 2, parent: "bdy_t1_med",
    name: "Iron Vitality", icon: "❤️", typeLabel: "PASSIVE",
    desc: "+2 Strength and +2 Agility from sheer physical conditioning.",
    reqLevel: 2, statPath: "survival.injuriesTreated", reqCount: 3, reqLabel: "Injuries treated",
    stats: { strength: 2, agility: 2 }
  },

  /* --- 6. MIND & ARCANE (3 Columns x 2 Tiers = 6 Skills) --- */
  "mnd_t1_bolt": {
    id: "mnd_t1_bolt", discipline: "mind", tier: 1, col: 0, parent: null,
    name: "Focused Conduit", icon: "⚡", typeLabel: "PASSIVE",
    desc: "+2 Intelligence; increases Arcane Bolt and spell damage.",
    reqLevel: 1, statPath: "corruption.spellsCast", reqCount: 2, reqLabel: "Combat spells cast",
    stats: { intelligence: 2 }
  },
  "mnd_t1_glam": {
    id: "mnd_t1_glam", discipline: "mind", tier: 1, col: 1, parent: null,
    name: "Veil of Desire", icon: "🌫️", typeLabel: "PASSIVE",
    desc: "Charm Mist shatters an extra +15 Guard and inflicts +10 Arousal (+1 Charisma).",
    reqLevel: 1, statPath: "corruption.spellsCast", reqCount: 3, reqLabel: "Combat spells cast",
    stats: { charisma: 1 }
  },
  "mnd_t1_mer": {
    id: "mnd_t1_mer", discipline: "mind", tier: 1, col: 2, parent: null,
    name: "Silver Tongue", icon: "🪙", typeLabel: "PASSIVE",
    desc: "+2 Charisma and -10% merchant prices.",
    reqLevel: 1, statPath: "social.itemsBought", reqCount: 2, reqLabel: "Items purchased",
    stats: { charisma: 2, priceMult: 0.9 }
  },
  "mnd_t2_storm": {
    id: "mnd_t2_storm", discipline: "mind", tier: 2, col: 0, parent: "mnd_t1_bolt",
    name: "Arcane Overload", icon: "☄️", typeLabel: "PASSIVE",
    desc: "+3 Intelligence; spells have a 30% chance to stagger the target.",
    reqLevel: 2, statPath: "corruption.spellsCast", reqCount: 6, reqLabel: "Combat spells cast",
    stats: { intelligence: 3 }
  },
  "mnd_t2_blood": {
    id: "mnd_t2_blood", discipline: "mind", tier: 2, col: 1, parent: "mnd_t1_glam",
    name: "Blood Lash", icon: "💉", typeLabel: "ACTIVE SPELL",
    desc: "Unlocks 'Blood Lash' in combat: spend 10 HP instead of Mana for heavy magic damage.",
    reqLevel: 2, statPath: "corruption.bloodMagicCast", reqCount: 1, reqLabel: "Blood rituals performed",
    stats: { intelligence: 2 }
  },
  "mnd_t2_broker": {
    id: "mnd_t2_broker", discipline: "mind", tier: 2, col: 2, parent: "mnd_t1_mer",
    name: "Master Haggler", icon: "⚖️", typeLabel: "PASSIVE",
    desc: "+2 Charisma and an additional -15% shop discount.",
    reqLevel: 2, statPath: "social.successfulHaggles", reqCount: 1, reqLabel: "Successful haggles",
    stats: { charisma: 2, priceMult: 0.85 }
  }
};
