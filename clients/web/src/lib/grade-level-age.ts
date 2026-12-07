/**
 * Grade level is free text ("K", "3", "3rd grade", "Grade 6", "3-5", …). This guesses whether
 * the text clearly points at a child under 13 (kindergarten through grade 6). It is only used
 * to ask a parent to double-check an "13 or older" answer; grade never decides age.
 */

const ORDINAL_WORDS: Record<string, number> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12,
}

const EARLY_YEARS = /(^|[^a-z])(pre[\s-]?k\w*|pre[\s-]?school|nursery|kinder\w*|kg|pk|tk|k\d?)(?=$|[^a-z])/

const AGE_HINT = /(^|[^a-z])(age|aged|ages|yo|yrs?|years?)(?=$|[^a-z])/

export function gradeLevelSuggestsUnder13(raw: string | null | undefined): boolean {
  const text = (raw ?? '').trim().toLowerCase()
  if (!text) return false

  const values: number[] = []
  if (EARLY_YEARS.test(text)) values.push(0)
  for (const [word, n] of Object.entries(ORDINAL_WORDS)) {
    if (new RegExp(`(^|[^a-z])${word}(?=$|[^a-z])`).test(text)) values.push(n)
  }
  for (const match of text.match(/\d+/g) ?? []) values.push(Number.parseInt(match, 10))
  if (values.length === 0) return false

  const highest = Math.max(...values)
  // "age 9", "9 years old": the number is an age, not a grade.
  if (AGE_HINT.test(text)) return highest < 13
  return highest <= 6
}
