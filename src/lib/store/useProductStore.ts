"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import {
  Product,
  Category,
  ProductVariation,
  UnitOfMeasurement,
  StockMovement,
} from "@/types/entities";
import { getActiveCategories, UNITS_OF_MEASUREMENT } from "@/lib/constants/categories";
import { generateId } from "@/lib/utils";

// Initial mock data for products
const INITIAL_PRODUCTS: Product[] = [
  {
    id: "prod-1",
    name: "Portland Cement Type 1",
    sku: "CEM-PT1-40",
    description: "High-quality Portland cement for general construction",
    categoryId: "cement",
    categoryName: "Cement",
    category: "Cement",
    basePrice: 280,
    baseCost: 240,
    unitId: "bag",
    unitName: "Bag",
    variations: [
      { id: "var-1-1", productId: "prod-1", name: "40kg Bag", sku: "CEM-PT1-40", price: 280, cost: 240, stock: 500, reservedStock: 25, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 50,
    tags: ["cement", "construction", "building"],
    supplierIds: ["sup-1", "sup-2"],
    isFeatured: true,
    sortOrder: 1,
    isActive: true,
    totalStock: 500,
    totalReservedStock: 25,
    availableStock: 475,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-2",
    name: "Deformed Steel Bar 10mm",
    sku: "STEEL-DB10-6m",
    description: "Grade 40 deformed steel bar, 6 meters",
    categoryId: "steel",
    categoryName: "Steel & Rebar",
    category: "Steel & Rebar",
    basePrice: 185,
    baseCost: 155,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-2-1", productId: "prod-2", name: "10mm x 6m", sku: "STEEL-DB10-6m", price: 185, cost: 155, stock: 1200, reservedStock: 80, images: [], isDefault: true, sortOrder: 1 },
      { id: "var-2-2", productId: "prod-2", name: "10mm x 12m", sku: "STEEL-DB10-12m", price: 360, cost: 300, stock: 600, reservedStock: 40, images: [], isDefault: false, sortOrder: 2 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 100,
    tags: ["steel", "rebar", "reinforcement"],
    supplierIds: ["sup-3"],
    isFeatured: true,
    sortOrder: 2,
    isActive: true,
    totalStock: 1800,
    totalReservedStock: 120,
    availableStock: 1680,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-3",
    name: "CHB 4\" Hollow Blocks",
    sku: "CHB-4-100",
    description: "Standard 4-inch concrete hollow blocks",
    categoryId: "blocks",
    categoryName: "Concrete Blocks",
    category: "Concrete Blocks",
    basePrice: 14,
    baseCost: 11,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-3-1", productId: "prod-3", name: "4\" x 8\" x 16\"", sku: "CHB-4-100", price: 14, cost: 11, stock: 5000, reservedStock: 500, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 500,
    tags: ["block", "chb", "masonry"],
    supplierIds: ["sup-4"],
    isFeatured: false,
    sortOrder: 3,
    isActive: true,
    totalStock: 5000,
    totalReservedStock: 500,
    availableStock: 4500,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-4",
    name: "PVC Pipe 1/2\" x 3m",
    sku: "PVC-12-3m",
    description: "Schedule 40 PVC pipe for water supply",
    categoryId: "pipes",
    categoryName: "Pipes & Fittings",
    category: "Pipes & Fittings",
    basePrice: 85,
    baseCost: 65,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-4-1", productId: "prod-4", name: "1/2\" x 3m", sku: "PVC-12-3m", price: 85, cost: 65, stock: 800, reservedStock: 30, images: [], isDefault: true, sortOrder: 1 },
      { id: "var-4-2", productId: "prod-4", name: "3/4\" x 3m", sku: "PVC-34-3m", price: 120, cost: 90, stock: 600, reservedStock: 20, images: [], isDefault: false, sortOrder: 2 },
      { id: "var-4-3", productId: "prod-4", name: "1\" x 3m", sku: "PVC-1-3m", price: 180, cost: 140, stock: 400, reservedStock: 15, images: [], isDefault: false, sortOrder: 3 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 50,
    tags: ["pvc", "pipe", "plumbing"],
    supplierIds: ["sup-5"],
    isFeatured: false,
    sortOrder: 4,
    isActive: true,
    totalStock: 1800,
    totalReservedStock: 65,
    availableStock: 1735,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-5",
    name: "GI Roofing Sheet 0.4mm",
    sku: "GI-ROOF-04-2.4m",
    description: "Pre-painted GI roofing sheet, 2.4 meters",
    categoryId: "roofing-sheets",
    categoryName: "Roofing Sheets",
    category: "Roofing Sheets",
    basePrice: 420,
    baseCost: 350,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-5-1", productId: "prod-5", name: "0.4mm x 2.4m (Red)", sku: "GI-ROOF-04-2.4m-R", price: 420, cost: 350, stock: 300, reservedStock: 10, images: [], isDefault: true, sortOrder: 1 },
      { id: "var-5-2", productId: "prod-5", name: "0.4mm x 2.4m (Blue)", sku: "GI-ROOF-04-2.4m-B", price: 420, cost: 350, stock: 250, reservedStock: 5, images: [], isDefault: false, sortOrder: 2 },
      { id: "var-5-3", productId: "prod-5", name: "0.4mm x 2.4m (Green)", sku: "GI-ROOF-04-2.4m-G", price: 420, cost: 350, stock: 200, reservedStock: 8, images: [], isDefault: false, sortOrder: 3 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 30,
    tags: ["roofing", "gi", "sheet"],
    supplierIds: ["sup-6"],
    isFeatured: true,
    sortOrder: 5,
    isActive: true,
    totalStock: 750,
    totalReservedStock: 23,
    availableStock: 727,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-6",
    name: "Latex Paint White",
    sku: "PAINT-LAT-WHT-4L",
    description: "Premium latex paint, white, 4 liters",
    categoryId: "paints",
    categoryName: "Paints",
    category: "Paints",
    basePrice: 650,
    baseCost: 520,
    unitId: "gallon",
    unitName: "Gallon",
    variations: [
      { id: "var-6-1", productId: "prod-6", name: "White 4L", sku: "PAINT-LAT-WHT-4L", price: 650, cost: 520, stock: 150, reservedStock: 5, images: [], isDefault: true, sortOrder: 1 },
      { id: "var-6-2", productId: "prod-6", name: "White 16L", sku: "PAINT-LAT-WHT-16L", price: 2400, cost: 1900, stock: 50, reservedStock: 2, images: [], isDefault: false, sortOrder: 2 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 20,
    tags: ["paint", "latex", "white"],
    supplierIds: ["sup-7"],
    isFeatured: false,
    sortOrder: 6,
    isActive: true,
    totalStock: 200,
    totalReservedStock: 7,
    availableStock: 193,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-7",
    name: "Marine Plywood 3/4\"",
    sku: "PLY-MAR-34-4x8",
    description: "Marine grade plywood, 3/4 inch thick, 4x8 feet",
    categoryId: "plywood",
    categoryName: "Plywood",
    category: "Plywood",
    basePrice: 1200,
    baseCost: 950,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-7-1", productId: "prod-7", name: "3/4\" x 4' x 8'", sku: "PLY-MAR-34-4x8", price: 1200, cost: 950, stock: 100, reservedStock: 8, images: [], isDefault: true, sortOrder: 1 },
      { id: "var-7-2", productId: "prod-7", name: "1/2\" x 4' x 8'", sku: "PLY-MAR-12-4x8", price: 850, cost: 680, stock: 150, reservedStock: 10, images: [], isDefault: false, sortOrder: 2 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 15,
    tags: ["plywood", "marine", "formwork"],
    supplierIds: ["sup-8"],
    isFeatured: false,
    sortOrder: 7,
    isActive: true,
    totalStock: 250,
    totalReservedStock: 18,
    availableStock: 232,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-8",
    name: "THHN Wire 3.5mm²",
    sku: "WIRE-THHN-3.5",
    description: "THHN stranded copper wire, 3.5mm²",
    categoryId: "wires",
    categoryName: "Wires & Cables",
    category: "Wires & Cables",
    basePrice: 45,
    baseCost: 35,
    unitId: "meter",
    unitName: "Meter",
    variations: [
      { id: "var-8-1", productId: "prod-8", name: "3.5mm² per meter", sku: "WIRE-THHN-3.5", price: 45, cost: 35, stock: 5000, reservedStock: 200, images: [], isDefault: true, sortOrder: 1 },
      { id: "var-8-2", productId: "prod-8", name: "5.5mm² per meter", sku: "WIRE-THHN-5.5", price: 68, cost: 52, stock: 3000, reservedStock: 100, images: [], isDefault: false, sortOrder: 2 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 500,
    tags: ["wire", "thhn", "electrical"],
    supplierIds: ["sup-9"],
    isFeatured: false,
    sortOrder: 8,
    isActive: true,
    totalStock: 8000,
    totalReservedStock: 300,
    availableStock: 7700,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  // Low stock items for testing
  {
    id: "prod-9",
    name: "Safety Hard Hat Yellow",
    sku: "SAFE-HAT-YLW",
    description: "ANSI certified safety hard hat",
    categoryId: "safety",
    categoryName: "Safety Equipment",
    category: "Safety Equipment",
    basePrice: 350,
    baseCost: 250,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-9-1", productId: "prod-9", name: "Yellow", sku: "SAFE-HAT-YLW", price: 350, cost: 250, stock: 8, reservedStock: 2, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 10,
    tags: ["safety", "hard-hat", "ppe"],
    supplierIds: ["sup-10"],
    isFeatured: false,
    sortOrder: 9,
    isActive: true,
    totalStock: 8,
    totalReservedStock: 2,
    availableStock: 6,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
  {
    id: "prod-10",
    name: "Circuit Breaker 30A",
    sku: "CB-30A-2P",
    description: "2-pole circuit breaker, 30 amperes",
    categoryId: "breakers",
    categoryName: "Circuit Breakers",
    category: "Circuit Breakers",
    basePrice: 450,
    baseCost: 350,
    unitId: "piece",
    unitName: "Piece",
    variations: [
      { id: "var-10-1", productId: "prod-10", name: "30A 2-Pole", sku: "CB-30A-2P", price: 450, cost: 350, stock: 3, reservedStock: 1, images: [], isDefault: true, sortOrder: 1 },
    ],
    images: [],
    status: "active",
    availability: "in-stock",
    lowStockThreshold: 5,
    tags: ["breaker", "electrical", "circuit-breaker"],
    supplierIds: ["sup-9"],
    isFeatured: false,
    sortOrder: 10,
    isActive: true,
    totalStock: 3,
    totalReservedStock: 1,
    availableStock: 2,
    createdAt: "2024-01-15T08:00:00Z",
    updatedAt: "2024-01-15T08:00:00Z",
  },
];

const INITIAL_CATEGORIES = getActiveCategories();

interface ProductState {
  // State
  products: Product[];
  categories: Category[];
  units: UnitOfMeasurement[];
  stockMovements: StockMovement[];
  isLoading: boolean;
  error: string | null;
  hydrated: boolean;

  // Actions - Products
  getProducts: (filters?: { categoryId?: string; status?: Product["status"]; search?: string; lowStock?: boolean }) => Product[];
  getProduct: (id: string) => Product | undefined;
  getProductBySku: (sku: string) => Product | undefined;
  createProduct: (product: Omit<Product, "id" | "createdAt" | "updatedAt" | "totalStock" | "totalReservedStock" | "availableStock">) => Product;
  updateProduct: (id: string, updates: Partial<Product>) => Product | null;
  deleteProduct: (id: string) => boolean;
  setProductAvailability: (id: string, availability: "in-stock" | "out-of-stock") => void;
  updateProductStock: (productId: string, variationId?: string, quantity?: number) => void;
  searchProducts: (query: string) => Product[];
  getFeaturedProducts: (limit?: number) => Product[];
  getLowStockProducts: () => Product[];

  // Actions - Variations
  addVariation: (productId: string, variation: Omit<ProductVariation, "id">) => ProductVariation;
  updateVariation: (productId: string, variationId: string, updates: Partial<ProductVariation>) => ProductVariation | null;
  deleteVariation: (productId: string, variationId: string) => boolean;

  // Actions - Categories
  getCategories: () => Category[];
  getCategory: (id: string) => Category | undefined;
  createCategory: (category: Omit<Category, "id" | "createdAt" | "updatedAt">) => Category;
  updateCategory: (id: string, updates: Partial<Category>) => Category | null;
  deleteCategory: (id: string) => boolean;

  // Actions - Units
  getUnits: () => UnitOfMeasurement[];
  getUnit: (id: string) => UnitOfMeasurement | undefined;

  // Import/Export
  exportProducts: () => string; // CSV/JSON string
  importProducts: (data: string, format: "csv" | "json") => { success: number; errors: string[] };

  // Actions - Stock Movements
  recordStockMovement: (movement: Omit<StockMovement, "id" | "createdAt" | "updatedAt">) => StockMovement;
  getStockMovements: (filters?: { productId?: string; variationId?: string; type?: StockMovement["type"]; dateFrom?: string; dateTo?: string }) => StockMovement[];
  getStockMovementsForProduct: (productId: string) => StockMovement[];
}

export const useProductStore = create<ProductState>()(
  persist(
    (set, get) => ({
      // Initial state
      products: INITIAL_PRODUCTS,
      categories: INITIAL_CATEGORIES,
      units: UNITS_OF_MEASUREMENT,
      stockMovements: [],
      isLoading: false,
      error: null,
      hydrated: false,

      // Product actions
      getProducts: (filters) => {
        let products = get().products;
        if (filters?.categoryId) {
          products = products.filter((p) => p.categoryId === filters.categoryId);
        }
        if (filters?.status) {
          products = products.filter((p) => p.status === filters.status);
        }
        if (filters?.search) {
          const q = filters.search.toLowerCase();
          products = products.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.sku.toLowerCase().includes(q) ||
              p.description?.toLowerCase().includes(q)
          );
        }
        if (filters?.lowStock) {
          products = products.filter((p) => (p.availableStock ?? 0) <= p.lowStockThreshold);
        }
        return products.sort((a, b) => a.sortOrder - b.sortOrder);
      },

      getProduct: (id) => get().products.find((p) => p.id === id),

      getProductBySku: (sku) => get().products.find((p) => p.sku === sku || p.variations.some((v) => v.sku === sku)),

      createProduct: (productData) => {
        const now = new Date().toISOString();
        const newProduct: Product = {
          ...productData,
          id: generateId("prod"),
          createdAt: now,
          updatedAt: now,
          totalStock: productData.variations.reduce((sum, v) => sum + v.stock, 0),
          totalReservedStock: productData.variations.reduce((sum, v) => sum + v.reservedStock, 0),
          availableStock: productData.variations.reduce((sum, v) => sum + v.stock - v.reservedStock, 0),
        };
        set((state) => ({ products: [...state.products, newProduct] }));
        return newProduct;
      },

      updateProduct: (id, updates) => {
        let updatedProduct: Product | null = null;
        set((state) => {
          const index = state.products.findIndex((p) => p.id === id);
          if (index === -1) return state;
          updatedProduct = { ...state.products[index], ...updates, updatedAt: new Date().toISOString() };
          // Recompute stock totals
          if (updates.variations) {
            updatedProduct.totalStock = updatedProduct.variations.reduce((sum, v) => sum + v.stock, 0);
            updatedProduct.totalReservedStock = updatedProduct.variations.reduce((sum, v) => sum + v.reservedStock, 0);
            updatedProduct.availableStock = updatedProduct.variations.reduce((sum, v) => sum + v.stock - v.reservedStock, 0);
          }
          const newProducts = [...state.products];
          newProducts[index] = updatedProduct!;
          return { products: newProducts };
        });
        return updatedProduct;
      },

      deleteProduct: (id) => {
        const product = get().products.find((p) => p.id === id);
        if (!product) return false;
        set((state) => ({ products: state.products.filter((p) => p.id !== id) }));
        return true;
      },

      setProductAvailability: (id, availability) => {
        get().updateProduct(id, { availability });
      },

      updateProductStock: (productId, variationId, quantity) => {
        const product = get().getProduct(productId);
        if (!product) return;

        const variations = product.variations.map((v) => {
          if (variationId && v.id !== variationId) return v;
          if (!variationId && !v.isDefault) return v;
          const newStock = Math.max(0, (v.stock || 0) + (quantity || 0));
          return { ...v, stock: newStock };
        });

        const totalStock = variations.reduce((sum, v) => sum + v.stock, 0);
        const totalReservedStock = variations.reduce((sum, v) => sum + v.reservedStock, 0);
        const availableStock = totalStock - totalReservedStock;

        get().updateProduct(productId, {
          variations,
          totalStock,
          totalReservedStock,
          availableStock,
          availability: availableStock > 0 ? "in-stock" : "out-of-stock",
        });
      },

      searchProducts: (query) => get().getProducts({ search: query }),

      getFeaturedProducts: (limit = 8) =>
        get().products.filter((p) => p.isFeatured && p.status === "active").slice(0, limit),

      getLowStockProducts: () => get().getProducts({ lowStock: true }),

      // Variation actions
      addVariation: (productId, variationData) => {
        const product = get().getProduct(productId);
        if (!product) throw new Error("Product not found");

        const newVariation: ProductVariation = {
          ...variationData,
          id: generateId("var"),
          productId,
        };

        get().updateProduct(productId, {
          variations: [...product.variations, newVariation],
        });
        return newVariation;
      },

      updateVariation: (productId, variationId, updates) => {
        const product = get().getProduct(productId);
        if (!product) return null;

        const variations = product.variations.map((v) =>
          v.id === variationId ? { ...v, ...updates } : v
        );

        get().updateProduct(productId, { variations });
        return variations.find((v) => v.id === variationId) || null;
      },

      deleteVariation: (productId, variationId) => {
        const product = get().getProduct(productId);
        if (!product || product.variations.length <= 1) return false; // Keep at least one

        const variations = product.variations.filter((v) => v.id !== variationId);
        get().updateProduct(productId, { variations });
        return true;
      },

      // Category actions
      getCategories: () => get().categories,

      getCategory: (id) => get().categories.find((c) => c.id === id),

      createCategory: (categoryData) => {
        const newCategory: Category = {
          ...categoryData,
          id: generateId("cat"),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({ categories: [...state.categories, newCategory] }));
        return newCategory;
      },

      updateCategory: (id, updates) => {
        let updatedCategory: Category | null = null;
        set((state) => {
          const index = state.categories.findIndex((c) => c.id === id);
          if (index === -1) return state;
          updatedCategory = { ...state.categories[index], ...updates, updatedAt: new Date().toISOString() };
          const newCategories = [...state.categories];
          newCategories[index] = updatedCategory!;
          return { categories: newCategories };
        });
        return updatedCategory;
      },

      deleteCategory: (id) => {
        const hasProducts = get().products.some((p) => p.categoryId === id);
        if (hasProducts) return false; // Prevent deletion if products exist
        set((state) => ({ categories: state.categories.filter((c) => c.id !== id) }));
        return true;
      },

      // Unit actions
      getUnits: () => get().units,

      getUnit: (id) => get().units.find((u) => u.id === id),

      // Import/Export
      exportProducts: () => {
        const products = get().products;
        return JSON.stringify(products, null, 2);
      },

      importProducts: (data, format) => {
        try {
          let products: Partial<Product>[];
          if (format === "json") {
            products = JSON.parse(data);
          } else {
            // CSV parsing would go here
            throw new Error("CSV import not yet implemented");
          }

          let success = 0;
          const errors: string[] = [];

          products.forEach((p, i) => {
            try {
              if (!p.name || !p.sku) {
                errors.push(`Row ${i + 1}: Missing required fields (name, sku)`);
                return;
              }
              if (get().getProductBySku(p.sku)) {
                errors.push(`Row ${i + 1}: SKU ${p.sku} already exists`);
                return;
              }
              get().createProduct(p as Omit<Product, "id" | "createdAt" | "updatedAt" | "totalStock" | "totalReservedStock" | "availableStock">);
              success++;
            } catch (e) {
              errors.push(`Row ${i + 1}: ${e instanceof Error ? e.message : "Unknown error"}`);
            }
          });

          return { success, errors };
        } catch (e) {
          return { success: 0, errors: [e instanceof Error ? e.message : "Import failed"] };
        }
      },

      // Stock Movement actions
      recordStockMovement: (movementData) => {
        const now = new Date().toISOString();
        const newMovement: StockMovement = {
          ...movementData,
          id: generateId("mov"),
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ stockMovements: [newMovement, ...state.stockMovements] }));
        return newMovement;
      },

      getStockMovements: (filters) => {
        let movements = get().stockMovements;
        if (filters?.productId) {
          movements = movements.filter((m) => m.productId === filters.productId);
        }
        if (filters?.variationId) {
          movements = movements.filter((m) => m.variationId === filters.variationId);
        }
        if (filters?.type) {
          movements = movements.filter((m) => m.type === filters.type);
        }
        if (filters?.dateFrom) {
          movements = movements.filter((m) => m.createdAt >= filters.dateFrom!);
        }
        if (filters?.dateTo) {
          movements = movements.filter((m) => m.createdAt <= filters.dateTo!);
        }
        return movements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },

      getStockMovementsForProduct: (productId) => {
        return get()
          .stockMovements.filter((m) => m.productId === productId)
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      },
    }),
    {
      name: "rcs-product-storage",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        products: state.products,
        categories: state.categories,
        stockMovements: state.stockMovements,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hydrated = true;
        }
      },
    }
  )
);

// Selectors
export const useProducts = (filters?: { search?: string; category?: string; inStockOnly?: boolean; lowStockOnly?: boolean }) =>
  useProductStore(useShallow((state) => state.getProducts(filters)));
export const useProduct = (id: string) => useProductStore((state) => state.getProduct(id));
export const useCategories = () => useProductStore((state) => state.categories);
export const useUnits = () => useProductStore((state) => state.units);
export const useFeaturedProducts = (limit?: number) => useProductStore((state) => state.getFeaturedProducts(limit));
export const useLowStockProducts = () => useProductStore(useShallow((state) => state.getLowStockProducts()));
export const useStockMovements = (filters?: { productId?: string; variationId?: string; type?: StockMovement["type"]; dateFrom?: string; dateTo?: string }) =>
  useProductStore(useShallow((state) => state.getStockMovements(filters)));
export const useStockMovementsForProduct = (productId: string) =>
  useProductStore(useShallow((state) => state.getStockMovementsForProduct(productId)));

export const useProductStoreHydrated = () =>
  useProductStore(useShallow((state) => state.hydrated));