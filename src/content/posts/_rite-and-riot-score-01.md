---
# The leading underscore in this file's name keeps it out of the build (the posts
# loader skips `_*.md`). Rename it to drop the underscore when it's ready to publish,
# or to see it in `npm run dev`. Field reference: docs/post-authoring.md.
title: "Score 1: TITLE"
date: "2026-12-02T00:00:00.000Z"
author: "kat"                         # kat | john | ghost
tags: ["Rite and Riot", "Session Recaps"]   # "Rite and Riot" gives the Blades skin; must stay
# cover: "/assets/images/2026/12/..."
description: "ONE-LINE HOOK"

score:
  number: 1
  outcome: messy                      # clean | messy | botched | abandoned
  target: "TARGET"
  faction: "The Hive"                 # links if it matches a Scoundrels dossier exactly:
                                      #   The Gondoliers, The Hive, The Skovlander Refugees,
                                      #   The Ministry of Preservation, The Wraiths
  tier: 2
  where: "DISTRICT · LOCATION"
  client: "Adelaide Phroaig"
  situation: "What the crew knew going in. Player knowledge only: the repo is public."
  crew: [Hop-To, Luna, Sparks, Varnish, Songbird]   # delete whoever sat this one out
  plan: Deception                     # Assault | Deception | Infiltration | Occult | Social | Transport
  detail: "THE PLAN'S DETAIL"
  engagement: risky                   # desperate | risky | controlled | critical
  payoff:
    coin: 0
    tithe: 0
    rep: 0
    heat: 0                           # marked on the crew sheet, after reduction
    heatReduced: 0
    # heatReducedBy: "WHO OR WHAT"
    # wanted: 0                       # uncomment to show the Wanted cell
  factions:
    - faction: "The Hive"
      change: -1                      # -3 to +3
      now: -1                         # optional: status after the change
      why: "WHY THEY'RE PISSED"
  # entanglement: "TYPE: WHAT HAPPENED"   # leave out for "None called"
---

The session write-up goes here, as ordinary Markdown. The Case File draws itself above this from the `score` block.
