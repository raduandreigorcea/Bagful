import { describe, it, expect, vi, afterEach } from 'vitest'
import { suggestFromOpenFoodFacts } from '../src/lib/openFoodFacts'

const answer = (status, body) => vi.fn(async () => ({ status, ok: status < 400, json: async () => body }))
afterEach(() => vi.unstubAllGlobals())

describe('suggestFromOpenFoodFacts', () => {
  it('prefers the name in the app language and adds the size', async () => {
    const fetch = answer(200, {
      product: { product_name: 'Coca-Cola Original', product_name_ro: 'Coca-Cola', brands: 'Coca-Cola, CCHBC', quantity: '330 ml' },
    })
    vi.stubGlobal('fetch', fetch)

    expect(await suggestFromOpenFoodFacts('5449000000996', 'ro')).toEqual({ name: 'Coca-Cola, 330 ml', maker: 'Coca-Cola' })
    expect(fetch.mock.calls[0][0]).toContain('/api/v2/product/5449000000996?')
  })

  it.each([
    [{ product_name: 'schweppes' }, 'Schweppes', ''],
    [{ product_name: 'Jambon De Praga', brands: 'Sissi' }, 'Jambon de Praga', 'Sissi'],
    [{ product_name: 'CIOCOLATA CU LAPTE', brands: 'KANDIA', quantity: '240G' }, 'Ciocolata cu lapte, 240 g', 'Kandia'],
    [{ product_name: 'Original_Taste ', brands: 'COCA-COLA SERVICES SA/NV', quantity: '330ml e' }, 'Original Taste, 330 ml', 'Coca-Cola Services'],
    [{ product_name: '7Up Zero', quantity: '1,5 L' }, '7Up Zero, 1,5 l', ''],
    [{ product_name: 'Lapte 1L', quantity: '1 l' }, 'Lapte 1L', ''],
  ])('tidies what volunteers typed: %o', async (product, name, maker) => {
    vi.stubGlobal('fetch', answer(200, { product }))
    expect(await suggestFromOpenFoodFacts('5449000000996', 'ro')).toEqual({ name, maker })
  })

  it('knows nothing about an unknown or nameless code', async () => {
    vi.stubGlobal('fetch', answer(404, { status: 0 }))
    expect(await suggestFromOpenFoodFacts('4005900036728', 'ro')).toBeNull()
    vi.stubGlobal('fetch', answer(200, { product: { brands: 'X' } }))
    expect(await suggestFromOpenFoodFacts('4005900036728', 'ro')).toBeNull()
  })

  it('does not ask about a number a shop printed for itself', async () => {
    const fetch = answer(200, {})
    vi.stubGlobal('fetch', fetch)
    expect(await suggestFromOpenFoodFacts('2000000000008', 'ro')).toBeNull()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('says when it could not be asked', async () => {
    vi.stubGlobal('fetch', answer(503, {}))
    await expect(suggestFromOpenFoodFacts('5449000000996', 'ro')).rejects.toThrow('503')
  })
})
