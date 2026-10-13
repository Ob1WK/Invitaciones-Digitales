import { Bodoni_Moda, Cormorant_Garamond, Fraunces, Poiret_One, Syne } from 'next/font/google'

// Tipografías exclusivas de las invitaciones. Sin preload: el navegador descarga solo las del tema que se muestra.
const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['300', '400', '500', '600'], style: ['normal', 'italic'], variable: '--inv-cormorant', display: 'swap', preload: false })
const syne = Syne({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--inv-syne', display: 'swap', preload: false })
const bodoni = Bodoni_Moda({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--inv-bodoni', display: 'swap', preload: false })
const fraunces = Fraunces({ subsets: ['latin'], style: ['normal', 'italic'], variable: '--inv-fraunces', display: 'swap', preload: false })
const poiret = Poiret_One({ subsets: ['latin'], weight: '400', variable: '--inv-poiret', display: 'swap', preload: false })

export const invitationFonts = [cormorant, syne, bodoni, fraunces, poiret].map(font => font.variable).join(' ')
