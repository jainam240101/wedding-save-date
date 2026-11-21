/**
 * Runs apps-script/Code.gs (unchanged) against a small in-memory fake of the Sheets / Apps Script
 * services, to check the web app's behaviour without deploying it: one-row lookups, validation,
 * upserts (no duplicates), closed RSVPs and code generation.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { beforeEach, describe, expect, it } from 'vitest'

type Cell = unknown
class FakeRange {
  constructor(
    private sh: FakeSheet,
    private r: number,
    private c: number,
    private nr = 1,
    private nc = 1,
  ) {}
  getValues(): Cell[][] {
    return Array.from({ length: this.nr }, (_, i) => Array.from({ length: this.nc }, (_, j) => this.sh.get(this.r + i, this.c + j)))
  }
  getValue() {
    return this.sh.get(this.r, this.c)
  }
  setValues(v: Cell[][]) {
    v.forEach((row, i) => row.forEach((x, j) => this.sh.set(this.r + i, this.c + j, x)))
    return this
  }
  setValue(x: Cell) {
    this.sh.set(this.r, this.c, x)
    return this
  }
  setFormula(f: string) {
    this.sh.set(this.r, this.c, f.includes('"link"') ? 'link' : f.includes('"whatsapp"') ? 'whatsapp' : f)
    return this
  }
  setFontWeight() {
    return this
  }
  setNumberFormat() {
    return this
  }
  setDataValidation() {
    return this
  }
}
class FakeSheet {
  rows: Cell[][] = []
  constructor(public name: string) {}
  get(r: number, c: number) {
    return this.rows[r - 1]?.[c - 1] ?? ''
  }
  set(r: number, c: number, v: Cell) {
    while (this.rows.length < r) this.rows.push([])
    this.rows[r - 1][c - 1] = v
  }
  getLastRow() {
    for (let i = this.rows.length; i > 0; i--) if (this.rows[i - 1].some((x) => x !== '' && x != null)) return i
    return 0
  }
  getLastColumn() {
    return Math.max(0, ...this.rows.map((r) => r.length))
  }
  getRange(a: number | string, c?: number, nr?: number, nc?: number) {
    return typeof a === 'string' ? new FakeRange(this, 1, 1) : new FakeRange(this, a, c!, nr, nc)
  }
  getDataRange() {
    return new FakeRange(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn()))
  }
  setName(n: string) {
    this.name = n
    return this
  }
  insertRowBefore() {
    this.rows.unshift([])
  }
  setFrozenRows() {}
  autoResizeColumns() {}
  setColumnWidth() {}
}
class FakeSpreadsheet {
  sheets: FakeSheet[] = [new FakeSheet('Sheet1')]
  named: Record<string, FakeRange> = {}
  getSheetByName(n: string) {
    return this.sheets.find((s) => s.name === n) ?? null
  }
  insertSheet(n: string) {
    const s = new FakeSheet(n)
    this.sheets.push(s)
    return s
  }
  getRangeByName(n: string) {
    return this.named[n] ?? null
  }
  setNamedRange(n: string, r: FakeRange) {
    this.named[n] = r
  }
  getSpreadsheetTimeZone() {
    return 'UTC'
  }
  setActiveSheet() {}
  toast() {}
}

function load() {
  const ss = new FakeSpreadsheet()
  const ctx: Record<string, unknown> = {
    console,
    SpreadsheetApp: {
      getActive: () => ss,
      getUi: () => ({ alert: () => 'OK', Button: { OK: 'OK' }, ButtonSet: { OK_CANCEL: 0 } }),
      newDataValidation: () => ({ requireCheckbox: () => ({ build: () => ({}) }) }),
    },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (t: string) => ({ text: t, setMimeType() { return this } }),
    },
    Utilities: { formatDate: (d: Date) => d.toISOString().slice(0, 10) },
  }
  vm.createContext(ctx)
  vm.runInContext(readFileSync(fileURLToPath(new URL('./Code.gs', import.meta.url)), 'utf8'), ctx)
  return { ss, gs: ctx as Record<string, (...a: unknown[]) => { text: string }> & Record<string, (...a: unknown[]) => void> }
}

let ss: FakeSpreadsheet
let gs: ReturnType<typeof load>['gs']
const get = (code?: string) => JSON.parse(gs.doGet({ parameter: code === undefined ? {} : { code } }).text)
const post = (body: unknown) => JSON.parse(gs.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text)
const tab = (n: string) => ss.getSheetByName(n)!
const addGuest = (code: string, names: string, max: number | '' = '', note = '') => {
  const g = tab('Guests')
  const r = g.getLastRow() + 1
  g.set(r, 1, code)
  g.set(r, 2, names)
  g.set(r, 3, max)
  g.set(r, 4, note)
}

beforeEach(() => {
  ;({ ss, gs } = load())
  gs.setupSheet()
  addGuest('priya-rahul', 'Priya, Rahul', '', 'Can’t wait!')
  addGuest('aniket', 'Aniket', 1)
})

describe('setupSheet', () => {
  it('creates the three tabs, reusing the empty Sheet1, with headers and settings', () => {
    expect(ss.sheets.map((s) => s.name).sort()).toEqual(['Guests', 'RSVPs', 'Settings'])
    expect(tab('Guests').rows[0].slice(0, 6)).toEqual(['code', 'names', 'max_guests', 'note', 'link', 'whatsapp'])
    expect(tab('RSVPs').rows[0][0]).toBe('code')
    expect(ss.getRangeByName('RSVP_OPEN')!.getValue()).toBe(true)
  })
  it('is safe to run twice', () => {
    gs.setupSheet()
    expect(ss.sheets).toHaveLength(3)
    expect(tab('Settings').getLastRow()).toBe(5)
  })
})

describe('doGet', () => {
  it('returns only the requested guest, case-insensitive and trimmed', () => {
    const r = get('  Priya-Rahul ')
    expect(r).toMatchObject({ ok: true, code: 'priya-rahul', names: ['Priya', 'Rahul'], maxGuests: 2, note: 'Can’t wait!', rsvp: null, rsvpOpen: true })
    expect(JSON.stringify(r)).not.toContain('Aniket')
  })
  it('unknown code → not_found', () => {
    expect(get('nobody')).toMatchObject({ ok: false, error: 'not_found' })
  })
  it('no code → settings only', () => {
    expect(get()).toEqual({ ok: true, rsvpOpen: true, deadline: null, openMaxGuests: 2 })
  })
})

describe('doPost', () => {
  it('saves an RSVP and returns it on the next lookup', () => {
    expect(post({ code: 'priya-rahul', attending: 'yes', guestCount: 2, dietary: ' Veg ', message: 'Yay' })).toEqual({ ok: true })
    expect(get('priya-rahul').rsvp).toEqual({ attending: 'yes', guestCount: 2, dietary: 'Veg', message: 'Yay' })
  })
  it('submitting twice updates ONE row (and keeps first_submitted)', () => {
    post({ code: 'priya-rahul', attending: 'yes', guestCount: 2 })
    const first = tab('RSVPs').get(2, 7)
    post({ code: 'PRIYA-RAHUL', attending: 'no', guestCount: 0, message: 'Sorry' })
    expect(tab('RSVPs').getLastRow()).toBe(2)
    expect(tab('RSVPs').get(2, 3)).toBe('no')
    expect(tab('RSVPs').get(2, 4)).toBe(0)
    expect(tab('RSVPs').get(2, 7)).toBe(first)
  })
  it('validates attending, guest count and the code', () => {
    expect(post({ code: 'priya-rahul', attending: 'maybe', guestCount: 1 }).error).toBe('invalid')
    expect(post({ code: 'priya-rahul', attending: 'yes', guestCount: 3 }).error).toBe('invalid')
    expect(post({ code: 'priya-rahul', attending: 'yes', guestCount: 0 }).error).toBe('invalid')
    expect(post({ code: 'nobody', attending: 'yes', guestCount: 1 }).error).toBe('not_found')
    expect(post('not json').error).toBe('bad_request')
    expect(post('x'.repeat(6000)).error).toBe('too_large')
    expect(tab('RSVPs').getLastRow()).toBe(1)
  })
  it('caps text and neutralises formulas', () => {
    post({ code: 'aniket', attending: 'yes', guestCount: 1, dietary: 'd'.repeat(500), message: '=HYPERLINK("x")' })
    expect(String(tab('RSVPs').get(2, 5))).toHaveLength(200)
    expect(tab('RSVPs').get(2, 6)).toBe('\'=HYPERLINK("x")')
  })
  it('RSVPs without a personal link need a name, are capped by OPEN_MAX_GUESTS and upsert by name', () => {
    expect(post({ attending: 'yes', guestCount: 1 }).error).toBe('invalid')
    expect(post({ name: 'Sam Lee', attending: 'yes', guestCount: 3 }).error).toBe('invalid')
    expect(post({ name: 'Sam Lee', attending: 'yes', guestCount: 2 }).ok).toBe(true)
    expect(post({ name: '  sam   lee ', attending: 'no', guestCount: 0 }).ok).toBe(true)
    expect(tab('RSVPs').getLastRow()).toBe(2)
    expect(tab('RSVPs').get(2, 1)).toBe('no-link:sam-lee')
  })
  it('refuses when RSVPs are closed or past the deadline', () => {
    ss.getRangeByName('RSVP_OPEN')!.setValue(false)
    expect(post({ code: 'aniket', attending: 'yes', guestCount: 1 }).error).toBe('rsvp_closed')
    expect(get('aniket').rsvpOpen).toBe(false)
    ss.getRangeByName('RSVP_OPEN')!.setValue(true)
    ss.getRangeByName('RSVP_DEADLINE')!.setValue(new Date('2020-01-01'))
    expect(post({ code: 'aniket', attending: 'yes', guestCount: 1 }).error).toBe('rsvp_closed')
  })
})

describe('menu', () => {
  it('generates readable, unique codes for blank rows', () => {
    addGuest('', 'Priya, Rahul')
    addGuest('', 'Neha Shah, Karan, Ria')
    gs.generateMissingCodes()
    const codes = tab('Guests').rows.slice(1).map((r) => r[0])
    expect(codes).toEqual(['priya-rahul', 'aniket', 'priya-rahul-2', 'neha-karan-ria'])
  })
  it('adds -k7x suffixes once and moves existing RSVPs to the new codes', () => {
    post({ code: 'aniket', attending: 'yes', guestCount: 1 })
    gs.addRandomSuffixes()
    const code = String(tab('Guests').get(3, 1))
    expect(code).toMatch(/^aniket-[a-z][2-9][a-z]$/)
    expect(tab('RSVPs').get(2, 1)).toBe(code)
    gs.addRandomSuffixes()
    expect(tab('Guests').get(3, 1)).toBe(code)
    expect(get(code).rsvp).toMatchObject({ attending: 'yes' })
  })
})
