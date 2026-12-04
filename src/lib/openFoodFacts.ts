// A second opinion on a barcode no database of ours knows: Open Food Facts, a
// public, community-kept index of products by code. Several shops publish no
// barcodes at all, so a package in hand often misses the catalog.
//
// Used ONLY to pre-fill the naming dialog, and only for an exact code. It is not
// a search source: the catalog dropped it because its names polluted the
// suggestions, and nothing here reaches them until a person confirms a name.
// Its data is ODbL, so wherever its answer shows, and in About, it is named.
//
// The request carries the code and nothing else. The origin must stay listed in
// the connect-src of vercel.json, or the web app's lookup is blocked silently.

import { ITEM_NAME_MAX_LENGTH, PRODUCT_MAKER_MAX_LENGTH } from './limits'

export const OPEN_FOOD_FACTS_NAME = 'Open Food Facts'
export const OPEN_FOOD_FACTS_URL = 'https://world.openfoodfacts.org'
const TIMEOUT_MS = 6000

export interface SuggestedProduct {
  name: string
  maker: string
}

/**
 * Codes starting with 2 are numbers a shop prints for itself (weighed produce,
 * counter goods). The same one means different things in different shops, and
 * Open Food Facts holds whatever somebody once filed under it.
 */
const isShopsOwnCode = (code: string): boolean => code.startsWith('2') && code.length !== 14

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

// Its entries are typed by volunteers: SHOUTING, all lower case, Every Word
// Capitalised, "330ml" beside "330 ml", a company's legal name for a brand. Only
// the shape is tidied here. A wrong or foreign name is the person's to correct.
const SMALL_WORDS = new Set('a al ale cu de din in în la pe si și and of the with et au aux mit und con y e di'.split(' '))
const LEGAL_SUFFIX = /[\s,]+(s\.?\s?a\.?(\s?\/\s?n\.?v\.?)?|s\.?r\.?l\.?|n\.?v\.?|gmbh|ag|ltd\.?|inc\.?|s\.?p\.?a\.?)$/i
const SIZE = /\d\s?(mg|g|gr|kg|ml|cl|dl|l)\b/i

const spaced = (value: string): string => value.replace(/[_\s]+/g, ' ').trim().replace(/[\s,.;-]+$/, '')
const isOneCase = (value: string): boolean => value === value.toUpperCase() || value === value.toLowerCase()
const capitalise = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)

function tidyName(raw: string): string {
  let name = spaced(raw)
  if (isOneCase(name)) name = name.toLowerCase()
  const words = name.split(' ')
  // "Jambon De Praga": the little words go back down, brand names are left be.
  return capitalise(words.map((word, i) => (i && SMALL_WORDS.has(word.toLowerCase()) ? word.toLowerCase() : word)).join(' '))
}

function tidyBrand(raw: string): string {
  const brand = spaced((raw.split(',')[0] ?? '').trim().replace(LEGAL_SUFFIX, ''))
  if (!brand || !isOneCase(brand)) return brand
  return brand.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, gap: string, letter: string) => gap + letter.toUpperCase())
}

const tidySize = (raw: string): string =>
  spaced(raw)
    .replace(/\s*℮|\s+e$/i, '')
    .replace(/(\d)\s*(mg|kg|ml|cl|dl|gr|g|l)\b/gi, (_, digit: string, unit: string) => `${digit} ${unit.toLowerCase()}`)

/**
 * What Open Food Facts calls this code, in the app's language where it has it.
 * Null when it does not know; throws when it could not be asked.
 */
export async function suggestFromOpenFoodFacts(code: string, locale: string): Promise<SuggestedProduct | null> {
  if (!/^[0-9]{8,14}$/.test(code) || isShopsOwnCode(code)) return null

  const fields = ['product_name', `product_name_${locale}`, 'brands', 'quantity'].join(',')
  const response = await fetch(`${OPEN_FOOD_FACTS_URL}/api/v2/product/${code}?fields=${fields}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  // An unknown code is a 404 with a body saying so.
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Open Food Facts answered ${response.status}`)

  const body = (await response.json()) as { product?: Record<string, unknown> }
  const product = body.product ?? {}
  const title = text(product[`product_name_${locale}`]) || text(product.product_name)
  if (!title) return null
  // Written the way the catalog writes it, "Name, 330 ml": the size tells two
  // otherwise identical packages apart.
  const size = tidySize(text(product.quantity))
  const tidy = tidyName(title)
  const name = size && !SIZE.test(tidy) ? `${tidy}, ${size}` : tidy
  return {
    name: name.slice(0, ITEM_NAME_MAX_LENGTH),
    maker: tidyBrand(text(product.brands)).slice(0, PRODUCT_MAKER_MAX_LENGTH),
  }
}
