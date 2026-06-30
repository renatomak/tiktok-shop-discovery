import { Router } from 'express';
import {
  getProducts,
  getProductById,
  getCategories,
} from '../controllers/productController';

const router = Router();

/**
 * @route   GET /api/products/categories
 * @desc    List all unique product categories
 * @access  Public
 *
 * NOTE: This route MUST be registered before /:id so Express doesn't
 * interpret "categories" as a dynamic id segment.
 */
router.get('/categories', getCategories);

/**
 * @route   GET /api/products
 * @desc    Discover products — scored, filtered, and paginated
 * @access  Public
 */
router.get('/', getProducts);

/**
 * @route   GET /api/products/:id
 * @desc    Get a single product with its discovery score
 * @access  Public
 */
router.get('/:id', getProductById);

export default router;
