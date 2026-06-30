import { ScoringService } from '../../src/services/scoringService';
import { Product } from '../../src/models/Product';

const makeProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Produto Base',
  category: 'Beleza',
  price: 49.90,
  currency: 'BRL',
  sales: 1000,
  rating: 4.5,
  ratingCount: 100,
  likes: 5000,
  shares: 1200,
  videoViews: 300000,
  sku: 'BASE-001',
  listedAt: '2024-01-01T00:00:00.000Z',
  imageUrl: 'https://example.com/img.jpg',
  origem_confirmada: false,
  mercado_alvo: 'Internacional',
  ...overrides,
});

describe('ScoringService', () => {
  let service: ScoringService;

  beforeEach(() => {
    service = new ScoringService();
  });

  // -----------------------------------------------------------------------
  // scoreAndSort
  // -----------------------------------------------------------------------

  describe('scoreAndSort', () => {
    it('returns an empty array when given an empty array', () => {
      expect(service.scoreAndSort([])).toEqual([]);
    });

    it('attaches a numeric score to each product', () => {
      const products = [makeProduct({ id: 'p1' }), makeProduct({ id: 'p2' })];
      const result = service.scoreAndSort(products);
      result.forEach((p) => {
        expect(typeof p.score).toBe('number');
        expect(p.score).toBeGreaterThanOrEqual(0);
        expect(p.score).toBeLessThanOrEqual(100);
      });
    });

    it('sorts products by score descending', () => {
      const high = makeProduct({
        id: 'high',
        sales: 10000,
        rating: 5,
        likes: 100000,
        shares: 25000,
        videoViews: 9000000,
        origem_confirmada: true,
        mercado_alvo: 'Brasil',
      });
      const low = makeProduct({
        id: 'low',
        sales: 100,
        rating: 1,
        likes: 100,
        shares: 10,
        videoViews: 1000,
        origem_confirmada: false,
        mercado_alvo: 'Internacional',
      });
      const result = service.scoreAndSort([low, high]);
      expect(result[0].id).toBe('high');
      expect(result[1].id).toBe('low');
    });

    it('assigns score 100 to the best product in a two-product set (with bonus)', () => {
      // O melhor produto recebe bônus máximo (origem + brasil) → já capped em 100
      const best = makeProduct({
        id: 'best',
        sales: 1000,
        rating: 5,
        likes: 5000,
        shares: 1200,
        videoViews: 300000,
        origem_confirmada: true,
        mercado_alvo: 'Brasil',
      });
      const worst = makeProduct({
        id: 'worst',
        sales: 0,
        rating: 0,
        likes: 0,
        shares: 0,
        videoViews: 0,
      });
      const [top] = service.scoreAndSort([worst, best]);
      expect(top.score).toBe(100);
    });

    it('produto brasileiro tem score maior que produto internacional com mesmas métricas', () => {
      // Usamos um catálogo com 3 produtos: um "topo" para definir os máximos,
      // e dois idênticos nas métricas — um BR e um Internacional.
      // Com o topo definindo os máximos, os dois do meio terão score base < 100,
      // permitindo que o bônus brasileiro faça diferença.
      const topo = makeProduct({
        id: 'topo',
        sales: 10000,
        rating: 5,
        likes: 50000,
        shares: 12000,
        videoViews: 3000000,
        origem_confirmada: false,
        mercado_alvo: 'Internacional',
      });
      const brasileiro = makeProduct({
        id: 'br',
        sales: 5000, // metade do topo
        rating: 3,
        likes: 25000,
        shares: 6000,
        videoViews: 1500000,
        origem_confirmada: true,
        mercado_alvo: 'Brasil',
      });
      const internacional = makeProduct({
        id: 'intl',
        sales: 5000, // idêntico ao brasileiro nas métricas
        rating: 3,
        likes: 25000,
        shares: 6000,
        videoViews: 1500000,
        origem_confirmada: false,
        mercado_alvo: 'Internacional',
      });
      const result = service.scoreAndSort([topo, brasileiro, internacional]);
      const scoreBr = result.find((p) => p.id === 'br')!.score;
      const scoreIntl = result.find((p) => p.id === 'intl')!.score;
      expect(scoreBr).toBeGreaterThan(scoreIntl);
    });

    it('score nunca ultrapassa 100 mesmo com todos os bônus aplicados', () => {
      const products = [
        makeProduct({ id: 'p1', origem_confirmada: true, mercado_alvo: 'Brasil' }),
        makeProduct({ id: 'p2', origem_confirmada: true, mercado_alvo: 'Brasil' }),
      ];
      const result = service.scoreAndSort(products);
      result.forEach((p) => expect(p.score).toBeLessThanOrEqual(100));
    });
  });

  // -----------------------------------------------------------------------
  // scoreOne
  // -----------------------------------------------------------------------

  describe('scoreOne', () => {
    it('returns a ScoredProduct with a numeric score', () => {
      const product = makeProduct();
      const result = service.scoreOne(product, [product]);
      expect(typeof result.score).toBe('number');
    });

    it('preserves all original product fields including Brazilian fields', () => {
      const product = makeProduct({
        id: 'original',
        name: 'Meu Produto',
        currency: 'BRL',
        productLink: 'https://vt.tiktok.com/ZS96V6kMBYaDH-8E3Vb/',
        origem_confirmada: true,
        mercado_alvo: 'Brasil',
      });
      const result = service.scoreOne(product, [product]);
      expect(result.id).toBe('original');
      expect(result.name).toBe('Meu Produto');
      expect(result.currency).toBe('BRL');
      expect(result.productLink).toBe('https://vt.tiktok.com/ZS96V6kMBYaDH-8E3Vb/');
      expect(result.origem_confirmada).toBe(true);
      expect(result.mercado_alvo).toBe('Brasil');
    });

    it('scores a single-product catalogue as 100 (with full bonus)', () => {
      const product = makeProduct({ origem_confirmada: true, mercado_alvo: 'Brasil' });
      const result = service.scoreOne(product, [product]);
      // base = 100, * 1.05 * 1.02 → capped at 100
      expect(result.score).toBe(100);
    });
  });
});
