/**
 * Utilitários para construção de links do TikTok Shop.
 *
 * IMPORTANTE — sobre productLink:
 *   Os links curtos (vt.tiktok.com/XXXX) são gerados pela própria plataforma
 *   do TikTok no momento em que um produto é compartilhado. Eles NÃO podem ser
 *   construídos manualmente — o código único é opaco e gerado pelo servidor.
 *
 *   Formas válidas de obter um productLink real:
 *     1. TikTok Shop Open Platform API → campo `product_id` (item_id)
 *        URL resultante: https://shop.tiktok.com/view/product/{item_id}
 *     2. Compartilhar o produto pelo app do TikTok → gera vt.tiktok.com/{código}
 *
 *   Qualquer link fabricado fora dessas fontes NÃO vai funcionar.
 */

/** Base URL do TikTok Shop para produtos via API (item_id) */
const TIKTOK_SHOP_PRODUCT_BASE = 'https://shop.tiktok.com/view/product';

/** Base URL de busca do TikTok */
const TIKTOK_SEARCH_BASE = 'https://www.tiktok.com/search';

/**
 * Constrói a URL de busca no TikTok para um produto pelo nome.
 *
 * Esta URL funciona em qualquer dispositivo (celular e desktop) e
 * direciona para os vídeos mais relevantes sobre o produto.
 *
 * @param productName - Nome do produto (em português)
 * @returns URL de busca funcional no TikTok
 *
 * @example
 * buildTikTokSearchUrl('Máscara Facial de Colágeno')
 * // → 'https://www.tiktok.com/search?q=M%C3%A1scara%20Facial%20de%20Col%C3%A1geno'
 */
export function buildTikTokSearchUrl(productName: string): string {
  const encoded = encodeURIComponent(productName.trim());
  return `${TIKTOK_SEARCH_BASE}?q=${encoded}`;
}

/**
 * Constrói a URL direta do produto no TikTok Shop a partir do item_id
 * fornecido pela TikTok Shop Open Platform API.
 *
 * @param itemId - ID do produto retornado pela API do TikTok Shop
 * @returns URL direta funcional para a página do produto no TikTok Shop
 *
 * @example
 * buildTikTokShopProductUrl('7123456789012345678')
 * // → 'https://shop.tiktok.com/view/product/7123456789012345678'
 */
export function buildTikTokShopProductUrl(itemId: string): string {
  return `${TIKTOK_SHOP_PRODUCT_BASE}/${itemId.trim()}`;
}

/**
 * Valida se uma URL de productLink tem o formato esperado de um link real
 * do TikTok Shop (não fabricado).
 *
 * Formatos aceitos:
 *   - https://shop.tiktok.com/view/product/{item_id}  ← API oficial
 *   - https://vt.tiktok.com/{código}                  ← compartilhamento via app
 *   - https://www.tiktok.com/view/product/{item_id}   ← alternativo
 *
 * @param url - URL a validar
 * @returns true se o formato é válido
 */
export function isValidTikTokProductLink(url: string): boolean {
  try {
    const parsed = new URL(url);
    const validHosts = ['vt.tiktok.com', 'shop.tiktok.com', 'www.tiktok.com'];
    if (!validHosts.includes(parsed.hostname)) return false;
    if (parsed.hostname === 'vt.tiktok.com') {
      // O código deve ter pelo menos 5 caracteres e estar no path
      return parsed.pathname.length > 5;
    }
    // shop.tiktok.com e www.tiktok.com devem ter /view/product/
    return parsed.pathname.includes('/view/product/');
  } catch {
    return false;
  }
}
