import { Product, ScoredProduct } from '../models/Product';
import {
  calculateScore,
  applyBrazilianBonus,
  DEFAULT_WEIGHTS,
  DEFAULT_BRAZILIAN_BONUS,
  ScoringWeights,
  BrazilianBonusConfig,
} from '../utils/calculateScore';

/**
 * Service responsible for enriching products with discovery scores.
 *
 * Scoring is always catalogue-relative: per-metric maximums are derived
 * from the set of products passed to each method, so that a product is
 * ranked against its peers, not against an arbitrary constant.
 *
 * Desde a adaptação para o mercado brasileiro, o score final também
 * considera bônus de origem e mercado-alvo via applyBrazilianBonus.
 */
export class ScoringService {
  constructor(
    private readonly weights: ScoringWeights = DEFAULT_WEIGHTS,
    private readonly brazilianBonus: BrazilianBonusConfig = DEFAULT_BRAZILIAN_BONUS,
  ) {}

  /**
   * Computes per-metric maximums over a collection of products.
   */
  private computeMaxValues(
    products: Product[],
  ): Record<keyof ScoringWeights, number> {
    return {
      sales: Math.max(...products.map((p) => p.sales), 0),
      rating: Math.max(...products.map((p) => p.rating), 0),
      likes: Math.max(...products.map((p) => p.likes), 0),
      shares: Math.max(...products.map((p) => p.shares), 0),
      videoViews: Math.max(...products.map((p) => p.videoViews), 0),
    };
  }

  /**
   * Calcula o score final de um produto:
   *  1. Score base (normalizado, 0–100)
   *  2. Bônus de mercado brasileiro (origem_confirmada, mercado_alvo)
   */
  private computeFinalScore(
    product: Product,
    maxValues: Record<keyof ScoringWeights, number>,
  ): number {
    const baseScore = calculateScore(product, maxValues, this.weights);
    return applyBrazilianBonus(baseScore, product, this.brazilianBonus);
  }

  /**
   * Scores a single product against the given catalogue context.
   *
   * @param product        - Product to score.
   * @param catalogueItems - Full catalogue used to derive maximums.
   */
  scoreOne(product: Product, catalogueItems: Product[]): ScoredProduct {
    const maxValues = this.computeMaxValues(
      catalogueItems.length > 0 ? catalogueItems : [product],
    );
    return { ...product, score: this.computeFinalScore(product, maxValues) };
  }

  /**
   * Scores every product in the collection, returning them sorted by score
   * descending.
   *
   * @param products - Products to score and sort.
   */
  scoreAndSort(products: Product[]): ScoredProduct[] {
    if (products.length === 0) return [];
    const maxValues = this.computeMaxValues(products);
    return products
      .map((p) => ({ ...p, score: this.computeFinalScore(p, maxValues) }))
      .sort((a, b) => b.score - a.score);
  }
}
