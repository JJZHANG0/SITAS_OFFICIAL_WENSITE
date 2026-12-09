export const terminalColumns = 39
export const terminalRows = 20
export const terminalGlyphs = ['0','1','00','01','10','11','0x2A','0x7F','3E 0A','B7 3D','A0 F2','04 9C','X 1261','Y 0365','PX 2048','16 BIT','TIFF','SHA-256','ECDSA','VERIFY','SAMPLE_017','RGB','CAPTURE','P-256']
export const terminalInk = {
  light: { glyph: '#425f50', rule: '#698174' },
  dark: { glyph: '#cdded3', rule: '#9cb7aa' },
}

export function stable(index: number) {
  let n = Math.imul(index + 391, 1597334677)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

export const terminalGlyph = (index: number) => index%29===0 ? 12+(index%12) : index%11===0 ? 6+(index%6) : index%6
export const terminalX = (index: number) => ((index%terminalColumns+.38)/terminalColumns)*1.96-.98
export const terminalY = (index: number) => ((Math.floor(index/terminalColumns)%terminalRows+.52)/terminalRows)*1.85-.92
export const terminalRuleY = (row: number) => ((row+.14)/terminalRows)*1.86-.93
