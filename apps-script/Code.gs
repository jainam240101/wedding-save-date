/**
 * Toshita & Jainam — personal invite links + RSVPs.
 *
 * The site's only backend: a Google Apps Script web app bound to the "Wedding Invites" sheet.
 * Setup and deployment: docs/SHEET_SETUP.md.
 *
 *   GET  …/exec?code=priya-rahul → that ONE guest: { ok, code, names, maxGuests, note, rsvp, rsvpOpen, deadline, openMaxGuests }
 *   GET  …/exec                  → RSVP settings only: { ok, rsvpOpen, deadline, openMaxGuests }
 *   POST …/exec  (text/plain body with JSON) → save an RSVP, one row per invite (updated, never duplicated)
 *
 * There is deliberately no list or search endpoint: nobody can read the guest list through this.
 */

var TAB = { guests: 'Guests', rsvps: 'RSVPs', settings: 'Settings' };
var GUEST_COLS = ['code', 'names', 'max_guests', 'note', 'link', 'whatsapp'];
var RSVP_COLS = ['code', 'names', 'attending', 'guest_count', 'dietary', 'message', 'first_submitted', 'last_updated', 'user_agent'];
var SETTINGS = [
  // [name (also the named range for its value cell), default value, explanation]
  ['SITE_URL', 'https://jainam240101.github.io/wedding-save-date/', 'The site address. Invite links are SITE_URL?g=<code>. Keep the trailing slash.'],
  ['RSVP_OPEN', true, 'TRUE = guests can RSVP. FALSE = the site shows a polite "RSVPs are closed" note.'],
  ['RSVP_DEADLINE', '', 'Optional date. RSVPs close at the end of this day. Leave blank for no deadline.'],
  ['OPEN_MAX_GUESTS', 2, 'For people RSVPing WITHOUT a personal link: the most guests they can bring (incl. themselves).'],
];
var LIMITS = { payload: 5000, name: 80, dietary: 200, message: 1000, userAgent: 300 };
/** Codes made unguessable by the menu end in "-" + letter digit letter, e.g. priya-rahul-k7x */
var SUFFIX_RE = /-[a-z][0-9][a-z]$/;

// ─────────────────────────────────────────────────────────────────────────────
// Web app
// ─────────────────────────────────────────────────────────────────────────────

function doGet(e) {
  try {
    var s = readSettings_();
    var base = { rsvpOpen: isRsvpOpen_(s), deadline: s.deadline, openMaxGuests: s.openMaxGuests };
    var code = normCode_(e && e.parameter && e.parameter.code);
    if (!code) return json_(merge_({ ok: true }, base));

    var guest = findGuest_(code);
    if (!guest) return json_(merge_({ ok: false, error: 'not_found' }, base));

    var row = findRsvp_(guest.code);
    return json_(
      merge_(
        {
          ok: true,
          code: guest.code,
          names: guest.names,
          maxGuests: guest.maxGuests,
          note: guest.note,
          rsvp: row ? row.rsvp : null,
        },
        base
      )
    );
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  }
}

