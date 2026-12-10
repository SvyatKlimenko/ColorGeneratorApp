export type Rgb = [number, number, number]

export const toHex = (value = 0): string => value.toString(16).padStart(2, '0')

export const rgbToHex = ([r, g, b]: Rgb): string =>
  `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
