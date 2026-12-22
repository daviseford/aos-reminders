# AoS 4 automated accuracy review

AoS Reminders accepts an AoS 4 corpus for beta use only after automated checks answer:

1. Did acquisition and generation consume the intended source snapshot without inventing,
   dropping, or silently overriding structured facts?
2. Does the checksum-bound independent review cover every accepted source record, reconciliation
   decision, faction/context stratum, and high-risk cohort without unresolved findings?

A successful download, parser run, or application build is not enough. Beta readiness requires the
full automated gate.

## Current campaign

The current revision is `aos4-corpus-2026-12-22` (issue #1757): the 20 December 2026 Wahapedia export, on
top of `aos4-corpus-2026-12-17`. The manifest `accepted-2026-12-22.json` holds 249 artifacts; no official
document changed. `aos4-maintenance.md` has every disposition. Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 249/249 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 348/348 |
| Live audit source records | 21,513/21,513 |
| Ignored-record dispositions (superseded + explicit) | 21,853/21,853 |
| Live review pairs | 45,431/45,431 |
| Independent outcomes | 90,862 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-22, from 14:37:51Z to
14:37:57Z: `discover-official` (169 sources), Wahapedia (90 sources, 0 inaccessible) and the named article
(1 source). The certification is `aos4-corpus-2026-12-22-machine-r1` (campaign 2026-12-22T15:05:04Z). Reuse of
`aos4-corpus-2026-12-17-machine-r1` was offered and none applied, so every pair was reviewed fresh.

### `aos4-corpus-2026-12-17` (superseded)

This revision was `aos4-corpus-2026-12-17` (issue #1757): the 16 December 2026 Battle Profiles, Rules
Updates and five faction packs, with the 66 Wahapedia pages that print the same update, on top of
`aos4-corpus-2026-12-12`. The manifest `accepted-2026-12-17.json` held 249 artifacts.
`aos4-maintenance.md` has every disposition. Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 249/249 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 359/359 |
| Live audit source records | 21,501/21,501 |
| Ignored-record dispositions (superseded + explicit) | 21,658/21,658 |
| Live review pairs | 45,235/45,235 |
| Independent outcomes | 90,470 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-17, from 16:50Z to
16:57Z: `discover-official` (169 sources), Wahapedia (90 sources, 0 inaccessible) and the named article
(1 source). Every accepted artifact matched by URL, and all 87 pinned Wahapedia files matched the live
bytes. The certification is `aos4-corpus-2026-12-17-machine-r1` (campaign 2026-12-17T17:30:48Z). Reuse
of `aos4-corpus-2026-12-12-machine-r1` was offered and none applied, so every pair was reviewed fresh.

An earlier campaign on the same day reported five findings on Twin Tides and Rune of Farsight. Both
official pages print the timing in a bar apart from the rule, so the review excerpt stopped before it.
The packet builder now looks for the printed timing too, and Twin Tides stores it as printed. The
campaign above is the rerun.

### `aos4-corpus-2026-12-12` (superseded)

This revision was `aos4-corpus-2026-12-12` (issue #2126): the Seraphon heroic traits from the printed
Battletome: Seraphon, on top of `aos4-corpus-2026-12-11b`. The owner supplied a private scan of the printed
book and ruled that it controls every collision for this intake. Page 66 lists Chosen Hunter, Arcane
Receptivity and Being of the Stars, so Chosen Hunter ships and Reptilian Cunning and Beastmaster retire.
Battle Profiles - Seraphon page 2 still names the other two, and that disagreement is recorded. No source
artifact changed, so the manifest stayed `accepted-2026-12-11b.json` (250 artifacts).
`aos4-maintenance.md` has every disposition. Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 250/250 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 360/360 |
| Live audit source records | 21,522/21,522 |
| Ignored-record dispositions (superseded + explicit) | 21,658/21,658 |
| Live review pairs | 45,252/45,252 |
| Independent outcomes | 90,504 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-12, from 19:26Z to
19:29Z: `discover-official` (170 sources, 8 explicitly non-material), Wahapedia (90 sources,
0 inaccessible) and the named article (1 source). Every accepted artifact matched by URL. The
certification is `aos4-corpus-2026-12-12-machine-r1` (campaign 2026-12-12T19:32:08Z). Reuse of
`aos4-corpus-2026-12-11b-machine-r2` was offered and none applied, so every pair was reviewed fresh.
The scan is owner evidence for the decision, not a certified source artifact: the review cites it by
checksum and page, and no rule text comes from it.

### `aos4-corpus-2026-12-11b` (superseded)

This revision was `aos4-corpus-2026-12-11b` (issue #1757): the Wahapedia publish of 2026-12-09
(`Last_update.csv` `d1ae5208` → `5e0dfdfb`), on top of `aos4-corpus-2026-12-11`. The manifest
`accepted-2026-12-11b.json` holds 250 artifacts: 67 Wahapedia files re-pinned at their 2026-12-09
bytes, and the three pinned community Seraphon catalogues removed because Wahapedia now prints the
November 2026 battletome. `aos4-maintenance.md` has every disposition. Its automated review was
complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 250/250 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 360/360 |
| Live audit source records | 21,524/21,524 |
| Ignored-record dispositions (superseded + explicit) | 21,657/21,657 |
| Live review pairs | 45,253/45,253 |
| Independent outcomes | 90,506 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-11, from 22:53Z to
22:57Z: `discover-official` (170 sources, 8 explicitly non-material), Wahapedia (90 sources,
0 inaccessible) and the named article (1 source). Every accepted artifact matched by URL. The
certification is `aos4-corpus-2026-12-11b-machine-r2` (campaign 2026-12-12T00:33:09Z). Reuse of
`aos4-corpus-2026-12-11-machine-r1` was offered and none applied, so every pair was reviewed fresh. A
`machine-r1` was prepared for a draft that dropped Reptilian Cunning and Beastmaster before the owner
decided to keep them; it was never committed.

This time the bytes were checked as well as the URLs. All 87 pinned Wahapedia files matched the live
bytes at 22:53Z. 162 of the 163 Games Workshop files returned the pinned ETag (the CDN now marks it
weak, `W/`, with the same hash). The one that did not is the Warhammer Community article: its page
bytes changed (`e323ffe1` → `1357a594`), but its six card transcripts are identical, so the pinned
copy is kept.

### `aos4-corpus-2026-12-11` (superseded)

The official Battle Tactics Card: Scorched Earth, on top of `aos4-corpus-2026-12-08b`. The manifest
`accepted-2026-12-11.json` holds 253 artifacts. Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 253/253 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 417/417 |
| Live audit source records | 21,556/21,556 |
| Ignored-record dispositions (superseded + explicit) | 21,940/21,940 |
| Live review pairs | 45,625/45,625 |
| Independent outcomes | 91,250 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-11, from 15:21Z to
15:50Z: `discover-official` (170 sources, 8 explicitly non-material), the named article (1 source), the
three pinned files through `data:aos4:inventory:observe-bsdata` (3 sources) and Wahapedia (90 sources,
0 inaccessible). Every accepted artifact matched by URL. The certification is
`aos4-corpus-2026-12-11-machine-r1` (campaign 2026-12-11T15:50:38Z, evaluated 15:51:18Z). Reuse of
`aos4-corpus-2026-12-08b-machine-r1` was offered and none applied, so every pair was reviewed fresh.

A URL match does not mean unchanged bytes. Wahapedia published again on 2026-12-09, and most of its
pinned pages and exports now differ from the live site, including the Seraphon pages. This revision
proves the app matches the pinned Wahapedia files, not the current ones.

### `aos4-corpus-2026-12-08b` (superseded)

This revision was `aos4-corpus-2026-12-08b` (issue #2126): Battletome: Seraphon rules from three
`opengameproject/aos-data` files at one approved commit, on top of `aos4-corpus-2026-12-08`. The
manifest `accepted-2026-12-08b.json` holds 252 artifacts; `aos4-maintenance.md` has every disposition.
Its automated review was complete. It proved the app matches the pinned files, not that the community
transcription matches the printed battletome:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 252/252 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 417/417 |
| Live audit source records | 21,551/21,551 |
| Ignored-record dispositions (superseded + explicit) | 21,940/21,940 |
| Live review pairs | 45,620/45,620 |
| Independent outcomes | 91,240 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-08, from 21:46Z to
21:49Z: `discover-official` (169 sources, 8 explicitly non-material), the named article (1 source), the
three pinned files through `data:aos4:inventory:observe-bsdata` (3 sources) and Wahapedia (90 sources,
0 inaccessible). Every accepted artifact matched. The certification is
`aos4-corpus-2026-12-08b-machine-r1` (campaign 2026-12-08T22:00:39Z, evaluated 22:07:45Z). Reuse of
`aos4-corpus-2026-12-08-machine-r1` was offered and none applied, so every pair was reviewed fresh.

### `aos4-corpus-2026-12-08` (superseded)

This revision was `aos4-corpus-2026-12-08` (issue #2123): the Seraphon prayer Bite of Chotec,
from the Warhammer Community article of 23 November 2026, on top of `aos4-corpus-2026-12-07`. The
manifest `accepted-2026-12-08.json` holds 249 artifacts; `aos4-maintenance.md` has every disposition.
Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 249/249 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 400/400 |
| Live audit source records | 21,497/21,497 |
| Ignored-record dispositions (superseded + explicit) | 21,556/21,556 |
| Live review pairs | 45,168/45,168 |
| Independent outcomes | 90,336 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-08, from 18:22:11Z to
18:22:22Z: a `discover-official` snapshot observed with the reviewed classifications (169 sources, 8
explicitly non-material), the named article through `data:aos4:candidate:article` (1 source), and the
Wahapedia navigation, faction pages, rules pages and exports (90 sources, 0 inaccessible). Every
accepted artifact matched. The article observation confirms the URL the operator names; it does not
discover articles. The certification is `aos4-corpus-2026-12-08-machine-r1` (campaign
2026-12-08T18:29:46Z, evaluated 18:32:17Z). Reuse of `aos4-corpus-2026-12-07-machine-r1` was offered and
none applied, so every pair was reviewed fresh.

### `aos4-corpus-2026-12-07` (superseded)

This revision was `aos4-corpus-2026-12-07` (issue #1757): the three official Seraphon documents
Games Workshop published on 25 November 2026 (Battle Profiles - Seraphon, Regiments of Renown -
Seraphon, Spearhead: Seraphon - Claws of Tepok) and the Endless Spells Update of 6 December 2026, on
top of `aos4-corpus-2026-11-24`. The manifest `accepted-2026-12-07.json` holds 248 artifacts;
`aos4-maintenance.md` has every disposition. Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 248/248 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 400/400 |
| Live audit source records | 21,493/21,493 |
| Ignored-record dispositions (superseded + explicit) | 21,556/21,556 |
| Live review pairs | 45,164/45,164 |
| Independent outcomes | 90,328 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-12-07, from 14:37:15Z to
14:41:47Z: a `discover-official` snapshot observed with the reviewed classifications (169 sources, 8
explicitly non-material), and the Wahapedia navigation, `Factions.csv`-linked and reviewed retained
faction pages, rules pages and exports (90 sources, 0 inaccessible, 100 requests under
`--request-budget 160`). Every accepted artifact matched. The certification is
`aos4-corpus-2026-12-07-machine-r1` (campaign 2026-12-07T15:03:29Z, evaluated 15:06:36Z). Reuse of
`aos4-corpus-2026-11-24-machine-r1` was offered and none applied, so every pair was reviewed fresh.

### `aos4-corpus-2026-11-24` (superseded)

This revision was `aos4-corpus-2026-11-24` (issue #1757): the Wahapedia 2026-11-22 21:15:57
export refresh (68 of 87 pinned Wahapedia artifacts re-pinned; the two Fyreslayers pages, delisted but
still served byte-identical, stay pinned and observed) on top of `aos4-corpus-2026-11-19`. The
manifest `accepted-2026-11-24.json` held 244 artifacts; `aos4-maintenance.md` has every disposition.
Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 11 |
| Final official/secondary reconciliation discrepancies | 360/360 |
| Live audit source records | 21,360/21,360 |
| Ignored-record dispositions (superseded + explicit) | 21,556/21,556 |
| Live review pairs | 44,931/44,931 |
| Independent outcomes | 89,862 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-11-24: a
`discover-official` snapshot observed with the reviewed classifications (165 sources, 8 explicitly
non-material), and the Wahapedia navigation, `Factions.csv`-linked and reviewed retained faction pages,
rules pages and exports (90 sources, 0 inaccessible, 94 requests under `--request-budget 160`),
observed 20:42:52Z to 20:43:04Z. Every accepted artifact matched. The certification is
`aos4-corpus-2026-11-24-machine-r1` (campaign 2026-11-24T21:21:45Z, evaluated 21:23:13Z). It is a
fully fresh campaign with no reuse offered. An earlier fresh campaign of the first candidate
(20:54:04Z) raised 10 findings: nine text overrides that the re-published pages now print word for
word, and one name override citing a Rules Updates FAQ mention where the pinned Scourge of Aqshy -
Skaven card prints another name. All ten overrides were retired before this campaign.

### `aos4-corpus-2026-11-19` (superseded)

This revision was `aos4-corpus-2026-11-19` (issue #1757): Games Workshop's 18 November 2026
Battle Profiles and Rules Updates in place of their 28 October editions, Battletome Supplement:
Khazalite Holds pinned as official evidence, and the Wahapedia Khazalite Holds faction root and
warscroll collection (published 2026-11-19, ingested with owner approval) with the Fyreslayers pages
re-pinned, on top of `aos4-corpus-2026-11-17`. The manifest `accepted-2026-11-19.json` holds 244
artifacts. Khazalite Holds now ships its battletome rules from the Wahapedia page with its existing
canonical ids (173 retired ids restored by provenance), four profile-only units remain (White Dwarf
Legends), and `aos4-maintenance.md` has every disposition. Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,650/1,650 |
| Final official/secondary reconciliation discrepancies | 387/387 |
| Official profile-only facts (reviewed deviations) | 4/4 |
| Live audit source records | 21,307/21,307 |
| Ignored-record dispositions (superseded + explicit) | 21,158/21,158 |
| Live review pairs | 44,507/44,507 |
| Independent outcomes | 89,014 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-11-19: a
`discover-official` snapshot observed with the reviewed classifications (165 sources, 8 explicitly
non-material) and the Wahapedia navigation, `Factions.csv`-linked faction pages, rules pages and
exports (90 sources, 0 inaccessible; 148 requests under `--request-budget 160` after a first attempt
exhausted the default 128 on retries), 18:23:51Z to 18:26:40Z. Every accepted artifact matched. The
certification is `aos4-corpus-2026-11-19-machine-r1` (campaign 2026-11-19T19:00:42Z, evaluated
19:02:05Z); it offered `aos4-corpus-2026-11-17-machine-r2` for reuse and reused none (every pair
re-keyed). An earlier campaign of the same inputs raised five findings the reviewer could not
ground: the Lance of Ossia list instructions (`Remove the second sentence ... of the following
abilities`, `change ‘X’ to ‘Y’ ...: • ‘ability’`) and a Duardin Ascendant rename whose entry lost its
`✹` badge in November. The reviewer now reads both forms (bound to the bullet list and the printed
entry heading, with negative controls), and the fresh campaign passed.

### `aos4-corpus-2026-11-17` (superseded)
This revision was `aos4-corpus-2026-11-17` (issue #1757): every BSData input removed after
the Games Workshop DMCA notice of 2026-11-12 took `BSData/age-of-sigmar-4th` down, and the Wahapedia
Ravaged Coast rules page re-pinned (two Path of the Duellist card names), on top of
`aos4-corpus-2026-11-10`. The manifest `accepted-2026-11-17.json` holds 241 artifacts (the eight
BSData catalogues removed, one rules-page checksum moved). Thirty-eight units ship profile-only with their
canonical ids, the Khazalite Holds battletome rules and two Armies of Renown are retired with an
in-app notice, and the two Khazalite Holds Regiments of Renown, the seasonal Vulkyn Gifts and
Marks of Vulcatrix, and the two seasonal Khazalite Holds warscrolls come from their official packs (`aos4-maintenance.md` has the detail). Its
automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 241/241 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,424/1,424 |
| Final official/secondary reconciliation discrepancies | 386/386 |
| Official profile-only facts (reviewed deviations) | 37/37 |
| Live audit source records | 20,788/20,788 |
| Ignored-record dispositions (superseded + explicit) | 21,158/21,158 |
| Live review pairs | 43,794/43,794 |
| Independent outcomes | 87,588 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-11-17: a
`discover-official` snapshot observed with the reviewed classifications (164 sources, 8 explicitly
non-material, 17:31:19Z) and the Wahapedia navigation, rules pages and exports (88 sources, 0
inaccessible, 17:31:26Z). No BSData observation is bound, because the corpus pins no BSData file.
Every accepted artifact matched. The certification is `aos4-corpus-2026-11-17-machine-r2` (campaign
2026-11-17T17:33:46Z, evaluated 17:33:58Z). It reused 22,978 unchanged pairs from
`aos4-corpus-2026-11-17-machine-r1` (the same revision certified at 16:06Z, before the seasonal
warscroll reader; it offered `aos4-corpus-2026-11-10-machine-r1` and reused none) and evaluated
20,816 fresh.

### `aos4-corpus-2026-11-10` (superseded)

The revision `aos4-corpus-2026-11-10` (issue #1757): the six Khazalite Holds BSData
catalogues re-pinned from the `khazalite-holds` branch to BSData `main` `487e2d9f`, on top of
`aos4-corpus-2026-11-03`. The manifest `accepted-2026-11-10.json` holds the same 249 artifacts;
four checksums moved, and two byte-identical files changed only their URLs. The one rules change is
High Kyng Valankrom's Karak War Council's Armoury losing Companion. Two overrides (the Scourge of
Aqshy Auric Runeson's MAGMADROTH removal and Rhythmic Hammering's Reaction timing) retired because
the source now prints them, so one keyword source record left the corpus. Its automated review is
complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 249/249 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,424/1,424 |
| Final official/secondary reconciliation discrepancies | 399/399 |
| Official profile-only facts | 0/0 |
| Live audit source records | 21,232/21,232 |
| Ignored-record dispositions (superseded + explicit) | 21,161/21,161 |
| Live review pairs | 44,217/44,217 |
| Independent outcomes | 88,434 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-11-10: a
`discover-official` snapshot (164 sources, 20:30:25Z), the six Khazalite Holds files at `487e2d9f`
(20:30:45Z), the two Cities of Sigmar Legends files at `6909c140` (20:30:53Z), and the Wahapedia
navigation and exports (88 sources, 0 inaccessible, 20:31:11Z). Every accepted artifact matched. A
first campaign (20:38:45Z) returned one major finding. The Rhythmic Hammering timing override was
no longer grounded, because the re-pinned source already prints the Reaction label. The override
was retired, and the products were regenerated and replayed. The certification is
`aos4-corpus-2026-11-10-machine-r1` (campaign 2026-11-10T20:51:34Z, evaluated 20:52:05Z). It offered
`aos4-corpus-2026-11-03-machine-r1` for reuse, but every pair was evaluated fresh (0 reused),
because the re-pinned artifact ids re-key the pairs.

### `aos4-corpus-2026-11-03` (superseded)

The revision `aos4-corpus-2026-11-03` (issue #1757): the 17 accepted Wahapedia rules
pages re-pinned at their 2026-11-03 bytes on top of `aos4-corpus-2026-10-29`. The manifest
`accepted-2026-11-03.json` holds the same 249 artifacts at the same URLs; only those 17 checksums
moved. Every card the parser reads from them is unchanged, and the generated products are
identical once the 17 artifact ids are masked. The page text that changed repeats the
already-pinned October 2026 Rules Updates (the Regiment of Renown faction-rules exception on page 8,
three FAQ answers on pages 11-12). Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 249/249 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,424/1,424 |
| Final official/secondary reconciliation discrepancies | 399/399 |
| Official profile-only facts | 0/0 |
| Live audit source records | 21,233/21,233 |
| Ignored-record dispositions (superseded + explicit) | 21,161/21,161 |
| Live review pairs | 44,218/44,218 |
| Independent outcomes | 88,436 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake on 2026-11-03: a
`discover-official` snapshot (164 sources, 8 explicit non-material dispositions, 19:01:56Z), the
eight pinned BSData files at `5e52e2a5`, `ea96eba3` and `6909c140` (19:02:05Z to 19:02:17Z), and the
Wahapedia navigation and exports (88 sources, 0 inaccessible, 19:03:15Z). Every accepted artifact
matched. The certification is `aos4-corpus-2026-11-03-machine-r1` (campaign 2026-11-03T19:05:45Z,
evaluated 19:06:12Z). It offered `aos4-corpus-2026-10-29-machine-r3` for reuse, but every pair was
evaluated fresh (0 reused), because the re-pinned artifact ids re-key the pairs.

### `aos4-corpus-2026-10-29` (superseded)

The revision `aos4-corpus-2026-10-29` (issue #1757): the Games Workshop publications of
2026-10-28 on top of `aos4-corpus-2026-10-27`. The manifest `accepted-2026-10-29.json` holds 249
artifacts: the 12 new October publications replace 12 predecessors, 5 delisted documents with no
successor leave, and two commit-pinned BSData Legends catalogues (Greywater Fastness, Lethis at
`6909c140`) join. Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 249/249 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,424/1,424 |
| Final official/secondary reconciliation discrepancies | 399/399 |
| Official profile-only facts | 0/0 |
| Live audit source records | 21,233/21,233 |
| Ignored-record dispositions (superseded + explicit) | 21,161/21,161 |
| Live review pairs | 44,218/44,218 |
| Independent outcomes | 88,436 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake: a `discover-official`
snapshot (164 sources, 8 explicit non-material dispositions), the eight pinned BSData files at
`ea96eba3`, `5e52e2a5` and `6909c140`, and the Wahapedia navigation and exports (88 sources, 0
inaccessible, 2026-10-29T14:14:49Z). Every accepted artifact matched. The certification is
`aos4-corpus-2026-10-29-machine-r3` (campaign 2026-10-29T22:40:19Z), with every pair evaluated
fresh against the same inventory. It follows the independent reviews of the candidate: every
official instruction the reviewer reads (keyword change and replace, added weapon label, timing
prefix, keyword add and remove) is now refused when negated (`Do not add ...`), and the keyword
change and weapon label instructions must sit under, or name, the warscroll or card they edit. The
page 75 Custom Rig and Ironweld Innovation rows now keep their printed `Issue 528` source. It
replaces `machine-r2` (campaign 15:37:01Z), which in turn replaced `machine-r1` (campaign
15:11:22Z), whose rename check
did not yet tie a `Change all instances of` instruction to the section it edits. A campaign at
15:36:46Z that reused all of `machine-r1`'s pairs never ran the changed check, so it was not
certified.

Four earlier campaigns of this revision (14:20:15Z, 14:43:07Z, 14:56:13Z and 15:04:26Z, 44, 8, 5
and 1 findings) each rejected forms of official evidence the reviewer did not read yet. They
are kept unchanged under `.cache/aos4/review/adversarial-aos4-corpus-2026-10-29*` on the
preparing machine. Each was resolved by reading that form exactly, never by loosening a check:

- `Change the X keyword to Y` and `Replace the X keywords with ...` errata change only the
  keywords they name, and only for the warscroll their heading or sentence names.
- A reprinted Legends card grounds a keyword change by its own grand-alliance keyword strip, built
  only from the card's own keywords. A removed keyword must not continue that strip's comma run.
- `Add 'Crit (Auto-wound)' to the <weapon> weapon profile` grounds that label only on the named
  weapon of the card whose heading it sits under (`TOMB BANSHEE`, `THORNS OF THE BRIAR QUEEN`).
- `Add 'Reaction:' to the start of the timing of '<name>'` grounds that prefix on the named
  ability's own printed condition only.
- `Change all instances of X to Y` grounds a text field only when the instruction's own erratum
  entry heading (`ARMY OF RENOWN, THE DUARDIN ASCENDANT`) names the secondary record's section or
  the ability, and the field is the secondary text with that one rename applied and nothing else
  changed. The same page's `KHAZALITE HOLDS, VULKYN GIFTS` rename of Fyreslayers to Grimmdron
  never grounds another section.
- A Khazalite Holds faction variant's override is compared with the variant, never with the
  Fyreslayers original it shares a source record with.

One campaign also found a generator bug: Fyreslayers ability groups listed the Khazalite variant
abilities. It was fixed before certification.

### `aos4-corpus-2026-10-27` (superseded)

The revision `aos4-corpus-2026-10-27` (issue #1757): the Wahapedia publish of
2026-10-22 18:12:05 on top of `aos4-corpus-2026-10-26`. The manifest `accepted-2026-10-27.json`
re-pins 84 of the 85 Wahapedia artifacts and keeps every official PDF and BSData catalogue. Its
automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 252/252 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,370/1,370 |
| Final official/secondary reconciliation discrepancies | 380/380 |
| Official profile-only facts | 0/0 |
| Live audit source records | 21,168/21,168 |
| Ignored-record dispositions (superseded + explicit) | 21,162/21,162 |
| Live review pairs | 44,081/44,081 |
| Independent outcomes | 88,162 pass; 0 finding; 0 cannot-verify |

The source inventory binds fresh observations taken for this intake: a `discover-official`
snapshot (169 downloads, the same 8 explicit non-material dispositions), the six pinned BSData
files at `ea96eba3` and `5e52e2a5`, and the Wahapedia navigation and exports (88 sources, 0
inaccessible), observed between 2026-10-27T16:09:29Z and 19:36:45Z; the Wahapedia observation was
retaken at 19:36Z so the inventory carries the reworded Glossary disposition. Every accepted
artifact matched, and the Glossary still matched its reviewed fingerprint. The certification is
`aos4-corpus-2026-10-27-machine-r2` (campaign 2026-10-27T19:59:20Z), reusing 23,168 unchanged pairs
from `aos4-corpus-2026-10-27-machine-r1`, the first certification of this revision, before the
Spearhead membership repair and the reserve-condition overrides. A campaign at 19:28:50Z rejected
two of the four reserve-condition overrides because each official page prints the condition away
from the card and the packet excerpt only covered the card. Packet preparation now also centres the
excerpt on each line an ability-text override adds, and the next campaign accepted all four.

Its last certification was `aos4-corpus-2026-10-27-machine-r3` (campaign 2026-10-28T02:26:26Z),
reusing 27,518 unchanged pairs from `machine-r2` against the same source inventory. It adds the
Spearhead battle-trait rules Wahapedia prints as titled prose instead of ability cards (#2095):
Temptations of Slaanesh, the Heartflayer Troupe's Blood Rites, Tides of Death, Cycle of Corruption
and Ossiarch Commands with timings reviewed against their official Spearhead pages; Bullstomper and
Boulder Basher, which only set the general's keywords and print no timing, as untimed army rules;
and the reserve condition in front of eleven more arrival cards. A campaign at 2026-10-28T01:42:26Z
rejected a Passive timing for Bullstomper and Boulder Basher (the official pages print none) and the
Tides of Death table, whose last row lay outside the excerpt; the rules became untimed army rules,
and the excerpt now also centres on the text of each table row an override reads as one line.

### `aos4-corpus-2026-10-26` (superseded)

The revision `aos4-corpus-2026-10-26` (issue #2087): matched-play Khazalite Holds on top
of `aos4-corpus-2026-10-20`. The manifest `accepted-2026-10-26.json` keeps every 2026-10-20
artifact and adds six commit-pinned BSData catalogues from the unmerged `khazalite-holds` branch
(library and faction catalogue at `ea96eba3`, the other four at `5e52e2a5`) as provisional community
sources. The army is partial; `aos4-maintenance.md` lists what stays absent. Its automated review is
complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 252/252 |
| Explicit non-material discovery entries | 11 |
| Official battle-profile facts | 1,370/1,370 |
| Final official/secondary reconciliation discrepancies | 381/381 |
| Official profile-only facts | 1/1 |
| Live audit source records | 21,006/21,006 |
| Ignored-record dispositions (superseded + explicit) | 20,968/20,968 |
| Live review pairs | 43,727/43,727 |
| Independent outcomes | 87,454 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 160/160 |
| Populated high-risk cohorts | 22/22 |

The source inventory binds fresh observations taken for this intake: a `discover-official`
snapshot observed at 2026-10-26T23:13:24Z (169 downloads, 8 explicit non-material, the 2026-10-20
dispositions), the six pinned BSData files at 23:15:10Z (`5e52e2a5`, 4) and 23:15:21Z (`ea96eba3`,
2), and the Wahapedia navigation and exports at 23:22:28Z (88 sources, 0 inaccessible, 91
requests). Every accepted artifact matched.
Wahapedia's navigation now lists a Glossary page (`/aos4/the-rules/glossary/`) that it did not on
2026-10-20. The observer classifies that exact URL as explicitly non-material: its definitions are
summaries that defer to the rules modules, and its FAQ/Errata repeat the accepted pages (841 of 900
sentences verbatim on the accepted FAQs, core rules or General's Handbook pages, 57 more on other
accepted rules pages or official PDFs, one rewording of "No, unless" and one flavour line the
catalog does not store). The certification is `aos4-corpus-2026-10-26-machine-r1` (campaign
2026-10-26T23:53:41Z, prepared 2026-10-27T00:02:01Z). Its `--reuse-certification` offer of
`aos4-corpus-2026-10-20-machine-r2` reused no pair (revision re-key), so all 43,727 pairs were
evaluated fresh. A first campaign at 23:25:39Z reported one finding: a reviewed timing override
labelled Rhythmic Hammering (Runewright) a reaction on the strength of the Quick Start Guide's
generic reaction form, which does not print that card. The card prints no timing label and no
official document prints the warscroll, so the record is now ignored as source-blocked (one
ability and its warscroll edge removed) instead of shipping an inferred timing.

### `aos4-corpus-2026-10-20` (superseded)

The previous revision was `aos4-corpus-2026-10-20` (issue #1757): the Wahapedia refresh published
2026-10-19 04:58:53 (`Last_update.csv` `b82f1c68...`) on top of `aos4-corpus-2026-10-14`. The manifest
`accepted-2026-10-20.json` swaps 84 of the 85 Wahapedia artifacts; no Games Workshop or BSData
artifact changed. Wahapedia caught up with the September 2026 official update, so errata the
runtime had shipped in their earlier form now arrive from the re-pinned pages, and three reviewed
overrides keep official wording where the pages diverge. `aos4-maintenance.md` records the scope,
every disposition, and the identity review. Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 246/246 |
| Explicit non-material discovery entries | 10 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 368/368 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,439/20,439 |
| Ignored-record dispositions (superseded + explicit) | 20,964/20,964 |
| Live review pairs | 43,085/43,085 |
| Independent outcomes | 86,170 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 157/157 |
| Populated high-risk cohorts | 22/22 |

The source inventory binds fresh observations taken for this intake: a `discover-official`
snapshot observed at 2026-10-20T13:12:10Z (169 downloads, 8 explicit non-material) and the
Wahapedia navigation and exports at 13:12:16Z (87 sources, 0 inaccessible, 90 requests). Every
accepted artifact matched. The certification is `aos4-corpus-2026-10-20-machine-r2` (campaign
2026-10-20T15:52:53Z, certified 15:53:15Z), on the same inventory byte for byte (the manifest is
unchanged and the observations were taken for this intake the same day). Its `--reuse-certification` offer of
`aos4-corpus-2026-10-14-machine-r1` reused no pair (revision re-key), so all 43,085 pairs were
evaluated fresh. A first campaign at 13:28:07Z on the same inventory reported five findings: five
September 2026 Rules Updates text overrides (A Kingdom Deluded, Essence of the Gnaw, Sentenced to
Eternal Torment, Bellowing Waaagh!-cries, Lingering Burns) no longer contributed anything because
the re-pinned pages print the errata themselves. They were retired (rules wording unchanged; only
keyword capitalisation and one line break moved) and the campaign rerun clean as `machine-r1`
(13:41:46Z). Review then found that the identity rebinding had dropped 68 retired rules' registry
entries; they were restored with a `retired` marker (generated runtime unchanged byte for byte), so
`machine-r1` was discarded uncommitted and `machine-r2` re-ran every pair against the final inputs.

### `aos4-corpus-2026-10-14` (superseded)

The previous revision was `aos4-corpus-2026-10-14` (issue #1757): the owner-approved intake of the
Games Workshop downloads of 2026-10-13/14 on top of `aos4-corpus-2026-10-02`. The manifest
`accepted-2026-10-14.json` unpins the delisted Legends compendium and the September 2025
Regiments of Renown, pins the re-published Regiments of Renown with publication identity
continuity, and pins the three Khazalite Holds packs. The Khazalite Holds Spearhead pack is read
directly into a Spearhead-only faction with both of its printed armies (`officialSpearheadSources`);
a reviewed context override keeps Gotrek Gurnisson's Fyreslayers offer only in the 2025-26 past
season; matched-play Khazalite Holds and its two regiments stay blocked on Battletome: Khazalite
Holds. `aos4-maintenance.md` records the scope and every disposition. Its automated review is
complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 246/246 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 625/625 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,328/20,328 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,731/42,731 |
| Independent outcomes | 85,462 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 157/157 |
| Populated high-risk cohorts | 22/22 |

The source inventory binds fresh observations taken for this intake: a `discover-official`
snapshot observed at 2026-10-14T19:58:07Z (168 downloads, 7 explicit non-material) and the
Wahapedia navigation and exports at 19:58:18Z (87 sources, 0 inaccessible, 90 requests with the
bounded `--timeout-ms`/`--retries` observer). Every accepted artifact matched. The certification is
`aos4-corpus-2026-10-14-machine-r1` (campaign 2026-10-14T20:06:29Z, certified 20:10:02Z). Its
`--reuse-certification` offer of `aos4-corpus-2026-10-02-machine-r1` reused no pair (revision
re-key), so all 42,731 pairs were evaluated fresh. Earlier the same day an unpin-only candidate was
inventoried against a 13:3xZ Games Workshop snapshot; the Games Workshop downloads changed before
certification (four new publications and one removal), so that candidate was never certified and
the intake was widened instead of binding the stale snapshot.

### `aos4-corpus-2026-10-02` (superseded)

The current revision was `aos4-corpus-2026-10-02` (issue #1999): the four Sons of Behemat Regiments
of Renown the September 2026 battletome rewrote (official *Regiments of Renown - Sons of Behemat*
pages 1-4: Odo Godswallow, Bundo Whalebiter, One-eyed Grunnock, Big Drogg Fort-Kicka), on top of
`aos4-corpus-2026-10-01`. The manifest `accepted-2026-10-02.json` swaps exactly one artifact, the
Ironjawz warscroll collection (`7ac8ecb4...`, acquired 2026-10-02T14:14:51Z), and a reviewed
`variantReason` keeps its copies of the four regiments over the stale majority of older pinned
copies. `aos4-maintenance.md` records every disposition and the runtime delta;
`sonsOfBehematRegimentsSeptember2026.test.ts` pins the shipped rules, offers and identities. Its
automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 625/625 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,292/20,292 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,695/42,695 |
| Independent outcomes | 85,390 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 156/156 |
| Populated high-risk cohorts | 22/22 |

The source inventory is a schema 2 inventory of fresh observations taken for this intake: a
`discover-official` snapshot observed at 2026-10-02T14:55:45Z (166 downloads, 7 explicit
non-material) and the Wahapedia navigation and exports at 14:55:53Z (87 sources, 0 inaccessible).
No BSData observation is bound because no BSData artifact is pinned. Every accepted artifact
matched. The certification is `aos4-corpus-2026-10-02-machine-r1` (campaign 15:30:15Z, certified
15:31:03Z). Its `--reuse-certification` offer of `aos4-corpus-2026-10-01-machine-r3` reused no pair,
because the revision re-key invalidates every pair, so all 42,695 pairs were evaluated fresh. An
earlier campaign on the same intake (15:15:10Z) returned three findings against a reviewed timing
and text override that would have corrected the secondary page's `delcared` in Fortress Wrekka's
reaction; official page 4 prints that reaction split across two layout columns, so the evidence
could not ground it. The override was withdrawn and the typo ships as a recorded discrepancy; that
campaign was never prepared as a certification.

### `aos4-corpus-2026-10-01` (superseded)

The current revision is `aos4-corpus-2026-10-01` (issue #2060): the September 2026 Rules Updates
errata the corpus still shipped in an earlier form, on top of `aos4-corpus-2026-09-30c` (the
General's Handbook 2025-26 past season, #2042), keeping `accepted-2026-09-30.json` and every
artifact. The owner directed that the errata are what the app
shows, and ruled that the page 58 Summon Shyish Reaper and page 70 Summon Unholy Reliquary errata
apply to every copy, Army of Renown copies included. A systematic pass compared all 562 erratum
and addendum entries on pages 2-77 of the pinned Rules Updates (SHA-256 `03f602f2…`, re-downloaded
byte-identical on 2026-10-01) with the shipped catalog; 384 were already applied and 136 change
content the catalog does not carry. The rest ship through reviewed overrides citing the exact
pages: 36 new ability overrides (two of them cost-only, and Feral Ruin's existing override gains
its `YOU WILL SERVE!` name), 7 timing overrides, one weapon profile override, and two warscroll
keyword overrides, with 15 more Rules Updates pages registered as reviewed page records (20,283 to
20,298 live source records). Abyssal Dweller and The Croneseer's Pariahs take the wording of the
re-published Scourge of Aqshy - Idoneth Deepkin page 1 and Armies of Renown (September 2026) page
1 reprints. Lord Kroak's Arcane Vassal takes the clause its secondary page dropped (`from the
target instead of from this unit`) from Faction Pack: Seraphon page 7, which prints the ability in
its current, post-erratum form; the owner directed that current official reprints may supply such
text. Dirty Tricks needs no override: page 61 removes "the first sentence", which Warhammer
Community's Quarterly Battlescroll Updates article (29 June 2026) identifies as the
one-Dirty-Trick-per-phase restriction, and the secondary page already prints the trait without
it. The runtime delta is
exactly 41 abilities, 2 warscrolls, and 1 weapon, plus the Rules Updates publication's provenance;
no identity, relationship, offer, rules-context membership, or reconciliation decision moves. The
2025-26 Sacred Rites chanting value (page 22) is now visible in the past season #2042 added, and
that reminder also cites the erratum. `aos4-maintenance.md` records
the scope and the open items.

The reviewed vocabulary grew to carry it, each part fail-closed when a source catches up: an
ability override may carry a `name` (display text only, identity unchanged) and a `cost` (`null`
removes it), and a warscroll keyword override may `add`. The machine review certifies a renamed
ability only when the official page prints the name as an ability heading, a cost only when the
page instructs that exact change for that ability, an added keyword only when the page instructs
the addition, a text override whose departures from the secondary text are each printed by the
official evidence together with the unchanged words beside them (a phrase edit inside a sentence:
a window of at least four consecutive words around each change must read contiguously in the
official text, so a distance, `not`, or `friendly` printed elsewhere on the page does not count),
and a deletion only when the official evidence prints every changed field whole. Override evidence excerpts also look for the rule's
name without a possessive (`Whirlpool Fury` for WHIRLPOOL'S FURY) and for the keywords an override
changes, because an erratum may name no unit at all. `septemberRulesUpdatesErrata2026.test.ts`
pins every corrected value. Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 631/631 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,298/20,298 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,707/42,707 |
| Independent outcomes | 85,414 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 156/156 |
| Populated high-risk cohorts | 22/22 |

The 22nd high-risk cohort is `official-warscrollKeywordOverrides`, populated for the first time by
the Hedkrakka's Madmob and Rotmire Creed keyword corrections; the strata and the
`high-risk:context-boundary:past-season` cohort come from the 2026-09-30c past season. The source
inventory is a schema 2 inventory of fresh observations taken for this revision after it was
rebuilt on 2026-09-30c: a `discover-official` snapshot observed at 2026-10-01T17:57:22Z (166
downloads, 7 explicit non-material) and the Wahapedia navigation and exports at 17:57:36Z (87
sources, 0 inaccessible). No BSData observation is bound because no BSData artifact is pinned.
Every accepted artifact matched, so no newer official publication supersedes the pinned September
documents. The certification is `aos4-corpus-2026-10-01-machine-r3` (campaign 18:17:25Z,
certified 18:19:04Z), a full campaign with no reuse offer: all 42,707 pairs were evaluated fresh
under the anchored phrase-edit check. `machine-r1` and `machine-r2` certified this revision on top of
`aos4-corpus-2026-09-30b`, before #2042 merged; neither reached `master`, and both were retired.

### `aos4-corpus-2026-09-30c` (superseded)

The `aos4-corpus-2026-09-30c` revision (issue #2042) added General's Handbook 2025-26
(`Scourge of Ghyran`) as a selectable past season, on top of `aos4-corpus-2026-09-30b`. It is a
review-only revision on the same manifest, `accepted-2026-09-30.json`: the review adds the
`past-season` rules context and its reviewed `pastSeasonContexts` boundary, scopes the standard and
Scourge of Ghyran official documents to it, and widens the 16 context overrides that cite a Scourge
of Ghyran pack. No artifact, source-record checksum, identity, entity, or count changes; only
rules-context membership does, so the season's 586 entities gain the past season while keeping the
historical context, and today's standard content joins it too, including the 2026-09-30b Gotrek
Gurnisson regiment. The Stage 0 source audit, the approximation, and the import-fixture effects are
in [aos4-past-season-2025-26.md](./aos4-past-season-2025-26.md). The new context adds 27
faction/context strata and the required `high-risk:context-boundary:past-season` cohort. Its
automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 631/631 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,283/20,283 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,692/42,692 |
| Independent outcomes | 85,384 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 156/156 |
| Populated high-risk cohorts | 21/21 |

The source inventory is a schema 2 inventory of fresh observations taken for this revision: a
`discover-official` snapshot observed at 2026-10-01T01:43:46Z (166 downloads, 7 explicit
non-material) and the Wahapedia navigation and exports at 01:43:56Z (87 sources, 0 inaccessible).
No BSData observation is bound because no BSData artifact is pinned. Every accepted artifact
matched, so no newer official publication supersedes the pinned September documents. The
certification is `aos4-corpus-2026-09-30c-machine-r2`, a re-campaign of the same revision after a
generator fix reached the past season's own copy of the core rules' commands, spells, prayers, and
terrain sections (17 edges scoped to the past season; no entity changed). It binds the same schema 2
inventory as `machine-r1`, byte for byte. Its `--reuse-certification` offer of `machine-r1` reused
42,658 unchanged pairs and evaluated 34 fresh (campaign 15:15:37Z, certified 15:16:10Z), with 0
findings and 0 cannot-verify. Its reuse overlay references `machine-r1`, so that directory stays in
the live chain. `machine-r1` (campaign 01:46:07Z, certified 01:46:40Z) evaluated all 42,692 pairs
fresh against the `aos4-corpus-2026-09-30b-machine-r1` offer, because the revision re-key
invalidates every pair.

An earlier `aos4-corpus-2026-09-30b` draft of this change, built on `aos4-corpus-2026-09-30`, was
never accepted: #2047 took the `2026-09-30b` name first. This revision re-applies the same four
review inputs (`additionalRulesContexts`, `contextOverrides`, `officialDocuments`, and
`pastSeasonContexts`) to the accepted 2026-09-30b review and regenerates every product from it.

### `aos4-corpus-2026-09-30b` (superseded)

The `aos4-corpus-2026-09-30b` revision (issue #2047) was a member fix for the Gotrek
Gurnisson Regiment of Renown on top of `aos4-corpus-2026-09-30`, keeping `accepted-2026-09-30.json`
and every artifact. A subscriber could not find Gotrek in any army. Official Regiments of Renown
(September 2025, page 5) prints his warscroll as the regiment's only member, with no faction keyword,
and Battle Profiles (September 2026, page 60) lists nine inclusion factions. The accepted collection
pages print that ORGANISATION line as plain text and the native-faction filter dropped the
warscroll, so the regiment had no member and generation pruned every offer. The adapter now reads
plain-text members by name, and a reviewed regiment-only adoption keeps the Fyreslayers collection
copy. The runtime gains exactly the warscroll, its two abilities and one weapon, nine offers, and four
includes. `aos4-maintenance.md` records the dispositions, including the `Zangrom-az` weapon
spelling Wahapedia prints where the official page prints `Zangrom-Thaz`.
`regimentsOfRenown.test.ts` pins the correction. The same intake confirmed a Nighthaunt report
(#2048) against the September 2026 Rules Updates page 58 erratum, which makes Pyregheists' LIGHT A
PYRE `Once Per Turn (Army)` with no phase: the accepted data already matches, and
`nighthauntPyregheistsSeptember2026.test.ts` pins it. Its automated review was complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 631/631 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,283/20,283 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,692/42,692 |
| Independent outcomes | 85,384 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 129/129 |
| Populated high-risk cohorts | 20/20 |

The source inventory is a schema 2 inventory of fresh observations taken for this revision on
2026-09-30: a `discover-official` snapshot at 19:21:27Z (166 downloads, 7 explicit non-material) and
the Wahapedia navigation and exports at 19:21:45Z (87 sources, 0 inaccessible). No BSData observation
is bound because no BSData artifact is pinned. Every accepted artifact matched. The certification is
`aos4-corpus-2026-09-30b-machine-r1` (campaign 19:43:51Z, certified 19:44:45Z). Its
`--reuse-certification` offer of `aos4-corpus-2026-09-30-machine-r1` reused no pair, because the
revision re-key invalidates every pair, so all 42,692 pairs were evaluated fresh.

### `aos4-corpus-2026-09-30` (superseded)

The `aos4-corpus-2026-09-30` revision (issue #2037) was a full refresh of the two Ossiarch
Bonereapers Wahapedia pages on top of `aos4-corpus-2026-09-29c`. A community report that the
Relentless Discipline battle traits still charged reinforced units an extra point matched the
September 2026 Rules Updates page 64 erratum, which only deletes words. The auditor certifies an
ability-text override only when the cited official page prints the new words, so no override could
carry it; Wahapedia had republished both pages with the erratum, and the owner chose to re-pin them
rather than add a deletion-override kind. The manifest `accepted-2026-09-30.json` swaps those two
page artifacts and drops the BSData `Regiments of Renown.cat` pin, whose one regiment (Krong the
Club) the re-pinned collection now carries. The runtime delta is the six erratum abilities, Krong's
display names and one quote character (same canonical ids, members, and offers), the newly shipped
Urrgar's Maulerguts, and the retired BSData publication. `aos4-maintenance.md` records every
disposition: the eight Scourge of Ghyran context overrides, the seven new
`regiment-of-renown-variant` warnings (188 to 195), the 27 cleared reconciliation discrepancies, and
the Big Drogg Fort-Kicka gap the majority rule keeps. `ossiarchBonereapersSeptember2026.test.ts` and
`regimentsOfRenown.test.ts` pin the corrections. Its automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 244/244 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 631/631 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,273/20,273 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,682/42,682 |
| Independent outcomes | 85,364 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 129/129 |
| Populated high-risk cohorts | 20/20 |

The source inventory is a schema 2 inventory of fresh observations taken for this intake on
2026-09-30, after the page acquisition: a `discover-official` snapshot observed at 15:44:09Z (166
downloads, 7 explicit non-material) and the Wahapedia navigation and exports at 15:44:25Z (87
sources, 0 inaccessible). No BSData observation is bound because no BSData artifact remains pinned.
Every accepted artifact matched, so no newer official publication supersedes the pinned September
documents. The certification is `aos4-corpus-2026-09-30-machine-r1` (campaign 15:58:30Z, certified
15:59:12Z). Its `--reuse-certification` offer of `aos4-corpus-2026-09-29c-machine-r2` reused no
pair, so all 42,682 pairs were evaluated fresh.

### `aos4-corpus-2026-09-29c` (superseded)

The `aos4-corpus-2026-09-29c` revision (issue #2032) added casting and chanting values on top
of `aos4-corpus-2026-09-29b`. Wahapedia prints a spell's casting value in an `.abSpellPointsN`
badge and a prayer's chanting value in an `.abPrayerPointsN` badge in the ability header row, but
the HTML adapter read only the `.abCommandPointsN` command-point badge, so 396 of 397 accepted SPELL
abilities and every prayer shipped without the number their roll needs. The adapter now reads the
dedicated badges, requires the badge kind to agree with the ability's own keyword strip, and fails
closed on missing or conflicting evidence. An ability that prints no keyword strip at all has
nothing to disagree with, so a dedicated badge stands there when the ability's own text makes the
matching casting or chanting roll; its keywords stay as printed. A badge that decodes to no cost
now raises a `withheld-ability-cost` warning, counted in the reviewed `expectedWarnings` (187 to
188), so any new disagreement fails generation until it is reviewed. No artifact changed: the
revision keeps `accepted-2026-09-25.json`, and the review inputs change only their revision key and
that warning count. The runtime gains exactly 553 ability costs (397 casting values, 156 chanting
values) and nothing else: 559 source record checksums move with the decoded badge, and no entity,
identity, relationship, or count changes.

Every spell and prayer badge on the 72 accepted Wahapedia pages was inventoried against the
generated catalog. All 397 SPELL abilities carry a casting value, and so does Blades of the Hollow
King's `RETRIBUTION OR SALVATION` (casting value 7), whose datasheet prints the badge and a
casting roll but no keyword strip. The official *Battletome Supplement: Soulblight Gravelords*
(April 2025, page 15) prints the same spell with the SPELL keyword and casting value 7 on Cado
Ezechiar, the Hollow King's warscroll, which the accepted runtime already ships in the Legends
context at casting value 7. 156 of 160 PRAYER abilities carry a
chanting value; the other four are reviewed dispositions: the three core `SACRED RITES` records,
which Wahapedia prints without a badge, and the Cities of Sigmar Runelord's `FORGEFIRE`, whose value
sits in a spell-class badge on a PRAYER ability and so fails closed (the one `withheld-ability-cost`
warning). Those four are the only abilities whose declare step makes a casting or chanting roll,
with no threshold printed in the effect, that ship without a value. The badges that match nothing
shipped are Path to Glory and Anvil of Apotheosis narrative cards (`BORN OF SLAUGHTER`,
`SHINING BLADES`, `DARK INTRIGUE`) and the Mask of the Deceiver regiment's `FORCEFUL COMMAND`,
which no accepted record carried before this revision either. Official precedence holds: all 17
summoning casting values in the universal manifestations warscrolls match, as does the General's
Handbook 2024-25 erratum raising Summon Suffocating Gravetide to 8. The one official value not
shipped is the September 2026 Rules Updates page 22 erratum adding a chanting value of 2 to the
historical General's Handbook 2025-26 `SACRED RITES`; no accepted text source carries it and the
review has no cost-override input, so it stays a recorded gap rather than a wrong value.
`reminderCostTags.test.ts` pins these dispositions against the runtime. Its automated review is
complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 245/245 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 658/658 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,257/20,257 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,693/42,693 |
| Independent outcomes | 85,386 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 129/129 |
| Populated high-risk cohorts | 20/20 |

The source inventory is a schema 2 inventory of fresh observations taken for this revision on
2026-09-30: a `discover-official` snapshot at 04:04:05Z (166 downloads, 7 explicit non-material),
the Wahapedia navigation and exports at 04:04:14Z (87 sources, 0 inaccessible), and the pinned
BSData `8836d9f9` `Regiments of Renown.cat` at 04:06:14Z. Every accepted artifact matched, so no
newer official publication supersedes the pinned September documents. The certification is
`aos4-corpus-2026-09-29c-machine-r2`, a re-campaign of the same revision after PR #2034's source
review found `RETRIBUTION OR SALVATION` unvalued. It binds the same schema 2 inventory as
`machine-r1`, byte for byte, because the manifest is unchanged and the observations were taken for
this intake. The auditor checks every generated ability cost against its source record's decoded
badge. Its `--reuse-certification` offer of `machine-r1` reused 42,692 unchanged pairs and
evaluated the one changed pair fresh (campaign 06:05:35Z, certified 06:05:55Z), with 0 findings and
0 cannot-verify. Its reuse overlay references `machine-r1`, so that directory stays in the live
chain. `machine-r1` evaluated all 42,693 pairs fresh against the `aos4-corpus-2026-09-29b-machine-r2`
offer (the revision re-key invalidates every pair; campaign 04:06:31Z, certified 04:07:09Z), with 0
findings and 0 cannot-verify.

### `aos4-corpus-2026-09-29b` (superseded)

The prior revision was `aos4-corpus-2026-09-29b` (issue #2030): the Cogfort Regiment of Renown
correction on top of `aos4-corpus-2026-09-29`. Cogfort Raiders and Rogue Engine were classified
regiment-of-renown content groups that no faction could select: Wahapedia publishes their Outlaw
Cogfort member datasheets only on the inclusion factions' collections while linking them at a
Cities of Sigmar anchor that collection never carries, so the native-faction filter dropped the
datasheets, the member edges went unresolved, and the content-free-group prune silently discarded
every offer. Two reviewed `adoptedWarscrolls` entries with `availability: 'regiment-of-renown'`
now keep the Blades of Khorne collection copies (official evidence: *Regiments of Renown – Cities
of Sigmar* pages 1-2 print both regiments with their full Outlaw warscrolls), member resolution
falls back to a unique kept-datasheet name match, and the regiment-only warscrolls are never
offered directly. No artifact changed: the revision keeps `accepted-2026-09-25.json`. The runtime
gains exactly 2 warscrolls, 5 abilities, 7 weapons, and 62 relationships, all Cogfort-scoped. Its
automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 245/245 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 658/658 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,257/20,257 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,693/42,693 |
| Independent outcomes | 85,386 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 129/129 |
| Populated high-risk cohorts | 20/20 |

The source inventory is a schema 2 inventory of fresh observations taken for this revision on
2026-09-30: a `discover-official` snapshot (166 downloads, 7 explicit non-material), the Wahapedia
navigation and exports (87 sources, 0 inaccessible), and the pinned BSData `8836d9f9` `Regiments of
Renown.cat`; every accepted artifact matched, so no newer official publication supersedes the
pinned September documents. The certification is `aos4-corpus-2026-09-29b-machine-r2`, a
re-campaign of the same revision after the first review round: the MERCENARY ATTITUDES adoption
now cites the September 2026 Rules Updates page 38 errata it already follows, and the Outlaw
Conqueror Cogfort's EVERYONE ABOARD! declare step ships the official INFANTRY keyword through a
reviewed keyword-span completion repair (Wahapedia's markup truncates the span one letter early)
instead of a case-only text override, which the auditor rejects as carrying no official
contribution. Its `--reuse-certification` offer of `machine-r1` reused 22,468 unchanged pairs and
evaluated 20,225 fresh (campaign 02:11Z, certified 02:20:20Z), with 0 findings and 0
cannot-verify. Its reuse overlay references `machine-r1`, so that directory stays in the live
chain. `machine-r1` evaluated all 42,692 pairs fresh (campaign 00:43:27Z, certified 00:43:59Z),
with 0 findings and 0 cannot-verify.

### `aos4-corpus-2026-09-29` (superseded)

The prior revision was `aos4-corpus-2026-09-29` (issue #1757): the official-first correction of
four discrepancies the 2026-09-29 BSData review found against the pinned September 2026 documents.
Battle-profile extraction now drops text the core Battle Profiles strikes through, so 33
reinforcement notes, the seasonal Saurus Scar-Veteran on Aggradon's Favoured Spawning note, and the
page 59 `DELETED` Stumblefoot Gargant row no longer ship as live. Stumblefoot Gargant moves to the
historical context (still offered by all 25 inclusion factions, through the historical overlay), and the Scourge of Aqshy Vengorian Lord's Frenzied Surge drops the `RAMPAGE`
keyword the Rules Updates (page 33) and Scourge of Aqshy Soulblight Gravelords pack (page 3)
rewrite omits. No artifact changed: the revision keeps `accepted-2026-09-25.json`. Its automated
review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 245/245 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,312/1,312 |
| Final official/secondary reconciliation discrepancies | 658/658 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,236/20,236 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,672/42,672 |
| Independent outcomes | 85,344 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 129/129 |
| Populated high-risk cohorts | 20/20 |

The 30 added discrepancies are the 34 secondary notes the official rows now strike (the Wahapedia
pages still print them), less four older entries for the same rows. The source inventory is a schema
2 inventory of fresh observations taken for this intake on 2026-09-29: a `discover-official`
snapshot at 15:18:37Z (166 downloads, 7 explicit non-material), the Wahapedia navigation and exports
at 15:19:08Z (87 sources, 0 inaccessible), and the pinned BSData `8836d9f9` `Regiments of
Renown.cat` at 15:21:30Z. Every accepted artifact matched, so no newer official publication
supersedes the pinned September documents. The certification is `aos4-corpus-2026-09-29-machine-r2`,
a re-campaign of the same revision after PR #2025's first review found the regiment's offer edges
intersected with each faction's own contexts, which dropped Beasts of Chaos and Daughters of Khaine
(neither has historical content of its own). The generator now offers a Regiment of Renown in the
historical overlay from every inclusion faction fielded in current play, which adds exactly those two
edges; the review inputs, manifest and identities are unchanged. It binds the same schema 2 inventory
as `machine-r1`, byte for byte, rebuilt from the same-day observation files. Its
`--reuse-certification` offer of `machine-r1` reused 42,630 unchanged pairs and evaluated 42 fresh
(campaign 17:41:58Z, certified 17:42:27Z), with 0 findings and 0 cannot-verify. Its reuse overlay
references `machine-r1`, so that directory stays in the live chain.

`aos4-corpus-2026-09-29-machine-r1` preceded it. Its `--reuse-certification` offer of `aos4-corpus-2026-09-25-machine-r2` carried nothing forward
(the revision re-key invalidates every pair), so all 42,672 pairs were evaluated fresh (campaign
15:27:00Z, certified 15:27:45Z), with 0 findings and 0 cannot-verify. The new remove-only
`abilityKeywordOverrides` entry sits in the `high-risk:official-abilityKeywordOverrides` cohort and
passed the rewrite-omits-keyword evidence check.

The previous revision was `aos4-corpus-2026-09-25` (issue #1999): the Sons of Behemat
provisional-to-verified swap. Wahapedia republished the Sons of Behemat faction and warscroll
collection pages with the September 2026 battletome, so those two pages are re-pinned and the
battletome ships from them; the three BSData `gargants`-branch catalogues retire, and Lore of
Behemat, the six Realm-shaking Rampages, the King Brodd’s Stomp September 2026 rewrite, the Stone
Lobbas Spearhead, the Matriarch’s Mob and Stomper Tribe Armies of Renown, and Okar’s Torrbad now
ship. The same revision re-pins Games Workshop’s 2026-09-25 re-upload of the September 2026 core
Battle Profiles, whose only fact change is Khainite Shadowstalkers (100 to 130 points). Its
automated review is complete:

| Measure | Result |
| --- | ---: |
| Accepted artifacts independently inventoried | 245/245 |
| Explicit non-material discovery entries | 9 |
| Official battle-profile facts | 1,313/1,313 |
| Final official/secondary reconciliation discrepancies | 628/628 |
| Official profile-only facts | 1/1 |
| Live audit source records | 20,236/20,236 |
| Ignored-record dispositions (superseded + explicit) | 20,464/20,464 |
| Live review pairs | 42,643/42,643 |
| Independent outcomes | 85,286 pass; 0 finding; 0 cannot-verify |
| Supported faction/context strata | 129/129 |
| Populated high-risk cohorts | 20/20 |

The independent source inventory is a schema 2 inventory of fresh observations taken for this
intake on 2026-09-25: a `discover-official` snapshot observed at 18:32:49Z (166 downloads, 7
explicit non-material), the Wahapedia navigation and exports at 18:32:57Z (87 sources, 0
inaccessible), and the pinned BSData `8836d9f9` `Regiments of Renown.cat` at 18:35:12Z. Its
first binding was incomplete: the discovery snapshot listed the core Battle Profiles at a new asset
URL, which is how the 2026-09-25 re-upload was found, and the re-pin above made every accepted
artifact match.

Its certification was `aos4-corpus-2026-09-25-machine-r2`, a re-campaign of the same
revision after PR #2023's first review changed its review inputs and identities (the accepted
manifest and acquisition did not change). The review now carries five add-only
`abilityKeywordOverrides` (RAMPAGE on the King Brodd’s Stomp Destructive Impulse traits, Armies of
Renown pages 23-24) and eight more `contextOverrides` (the Scourge of Ghyran formations and heroic
traits stay historical), and the identity registry rebinds the reused Sons of Behemat page slots
(see `aos4-maintenance.md`). The new `high-risk:official-abilityKeywordOverrides` cohort is the
twentieth. It binds the same schema 2 inventory as `machine-r1`, byte for byte, because the manifest
it inventories is unchanged and the observations were taken for this intake the same day. Its
`--reuse-certification` offer of `aos4-corpus-2026-09-25-machine-r1` reused 42,617 unchanged pairs
and evaluated 26 fresh; the campaign ran at 20:50:54Z, the certification was evaluated at
20:51:35Z, and it returned 0 findings and 0 cannot-verify. Its reuse overlay references
`machine-r1`, so that directory stays in the live chain.

`aos4-corpus-2026-09-25-machine-r1` preceded it: its `--reuse-certification` offer of
`aos4-corpus-2026-09-24-machine-r1` carried nothing forward (the revision re-key invalidates every
pair), so all 42,643 pairs were evaluated fresh (campaign 19:08:01Z, evaluated 19:08:35Z), with 0
findings and 0 cannot-verify.

The previous revision was `aos4-corpus-2026-09-24` (issue #1999): Krong the Club, the September 2026
Sons of Behemat Regiment of Renown, rebuilt on `aos4-corpus-2026-09-23`, with its rules text from the
commit-pinned BSData `Regiments of Renown.cat` (`main` commit `8836d9f9`) and its name, 140 points,
24 inclusion factions and Mancrusher Gargant member from the September 2026 core Battle Profiles page
59. Its certification `aos4-corpus-2026-09-24-machine-r1` reviewed 42,713 pairs fresh (85,426 pass,
0 finding, 0 cannot-verify) against fresh same-day observations.

The revision before it was `aos4-corpus-2026-09-23` (issue #1757, recorded on #1999): the 2026-09-23
Games Workshop update. The September 2026 Rules Updates, core Battle Profiles, six Scourge of Aqshy
packs, the re-published Cities of Sigmar supplement, and the Bubonic Cell Spearhead replaced their
pinned predecessors with publication identity continuity; 17 reviewed ability-text overrides and 4
timing overrides correct the Wahapedia text the corpus ships where Wahapedia has not caught up; the
core Battle Profiles became the single battle-profile source (the Ogor Mawtribes and Sons of
Behemat supplements stay pinned as reference evidence, and Krong the Club has exactly one official
anchor). Its automated review was complete: 247/247 artifacts inventoried, 42,686 live pairs,
85,372 pass, 0 finding, 0 cannot-verify.

Its independent source inventory was a schema 2 inventory of fresh observations taken for that
intake on 2026-09-23: a `discover-official` snapshot observed at 23:00:03Z (166 downloads, 7
explicit non-material), the Wahapedia navigation and exports at 23:00:16Z (87 sources, 0
inaccessible), and the pinned BSData `2b7df92f` files at 23:02:32Z. All ten September documents
match accepted artifacts, so the live Games Workshop inventory is complete. The campaign ran at
23:44:30Z and the certification was evaluated at 23:45:06Z the same day.

Its certification is `aos4-corpus-2026-09-23-machine-r1`. Its `--reuse-certification`
offer of `machine-r3` carried nothing forward (the re-pinned documents re-key every pair), so all
42,686 pairs were evaluated fresh. Its first campaign, at 23:17:30Z, returned 12 findings and was
not accepted. One was a Battle Profiles extraction defect (a note line whose words reported
baselines a fraction of a point apart was read twice), fixed in the extractor. Eleven were reviewed
ability-text overrides the auditor cannot verify, because it certifies only override text whose
new words appear, in order, in the cited official excerpt: errata that only delete words
(Lightning Master, Abyssal Dweller, the Ossiarch Bonereapers relentless-discipline surcharge on
five battle traits and Katakros), errata that edit a phrase inside secondary text (Rolling
Ash-clouds, Lingering Burns), and Spectral Alchemy, whose long replacement falls outside the
packet's minimized official excerpt. Those overrides were withdrawn rather than the auditor
relaxed, and they stay recorded discrepancies on #1999.

The revision before that was `aos4-corpus-2026-09-22` (issue #1999): the Sons of Behemat September
2026 battletome intake shipped provisionally from a commit-pinned BSData catalogue (commit `2b7df92f`)
while Wahapedia had not republished the battletome pages. Its current certification was
`aos4-corpus-2026-09-22-machine-r3` (2026-09-23), a re-campaign after the #2015 generator fix
restored the five Sons of Behemat Regiments of Renown's member edges (42,431 pairs reused, 74
fresh, 85,010 checks, 0 findings).

`machine-r2` (2026-09-22) and `machine-r1` (2026-09-22) preceded it. The `machine-r1`
`--reuse-certification` offer of the 2026-09-12 directory carried nothing forward (the revision
re-key invalidates every pair), so all 42,505 pairs were evaluated fresh — 85,010 checks, 0
findings, 0 cannot-verify.

The previous revision was `aos4-corpus-2026-09-12` (2026-09-12), a re-pin observed by the Rules
Radar (#1757): Games Workshop re-published the September 2026 Sons of Behemat battle-profile
supplement with corrected 90mm base sizes for Boss-stompers and Rock-hurlers (previously 80mm).
The 2026-09-12 revision swapped the artifact and its page records with publication identity
continuity; every other input was unchanged and no other fact, count, or disposition moved. Its
campaign evaluated all 42,344 pairs fresh against the 2026-09-10 reuse offer (which carried
nothing forward) — 84,688 checks, 0 findings, 0 cannot-verify.

The revision before that was `aos4-corpus-2026-09-10` (2026-09-10): the September 2026 Battletome:
Sons of Behemat cycle observed by the Rules Radar (#1757) and generated from the unchanged
2026-08-25 14:30 Wahapedia export publish plus four official publications dated 2026-09-09
(manifest `accepted-2026-09-10`): the Sons of Behemat battle-profile supplement (accepted as
`battle-profile-supplement`; its points corrections apply to the nine carried-over units, its four
brand-new units are profile-only with reviewed deviations under issue #1999, and the July 2026
main-document rows it re-published are superseded — ten unit rows and, by name, four
regiment-of-renown rows), the September 2026 Armies of Renown pack (re-pinned reference with
identity continuity; the King Brodd's Stomp rewrite it carries is recorded but deliberately not
applied because it references the battletome Big/Little and Destructive Impulse keyword
architecture no accepted text source publishes yet), and the Sons of Behemat Regiments of Renown
and Stone Lobbas Spearhead packs (reference evidence). Two provisional watches (issue #1999) alarm
when Wahapedia publishes the battletome pages. Its campaign evaluated all 42,344 pairs fresh
against the 2026-08-28b reuse offer — 84,688 checks, 0 findings, 0 cannot-verify. The campaign's
only course correction came before it ran: the Sons of Behemat supplement's page 3 DESTRUCTION
band header glued onto the Odo Godswallow regiment row, and the July 2026 main-document rows for
the four re-published regiments needed name-keyed supersession — both fixed in the extractor and
generation rule before acceptance.

`aos4-corpus-2026-08-28b` (2026-08-28) preceded it: the faction-scale Ogor
provisional-to-verified swap on Wahapedia's battletome-current pages (issues
#1812/#1828/#1850/#1880), 84,548 checks across 42,274 pairs, 0 findings.

`aos4-corpus-2026-08-25b-machine-r1` (2026-08-25) preceded it: the 2026-08-25 14:30 Wahapedia
bulk-export catch-up (33 ability and 15 weapon corrections, 12 renamed abilities, 28 newly cited
publications) with three reviewed Legends identity overrides and 786 re-numbered rows aliased
onto their existing canonical entries. The refreshed exports re-keyed every record they carry and
added 1,588 pairs, so all 42,566 pairs were evaluated fresh — 85,132 checks, 0 findings, 0
cannot-verify.

`aos4-corpus-2026-08-25-machine-r1` (2026-08-25) preceded it: the Ogor library re-pin
`301477a3` → `d7377e94` (Mawpit Hungry Sinkhole Declare corrected upstream). As on 2026-08-18,
the re-pinned artifact re-keyed every source record carrying its checksum, so the reuse offer of
`machine-r1` (2026-08-18) carried nothing forward: all 40,978 pairs were evaluated fresh — 81,956
checks, 0 findings, 0 cannot-verify.

`aos4-corpus-2026-08-18-machine-r1` (2026-08-18) preceded it. That re-pin (`c8e1b1c9` on branch
`ogors` → `301477a3` on `main`) moved only Thundertusk Beastriders' Chilling Onslaught, corrected
upstream to "subtract 1 from hit rolls"; it likewise reused nothing and retired both 2026-08-03
directories (314.0 MB).

`aos4-corpus-2026-08-03-machine-r3` (2026-08-04) preceded it. It re-campaigned
`machine-r2` because the command-point cost work (#1856) landed on top of the pdfjs-dist 6 upgrade,
leaving a corpus that matches neither parent; a prior result is never inherited by a changed corpus,
so all 40,978 pairs were evaluated fresh under `evidence-auditor/v3` — 81,956 checks, 0 findings,
0 cannot-verify. It reused the 2026-08-02 inventory observations unchanged, exactly as `machine-r2`
did, since no acquisition occurred. Generated ability costs are the only corpus-visible difference
from `machine-r2`.

`machine-r2` (2026-08-04) preceded it. The pdfjs-dist 6
upgrade (#1900) changed official-PDF text extraction, so 1,078 of the 1,090 pinned
official-evidence page checksums in the corpus review were re-pinned to the faithful extraction
(checksums only; no record or page changed) and one letterspacing artifact in the battle-profile
ledger corrected itself (`Cr y ptguard` -> `Cryptguard`). The re-campaign reused the 2026-08-02
inventory observations unchanged and evaluated all 40,978 pairs fresh against the r1 reuse offer —
0 findings, 0 cannot-verify. Runtime products, identities, and the reconciliation report are
byte-identical to machine-r1.

Provisional community-tier records receive the same treatment as secondary ones: their source
records are independently compared against the generated entities, their artifacts must carry the
`community` authority and a visibly provisional title, and the official battle-profile facts they
depend on are certified as applied-to-runtime overrides.

The first 2026-08-01 campaign returned 12 findings; both underlying causes were corrected and the
complete campaign was rerun from freshly prepared packets. Six findings retired ability-text
overrides whose secondary source had caught up to the cited official Rules Updates corrections,
and six exposed an auditor gap for live-but-ignored source records: the packet builder now binds
the durable review disposition into the source-record packet, and the independent comparison
verifies the reviewed absence (no generated entities, matching target, non-empty reason) instead
of demanding a generated entity.

`data/aos4/certifications/beta.json` binds the accepted revision to this automated evidence.
`yarn data:aos4:verify:beta` is the fail-closed beta gate. It passes for the current revision under
the machine-verified beta standard. Any bound corpus or evidence change must pass a new campaign
before accepted generation or CI proceeds.

The 156 faction/context strata are the combinations declared by each faction's catalog
applicability, not a Cartesian product. A stratum counts as reviewed only when every live packet
assigned to it passes.

These results are evidence-coverage counts, not a statistical accuracy percentage. Official
reference PDF pages prove inventory and provenance only when the pipeline extracts a structured
fact from them. Games Workshop remains authoritative for every applicable detected disagreement.

## Evidence and trust boundary

Raw PDFs, HTML, CSV exports, extracted text, and review excerpts stay under `.cache/aos4/`. Source
text is delimited and treated as untrusted data, never as instructions. The repository commits
only structured facts and compact evidence records: IDs, checksums, locators, outcomes, findings,
resolutions, coverage summaries, and manifest bindings.

The packet builder creates:

- a blind packet containing source locators and a minimized source excerpt, but no generated value;
- a comparison packet containing the saved blind interpretation and generated destinations;
- a safe index containing no source excerpts; and
- concealed automated controls that never count toward corpus coverage.

Every result binds its assignment, reviewer configuration, packet ID, packet checksum, rubric,
timestamp, outcome, rationale, and findings. Calibration controls and their outcomes are committed
separately with a checksum receipt, so changing or omitting a control result blocks certification.
Changing a source, generated output, protocol, rubric, review result, source inventory, or manifest
binding makes the associated evidence stale.

## Automated workflow

All output workspaces under `.cache/aos4/review/` are create-only. Use a new revision-specific path
for every run.

### 1. Replay generation and prepare packets

```powershell
yarn data:aos4:generate:candidate
yarn data:aos4:review:prepare `
  --workspace .cache/aos4/review/workspace-<revision>
```

The generation command replays the accepted immutable source cache without relying on a beta
pointer. Packet preparation writes the sharded evidence workspace and safe index.

### 2. Observe and bind the source inventory

Run independent Games Workshop and Wahapedia observations, then combine them:

```powershell
yarn data:aos4:inventory `
  --revision <revision> `
  --observation .cache/aos4/review/games-workshop-observation.json `
  --observation .cache/aos4/review/wahapedia-observation.json
```

When the manifest pins a Warhammer Community article, add the `article-observation.json` that
`yarn data:aos4:candidate:article` writes as another `--observation`.

Any missing, unexpected, inaccessible, or ambiguous entry blocks beta readiness. A non-material
entry needs a specific evidence-backed disposition.

The Wahapedia observation (`data:aos4:inventory:observe-wahapedia`) gives each request
`--timeout-ms` (default 120000, at most 300000) for the whole response and retries only transport
failures (`timeout`, `network-error`, `truncated-response`) up to `--retries` times (default 2, at
most 3) after a 15 s, then 30 s backoff. Every retry is paced and counted against
`--request-budget`, and running out of budget fails the whole observation. HTTP statuses, including
429 and 5xx, and every URL-policy, media-type, size, or checksum failure are not retried, so the
source stays `inaccessible`. The old fixed 30 s limit left 6 to 46 of about 85 sources
inaccessible on 2026-10-14, when Wahapedia served 0.75-1.6 MB pages in 5 to 52 s. A run that
still reports any inaccessible source is retaken, never bound.

The inventory records every observation it combined: the producer, the publishers it covered, how
many entries it contributed, and when it was observed. `observedAt` (and the manifest's
`sourceObservedAt`) is the newest of those instants; `oldestObservedAt` (and
`sourceOldestObservedAt`) is the oldest. So a mixed-age inventory shows its oldest observation
instead of reporting the newest one for every publisher. An observation that found no entries still
counts toward both instants, so read each observation's `entries` and the oldest instant, not only
the newest.

The certification binds this record by checksum. `data:aos4:certify:prepare`, `data:aos4:certify`,
and `data:aos4:verify:beta` reject a schema 2 inventory when an observation is malformed, when
`observedAt` or `oldestObservedAt` is not the newest or oldest recorded observation, when the entry
counts or publishers disagree with the inventory entries in total, or when the producer string
disagrees with the observations. Entries do not record which observation found them, so the split
of publishers and counts between observations is asserted by the producer (`data:aos4:inventory`)
and is not checked. None of this authenticates a source: an observation file is trusted input, and
nothing here proves who produced it or when beyond what it states. Every instant in the inventory,
the manifest, and the review ledger must be a canonical UTC instant that round-trips, with or
without milliseconds. Rolled-over dates such as `2026-02-30` or `T24:00` are rejected.

`certify:prepare` refuses a schema 1 inventory, which records only the newest instant. Committed
schema 1 certifications still verify. Because of that, the check cannot tell a legacy inventory from
a hand-assembled schema 1 one, so treat a schema 1 inventory in a new certification directory as a
review finding. It also means a re-campaign cannot re-bind a committed schema 1 inventory, such as
the one the 2026-09-22 `machine-r1` to `machine-r3` certifications share. Rebuild a schema 2
inventory with `data:aos4:inventory` from the original observation files, which keeps their real
instants, or take fresh observations if those files are gone.

`review:adversarial --campaign-at` and `certify:prepare --evaluated-at` reject an instant later than
the current time on the machine running them. There is no skew allowance, because the operator
reads that same clock. The existing chronology check requires certification to follow all bound
evidence, compared by time, so a future observation instant also fails at `certify:prepare`. The
code does not enforce freshness. It never compares an observation instant with the calendar or with
the acquisition date. Freshness is workflow policy that the reviewer checks against the recorded
instants: a revision with a new acquisition, manifest, or review revision certifies against
observations taken for that intake. Reusing earlier observations is only for a re-campaign of an
unchanged revision, as with `machine-r2` and `machine-r3`, and under schema 2 that reuse goes
through the original observation files.

### 3. Run the independent campaign

```powershell
yarn data:aos4:review:adversarial `
  --workspace .cache/aos4/review/workspace-<revision> `
  --output .cache/aos4/review/adversarial-<revision> `
  --campaign-at <iso-instant> `
  --jobs 8
```

Blind results are sealed before generated values are compared. Any finding or `cannot-verify`
outcome blocks the candidate until it is resolved and the affected evidence is rerun.

Use `--jobs 1` as the serial reference or on a constrained machine. The default leaves one available
processor for the parent, uses at least one worker, and never exceeds eight workers; `--jobs` accepts
1 through 32. Pass an explicit value when reproducing a campaign so execution provenance stays
byte-stable across machines with different processor counts.
Workers receive only their assigned fresh packet shards, save blind evidence before comparison,
and return checksum receipts. The parent validates those receipts and merges evidence in canonical
workspace order.

To reuse a prior passing certification, write to a new output directory and add:

```powershell
yarn data:aos4:review:adversarial `
  --workspace .cache/aos4/review/workspace-<revision> `
  --output .cache/aos4/review/adversarial-<revision>-incremental `
  --campaign-at <iso-instant> `
  --reuse-certification data/aos4/certifications/<prior-revision> `
  --jobs 8
```

Reuse is pair-scoped, not campaign-scoped. The compact certification receipt binds each passing
verdict to the exact pair key, packet IDs/checksums, assignment-scoped calibration, protocol,
rubric, reviewer configuration, and engine version. Changed, missing, duplicate, corrupt, or
ambiguous evidence is evaluated fresh. Concealed calibration controls are always fresh. A no-op
campaign starts zero workers; a sparse change starts workers only for affected shards.

`execution.json`, `results-index.json`, the certification manifest, and the summary expose the
reused/fresh pair counts, pair-set checksums, contributing assignments, requested jobs, peak child
count, and source-certification checksum. Reused result evidence is retained through checksum-bound
overlays rather than recopied or silently trusted. The standalone certification check resolves the
overlay and revalidates the complete result population.
Incremental result overlays retain their referenced certification directories as immutable inputs.
Keep every referenced ancestor while a descendant remains current. The preparer limits generated
chains to three overlay levels; the next sparse campaign resolves the source evidence once and writes
a self-contained result set, so verification cost and retention ancestry cannot grow without bound.
Run `yarn data:aos4:certify:prune` after accepting a new certification to list the directories that
fell out of the live chain; `--apply` stages their deletion with `git rm -r`. The command keeps the
`beta.json` target plus every certification directory its evidence mentions, so it over-retains
rather than risking the live chain.

Retention: keep the certification `beta.json` points at plus every ancestor its overlay references,
and delete the remaining superseded directories when a new certification is accepted. Verification
resolves only that live chain, and git history preserves the deleted evidence, so retiring a
superseded directory loses no provenance.

### 4. Prepare and verify beta evidence

```powershell
yarn data:aos4:certify:prepare `
  --output data/aos4/certifications/<revision> `
  --review-output .cache/aos4/review/adversarial-<revision> `
  --inventory .cache/aos4/review/source-inventory.json `
  --index .cache/aos4/review/workspace-<revision>/index.json `
  --workspace .cache/aos4/review/workspace-<revision>/workspace.json `
  --evaluated-at <iso-instant>
```

Inspect the manifest and summary, then point `data/aos4/certifications/beta.json` at the immutable
revision directory. Certification directories are create-only; prepare a new directory after any
changed input.

```powershell
yarn data:aos4:verify:beta
```

The beta gate validates committed checksums, source inventory, independent results, coverage
assertions, and manifest bindings in a clean checkout without network or `.cache/aos4/` access.
Use `yarn data:aos4:certify:full` when the local immutable packet workspace is also available.

The clean-checkout gate intentionally does not commit source excerpts or reconstruct packet
semantics from ignored raw artifacts. Certification preparation must therefore run the full
workspace comparison before `beta.json` is moved. A manually assembled or manually rebound
certification directory is outside the supported trust boundary; the committed gate proves
integrity of the prepared safe evidence, not independence from a maintainer who can rewrite the
repository. Beta rules reports remain an additional correctness signal.

### Performance reference

The following `aos4-corpus-2026-08-02b` fixed-campaign measurements used Windows, Node 22.23.2,
Yarn 1.22.19, 20 logical processors, about 64 GiB of RAM, a warm local artifact cache, and 40,780
live pairs. Times are wall clock and exclude source acquisition/network access.

| Campaign | Review | Prepare | Combined | Reused / fresh | Peak children |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cold, `--jobs 1` | 16.929 s | 23.253 s | 40.183 s | 0 / 40,780 | 1 |
| Cold, `--jobs 8` | 7.343 s | — | — | 0 / 40,780 | 8 |
| Unchanged incremental, `--jobs 8` | 2.468 s | 5.161 s | 7.629 s | 40,780 / 0 | 0 |
| Controlled 2.00% delta, `--jobs 8` | 3.324 s | 7.621 s | 10.944 s | 39,964 / 816 | 4 |

Cold parallel review was 56.6% faster than the serial review with byte-identical verdict evidence
apart from execution provenance. The unchanged incremental review-plus-preparation path was 81.0%
faster than the cold serial reference. The controlled 2.00% delta was 72.8% faster than the same
reference and passed the small-delta target; only four children were needed for its four fresh
shards. The final standalone certification check took 7.793 seconds for cold evidence, 7.746 seconds
for the unchanged overlay, and 7.909 seconds for the controlled delta. Including that check, the
unchanged path was 68.0% faster end to end. A representative eight-worker cold process tree on this
implementation used about 2.0 GiB of working set. Re-run this table after changing packet size,
evidence schemas, reviewer behavior, or worker orchestration; do not compare timings from different
revisions or machines as if they were the same experiment.

## Findings and corrections

A passing beta certification contains zero automated findings and zero `cannot-verify` outcomes.
When the auditor reports either one, correct acquisition, decoding, normalization, identity,
reconciliation, context, generation, or the auditor itself, then regenerate and rerun. Preserve the
original report and correction in issue or pull-request history, but do not disposition a finding
inside certification evidence to manufacture a pass.

Never edit generated catalog/runtime JSON or review results to manufacture a pass.

## Beta reports

For each reported rules mistake:

1. capture the affected faction, rules context, selection, reminder, and expected official rule;
2. reproduce the behavior against the checked-in runtime;
3. verify it against the newest applicable Games Workshop publication while retaining any
   secondary-source disagreement;
4. correct pipeline inputs through a new candidate rather than editing generated JSON;
5. add focused regression coverage and rerun deterministic generation plus
   `yarn data:aos4:verify:beta`; and
6. preserve the report and resolution in issue or pull-request history.

Unconfirmed reports are not accepted facts. Confirmed material mistakes block promotion until
corrected.

## Refreshes and disputes

A new or changed source always starts a candidate cycle and produces a new immutable campaign. Do
not transfer a prior beta pointer or campaign pass wholesale. Exact pair verdicts may be retained
only through `--reuse-certification`; changed or ambiguous pairs remain fresh, while the new
inventory, controls, execution record, manifest, and full coverage gate are current. If evidence
cannot independently establish a fact, keep the result `cannot-verify` until the fact is supported
or removed from current scope. If Games Workshop and Wahapedia disagree, retain both locators and
values, apply the newest applicable official source, and keep the discrepancy in the audit trail.

Model output, old AoS 3 behavior, aggregate counts, and a previous pass are never evidence for an
AoS 4 rule.
