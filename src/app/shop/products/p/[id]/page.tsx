"use client";

import * as React from "react";
import { useState, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useProduct, useProducts, useProductStoreHydrated, useCategories } from "@/lib/store/useProductStore";
import { useCartActions, useCartStoreHydrated } from "@/lib/store/useCartStore";
import { useWishlistStoreHydrated, useWishlistActions } from "@/lib/store/useWishlistStore";
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { formatCurrency } from "@/lib/utils";
import { cn } from "@/lib/utils";
import {
  Package,
  Truck,
  Star,
  Loader2,
  ShoppingCart,
  Heart,
  Share2,
  ChevronLeft,
  ChevronRight,
  X,
  Minus,
  Plus,
  Check,
  Tag,
  Info,
  AlertCircle,
  RotateCcw,
  ExternalLink,
  MessageSquare,
  MapPin,
  CreditCard,
  Shield,
} from "lucide-react";

const placeholderImages = [
  "https://images.unsplash.com/photo-1504307651254-35680f356bae?w=800&h=800&fit=crop",
  "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800&h=800&fit=crop",
  "https://images.unsplash.com/photo-1581094271901-8022df4466f9?w=800&h=800&fit=crop",
];

export default function ShopProductDetail() {
  const params = useParams();
  const productId = params.id as string;

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [selectedVariationId, setSelectedVariationId] = useState<string | null>(null);
  const [isImageZoomOpen, setIsImageZoomOpen] = useState(false);

  const hydrated = useProductStoreHydrated();
  const cartHydrated = useCartStoreHydrated();
  const wishlistHydrated = useWishlistStoreHydrated();
  const product = useProduct(productId);
  const allProducts = useProducts();
  const categories = useCategories();
  const { addItem } = useCartActions();
  const { toggleItem, isInWishlist } = useWishlistActions();
  const { toast } = useToast();

  // Get product variations sorted by sortOrder
  const variations = useMemo(() => {
    if (!product) return [];
    return [...product.variations].sort((a, b) => a.sortOrder - b.sortOrder);
  }, [product]);

  // Default to first variation or default variation
  const defaultVariation = useMemo(() => {
    return variations.find((v) => v.isDefault) || variations[0];
  }, [variations]);

  // Selected variation
  const selectedVariation = useMemo(() => {
    if (selectedVariationId) {
      return variations.find((v) => v.id === selectedVariationId) || defaultVariation;
    }
    return defaultVariation;
  }, [variations, selectedVariationId, defaultVariation]);

  // Get available stock for selected variation
  const availableStock = selectedVariation ? selectedVariation.stock - selectedVariation.reservedStock : 0;
  const isInStock = availableStock > 0;
  const isLowStock = availableStock > 0 && availableStock <= (product?.lowStockThreshold || 10);

  // Get category name
  const categoryName = product ? categories.find((c) => c.id === product.categoryId)?.name || product.category || "Uncategorized" : "";

  // Get related products (same category, excluding current)
  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return allProducts
      .filter((p) => p.categoryId === product.categoryId && p.id !== product.id && p.status === "active" && p.isActive)
      .slice(0, 4);
  }, [allProducts, product]);

  // Handle add to cart
  const handleAddToCart = useCallback(() => {
    if (!product || !selectedVariation) return;

    const result = addItem({
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      variationId: selectedVariation.id,
      variationName: selectedVariation.name,
      variationSku: selectedVariation.sku,
      unitPrice: selectedVariation.price,
      quantity,
      unitName: product.unitName || "unit",
      image: selectedVariation.images?.[0] || product.images?.[0]?.url || product.mainImage || "",
    });

    if (result.success) {
      toast({
        title: "Added to Cart",
        description: `${product.name} (${selectedVariation.name || "default"}) × ${quantity} added to your cart.`,
      });
      setQuantity(1); // Reset quantity after adding
    } else {
      toast({
        title: "Cannot Add to Cart",
        description: result.error || "Unable to add item to cart",
        variant: "destructive",
      });
    }
  }, [product, selectedVariation, quantity, addItem, toast]);

  // Handle wishlist toggle
  const handleWishlistToggle = useCallback(() => {
    if (!product) return;
    const wasAdded = toggleItem(product.id);
    toast({
      title: wasAdded ? "Added to Wishlist" : "Removed from Wishlist",
      description: wasAdded ? `${product.name} saved for later.` : `${product.name} removed from wishlist.`,
    });
  }, [product, toggleItem, toast]);

  // Handle share
  const fallbackCopy = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link Copied",
        description: "Product link copied to clipboard.",
      });
    } catch {
      toast({
        title: "Unable to Share",
        description: "Please copy the URL manually from the address bar.",
        variant: "destructive",
      });
    }
  }, [toast]);

  const handleShare = useCallback(async () => {
    if (!product) return;
    const url = window.location.href;
    const title = product.name;
    const text = `Check out ${product.name} at RCS Construction Supply!`;

    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
      } catch (err) {
        // User cancelled or error
        if (err instanceof Error && err.name !== "AbortError") {
          fallbackCopy(url);
        }
      }
    } else {
      fallbackCopy(url);
    }
  }, [product, fallbackCopy]);

  // Quantity handlers
  const incrementQuantity = () => {
    if (availableStock > 0 && quantity >= availableStock) return;
    setQuantity((q) => q + 1);
  };

  const decrementQuantity = () => {
    setQuantity((q) => Math.max(1, q - 1));
  };

  // Loading state
  if (!hydrated || !cartHydrated || !wishlistHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Product not found
  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center">
        <Package className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Product Not Found</h1>
        <p className="text-muted-foreground mb-6 max-w-md">
          The product you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <Button asChild size="lg" className="gap-2">
          <Link href="/shop/products">
            <RotateCcw className="w-4 h-4" />
            Back to Products
          </Link>
        </Button>
        <SimulatedBadge feature="Customer Website" inline className="mt-6" size="sm" />
      </div>
    );
  }

  // Product images (using placeholder since mock data doesn't have images)
  const productImages = selectedVariation?.images?.length
    ? selectedVariation.images
    : product.images?.length
      ? product.images.map((img) => img.url)
      : product.mainImage
        ? [product.mainImage]
        : placeholderImages;

  const currentImage = productImages[selectedImageIndex];

  // Breadcrumbs
  const breadcrumbs = [
    { label: "Home", href: "/shop" },
    { label: "Products", href: "/shop/products" },
    { label: categoryName, href: `/shop/products?category=${product.categoryId}` },
    { label: product.name, href: "#" },
  ];

  return (
    <div className="space-y-6 p-4 lg:p-6">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-muted-foreground">
        {breadcrumbs.map((crumb, index) => (
          <React.Fragment key={crumb.label}>
            {index > 0 && <ChevronRight className="w-4 h-4 mx-1 flex-shrink-0" />}
            {index === breadcrumbs.length - 1 ? (
              <span className="font-medium text-foreground truncate max-w-[200px]" aria-current="page">
                {crumb.label}
              </span>
            ) : (
              <Link href={crumb.href} className="hover:text-primary transition-colors">
                {crumb.label}
              </Link>
            )}
          </React.Fragment>
        ))}
      </nav>

      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold">{product.name}</h1>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted-foreground">
            <Badge variant="outline" className="gap-1">
              <Tag className="w-3 h-3" />
              SKU: {product.sku}
            </Badge>
            <Badge variant="outline" className="gap-1">
              <Package className="w-3 h-3" />
              {categoryName}
            </Badge>
            {product.isFeatured && (
              <Badge variant="secondary" className="gap-1">
                <Star className="w-3 h-3" />
                Featured
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <SimulatedBadge feature="Customer Website" inline size="sm" />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 lg:gap-8">
        {/* Left Column - Image Gallery */}
        <div className="space-y-4">
          {/* Main Image */}
          <div className="relative aspect-square bg-muted/50 rounded-xl overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              {currentImage ? (
                <Image
                  src={currentImage}
                  alt={`${product.name} - Image ${selectedImageIndex + 1}`}
                  fill
                  className="object-cover"
                  onClick={() => setIsImageZoomOpen(true)}
                  style={{ cursor: "zoom-in" }}
                  priority
                />
              ) : (
                <Package className="w-24 h-24 text-muted-foreground/30" />
              )}
            </div>

            {/* Image navigation arrows */}
            {productImages.length > 1 && (
              <>
                <button
                  onClick={() => setSelectedImageIndex((i) => (i === 0 ? productImages.length - 1 : i - 1))}
                  className="absolute left-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 hover:bg-background text-muted-foreground transition-colors"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setSelectedImageIndex((i) => (i === productImages.length - 1 ? 0 : i + 1))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/80 hover:bg-background text-muted-foreground transition-colors"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Image zoom button */}
            {currentImage && (
              <button
                onClick={() => setIsImageZoomOpen(true)}
                className="absolute bottom-2 right-2 p-2 rounded-full bg-background/80 hover:bg-background text-muted-foreground transition-colors"
                aria-label="Zoom image"
              >
                <ExternalLink className="w-4 h-4" />
              </button>
            )}

            {/* Stock badge overlay */}
            <div className="absolute top-3 left-3 flex flex-col gap-1">
              {product.isFeatured && (
                <Badge variant="secondary" className="gap-1">
                  <Star className="w-3 h-3" />
                  Featured
                </Badge>
              )}
              {!isInStock && (
                <Badge variant="destructive" className="gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Out of Stock
                </Badge>
              )}
              {isLowStock && isInStock && (
                <Badge variant="warning" className="gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Limited Stock
                </Badge>
              )}
            </div>
          </div>

          {/* Thumbnail strip */}
          {productImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide" role="list" aria-label="Product images">
              {productImages.map((img, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={cn(
                    "relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all",
                    index === selectedImageIndex
                      ? "border-primary"
                      : "border-transparent hover:border-border"
                  )}
                  aria-label={`View image ${index + 1}`}
                  aria-current={index === selectedImageIndex ? "true" : "false"}
                  role="listitem"
                >
                  <Image
                    src={img}
                    alt={`${product.name} - Thumbnail ${index + 1}`}
                    fill
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Trust badges */}
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground px-3 py-2 rounded-lg bg-muted/50">
              <Shield className="w-4 h-4 text-green-600" />
              <span>Quality Guaranteed</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground px-3 py-2 rounded-lg bg-muted/50">
              <Truck className="w-4 h-4 text-primary" />
              <span>Fast Delivery</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground px-3 py-2 rounded-lg bg-muted/50">
              <RotateCcw className="w-4 h-4 text-amber-600" />
              <span>Easy Returns</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground px-3 py-2 rounded-lg bg-muted/50">
              <CreditCard className="w-4 h-4 text-blue-600" />
              <span>Secure Payment</span>
            </div>
          </div>
        </div>

        {/* Right Column - Product Details & Purchase */}
        <div className="space-y-6">
          {/* Price & Stock Status */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-muted/30 rounded-xl">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-foreground">
                {formatCurrency(selectedVariation?.price || product.basePrice)}
              </span>
              <span className="text-muted-foreground">/ {product.unitName || "unit"}</span>
            </div>

            {selectedVariation && selectedVariation.price !== product.basePrice && (
              <span className="text-lg text-muted-foreground line-through">
                {formatCurrency(product.basePrice)}
              </span>
            )}

            <div className="flex items-center gap-3">
              <Badge
                variant={isInStock ? (isLowStock ? "warning" : "success") : "destructive"}
                className="text-base px-3 py-1.5 capitalize gap-1"
              >
                {isInStock ? (isLowStock ? (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    Limited Stock ({availableStock} left)
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    In Stock ({availableStock} available)
                  </>
                )) : (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    Out of Stock
                  </>
                )}
              </Badge>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Description</h3>
              <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
            </div>
          )}

          {/* Variation Selector */}
          {variations.length > 1 && (
            <div className="space-y-3 p-4 border border-border rounded-xl bg-background">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Tag className="w-5 h-5" />
                Select Variation
              </h3>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product variations">
                {variations.map((variation) => {
                  const varAvailable = variation.stock - variation.reservedStock;
                  const varInStock = varAvailable > 0;
                  const varLowStock = varAvailable > 0 && varAvailable <= (product.lowStockThreshold || 10);
                  const isSelected = selectedVariationId === variation.id || (!selectedVariationId && variation.isDefault);

                  return (
                    <button
                      key={variation.id}
                      onClick={() => setSelectedVariationId(variation.id)}
                      disabled={!varInStock}
                      className={cn(
                        "flex items-center gap-2 px-4 py-3 rounded-lg border-2 transition-all min-w-[140px]",
                        isSelected
                          ? "border-primary bg-primary/5 text-primary"
                          : varInStock
                            ? "border-border hover:border-primary/50 hover:bg-muted/50"
                            : "border-destructive/20 bg-destructive/5 text-destructive/50 cursor-not-allowed"
                      )}
                      role="radio"
                      aria-checked={isSelected}
                      aria-disabled={!varInStock}
                    >
                      <div className="flex-1 text-left">
                        <p className="font-medium">{variation.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(variation.price)} / {product.unitName || "unit"}
                        </p>
                        {!varInStock && (
                          <span className="text-xs text-destructive">Out of Stock</span>
                        )}
                        {varLowStock && varInStock && (
                          <span className="text-xs text-amber-600">Only {varAvailable} left</span>
                        )}
                      </div>
                      {isSelected && <Check className="w-5 h-5 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity Selector & Add to Cart */}
          <div className="space-y-4 p-4 border border-border rounded-xl bg-background">
            <div className="flex items-center gap-4">
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 p-0"
                  onClick={decrementQuantity}
                  disabled={quantity <= 1 || !isInStock}
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-5 h-5" />
                </Button>
                <Input
                  type="number"
                  value={quantity}
                  onChange={(e) => {
                    const val = parseInt(e.target.value) || 1;
                    setQuantity(Math.max(1, val));
                  }}
                  className="w-20 text-center border-0 bg-transparent focus:ring-0 p-0 h-12"
                  min={1}
                  max={availableStock || 999}
                  disabled={!isInStock}
                  aria-label="Quantity"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-12 w-12 p-0"
                  onClick={incrementQuantity}
                  disabled={!isInStock || (availableStock > 0 && quantity >= availableStock)}
                  aria-label="Increase quantity"
                >
                  <Plus className="w-5 h-5" />
                </Button>
              </div>

              <div className="flex-1 flex items-center gap-2">
                <Button
                  className="flex-1 gap-2 text-lg py-3"
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={!isInStock}
                >
                  <ShoppingCart className="w-5 h-5" />
                  Add to Cart
                </Button>
                <Button
                  variant={isInWishlist(product.id) ? "default" : "outline"}
                  size="lg"
                  className="h-12 w-12"
                  onClick={handleWishlistToggle}
                  aria-label={isInWishlist(product.id) ? "Remove from wishlist" : "Add to wishlist"}
                >
                  <Heart className="w-5 h-5" fill={isInWishlist(product.id) ? "currentColor" : "none"} />
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  className="h-12 w-12"
                  onClick={handleShare}
                  aria-label="Share product"
                >
                  <Share2 className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Stock info */}
            {isInStock && (
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Info className="w-4 h-4" />
                {availableStock} {availableStock === 1 ? "item" : "items"} available for immediate delivery
              </p>
            )}
            {!isInStock && (
              <p className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="w-4 h-4" />
                This variation is currently out of stock. Please select another variation or check back later.
              </p>
            )}
          </div>

          {/* Quick Info Tabs */}
          <Tabs defaultValue="specs" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="specs">
                <Info className="w-4 h-4 mr-2" />
                Specifications
              </TabsTrigger>
              <TabsTrigger value="delivery">
                <Truck className="w-4 h-4 mr-2" />
                Delivery Info
              </TabsTrigger>
              <TabsTrigger value="reviews">
                <MessageSquare className="w-4 h-4 mr-2" />
                Reviews
              </TabsTrigger>
            </TabsList>

            <TabsContent value="specs" className="space-y-4 pt-4">
              <dl className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <dt className="text-sm text-muted-foreground">SKU</dt>
                  <dd className="text-sm font-mono text-foreground">{product.sku}</dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <dt className="text-sm text-muted-foreground">Category</dt>
                  <dd className="text-sm text-foreground">{categoryName}</dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <dt className="text-sm text-muted-foreground">Unit</dt>
                  <dd className="text-sm text-foreground">{product.unitName || "unit"}</dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <dt className="text-sm text-muted-foreground">Base Price</dt>
                  <dd className="text-sm text-foreground">{formatCurrency(product.basePrice)}</dd>
                </div>
                {selectedVariation && selectedVariation.price !== product.basePrice && (
                  <div className="grid grid-cols-2 gap-3">
                    <dt className="text-sm text-muted-foreground">Variation Price</dt>
                    <dd className="text-sm font-medium text-foreground">{formatCurrency(selectedVariation.price)}</dd>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <dt className="text-sm text-muted-foreground">Stock Status</dt>
                  <dd className="text-sm text-foreground">
                    <Badge
                      variant={isInStock ? (isLowStock ? "warning" : "success") : "destructive"}
                      className="capitalize"
                    >
                      {isInStock ? (isLowStock ? `Limited (${availableStock} left)` : `In Stock (${availableStock})`) : "Out of Stock"}
                    </Badge>
                  </dd>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <dt className="text-sm text-muted-foreground">Low Stock Threshold</dt>
                  <dd className="text-sm text-foreground">{product.lowStockThreshold}</dd>
                </div>
                {product.tags.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    <dt className="text-sm text-muted-foreground">Tags</dt>
                    <dd className="text-sm text-foreground">
                      <div className="flex flex-wrap gap-1">
                        {product.tags.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </dd>
                  </div>
                )}
              </dl>
            </TabsContent>

            <TabsContent value="delivery" className="space-y-4 pt-4">
              <div className="space-y-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    Delivery Options
                  </h4>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Standard Delivery</span>
                      <span className="font-medium">3-5 business days</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Express Delivery</span>
                      <span className="font-medium">1-2 business days</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Store Pickup</span>
                      <span className="font-medium text-primary">Same day (during business hours)</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-success/5 border border-success/20 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2 text-success">
                    <Shield className="w-4 h-4" />
                    Free Delivery Threshold
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Orders over ₱5,000 qualify for free standard delivery. Delivery fees apply for orders below this amount.
                  </p>
                </div>

                <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
                  <h4 className="font-medium mb-2 flex items-center gap-2 text-primary">
                    <Info className="w-4 h-4" />
                    Delivery Areas
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    We deliver within Metro Manila and select provinces. Enter your address at checkout to check availability and exact delivery fees.
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="space-y-4 pt-4">
              <div className="text-center py-8">
                <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <h4 className="font-medium mb-2">No Reviews Yet</h4>
                <p className="text-sm text-muted-foreground mb-4">Be the first to review this product!</p>
                <Button variant="outline" size="sm">
                  Write a Review
                </Button>
              </div>
              <SimulatedBadge feature="Product Reviews" description="Review system is simulated for prototype." size="sm" inline={false} />
            </TabsContent>
          </Tabs>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Package className="w-5 h-5" />
                You May Also Like
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedProducts.map((relatedProduct) => {
                  const defaultVar = relatedProduct.variations.find((v) => v.isDefault) || relatedProduct.variations[0];
                  const relatedAvailable = defaultVar ? defaultVar.stock - defaultVar.reservedStock : 0;
                  const relatedInStock = relatedAvailable > 0;

                  return (
                    <Link
                      key={relatedProduct.id}
                      href={`/shop/products/p/${relatedProduct.id}`}
                      className="group flex items-center gap-4 p-4 border border-border rounded-xl hover:border-primary/50 hover:bg-muted/30 transition-all"
                    >
                      <div className="w-20 h-20 flex-shrink-0 bg-muted/50 rounded-lg overflow-hidden relative">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="w-8 h-8 text-muted-foreground/30" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium line-clamp-1 group-hover:text-primary transition-colors">
                          {relatedProduct.name}
                        </h4>
                        <p className="text-sm text-muted-foreground line-clamp-1">{relatedProduct.description}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-lg font-bold">{formatCurrency(defaultVar?.price || relatedProduct.basePrice)}</span>
                          <span className="text-sm text-muted-foreground">/ {relatedProduct.unitName || "unit"}</span>
                        </div>
                      </div>
                      <Badge
                        variant={relatedInStock ? "success" : "destructive"}
                        className="text-xs capitalize whitespace-nowrap flex-shrink-0"
                      >
                        {relatedInStock ? "In Stock" : "Out of Stock"}
                      </Badge>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Image Zoom Modal */}
      {isImageZoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
          onClick={() => setIsImageZoomOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Image zoom"
        >
          <button
            onClick={() => setIsImageZoomOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close zoom"
          >
            <X className="w-6 h-6" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedImageIndex((i) => (i === 0 ? productImages.length - 1 : i - 1));
            }}
            className="absolute left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Previous image"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedImageIndex((i) => (i === productImages.length - 1 ? 0 : i + 1));
            }}
            className="absolute right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Next image"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
          <Image
            src={currentImage}
            alt={`${product.name} - Zoomed view`}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
          {productImages.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {productImages.map((_, index) => (
                <button
                  key={index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedImageIndex(index);
                  }}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all",
                    index === selectedImageIndex
                      ? "bg-white w-6"
                      : "bg-white/50 hover:bg-white"
                  )}
                  aria-label={`View image ${index + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}