function doPost(e) {
  var raw = (e && e.postData && e.postData.contents) || '';
  if (raw.length > LIMITS.payload) return json_({ ok: false, error: 'too_large' });
  var body;
  try {
    body = JSON.parse(raw);
  } catch (err) {
    return json_({ ok: false, error: 'bad_request' });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json_({ ok: false, error: 'bad_request' });

  // one write at a time: two quick submits for the same invite must update ONE row
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return json_({ ok: false, error: 'busy' });
  try {
    var s = readSettings_();
    if (!isRsvpOpen_(s)) return json_({ ok: false, error: 'rsvp_closed' });

    var attending = body.attending;
    if (attending !== 'yes' && attending !== 'no') return json_({ ok: false, error: 'invalid' });

    // who: a personal code, or (no link) the name they typed
    var key, names, maxGuests;
    if (body.code) {
      var guest = findGuest_(normCode_(body.code));
      if (!guest) return json_({ ok: false, error: 'not_found' });
      key = guest.code;
      names = guest.names.join(', ');
      maxGuests = guest.maxGuests;
    } else {
      var name = clean_(body.name, LIMITS.name);
      if (!name) return json_({ ok: false, error: 'invalid' });
      key = 'no-link:' + (slug_(name) || 'guest');
      names = name;
      maxGuests = s.openMaxGuests;
    }

    var guestCount = Math.floor(Number(body.guestCount));
    if (attending === 'yes') {
      if (!(guestCount >= 1 && guestCount <= maxGuests)) return json_({ ok: false, error: 'invalid' });
    } else {
      guestCount = 0;
    }

    upsertRsvp_({
      code: key,
      names: names,
      attending: attending,
      guest_count: guestCount,
      dietary: attending === 'yes' ? clean_(body.dietary, LIMITS.dietary) : '',
      message: clean_(body.message, LIMITS.message),
      user_agent: clean_(body.userAgent, LIMITS.userAgent),
    });
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server_error' });
  } finally {
    lock.releaseLock();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Menu
// ─────────────────────────────────────────────────────────────────────────────

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('💍 Wedding')
    .addItem('Generate missing codes', 'generateMissingCodes')
    .addItem('Make codes unguessable (add -k7x style suffix)', 'addRandomSuffixes')
    .addSeparator()
    .addItem('Set up sheet', 'setupSheet')
    .addToUi();
}

/** Creates the Guests / RSVPs / Settings tabs, headers, formulas and named cells if missing. Safe to run again. */
function setupSheet() {
  var ss = SpreadsheetApp.getActive();

  // Guests (reuse an empty "Sheet1" so the file doesn't keep a stray blank tab)
  var guests = ss.getSheetByName(TAB.guests);
  if (!guests) {
    var first = ss.getSheetByName('Sheet1');
    if (first && first.getLastRow() === 0 && first.getLastColumn() === 0) guests = first.setName(TAB.guests);
    else guests = ss.insertSheet(TAB.guests, 0);
  }
  // Settings first: the Guests formulas use its named cells
  var settings = ss.getSheetByName(TAB.settings) || ss.insertSheet(TAB.settings);
  if (settings.getLastRow() === 0) {
    settings.getRange(1, 1, 1, 3).setValues([['setting', 'value', 'what it does']]).setFontWeight('bold');
  }
  var existing = settings.getRange(1, 1, Math.max(1, settings.getLastRow()), 1).getValues().map(function (r) {
    return String(r[0]);
  });
  SETTINGS.forEach(function (def) {
    var row = existing.indexOf(def[0]) + 1;
    if (!row) {
      row = settings.getLastRow() + 1;
      settings.getRange(row, 1, 1, 3).setValues([[def[0], def[1], def[2]]]);
      existing.push(def[0]);
    }
    if (!ss.getRangeByName(def[0])) ss.setNamedRange(def[0], settings.getRange(row, 2));
  });
  var openCell = ss.getRangeByName('RSVP_OPEN');
  openCell.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
  ss.getRangeByName('RSVP_DEADLINE').setNumberFormat('yyyy-mm-dd');
  settings.setFrozenRows(1);
  settings.autoResizeColumns(1, 3);

  // Guests headers + self-filling link / WhatsApp columns (whole-column formulas live in the header row)
  if (guests.getLastRow() === 0 || String(guests.getRange(1, 1).getValue()) !== 'code') {
    if (guests.getLastRow() > 0) guests.insertRowBefore(1);
    guests.getRange(1, 1, 1, 4).setValues([['code', 'names', 'max_guests', 'note']]);
  }
  guests.getRange(1, 5).setFormula(
    '={"link"; ARRAYFORMULA(IF(A2:A="", "", SITE_URL & IF(RIGHT(SITE_URL, 1)="/", "", "/") & "?g=" & A2:A))}'
  );
  // "Priya, Rahul" → "Priya & Rahul" inside the WhatsApp text
  guests.getRange(1, 6).setFormula(
    '={"whatsapp"; ARRAYFORMULA(IF(E2:E="", "", "https://wa.me/?text=" & ENCODEURL("Hi " & ' +
      'REGEXREPLACE(REGEXREPLACE(TRIM(B2:B), "\\s*,\\s*", ", "), ", ([^,]*)$", " & $1") & ' +
      '"! 💛 Save the date for our wedding: " & E2:E)))}'
  );
  guests.getRange(1, 1, 1, GUEST_COLS.length).setFontWeight('bold');
  guests.setFrozenRows(1);
  guests.getRange('A:A').setNumberFormat('@'); // codes stay text
  guests.setColumnWidth(2, 220);
  guests.setColumnWidth(4, 260);

  // RSVPs (written by the script only)
  var rsvps = ss.getSheetByName(TAB.rsvps) || ss.insertSheet(TAB.rsvps);
  if (rsvps.getLastRow() === 0) {
    rsvps.getRange(1, 1, 1, RSVP_COLS.length).setValues([RSVP_COLS]).setFontWeight('bold');
    rsvps.setFrozenRows(1);
  }
  ss.setActiveSheet(guests);
  toast_('Sheet is set up. Add guests in the Guests tab, then 💍 Wedding → Generate missing codes.');
}

/** Fills blank `code` cells from the first word of each name: "Priya, Rahul" → priya-rahul (then -2, -3… if taken). */
function generateMissingCodes() {
  var sh = sheet_(TAB.guests);
  var data = sh.getDataRange().getValues();
  var col = headerIndex_(data[0]);
  if (col.code < 0 || col.names < 0) return toast_('Run 💍 Wedding → Set up sheet first.');
  var taken = {};
  for (var i = 1; i < data.length; i++) {
    var c = normCode_(data[i][col.code]);
    if (c) taken[c] = true;
  }
  var made = 0;
  for (var r = 1; r < data.length; r++) {
    if (normCode_(data[r][col.code])) continue;
    var names = splitNames_(data[r][col.names]);
    if (!names.length) continue;
    var base =
      names
        .map(function (n) {
          return slug_(n.split(' ')[0]);
        })
        .filter(String)
        .join('-')
        .slice(0, 60) || 'guest';
    var code = base;
    for (var k = 2; taken[code]; k++) code = base + '-' + k;
    taken[code] = true;
    sh.getRange(r + 1, col.code + 1).setValue(code);
    made++;
  }
  toast_(made ? 'Made ' + made + ' code(s).' : 'Every guest with names already has a code.');
}

/**
 * Adds a random "-k7x" style ending to every code that doesn't have one, so links can't be guessed.
 * Do this BEFORE sending links: links already sent with the old code will stop working.
 * Existing RSVPs are moved to the new codes.
 */
function addRandomSuffixes() {
  var ui = SpreadsheetApp.getUi();
  var ok = ui.alert(
    'Make codes unguessable?',
    'Adds a random ending to every code (priya-rahul → priya-rahul-k7x).\n\n' +
      'Links you have ALREADY sent will stop working. Only do this before sending invites.',
    ui.ButtonSet.OK_CANCEL
  );
  if (ok !== ui.Button.OK) return;

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = sheet_(TAB.guests);
    var data = sh.getDataRange().getValues();
    var col = headerIndex_(data[0]);
    var taken = {};
    data.slice(1).forEach(function (r) {
      var c = normCode_(r[col.code]);
      if (c) taken[c] = true;
    });
    var renamed = {};
    for (var r = 1; r < data.length; r++) {
      var code = normCode_(data[r][col.code]);
      if (!code || SUFFIX_RE.test(code)) continue;
      var next;
      do {
        next = code + '-' + randomSuffix_();
      } while (taken[next]);
      taken[next] = true;
      renamed[code] = next;
      sh.getRange(r + 1, col.code + 1).setValue(next);
    }
    // keep existing RSVPs attached to their guests
    var rs = sheet_(TAB.rsvps);
    var rdata = rs.getDataRange().getValues();
    var rcol = headerIndex_(rdata[0]);
    for (var i = 1; i < rdata.length; i++) {
      var old = normCode_(rdata[i][rcol.code]);
      if (renamed[old]) rs.getRange(i + 1, rcol.code + 1).setValue(renamed[old]);
    }
    toast_('Updated ' + Object.keys(renamed).length + ' code(s). The link column has the new links.');
  } finally {
    lock.releaseLock();
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Sheet access
// ─────────────────────────────────────────────────────────────────────────────

function findGuest_(code) {
  if (!code) return null;
  var data = sheet_(TAB.guests).getDataRange().getValues();
  var col = headerIndex_(data[0]);
  if (col.code < 0) return null;
  for (var r = 1; r < data.length; r++) {
    if (normCode_(data[r][col.code]) !== code) continue;
    var names = col.names >= 0 ? splitNames_(data[r][col.names]) : [];
    var max = col.max_guests >= 0 ? Math.floor(Number(data[r][col.max_guests])) : NaN;
    return {
      code: code,
      names: names,
      maxGuests: max >= 1 ? Math.min(max, 20) : Math.max(1, names.length),
      note: col.note >= 0 ? String(data[r][col.note] || '').trim().slice(0, 300) : '',
    };
  }
  return null;
}

function findRsvp_(code) {
  var sh = sheet_(TAB.rsvps);
  var data = sh.getDataRange().getValues();
  var col = headerIndex_(data[0]);
  var key = rsvpKey_(code);
  for (var r = 1; r < data.length; r++) {
    if (rsvpKey_(data[r][col.code]) !== key) continue;
    var attending = String(data[r][col.attending]).toLowerCase();
    return {
      row: r + 1,
      rsvp:
        attending === 'yes' || attending === 'no'
          ? {
              attending: attending,
              guestCount: Number(data[r][col.guest_count]) || 0,
              dietary: String(data[r][col.dietary] || ''),
              message: String(data[r][col.message] || ''),
            }
          : null,
    };
  }
  return null;
}

/** Update this invite's row (keeping first_submitted), or append a new one. Call while holding the lock. */
function upsertRsvp_(v) {
  var sh = sheet_(TAB.rsvps);
  var header = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
  var col = headerIndex_(header);
  var now = new Date();
  var found = findRsvp_(v.code);
  var row = found ? found.row : sh.getLastRow() + 1;
  var current = found ? sh.getRange(row, 1, 1, header.length).getValues()[0] : header.map(function () {
    return '';
  });
  var values = current.slice();
  function put(name, value) {
    if (col[name] >= 0) values[col[name]] = typeof value === 'string' ? safeText_(value) : value;
  }
  put('code', v.code);
  put('names', v.names);
  put('attending', v.attending);
  put('guest_count', v.guest_count);
  put('dietary', v.dietary);
  put('message', v.message);
  if (!found) put('first_submitted', now);
  put('last_updated', now);
  put('user_agent', v.user_agent);
  sh.getRange(row, 1, 1, values.length).setValues([values]);
}

function readSettings_() {
  var ss = SpreadsheetApp.getActive();
  function val(name) {
    var r = ss.getRangeByName(name);
    return r ? r.getValue() : '';
  }
  var open = val('RSVP_OPEN');
  var deadline = val('RSVP_DEADLINE');
  var max = Math.floor(Number(val('OPEN_MAX_GUESTS')));
  return {
    open: open === '' || open === true || String(open).toUpperCase() === 'TRUE',
    deadline:
      Object.prototype.toString.call(deadline) === '[object Date]'
        ? Utilities.formatDate(deadline, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd')
        : String(deadline || '').trim() || null,
    openMaxGuests: max >= 1 ? Math.min(max, 10) : 2,
  };
}

/** Open, and (if there is a deadline) today is on or before it, in the sheet's time zone. */
function isRsvpOpen_(s) {
  if (!s.open) return false;
  if (!s.deadline) return true;
  var today = Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  return today <= s.deadline;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function merge_(a, b) {
  for (var k in b) a[k] = b[k];
  return a;
}

function sheet_(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) throw new Error('Missing tab "' + name + '". Run 💍 Wedding → Set up sheet.');
  return sh;
}

/** { columnName: index } from a header row (missing columns → -1 via the default below). */
function headerIndex_(header) {
  var idx = {};
  GUEST_COLS.concat(RSVP_COLS).forEach(function (n) {
    idx[n] = -1;
  });
  (header || []).forEach(function (h, i) {
    var k = String(h).trim().toLowerCase();
    if (k) idx[k] = i;
  });
  return idx;
}

/** Key of an RSVPs row: a guest code, or "no-link:<name-slug>" for RSVPs made without a personal link. */
function rsvpKey_(v) {
  return String(v == null ? '' : v).trim().toLowerCase();
}

function normCode_(v) {
  var c = String(v == null ? '' : v).trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{0,79}$/.test(c) ? c : '';
}

function splitNames_(v) {
  return String(v == null ? '' : v)
    .split(',')
    .map(function (s) {
      return s.replace(/\s+/g, ' ').trim();
    })
    .filter(String);
}

/** "Priyá Shárma" → "priya-sharma" (letters and digits only). */
function slug_(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Trim, collapse odd whitespace, cap the length. */
function clean_(v, max) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, max);
}

/** Stop text that starts with = + - @ from being run as a spreadsheet formula. */
function safeText_(s) {
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function randomSuffix_() {
  var letters = 'abcdefghjkmnpqrstuvwxyz'; // no i, l, o: easy to read out loud
  var pick = function (set) {
    return set.charAt(Math.floor(Math.random() * set.length));
  };
  return pick(letters) + pick('23456789') + pick(letters);
}

function toast_(msg) {
  SpreadsheetApp.getActive().toast(msg, '💍 Wedding', 8);
}
