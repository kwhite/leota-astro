---
title: "Rite & Riot: Scoundrels"
description: "Friends, rivals and faction contacts: the people who owe the crew, the people the crew owes, and the ones who would sell everyone out for the right price."
campaign: rite-and-riot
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
  - kind: rival
    name: "Darmot"
    title: "Bluecoats"
    of: "Hop-To"
    description: "A sharp-eyed officer of the City Watch with little patience for theatrics."
    district: "Silkshore"
    image: /assets/images/2026/11/darmot.png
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
  - kind: faction
    faction: "The Ink Rakes"
    hidden: true
    teaser: "Enterprising journalists and broadsheet publishers who make their living exposing secrets and trafficking in scandal."
    status: 1
    via: "Adelaide Phroaig"
    name: "Tessa Brand"
    description: "An intrepid reporter with a nose for scandal and a talent for asking inconvenient questions."
    district: "The Docks"
    image: /assets/images/2026/11/tessa-brand.png
    width: 1024
    height: 1536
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
  - kind: npc
    name: "Klyra"
    title: "Tavern Owner"
    relationships:
      - { kind: friend, of: "Luna" }
      - { kind: friend, of: "Ante" }
    description: "A quick-witted tavern keeper with a generous ear and an excellent memory for gossip."
    district: "Silkshore"
    image: /assets/images/2026/11/klyra.png
    width: 1024
    height: 1536
  - kind: faction
    faction: "The Lampblacks"
    hidden: true
    teaser: "Former lamplighters who turned to organized crime when technological progress rendered their trade obsolete."
    status: -1
    via: "Adelaide Phroaig"
    name: "Bazso Baz"
    description: "A charismatic working-class crime boss with excellent whiskey and an unforgiving sense of loyalty."
    district: "Crow’s Foot"
    image: /assets/images/2026/11/bazso-baz.png
    width: 1024
    height: 1536
  - kind: npc
    name: "Nyryx"
    title: "Courtesan"
    relationships:
      - { kind: friend, of: "Jean De Luc" }
      - { kind: rival, of: "Luna" }
    description: "A sought-after courtesan who trades in intimacies and indiscretions."
    district: "Silkshore"
    image: /assets/images/2026/11/nyryx.png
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
    description: "Sophisticated and daring, Slate guards many secrets. One of them is what truly happened during Varnish's ill-fated experiment that left someone close to him dead."
    district: "Silkshore"
    image: /assets/images/2026/11/slate.png
    width: 1024
    height: 1536
    relationships:
      - { kind: rival, of: "Varnish" }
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
  - kind: rival
    name: "Eckerd"
    title: "Corpse Thief"
    hidden: true
    of: "Sparks"
    description: "A discreet procurer of the dead, supplying bodies to clients who ask few questions."
    district: "Charhollow"
    image: /assets/images/2026/11/eckerd.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Quellyn"
    title: "Witch"
    of: "Birdie"
    description: "An accomplished healer and occult practitioner wanted by the Spirit Wardens."
    district: "Six Towers"
    image: /assets/images/2026/11/quellyn.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Lord Scurlock"
    title: "Occult Collector"
    of: "Birdie"
    description: "An ancient and reclusive aristocrat whose wealth and influence reach deep into Doskvol’s occult underworld."
    district: "Six Towers"
    image: /assets/images/2026/12/scurlock.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Raffello"
    title: "Painter"
    of: "Jean De Luc"
    description: "A celebrated painter who moves in the city’s most rarefied circles, as passionate about fine antiques as he is about art."
    district: "Brightstone"
    image: /assets/images/2026/12/raffello.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Harker"
    title: "Jailbird"
    of: "Ante"
    description: "A smooth-talking hustler fresh out of Ironhook, with a long memory and a score to settle."
    district: "Crow’s Foot"
    image: /assets/images/2026/12/harker.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Augus"
    title: "Master Architect"
    of: "Varnish"
    description: "A master architect whose knowledge of Doskvol's buildings is matched only by his appreciation for their secrets."
    district: "Charterhall"
    image: /assets/images/2026/11/augus.png
    width: 1024
    height: 1536
    hidden: true
  - kind: friend
    name: "Riven"
    title: "Chemist"
    of: "Varnish"
    description: "An ambitious and gifted young chemist who believes knowledge requires sacrifice."
    district: "Charterhall"
    image: /assets/images/2026/11/riven2.png
    width: 1024
    height: 1536
  - kind: friend
    name: "Casta"
    title: "Bounty Hunter"
    of: "Flint"
    description: "A patient, relentless bounty hunter with an intimate understanding of the art of pursuit."
    district: "Nightmarket"
    image: /assets/images/2026/11/casta.png
    width: 1024
    height: 1536
  - kind: rival
    name: "Viktor Rowan"
    title: "Ministry of Preservation"
    of: "Flint"
    description: "A son of Rowan House, the fortress-dwelling noble family with loyalists in every corner of the Imperium, Viktor tends the family’s interests from a seat in the Ministry of Preservation."
    district: "Six Towers"
    # Placeholder image (never shown while hidden). To reveal: add viktor-rowan.png, point this at it,
    # run media:prepare and media:upload, then remove `hidden`.
    image: /assets/images/2026/12/doskvol-cover.png
    width: 1024
    height: 1536
    hidden: true
---