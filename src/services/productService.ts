import { z } from 'zod';
import { ScoredProduct } from '../models/Product';
import { ProductRepository } from '../repositories/productRepository';
import { ScoringService } from './scoringService';
import { paginateBrazilian, BrazilianPaginatedResult } from '../utils/paginate';
import { env } from '../config/env';

/* ------------------------------------------------------------------ */
/* Query parameter schemas (validated with Zod)                         */
/* ------------------------------------------------------------------ */

export const DiscoverQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : 1))
    .pipe(z.number().int().min(1)),
  pageSize: z
    .string()
    .optional()
    .transform((v) =>
      v ? parseInt(v, 10) : env.pagination.defaultSize,
    )
    .pipe(z.number().int().min(1).max(env.pagination.maxSize)),
  category: z.string().optional(),
  minPrice: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseFloat(v) : undefined))
    .pipe(z.number().min(0).optional()),
  maxPrice: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseFloat(v) : undefined))
    .pipe(z.number().min(0).optional()),
  minRating: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseFloat(v) : undefined))
    .pipe(z.number().min(0).max(5).optional()),
  search: z.string().optional(),
  /**
   * Filtro de mercado-alvo.
   * "Brasil" (default) | "Internacional" | "todos"
   * "todos" desativa o filtro de mercado.
   */
  mercado: z
    .enum(['Brasil', 'Internacional', 'todos'])
    .optional()
    .default('Brasil'),
});

export type DiscoverQuery = z.infer<typeof DiscoverQuerySchema>;

/* ------------------------------------------------------------------ */
/* Service                                                              */
/* ------------------------------------------------------------------ */

/**
 * Orchestrates product discovery:
 *  1. Load products from repository
 *  2. Apply optional filters (category, price, rating, keyword search, mercado)
 *  3. Score and rank with ScoringService (inclui bônus brasileiro)
 *  4. Count produtos_brasileiros_encontrados
 *  5. Paginate results with Brazilian meta (filtro_aplicado, aviso)
 */
export class ProductService {
  constructor(
    private readonly repo: ProductRepository = new ProductRepository(),
    private readonly scoring: ScoringService = new ScoringService(),
  ) {}

  /**
   * Returns paginated, scored, and filtered products for the discovery feed.
   * Always returns BrazilianPaginatedResult with Brazilian meta.
   */
  discover(query: DiscoverQuery): BrazilianPaginatedResult<ScoredProduct> {
    let products = this.repo.findAll();

    // Filter by mercado-alvo (padrão: "Brasil")
    if (query.mercado && query.mercado !== 'todos') {
      products = products.filter(
        (p) =>
          (p.mercado_alvo ?? 'Internacional').toLowerCase() ===
          query.mercado!.toLowerCase(),
      );
    }

    // Filter by category
    if (query.category) {
      const lower = query.category.toLowerCase();
      products = products.filter(
        (p) => p.category.toLowerCase() === lower,
      );
    }

    // Filter by price range (em BRL)
    if (query.minPrice !== undefined) {
      products = products.filter((p) => p.price >= query.minPrice!);
    }
    if (query.maxPrice !== undefined) {
      products = products.filter((p) => p.price <= query.maxPrice!);
    }

    // Filter by minimum rating
    if (query.minRating !== undefined) {
      products = products.filter((p) => p.rating >= query.minRating!);
    }

    // Keyword search across name and category
    if (query.search) {
      const term = query.search.toLowerCase();
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.category.toLowerCase().includes(term),
      );
    }

    // Score and sort (inclui bônus de mercado brasileiro)
    const scored = this.scoring.scoreAndSort(products);

    // Contar produtos com origem confirmada (brasileiros)
    const produtosBrasileiros = scored.filter(
      (p) => p.origem_confirmada === true,
    ).length;

    // Contar produtos sem link direto disponível
    const semLinkDireto = scored.filter(
      (p) => !p.productLink,
    ).length;

    // Label do filtro aplicado
    const filtroAplicado =
      query.mercado === 'todos' ? 'Todos os mercados' : (query.mercado ?? 'Brasil');

    return paginateBrazilian(
      scored,
      query.page,
      query.pageSize,
      produtosBrasileiros,
      semLinkDireto,
      filtroAplicado,
    );
  }

  /**
   * Returns a single product enriched with its discovery score.
   * Score is computed relative to the full catalogue.
   */
  findById(id: string): ScoredProduct | undefined {
    const product = this.repo.findById(id);
    if (!product) return undefined;
    return this.scoring.scoreOne(product, this.repo.findAll());
  }

  /** Returns all available category names. */
  getCategories(): string[] {
    return this.repo.getCategories();
  }
}
