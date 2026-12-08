# wave372 (07/12/26): from the Program Development meeting of 7 December.
# 1. A tick for the role before Confirm, beside the 4-day rule: a cook tells the team early if they can no longer cook,
#    a driver knows the serving depends on them, a community lead (and the community welcome) wears the pinny.
#    The tick is kept on the person's confirmation (role_ok), like the 4-day rule's.
# 2. The count no longer asks Indigenous yes or no when the Program Builder sends no form (the form itself is data).
EDITS = [
  ("      ruleNeed: 'Please tick the box first: it’s how we keep every serving covered.',",
   "      roleBox_cook: 'If I can no longer cook, I’ll tell the team as early as I can, so someone else can take my dish.', roleBox_driver: 'Driving is a critical role: without a driver, the food doesn’t arrive. If anything changes, I’ll tell the team right away.', roleBox_lead: 'I’ll wear my Welfare Avenue pinny for the whole serving, so people know who to talk to.', roleNeed: 'Please tick the box about your role first.',\n      ruleNeed: 'Please tick the box first: it’s how we keep every serving covered.',"),
  ("      ruleNeed: 'Veuillez d’abord cocher la case : c’est ainsi que chaque service reste couvert.',",
   "      roleBox_cook: 'Si je ne peux plus cuisiner, je préviens l’équipe le plus tôt possible, pour que quelqu’un d’autre prenne mon plat.', roleBox_driver: 'La livraison est un rôle essentiel : sans chauffeur, la nourriture n’arrive pas. Si quelque chose change, je préviens l’équipe tout de suite.', roleBox_lead: 'Je porterai mon dossard Welfare Avenue pendant tout le service, pour que les gens sachent à qui parler.', roleNeed: 'Veuillez d’abord cocher la case sur votre rôle.',\n      ruleNeed: 'Veuillez d’abord cocher la case : c’est ainsi que chaque service reste couvert.',"),
  ("  function ruleHtml() {\n",
   "  /* wave372: the role's own tick (cook, driver, community lead and welcome); '' for the other roles */\n  function roleKey() { var r = String(((S.d || {}).role) || '').toLowerCase(); return r === 'cook' ? 'roleBox_cook' : r === 'driver' ? 'roleBox_driver' : (r === 'community_debrief' || r === 'community_talker') ? 'roleBox_lead' : ''; }\n  function ruleHtml() {\n"),
  ("      + '<label class=\"opt\"><input type=\"checkbox\" id=\"rule4\"' + (S.rule4 ? ' checked' : '') + '><span>' + E(ruleWords('ruleBox')) + '</span></label></div>';",
   "      + (roleKey() ? '<label class=\"opt\"><input type=\"checkbox\" id=\"role4\"' + (S.role4 ? ' checked' : '') + '><span>' + E(t(roleKey())) + '</span></label>' : '')\n      + '<label class=\"opt\"><input type=\"checkbox\" id=\"rule4\"' + (S.rule4 ? ' checked' : '') + '><span>' + E(ruleWords('ruleBox')) + '</span></label></div>';"),
  ("      if (rb) S.rule4 = rb.checked; if (gb) S.guide4 = gb.checked;",
   "      if (rb) S.rule4 = rb.checked; if (gb) S.guide4 = gb.checked;\n      var ob = document.getElementById('role4'); if (ob) S.role4 = ob.checked;"),
  ("      if (gb && !S.guide4) { cerr(t('guideNeed')); return; }",
   "      if (gb && !S.guide4) { cerr(t('guideNeed')); return; }\n      if (ob && !S.role4) { cerr(t('roleNeed')); return; }"),
  ("guide_read: att === 'yes' && S.guide4 ? true : undefined } })",
   "guide_read: att === 'yes' && S.guide4 ? true : undefined, role_ok: att === 'yes' && S.role4 ? true : undefined } })"),
  ("    if (el.id === 'rule4' || el.id === 'guide4') {",
   "    if (el.id === 'rule4' || el.id === 'guide4' || el.id === 'role4') {"),
  ("      + row('bg', 'tBg', [['indigenous', 'ind'], ['non_indigenous', 'non']])\n      + row('meal', 'tMeal',", "      + row('meal', 'tMeal',"),
]
