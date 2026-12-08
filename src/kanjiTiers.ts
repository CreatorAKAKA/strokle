export const KANJI_TIERS = [
  { name: 'Sakurite', minXP: 1000 },
  { name: 'Amethyst', minXP: 500 },
  { name: 'Diamond', minXP: 200 },
  { name: 'Gold', minXP: 100 },
  { name: 'Silver', minXP: 50 },
  { name: 'Standard', minXP: 0 },
] as const

export function getKanjiTier(xp: number) {
  return KANJI_TIERS.find(tier => xp >= tier.minXP)
    ?? KANJI_TIERS[KANJI_TIERS.length - 1]
}