import {
  calculateScore,
  applyBrazilianBonus,
  DEFAULT_WEIGHTS,
  DEFAULT_BRAZILIAN_BONUS,
  ScoringWeights,
} from '../../src/utils/calculateScore';
import { Product } from '../../src/models/Product';

const baseProduct: Product = {
  id: 'test-001',
  name: 'Produto Teste',
  category: 'Beleza',
  price: 49.90,
  currency: 'BRL',
  sales: 1000,
  rating: 4.5,
  ratingCount: 200,
  likes: 5000,
  shares: 1200,
  videoViews: 300000,
  sku: 'TEST-001',
  listedAt: '2024-01-01T00:00:00.000Z',
  imageUrl: 'https://example.com/img.jpg',
  origem_confirmada: false,
  mercado_alvo: 'Internacional',
};

const maxValues: Record<keyof ScoringWeights, number> = {
  sales: 1000,
  rating: 4.5, // igual ao produto → normalisado = 1 → score base = 100
  likes: 5000,
  shares: 1200,
  videoViews: 300000,
};

// -----------------------------------------------------------------------
// calculateScore (score base, sem bônus)
// -----------------------------------------------------------------------

describe('calculateScore', () => {
  it('returns 100 when the product equals catalogue maximums on every metric', () => {
    const score = calculateScore(baseProduct, maxValues);
    expect(score).toBe(100);
  });

  it('returns 0 when all metrics are zero', () => {
    const zeroed: Product = {
      ...baseProduct,
      sales: 0,
      rating: 0,
      likes: 0,
      shares: 0,
      videoViews: 0,
    };
    const score = calculateScore(zeroed, maxValues);
    expect(score).toBe(0);
  });

  it('produces a score between 0 and 100 for partial values', () => {
    const partial: Product = {
      ...baseProduct,
      sales: 500,
      rating: 3.5,
      likes: 2500,
      shares: 600,
      videoViews: 150000,
    };
    const score = calculateScore(partial, maxValues);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it('rounds to at most 2 decimal places', () => {
    const partial: Product = { ...baseProduct, sales: 333 };
    const score = calculateScore(partial, maxValues);
    const decimals = (score.toString().split('.')[1] ?? '').length;
    expect(decimals).toBeLessThanOrEqual(2);
  });

  it('respects custom weights', () => {
    const salesOnlyWeights: ScoringWeights = {
      sales: 1,
      rating: 0,
      likes: 0,
      shares: 0,
      videoViews: 0,
    };
    const halfSales: Product = { ...baseProduct, sales: 500 };
    const score = calculateScore(halfSales, maxValues, salesOnlyWeights);
    // 500 / 1000 = 0.5 → score = 50
    expect(score).toBe(50);
  });

  it('handles max of 0 gracefully (returns 0, not NaN)', () => {
    const zeroMax: Record<keyof ScoringWeights, number> = {
      sales: 0,
      rating: 0,
      likes: 0,
      shares: 0,
      videoViews: 0,
    };
    const score = calculateScore(baseProduct, zeroMax);
    expect(score).toBe(0);
    expect(Number.isNaN(score)).toBe(false);
  });

  it('uses DEFAULT_WEIGHTS when no weights are supplied', () => {
    const explicit = calculateScore(baseProduct, maxValues, DEFAULT_WEIGHTS);
    const implicit = calculateScore(baseProduct, maxValues);
    expect(explicit).toBe(implicit);
  });
});

// -----------------------------------------------------------------------
// applyBrazilianBonus
// -----------------------------------------------------------------------

describe('applyBrazilianBonus', () => {
  it('applies no bonus when origem_confirmada is false and mercado_alvo is not Brasil', () => {
    const score = applyBrazilianBonus(80, baseProduct);
    expect(score).toBe(80);
  });

  it('applies origemConfirmadaMultiplier when origem_confirmada is true', () => {
    const product: Product = { ...baseProduct, origem_confirmada: true, mercado_alvo: 'Internacional' };
    const score = applyBrazilianBonus(80, product);
    // 80 * 1.05 = 84
    expect(score).toBe(84);
  });

  it('applies mercadoBrasilMultiplier when mercado_alvo is Brasil', () => {
    const product: Product = { ...baseProduct, origem_confirmada: false, mercado_alvo: 'Brasil' };
    const score = applyBrazilianBonus(80, product);
    // 80 * 1.02 = 81.6
    expect(score).toBe(81.6);
  });

  it('applies both multipliers when origem_confirmada is true AND mercado_alvo is Brasil', () => {
    const product: Product = { ...baseProduct, origem_confirmada: true, mercado_alvo: 'Brasil' };
    const score = applyBrazilianBonus(80, product);
    // 80 * 1.05 * 1.02 = 85.68
    expect(score).toBe(85.68);
  });

  it('caps score at 100 even when multipliers would exceed 100', () => {
    const product: Product = { ...baseProduct, origem_confirmada: true, mercado_alvo: 'Brasil' };
    const score = applyBrazilianBonus(99, product);
    expect(score).toBe(100);
  });

  it('returns 0 when base score is 0', () => {
    const product: Product = { ...baseProduct, origem_confirmada: true, mercado_alvo: 'Brasil' };
    const score = applyBrazilianBonus(0, product);
    expect(score).toBe(0);
  });

  it('respects custom BrazilianBonusConfig', () => {
    const product: Product = { ...baseProduct, origem_confirmada: true, mercado_alvo: 'Brasil' };
    const customConfig = { origemConfirmadaMultiplier: 1.10, mercadoBrasilMultiplier: 1.0 };
    const score = applyBrazilianBonus(80, product, customConfig);
    // 80 * 1.10 = 88
    expect(score).toBe(88);
  });

  it('uses DEFAULT_BRAZILIAN_BONUS when no config is supplied', () => {
    const product: Product = { ...baseProduct, origem_confirmada: true, mercado_alvo: 'Brasil' };
    const explicit = applyBrazilianBonus(80, product, DEFAULT_BRAZILIAN_BONUS);
    const implicit = applyBrazilianBonus(80, product);
    expect(explicit).toBe(implicit);
  });
});
