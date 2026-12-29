export const FONT_SIZES = ["s", "m", "l", "xl"] as const;
export const FONT_FAMILIES = ["sans", "gothic", "serif", "system"] as const;
export type FontSize = (typeof FONT_SIZES)[number];
export type FontFamily = (typeof FONT_FAMILIES)[number];
export const pickSize = (v?: string): FontSize => (FONT_SIZES as readonly string[]).includes(v ?? "") ? (v as FontSize) : "m";
export const pickFamily = (v?: string): FontFamily => (FONT_FAMILIES as readonly string[]).includes(v ?? "") ? (v as FontFamily) : "sans";
