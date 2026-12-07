import { describe, expect, it } from 'vitest'
import { gradeLevelSuggestsUnder13 } from '../grade-level-age'

describe('gradeLevelSuggestsUnder13', () => {
  it.each([
    'K',
    'k',
    'KG',
    'TK',
    'PK',
    'Pre-K',
    'prek',
    'Preschool',
    'Kindergarten',
    'K5',
    '0',
    '1',
    '01',
    '2',
    '6',
    '3rd',
    '3rd grade',
    'Grade 6',
    'grade 4 ',
    'sixth',
    'First grade',
    '3-5',
    'K-2',
    '5/6',
    'age 9',
    '9 years old',
  ])('flags %j', (grade) => {
    expect(gradeLevelSuggestsUnder13(grade)).toBe(true)
  })

  it.each([
    '',
    '   ',
    null,
    undefined,
    '7',
    '7th',
    '8',
    '12',
    'Grade 10',
    '6-7',
    'K-8',
    'K-12',
    'ninth',
    'High school',
    'Freshman',
    'College',
    'mixed',
    'age 13',
    '14 years old',
  ])('does not flag %j', (grade) => {
    expect(gradeLevelSuggestsUnder13(grade)).toBe(false)
  })
})
