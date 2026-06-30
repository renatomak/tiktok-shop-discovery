import { ProductService } from '../../src/services/productService';
import { ProductRepository } from '../../src/repositories/productRepository';
import { ScoringService } from '../../src/services/scoringService';
import { mockProducts } from '../../src/data/mockProducts';

// Usa os dados mock brasileiros reais
const repo = new ProductRepository(mockProducts);
const scoring = new ScoringService();

// Query base para o mercado Brasil (padrão)
const baseQuery = { page: 1, pageSize: 20, mercado: 'Brasil' as const };

describe('ProductService — Mercado Brasileiro', () => {
  let service: ProductService;

  beforeEach(() => {
    service = new ProductService(repo, scoring);
  });

  // -----------------------------------------------------------------------
  // discover()
  // -----------------------------------------------------------------------

  describe('discover()', () => {
    it('retorna resultado com shape de meta brasileiro', () => {
      const result = service.discover(baseQuery);
      expect(result).toHaveProperty('data');
      expect(result).toHaveProperty('meta');
      expect(result.meta).toMatchObject({
        page: 1,
        pageSize: 20,
        filtro_aplicado: 'Brasil',
        produtos_brasileiros_encontrados: expect.any(Number),
        sem_link_direto: expect.any(Number),
      });
      // aviso pode ser null ou string — só verificamos que o campo existe
      expect('aviso' in result.meta).toBe(true);
    });

    it('filtro_aplicado é "Brasil" por padrão', () => {
      const result = service.discover(baseQuery);
      expect(result.meta.filtro_aplicado).toBe('Brasil');
    });

    it('retorna apenas produtos com mercado_alvo=Brasil quando mercado="Brasil"', () => {
      const result = service.discover(baseQuery);
      result.data.forEach((p) => {
        expect(p.mercado_alvo).toBe('Brasil');
      });
    });

    it('retorna todos os produtos quando mercado="todos"', () => {
      const result = service.discover({ ...baseQuery, mercado: 'todos' });
      expect(result.meta.total).toBe(15); // total mock catalogue
    });

    it('filtro_aplicado é "Todos os mercados" quando mercado="todos"', () => {
      const result = service.discover({ ...baseQuery, mercado: 'todos' });
      expect(result.meta.filtro_aplicado).toBe('Todos os mercados');
    });

    it('meta.aviso inclui aviso de sem_link_direto quando há produtos sem productLink', () => {
      const result = service.discover(baseQuery);
      // Com todos os mocks tendo productLink=null, o aviso de sem_link_direto deve estar presente
      expect(result.meta.aviso).toContain('sem link direto');
    });

    it('produtos têm campo currency="BRL"', () => {
      const result = service.discover(baseQuery);
      result.data.forEach((p) => expect(p.currency).toBe('BRL'));
    });

    it('produtos têm campo searchUrl como string', () => {
      const result = service.discover(baseQuery);
      result.data.forEach((p) => {
        expect(typeof p.searchUrl).toBe('string');
        expect(p.searchUrl).toContain('tiktok.com/search?q=');
      });
    });

    it('todos os produtos mock têm productLink como null (sem links fabricados)', () => {
      const result = service.discover({ ...baseQuery, mercado: 'todos' });
      result.data.forEach((p) => expect(p.productLink).toBeNull());
    });

    it('meta.sem_link_direto conta produtos sem productLink', () => {
      const result = service.discover(baseQuery);
      expect(result.meta.sem_link_direto).toBeGreaterThanOrEqual(0);
      expect(result.meta.sem_link_direto).toBeLessThanOrEqual(result.meta.total);
    });

    it('produtos têm campo score numérico', () => {
      const result = service.discover(baseQuery);
      result.data.forEach((p) => {
        expect(typeof p.score).toBe('number');
        expect(p.score).toBeGreaterThanOrEqual(0);
        expect(p.score).toBeLessThanOrEqual(100);
      });
    });

    it('filtra por category (case-insensitive)', () => {
      const result = service.discover({ ...baseQuery, category: 'beleza' });
      result.data.forEach((p) => {
        expect(p.category.toLowerCase()).toBe('beleza');
      });
    });

    it('filtra por minPrice em R$', () => {
      const result = service.discover({ ...baseQuery, minPrice: 100 });
      result.data.forEach((p) => expect(p.price).toBeGreaterThanOrEqual(100));
    });

    it('filtra por maxPrice em R$', () => {
      const result = service.discover({ ...baseQuery, maxPrice: 100 });
      result.data.forEach((p) => expect(p.price).toBeLessThanOrEqual(100));
    });

    it('filtra por minRating', () => {
      const result = service.discover({ ...baseQuery, minRating: 4.7 });
      result.data.forEach((p) => expect(p.rating).toBeGreaterThanOrEqual(4.7));
    });

    it('filtra por keyword search em nome', () => {
      const result = service.discover({ ...baseQuery, search: 'colágeno' });
      result.data.forEach((p) => {
        const combined = (p.name + p.category).toLowerCase();
        expect(combined).toContain('colágeno');
      });
    });

    it('retorna array vazio para categoria inexistente', () => {
      const result = service.discover({ ...baseQuery, category: 'CategoriaInexistente' });
      expect(result.data).toHaveLength(0);
      expect(result.meta.total).toBe(0);
    });

    it('retorna produtos ordenados por score descrescente', () => {
      const result = service.discover({ ...baseQuery, pageSize: 20 });
      for (let i = 1; i < result.data.length; i++) {
        expect(result.data[i - 1].score).toBeGreaterThanOrEqual(result.data[i].score);
      }
    });

    it('paginação — página 2 tem produtos diferentes da página 1', () => {
      const page1 = service.discover({ ...baseQuery, pageSize: 5 });
      const page2 = service.discover({ ...baseQuery, page: 2, pageSize: 5 });
      const ids1 = page1.data.map((p) => p.id);
      const ids2 = page2.data.map((p) => p.id);
      const overlap = ids1.filter((id) => ids2.includes(id));
      expect(overlap).toHaveLength(0);
    });

    it('meta.hasPreviousPage é false na primeira página', () => {
      const result = service.discover({ ...baseQuery, page: 1 });
      expect(result.meta.hasPreviousPage).toBe(false);
    });
  });

  // -----------------------------------------------------------------------
  // aviso scenarios
  // -----------------------------------------------------------------------

  describe('aviso scenarios', () => {
    it('aviso gerado quando há menos de 3 produtos brasileiros (origem_confirmada)', () => {
      // Cria repositório artificial com 2 produtos brasileiros e 3 outros
      const fewBrazilian = [
        ...mockProducts.slice(0, 2).map((p) => ({
          ...p,
          mercado_alvo: 'Brasil',
          origem_confirmada: true,
        })),
        ...mockProducts.slice(2, 5).map((p) => ({
          ...p,
          mercado_alvo: 'Brasil',
          origem_confirmada: false,
        })),
      ];
      const fewRepo = new ProductRepository(fewBrazilian);
      const fewService = new ProductService(fewRepo, scoring);
      const result = fewService.discover({ page: 1, pageSize: 10, mercado: 'Brasil' });
      expect(result.meta.produtos_brasileiros_encontrados).toBe(2);
      expect(result.meta.aviso).not.toBeNull();
      expect(result.meta.aviso).toContain('2');
    });

    it('aviso de nenhum produto brasileiro quando origem_confirmada é false em todos', () => {
      const noBrazilian = mockProducts.map((p) => ({
        ...p,
        mercado_alvo: 'Brasil',
        origem_confirmada: false,
      }));
      const emptyRepo = new ProductRepository(noBrazilian);
      const emptyService = new ProductService(emptyRepo, scoring);
      const result = emptyService.discover({ page: 1, pageSize: 10, mercado: 'Brasil' });
      expect(result.meta.produtos_brasileiros_encontrados).toBe(0);
      expect(result.meta.aviso).not.toBeNull();
      expect(result.meta.aviso).toContain('Nenhum produto brasileiro');
    });
  });

  // -----------------------------------------------------------------------
  // findById()
  // -----------------------------------------------------------------------

  describe('findById()', () => {
    it('retorna produto brasileiro com score e campos BR para id válido', () => {
      const result = service.findById('prod-br-001');
      expect(result).toBeDefined();
      expect(result?.id).toBe('prod-br-001');
      expect(typeof result?.score).toBe('number');
      expect(result?.currency).toBe('BRL');
      expect(result?.origem_confirmada).toBe(true);
      expect(result?.mercado_alvo).toBe('Brasil');
    });

    it('retorna undefined para id desconhecido', () => {
      expect(service.findById('does-not-exist')).toBeUndefined();
    });
  });

  // -----------------------------------------------------------------------
  // getCategories()
  // -----------------------------------------------------------------------

  describe('getCategories()', () => {
    it('retorna array de strings únicas', () => {
      const cats = service.getCategories();
      expect(Array.isArray(cats)).toBe(true);
      const unique = new Set(cats);
      expect(unique.size).toBe(cats.length);
    });

    it('inclui as categorias brasileiras do catálogo mock', () => {
      const cats = service.getCategories();
      expect(cats).toContain('Beleza');
      expect(cats).toContain('Moda');
      expect(cats).toContain('Eletrônicos');
      expect(cats).toContain('Casa');
      expect(cats).toContain('Esportes');
      expect(cats).toContain('Pets');
      expect(cats).toContain('Organização');
    });

    it('retorna categorias em ordem alfabética', () => {
      const cats = service.getCategories();
      const sorted = [...cats].sort();
      expect(cats).toEqual(sorted);
    });
  });
});
