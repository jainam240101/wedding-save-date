// Production stand-in for `leva`. Aliased in vite.config.ts for `vite build` only.
// useControls() returns the schema's default values so components behave exactly
// as they do in dev with the panel untouched.

type Schema = Record<string, unknown>

function defaults(schema: Schema): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, v] of Object.entries(schema)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const o = v as Record<string, unknown>
      if ('value' in o) out[key] = o.value
      else if ('schema' in o) Object.assign(out, defaults(o.schema as Schema)) // folder()
      // buttons / other non-value entries are skipped
    } else {
      out[key] = v
    }
  }
  return out
}

export function useControls(a: unknown, b?: unknown): any {
  const schema = (typeof a === 'string' ? b : a) as Schema | (() => Schema)
  return defaults(typeof schema === 'function' ? schema() : schema)
}

export function folder(schema: Schema) {
  return { schema }
}

export function button() {
  return {}
}

export function Leva() {
  return null
}
