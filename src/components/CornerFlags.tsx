import { copy } from '../config/scene'

/**
 * Two small saffron dhwajas with "T ✦ J", waving in the top corners for the whole
 * experience. Pure SVG (cloth shape morphs with SMIL), so it costs nothing on the GPU.
 */
function Flag({ side }: { side: 'left' | 'right' }) {
  const id = `flag-${side}`
  // cloth outlines at different moments of the wave (same command structure for morphing)
  const frames = [
    'M6,6 C18,2 30,10 44,5 C50,3 56,6 62,8 L60,34 C54,32 48,30 42,32 C30,36 18,28 6,32 Z',
    'M6,6 C18,10 30,2 44,8 C50,10 56,5 62,4 L62,30 C56,32 50,35 44,34 C30,30 18,36 6,32 Z',
    'M6,6 C18,4 30,8 44,3 C50,1 56,4 62,6 L61,32 C55,30 49,28 43,30 C30,34 18,30 6,32 Z',
  ]
  const values = [...frames, frames[0]].join(';')
  return (
    <svg
      className={`corner-flag ${side}`}
      viewBox="0 0 66 92"
      width="56"
      height="78"
      aria-hidden
      style={side === 'right' ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        <linearGradient id={`${id}-cloth`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff9a2e" />
          <stop offset="0.55" stopColor="#ff6a00" />
          <stop offset="1" stopColor="#d9480f" />
        </linearGradient>
        <linearGradient id={`${id}-pole`} x1="0" x2="1">
          <stop offset="0" stopColor="#8a5a14" />
          <stop offset="0.5" stopColor="#f3d27a" />
          <stop offset="1" stopColor="#8a5a14" />
        </linearGradient>
        <clipPath id={`${id}-clip`}>
          <path d={frames[0]}>
            <animate attributeName="d" dur={side === 'left' ? '2.4s' : '2.7s'} repeatCount="indefinite" values={values} />
          </path>
        </clipPath>
      </defs>
      <rect x="3" y="2" width="3.2" height="88" rx="1.6" fill={`url(#${id}-pole)`} />
      <circle cx="4.6" cy="3" r="3" fill="#f3d27a" />
      <g clipPath={`url(#${id}-clip)`}>
        <rect x="0" y="0" width="66" height="40" fill={`url(#${id}-cloth)`} />
        <rect x="0" y="9" width="66" height="1.6" fill="#ffe08a" opacity="0.9" />
        <rect x="0" y="27.5" width="66" height="1.6" fill="#ffe08a" opacity="0.9" />
        <text
          x="34"
          y="22.5"
          textAnchor="middle"
          fontFamily="Cormorant Garamond, serif"
          fontWeight={600}
          fontSize="11.5"
          fill="#fff6d8"
          // keep the letters readable on the mirrored flag
          transform={side === 'right' ? 'translate(68,0) scale(-1,1)' : undefined}
        >
          {copy.dwarka.flag}
        </text>
      </g>
    </svg>
  )
}

export function CornerFlags() {
  return (
    <>
      <Flag side="left" />
      <Flag side="right" />
    </>
  )
}
