import { createHash } from 'node:crypto'
import { artifactId, sourceRecordId, type SourceRecordId } from '../../domain'
import type { WahapediaDataset, WahapediaRecordMeta } from '../wahapedia'
import type {
  UniversalCardAbility,
  UniversalCardsExtraction,
  UniversalCardsReview,
} from './universalManifestations'

/**
 * A reviewed official document that reprints the universal manifestation cards (#1757; the
 * December 2026 Endless Spells Update). Its cards replace the universal container's warscrolls and
 * summoning spells wholesale, the official text winning over the secondary page that still prints
 * the previous cards, and its universal artefacts join the container for the seasonal context.
 */
export interface CorpusOfficialUniversalCardSource extends UniversalCardsReview {
  artifactChecksum: string
  /** Dataset id of the reviewed universal container (`universalFactionContent`) the cards belong to. */
  factionId: string
  /** Checksum of the reviewed extraction; a re-upload or reader change fails closed. */
  checksum: string
  reason: string
}

const canonical = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()
const checksum = (value: unknown): string =>
  createHash('sha256').update(JSON.stringify(value), 'utf8').digest('hex')
const description = (ability: Pick<UniversalCardAbility, 'declare' | 'effect'>): string =>
  [...(ability.declare ? [`Declare: ${ability.declare}`] : []), `Effect: ${ability.effect}`].join('\n')
/** `SUMMON THE BURNING HEAD` and the secondary's `SUMMON BURNING HEAD` summon the same manifestation. */
const summoned = (name: string): string => canonical(name.replace(/^SUMMON\s+(THE\s+)?/i, ''))

/** Takes the first unused old row with the same key, so its canonical identity carries over. */
const claimer = <T>(rows: T[], key: (row: T) => string) => {
  const unused = [...rows]
  return (value: string): T | undefined => {
    const index = unused.findIndex(row => key(row) === value)
    return index < 0 ? undefined : unused.splice(index, 1)[0]
  }
}

