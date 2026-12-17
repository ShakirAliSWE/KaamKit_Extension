export interface ColorFormats {
  hex: string
  rgb: string
  hsl: string
  r: number
  g: number
  b: number
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function parseCssColor(input: string): ColorFormats | null {
  const hexMatch = input.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
  if (hexMatch) {
    let h = hexMatch[1]
    if (h.length === 3) {
      h = h
        .split('')
        .map((c) => c + c)
        .join('')
    }
    const r = parseInt(h.slice(0, 2), 16)
    const g = parseInt(h.slice(2, 4), 16)
    const b = parseInt(h.slice(4, 6), 16)
    return fromRgb(r, g, b)
  }

  const rgbMatch = input
    .trim()
    .match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i)
  if (rgbMatch) {
    return fromRgb(
      Number(rgbMatch[1]),
      Number(rgbMatch[2]),
      Number(rgbMatch[3]),
    )
  }

  return null
}

export function fromRgb(r: number, g: number, b: number): ColorFormats {
  r = clamp(Math.round(r), 0, 255)
  g = clamp(Math.round(g), 0, 255)
  b = clamp(Math.round(b), 0, 255)

  const hex =
    '#' +
    [r, g, b]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()

  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  let h = 0
  let s = 0

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
        break
      case gn:
        h = ((bn - rn) / d + 2) / 6
        break
      default:
        h = ((rn - gn) / d + 4) / 6
        break
    }
  }

  const hsl = `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`
  const rgb = `rgb(${r}, ${g}, ${b})`

  return { hex, rgb, hsl, r, g, b }
}

export const RECENT_COLORS_KEY = 'kaamkit_recent_colors'
export const MAX_RECENT_COLORS = 8

export async function readRecentColors(): Promise<string[]> {
  const data = await chrome.storage.local.get(RECENT_COLORS_KEY)
  const list = data[RECENT_COLORS_KEY]
  if (!Array.isArray(list)) return []
  return list.filter((color): color is string => typeof color === 'string')
}

export async function pushRecentColor(hex: string): Promise<string[]> {
  const list = await readRecentColors()
  const next = [hex, ...list.filter((color) => color !== hex)].slice(0, MAX_RECENT_COLORS)
  await chrome.storage.local.set({ [RECENT_COLORS_KEY]: next })
  return next
}
