import { Product } from '../models/Product';

/**
 * Scoring weights applied to each engagement dimension.
 *
 * All weights must sum to 1.0 so the final score is in [0, 100].
 */
export interface ScoringWeights {
  sales: number;
  rating: number;
  likes: number;
  shares: number;
  videoViews: number;
}

export const DEFAULT_WEIGHTS: ScoringWeights = {
  sales: 0.30,
  rating: 0.25,
  likes: 0.20,
  shares: 0.15,
  videoViews: 0.10,
};

/**
 * Configuração de bônus para mercado brasileiro.
 *
 * Os multiplicadores são aplicados APÓS o score base, com cap em 100.
 */
export interface BrazilianBonusConfig {
  /** Multiplicador quando origem_confirmada === true (ex: 1.05 = +5%) */
  origemConfirmadaMultiplier: number;
  /** Multiplicador quando mercado_alvo === "Brasil" (ex: 1.02 = +2%) */
  mercadoBrasilMultiplier: number;
}

export const DEFAULT_BRAZILIAN_BONUS: BrazilianBonusConfig = {
  origemConfirmadaMultiplier: 1.05,
  mercadoBrasilMultiplier: 1.02,
};

/**
 * Normalises a raw value against the catalogue maximum for that metric.
 * Returns a value in [0, 1].
 */
function normalise(value: number, max: number): number {
  if (max === 0) return 0;
  return Math.min(value / max, 1);
}

/**
 * Computes the weighted discovery score for a single product.
 *
 * Each metric is normalised relative to the catalogue maximum so that the
 * score reflects the product's performance *relative to its peers*, rather
 * than absolute numbers. The result is multiplied by 100 and rounded to
 * two decimal places.
 *
 * @param product   - The product to score.
 * @param maxValues - Per-metric maximums across the full catalogue.
 * @param weights   - Dimension weights (defaults to DEFAULT_WEIGHTS).
 * @returns Score base in [0, 100] — sem bônus brasileiro.
 */
export function calculateScore(
  product: Product,
  maxValues: Record<keyof ScoringWeights, number>,
  weights: ScoringWeights = DEFAULT_WEIGHTS,
): number {
  const normSales = normalise(product.sales, maxValues.sales);
  const normRating = normalise(product.rating, maxValues.rating);
  const normLikes = normalise(product.likes, maxValues.likes);
  const normShares = normalise(product.shares, maxValues.shares);
  const normViews = normalise(product.videoViews, maxValues.videoViews);

  const raw =
    normSales * weights.sales +
    normRating * weights.rating +
    normLikes * weights.likes +
    normShares * weights.shares +
    normViews * weights.videoViews;

  return Math.round(raw * 10000) / 100; // 2 decimal places, max 100
}

/**
 * Aplica bônus de mercado brasileiro sobre o score base.
 *
 * Multiplicadores são aplicados sequencialmente quando as condições se
 * aplicam ao produto. O resultado é sempre limitado a 100.
 *
 * @param baseScore - Score calculado por calculateScore (0–100).
 * @param product   - Produto com campos opcionais brasileiros.
 * @param config    - Configuração de multiplicadores (default: DEFAULT_BRAZILIAN_BONUS).
 * @returns Score final em [0, 100] com bônus aplicado.
 */
export function applyBrazilianBonus(
  baseScore: number,
  product: Product,
  config: BrazilianBonusConfig = DEFAULT_BRAZILIAN_BONUS,
): number {
  let score = baseScore;

  if (product.origem_confirmada === true) {
    score *= config.origemConfirmadaMultiplier;
  }

  if (product.mercado_alvo === 'Brasil') {
    score *= config.mercadoBrasilMultiplier;
  }

  // Nunca ultrapassa 100 e sempre tem 2 casas decimais
  return Math.round(Math.min(score, 100) * 100) / 100;
}
