/**
 * TBR brand tokens ("Night Trial" system) — mirror of the CSS variables in styles/global.css.
 * The official logo: a chrome crown over a basketball arc, TBR cut like blades,
 * and one red slash through the B. Logo files live in src/assets and public/brand.
 */
export const colors = {
  void: '#050507',   // the arena
  pitch: '#0B0B0F',  // raised surfaces
  chrome: '#E9E9EE', // the trophy: primary type
  steel: '#8D8E98',  // secondary text
  blade: '#E3182C',  // the slash: the verdict
  bladeHot: '#FF3B4B',
  bone: '#EEEAE2',   // the case file
  ink: '#0D0D10',
} as const;
