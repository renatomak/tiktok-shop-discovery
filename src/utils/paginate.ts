/**
 * Generic pagination utilities.
 */

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: PaginationMeta;
}

// -----------------------------------------------------------------------
// Brazilian Market Extension — retrocompatível com PaginationMeta base
// -----------------------------------------------------------------------

/**
 * Metadados estendidos para o mercado brasileiro.
 * Estende PaginationMeta adicionando campos de contexto BR.
 */
export interface BrazilianPaginationMeta extends PaginationMeta {
  /** Filtro de mercado aplicado na busca (ex: "Brasil") */
  filtro_aplicado: string;
  /** Quantidade de produtos com origem_confirmada === true no resultado total */
  produtos_brasileiros_encontrados: number;
  /**
   * Quantidade de produtos sem productLink direto disponível.
   * Use searchUrl como alternativa nesses casos.
   */
  sem_link_direto: number;
  /**
   * Aviso contextual gerado automaticamente conforme as condições encontradas.
   * null quando tudo estiver OK.
   */
  aviso: string | null;
}

export interface BrazilianPaginatedResult<T> {
  data: T[];
  meta: BrazilianPaginationMeta;
}

// -----------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------

/**
 * Slices an array into a single page and attaches pagination metadata.
 *
 * @param items    - Full sorted array to paginate.
 * @param page     - 1-indexed page number.
 * @param pageSize - Number of items per page.
 */
export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
): PaginatedResult<T> {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  const end = start + pageSize;

  return {
    data: items.slice(start, end),
    meta: {
      page: safePage,
      pageSize,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
    },
  };
}

/**
 * Versão brasileira do paginate — inclui metadados de contexto BR.
 *
 * @param items                  - Array completo e ordenado para paginar.
 * @param page                   - Página 1-indexed.
 * @param pageSize               - Itens por página.
 * @param produtosBrasileiros    - Total de produtos com origem_confirmada no conjunto filtrado.
 * @param semLinkDireto          - Total de produtos sem productLink no conjunto filtrado.
 * @param filtroAplicado         - Label do filtro aplicado (default "Brasil").
 */
export function paginateBrazilian<T>(
  items: T[],
  page: number,
  pageSize: number,
  produtosBrasileiros: number,
  semLinkDireto: number,
  filtroAplicado = 'Brasil',
): BrazilianPaginatedResult<T> {
  const base = paginate(items, page, pageSize);

  // Gera aviso composto priorizando o cenário mais crítico
  const avisos: string[] = [];

  if (produtosBrasileiros === 0) {
    avisos.push(
      'Nenhum produto brasileiro encontrado com os critérios atuais. Retornando produtos com melhor fit para mercado brasileiro.',
    );
  } else if (produtosBrasileiros < 3) {
    avisos.push(
      `Apenas ${produtosBrasileiros} produto${produtosBrasileiros > 1 ? 's' : ''} brasileiro${produtosBrasileiros > 1 ? 's' : ''} encontrado${produtosBrasileiros > 1 ? 's' : ''}. Considere expandir critérios ou buscar por categoria específica.`,
    );
  }

  if (semLinkDireto > 0) {
    avisos.push(
      `${semLinkDireto} produto${semLinkDireto > 1 ? 's' : ''} sem link direto disponível. Use o campo searchUrl para localizar no TikTok.`,
    );
  }

  const aviso = avisos.length > 0 ? avisos.join(' | ') : null;

  return {
    data: base.data,
    meta: {
      ...base.meta,
      filtro_aplicado: filtroAplicado,
      produtos_brasileiros_encontrados: produtosBrasileiros,
      sem_link_direto: semLinkDireto,
      aviso,
    },
  };
}
