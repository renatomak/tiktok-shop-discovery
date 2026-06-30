/**
 * Product domain model.
 *
 * Represents a single product available in the TikTok Shop discovery feed.
 * The `score` field is computed dynamically and is not stored.
 *
 * Campos opcionais (origem_confirmada, mercado_alvo, productLink, searchUrl, currency)
 * são retrocompatíveis — sistemas legados que não os esperam não são afetados.
 */
export interface Product {
  /** Unique product identifier */
  id: string;
  /** Display name of the product (in Portuguese for BR market) */
  name: string;
  /** Product category (e.g. "Beleza", "Moda", "Eletrônicos") */
  category: string;
  /** Price in the product's currency */
  price: number;
  /** ISO 4217 currency code — defaults to "BRL" for Brazilian market */
  currency: string;
  /** Number of units sold */
  sales: number;
  /** Average star rating (0–5) */
  rating: number;
  /** Total number of ratings submitted */
  ratingCount: number;
  /** Number of times the product was liked / heart-reacted */
  likes: number;
  /** Number of shares across TikTok videos */
  shares: number;
  /** Number of times this product appeared in video views */
  videoViews: number;
  /** Stock-keeping unit code */
  sku: string;
  /** ISO-8601 date string when the product was listed */
  listedAt: string;
  /** URL of the primary product image */
  imageUrl: string;

  // ---------------------------------------------------------------
  // Campos opcionais — Brazilian market extension (retrocompatíveis)
  // ---------------------------------------------------------------

  /**
   * Link direto e verificado do produto no TikTok Shop.
   *
   * IMPORTANTE: Este campo só deve ser preenchido com URLs reais obtidas de:
   *   - TikTok Shop Open Platform API (campo item_id → /view/product/{item_id})
   *   - Compartilhamento manual via app (gera links vt.tiktok.com autênticos)
   *
   * Formatos válidos:
   *   - https://shop.tiktok.com/view/product/{item_id}   ← API oficial
   *   - https://vt.tiktok.com/{código_gerado_pelo_app}   ← compartilhamento manual
   *
   * null quando o link real não está disponível.
   * NÃO preencher com URLs fabricadas/estimadas.
   */
  productLink?: string | null;

  /**
   * URL de busca no TikTok para encontrar vídeos e a loja do produto.
   *
   * Construída automaticamente a partir do nome do produto.
   * Funciona em qualquer dispositivo e direciona para os vídeos mais relevantes.
   *
   * Formato: https://www.tiktok.com/search?q={nome_codificado}
   *
   * Use quando productLink não estiver disponível.
   */
  searchUrl?: string;

  /**
   * Indica se o seller foi confirmado como brasileiro (CNPJ, endereço, etc.).
   * undefined em produtos legados sem essa informação.
   */
  origem_confirmada?: boolean;

  /**
   * Mercado-alvo principal do produto.
   * "Brasil" | "Internacional"
   */
  mercado_alvo?: string;
}

/**
 * A Product enriched with its computed discovery score.
 */
export interface ScoredProduct extends Product {
  /** Normalised discovery score in the range [0, 100] */
  score: number;
}
