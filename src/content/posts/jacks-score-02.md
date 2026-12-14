---
# The leading underscore in this file's name keeps it out of the build (the posts
# loader skips `_*.md`). Rename it to drop the underscore when it's ready to publish,
# or to see it in `npm run dev`. Field reference: docs/post-authoring.md.
title: "Score 02: The Red Ledger"
date: "2026-12-02T00:00:00.000Z"
author: "kat"                         # kat | john | ghost
tags: ["The Jacks", "Session Recaps"]   # "Rite and Riot" gives the Blades skin; must stay
cover: "/assets/images/2026/12/red-ledger.png"
description: "Our crew restores their footing with The Wraiths by acquiring valuable blackmail material."

score:
  number: 2
  outcome: messy                      # clean | messy | botched | abandoned
  target: "Verana Volaris, The Veil"
  #faction: ""                 # links if it matches a Scoundrels dossier exactly:
                                      #   The Gondoliers, The Hive, The Skovlander Refugees,
                                      #   The Ministry of Preservation, The Wraiths
  #tier: 
  where: "Nightmarket · The Veil, a social club"
  client: "Slate, The Wraiths"
  situation: "Slate, the leader of The Wraiths, appreciates the crew's ingenuity but not their methods. To make up for sending the Red Sashes to his door, he wants you to acquire a ledger containing blackmail material on Erroll Volkriss, a prominent Hive operative."
  crew: [Luna, Sparks, Tide, Flint]   # delete whoever sat this one out
  plan: Infiltraion                     # Assault | Deception | Infiltration | Occult | Social | Transport
  detail: "Entry to the second story office area via the roof."
  engagement: desperate                   # desperate | risky | controlled | critical
  payoff:
    coin: 2
    tithe: 0
    rep: 0
    heat: 0                           # marked on the crew sheet, after reduction
    #heatReduced: 0
    #heatReducedBy: ""
    # wanted: 0                       # uncomment to show the Wanted cell
  factions:
    - faction: "The Wraiths"
      change: 0                      # -3 to +3
      now: -1                         # optional: status after the change
      why: "Assuming you deliver the ledger, this will change back to 0."
  # entanglement: "TYPE: WHAT HAPPENED"   # leave out for "None called"
---

The session write-up goes here, as ordinary Markdown. The Case File draws itself above this from the `score` block.
