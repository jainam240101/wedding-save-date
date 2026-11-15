import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { calendar, countdown, weddingDate } from '../config/content'

const TARGET = Date.parse(weddingDate.iso)

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60]
}

const googleUrl = () => {
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: calendar.title,
    dates: `${calendar.start}/${calendar.end}`,
    details: calendar.details,
    location: calendar.location,
  })
  return `https://calendar.google.com/calendar/render?${q.toString()}`
}

/** An all-day .ics event: Apple Calendar (and Outlook) open it directly. */
function downloadIcs() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jainam & Toshita//Save the Date//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:jainam-toshita-${calendar.start}@save-the-date`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${calendar.start}`,
    `DTEND;VALUE=DATE:${calendar.end}`,
    `SUMMARY:${calendar.title}`,
    `DESCRIPTION:${calendar.details}`,
    `LOCATION:${calendar.location.replace(/,/g, '\\,')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'jainam-toshita-wedding.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const CalIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
    <rect x="3" y="5" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)

/** Live countdown to the wedding with "add to calendar" buttons. */
export function Countdown() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const left = TARGET - now
  const values = parts(left)
  return (
    <motion.div
      className="paper-card"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 1.1 }}
    >
      <p className="cinzel card-kicker">{countdown.heading}</p>
      {left > 0 ? (
        <div className="countdown" role="timer" aria-live="off">
          {countdown.units.map((u, i) => (
            <div key={u} className="cd-cell">
              <span className="cd-num">{String(values[i]).padStart(i === 0 ? 1 : 2, '0')}</span>
              <span className="cd-unit">{u}</span>
            </div>
          ))}
        </div>
      ) : (
        <h2 className="card-title">{countdown.done}</h2>
      )}
      <p className="card-line">{weddingDate.display} · Austin, TX</p>
      <div className="cal-btns">
        <button className="cal-btn" onClick={downloadIcs}>
          <CalIcon /> Apple Calendar
        </button>
        <a className="cal-btn" href={googleUrl()} target="_blank" rel="noreferrer">
          <CalIcon /> Google Calendar
        </a>
      </div>
    </motion.div>
  )
}
