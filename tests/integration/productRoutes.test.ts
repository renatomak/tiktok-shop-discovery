import request from 'supertest';
import { createApp } from '../../src/app';

const app = createApp();

describe('Product Routes — Integration (Mercado Brasileiro)', () => {

  // -----------------------------------------------------------------------
  // GET /api/products
  // -----------------------------------------------------------------------

  describe('GET /api/products', () => {
    it('responds 200 with success envelope', async () => {
      const res = await request(app).get('/api/products');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('retorna meta brasileiro com todos os campos esperados', async () => {
      const res = await request(app).get('/api/products');
      expect(res.body.meta).toMatchObject({
        page: 1,
        pageSize: expect.any(Number),
        total: expect.any(Number),
        totalPages: expect.any(Number),
        hasNextPage: expect.any(Boolean),
        hasPreviousPage: expect.any(Boolean),
        filtro_aplicado: 'Brasil',
        produtos_brasileiros_encontrados: expect.any(Number),
        sem_link_direto: expect.any(Number),
      });
      expect('aviso' in res.body.meta).toBe(true);
    });

    it('filtro_aplicado padrão é "Brasil"', async () => {
      const res = await request(app).get('/api/products');
      expect(res.body.meta.filtro_aplicado).toBe('Brasil');
    });

    it('cada produto tem campo currency="BRL"', async () => {
      const res = await request(app).get('/api/products?pageSize=20&mercado=todos');
      res.body.data.forEach((p: { currency: string }) => {
        expect(p.currency).toBe('BRL');
      });
    });

    it('cada produto tem searchUrl apontando para busca no TikTok', async () => {
      const res = await request(app).get('/api/products?pageSize=20&mercado=todos');
      res.body.data.forEach((p: { searchUrl: string }) => {
        expect(typeof p.searchUrl).toBe('string');
        expect(p.searchUrl).toContain('tiktok.com/search?q=');
      });
    });

    it('todos os produtos mock têm productLink=null (sem links fabricados)', async () => {
      const res = await request(app).get('/api/products?pageSize=20&mercado=todos');
      res.body.data.forEach((p: { productLink: unknown }) => {
        expect(p.productLink).toBeNull();
      });
    });

    it('meta.sem_link_direto é um número', async () => {
      const res = await request(app).get('/api/products');
      expect(typeof res.body.meta.sem_link_direto).toBe('number');
    });

    it('cada produto tem score numérico', async () => {
      const res = await request(app).get('/api/products?pageSize=20&mercado=todos');
      res.body.data.forEach((p: { score: unknown }) => {
        expect(typeof p.score).toBe('number');
      });
    });

    it('cada produto tem campos origem_confirmada e mercado_alvo', async () => {
      const res = await request(app).get('/api/products?pageSize=20&mercado=todos');
      res.body.data.forEach((p: { origem_confirmada: unknown; mercado_alvo: unknown }) => {
        expect(typeof p.origem_confirmada).toBe('boolean');
        expect(typeof p.mercado_alvo).toBe('string');
      });
    });

    it('respeita ?pageSize', async () => {
      const res = await request(app).get('/api/products?pageSize=3');
      expect(res.body.data).toHaveLength(3);
      expect(res.body.meta.pageSize).toBe(3);
    });

    it('filtra por ?category=Beleza', async () => {
      const res = await request(app).get('/api/products?category=Beleza&pageSize=20');
      expect(res.status).toBe(200);
      res.body.data.forEach((p: { category: string }) => {
        expect(p.category).toBe('Beleza');
      });
    });

    it('filtra por ?minPrice e ?maxPrice em R$', async () => {
      const res = await request(app).get('/api/products?minPrice=40&maxPrice=100&pageSize=20&mercado=todos');
      expect(res.status).toBe(200);
      res.body.data.forEach((p: { price: number }) => {
        expect(p.price).toBeGreaterThanOrEqual(40);
        expect(p.price).toBeLessThanOrEqual(100);
      });
    });

    it('filtra por ?minRating', async () => {
      const res = await request(app).get('/api/products?minRating=4.8&pageSize=20&mercado=todos');
      expect(res.status).toBe(200);
      res.body.data.forEach((p: { rating: number }) => {
        expect(p.rating).toBeGreaterThanOrEqual(4.8);
      });
    });

    it('filtra por ?search em português', async () => {
      const res = await request(app).get('/api/products?search=colágeno&pageSize=20&mercado=todos');
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('?mercado=todos retorna todos os produtos', async () => {
      const res = await request(app).get('/api/products?mercado=todos&pageSize=20');
      expect(res.body.meta.total).toBe(15);
      expect(res.body.meta.filtro_aplicado).toBe('Todos os mercados');
    });

    it('?mercado=Internacional retorna apenas produtos internacionais', async () => {
      const res = await request(app).get('/api/products?mercado=Internacional&pageSize=20');
      expect(res.status).toBe(200);
      res.body.data.forEach((p: { mercado_alvo: string }) => {
        expect(p.mercado_alvo).toBe('Internacional');
      });
    });

    it('retorna 400 para pageSize inválido', async () => {
      const res = await request(app).get('/api/products?pageSize=abc');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('retorna 400 para mercado inválido', async () => {
      const res = await request(app).get('/api/products?mercado=Japão');
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('produtos ordenados por score descrescente', async () => {
      const res = await request(app).get('/api/products?pageSize=20&mercado=todos');
      const scores: number[] = res.body.data.map((p: { score: number }) => p.score);
      for (let i = 1; i < scores.length; i++) {
        expect(scores[i - 1]).toBeGreaterThanOrEqual(scores[i]);
      }
    });
  });

  // -----------------------------------------------------------------------
  // GET /api/products/categories
  // -----------------------------------------------------------------------

  describe('GET /api/products/categories', () => {
    it('responde 200 com array de strings', async () => {
      const res = await request(app).get('/api/products/categories');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('contém as 7 categorias brasileiras do catálogo mock', async () => {
      const res = await request(app).get('/api/products/categories');
      const categories: string[] = res.body.data;
      expect(categories).toContain('Beleza');
      expect(categories).toContain('Moda');
      expect(categories).toContain('Eletrônicos');
      expect(categories).toContain('Casa');
      expect(categories).toContain('Esportes');
      expect(categories).toContain('Pets');
      expect(categories).toContain('Organização');
    });
  });

  // -----------------------------------------------------------------------
  // GET /api/products/:id
  // -----------------------------------------------------------------------

  describe('GET /api/products/:id', () => {
    it('retorna 200 com produto brasileiro e score para id válido', async () => {
      const res = await request(app).get('/api/products/prod-br-001');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe('prod-br-001');
      expect(typeof res.body.data.score).toBe('number');
      expect(res.body.data.currency).toBe('BRL');
      expect(res.body.data.origem_confirmada).toBe(true);
    });

    it('produto tem productLink=null e searchUrl funcional como alternativa', async () => {
      const res = await request(app).get('/api/products/prod-br-001');
      expect(res.body.data).toHaveProperty('productLink');
      expect(res.body.data.productLink).toBeNull(); // sem link fabricado
      expect(typeof res.body.data.searchUrl).toBe('string');
      expect(res.body.data.searchUrl).toContain('tiktok.com/search?q=');
    });

    it('retorna 404 para id desconhecido', async () => {
      const res = await request(app).get('/api/products/produto-inexistente');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  // -----------------------------------------------------------------------
  // GET /health
  // -----------------------------------------------------------------------

  describe('GET /health', () => {
    it('retorna 200 com status ok', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
    });
  });

  // -----------------------------------------------------------------------
  // 404 catch-all
  // -----------------------------------------------------------------------

  describe('Rotas desconhecidas', () => {
    it('retorna 404 com success: false para rota inexistente', async () => {
      const res = await request(app).get('/api/rota-inexistente');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });
});
