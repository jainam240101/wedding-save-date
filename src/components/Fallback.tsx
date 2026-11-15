import { copy } from '../config/scene'

/** No WebGL: a calm static card with everything that matters. */
export function Fallback() {
  return (
    <main className="fallback">
      <p className="deva salutation">{copy.ganesh.salutation}</p>
      {copy.ganesh.lines.map((l) => (
        <p key={l} className="deva shloka">
          {l}
        </p>
      ))}
      <hr />
      {copy.dwarka.shloka.map((l) => (
        <p key={l} className="deva small-deva">
          {l}
        </p>
      ))}
      <p className="serif-italic">{copy.dwarka.blessingEn}</p>
      <h1 className="names">{copy.dwarka.names}</h1>
      <p className="serif-italic">{copy.dwarka.namesSub}</p>
      <h2 className="date">{copy.dwarka.date}</h2>
      <p className="cinzel place">{copy.dwarka.place}</p>
      <p className="cinzel soon">{copy.later.placeholder}</p>
    </main>
  )
}
