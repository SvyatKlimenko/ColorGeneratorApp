export type Rgb = [number, number, number]

export const toHex = (value = 0): string => value.toString(16).padStart(2, '0')

export const rgbToHex = ([r, g, b]: number[]): string =>
  `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()

// Relative luminance (WCAG) to pick readable text on a color.
export const isLight = ([r = 0, g = 0, b = 0]: number[]): boolean => {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b) > 0.45
}
