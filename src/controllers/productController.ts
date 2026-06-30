import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { ProductService, DiscoverQuerySchema } from '../services/productService';

const service = new ProductService();

/**
 * GET /api/products
 *
 * Query params:
 *  - page        (default: 1)
 *  - pageSize    (default: env.pagination.defaultSize)
 *  - category    (optional string filter)
 *  - minPrice    (optional number, em R$)
 *  - maxPrice    (optional number, em R$)
 *  - minRating   (optional 0–5)
 *  - search      (optional keyword em português)
 *  - mercado     ("Brasil" default | "Internacional" | "todos")
 *
 * Response inclui meta brasileiro:
 *  - filtro_aplicado, produtos_brasileiros_encontrados, aviso
 */
export function getProducts(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const query = DiscoverQuerySchema.parse(req.query);
    const result = service.discover(query);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (err) {
    if (err instanceof ZodError) {
      res.status(400).json({
        success: false,
        error: 'Invalid query parameters',
        details: err.flatten().fieldErrors,
      });
      return;
    }
    next(err);
  }
}

/**
 * GET /api/products/:id
 */
export function getProductById(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const { id } = req.params;
    const product = service.findById(id);
    if (!product) {
      res.status(404).json({
        success: false,
        error: `Product with id "${id}" not found.`,
      });
      return;
    }
    res.status(200).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/categories
 */
export function getCategories(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const categories = service.getCategories();
    res.status(200).json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}
