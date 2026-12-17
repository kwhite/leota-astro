---
title: "Scoundrels"
description: "Friends, rivals and faction contacts: the people who owe the crew, the people the crew owes, and the ones who would sell everyone out for the right price."
campaign: the-jacks
template: scoundrels
cover: /assets/images/2026/12/doskvol-cover.png
campaignSection: scoundrels
# Card order on the page is alphabetical by headline (faction name for factions,
# ignoring a leading "The"); the order here doesn't matter. Portraits are 2:3.
scoundrels:
  - kind: contact
    name: "Adelaide Phroaig"
    title: "Noble · Socialite"
    description: "A wealthy widow whose social engagements keep the city’s scandal sheets in print."
    district: "Brightstone"
    image: /assets/images/2026/11/adelaide-phroaig.jpg
    width: 1200
    height: 1800
    associations:
      - faction: "The Skovlander Refugees"
        note: "Adelaide employs displaced people, pays properly, and has refused demands to dismiss them."
        status: 1
      - faction: "The Ministry of Preservation"
        note: "An official wanted her public support for some respectable atrocity. She made her refusal spectacularly embarrassing."
        status: -1
  - kind: faction
    faction: "The Skovlander Refugees"
    teaser: "Survivors of the Unity War fighting for rights, livelihoods, and a place in a city that treats them as outsiders."
    status: 1
    via: "Adelaide Phroaig"
    name: "Sergeant Kulcannan"
    description: "A tough, dedicated Skovlander Home Guard veteran organizing resistance against Imperial rule."
    district: "Coalridge"
    image: /assets/images/2026/11/kulcannan.png
    width: 1024
    height: 1536
  - kind: faction
    faction: "The Ministry of Preservation"
    teaser: "The powerful Imperial bureaucracy controlling the railways, food supplies, and vital resources that keep Doskvol alive."
    status: -1
    via: "Adelaide Phroaig"
    name: "Lord Dalmore"
    description: "The Ministry’s commanding executive in Doskvol, wielding control over vital supplies with keen intelligence and unquestioned authority."
    district: "Charterhall"
    image: /assets/images/2026/11/dalmore2.png
    width: 1024
    height: 1536
  - kind: faction
    faction: "The Gondoliers"
    teaser: "An ancient guild of boatmen who navigate Doskvol’s canals and safeguard the city from the horrors beneath its waters."
    status: 1
    name: "Eisele"
    description: "The unflappable keeper of the canals and the ancient secrets beneath them."
    district: "Silkshore"
    image: /assets/images/2026/11/eisele.png
    width: 1024
    height: 1536
  - kind: faction
    faction: "The Hive"
    teaser: "A powerful syndicate of merchants whose respectable businesses conceal a vast network of illicit trade."
    status: -1
    name: "Djera Maha"
    description: "A self-made merchant magnate who built an empire on the illicit movement of goods."
    district: "Charterhall"
    image: /assets/images/2026/11/djera-maha.png
    width: 1024
    height: 1536
  - kind: npc
    name: "Casta"
    title: "Bounty Hunter"
    relationships:
      - { kind: rival, of: "Tide" }
      - { kind: friend, of: "Flint" }
    description: "A patient, relentless bounty hunter with an intimate understanding of the art of pursuit."
    district: "Nightmarket"
    image: /assets/images/2026/11/casta.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Darmot"
    title: "Bluecoats"
    of: "Hop-To"
    description: "A sharp-eyed officer of the City Watch with little patience for theatrics."
    district: "Silkshore"
    image: /assets/images/2026/11/darmot.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Flint"
    hidden: true
    title: "Spirit Trafficker"
    of: "Nora"
    description: "A calculating black-market merchant whose inventory includes the restless dead."
    district: "Six Towers"
    image: /assets/images/2026/11/flint.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Klyra"
    title: "Tavern Owner"
    of: "Luna"
    description: "A quick-witted tavern keeper with a generous ear and an excellent memory for gossip."
    district: "Silkshore"
    image: /assets/images/2026/11/klyra.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Melvir"
    title: "Physicker"
    of: "Tide"
    description: "An experienced physicker who stitches wounds without asking how they were acquired."
    district: "Charhollow"
    image: /assets/images/2026/11/melvir.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Nyryx"
    title: "Courtesan"
    of: "Luna"
    description: "A sought-after courtesan who trades in intimacies and indiscretions."
    district: "Silkshore"
    image: /assets/images/2026/11/nyryx.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Quellyn"
    title: "Witch"
    hidden: true
    of: "Nora"
    description: "An accomplished healer and occult practitioner wanted by the Spirit Wardens."
    district: "Unknown · Tycheros"
    image: /assets/images/2026/11/quellyn-tycheros.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Roslyn Kellis"
    title: "Noble"
    of: "Hop-To"
    description: "A woman of quiet refinement in whose company even the most delicate secrets are safe."
    district: "Brightstone"
    image: /assets/images/2026/11/roslyn-kellis.png
    width: 1024
    height: 1536
  - kind: faction
    faction: "The Wraiths"
    teaser: "An elusive network of masked thieves and spies, as protective of their identities as they are adept at uncovering secrets."
    status: 0
    name: "Slate"
    description: "A sophisticated gentleman, daring in his exploits and guarded in his affairs."
    district: "Silkshore"
    image: /assets/images/2026/11/slate.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Veldren"
    title: "Psychonaut"
    of: "Sparks"
    description: "An explorer of altered consciousness whose experiments venture beyond ordinary perception."
    district: "Charterhall"
    image: /assets/images/2026/11/veldren.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Stazia"
    title: "Apothecary"
    of: "Sparks"
    description: "A sharp-eyed young apothecary with a steady hand for remedies and the people who need them."
    district: "Charterhall"
    image: /assets/images/2026/11/stazia.png
    width: 1024
    height: 1536
  - kind: faction
    faction: "The Lampblacks"
    teaser: "Former lamplighters who turned to organized crime when technological progress rendered their trade obsolete."
    status: +1
    name: "Bazso Baz"
    description: "A charismatic working-class crime boss with excellent whiskey and an unforgiving sense of loyalty."
    district: "Crow’s Foot"
    image: /assets/images/2026/11/bazso-baz.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Viktor Rowan"
    title: "Ministry of Preservation"
    of: "Flint"
    description: "A son of Rowan House, Viktor tends the family’s interests from a seat in the Ministry of Preservation."
    district: "Six Towers"
    image: /assets/images/2026/12/viktor.png
    width: 1024
    height: 1536
---
