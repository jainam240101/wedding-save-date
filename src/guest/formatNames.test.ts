import { describe, expect, it } from 'vitest'
import { formatNames, splitNames } from './formatNames'

describe('splitNames', () => {
  it('splits on commas, trims and drops empties', () => {
    expect(splitNames(' Priya ,  Rahul ,, ')).toEqual(['Priya', 'Rahul'])
  })
  it('accepts a list, and commas inside list items', () => {
    expect(splitNames(['Neha', ' Karan, Ria '])).toEqual(['Neha', 'Karan', 'Ria'])
  })
  it('collapses inner whitespace', () => {
    expect(splitNames('Mary   Jane')).toEqual(['Mary Jane'])
  })
  it('handles nothing', () => {
    expect(splitNames('')).toEqual([])
    expect(splitNames(null)).toEqual([])
    expect(splitNames(undefined)).toEqual([])
    expect(splitNames(' , , ')).toEqual([])
  })
})

describe('formatNames', () => {
  it('formats one name', () => {
    expect(formatNames('Aniket')).toBe('Aniket')
  })
  it('formats two names with &', () => {
    expect(formatNames('Priya, Rahul')).toBe('Priya & Rahul')
  })
  it('formats three or more names with commas and a final &', () => {
    expect(formatNames('Neha, Karan, Ria')).toBe('Neha, Karan & Ria')
    expect(formatNames(['A', 'B', 'C', 'D'])).toBe('A, B, C & D')
  })
  it('returns an empty string for no names', () => {
    expect(formatNames('')).toBe('')
    expect(formatNames([])).toBe('')
  })
  it('keeps markup-looking input as plain text (rendering escapes it)', () => {
    expect(formatNames('<b>Priya</b>, Rahul')).toBe('<b>Priya</b> & Rahul')
  })
})
