import { Product } from '../models/Product';
import { mockProducts } from '../data/mockProducts';

/**
 * Repository layer — abstracts data access from business logic.
 *
 * In production this would talk to a database or an external API.
 * For now it reads from the in-memory mock catalogue.
 */
export class ProductRepository {
  private readonly products: Product[];

  constructor(products: Product[] = mockProducts) {
    this.products = products;
  }

  /** Returns a shallow copy of all products. */
  findAll(): Product[] {
    return [...this.products];
  }

  /** Returns the product with the given id, or undefined. */
  findById(id: string): Product | undefined {
    return this.products.find((p) => p.id === id);
  }

  /**
   * Returns all products that belong to the given category.
   * Comparison is case-insensitive.
   */
  findByCategory(category: string): Product[] {
    const lower = category.toLowerCase();
    return this.products.filter((p) => p.category.toLowerCase() === lower);
  }

  /** Returns all unique category names present in the catalogue. */
  getCategories(): string[] {
    return [...new Set(this.products.map((p) => p.category))].sort();
  }
}