export const mergeOfficialUniversalCards = (
  dataset: WahapediaDataset,
  sources: Array<{ entry: CorpusOfficialUniversalCardSource; extraction: UniversalCardsExtraction }>
): WahapediaDataset => {
  if (!sources.length) return dataset
  let next: WahapediaDataset = {
    ...dataset,
    warscrolls: [...dataset.warscrolls],
    warscrollAbilities: [...dataset.warscrollAbilities],
    warscrollWeapons: [...dataset.warscrollWeapons],
    warscrollKeywords: [...dataset.warscrollKeywords],
    factionAbilityTypes: [...dataset.factionAbilityTypes],
    factionAbilitySubtypes: [...dataset.factionAbilitySubtypes],
    factionAbilities: [...dataset.factionAbilities],
  }

  sources.forEach(({ entry, extraction }) => {
    if (extraction.checksum !== entry.checksum) {
      throw new Error(
        `Official universal cards ${entry.artifactChecksum} no longer match their reviewed extraction (${extraction.checksum})`
      )
    }
    if (!next.factions.some(faction => faction.id === entry.factionId)) {
      throw new Error(`Official universal cards name an unknown container ${entry.factionId}`)
    }
    const pageRecord = (page: number) =>
      sourceRecordId('games-workshop', `${entry.artifactChecksum}:page:${page}`)
    const meta = (
      section: string,
      value: unknown,
      pages: number[],
      kinds: WahapediaRecordMeta['rulesContextKinds'],
      identity?: SourceRecordId
    ): WahapediaRecordMeta => ({
      file: 'GamesWorkshopRules.pdf',
      row: 0,
      artifactId: artifactId(entry.artifactChecksum),
      sourceRecordId: sourceRecordId('games-workshop', `${entry.artifactChecksum}:${section}`),
      // A replaced record keeps the identity it had; a new one is keyed checksum-free, so a
      // re-upload of the same document keeps every canonical id.
      identitySourceRecordId: identity ?? sourceRecordId('games-workshop', `universal-cards:${section}`),
      recordChecksum: checksum(value),
      section,
      ...(kinds ? { rulesContextKinds: kinds } : {}),
      officialSourceRecordIds: pages.map(pageRecord),
    })
    const identityOf = (old: { meta: WahapediaRecordMeta }) =>
      old.meta.identitySourceRecordId ?? old.meta.sourceRecordId

    extraction.manifestations.forEach(card => {
      const matches = next.warscrolls.filter(
        warscroll =>
          warscroll.factionId === entry.factionId && canonical(warscroll.name) === canonical(card.name)
      )
      if (matches.length !== 1) {
        throw new Error(
          `Official universal card ${card.name} matches ${matches.length} ${entry.factionId} warscrolls`
        )
      }
      const old = matches[0]
      const { meta: oldMeta, ...unchanged } = old
      const kinds = oldMeta.rulesContextKinds
      const value = {
        ...unchanged,
        name: card.name,
        move: card.move,
        save: card.save,
        control: card.banishment,
        health: card.health,
        ward: card.ward,
        descriptionHtml: `<b>SUMMONING REFERENCE</b><br><ul>${card.summoningReference.map(line => `<li>${line}</li>`).join('')}</ul>`,
      }
      // `old` first keeps every key, meta included, in its original position.
      next.warscrolls[next.warscrolls.indexOf(old)] = {
        ...old,
        ...value,
        meta: meta(`${card.section}/warscroll`, value, card.pages, kinds, identityOf(old)),
      }

      const own = <T extends { warscrollId: string }>(rows: T[]) =>
        rows.filter(row => row.warscrollId === old.id)
      const oldAbilities = claimer(own(next.warscrollAbilities), row => canonical(row.name))
      const abilities = card.abilities.map((ability, index) => {
        const previous = oldAbilities(canonical(ability.name))
        const value = {
          warscrollId: old.id,
          line: String(index + 1),
          name: ability.name,
          descriptionHtml: description(ability),
          legendHtml: '',
          abilityType: previous?.abilityType ?? '',
          isReaction: /\breaction\s*:/i.test(ability.timing),
          conditionHtml: ability.timing,
          keywordsHtml: ability.keywords.map(keyword => keyword.toUpperCase()).join(', '),
          abilityPhase: '',
          pointsType: '',
          points: '',
        }
        return {
          ...value,
          meta: meta(ability.section, value, [ability.page], kinds, previous && identityOf(previous)),
        }
      })
      const oldWeapons = claimer(own(next.warscrollWeapons), row => canonical(row.name))
      const weapons = card.weapons.map(weapon => {
        const previous = oldWeapons(canonical(weapon.name))
        const value = {
          warscrollId: old.id,
          line: String(weapon.line),
          name: weapon.name,
          range: weapon.range,
          attacks: weapon.attacks,
          hit: weapon.hit,
          wound: weapon.wound,
          rend: weapon.rend,
          damage: weapon.damage,
          weaponType: weapon.weaponType,
          abilitiesHtml: weapon.abilities,
          hasBattleDamage: null,
        }
        return {
          ...value,
          meta: meta(weapon.section, value, [card.pages[0]], kinds, previous && identityOf(previous)),
        }
      })
      const oldKeywords = claimer(own(next.warscrollKeywords), row => canonical(row.keyword))
      const keywords = card.keywords.map((keyword, index) => {
        const previous = oldKeywords(canonical(keyword))
        const value = { warscrollId: old.id, keyword, isFactionKeyword: null, parameter: '' }
        return {
          ...value,
          meta: meta(
            `${card.section}/keyword:${index + 1}`,
            value,
            [card.pages[0]],
            kinds,
            previous && identityOf(previous)
          ),
        }
      })
      next = {
        ...next,
        warscrollAbilities: [
          ...next.warscrollAbilities.filter(row => row.warscrollId !== old.id),
          ...abilities,
        ],
        warscrollWeapons: [...next.warscrollWeapons.filter(row => row.warscrollId !== old.id), ...weapons],
        warscrollKeywords: [...next.warscrollKeywords.filter(row => row.warscrollId !== old.id), ...keywords],
      }
    })

    extraction.lores.forEach(lore => {
      const shipped = next.factionAbilities.filter(
        ability =>
          ability.factionId === entry.factionId &&
          canonical(ability.subtypeName ?? '') === canonical(lore.name)
      )
      if (shipped.length !== lore.spells.length) {
        throw new Error(
          `Official lore ${lore.name} prints ${lore.spells.length} spells; ${entry.factionId} has ${shipped.length}`
        )
      }
      const claim = claimer(shipped, row => summoned(row.name))
      lore.spells.forEach(spell => {
        const old = claim(summoned(spell.name))
        if (!old)
          throw new Error(
            `Official lore ${lore.name} spell ${spell.name} has no ${entry.factionId} counterpart`
          )
        const { meta: oldMeta, ...rest } = old
        const value = {
          ...rest,
          name: spell.name,
          descriptionHtml: description(spell),
          conditionHtml: spell.timing,
          keywordsHtml: spell.keywords.map(keyword => keyword.toUpperCase()).join(', '),
          pointsType: 'Spell',
          points: String(spell.castingValue),
        }
        next.factionAbilities[next.factionAbilities.indexOf(old)] = {
          ...value,
          meta: meta(spell.section, value, [spell.page], oldMeta.rulesContextKinds, identityOf(old)),
        }
      })
    })

    extraction.artefactGroups.forEach(group => {
      // Wahapedia reprints the universal artefacts on every faction page (2026-12-09). The official
      // cards win, so each faction copy is superseded rather than offered a second time (#1757).
      const base = canonical(group.name.replace(/\s*\([^)]*\)\s*$/, ''))
      const cards = group.artefacts.map(artefact => canonical(artefact.name)).sort()
      const reprints = next.factionAbilitySubtypes.filter(
        subtype => subtype.factionId !== entry.factionId && canonical(subtype.name) === base
      )
      const reprintedCards = next.factionAbilities.filter(ability =>
        reprints.some(subtype => ability.factionId === subtype.factionId && ability.subtypeId === subtype.id)
      )
      reprints.forEach(subtype => {
        const printed = reprintedCards
          .filter(ability => ability.factionId === subtype.factionId && ability.subtypeId === subtype.id)
          .map(ability => canonical(ability.name))
          .sort()
        if (printed.join('|') !== cards.join('|')) {
          throw new Error(
            `${subtype.factionId} reprints ${group.name} with cards that differ from the official group`
          )
        }
      })
      next = {
        ...next,
        factionAbilitySubtypes: next.factionAbilitySubtypes.filter(subtype => !reprints.includes(subtype)),
        factionAbilities: next.factionAbilities.filter(ability => !reprintedCards.includes(ability)),
        supersededMetas: Array.from(
          new Map(
            [
              ...(next.supersededMetas ?? []),
              ...reprints.map(subtype => subtype.meta),
              ...reprintedCards.map(ability => ability.meta),
            ].map(value => [value.sourceRecordId, value])
          ).values()
        ),
      }
      // Universal artefacts belong to the seasonal battlepack only (owner decision 2026-12-07, #1757).
      const kinds: WahapediaRecordMeta['rulesContextKinds'] = ['seasonal']
      const typeSection = `${group.section}/type`
      const typeValue = { factionId: entry.factionId, name: 'Artefacts of Power', descriptionHtml: '' }
      const type = {
        ...typeValue,
        id: `gw-${checksum(`${entry.artifactChecksum}#${typeSection}`).slice(0, 16)}`,
        meta: meta(typeSection, typeValue, group.pages, kinds),
      }
      const subtypeValue = {
        factionId: entry.factionId,
        name: group.name,
        typeId: type.id,
        descriptionHtml: '',
        legendHtml: '',
      }
      const subtype = {
        ...subtypeValue,
        id: `gw-${checksum(`${entry.artifactChecksum}#${group.section}`).slice(0, 16)}`,
        meta: meta(group.section, subtypeValue, group.pages, kinds),
      }
      const artefacts = group.artefacts.map((artefact, index) => {
        const value = {
          factionId: entry.factionId,
          typeId: type.id,
          typeName: type.name,
          subtypeId: subtype.id,
          subtypeName: subtype.name,
          line: String(index + 1),
          name: artefact.name,
          // The group's printed restriction applies to every card; the builder shows it as rules text.
          descriptionHtml: description({
            declare: artefact.declare,
            effect: `${artefact.effect}\n${group.restriction}`,
          }),
          legendHtml: '',
          abilityType: '',
          isReaction: /\breaction\s*:/i.test(artefact.timing),
          conditionHtml: artefact.timing,
          keywordsHtml: artefact.keywords.map(keyword => keyword.toUpperCase()).join(', '),
          abilityPhase: '',
          pointsType: '',
          points: '',
        }
        return {
          ...value,
          meta: meta(
            artefact.section,
            value,
            [artefact.page, group.pages[0]].filter((page, at, all) => all.indexOf(page) === at),
            kinds
          ),
        }
      })
      next = {
        ...next,
        factionAbilityTypes: [...next.factionAbilityTypes, type],
        factionAbilitySubtypes: [...next.factionAbilitySubtypes, subtype],
        factionAbilities: [...next.factionAbilities, ...artefacts],
      }
    })
  })
  return next
}
