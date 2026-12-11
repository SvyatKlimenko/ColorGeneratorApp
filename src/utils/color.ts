export type Rgb = [number, number, number]

export const toHex = (value = 0): string => value.toString(16).padStart(2, '0')

export const rgbToHex = ([r, g, b]: Rgb): string =>
  `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()

export type Hsl = [number, number, number]

export const rgbToHsl = ([r, g, b]: Rgb): Hsl => {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255]
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, Math.round(l * 100)]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  return [Math.round(h * 60), Math.round(s * 100), Math.round(l * 100)]
}

export const hslToRgb = ([h, s, l]: Hsl): Rgb => {
  const sn = s / 100
  const ln = l / 100
  const k = (n: number): number => (n + h / 30) % 12
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number): number =>
    Math.round(255 * (ln - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))))
  return [f(0), f(8), f(4)]
}

// WCAG 2.x relative luminance and contrast ratio.
const channel = (value: number): number => {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

export const luminance = ([r, g, b]: Rgb): number =>
  0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)

export const contrastRatio = (a: Rgb, b: Rgb): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

export const wcagLevel = (ratio: number): 'AAA' | 'AA' | 'AA large' | 'Fail' => {
  if (ratio >= 7) return 'AAA'
  if (ratio >= 4.5) return 'AA'
  if (ratio >= 3) return 'AA large'
  return 'Fail'
}

// Colors at fixed hue offsets on the color wheel, same saturation and lightness.
export const harmony = (rgb: Rgb): { name: string; hex: string }[] => {
  const [h, s, l] = rgbToHsl(rgb)
  const at = (offset: number): string => rgbToHex(hslToRgb([(h + offset + 360) % 360, s, l]))
  return [
    { name: 'Complement', hex: at(180) },
    { name: 'Analogous −30°', hex: at(-30) },
    { name: 'Analogous +30°', hex: at(30) },
    { name: 'Triadic 120°', hex: at(120) },
    { name: 'Triadic 240°', hex: at(240) },
  ]
}
