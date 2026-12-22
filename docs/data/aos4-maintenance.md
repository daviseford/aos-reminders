# AoS 4 data maintenance

AoS 4 data moves through four distinct states:

1. Candidate acquisition downloads immutable source bytes into the ignored checksum cache and
   writes manifests, diagnostics, cohort inventories, and official-page locators.
2. Reviewed inputs pin accepted artifacts and record approvals, dispositions, official evidence,
   semantic overrides, and stable canonical identities under `data/aos4/`.
3. Deterministic generation writes a complete curator-facing audit catalog and a compact browser
   projection from exactly the same reviewed inputs.
4. Checksum-bound certification independently inventories sources, reviews every required record,
   exercises planted controls, and fails closed on missing or stale machine evidence.

A successful download never accepts data. Candidate acquisition proves only that an artifact was
retrieved safely and decoded.

## Current accepted snapshot

The accepted 2026-12-22 snapshot is defined by:

| Path | Purpose |
| --- | --- |
| `data/aos4/manifests/accepted-2026-12-22.json` | the 2026-12-17 manifest with the 83 Wahapedia files the 2026-12-20 export moved re-pinned at their 2026-12-22 bytes, same URLs (#1757); 249 artifacts. The 2026-12-17 manifest it copies is the 2026-12-11b manifest with the 66 Wahapedia pages that moved and eight official documents re-pinned at their 2026-12-17 bytes, and without the April 2026 Universal Manifestations, which Games Workshop delisted (#1757); 249 artifacts. The 2026-12-11b manifest it copies, which corpus 2026-12-12 also used, is the 2026-12-11 manifest with the 67 Wahapedia files the 2026-12-09 publish moved re-pinned at their 2026-12-11 bytes (same URLs), and without the three `opengameproject/aos-data` Seraphon catalogues, which the Wahapedia Seraphon pages now replace (#1757); 250 artifacts. The 2026-12-11 manifest it copies is the 2026-12-08b manifest plus the official Battle Tactics Card: Scorched Earth Games Workshop published on 10 December 2026 (#1757); 253 artifacts. The 2026-12-08b manifest it copies is the 2026-12-08 manifest plus three `opengameproject/aos-data` files at one commit, for Battletome: Seraphon (#2126); 252 artifacts. The 2026-12-08 manifest it copies is the 2026-12-07 manifest plus the Warhammer Community article that prints the Seraphon prayer Bite of Chotec (#2123); 249 artifacts. The 2026-12-07 manifest it copies is the 2026-11-24 manifest plus the three official Seraphon documents Games Workshop published on 25 November 2026 (Battle Profiles - Seraphon, Regiments of Renown - Seraphon and Spearhead: Seraphon - Claws of Tepok), pinned beside the Starscale Warhost pack, and the Endless Spells Update Games Workshop published on 6 December 2026, pinned beside the April 2026 Universal Manifestations it reprints (#1757); 248 artifacts. The 2026-11-24 manifest it copies is the 2026-11-19 manifest with the 68 Wahapedia artifacts the 2026-11-22 21:15:57 publish moved re-pinned at their 2026-11-24 bytes (same URLs: every export and every faction root and collection except the byte-identical Fyreslayers pages; the 17 rules pages did not move) (#1757); 244 artifacts. The 2026-11-19 manifest it copies is the 2026-11-17 manifest with Games Workshop's 18 November 2026 Battle Profiles and Rules Updates in place of their 28 October predecessors (publication identity continuity), the new Battletome Supplement: Khazalite Holds, the new Wahapedia Khazalite Holds faction root and warscroll collection (published 2026-11-19 ahead of the CSV exports) and the Fyreslayers root and collection re-pinned at their 2026-11-19 bytes (#1757); 244 artifacts. The 2026-11-17 manifest it copies is the 2026-11-10 manifest without its eight BSData catalogues (`BSData/age-of-sigmar-4th` was taken down by the Games Workshop DMCA notice of 2026-11-12) and with the Wahapedia Ravaged Coast rules page re-pinned at its 2026-11-17 bytes (#1757); 241 artifacts. The 2026-11-10 manifest it copies is the 2026-11-03 manifest with the six Khazalite Holds BSData catalogues re-pinned from the `khazalite-holds` branch (`5e52e2a5`, `ea96eba3`) to BSData `main` `487e2d9f`, which merged that branch on 2026-11-07 (#1757; four new checksums, two byte-identical files at their new URLs); 249 artifacts. The 2026-11-03 manifest it copies is the 2026-10-29 manifest with the 17 Wahapedia rules pages re-pinned at their 2026-11-03 bytes (same URLs; every consumed card unchanged, #1757); 249 artifacts. The 2026-10-29 manifest it copies holds the twelve official PDFs Games Workshop re-published on 2026-10-28 (publication identity continuity), drops the five delisted official documents with no successor, and pins two BSData Cities of Sigmar Legends catalogues at `main` `6909c140` (provisional community transcriptions) |
| `data/aos4/reviews/corpus-2026-12-22.json` | faction approval, diagnostic policies, exact exceptions, semantic overrides, dispositions, official evidence, and the past-season boundary (#2042) |
| `data/aos4/identities/corpus.json` | deterministic source aliases to stable canonical IDs; `retired: true` keeps a rule the source no longer prints registered without ever resolving to it |
| `data/aos4/catalog/catalog.json` | complete audit catalog with source artifacts, records, transformations, and structured facts |
| `data/aos4/catalog/official-battle-profiles.json` | every extracted official profile fact with an explicit runtime/reference/superseded disposition |
| `src/aos4/generated/corpus/runtime.json` | compact application projection |
| `src/aos4/generated/corpus/defaults.json` | accepted default faction and rules context |
| `data/aos4/reports/corpus-2026-12-22-reconciliation.json` | official-to-secondary matches, field discrepancies, and profile-only gaps |
| `data/aos4/reports/corpus-2026-12-22-summary.json` | strict-gate counts, dispositions, and product checksums |

The strict report currently records:

- 29 decoded source factions: 28 playable armies (Khazalite Holds in matched play and Spearhead,
  #2087) plus the Endless Spells container
- 1,378 warscrolls (4 profile-only, see below) and 1,064 battle profiles
- 5,562 abilities
- 2,368 weapons
- 1,658 content groups
- 249 source artifacts and 21,513 live source records
- every live record consumed or explicitly dispositioned, with zero unresolved integrity issues
- 6 illustrative core-rules example ability cards (Mystic Shield / Resurrection) explicitly
  ignored so they never appear as reminders (customer report 2026-07-31)
- no BSData record: the three translated Khazalite Holds cards corpus 2026-10-20b ignored left with
  their catalogues in corpus 2026-11-17 (#1757)
- 18,897 May 2026 bulk warscroll/faction-rule records explicitly superseded and excluded
- 1,711 extracted GW battle-profile facts (1,596 effective): 1,048 applied to runtime, 5 reviewed
  profile-only gaps (the four White Dwarf Legends rows whose rules only BSData carried, and the second
  Legends Grombrindal; ledger `data/aos4/reviews/profile-only-deviations.json`), 543
  structured references and 115 superseded (the October 2026 Battle Profiles - Khazalite Holds and
  November 2026 Battle Profiles - Seraphon rows the core document reprints). Corpus 2026-11-19 also reads an enhancement table printed on the same page as unit
  tables: earlier extractions silently dropped those rows (about 207 roster-option facts across
  eleven factions in the October edition, all structured references, no runtime effect). Text the
  core Battle Profiles strikes through is not extracted (corpus 2026-09-29, #1757)
- the 20 December 2026 Wahapedia export (#1757), on top of 2026-12-17. It is a site-wide proofreading
  publish: 83 of the 87 pinned files moved (all but `Factions.csv`, both Fyreslayers pages and Doubles
  Spearhead), and no official document did. Most changes are spelling, names and punctuation; some
  change play
  - entities go from 12,372 to 12,376 and relationships from 15,405 to 15,411: Skull Altar, Awakened
    Wyldwood, Gloomtide Shipwreck and Feculent Gnarlmaw gain the 0-point battle profile other faction
    terrain already had. No other entity a saved army can hold is added or removed; 113 source aliases
    were moved to the rule their slot now prints, so renumbered Seraphon abilities and weapons keep their ids
  - confirmed in an official document: the timings of Pack Hunters, Acorn of the Ages, Abyssal Howl, Shock
    and Gore and Transport Skyfarers; Vision of Defiant Supremacy costs no command point; Blade of Blood
    has Crit (2 Hits); and the texts of Fearless Leader, Masters of Ambush, Cruel Sacrifice and Brayblast
    Trumpet
  - printed only by Wahapedia among the sources we can read, and accepted from it: the timings of Blighted
    Waters, A Ghost in the Trees, Hunter of Souls and Get Orf Me Land!; the texts of Carrion Dirge,
    Hallowed Presence and Swamp Staff; Malicious Quill wounding on 3+; and the chanting value 2 on the core
    Sacred Rites
  - recorded disagreement: the Slaves to Darkness (Legion of the First Prince) Attention Seekers no
    longer says the unit has charged. Wahapedia notes that the app (data version 514) prints that sentence
    and the printed warscroll does not. Neither is an accepted artifact, and the Rules Updates page 58
    erratum is for the Maggotkin of Nurgle warscroll, which keeps the sentence, so it is not transferred.
    With no accepted official text, the pinned page supplies the rule; reopen it if Games Workshop
    publishes that warscroll
  - the matched-play Cleavers' Arcane Appetite keeps that name. The Rules Updates page 63 rename to A Taste
    for the Arcane is for the Mawseeker Mob Spearhead, whose copy carries it
  - 26 reviewed corrections retire because the pages now print them, among them Rolling Ash-clouds, the
    2025-26 Sacred Rites, Grudgesettlers and Shining Company. So do the Shard of the Necris naming
    discrepancy and the Ruthless Overseer import alias
  - review validation accepts a Health of `-`, which the Dais Arcanum now prints
- the 16 December 2026 Games Workshop update (#1757), on top of 2026-12-12. Games Workshop re-published
  Battle Profiles (`9665dfb2` → `9813c46e`), Rules Updates (`d78cb5c2` → `00ad4a5d`) and the faction
  packs for Ossiarch Bonereapers, Slaves to Darkness, Sons of Behemat, Soulblight Gravelords and
  Sylvaneth. The Endless Spells Update is renamed Universal Manifestations and Artefacts of Power with
  the same bytes. Wahapedia moved 66 of its 87 pinned files to print the same update
  - entities stay at 12,372 and relationships go from 15,404 to 15,405: the delisted April publication leaves, and the
    Khazalite Holds Magmic Battleforge gains a battle profile on the id the registry already held. 24
    ability texts, 8 timings, 1 casting value and 207 unit points change. No other id moves
  - Twin Tides ships from Rules Updates page 52 in both the shooting and combat phases, because the
    Wahapedia page leaves the phases out of its timing
  - Rune of Farsight and Magmic Tunnelling now cite Faction Pack: Fyreslayers pages 2 and 12. The Rules
    Updates no longer print those errata, and the rules are unchanged (owner decision 2026-10-20)
  - the December Battle Profiles print two Legends units named Grombrindal, the White Dwarf. The 340
    point row has no rules in any accepted source, so it is a ledgered gap; matching by name alone hid
    it, and the merge now counts only one row per name
  - two extraction fixes: a Battle Profiles page 24 cell that was dropped when a header sits lower than
    its row, and glyphs some December PDFs name instead of encoding (opted into per document with
    `resolveNamedGlyphs`, so earlier documents keep their reviewed checksums)
  - not carried, as in earlier corpora: new FAQ answers, Path to Glory and Anvil of Apotheosis changes,
    and enhancement and regiment points. The withdrawn General's Handbook 2025-26 errata keep their
    shipped past-season text
- the 2026-12-12 Seraphon heroic traits from the printed battletome (#2126), on top of 2026-12-11b. No
  source artifact changes. The owner supplied a private 27-page phone scan of the printed Battletome:
  Seraphon (November 2026, English; PDF sha256 `b45fd836…`, printed pages 64-90). It is not committed,
  uploaded or cited as a download: it stays in the ignored `.cache/aos4/` tree, and the review cites it
  by checksum and page. The rules on the scanned pages were read from the page images and compared with
  the accepted catalog. Every readable rule matches except the heroic traits. Glare hides three spans,
  which stay unverified until clearer photos are available: part of Venomites (Sunblood Pack, page
  75), the start of Stegadon Charge's timing (page 87) and the opening of Gauntlet of Serpents (page
  89). Their readable words match, and the catalog keeps its current text for them. Pages outside
  64-90 were not scanned
  - owner-directed precedence for this intake only: the printed book controls every collision with
    other sources. Page 66 (PDF page 3) lists the Celestial Disciplines as Chosen Hunter, Arcane
    Receptivity and Being of the Stars. Battle Profiles - Seraphon (`c813ecc4`, page 2, unchanged on
    2026-12-12) still lists Arcane Receptivity, Reptilian Cunning and Beastmaster, and no erratum
    resolves it; that disagreement is recorded, not hidden
  - Chosen Hunter ships from the 2026-12-09 Wahapedia Seraphon page record (its text matches page 66
    word for word) on the id the registry already held. Reptilian Cunning and Beastmaster leave the
    runtime: the review drops the `retainedExportFactionAbilities` entries, so their two export rows are
    superseded (21,649 → 21,651). A saved pick of either reports as missing. The official-profile sweep
    leaves those two page 2 options unmatched, named by the Seraphon notice
  - entities 12,373 → 12,372 and relationships 15,405 → 15,404. A new banner
    (`2026-12-rules-update-4`) replaces the one that said the heroic traits still needed clarification
- the 2026-12-11b Wahapedia publish of 2026-12-09 (#1757), on top of 2026-12-11. `Last_update.csv` moved
  `d1ae5208` → `5e0dfdfb`; 67 of 87 pinned Wahapedia files changed and were re-pinned. Entities go from
  12,394 to 12,373 and relationships from 15,377 to 15,405
  - the Seraphon pages now print the November 2026 battletome, so the pinned `opengameproject/aos-data`
    catalogues (#2126) are removed and the `wahapedia-seraphon-battletome` watch retires. Replaced
    units and options keep their canonical ids; 26 review overrides that pushed previous-battletome
    Seraphon rules into the historical context are removed because the same records now print the
    current rules
  - new: the Envoys of Tepok and Starborne Warhost Armies of Renown (30 entities), classified
    `secondary-provisional` because no free official document names them yet. Horns of Quetzl,
    Beacon of Zhanuax and Spearhead: Claws of Tepok now come from the Wahapedia pages, still checked
    against the official Seraphon documents
  - Interpret the Great Plan keeps its id. The page prints it as prose under the faction's own
    Battle Traits heading, which the importer now reads; the official article card prints the same
    text. It ships as an untimed army rule (master showed it as an always-on passive)
  - official Battle Profiles - Seraphon (`c813ecc4`, page 2) names Shadowstrike Starhost and
    Thunderquake Starhost; Wahapedia prints Warhost. The runtime follows the page; the difference is
    in the official naming ledger and the importer accepts both names
  - owner decisions of 2026-12-11. Chosen Hunter stays withheld under the #2126 rule. Reptilian
    Cunning and Beastmaster, which page 2 of Battle Profiles - Seraphon lists but the page no longer
    prints, keep their shipped rules and ids: the current 2026-12-09 export (`Faction_abilities.csv`)
    still prints both, and a reviewed `retainedExportFactionAbilities` entry keeps those two rows in the
    page's Celestial Disciplines group instead of superseding them. Saurus Oldblood and the two older
    Hunters of Huanchi units, which no current source prints, are retired; the new Hunters of Huanchi
    keeps its id. The in-app Seraphon notice names each of these
  - the faction pages' 27 Sparks of Aqshy reprints are superseded by the official Endless Spells
    Update cards; generation fails if the two copies differ. The General's Handbook 2026-27 page's
    copy of Set Ablaze is ignored so that the official card keeps its ability and group ids
  - Stumblefoot Gargant's regiment ability is re-keyed to the Fyreslayers collection, which still
    prints it unchanged
  - Bite of Chotec now comes from the Seraphon page, with identical text and the same id
- the 2026-12-11 Battle Tactics Card: Scorched Earth (#1757), on top of 2026-12-08b. The official card
  prints one timed ability, Set Ablaze, and three scored battle tactics
  - Set Ablaze ships as an optional General's Handbook 2026-27 pick for every army, through the
    `battle-tactics-card` option type. Battle Profiles list no tactics cards, so the official card is
    the anchor; generation accepts only an official, seasonal card from a known faction
  - Smoulder, Ignite and Incinerate are reviewed and left out. They are scoring conditions with no
    ability timing, and the app turns abilities into reminders. The catalog already excludes battle
    tactics: none of the six handbook cards ships, and the Rules Updates review left out their errata.
    The card itself is not merely reference evidence, because its one ability ships. It does not say
    whether events allow it
  - owner decision of 2026-12-11: this card ships on its own. The Wahapedia publish of 2026-12-09 stays
    a separate intake, so this revision does not claim that every source is current
  - the Wahapedia inputs keep their earlier pins. Wahapedia published again on 2026-12-09; that is a
    separate intake, and it prints this card too, so it must reuse this ability's identity
- the 2026-12-08b Battletome: Seraphon rules (#2126), on top of 2026-12-08. No official document prints
  most of the November 2026 battletome and Wahapedia still shows the previous one, so the owner
  approved `opengameproject/aos-data` at commit `3a8843cc` as a third source, below Wahapedia. The
  repository is a community transcription that states no licence. Three files are pinned:
  `Seraphon - Library.cat`, `Seraphon.cat` and `Lores.cat` (Seraphon lores only)
  - 35 unit entries, the battle traits and asterisms, formations, artefacts, Arcane Receptivity, Lore of
    Celestial Manipulation and the two prayers the official article does not print. Bite of Chotec stays
    official; generation fails if the two copies differ
  - official values win: points, sizes, bases and notes, and the names Shadowstrike Starhost and
    Thunderquake Starhost, which the catalogue calls Warhosts. Chosen Hunter is withheld because the
    official Battle Profiles do not list it
  - Being of the Stars, Reptilian Cunning, Beastmaster, Saurus Oldblood and the two older Hunters of
    Huanchi units keep their previous text. Legends, Spearhead and seasonal Seraphon content is unchanged.
    New Armies of Renown and updated Scourge of Aqshy warscrolls are not in the source. The in-app
    notice names each gap
  - replaced units and same-named options keep their canonical ids; dropped options move to the
    historical context. The new Speed of Huanchi prayer has its own id, separate from the old spell
  - the `wahapedia-seraphon-battletome` watch reports when Wahapedia prints the new battletome, which
    then replaces this source
- the 2026-12-08 Seraphon prayer (#2123), on top of 2026-12-07. Battle Profiles - Seraphon page 2
  lists the Prayers to the Old Ones prayer lore, but no accepted source printed its prayers. The
  Warhammer Community article "Enact the Great Plan with new Seraphon army rules" (23 November 2026,
  byte checksum `e323ffe1`) prints one, Bite of Chotec. The owner approved shipping the lore with that
  one prayer. The Seraphon notice says the lore is incomplete. It also repeats the article's statement
  that Skink Starseer, Skink Starpriest and Skink Oracle on Troglodon are now Priests: the article
  gives no Priest levels or warscrolls, so their Wizard rules are unchanged. The article's five other
  cards are not accepted
- the 2026-12-07 Games Workshop Seraphon and Endless Spells update (#1757), on top of 2026-11-24.
  The Rules Radar alarms of 2026-11-25 (run 45760992069) and 2026-12-07 (run 47755916582) reported
  four new official documents: the three for the new Battletome: Seraphon, published 25 November
  2026, and the Endless Spells Update of 6 December 2026. Their byte checksums are `c813ecc4`
  (Battle Profiles - Seraphon), `42724908` (Regiments of Renown - Seraphon), `7935a184`
  (Spearhead: Seraphon - Claws of Tepok) and `5022e3b9` (Endless Spells Update). The Seraphon bytes
  did not change between the two alarms. The alarms' observed values are locator hashes, not these
  byte checksums. The November reconciliation never reached production, so one revision carries
  all four. Dispositions:
  - Endless Spells Update (42 pages, "Other rules" in the downloads catalog, the category of the
    April 2026 Universal Manifestations it reprints) prints all six universal manifestation lores,
    their 18 summoning spells, the 18 manifestation warscrolls and the Sparks of Aqshy universal
    artefacts. The pinned Wahapedia Endless Spells page still prints the April cards, so the
    reviewed `officialUniversalCardSources` entry reads the cards (`universalManifestations.ts`)
    and replaces the Endless Spells container's records wholesale (`universalCardsMerge.ts`).
    Every page is claimed exactly once, and a changed extraction checksum fails closed. Under the
    owner's decision of 2026-12-07 the cards apply wherever current standard rules apply, including
    the past-season context, which already pairs with current standard content. Against the April
    cards: 20 records the same, 37 changed, 11 added and 8 removed. Changes include Lauchon the
    Soulseeker Health 10 to 8, Shards of Valagharr banishment 7+ to 6+, FLY on Ravenak's Gnashing
    Jaws and Soulsnare Shackles, Transmuting Rays Rend 1 to 2, Spectral Riptide Attacks 8 to 10, and
    casting values 7 to 6 (Prismatic Palisade) and 8 to 7 (Suffocating Gravetide, Krondspine
    Incarnate). SUMMON BURNING HEAD becomes SUMMON THE BURNING HEAD with the same identity. Eight
    abilities the cards no longer print leave the runtime: BURNING UP, both MULTIPLE PARTS on the
    Geminids and the Spellportal, BLINDING LIGHT, PHANTASMAL TRANSLOCATION, BOUND FOR THE GREAT
    OUBLIETTE, DEVOURER OF MAGICS and ARCANE PREDATOR. The September 2026 Rules Updates override of
    the Aethervoid Pendulum's Scything Blade retires: the December card is newer official text.
  - Sparks of Aqshy (Hero only): Magma-tunnel Map, Rage Runes and Tinderbox Charge use Places of
    Power and fury from the Scourge of Aqshy battlepack. Under the owner's decision of 2026-12-07
    they are offered to every army, only in the General's Handbook 2026-27 games. The printed "These
    enhancements cannot be given to units in Regiments of Renown." is shown as rules text on each
    card. No new army-legality check is added.
  - Battle Profiles - Seraphon is a `battle-profile-supplement`, so it replaces the 55 core-document
    Seraphon rows. 29 runtime battle profiles change to the official values (for example Lord Kroak
    410 to 330 and Stegadon Chief 160 to 230), and the reconciliation gate moves from 969/4/360 to
    966/7/400 (matched, unmatched, discrepancies): 42 new discrepancies all resolve to the
    supplement, and the two Hunters of Huanchi variant base-size rows leave with the core rows.
  - Three new units the supplement prints (Blessed Tetaxi, Prophet of Tepok; Saurus Scar-Veteran;
    Hunters of Huanchi) ship profile-only with official points and no rules text, through reviewed
    `profileOnlyWarscrolls` entries and ledger rows with a 2027-02-25 target date. No accepted
    source prints their warscrolls.
  - Saurus Oldblood (on foot) and the two old Hunters of Huanchi variants have no supplement row.
    Under the owner's decision of 2026-11-26 they stay selectable on their Wahapedia fallback values
    (points unchanged); the two Hunters variants lose their official base sizes.
  - The new battletome's warscrolls, battle formations, heroic traits, artefacts and lores have no
    accepted source. By owner decision (2026-11-26) the previous battletome's options and rules text
    stay, and the reviewed `factionRulesAvailability` notice tells Seraphon players that the new
    battletome's rules are unavailable and that the options shown come from the previous
    battletome and may no longer be legal. The new options the supplement lists are structured
    references only.
  - Regiments of Renown - Seraphon: The Horns of Quetzl (page 1) and The Beacon of Zhanuax (page 2)
    are read from the pack through `officialRegimentOfRenownSources`, with organisation, points and
    inclusion lists from Battle Profiles - Seraphon page 3. They are offered to exactly the 13 and 8
    factions printed there. The reader now keeps minor words lower case in names and reads a member
    count without "unit with N models" as one unit of that many models.
  - Spearhead: Seraphon - Claws of Tepok is read through `officialSpearheadSources` and joins the
    existing Seraphon faction; an official Spearhead may now merge into an existing faction of the
    same name. The Blot Toad photograph caption on page 4 is a reviewed unplaced fragment.
  - Identities: 59 new entries are appended (29 abilities, 9 content groups, 7 warscrolls, 7
    weapons, 3 battle profiles, 4 publications); no existing entry changes. A replaced Endless Spells
    record keeps its identity when the card prints the same name on the same warscroll, or the same
    lore's summoning spell; new records are keyed checksum-free on their card section. Runtime
    against corpus 2026-11-24: only the eight Endless Spells abilities above are removed, one spell
    is renamed, 29 battle profiles and the Seraphon faction notice change, and relationships move
    +106/-8.
- the 2026-11-24 Wahapedia export refresh (#1757), on top of 2026-11-19. The Rules Radar alarm of
  2026-11-24 (run 45342988518) reported `Last_update.csv` moving to the 2026-11-22 21:15:57 publish
  and Fyreslayers as a removed faction. Wahapedia re-published 68 of its 87 pinned artifacts: all 13
  exports and every faction root and collection except Fyreslayers, whose two pages are still served
  byte-identical to their 2026-11-19 pins. `Factions.csv` now lists Khazalite Holds (id `KH`) and no
  longer lists Fyreslayers. Dispositions:
  - Fyreslayers: a delisting, not a rules removal. Both observers keep the pages through the reviewed
    `WAHAPEDIA_RETAINED_FACTION_PAGES` list and fail closed once a page stops being served. The
    faction binds through `currentWahapediaHtml.factionsWithoutExport` to its former export id `FY`,
    so every Fyreslayers id is unchanged. Khazalite Holds is now an export faction, so its review
    references move from `GW-KHZ` to `KH`.
  - The pages caught up with official errata, so 17 overrides the source now prints retire: five
    `CHAMPION (1/n)` and Beastclaw keyword overrides, three Nighthaunt `Crit (Auto-wound)` weapon
    overrides, and nine text overrides (Eat 'Em Alive, Feed the Maw, Despoilers, Whirlpool Fury, Killa
    Beat and four Lance of Ossia traits). Silent Menace regains its Declare step, which the retired
    override had dropped. Typos are fixed, and The Duardin Ascendant copies now print Khazalite Holds (October
    2026 Rules Updates page 33). Gotrek Gurnisson's regiment prints its current eight-faction list.
  - Fjori's Vengeance and Thengin's Grudgesettlers are now on the Wahapedia collections, so the
    official Regiments of Renown - Khazalite Holds stopgap retires and the pack stays cited evidence.
    A reviewed override keeps Grudgesettlers as the single Effect that page 2 prints.
  - The Khazalite Holds page prints The Duardin Ascendant and The Chosen Axes natively, with the
    reviewed variant text, so both variants and their two overrides retire. The Duardin Ascendant
    keeps its Legends context through 14 context overrides, because the page omits the Legends
    wrapper that the other three copies carry.
  - Regiment inclusion lists swap Fyreslayers for Khazalite Holds. Under the additive contract,
    Fyreslayers keeps all 24 offers, and Gotrek's past-season offer (owner decision 2026-10-14), through
    the new reviewed `regimentsOfRenown[].retainedInclusions`. Generation fails closed once the copy
    prints the name again.
  - The Scourge of Aqshy Grey Seer on Screaming Bell abilities now carry the names the pinned Scourge of
    Aqshy - Skaven pack (page 2) prints: PEALING PORTAL (was CRACKS CALL) and ECHOES OF THE VERMINDOOM
    (was PEAL OF DOOM), with the same rules text.
  - Identities: 640 aliases are bound onto existing ids by provenance (the same source record, a
    re-anchored slot, the retired variant, the official regiment or the faction row) and 6 new
    publications are minted. No id moves to a different rule. Runtime: 6 publications added and 5
    removed (the old export and the four Fyreslayers `Source.csv` rows). 14 rules texts or names
    change and two battle-profile rows change. Relationships go +16/−5: Heroes of The Jade Abbey
    resolves in Legends, Urrgar's Maulerguts is offered to Khazalite Holds, and Fjori's
    Flamebearers and Gotrek link the current Khazalite Holds warscrolls.
- the 2026-11-19 Games Workshop and Wahapedia Khazalite Holds update (#1757), on top of
  2026-11-17. The Rules Radar alarm of 2026-11-19 reported Games Workshop's 18 November 2026
  downloads: Battle Profiles and Rules Updates replaced their 28 October predecessors (publication
  identity continuity, 241 review citations re-keyed page by page, the restructured regiment
  pages resolved by content) and Battletome Supplement: Khazalite Holds is new. The certification
  inventory then found that Wahapedia had published a Khazalite Holds faction root and warscroll
  collection the same day (the full battletome, ahead of its CSV exports) and moved Fyreslayers out
  of its navigation; the owner approved ingesting it in the same revision. Dispositions:
  - Battle Profiles (18 November 2026): the Fyreslayers section is gone and a full Khazalite Holds
    section joins the core document (new points such as Auric Flamekeeper 110 and Ormyr and
    Ashtongue size 2; Any Grimmdron regiment options; Legends notices for 1 June 2027; one
    Hearthguard Berzerkers row). Gotrek Gurnisson's Regiment of Renown is 270 points and Fjori's
    Flamebearers carries a Legends notice (regiments carry no runtime points). Under the owner's
    additive contract (#1757 comment of 2026-10-20) Fyreslayers stays selectable with its rules and
    ids unchanged; with no official Fyreslayers row left, its 20 battle profiles fall back to the
    Wahapedia values (same points; casing such as "Any FYRESLAYERS", one singular unit name and the
    Vulkyn Flameseekers bases differ). The extractor learned the Khazalite Holds section title and
    shared enhancement/unit pages; Regiment of Renown members now read a core bullet as one unit
    of that many models.
  - Rules Updates (18 November 2026): the Lance of Ossia errata (page 65) apply as four reviewed
    overrides (Vengeful Outriders, Fury of Zandtos, Silent Menace, Blood-smeared Hooves); the
    Throngankor Alliance errata, Path of the Conqueror and the new FAQs touch nothing the runtime
    carries as a record.
  - Wahapedia Khazalite Holds (2026-11-19): bound to the reviewed faction id `GW-KHZ` through
    `currentWahapediaHtml.factionsWithoutExport`; the adapter reads its Spearhead armies printed as
    `h3` headings, and a reviewed name equivalence matches "Rune Axe and Shields". The page now
    supplies every Khazalite Holds rule, so the stopgaps retire: the official Spearhead reader,
    the official warscroll and option pages, 27 profile-only rows (and their ledger entries), the
    Lofnir Drothkeepers faction variant and the unavailable-rules notice. Lofnir Drothkeepers is
    classified from the October 2026 Armies of Renown; Throngankor Alliance, Fyrd of Fyrepeak and
    Valankrom's War Throng are battletome Armies of Renown on the `secondary-provisional` tier.
    Official precedence: three reviewed overrides keep the official wording where the page
    differs (Fiery Reinforcements' reserve condition, Spearhead page 6; the "this uni" typo in
    Tough as Stone, Spearhead page 3; Skilled Drothwranglers stays passive, Armies of Renown
    page 3), and ten field discrepancies resolve to the November Battle Profiles. Battletome
    Supplement: Khazalite Holds (Auric Runemaster, Battlesmith, Doomseeker, Grimwrath Berzerker,
    both Vulkite Berzerkers, three manifestations, Magmic Battleforge, Magmic Invocations) is
    pinned as official evidence the Wahapedia copies are reconciled against.
  - Identities: every Wahapedia Khazalite Holds record bound to a prior Khazalite Holds id only
    when that id's own alias names the same unit (and context), option, Army of Renown or Spearhead
    army and part, with the rule name matching inside it (same-name weapons pair by printed line):
    372 bindings, 173 of them un-retiring ids the 2026-11-17 BSData removal had retired; 61 new
    ids for content that never shipped for Khazalite Holds (its copy of the Saga Axeband
    Spearhead, Valankrom's War Throng, the Fyrd of Fyrepeak and Throngankor lores, Scourge of
    Ghyran copies and the Other Enhancements type). Two ids leave: the Khazalite Holds Magmic
    Battleforge battle profile (Wahapedia prints none for terrain) and the old Marks of Vulcatrix
    type group (the marks now sit under Other Enhancements). Khazalite Holds also stops borrowing the
    Fyreslayers Magmic Invocations lore and its three manifestations (shared since corpus
    2026-10-29) and offers its own, with their own ids, because its copies print different rules
    (Grimmdron Priest chanters, grudge marks); a saved Khazalite Holds army that picked the
    Fyreslayers copies shows them as unavailable, and Fyreslayers is unchanged.
  - Enhancement rows first extracted this revision: every one matches the runtime except three
    genuine naming differences, recorded in `data/aos4/reviews/official-naming-discrepancies.json`
    (Argent Shards / Argent Shard, Loonshrine / Bad Moon Loonshrine, Blood Blessings of Khorne /
    Wahapedia's "Blood Blesssings of Khorne"), and one Wahapedia mislabel: the Blades of Khorne
    Brazen Mutation the page calls FRENZIED TASKMASTER is the official BLADE-LIMBS card (Scourge of
    Aqshy - Blades of Khorne page 1), now a reviewed name override that also renames the card
    players pick (pre-existing, found by the new extraction).
  - Inventory and radar: both observers also take faction pages from Wahapedia's live
    `Factions.csv`, so the Fyreslayers pages it still links are observed after leaving the
    navigation.
- the 2026-11-17 BSData removal and Ravaged Coast re-pin (#1757), on top of 2026-11-10. The
  Wahapedia Ravaged Coast page changed only the names of two Path of the Duellist cards that had
  repeated their neighbours' names (DEADLY RIPOSTE → SWIFT AS THE WILL, PRECISE THRUST →
  ASTOUNDING TECHNIQUE; same rules text, same ids). The same week Games Workshop's DMCA notice
  (2026-11-12) took `BSData/age-of-sigmar-4th` down, and four of the eight pinned catalogues were
  never pushed to the private archive, so no corpus could be regenerated or certified while it pinned
  them. Under the owner's disposition every BSData input left: 34 Khazalite Holds units
  (Magmic Battleforge on its Faction Terrain row) and the four White Dwarf Legends units ship
  profile-only from their official rows, with their canonical ids and points, no rules text and a
  `rulesAvailability: 'profile-only'` marker; the Khazalite Holds battletome rules (battle traits,
  formations, heroic traits, artefacts, three lores) and the Fyrd of Fyrepeak and Throngankor
  Alliance Armies of Renown are retired (221 identities marked `retired`), and the faction carries a
  reviewed `unavailableRules` notice the app shows. What an official pack prints moved to that pack:
  Fjori's Vengeance and Thengin's Grudgesettlers come from Regiments of Renown - Khazalite Holds
  pages 1-2 through a bounded page reader, and the seasonal Vulkyn Gifts lore and three Marks of
  Vulcatrix from Scourge of Aqshy - Khazalite Holds page 1, transcribed in the review and required to
  appear in the page text. The two seasonal Khazalite Holds warscrolls that pack prints in full (Scourge of
  Aqshy Auric Runeson on Magmadroth and Scourge of Aqshy Vulkyn Flameseekers, pages 2-3) come from a
  bounded full-page warscroll reader (relative stat-badge, weapon-row, rules-column and keyword
  geometry; every string must be printed on the page; the review pins each extraction checksum). Canonical ids held throughout
  (26 official aliases appended to the existing identities, 11 of them un-retiring the two seasonal
  warscrolls' abilities and weapons). The radar's BSData lane is disabled by
  reviewed config. Certified as `aos4-corpus-2026-11-17-machine-r2` against fresh observations
  (Games Workshop and Wahapedia 2026-11-17 17:31Z); `machine-r1` (16:03Z observations, before the
  seasonal warscroll reader) stays as the reuse source it overlays
- the 2026-11-10 BSData re-pin (#1757), on top of 2026-11-03: the Rules Radar alarm of 2026-11-10
  (BSData `d2334be5` → `487e2d9f`, 22 commits, 44 catalogues) is BSData merging its
  `khazalite-holds` branch into `main`, folding Fyreslayers into Khazalite Holds, with the October
  2026 battle profiles and rules updates. The six Khazalite Holds catalogues the corpus pins moved
  from the branch to `main` `487e2d9f`. The extracted facts changed in six places, and five were
  already shipped from the October 2026 Rules Updates. The sixth is the one rules change: High Kyng
  Valankrom's Karak War Council's Armoury loses Companion, as the Thrynn on War Throne copy already
  did. Two reviewed overrides are now no-ops and are retired, because `main` prints the official
  wording itself: the MAGMADROTH removal on the Scourge of Aqshy Auric Runeson on Magmadroth
  (Rules Updates page 33), and Rhythmic Hammering's Reaction label (page 55, with its
  `unknown-timing` policy). The Fyreslayers fold, Gotrek Gurnisson's removal from the Fyreslayers
  inclusion list and the new Throng of Valankrom and Fyrd of Fyrepeak lores are not adopted
  (#2087: additive decision, source-blocked translations). The `bsdata-khazalite-holds-main`
  provisional watch retired. Certified as `aos4-corpus-2026-11-10-machine-r1`
- the 2026-11-03 Wahapedia rules-page re-pin (#1757), on top of 2026-10-29: the Rules Radar alarm
  of 2026-11-03 (17 `navigation-changed` events, the first run after #2099 began fingerprinting
  accepted rules pages). Only the 17 rules-page artifacts moved. Every card the parser reads is
  unchanged (858 of 858 record checksums). The text changes catch up to the already-pinned October 2026
  Rules Updates: the Regiment of Renown faction-rules exception (page 8) and three FAQ answers
  (pages 11-12). No runtime record carries that text, so generation changed only the artifact ids
  of the 17 pages. Certified as `aos4-corpus-2026-11-03-machine-r1`
- the 2026-10-29 Games Workshop update (#1757): the Rules Radar alarm of 2026-10-29 (12 new and
  17 removed publications, all of Games Workshop's 28 October 2026 re-publication). Twelve
  documents re-pinned with publication identity continuity and their review citations re-keyed
  page by page (text-verified; the Spearheads now print two warscrolls per page and the Rules
  Updates re-flowed from page 27). Five delisted documents with no successor were unpinned; the
  October core Battle Profiles reprints every Sons of Behemat supplement row, and the Okar's
  Torrbad and Urrgar's Maulerguts regiments keep only their Regiments of Renown - Ogor Mawtribes
  anchor. The Stumblefoot Gargant entries drop their Rules Updates citation (October no longer
  prints the deleted row or its erratum). The extractor now orders a cell by printed line (the
  October changed-row badge lifts part of a wrapped name), strips the badge glyph, and keeps
  footnotes and the White Dwarf `Issue` column out of unit names; the September, Khazalite Holds and
  supplement extractions are byte-identical. Applied: Verminlord Corruptor 310 to 260 points; five
  Spearhead regiment abilities gain Once Per Turn (Army); Champion (1/10) or (1/8) on Gutter Runners,
  Ydrilan Riverblades, Pyregheists and The Twistweald; Beastclaw on the seasonal Frostlord on
  Thundertusk; Bomb Rats, Eat 'Em Alive and Feed the Maw text; Crit (Auto-wound) on the Tomb Banshee
  and Thorns of the Briar Queen Piercing Scream and the Headsmen's Curse Tool of Judgement (new
  `addAbilityLabels` on weapon profile overrides); the Runewright's Rhythmic Hammering as a reaction
  (Rules Updates page 55); the Khazalite Holds copies of the Scourge of Aqshy Vulkyn Gifts, Aureate
  Hide and Auric Runeson keywords (the Fyreslayers copies stay unchanged per the page 25 designer's
  note and the owner's additive decision); and keyword removals the October Legends Warscrolls print
  without a Rules Updates entry (Kainan's Reapers Mortisan; Gorlok Blackpowder and Hrothgorn
  Mantrapper Ogor). The October core Battle Profiles adds a White Dwarf Legends page: ten units the
  runtime offered in matched play moved to the Legends context (Hamilcar Bear-Eater, The Grand
  Necromystic, Dakkbad Grotkicker, the three Khul heroes, four Pyrofane units), and five it did not
  carry were added in Legends only (Grombrindal adopted from the pinned Wahapedia Cities of Sigmar
  collection; Greycap Fusiliers, Spirit of the Hands, Lethisian Consecrators and Raven Priest of
  Morrda from BSData Legends catalogues through the new `context: 'legends'` community unit), so the
  profile-only ledger stays empty. Their Army of Renown-only and Khul mutual-exclusion notes ship as
  official notes; the product does not enforce army construction. Saved armies keep these
  selections: the existing overlay-flag derivation (#1815) marks a stored or loaded army Legends
  when it selects them, so their reminders keep showing (verified in a browser against the base
  build); a cloud army is only rewritten when the player updates it. The October documents
  re-target Fyreslayers content to Khazalite Holds; under the owner's additive decision both ship:
  24 Regiments of Renown also offered to Khazalite Holds (`sharedFactionContent`, now honoured for
  regiments), and reviewed faction variants (`factionVariants`, `variantAbilities`) give Khazalite
  Holds its own Lofnir Drothkeepers (Skilled Drothwranglers and Breath of Vulcatrix rewritten,
  Blazing Vengeance added, Armies of Renown pages 3-4), The Duardin Ascendant (Rules Updates page
  33) and The Chosen Axes (Legends Warscrolls page 18) with their own ids, while the Fyreslayers
  originals keep theirs. Battle-profile precedence now follows publication recency, so the
  28 October core rows (Gotrek Gurnisson 320) supersede the 14 October Khazalite Holds supplement's.
  The Legends pages' roster-option tables are extracted as structured references (27 Legends picks,
  and the 12 White Dwarf Custom Rig and Ironweld Innovation rows no secondary carries); Army of
  Renown regiment options (Matriarch's Mob, Stomper Tribe) stay outside the product's scope like
  every Army of Renown's roster and regiment options. Certified as `aos4-corpus-2026-10-29-machine-r3`
- the 2026-10-27 Wahapedia refresh (#1757), on top of 2026-10-26: the Rules Radar alarm of
  2026-10-27 (`Last_update.csv` `b82f1c68...` -> `cc6be68c...`, 2026-10-22 18:12:05). 84 of 85
  Wahapedia artifacts moved. At page level the change is additive: three new Spearhead armies
  (Hedonites of Slaanesh Epicurean Revellers and Ogor Mawtribes Warglutt Marauders, whose official
  Spearhead PDFs were already pinned as reference, and Ogor Mawtribes Mawseeker Mob, which no free
  official document prints), two historical Scourge of Ghyran Daughters of Khaine warscrolls
  (Krethusa the Croneseer, Bloodwrack Shrine), The Emberwatch (Legends; its profile-only deviation
  retired) and the General's Handbook 2024-25 Unbind ability. Three existing records changed: the
  Akhelian Tide Guard Spearhead Biovoltaic Blast now matches its official Spearhead PDF (page 3;
  the Soulraid Hunt copy is unchanged), Summon Heart of Fury now reads as the spell its keywords
  and cost already said (no free official document prints the card), and a Scourge of Ghyran
  Abhorrant Gorewarden regiment option lost a leaked source marker. Callis and Toll's base size
  now agrees with the official 28.5mm. The pages now embed FAQ/Errata notes (`.faqErrataSpoiler`
  blocks and `.faqErrataColumns` datasheet panels) that quote official errata and re-render cards,
  often without a timing bar; the parser skips them and the cards stay the rules source. Every
  note was reconciled against the runtime (PR #2094), which led to two reviewed corrections:
  Stumblefoot Gargant's historical Projectile Vomit follows its Grotmas Advent card (page 6), and
  the Squigalanche, Let's Get Stuck In, Bellowing Arrival and Dreaded Arrival Spearhead reserve
  abilities now carry the reserve condition their official Spearhead pages and the September
  Rules Updates (pages 15, 16, 18) print before the card. The page also anchors some Spearhead
  datasheets (`Saurus-Warriors-2`), which used to cost them their army; the parser now keeps an
  anchored Spearhead datasheet in the army heading above it, so the three new Spearheads and the
  Gnawfeast Clawpack, Akhelian Tide Guard and Sunblooded Prowlers keep their units. Spearhead
  Battle Traits sections print some rules as titled prose (`.h_custom`) instead of cards (#2095):
  a block that ends by introducing an ability is that card's preamble, and any other block is a
  rule of its own in a `prose` slot that never shifts card numbering. Seven are imported
  (Temptations of Slaanesh, the Heartflayer Troupe Blood Rites, Tides of Death, Cycle of
  Corruption, Ossiarch Commands, and Bullstomper and Boulder Basher as untimed army rules), and
  eleven more arrival cards carry the reserve condition their official pages print. 29 row-bound
  decoder policies moved down two rows with unchanged bytes; 130 new identities, 33 re-anchored
  records rebound onto their existing ids (no shared id changed name)
- the 2026-10-26 Khazalite Holds matched-play intake (#2087), on top of 2026-10-20: the faction,
  its two Armies of Renown (Fyrd of Fyrepeak, Throngankor Alliance) and two Regiments of Renown
  from the six pinned BSData catalogues, with points, sizes and rosters from Battle Profiles -
  Khazalite Holds (October 2026). Fyreslayers and every pre-intake identity are unchanged. The
  army is partial: translated cards, Throng of Valankrom, Fyrd of Fyrepeak's Foe-seeker, Lodge Relic
  and prayer lore, and Rhythmic Hammering stay absent until a usable source prints them. The
  intermediate `2026-10-20b` manifest, review and reports stay checked in as that intake's earlier
  draft revision; nothing points at them (`acceptedRevision`, `beta.json` and the radar use
  2026-10-26), and removing them is a separate cleanup
- the 2026-10-20 Wahapedia refresh (#1757), on top of 2026-10-14: the Rules Radar alarm of
  2026-10-20 (`Last_update.csv` `d3200be0...` -> `b82f1c68...`, 2026-10-19 04:58:53). 84 of 85
  Wahapedia artifacts moved; at record level 639 changed, 1,693 markup-only, 187 added, 19 removed.
  Wahapedia caught up with the September 2026 official update (its `Source.csv` now cites the
  September Rules Updates, core Battle Profiles, Cities supplement and Scourge of Aqshy packs), so
  errata the runtime still shipped in their earlier form now come from the pages (for example
  Helsmiths of Hashut Amassed Legions, Bulls of the Ziggurat, Experimental Munitions and Arcane
  Dominance; Nighthaunt There Is No Escape and Shadowy Aura; Putrescent Piety; the Spearhead Knight
  of Shrouds Discorporate). Dispositions:
  - official precedence: new reviewed text overrides keep the pinned official wording where the
    page diverges (Destined Quarry, Spearhead: Tzaangor Warflocks p4; Brand of Unbreakable Bonds,
    Scourge of Aqshy - Slaves to Darkness p1; Walk the Hidden Paths, Scourge of Ghyran - Sylvaneth
    p1); six Stormcast heroes the page no longer badges Legends stay Legends through
    `legendsWarscrollOverrides` (core Battle Profiles p66); eight overrides retired because the
    page now prints the official text (Krittok Foulblade cost, Rotmire Creed Reinforcements,
    Vengorian Lord Frenzied Surge Rampage, A Kingdom Deluded, Essence of the Gnaw, Sentenced to
    Eternal Torment, Bellowing Waaagh!-cries, Lingering Burns) and the Despoilers override keeps
    only its text;
  - new content: the White Dwarf 03/26 Legions of Nagash Army of Renown on Flesh-eater Courts,
    Nighthaunt, Ossiarch Bonereapers and Soulblight Gravelords, Legends context,
    `secondary-provisional` (no pinned official document names it); The Evergreen Hunt battle
    traits Nature Aetheric and Questing Tendrils (official Armies of Renown pp7-8); Blighted Wilds
    Path to Glory groups;
  - source defects handled mechanically and reviewed per record: Wahapedia prints its own keyword
    markup HTML-encoded in 14 abilities (`source-marker-removed`, text identical to the 2026-10-14
    runtime); a supplement `PATH TO GLORY: COLLEGIATE ARCANE` section is excluded like the core
    one; a Legends Army of Renown marked only by its marker div decodes as Legends; an export row
    linking into a faction page by fragment no longer lends its identity to every datasheet on that
    page; Stumblefoot Gargant, whose member Wahapedia now prints as unlinked text, keeps its
    Mancrusher Gargant member through a reviewed `memberAnchors` binding;
  - recorded, not overridden: the Legion of the First Prince Bloodcrushers copy reads "crushing
    charge roll" (no free official prints the Bloodcrushers warscroll; the Blades of Khorne copy
    still reads "Roll a D3"); Kurnoth Hunters with Greatswords 220 and the Scourge of Aqshy Slann
    regiment options remain discrepancies the official values win; two Wahapedia-only Scourge of
    Ghyran battle profiles changed points, Kairic Acolytes 100 -> 110 and Mortek Guard 110 -> 100,
    with no stated cause (erratum or transcription unknown). No pinned official record prints
    these variants' points (the Scourge of Ghyran packs print none), so nothing confirms or
    contradicts them and the current Wahapedia values ship. The past season pairs its content with
    today's points, not frozen 2025-26 points, and roster fixtures are never a points authority;
  - identities: the extension appended only unknown aliases, then 432 re-sourced or re-ordered
    records moved back onto their existing canonical ids (0 ambiguous; final runtime diff 0
    removed/added pairs); 14 ids keep a corrected name with identical text. Wahapedia also
    re-numbered the lines inside export rows (Gatebreaker `:4` became `:2`), so 68 rules the
    runtime no longer prints own export aliases a current page rule now matches by name: those
    entries stay registered under their own alias with `retired: true`, the generator never lends a
    retired alias and fails with `identity-retired` if a record resolves to one, and each current
    rule binds through its own page-slot alias (20 added). Four entries whose only alias was a page
    slot now printing another rule (One-eyed Grunnock SHAKE THE EARTH and TIMBERRRRR!, Odo
    Godswallow and Big Drogg Fort-Kicka TIMBERRRRR!; last shipped 2026-10-01) were dropped, as the
    2026-09-25 positional-only retirements were. The 13 Cities of Sigmar and Hedonites page slots
    already bound to another rule's export alias at 2026-10-14 keep their shipped ids (known gap).
    Matched-play Khazalite Holds stays blocked: Wahapedia publishes no
    Khazalite Holds page, and Fyreslayers are unchanged.
- the 2026-10-14 official intake (#1757), on top of 2026-10-02, for the Games Workshop downloads
  of 2026-10-13/14 (owner-approved scope and transition policy):
  - *Legends compendium* (`eng_01-04`, `0ba8c36c...`) was delisted with no replacement (the asset
    URL still serves the same bytes). It was reference evidence nothing else cited, so it is
    unpinned; *Legends Warscrolls* and the core documents still anchor Legends.
  - *Regiments of Renown* was re-published (`eng_14-10`, `39bde41d...`) in place of the September
    2025 pack (`256609b9...`) with publication identity continuity (both checksums alias
    `publication:a34c95ee...`). The only differences: the Gotrek Gurnisson page moved to the
    Khazalite Holds battle profiles, Neferata's and Mannfred's regiments print Barrow Knights and
    Barrow Guard (the names the runtime already ships), and one Nighthaunt line reads "the" for
    "this". The reviewed Gotrek adoption (#2047) no longer cites the delisted page 5; the September
    2026 Battle Profiles page 60 remains its in-force anchor.
  - *Battle Profiles - Khazalite Holds* (`557e149b...`, page 3) lists the Gotrek Gurnisson
    Regiment of Renown for eight factions without Fyreslayers; the core Battle Profiles (page 1)
    give a republished set precedence. A reviewed context override on the Fyreslayers availability
    record keeps that one offer only in the General's Handbook 2025-26 past season; the other eight
    offers are unchanged. Saved Fyreslayers armies keep the pick (the builder shows it selected and
    unavailable under the past-season header, and it can be removed but not re-added); imports of
    a Fyreslayers roster with the regiment warn `inapplicable-selection` (the member line still
    brings his warscroll, the documented member-shortcut convention). Generation now narrows a
    regiment's offer only where a reviewed override targets that exact availability record.
  - Khazalite Holds is a new faction. Its *Spearhead* pack (`2c66cb0e...`) prints two complete
    Spearhead armies, Drakkblud's Clanguard (pages 1-4) and Magmic Fyrd (pages 5-8), which ship
    from the PDF itself through the reviewed `officialSpearheadSources` entry: a positional reader
    for the Spearhead print template (`src/aos4/data/gamesWorkshop/spearhead.ts`) verifies every
    string against the page, pins each army's extracted checksum, and requires a disposition for
    any unplaced text (one lone "Clanshields" label on page 2). The faction, ten content groups (two
    armies, two army rule types, six rules groups), 25 abilities, 8 warscrolls, and 13 weapons exist
    only in the Spearhead context; their identities alias on the pack section, so a re-upload keeps
    every canonical id; and
    Spearhead-only factions never receive the universal Endless Spells content.
  - Matched-play Khazalite Holds stays blocked: the battle profiles' 35 unit rows and battletome
    options and the *Regiments of Renown - Khazalite Holds* pack (`0361f30c...`: Fjori's Vengeance,
    Thengin's Grudgesettlers) are reference evidence, because Battletome: Khazalite Holds is the only
    source of their warscrolls and rules (the regiments also depend on its grudge marks and the
    Grimhold Exile's Wrathful Wanderer). Fyreslayers keep their identities and in-force Faction Pack
    and September 2026 Battle Profiles values; nothing is migrated or re-priced. A provisional watch
    on the Wahapedia navigation reports a Khazalite Holds faction page
- the 2026-10-02 Sons of Behemat Regiments of Renown rewrite (#1999), on top of 2026-10-01. The
  official *Regiments of Renown - Sons of Behemat* pack (2026-09-09, pinned as reference since
  2026-09-10) rewrote Odo Godswallow (p1: Protective Wards, a Mighty Walloper that gives the Menhir
  Club Crit (2 Hits)), Bundo Whalebiter (p2: a once-per-battle Dead Cunning with Strike-last, Ward
  (5+) and three choices), One-eyed Grunnock (p3: Titanic Stride and Earth-shaking Stomp) and Big
  Drogg Fort-Kicka (p4: Fortress Wrekka and an end-of-turn Grievous Halitosis), dropped Timberrrrr!,
  Shake the Earth and the Rampage keyword from all four, and narrowed their inclusion lists
  (Bonesplitterz and Beasts of Chaos out). Every pinned inclusion page except the 2026-09-30
  Ossiarch Bonereapers copy of Big Drogg still printed the faction-pack datasheet, so the majority
  rule shipped the old rules. Live Wahapedia now prints the rewrite on every inclusion page
  (checked 2026-10-02). The revision re-pins exactly one page, the Ironjawz warscroll collection
  (`7ac8ecb4...`, 2026-10-02T14:14:51Z; the 13 exports re-acquired byte-identical, `Last_update.csv`
  still 2026-08-25 14:30), because it is an inclusion faction of all four and its other drift is
  only official values the runtime already applies (Megaboss 120, Gordrakk 320, Megaboss on
  Maw-Krusha 310 and Scourge of Aqshy Brutes 170 points, and the Headstompa notes on the Warchanter
  and Weirdnob Shaman): reconciliation drops exactly those 6 discrepancies (631 to 625) and adds
  none. A reviewed `variantReason` on each of the four `regimentsOfRenown` entries keeps the
  Ironjawz copy over the stale majority and cites the pack page; the dedupe fails closed when a
  choice names the majority variant or no conflicting copy remains, so each choice retires once
  the other pages catch up. Three new `regiment-of-renown-variant` warnings (Odo, Bundo, Grunnock)
  raise the reviewed count from 195 to 198. The four copies match pages 1-4 word for word except
  Fortress Wrekka's trigger, where the page prints `delcared` for the official `declared`. A
  reviewed timing and text override was tried and the machine review rejected it (three findings,
  campaign 2026-10-02T15:15:10Z): page 4 prints that reaction split across two layout columns with
  `` ` `` and `'` quotes, so the extracted official text never carries the trigger contiguously.
  The typo ships as a recorded discrepancy, like Krong's dropped quote. Identities: the four
  regiment groups and the three same-name abilities (Mighty Walloper, Dead Cunning, Grievous
  Halitosis) keep their canonical ids, so saved notes and hides follow them (a changed timing is
  re-keyed by `migrateAos4ReminderPreferences` onto the same rule); Protective Wards, Titanic
  Stride, Earth-shaking Stomp and Fortress Wrekka take fresh ids; the four regiment copies of
  Timberrrrr! and Shake the Earth retire, and no alias moves onto them. The re-pinned page also
  carries identical copies of Krong the Club, Okar's Torrbad and Urrgar's Maulerguts, and a
  September-points copy of Da Kountin' Krew that now ties the older copies 2-2; the dedupe keeps the
  smallest source URL (or the tie-break) on the Ironjawz page, so their reviewed entries re-point
  there and their 19 new aliases join their existing canonical ids (no rules, offers or ids move).
  The runtime delta is exactly four added and five retired abilities, the changed text, timing and
  keywords of the three kept abilities, Grunnock's Beasts of Chaos offer removed, and source
  references
- the 2026-10-01 September 2026 Rules Updates errata (#2060), on top of 2026-09-30c, which keeps
  the 2026-09-30 manifest and every artifact. The owner directed that the errata are what the app shows and ruled that the
  page 58 Summon Shyish Reaper erratum (12") applies to every copy. All 562 erratum and addendum
  entries on pages 2-77 of the pinned Rules Updates were compared with the shipped catalog: 384
  were already applied, 136 change content the catalog does not carry (core and advanced rules
  prose, glossary, battleplans, twists and battle tactics, Path to Glory, Army of Renown roster
  options and Regiment of Renown organisation text, universal terrain-ability lists, the unshipped
  Mawseeker Mob Spearhead), and the rest were checked against the PDF one by one. Reviewed overrides
  citing the exact pages now ship: Summon Shyish Reaper for The Clattering Procession and The
  Eternal Nightmare (p58) and Summon Unholy Reliquary for Knights of the Crimson Keep (p70), both
  under the owner's 2026-10-01 ruling that those errata apply to every copy; Lord Kroak's Arcane
  Vassal with the `from the target instead of from this unit` clause its secondary page dropped
  (p27, worded as Faction Pack: Seraphon page 7, a current official reprint of the ability, which
  the owner directed may supply such text); Lightning Master (p65), Abyssal Dweller (p33, worded as the re-published
  Scourge of Aqshy - Idoneth Deepkin page 1), Rolling Ash-clouds (p25), Lingering Burns and the
  Oracles of Fate Shifting Manifestations (p41), Spectral Alchemy (p58), Song of the Lost (p73),
  Essence of the Gnaw (p32), The Croneseer's Pariahs (p32, worded as Armies of Renown page 1),
  Stalk the Prey (p35), A Kingdom Deluded and For the Kingdom! (p43), In the Shadow of the Ethersea,
  Whirlpool Fury and Slipstream (p51), Lava Storm (p49), Assault Boat (p53), Killa Beat and Bash
  'Em Ladz! (p61), the Kruleboyz Bellowing Waaagh!-cries (p62), Scything Blade (p20), Magmic
  Tunnelling (p26), Insubstantial (p31), Ruination Chamber (p71), and the Spearhead Shining Company
  (p15); timings for Rune of Farsight (p26), Ruin-blessed Conqueror (p67), Babbling Wand (Passive,
  p45), Ironjawz Waaagh! (p61), and the Spearhead The Hand of Gork (p15); Feral Ruin renamed YOU WILL
  SERVE! (p67); A Reputation for Cunning without its command-point cost (p65); a chanting value of
  2 on the historical General's Handbook 2025-26 Sacred Rites (p22); and in Legends, Bestigors
  Despoilers, Glaivewraith Stalkers Unerring Hunters and Hunter's Glaive Rend 1, and Hedkrakka's
  Madmob without ORRUK (p29); and REINFORCEMENTS on the Spearhead Rotmire Creed (p56). Several of
  these also repair letter pairs the secondary pages lost inside the erratum wording (`battleeld`,
  `Inict`, `eect`, `FLEASH-EATER`). Dirty Tricks needs no override. Page 61 removes "the
  first sentence of the effect", and Warhammer Community's Quarterly Battlescroll Updates article
  (29 June 2026) names that sentence: "the restriction on using only one Dirty Trick per phase
  removed". The secondary page already prints the trait without it, keeping "The effect of a DIRTY
  TRICK ability is only applied if you make a successful dirty trick roll." as its first sentence,
  so the shipped text is the corrected rule. The same instruction is in the July 2026 Rules Updates.
  BSData's dated history agrees: its battletome text began "Your army can use 1 DIRTY TRICK ability
  per phase." until 2026-06-29. Big Drogg Fort-Kicka's majority-copy gap (#1999) closed in
  2026-10-02
- the 2026-09-30c General's Handbook 2025-26 past season (#2042): a review-only revision on top
  of 2026-09-30b, on the same manifest. It adds the `past-season` context and changes rules-context
  membership only: no artifact, source-record checksum, identity, entity, or count moves. 8,247
  entities, 14,700 live source records, and 10,563 relationships apply to the past season; 586 of
  those entities are the season's own (all still historical too), and the rest is today's standard
  content, including the 2026-09-30b Gotrek Gurnisson regiment
- the 2026-09-30b Gotrek Gurnisson member fix (#2047), which keeps the 2026-09-30 manifest and
  every artifact: a subscriber could not find Gotrek in any army. Official Regiments of Renown
  (September 2025, page 5) prints the regiment with ORGANISATION "Gotrek Gurnisson (see below)"
  and his warscroll keyworded Order, Duardin, Unique, Infantry, Hero, Ward (3+), with no faction
  keyword; Battle Profiles (September 2026, page 60) lists nine inclusion factions. Every accepted
  collection prints the warscroll beside the regiment under one `Gotrek-Gurnisson` anchor and the
  ORGANISATION line as plain text, so the native-faction filter dropped the warscroll, the
  regiment resolved no member, and the content-free-group prune removed all nine offers. The
  adapter now reads plain-text ORGANISATION lines as name-only members, which resolve only through
  the reviewed regiment-only name fallback, and a new `adoptedWarscrolls` entry keeps the
  Fyreslayers collection copy (the reviewed regiment is the Cities of Sigmar copy, and a same-page
  adoption would share its anchor-derived source identity). The runtime delta is exactly four new
  entities (the warscroll, UNSTOPPABLE BATTLE FURY, ‘I’LL GET THERE MYSELF!’, and the weapon) with
  four deterministic identity aliases, nine offers, and four includes; the reviewed warscroll and
  reconciliation page counts move 1,302 to 1,303, and matched facts, discrepancies, and warnings do
  not move. Wahapedia prints the weapon as `Zangrom-az` where the official page prints
  `Zangrom-Thaz`; no reviewed weapon-name override exists, so the secondary spelling ships as a
  recorded discrepancy. Mask of the Deceiver, Heroes of The Jade Abbey, and The Sorrowmourn Choir
  also print plain-text members, which now stay unresolved by name as designed; their runtime does
  not change
- the 2026-09-30 Ossiarch Bonereapers page re-pin (#2037): a community report that the
  Relentless Discipline battle traits still charged a reinforced unit an extra point was confirmed
  against the pinned September 2026 Rules Updates, page 64 (marked NEW), which removes that second
  line from Impassive Retreat, Ruthless Extermination, Pitiless Assault, Remorseless March,
  Inviolate Legions, and Katakros's Supreme Lord of the Bonereaper Legions. A deletion-only erratum
  prints no new words, so the ability-text override path cannot certify it; the owner chose a full
  refresh of the two Ossiarch Bonereapers pages instead, which Wahapedia had republished with the
  erratum (both re-acquired byte-identical at 14:22Z and 14:42Z). Every export and every other page
  keeps its earlier pin. With tooltip markup normalized, the re-pin changes only: the six erratum
  abilities, which ship corrected from the page with their ids, timing, and keywords unchanged (the
  four Lance of Ossia abilities keep their surcharge: page 64 does not name them and the page still
  prints it); the Scourge of Ghyran Tithe Guards and Hekatos Drillmasters formations and Lore of
  Necrotheurgy, which the page now wraps in its Legendary styling, so eight `contextOverrides`
  citing Scourge of Ghyran - Ossiarch Bonereapers page 1 keep them historical (the Sons of Behemat
  precedent); Wahapedia points, regiment options, and notes on 22 Ossiarch warscrolls, which now
  agree with the September core Battle Profiles, so 27 reconciliation discrepancies clear (658 to
  631) and none are added; and the page's copies of shared Regiments of Renown. Those copies
  change nine regiments' Wahapedia points to the September values the official rows already
  apply, drop Stumblefoot Gargant's member, and rewrite Big Drogg Fort-Kicka to the text official
  Regiments of Renown - Sons of Behemat page 4 prints (and drop Bonesplitterz from its inclusion
  list, as the September Battle Profiles does). Every other inclusion page stays pinned, so the
  majority copy still wins each of those regiments, the runtime text and offers do not move, and
  seven new `regiment-of-renown-variant` warnings raise the reviewed count from 188 to 195. Big
  Drogg therefore still ships its pre-September text, a recorded gap on #1999 that needs the other
  seven inclusion pages or a reviewed variant choice. The page also carries the first Wahapedia
  copies of two regiments. Krong the Club, which shipped from the BSData `Regiments of Renown.cat`
  since corpus 2026-09-24, now has a pinned Wahapedia copy that agrees with the official row (140
  points, one Mancrusher Gargant, the 24 official factions once the known Legion of the First
  Prince entry is skipped) and with page 5's two abilities; generation requires one source per
  regiment, so Krong moves to the page, the BSData catalogue and its community entry retire, and
  Krong's three aliases join its existing canonical ids. The page prints Krong's name and ability
  names in its own capitalisation and drops one opening quote in Jump Up and Down, typography the
  override vocabulary cannot carry. Urrgar's Maulerguts ships for the first time: its datasheet
  matches Regiments of Renown - Ogor Mawtribes page 2 and the August 2026 Ogor Mawtribes
  battle-profile supplement page 3 (600 points, 13 inclusion factions, Tyrant on Glutthorn and
  Maulbeast Cavalry), the path Okar's Torrbad took, with three fresh canonical ids. The runtime
  delta is exactly those entities: six ability texts, Krong's name and ability names and one
  quote, Urrgar's group, two abilities, and 17 edges, and the retired BSData publication
- the 2026-09-25 Sons of Behemat provisional-to-verified swap (#1999): both provisional watches
  fired when Wahapedia republished the Sons of Behemat faction and warscroll collection pages with
  the September 2026 battletome. The revision re-pins exactly those two pages (every other page and
  export keeps its earlier pin) and completes the swap the Ogor 2026-08-28b revision set the
  precedent for: the four new units, the six legacy rewrites, the battle formations, heroic traits,
  artefacts, Prayers of the World Titan, and the army-wide battle traits now ship from the page;
  the three BSData `gargants`-branch catalogues and their `communityWarscrollSources` entries
  retire; and the content the BSData cycle had to defer ships too: Lore of Behemat, the six
  Realm-shaking Rampages, the King Brodd’s Stomp September 2026 rewrite (checked against Armies of
  Renown pages 23-24), and the Stone Lobbas Spearhead. The page also classifies two battletome
  Armies of Renown, Matriarch’s Mob and Stomper Tribe (`secondary-provisional` tier, since no free
  accepted official document names them), and its collection carries Okar’s Torrbad, now
  classified on the August 2026 Ogor Mawtribes battle-profile supplement and regiments pack (the
  September core Battle Profiles omits it, so it has no applied points row). The eleven Sons of
  Behemat `contextOverrides` that retired the index-era set (six faction groups and five
  battle-trait abilities) would have mis-applied to the battletome records now at the same
  source-record ids, so they retire with the index-era content they targeted, as does the Always
  On Guard ability-text override (the page prints the September wording natively). Mancrusher Mob
  and the index-era formations leave the corpus with the page that carried them, and the 92
  superseded legacy datasheet rows drop from the ledger. Official precedence adds two reviewed
  inputs of its own: the page wraps the Scourge of Ghyran battle formations (Big Toes, Manskittle
  Mob) and heroic traits (Grabby, Terrifying Hulk, Mega-Grump) in its Legendary styling, which
  decodes as Legends, where Sons of Behemat has no context and they would lose their offer edge,
  so eight `contextOverrides` keep them historical on the Scourge of Ghyran - Sons of Behemat pack
  (page 1), exactly as corpus 2026-09-24 shipped them; and the page's KEYWORDS strip on the five
  Destructive Impulse battle traits of King Brodd’s Stomp omits the RAMPAGE keyword that Armies of
  Renown pages 23-24 print beside it, so five `abilityKeywordOverrides` (a new add-only override
  kind that fails closed once the page prints the keyword) restore it. Identity continuity:
  88 re-sourced entities keep their BSData-era canonical ids (their new page aliases were attached
  to the existing entries). The positional page slots that already had an identity were
  re-reviewed after PR #2023's first review, because reminder preferences are keyed by ability id:
  the five army-wide battle-trait slots join the BSData-era ids of the traits they now print, the
  Earthshaking Roar and Colossal Slam rampages keep the index-era ids of the battle traits with the
  same name, timing, and effect, the Scourge of Aqshy Gatebreaker's Battle Damaged keeps its id
  while the new Fortcrusha Flail ability and Calamitous Sweep profile take fresh ones, and three
  retired index-era traits (Timberrrrr!, Gargant Charge, Jump Up and Down) leave the registry.
  No canonical id that shipped since corpus 2026-09-12 now names a different rule, apart from
  reviewed renames of the same rule. Six positional aliases on the reordered Scourge of Aqshy
  Gatebreaker abilities and Mancrusher weapons, masked by the merge's name pairing with the export
  rows, were moved onto the rules their slots now print after the second review; the displaced
  rules keep their export aliases. Glowy Lantern and the Big Personalities and Titanic Trophies
  groups rejoin their enduring Wahapedia ids (shipped in every corpus, historical during the
  2026-09-22 to 2026-09-24 BSData window); a saved army that picked the BSData-window ids loses
  those picks (the document drops a missing
  selection with a warning), and a note on the BSData Glowy Lantern reminder no longer shows. Two
  secondary disagreements with no free official arbiter are recorded, resolved to the page: Get
  Orf Me Land! (Kraken-eater) is Once Per Turn (Army) on Wahapedia and Once Per Battle (Army) on
  BSData, both in the Deployment Phase, and the regular battle trait is Wrathful Rampage on
  Wahapedia and Wrathful Rampaging on BSData. Wahapedia also republished Krong the Club on all 24
  inclusion-faction collection pages (observed in the candidate acquisition, not pinned): the 24
  copies are one variant whose text, points, and member match the official Regiments of Renown -
  Sons of Behemat page 5 and the shipped BSData transcription, but its inclusion list adds Legion
  of the First Prince (an Army of Renown, not a faction), so Krong stays on the BSData catalogue
  with the official row, and none of those pages is re-pinned here. Separately, Games Workshop re-uploaded the September 2026 core
  Battle Profiles on 2026-09-25 (same title and date); the extracted facts differ only in
  Khainite Shadowstalkers (100 to 130 points) and two regiment-summary bullet layouts, so it was
  re-pinned with publication identity continuity (84 citations re-keyed) and the runtime delta is
  that one points value
- the 2026-09-24 Krong the Club intake (#1999): the first Regiment of Renown shipped from
  BSData instead of a Wahapedia collection page. A bounded BSData Regiment-of-Renown contract
  extracts only the reviewed regiment from the pinned `Regiments of Renown.cat` (`main` commit
  `8836d9f9`) and takes only its rules text from it; the one effective official battle-profile row
  (the September 2026 core Battle Profiles, page 59, row 7) supplies the name, the 140 points, the
  24 inclusion factions (Sons of Behemat is not one of them), and the single Mancrusher Gargant
  member, which resolves to the one current-standard warscroll, never its Spearhead twin. The
  BSData member link is a fail-closed cross-check (a missing, repeated, or variable-count link
  fails extraction), and the game-system force-entry conditions are never read. Both abilities
  match the official Regiments of Renown - Sons of Behemat pack, page 5, word for word; the
  official row moved from structured reference to applied, and nothing else in the catalog or
  runtime changed
- the 2026-09-23 Games Workshop update (#1757, recorded on #1999): the September 2026 Rules
  Updates, core Battle Profiles, six Scourge of Aqshy packs (Fyreslayers, Idoneth Deepkin, Ogor
  Mawtribes, Slaves to Darkness, Sons of Behemat, Soulblight Gravelords), the re-published
  Cities of Sigmar supplement, and the Bubonic Cell Spearhead replaced their pinned predecessors
  with publication identity continuity. Wahapedia had republished none of the affected pages, so
  17 reviewed ability-text overrides and 4 timing overrides cite the exact September page records
  (Helsmiths of Hashut formations, Nighthaunt, Disciples of Tzeentch, Slaves to Darkness,
  Cities of Sigmar's War Hydra, and the seasonal Fyreslayers, Soulblight, Slaves, and Sons of
  Behemat abilities). Eleven further errata stay recorded discrepancies because the
  machine review cannot verify them: errata that only delete words (Lightning Master, Abyssal
  Dweller, the Ossiarch Bonereapers relentless-discipline surcharge on five battle traits and
  Katakros), errata that edit a phrase inside secondary text (Rolling Ash-clouds, Lingering
  Burns), and Spectral Alchemy. Renames, keyword additions, characteristic and weapon-set
  changes, and a command-point cost removal are outside the override vocabulary and stay
  recorded too (see #1999). The core Battle Profiles re-publishes every row the Ogor Mawtribes
  and Sons of Behemat supplements carried into runtime (Ogor re-priced, Sons of Behemat
  unchanged), so it became the single battle-profile source, the supplements stay pinned as
  reference evidence, and Krong the Club keeps exactly one official anchor. The extractor now
  reads each page's section from its printed title, because this edition re-flowed the document
  (a fifth Cities of Sigmar page, and a page shared by the Sons of Behemat enhancements and the
  universal manifestation lores)
- the 2026-09-22 Sons of Behemat battletome intake (#1999): the four brand-new units, six
  coherent legacy rewrites, the current faction package (4 battle formations, 6 heroic traits, 6
  artefacts of power, Prayers of the World Titan), and the regular faction's army-wide battle
  traits ship provisionally from the pinned BSData `gargants` branch, commit `2b7df92f`, because
  Wahapedia has not republished the battletome pages (unchanged since 2026-08-25); superseded by
  the 2026-09-25 swap above, which also ships everything this cycle deferred. Deferred:
  Realm-shaking Rampage (no Wahapedia faction has ever published that ability-type section, so
  there is no canonical type record to attach the new adapter support to), Lore of Behemat (same
  reason — no Spell Lore type record for Sons of Behemat), King Brodd's Stomp's own battle traits
  (an Army of Renown's battle-trait block decodes as a subtype of its root, not a standalone
  faction-page type record, and the community-option merge only attaches to the latter), Krong the
  Club (BSData carried its rules text, but there was no BSData Regiment-of-Renown intake path; it
  shipped on 2026-09-24, above), and the Stone Lobbas Spearhead (no secondary carries it at
  all). This intake also fixed
  a `discoverWahapediaWarscrollCollection` selector that had silently stopped finding any of the 27
  accepted warscroll collection pages after Wahapedia dropped the `.datasheetsCollated` link block
  site-wide (observed 2026-09-22); it now falls back to the conventional `<faction root>
  warscrolls.html` path the generation adapter already treats as authoritative, matching the
  `/aos4/nav.html` fragment fix in #2005
- the September 2026 Sons of Behemat intake (#1757): the faction battle-profile supplement
  applied its points corrections to the nine carried-over units and superseded the July 2026
  main-document rows it re-published (ten unit rows and, by name, four regiment-of-renown rows);
  the rewritten King Brodd's Stomp Army of Renown (Big/Little roster, Destructive Impulse) is
  recorded from the September 2026 Armies of Renown pack but not applied, because it references
  the battletome keyword architecture no accepted text source carries yet; a provisional watch
  alarms when Wahapedia publishes the battletome pages
- the 2026-09-12 re-pin (#1757): Games Workshop re-published the Sons of Behemat battle-profile
  supplement with corrected 90mm base sizes for Boss-stompers and Rock-hurlers (previously 80mm);
  the re-pin swaps the artifact and its page records with publication identity continuity, and no
  other fact, count, or disposition moved
- zero community-sourced facts: Wahapedia published the battletome-current Ogor pages on
  2026-08-28, and the 2026-08-28b revision completed the faction-scale provisional-to-verified
  swap — the ten supplement units, the sixteen legacy-unit/terrain rewrites, and the whole
  battletome faction package (4 battle formations, 3 heroic traits, 3 artefacts of power, the
  army-wide battle traits, and both lores) now ship from the re-pinned Wahapedia pages, the
  three commit-pinned BSData catalogues and their `communityWarscrollSources` entries retired,
  and canonical identities continued (the supplement units keep their ids; Gluttons keeps the
  identity it adopted from the renamed "Ogor Gluttons" datasheet). Lorai, Child of the Abyss
  completed the same swap at unit scale in 2026-08-01d
- all 63 source-classified Armies of Renown classified as `army-of-renown` roots with replace
  semantics: `excludes` edges suppress the faction's regular rules-choice groups while a root is
  selected, and the root's battle traits apply automatically (issues #1833/#1834/#1844). The 12
  seasonal armies and 12 battletome armies carry official naming evidence (Armies of Renown,
  Battle Profiles, and Rules Updates July 2026); the remaining 39 roots are classified on the
  reviewed `secondary-provisional` evidence tier because the accepted faction pages themselves
  classify the sections (the `h2_ArmyOfRenown` marker or the White Dwarf replace-rules intro) and
  no free accepted official document names them. Generation fails closed in both directions: a
  source-classified group without a reviewed entry, and a reviewed entry targeting an unmarked
  group, are both errors

The accepted current rules come from 27 faction `warscrolls.html` collection pages, 28 faction
roots, and 17 current rules pages. Collection pages contribute 1,074 native faction warscrolls.
Faction roots add 194 Spearhead warscrolls and, because Wahapedia publishes no separate collection
for Endless Spells, 18 universal manifestation warscrolls from that container page. The reviewed
relationship graph offers the universal manifestation lores and warscrolls to all 27 playable
armies while never offering Endless Spells as an army. The rules pages add the general, seasonal,
Spearhead, and reference structures needed for the supported game contexts. The review pins exact
counts and diagnostics so a silent remote-shape change fails generation.

The 13 May 2026 exports remain accepted only for stable faction/publication identities and audit
history. No bulk warscroll, weapon, ability, keyword, organization, or faction-rule row may enter
the live catalog; the strict integrity test enforces that boundary. Current-standard, General's
Handbook 2026-27 (`Scourge of Aqshy`), General's Handbook 2025-26 past season (`Scourge of
Ghyran`), Spearhead, Legends, and historical contexts isolate parallel content. The 2025-26 season
is selectable as a `past-season` context (#2042): its own battlepack content, which also stays in
the historical context, paired with today's standard content. The reviewed `pastSeasonContexts`
boundary decides which historical records join it; the General's Handbook 2024-25 stays historical
only. See [aos4-past-season-2025-26.md](./aos4-past-season-2025-26.md) for the source audit and the
approximation it implies.

The September 2026 core Battle Profiles PDF contributes 1,313 effective facts. Reconciliation
applies official unit size, points, regiment options, notes, and bases to 942 runtime profiles and
records 625 field-level secondary discrepancies (up from 380, because Wahapedia has not yet caught
up to the September 2026 re-pricing on most pages; the 2026-09-30 Ossiarch Bonereapers re-pin
cleared that faction's 27, and the 2026-10-02 Ironjawz collection re-pin cleared 6 more) after upstream parser and normalization corrections. One official unit fact remains
`profile-only` because its current warscroll rules are not available anywhere: The Emberwatch
(Legends). The four September 2026 Battletome: Sons of Behemat units (Ma Maegran, Ancient
Ghyrochs, Boss-stompers, Rock-hurlers) left that state on 2026-09-22, when their rules text
shipped provisionally from the pinned BSData catalogue (issue #1999). Generation preserves a
profile-only fact's exact checksums but does not invent reminders, and the accepted gap is
recorded in the profile-only deviation ledger described below. The
official July 2026 Rules Updates supplies reviewed
ability-text and timing corrections where the accepted secondary pages have not yet caught up.
When an official publication introduces units whose rules no accepted source carries, reviewed
intake — extraction from the official publication itself, or a BSData catalogue on its peer
secondary footing — is the primary path and starts immediately; it is not an option to weigh, and
an official document is never merely reference evidence for content it introduces. Official pages
that introduce no new content remain reviewer evidence and do not invent structured runtime facts.

### The official-first intake gate (#1820)

`profile-only` is a gated state, not a resting state. Every profile-only official unit fact must
carry an explicit reviewed deviation in `data/aos4/reviews/profile-only-deviations.json` — the
faction, unit name, a rationale, a target date, and the recording date. Both strict generation and
`yarn data:aos4:verify:beta` fail closed, naming the unit and its source publication, when:

- a profile-only unit fact has no recorded deviation (any increase beyond the accepted population
  is unaccepted until reviewed), or
- a recorded deviation is malformed or duplicated, or
- a deviation no longer matches any profile-only fact (resolved entries must be removed so they
  cannot shield a future regression).

The deployment workflow runs the beta gate, so a release that would ship a new profile-only unit
stops before S3. The accepted population is one entry: The Emberwatch (Warhammer Legends),
deferred with a rationale referencing its Legends context. The four September 2026 Battletome:
Sons of Behemat units (issue #1999) held deviations until their BSData rules text shipped on
2026-09-22, and those entries were removed. The Rules Radar's
managed issue states this obligation whenever it observes a new or replaced official publication.

The July 2026 Ogor Mawtribes battletome content — ten new units (Redd the Maw, Tyrant on
Glutthorn, Morga the Mighty, Grell Firefist, Gutseers, Cleavers, Gluttons, Hunters with
Sabrefangs, Maulbeast Cavalry, and Maulbeast Raiders), sixteen legacy-unit and terrain rewrites,
and the replacement faction package (formations, heroic traits, artefacts, army-wide battle
traits, and the Lore of Gut Magic and Lore of the Everwinter) — shipped provisionally from three
commit-pinned BSData catalogues between 2026-08-01b and 2026-08-28 (issues #1812, #1828, #1850,
#1880), with official Battle Profiles facts establishing existence, points, unit sizes, bases,
and roster notes, official spellings winning name conflicts, and reviewed `contextOverrides`
retiring the superseded index-era options to the historical context.

Wahapedia published the battletome-current Ogor pages on 2026-08-28 (all three provisional
watches fired the same day), and the 2026-08-28b revision completed the faction-scale
provisional-to-verified swap:

- the re-pinned faction root and warscroll collection pages now supply every Ogor rule as
  ordinary secondary facts; the three BSData catalogues and their `communityWarscrollSources`
  entries retired with the swap, as did the 27 Ogor `contextOverrides` (their index-era target
  records no longer exist on any accepted page) and the two Roving Maw `abilityTextOverrides`
  (the page carries the August 2026 Armies of Renown corrections natively — the machine
  campaign caught the stale overrides mis-applying to the re-numbered fragments and they were
  retired, the Damned Vessel precedent);
- canonical identity continued where it matters: the supplement units, the battletome package
  options, and the replaced datasheets keep their canonical ids (Gluttons keeps the identity it
  adopted from the renamed "Ogor Gluttons" datasheet), while entities whose merged records
  rejoin the Wahapedia CSV export identities returned to their enduring pre-provisional ids —
  the same identity change a provisional swap has always implied (the Lorai precedent), with
  saved armies from the provisional window re-resolving with diagnostics;
- the index-era Ogor content Wahapedia no longer publishes anywhere (index battle traits,
  lores, formations, and enhancement sets) left the corpus with the page that carried it, and
  the superseded-record ledger dropped the 216 replaced index-era datasheet rows;
- the new page also classifies three battletome Armies of Renown (Beastclaw Alfrostun,
  Mawseeker Gollop, Meatfist Mawtribe), reviewed on the `secondary-provisional` tier because no
  free accepted official document names them.

`src/tests/aos4/ogorSupplementProvisional.test.ts` and
`src/tests/aos4/ogorBattletomeFactionPackage.test.ts` pin the completed swap: every unit
resolves with official points and reminders, the package is offered under the page's names, the
faction-only reminder set is exactly the battletome battle traits, and no community attribution
remains. The five BSData/official base-size formatting disagreements remain logged
reconciliation discrepancies resolved official-side.

Every official document is limited to the rules contexts it actually governs. Spearhead,
2026-27 `Scourge of Aqshy`, Legends, and historical `Scourge of Ghyran` records must not leak
across context boundaries merely because they share the Games Workshop downloads catalog.

The strict generation gate and the checksum-bound machine review are green for the current beta
snapshot. See [`aos4-accuracy-review.md`](./aos4-accuracy-review.md) for the review, correction,
verification, and staleness workflow.

### Review lineage: corpus-2026-07-31 and the 2026-08-01 acceptance

`data/aos4/reviews/corpus-2026-07-31.json` was a prepared, not-then-accepted revision carrying the
2026-07-30 review forward plus six ignored dispositions for the illustrative `EXAMPLE SPELL`
(Mystic Shield) and `EXAMPLE PRAYER` (Resurrection) cards that the core rules and the
2024-25/2025-26 General's Handbook pages reproduce to show the ability-card format. They are not
playable abilities, and the universal core-rules wiring was surfacing them as reminders for every
army (customer report 2026-07-31). Sacred Rites is not excluded ("All PRIESTS know the following
prayer"), and the Ascension page's Mystic Shield and Resurrection are genuine Path rank rewards on
an already reference-only page, so they stay.

Because the accepted 2026-07-30 immutable artifact cache was no longer available and live
Wahapedia bytes had drifted from the pinned checksums, that revision was accepted through a fresh
candidate acquisition instead of an offline replay: the 2026-08-01 snapshot re-pins every source
(all 13 exports and 157 official PDFs were byte-identical; 65 Wahapedia HTML pages drifted),
carries the corpus-2026-07-31 dispositions forward, and additionally reviews the drift: a new
reference-only historical "Standard Bearers" section on the General's Handbook 2025-26 page, three
Skaven Devious Machinations heroic-trait renames matching the official July 2026 Scourge of Aqshy
Skaven document, a Wahapedia `{Army)` timing typo fix on Cursed Stele, and Wahapedia catching up
to the official Thyrielle's Zephyrites HERO-keyword removal (which retired the reviewed keyword
override). `src/tests/aos4/coreRulesExampleAbilities.test.ts` guards the exclusion list and proves
the shipped selection graph drops exactly the example cards.

The 2026-08-01b revision extends that snapshot on the same acquisition: it adds the two
commit-pinned BSData catalogues and the `communityWarscrollSources` review entries that ship the
Ogor supplement units and Lorai under the then-current fallback-tier source policy, since
superseded by the peer-secondary policy in the Source policy section. Every Wahapedia and Games
Workshop artifact is byte-identical to the 2026-08-01 pins.

The 2026-08-01c revision extends 2026-08-01b the same way for the battletome roster options
(beta report #1828): it adds one commit-pinned BSData faction catalogue, the `factionOptions`
scope on a new community source entry, and the reviewed `contextOverrides` that retire the
superseded index-era options to the historical context. Every other artifact is byte-identical
to the 2026-08-01b pins.

The 2026-08-01d revision completes the first provisional-to-verified swap: the accepted Stormcast
Eternals collection page carries Lorai, Child of the Abyss's full datasheet, so her Wahapedia
rules replace the BSData transcription, retiring the Stormcast library catalogue and its
community source entry. Her keyword line names Idoneth Deepkin and The Blacktalons rather than
Stormcast Eternals, so the intake introduced the reviewed `adoptedWarscrolls` mechanism: a
`currentWahapediaHtml` entry that names the collection page and datasheet, cites the official
Battle Profiles record establishing her roster home, and fails closed if the datasheet stops
matching exactly one non-native page. Every other artifact is byte-identical to the 2026-08-01c
pins. Note that a provisional swap replaces canonical identities: an army document that selected
the provisional entity resolves it with a diagnostic and reselects the verified one.

The 2026-08-01e revision classifies the 12 official Armies of Renown (beta direction in #1834,
correctness bug #1833) on the same artifacts and manifest: all 24 pages of the accepted official
Armies of Renown document become reviewed source records, and the new `armiesOfRenown` review
input names each army's faction-page root. Generation types those roots `army-of-renown`, hangs
their subgroups behind the root (battle traits auto-included, enhancements offered), and emits
`excludes` edges so selecting an army suppresses the faction's regular battle traits, formations,
enhancements, and lores — the official replacement semantic. Canonical identities are unchanged;
only group typing and the relationship graph moved. `src/tests/aos4/armiesOfRenown.test.ts` pins
the classification, the replacement, and the #1833 regression.

The 2026-08-01f revision extends the classification to every battletome and White Dwarf (Legends)
Army of Renown (issue #1844) on the same artifacts and manifest. The Wahapedia faction-page
decoder now captures the source's own classification — the `h2_ArmyOfRenown` marker before a
section heading, or the White Dwarf replace-rules intro sentence — as a derived flag outside the
hashed record value, so record identities are unchanged. Forty-eight new `armiesOfRenown` entries
classify the source-marked roots: twelve on official naming evidence (Battle Profiles pages 3-4,
24, and 38; Rules Updates pages 4, 6, 12, 37, 39, 48, 53, 56, 69, and 73-74, which became
reviewed source records), and thirty-six on the new `secondary-provisional` evidence tier, an
extension of the then-standing three-tier source policy (since flattened to the two-tier
peer-secondary policy, 2026-08-18) for classifications the secondary source makes
explicitly while no free accepted official document names the army. The Lords of the Clan entry
preserves an official discrepancy: Battle Profiles page 24 lists it as a 0-point battle formation
of Battletome: Sylvaneth while the accepted transcription is an explicit replace-rules Army of
Renown. Generation now fails closed on any source-classified group without a reviewed entry, so a
new Army of Renown appearing on a faction page can never again decode as a generic content group
(the #1844 bug class). The White Dwarf armies decode in the Legends context and surface under the
masthead dropdown's Legends group header. `src/tests/aos4/armyPackageTriage.test.ts` pins the
retirement of the interim builder triage this revision replaces.

The 2026-08-02 revision completes the Ogor battletome faction package on the same acquisition
(Discord beta report: index-era Trampling Charge, Unrelenting Hunter, and Call of the Blizzard
still presented as current). It adds one commit-pinned BSData catalogue — the shared `Lores.cat`
at the already-accepted `a882188b` commit — carrying the Lore of Gut Magic and Lore of the
Everwinter transcriptions the faction catalogue only links to (the prior "dangling links" finding
was a provisional-watch coverage gap; the watch config now carries the battle-trait sentinels and
drops the satisfied BSData lore watches). The `communityWarscrollSources` scopes grow three
entries: the two lores (each a `spell-lore`/`prayer-lore` option pinned to its exact faction-page
type record) and the army-wide battle traits (a `battle-trait` option carrying the four battletome
trait abilities subtype-less on the faction's mandatory Battle Traits type). Reviewed
`contextOverrides` retire the index-era battle traits and lores to the historical context. Every
Wahapedia and Games Workshop artifact is byte-identical to the 2026-08-01 pins.

The 2026-08-16 regeneration (beta report: two "Devious Machinations" heroic-trait options in the
Skaven builder) is a generation-logic change on the same artifacts, manifest, and review. The
2026-08-03 snapshot's faction pages carry both a battletome enhancement table and the General's
Handbook 2026-27 replacement section under the same table name — 18 tables across 18 factions —
and generation offered both in the seasonal context because a `standard` section spans the current
and seasonal contexts. Generation now applies the replacement structurally: a standard subtype
(and its abilities) drops the seasonal context whenever a seasonal subtype shares its faction,
parent group, and name, with reviewed `contextOverrides` still outranking the rule. The importer
names the boundary when a roster carries a replaced battletome enhancement instead of reporting it
unknown. `src/tests/aos4/seasonalEnhancementSupersede.test.ts` pins a corpus-wide invariant — no
faction offers two identically named groups of one category in the same context — and the machine
review recertified as `aos4-corpus-2026-08-03-machine-r4` (72 fresh pairs, r3 evidence reused);
`aos4-corpus-2026-08-18-machine-r1` superseded both, `aos4-corpus-2026-08-25-machine-r1`
superseded it in turn, `aos4-corpus-2026-08-25b-machine-r1` followed, `aos4-corpus-2026-08-28-machine-r1` came next, and `aos4-corpus-2026-08-28b-machine-r1` is current.

The older `candidate-*`, `cohort-*`, and `official-rules-*` reports are provenance for the review
journey. Their `blocked` or `candidate-review-required` statuses describe pre-acceptance inputs, not
the current runtime.

## Source policy

Sources form a two-tier hierarchy, with one narrow exception below it:

1. **Official Games Workshop publications are authoritative.** Use the newest applicable
   publication; it wins every conflict with either secondary.
2. **Wahapedia and BSData are co-equal preferred secondaries.** (BSData suspended: since corpus
   2026-11-17, #1757, `BSData/age-of-sigmar-4th` is gone after the Games Workshop DMCA notice of
   2026-11-12, the corpus pins no BSData file, and `data/aos4/radar/config.json` disables its lane
   with `bsData.status: "disabled"`. Re-enabling it needs a reviewed decision and a new baseline
   review; nothing re-enables it automatically.) Use
   [Wahapedia's AoS 4 exports](https://wahapedia.ru/aos4/the-rules/data-export/) and bounded
   current faction pages, and commit-pinned catalogues from
   [BSData/age-of-sigmar-4th](https://github.com/BSData/age-of-sigmar-4th), as the coherent
   secondary datasets for discovery, joins, and coverage. Either may supply accepted rules text as
   fact.

3. **One pinned community transcription, for Battletome: Seraphon only (#2126).** The owner approved
   `opengameproject/aos-data` at commit `3a8843cce23540eb79f9323b93c46b870e9ee84a` on 2026-12-08, below
   Wahapedia. It reuses the BSData adapter but is not BSData, does not re-enable the radar lane, and
   is shown to players as a provisional community transcription. A different commit, faction or
   repository needs a new owner decision. Retired in corpus 2026-12-11b (#1757): the Wahapedia
   Seraphon pages of 2026-12-09 print the battletome, and the corpus pins no `aos-data` file.

BSData was raised from fallback to peer secondary by owner decision (2026-08-18, see
[#1757](https://github.com/daviseford/aos-reminders/issues/1757)), superseding the three-tier
policy of 2026-08-01 ([#1812](https://github.com/daviseford/aos-reminders/issues/1812)) and its
2026-08-02 extension ([#1850](https://github.com/daviseford/aos-reminders/issues/1850)). Most of
the former fallback conditions no longer gate intake: community-transcribed rules no longer wait
on Wahapedia's absence, are no longer treated as provisional, and carry no pending-verification
obligation. BSData edits are accepted as fact. One admission condition remains enforced: every
`communityWarscrollSources` entry must still name at least one establishing official source
record — the validator rejects an entry without one (see Migration status below). Alignment with BSData also has value in itself, since it underpins much of the wider AoS
tool ecosystem.

Peer standing changes which source may be believed, not the evidentiary discipline every source
owes. Both secondaries remain subject to:

- **Official precedence.** Neither secondary overrides an official fact, and neither supplies
  battle-profile values (points, unit sizes, bases, roster notes) that officialdom already
  provides. Official spellings win every name conflict.
- **Immutable pinning.** BSData bytes are pinned to a full commit SHA and Wahapedia bytes to a
  retrieved artifact checksum, with per-record checksums, so every accepted fact replays exactly.
- **Reviewed intake.** Nothing enters the corpus without the candidate → review → accept →
  generate → certify cycle below. Peer standing is not automatic ingestion, and the Rules Radar
  still produces evidence rather than acceptance.
- **Reconciliation on disagreement.** Where the two secondaries disagree and no official
  publication settles it, the reviewer picks one, records the rationale, and preserves the
  competing fact — neither silently overwrites the other.
- **Attribution.** Wahapedia-derived features retain `Powered by Wahapedia`; BSData-derived facts
  retain their repository, branch, and commit in the reminder source links.

A `communityWarscrollSources` review entry names the official records that establish its
content (a hard admission requirement the validator still enforces — see Migration status
below), and may replace superseded secondary text through a per-unit
`replacesSourceRecordId` pin — the community record adopts the replaced datasheet's canonical
identity so saved armies and share links keep resolving, the stale rows are dispositioned
superseded, and the merge fails closed on an unknown pin, a non-standard-context record, or an
official-name mismatch. Under the new policy the replacement machinery is a review tool rather
than a fallback-only escape hatch.

**Migration status.** The enforcement code still implements the superseded three-tier gate: a
`communityWarscrollSources` entry must carry `policyTier: 'community-fallback'`,
`status: 'provisional-pending-official-verification'`, a title matching `/provisional/i`, a
non-empty `verificationCondition`, and at least one establishing official source record
(`src/aos4/generate/corpus.ts`; `src/aos4/data/bsdata/merge.ts` enforces the same gate at its
throw sites when merging community facts). Since the 2026-08-28b revision retired the last Ogor
entries the accepted review carries none, so the legacy vocabulary constrains only future
community intakes; treat the wording as legacy, not as a live obligation to re-verify.

Other sources may identify gaps but must not silently override either tier above them.

Every accepted fact must retain:

- publisher, authority, title, edition, language, version, and effective date when known
- source URL, immutable artifact checksum, byte length, and retrieval time
- page, row, section, or document locator and record checksum
- applicable rules context
- transformation, diagnostic approval, disposition, or override rationale

Wahapedia-derived features retain `Powered by Wahapedia`. Raw PDFs, exports, and extracted page
text stay under ignored `.cache/aos4/`; Git contains structured reviewed facts, manifests, and
generated application data only.

## Rules Radar

When an alarm email or managed-issue update arrives, follow
[`aos4-rules-radar-alarm.md`](./aos4-rules-radar-alarm.md); this section describes how the sentinel
works and records the reviews it has produced.

The Rules Radar is a quiet, official-first source-change sentinel. The workflow checks Games
Workshop daily at minute 17 and checks Wahapedia plus BSData weekly at minute 43. A BSData lane the
config marks `disabled` (since 2026-11-17, #1757) makes no request and reports no events. A changed
Wahapedia sentinel expands to the existing bounded full observation before candidate evidence is
prepared. Within the Rules Radar, BSData is a change signal; BSData bytes enter a candidate only
through the reviewed intake above, commit-pinned and checksum-pinned, never through radar
automation. The Wahapedia sentinel reads the faction and rules-page locators from the site
navigation, which Wahapedia serves as the JS-loaded `/aos4/nav.html` fragment (announced by
`#siteNav[data-nav-src]`) rather than inline page markup; the parse fails closed with an
operational event when it finds no faction or rules pages, so a navigation markup change cannot
surface as phantom page removals (the 2026-09-15 alarm, see the runbook's worked reviews).

The companion **AoS 4 Provisional Watch** workflow (`aos4-provisional-watch.yml`, daily at
14:07 UTC) checks the concrete pages that would corroborate or contradict the corpus's
community-sourced content — the Wahapedia pages named by each `communityWarscrollSources`
verification condition, plus the moving BSData files for transcriptions the corpus does not yet
carry. Since BSData became a peer secondary the watch is a disagreement-and-coverage sentinel
rather than a pending-verification queue: a hit starts a reconciliation, not a mandatory
replacement. The reviewed sentinel list is `data/aos4/radar/provisional-watch.json`; a hit
comments once per finding-set on the tracking issue (deduplicated by a fingerprint marker) so the
standard candidate intake can run. Like the radar, the watch is evidence, not acceptance. Run it
locally with `yarn data:aos4:radar:watch-provisional --output <new-directory>`. The list holds one
watch, `wahapedia-khazalite-holds-faction` (#2087); `bsdata-khazalite-holds-main` fired on
2026-11-07 when BSData merged its `khazalite-holds` branch and retired with corpus 2026-11-10. The three Ogor watches fired on 2026-08-28 and retired with the
2026-08-28b intake; the four BSData `main` file watches fired on 2026-09-23 when BSData merged the
`gargants` branch, and retired; and the two Wahapedia watches for #1999 (the Sons of Behemat
faction page, and Krong the Club on the Blades of Khorne collection page) fired on 2026-09-25 and
retired with the 2026-09-25 revision. Wahapedia now publishes Krong on every inclusion faction's
collection page, so the next re-pin of any of those 24 pages meets a second Krong transcription
and must pick one source (its extra Legion of the First Prince inclusion entry is the recorded
disagreement).

Scheduled workflows run only from the repository's default branch, so the Rules Radar becomes
active when Version 6 reaches `master`. Immediately after launch, first run `AoS 4 Rules Radar`
manually with `source: all` and `report_only: true`. Inspect the uploaded lanes, report, event
counts, fingerprints, URL lists, and managed issue body — including `alarm.json` (a report-only
run records `send: false` with reason `report-only dry run`). Then inspect the first daily and
weekly scheduled runs before relying on issue lifecycle automation, and once the
`SMTP_USERNAME`/`SMTP_PASSWORD` secrets are configured, verify the first live material alarm
email actually arrives.

For a local report-only smoke run, use a new output directory:

```powershell
yarn data:aos4:radar:observe `
  --source all `
  --output .cache/aos4/radar/manual-observation
yarn data:aos4:radar:observe-bsdata `
  --output .cache/aos4/radar/manual-observation
yarn data:aos4:radar `
  --lane .cache/aos4/radar/manual-observation/games-workshop-lane.json `
  --lane .cache/aos4/radar/manual-observation/wahapedia-lane.json `
  --lane .cache/aos4/radar/manual-observation/bsdata-lane.json `
  --output .cache/aos4/radar/manual-report `
  --report-only
yarn data:aos4:radar:notify `
  --report .cache/aos4/radar/manual-report/report.json `
  --output .cache/aos4/radar/manual-report/managed-issue-body.md
```

`data:aos4:radar:notify` is mutation-free unless `--notify-github` is explicit. Only that opt-in
path reads `GITHUB_TOKEN`. Scheduled non-report-only runs maintain one labeled, assigned issue:
new or changed source lanes update it, unresolved lanes survive partial observations, and clearing
the final lane closes it. Operational failures remain separate from material rules-source changes,
notification is attempted after candidate failures, and the workflow still ends in failure.

On top of the managed issue, non-report-only runs send a loud material alarm email to the
maintainer (`aosreminders@gmail.com`, subject prefix `🚨 AoS Rules Radar`) over SMTP via
`dawidd6/action-send-mail`, authenticated by the `SMTP_USERNAME` and `SMTP_PASSWORD` repository
secrets (a Gmail app password on `smtp.gmail.com:465`). The alarm fires only when issue
synchronization observes *new material state*: the decision keys on the report's material
fingerprint — the material events only, not the aggregate fingerprint — so a re-run that observes
the same state, or one where only transient operational events churn beneath an unchanged material
event, does not re-alarm. Report-only runs never send, and missing or blank SMTP secrets skip the
send with a warning rather than failing the run, so a notification-config gap never masks the
radar's own result. The email body carries the per-lane material events and links to the managed
issue, workflow run, and curated artifacts; the decision and the exact subject and body are
uploaded as `alarm.json`, `alarm-subject.txt`, and `alarm-body.md` beside the report. Operational
failures keep their own separate channel — the workflow failure email — so the material alarm
keeps meaning exactly one thing.

The issue body contains a machine state marker. If notification reports a malformed machine state,
do not guess at or partially edit its encoded value. Compare the issue with the uploaded
`managed-issue-body.md`. Either restore the complete uploaded managed body or remove the Rules Radar
marker from the corrupt issue and close it so the next enabled run can create a clean managed issue.
Resolve duplicate marker-bearing issues before retrying.

The durable configuration is `data/aos4/radar/config.json`. A BSData signal is resolved only after
reviewing its `.cat`/`.gst` diff against official sources. If the signal is understood, update
`bsData.baselineSha` to the reviewed commit and `baselineReviewedAt` to the review instant in a
normal PR. Likewise, accepted Games Workshop or Wahapedia baselines change only through the
candidate-review-accept-generate-certify process below.

Its `acceptedManifestPath` and `sourceClassificationsPath` are the Games Workshop lane's baseline
and must move with every accepted snapshot. The config only proves those paths exist, so a
superseded pointer reports each publication the intake accepted as a new one and each publication
it replaced as removed — a full lane of material events with nothing to intake behind them.
`src/tests/aos4/rulesRadarCompare.test.ts` fails when either pointer is not the newest reviewed
file of its kind.

A BSData review starts by locating the corpus's own pins inside the signalled range, because the
radar baseline and the accepted pins move independently: the accepted artifacts are pinned per file
at their own commits, so most of a signalled range is usually content a prior intake already
reviewed. Compare each pinned file's blob at its pin against the same path at the observed head —
identical blobs mean no accepted byte moved and the review reduces to the remainder. The
2026-08-04 review (`0d3eb56f` → `f6363c26`, issue #1757) is the worked example: all three pinned
Ogor catalogues were byte-identical at head, the cross-faction points changes matched official
facts the corpus already applied from the July 2026 Battle Profiles, and most remaining lines were
apostrophe re-escaping.

The 2026-08-18 review (`f6363c26` → `301477a3`, same issue) is the counter-example, where the
reduction does not apply: `Ogor Mawtribes.cat` was byte-identical at head, but `Lores.cat` and
`Ogor Mawtribes - Library.cat` both moved. Normalizing the wholesale CRLF→LF and `'`→`&apos;`
churn (`&apos;` and `'` decode identically, so escaping alone never moves a record checksum) left
a handful of real edits: in the library, one shipped correction — Thundertusk Beastriders'
`Chilling Onslaught` gaining the missing word in `subtract 1 from hit rolls` — plus three
indentation fixes; in `Lores.cat`, a Khorne summon range, an `Ability (Spell)` → `Ability (Prayer)`
retype, and two Champions of the Arena prayer fixes, none of them inside the two Ogor lores the
corpus takes from that file. Corrections to factions the corpus does not source from BSData still
need their own reviewed intake before they ship — peer standing makes BSData believable, not
automatically ingested.

The 2026-08-25 review (`301477a3` → `d7377e94`, same issue, the first alarm delivered by email) is
the small case: 21 files moved upstream, but the two catalogues pinned at `a882188b` were outside
the range, `Lores.cat` was a CRLF rewrite carrying two typo fixes in non-Ogor lores, and the Ogor
library's ~6,500 changed lines were a new "Anvil of Apotheosis: Ogor Mawtribes Hero" custom-hero
package plus roster-builder wiring for the three Ogor Armies of Renown. Inside the shipped scope
exactly one record changed: the Mawpit's `Hungry Sinkhole` Declare, corrected from "that you have
already picked to be a sinkhole" to "that you have **not** already picked". The same commit also
attached `NON-GUTBUSTERS` / `NON-MAWSEEKERS` / `NON-BEASTCLAW` category links to most Ogor units;
those are builder constraint categories, not printed keywords, so the BSData extractor now drops
`NON-*` category links rather than shipping them as warscroll keywords.

The 2026-08-29 review (`d7377e94` → `a3b951c6`, same issue) is the emptiest case yet, and the
first since the corpus stopped pinning any BSData file (the 2026-08-28b swap retired all three
catalogues): with no pins inside the range, the review reduces entirely to a disagreement check
against the shipped Wahapedia facts. Normalizing CRLF churn left four changed lines across the
two files — a `.gst` revision bump plus one roster-builder condition swapping a childId inside
an or-group, and an Ogor library revision bump plus a cosmetic `Color` attribute (Red→Orange).
No `characteristic` moved anywhere, so nothing the corpus ships is contradicted and the baseline
advanced without an intake.

The 2026-08-25b review is the Wahapedia counterpart, raised by the post-merge radar run the same
day: `Last_update.csv` moved to 2026-08-25 14:30 and 51 of the 85 accepted Wahapedia artifacts
changed, every CSV export included. Every publication the new `Source.csv` rows cite was already
pinned in the accepted manifest, so this was Wahapedia's bulk export catching up to the reviewed
faction pages and to official July 2026 publications the corpus already applied. Decoded and
diffed by table, 1,224 of the changed ability rows were tooltip-anchor markup churn and 203 were
real text changes; after generation the runtime delta was 33 ability and 15 weapon corrections
(Hedonites of Slaanesh and Cities of Sigmar battletome text, plus Rules Updates errata elsewhere),
12 renamed abilities, and 28 newly cited publications. Two reviewed decisions carried it: the
export blanked the Legends `source_id` of three Hedonites heralds that Battle Profiles page 68
still lists under Warhammer Legends, so `legendsWarscrollOverrides` keeps them in the Legends
context; and Wahapedia re-numbered 786 rows (Scourge of Aqshy datasheets, faction-ability groups,
their abilities and weapons), whose new aliases were attached to the existing canonical entries
rather than minting new identities, so saved armies keep resolving.

The 2026-08-28 review answered the radar's 2026-08-27 Games Workshop batch: eleven material
events, all real. Games Workshop re-published five pinned documents at new URLs on 2026-08-26 —
the Rules Updates (a new August cycle), Faction Pack: Fyreslayers, and the Scourge of Aqshy
packs for Daughters of Khaine, Hedonites of Slaanesh, and Seraphon — and delisted the Faction
Pack: Hedonites of Slaanesh its December battletome had superseded. Each replacement carries
errata: the DoK Shadow Lariat friendly/enemy correction, the Hedonites Eruption of Fury reword,
the Seraphon Saurian Ambush reserve clause, the Fyreslayers Emergence plural fix, and a
restructured Rules Updates document (75 pages, new Ogor Mawtribes battletome section). The five
new artifacts alias onto their existing publication identities; the delisted pack was unpinned
(reference-kind evidence, nothing outside its own entry cited it). Sixteen reviewed Wahapedia
faction pages had drifted from their 2026-08-25 pins because Wahapedia incorporated the same
errata; they were re-pinned at verified fresh bytes, which carried the four ability-text
corrections into the runtime directly and retired the Damned Vessel ability-text override the
August document's re-wording had invalidated. The same revision replaces the 2026-08-16
seasonal-supersede generation rule: "Using the Scourge of Aqshy Rules" (eng_30-06) states a
seasonal enhancement table is picked "instead of other such tables available to your faction,
not in addition to" — a per-pick exclusivity, so both same-named tables now stay offered in the
seasonal context (18 battletome tables and their 54 enhancements restored, #1979) and the
builder disambiguates them under a season group header.

The 2026-08-28b revision answered the three provisional-watch alarms of 2026-08-28 (issues
#1812, #1828, #1850): Wahapedia published the battletome-current Ogor Mawtribes pages, so the
revision re-pins the two Ogor pages at verified fresh bytes and completes the faction-scale
provisional-to-verified swap described in the intake gate section above. Every export and every
other page is byte-identical to the 2026-08-28 pins; the three BSData catalogues left the
manifest with their retired community source entries, and all three watches retired from the
provisional-watch configuration.

The 2026-09-22 review (`a01c6610` → `d989a15e`, same issue, 4 commits, 133 catalogues) is another
baseline-only case: a whole-repo editor reformat (CRLF→LF, attribute and section reorder,
mixed-content tail reorder) left 129 of 133 paths unchanged after canonical XML normalization. The
remaining four carry three Wahapedia-sourced corrections the runtime already ships (Cities of
Sigmar's allied Auric Hearthguard Magmapike and Vulkyn Flameseekers renames, the Disciples of
Tzeentch Lord of Change summon range, and the Fyreslayers Auric Runesmiter Emergence plural) and
one Regiments of Renown roster condition re-pointing The Pustules force entry. The `gargants`
branch pin (`2b7df92f`, #1999) already sits on the reformat commit (merge base `f26d7215`) and
carries the same Pustules fix, so it incorporates this range for all three accepted files
(`Lores.cat`, `Sons of Behemat - Library.cat`, `Sons of Behemat.cat`); no accepted byte moved and
nothing is adoptable from the signal, so the baseline advanced without an intake.

The 2026-09-23 review (`d989a15e` → `8836d9f9`, #1999) is the first range the baseline did **not**
advance over. All four `bsdata-main-*` provisional watches fired when BSData squash-merged the
`gargants` branch into `main` (BSData PR #1359) and deleted the branch; the `2b7df92f` commit pin
stays immutable and fetchable by SHA. The range is one commit and 33 files (31 modified, 2 added).
The accepted pins held: `Sons of Behemat - Library.cat` is byte-identical at the pin and at
`main`, and `Sons of Behemat.cat` and `Lores.cat` differ only outside the consumed scopes (three
Cracked Heels lines, a `revision` attribute, two Summon Shyish Reaper range copies, the Mawpit
exclusion the runtime already ships, and two Blazing Impetus copies). But the squash also carried
BSData's own implementation of the Games Workshop September 2026 update, published the same day
(Rules Updates September 2026, new core Battle Profiles, six re-published Scourge of Aqshy packs, a
Cities of Sigmar battletome supplement, and a Spearhead pack; ten new and ten removed official
downloads). Checked against the shipped runtime and the new official Rules Updates and packs, it
changes records the corpus ships from Wahapedia in Helsmiths of Hashut (four battle formations), Ossiarch
Bonereapers, Nighthaunt, Cities of Sigmar, Slaves to Darkness, Soulblight Gravelords, Idoneth
Deepkin, Disciples of Tzeentch, the seasonal Fyreslayers Blazing Impetus, and the seasonal Sons of
Behemat content (Always On Guard's `MEGA-GARGANT` becomes `BIG`, the Scourge of Aqshy Gatebreaker
and Mancrusher move to `BIG`/`LITTLE`). Separately, the pinned official *Regiments of Renown – Sons
of Behemat* pack (`a5030c64`, pages 1–4, accepted as reference since 2026-09-10) already prints
rewritten abilities for Odo Godswallow, Bundo Whalebiter, One-eyed Grunnock and Big Drogg
Fort-Kicka, which the runtime still ships in their earlier wording. Summon Shyish Reaper's two
Army-of-Renown lore copies (9" in runtime, 12" on BSData) stay unresolved: the August and September
2026 errata change only the battletome Manifestation Lore. Because shipped records changed, this
is the "official or Wahapedia record the corpus ships changed" outcome, not a baseline-only one:
`bsData.baselineSha` stays at `d989a15e` until the official September 2026 intake cycle reconciles
those records. The four fired BSData watches retired with their purpose served (the re-point
question is answered: the pin stands until that cycle), and the per-file reduction is summarized
on #1999. The 2026-09-23 official intake (corpus 2026-09-23) reconciled part of those records and
left the rest recorded on #1999 (the errata the machine review cannot verify, the changes outside
the override vocabulary, and the four Sons of Behemat regiment rewrites), and the range has since
grown to `d1f97bc9` (one Nighthaunt commit). The baseline was held at `d989a15e` until an
evidence-backed, owner-approved disposition; it never moves mechanically.

The 2026-09-24 review (`d989a15e` → `d1f97bc9`, #1757, 2 commits, 33 files) is that disposition,
approved by the owner. The only commit not covered by the 2026-09-23 reduction, `d1f97bc9`, changes
one Pyregheists category link from `CHAMPION (1/8)` to `CHAMPION` in `Nighthaunt - Library.cat`, a
Wahapedia-sourced faction whose runtime warscroll already carries `CHAMPION`. The four pinned files
are unaffected: `Regiments of Renown.cat` is blob `c4379f8b` at its `8836d9f9` pin and at
`d1f97bc9`, `Sons of Behemat - Library.cat` is blob `600ea8c9` at its `2b7df92f` pin and at
`d1f97bc9`, and `Sons of Behemat.cat` and `Lores.cat` did not change after `8836d9f9`. The baseline
advanced to `d1f97bc9` with no accepted, generated, or certification product changed. Advancing it
records only that this BSData range was reduced; it does not certify that the shipped rules match
the September 2026 official publications. The official-source discrepancies the range surfaced
(the errata the machine review cannot verify, the changes outside the override vocabulary, the four
Sons of Behemat regiment rewrites, and the rest listed there) stay open on #1999 and can only
enter the runtime through an official-first candidate cycle, never from this signal.

The 2026-09-29 review (`d1f97bc9` → `17bcc13a`, #1757, 2 commits, 93 files, material fingerprint
`34348f11`) held the baseline again. `4ac427f0` (BSData PR #1368) is BSData's implementation of the
September 2026 core Battle Profiles: 384 cost updates by its own count, the "can now be reinforced" and new
regiment-role wiring, and newly paid enhancements, all roster-builder plumbing. `17bcc13a` fixes two
lore and Soulblight typos. The one accepted pin is unaffected: `Regiments of Renown.cat` moved from
blob `c4379f8b` to `4aa664b7`, but only in a `revision` attribute and two timing typos on Da Kountin'
Krew (Snatch 'Em Up!) and Casket of Resurrections (Dark Resurrection). Both are Wahapedia-sourced
regiments whose runtime timing already reads `Once Per Turn (Army)`. `extractBsDataRegimentsOfRenown`
over both blobs gives identical Krong the Club facts once the artifact-derived `sourceRecordId`,
`factChecksum` and nested `recordChecksum` values are masked. Every other characteristic change
(Blades of Khorne, Bonesplitterz, Helsmiths, Lumineth, Slaves to Darkness, Soulblight) is a September
Rules Updates erratum the runtime already ships. The exceptions are content the runtime does not
carry (the core Obscuring terrain rule, Path to Glory) and the recorded Scourge of Aqshy Gatebreaker
gap. BSData's points do not override official ones. The runtime keeps Khainite Shadowstalkers at 130,
as page 8 of the pinned `952d1251` Battle Profiles prints it, where BSData now says 100.

Checking those claims against the official side surfaced discrepancies that are not recorded on
#1999. The September core Battle Profiles marks removed text with a strikethrough line, and the
pdf.js extraction reads struck text as live. The runtime ships 33 struck "This unit cannot be
reinforced." notes, one struck "can join an eligible regiment as a Favoured Spawning" note (Scourge
of Aqshy Saurus Scar-Veteran on Aggradon), and the page 59 Stumblefoot Gargant Regiment of Renown
row printed `DELETED`, which still anchors a selectable content group. The Scourge of Aqshy Vengorian
Lord's Frenzied Surge also keeps `RAMPAGE`, although the rewrite on Rules Updates page 33 and the
Scourge of Aqshy Soulblight Gravelords pack page 3 print no keyword. BSData's extension of the
Summon Unholy Reliquary erratum (Rules Updates page 70, Manifestations of the Grave) to the Knights
of the Crimson Keep lore copy is BSData's own reading and is not adoptable from the signal. As on
2026-09-23, the range exposes shipped records the current official text contradicts, so
`bsData.baselineSha` stays at `d1f97bc9` until the owner approves a disposition or an official-first
cycle reconciles them. No accepted, generated, or certification product changed.

The owner chose the official-first cycle, and corpus 2026-09-29 (#1757) corrects all four against
the pinned September 2026 bytes. The battle-profile extractor now reads the page's stroked
horizontal paths and drops text a thin rule crosses at its midline. It records a struck unit note as
`struckNotes` on the fact, and requires a `DELETED` marker beside any struck row value (and struck
text beside any marker), or it fails closed. Page renders and drawing operators agree on 47 struck
lines in the document: the 33 reinforcement notes, the three-line Favoured Spawning note, and the 11
cells of the Stumblefoot Gargant row. A reinforcement restriction the official row strikes now
clears the Wahapedia `noReinforced` flag, which still printed it. Stumblefoot Gargant and its three
regiment abilities move to the historical context through reviewed `contextOverrides` citing
Battle Profiles page 59 and the deleted Rules Updates page 31 erratum. A regiment's membership edge
now takes the regiment's own contexts, so the historical overlay still brings its Mancrusher
Gargant, and a faction's offer of a regiment keeps the historical context when the faction is fielded
in current play even if it has no historical content of its own, so all 25 inclusion factions still
offer it (Beasts of Chaos and Daughters of Khaine lost the offer to a plain context intersection
until PR #2025's review). A saved, cloud or shared army that already held the regiment re-derives
its overlay flags on load, so its reminders survive the move. Frenzied Surge loses `RAMPAGE` through the first remove-only `abilityKeywordOverrides`
entry; the machine review accepts a removal only when the cited official text reprints the ability
under its heading with no `Keywords` strip naming it. A `contextOverrides` entry that targets no
accepted record now fails generation. The Rules Updates also strikes its Sons of Behemat battle
trait, artefact, Mega-Gargant and Kragnos errata (pages 27-28) and the Stumblefoot erratum (page 31),
and no accepted override cites any of them. Every other pinned official PDF was scanned with the
same detector. Its few hits there are timing-bar and box edges, confirmed live in renders, and none
of those documents feeds battle-profile extraction. The official page-text records keep struck
text, so their checksums and citations do not move. The baseline stayed at `d1f97bc9` through that
cycle: advancing it to `17bcc13a` was a separate owner decision, and no radar dispatch was run.

After corpus 2026-09-29 (PR #2025) merged, the owner approved advancing the baseline over the same
range (#1757, `d1f97bc9` → `17bcc13a`, 2 commits, 93 files, material fingerprint `34348f11`).
BSData `main` was still `17bcc13a` when this was re-checked on 2026-09-29, and a live report-only
run showed no Games Workshop or Wahapedia events. Every changed `characteristic` in the range was
checked again against the shipped runtime. The one accepted pin still reads blob `c4379f8b` at
`8836d9f9`, so no accepted byte moves. The two timing typos fixed at the observed head are ones
the runtime's Da Kountin' Krew and Casket of Resurrections already print correctly. The
2026-09-29 review listed a Scourge of Aqshy Gatebreaker gap, but that entry was out of date.
`Sons of Behemat - Library.cat` in this range carries BSData's version of the September rewrite:
`BIG`, Health 25, Control 10, the Fortcrusha Flail ability with its Calamitous Sweep and Crushing
Blow profiles, the Battle Damaged text, and a `Once Per Battle (Army)` It's Goin' Down. Corpus
2026-09-25 already ships every one of those values. The other changes are the Blades of Khorne
Sigil of Doom, Blood-drenched and Scarring Blade text, the Bonesplitterz War Boar `Companion`
(shipped under Legends), the Slaves to Darkness Oracular Visions, the Lumineth Sanctum of Amyntok,
the Helsmiths Ashen Smog, and Frenzied Surge losing `RAMPAGE`. The runtime already ships each of
them. The Gloomspite Wall Crawler and Emberstone Vault changes belong to a custom-hero package and
to Path to Glory, and the runtime carries neither. BSData's Khainite Shadowstalkers 100 points and
its Knights of the Crimson Keep copy of Summon Unholy Reliquary are still BSData's own readings.
Neither is adoptable from the signal, and the runtime keeps the official 130 points and its
current Crimson Keep lore text. The baseline advanced to `17bcc13a` with no accepted, generated, or
certification product changed. As on 2026-09-24, this records only that the BSData range was
reduced. The items still open on #1999 are not cleared by it: the remaining Sons of Behemat
regiment rewrites the official Regiments of Renown pack prints, Summon Unholy Reliquary, and the other
recorded September discrepancies. They can enter the runtime only through an official-first
candidate cycle.

Radar output is evidence, not acceptance. Automation may acquire source-scoped candidate bytes and
compact manifests, but it never accepts a source, edits reviewed inputs, regenerates runtime data,
or updates the beta certification pointer.

## Candidate acquisition

Start official discovery at the
[Warhammer Community AoS downloads page](https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/).
Independently verify each official PDF and pass its immutable asset URL explicitly.

First discover the current official catalog without downloading documents:

```powershell
yarn data:aos4:discover-official `
  --language english `
  --output .cache/aos4/games-workshop/downloads.json
```

Review that result and create explicit JSON URL lists. Then acquire all 13 Wahapedia exports,
bounded current faction pages, and official documents:

```powershell
yarn data:aos4:candidate `
  --official-urls-file <reviewed-official-json-url-list> `
  --wahapedia-pages-file <reviewed-wahapedia-json-url-list> `
  --official-search "rules section heading" `
  --faction SE `
  --output <new-directory>
```

`--official-url`, `--wahapedia-page`, `--official-search`, and `--faction` are repeatable. Output
directories are create-only. The command:

- permits only configured HTTPS hosts and public resolved addresses
- bounds redirects, time, response size, media type, encoding, and PDF extraction
- pauses between requests and caches immutable bytes by SHA-256
- writes `candidate-manifest.json`, `candidate-report.json`, and
  `candidate-diagnostics.json`
- writes a non-verbatim `official-document-report.json` with page IDs/checksums
- decodes bounded faction collection/root HTML and records diagnostics without accepting it
- optionally writes `cohort-<faction-id>-report.json`

Replay pinned artifacts without network access:

```powershell
yarn data:aos4:candidate `
  --accepted-manifest data/aos4/manifests/accepted-2026-07-30.json `
  --offline `
  --output <new-directory>
```

Offline replay fails when any checksum-addressed cache entry is missing or corrupt.

### Restore the private immutable artifact cache

Repeated refreshes should not download bytes that are already pinned by checksum. The store is
provisioned as `aos-reminders-aos4-artifact-cache` in `us-east-1` under the `aos4-artifacts`
prefix. Authenticate the AWS CLI with least-privilege `GetObject` and `PutObject` access, and set:

```powershell
$env:AOS4_ARTIFACT_STORE_BUCKET = 'aos-reminders-aos4-artifact-cache'
$env:AOS4_ARTIFACT_STORE_EXPECTED_OWNER = '<12-digit-aws-account-id>'
$env:AOS4_ARTIFACT_STORE_PREFIX = 'aos4-artifacts'
$env:AWS_REGION = 'us-east-1'
$env:AWS_PROFILE = '<profile>'                     # optional
```

These are per-shell and do not persist. A shell without them falls back to the local cache alone,
which is why a bare `cache:pull` reports that the bucket is required rather than doing nothing.

Restore or seed the bytes pinned by a reviewed manifest:

```powershell
yarn data:aos4:cache:pull `
  --manifest data/aos4/manifests/accepted-2026-08-25b.json `
  --jobs 4

yarn data:aos4:cache:push `
  --manifest data/aos4/manifests/accepted-2026-08-25b.json `
  --jobs 4
```

The local cache remains the first tier. Accepted replay and generation restore a missing pinned
blob from the private tier before failing; online candidate acquisition still revalidates remote
sources, and `--offline` never contacts a source website. Objects live at
`<prefix>/blobs/<sha256>`. Pull verifies the server checksum, byte length, and downloaded SHA-256
before an atomic local publish. Push verifies local bytes and uses a create-only conditional write,
so an existing checksum key is never silently replaced. A corrupt local or private object blocks
the command.

Both commands confirm the bucket with `head-bucket` before transferring anything. S3 answers
`head-object` with a bare 404 when a bucket is missing or inaccessible — it will not say
`NoSuchBucket`, because that would leak whether a bucket the caller cannot reach exists. Without
the preflight a typo'd bucket, a wrong `--expected-owner`, or an unprovisioned store all reported
as `Remote artifact <sha256> is missing`, pointing at the manifest instead of the configuration.
A pull whose local cache already satisfies the manifest still contacts nothing.

### Verify the private immutable artifact cache covers an accepted manifest

`cache:push` alone does not prove a manifest is fully covered: a partial push, an interrupted
session, or an acceptance that ran before anyone remembered to push at all can all leave the
accepted revision unreplayable off the one machine holding the local `.cache/aos4/artifacts`
bytes. That gap shipped once (issue #1985 — the 2026-08-25b corpus was accepted with 55 of 245
blobs unpushed) and stayed invisible for weeks because nothing checked coverage explicitly.

**Responsible environment:** the machine that holds AWS credentials with `GetObject` access to
`aos-reminders-aos4-artifact-cache` — normally the primary workstation described above. This
command is read-only (`head-object`/`head-bucket` only; it never downloads or writes a byte, and
never touches the local `.cache/aos4/artifacts` directory), so it needs no additional permissions
beyond the least-privilege `GetObject`/`PutObject` policy `cache:pull`/`cache:push` already use.
It is **not** run by CI: the only AWS credentials configured in this repository's GitHub Actions
(`secrets.AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY` in `deploy.yml`) are scoped to the production
site bucket and CloudFront distribution, not to the private artifact-cache bucket, and no workflow
sets `AOS4_ARTIFACT_STORE_BUCKET`. Wiring this check into CI without a dedicated, narrowly scoped
credential would either fail every build or require handing broader S3 access to shared,
untrusted-by-default CI runners — worse than leaving it a deliberate manual gate.

**Exact command**, with the same environment variables as the restore section above:

```powershell
yarn data:aos4:cache:verify `
  --manifest data/aos4/manifests/accepted-2026-09-25.json `
  --jobs 4
```

**Expected success:** `Artifact cache verify: {"total":245,"present":245,"missing":[]}` (the exact
`total` matches the manifest's de-duplicated checksum count). The process exits 0.

**Expected failure:** a non-zero exit and a message naming the manifest and every missing
checksum (capped at 20, with a remainder count beyond that), for example:

```
Private artifact store is missing 16 of 245 blobs pinned by data/aos4/manifests/accepted-2026-08-25b.json: 0a1b...
```

**Recovery path**, in order of preference:

1. If the missing bytes are still present in a local `.cache/aos4/artifacts` on any machine
   (typically the primary workstation, which is the only place they may exist if the push step was
   simply skipped), run `yarn data:aos4:cache:push --manifest <same manifest> --jobs 4` from that
   machine and re-run the verify command to confirm `missing` drops to `0`.
2. If no local cache holds the bytes and the accepted manifest is the **current** revision, treat
   this as a live incident: re-acquire the missing sources (`yarn data:aos4:candidate` for
   Wahapedia/official URLs, `yarn data:aos4:candidate:bsdata` for BSData), verify the re-acquired
   bytes are byte-identical to the pinned checksums, then push.
3. If the missing bytes cannot be recovered and the manifest is a **superseded** revision (not the
   one `data/aos4/manifests/` currently accepts), the revision becomes archival-only and
   unreplayable; record that in the tracking issue and close it — git history keeps the reviewed
   facts even though the revision can no longer be replayed from checksum alone (the precedent set
   by #1985's own resolution).

**When to run it:** immediately after every `cache:push` that follows an acceptance, before
considering that acceptance durable — see step 9 of the review-and-acceptance checklist below.

The bucket is operational infrastructure, not provisioned or seeded by this repository. It is
configured with S3 Block Public Access on all four settings, `BucketOwnerEnforced` ownership,
default SSE-S3 encryption with a bucket key, and a bucket policy denying both non-TLS requests and
principals outside the owner account. Its lifecycle rule aborts incomplete multipart uploads after
seven days and expires nothing — pinned checksum objects are retained indefinitely, since deleting
one makes every manifest that names it unreplayable. Do not put credentials, pre-signed URLs, or
bucket inventory in logs or PRs. To test recovery, pull into a new temporary cache with
`--cache <temporary-directory>`, replay the accepted manifest offline from that cache, then remove
only that verified temporary directory.

Incremental certification overlays are also immutable dependency chains. Retain every certification
directory named by a current descendant's `reuseSource`; deleting or relocating one makes the
descendant unverifiable. The preparer automatically compacts after three overlay levels by resolving
the retained evidence into a new self-contained certification, after which ancestors no longer named
by any current certification may be archived under the normal release-retention policy.

A Warhammer Community article can be official evidence for a single rules card it prints, when no
official PDF carries that card yet (#2123). Acquire the one article by URL:

```powershell
yarn data:aos4:candidate:article `
  --url https://www.warhammer-community.com/en-gb/articles/<id>/<slug>/ `
  --output <new-directory>
```

The command accepts only an article URL on that host, follows no redirect, and caches the HTML by
SHA-256. It writes a manifest, the card transcripts, and a source observation for the inventory. The
review pins each accepted card by its image file name and transcript checksum, and
`officialFactionOptionSources` must match the transcript line for line, including the casting or
chanting value. Compare the card image with the transcript by eye and record its checksum in the
review reason. Article prose never becomes a rule, and an article can never supply battle profiles.
The Rules Radar does not watch articles, so check for a newer official document at each refresh.

BSData catalogues are acquired separately, always pinned to a full commit SHA so the bytes are
immutable:

```powershell
yarn data:aos4:candidate:bsdata `
  --repository BSData/age-of-sigmar-4th `
  --ref <full-commit-sha> `
  --path "Ogor Mawtribes - Library.cat" `
  --output <new-directory>
```

The command verifies the commit exists, caches the pinned bytes by SHA-256, and writes a
`bsdata-manifest.json` plus provenance record. Like every acquisition, it proves retrieval only;
acceptance happens through a reviewed `communityWarscrollSources` entry, on the same secondary
footing as a Wahapedia intake.

## Review and acceptance

For a refresh:

1. Confirm that all 13 export files, intended official documents, and bounded current faction
   pages are present.
2. Compare artifact checksums, byte lengths, redirects, HTTP metadata, `Last_update.csv`, and
   source dates with the accepted manifest.
3. Review every new or changed decoder/normalization diagnostic by source record and cohort.
4. Reconcile conflicting facts against the newest applicable official publication. Preserve the
   secondary fact and cite exact official page records. Every extracted official battle-profile
   fact must receive one disposition.
5. Preserve existing canonical IDs. Add a deterministic source alias only for genuinely new
   entities; never derive identity from mutable display text.
6. Give each ignored record a specific non-empty reason. Unresolved records remain strict errors.
7. Record semantic corrections as exact reviewed policies or overrides. Broad policies are allowed
   only for bounded mechanical transformations whose behavior is tested.
8. Update the accepted manifest/review inputs only after review. There is intentionally no
   automatic `--accept` command.
9. Push the newly accepted artifacts to the private store and verify complete coverage before
   treating the acceptance as durable: `yarn data:aos4:cache:push --manifest <new manifest> --jobs 4`
   followed by `yarn data:aos4:cache:verify --manifest <new manifest> --jobs 4`. An acceptance is
   not finished while any pinned blob is missing remotely — see
   [Verify the private immutable artifact cache covers an accepted manifest](#verify-the-private-immutable-artifact-cache-covers-an-accepted-manifest)
   above and issue #1985/#2008.

Candidate data must never write the runtime directly.

### Re-pinning a BSData catalogue

A Rules Radar BSData event that changes a record inside the shipped scope is resolved by moving
the affected `communityWarscrollSources` pin to the reviewed commit and re-accepting the corpus.
The ordered checklist, with the fail-closed gates the generator enforces one at a time, lives in
[`aos4-rules-radar-alarm.md`](./aos4-rules-radar-alarm.md).

## Generation

Verify the accepted snapshot without writing:

```powershell
yarn data:aos4:generate
```

The command:

- checks every accepted cache artifact's SHA-256 and byte length
- re-extracts each reviewed official PDF and verifies cited page IDs/checksums
- decodes all Wahapedia exports plus reviewed collection/root pages
- requires exact reviewed counts for HTML artifacts, warscrolls, Spearhead records, faction groups,
  faction abilities, and warnings
- reconciles official battle-profile facts, preserves field discrepancies, and emits the complete
  official fact ledger
- requires every decoder and normalization diagnostic to match a reviewed policy
- validates the stable identity registry and approved faction set
- builds the complete catalog, then requires every source record to be consumed or dispositioned
- rejects unknown timing, unsafe HTML, missing graph references, duplicate identities, untrusted
  sources, and unacknowledged incomplete data
- compares every generated file byte-for-byte with the checked-in product

After deliberately changing accepted inputs, regenerate:

```powershell
yarn data:aos4:generate:write
yarn data:aos4:generate:candidate
```

Inspect the manifest, review, identity, catalog, runtime, and checksum-report diffs together. Never
hand-edit `catalog.json`, `official-battle-profiles.json`, `identities/corpus.json`, or generated
corpus JSON.

## Accuracy certification

Generation proves deterministic structure; certification records why the resulting game data is
accepted. A full campaign must:

- independently inventory current Games Workshop and Wahapedia discovery surfaces
- cover every official fact, reconciliation decision, live record, superseded disposition,
  faction/context stratum, and high-risk semantic cohort
- save blind evidence interpretations before comparing generated values
- adjudicate and independently verify material corrections
- bind the exact source, review, catalog, ledger, runtime, protocol, rubric, inventory, and review
  records by checksum

Use the commands and file-handling boundaries in
[`aos4-accuracy-review.md`](./aos4-accuracy-review.md). A changed bound checksum starts a new
campaign. The campaign may carry forward an exact passing pair verdict only when its pair key,
blind and comparison packet IDs/checksums, protocol, rubric, reviewer configuration, and review
engine all match a prior passing certification. Use `--reuse-certification`; never copy, edit, or
manually rebind an old ledger. Ambiguous or changed evidence becomes fresh work, and calibration
controls are always rerun.

## Verification

Routine tests stay offline and use compact fixtures. Before proposing accepted data:

```powershell
yarn data:aos4:generate:candidate
yarn data:aos4:review:prepare
yarn data:aos4:certify:full
yarn data:aos4:verify:beta
yarn lint
yarn tsc --noEmit
yarn test --run
yarn build
```

Normal `data:aos4:generate` always fails closed when the beta certification pointer is missing
or any bound input is stale. Use `data:aos4:generate:candidate` while preparing a replacement
revision; never weaken or bypass the accepted gate.

Add focused coverage for provider contract changes, malformed HTML, new timing vocabulary,
incomplete profiles, joins, official precedence, stable identities, selection reachability,
reminder ordering, persistence, attribution, and deterministic serialization.

## Refresh boundary

The accepted snapshot is a reproducible data decision, not a claim that remote sources will never
change. A newer Wahapedia export or Games Workshop publication starts a new candidate cycle. Keep
the existing accepted files reproducible until the replacement passes the same strict gate, and
keep rules/data changes separate from package modernization.
