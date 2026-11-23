"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SimulatedBadge } from "@/components/ui/simulated-badge";
import { Truck, Shield, Clock, Star, Package, ShoppingCart, ArrowRight, Building2, Home } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const featuredProducts = [
  { id: "prod-1", name: "Portland Cement Type 1", price: 280, unit: "bag", image: null, category: "cement", inStock: true },
  { id: "prod-3", name: "CHB 4\"", price: 18, unit: "piece", image: null, category: "blocks", inStock: true },
  { id: "prod-5", name: "Marine Plywood 3/4\"", price: 1250, unit: "sheet", image: null, category: "plywood", inStock: true },
  { id: "prod-7", name: "PVC Pipe 2\"", price: 180, unit: "piece", image: null, category: "pipes", inStock: true },
];

const categories = [
  { id: "cement", name: "Cement", icon: Package, count: 5 },
  { id: "steel", name: "Steel & Rebar", icon: Building2, count: 8 },
  { id: "blocks", name: "Concrete Blocks", icon: Package, count: 6 },
  { id: "lumber", name: "Lumber", icon: Home, count: 4 },
  { id: "roofing-sheets", name: "Roofing", icon: Home, count: 7 },
  { id: "pipes", name: "Plumbing", icon: Building2, count: 12 },
  { id: "wires", name: "Electrical", icon: Shield, count: 10 },
  { id: "paints", name: "Paints", icon: Package, count: 8 },
];

const trustFeatures = [
  { icon: Shield, title: "Quality Assured", description: "All products meet Philippine standards" },
  { icon: Truck, title: "Free Delivery", description: "On orders ₱5,000+ within 10km" },
  { icon: Clock, title: "Easy Returns", description: "7-day return policy on all items" },
  { icon: Star, title: "Expert Support", description: "Technical advice from our team" },
];

export default function ShopHome() {
  return (
    <div className="flex-1">
      {/* Hero Section */}
      <section className="relative bg-primary text-primary-foreground py-16 lg:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-primary opacity-20" />
        <div className="max-w-7xl mx-auto px-4 lg:px-6 relative z-10">
          <div className="max-w-2xl">
            <Badge variant="secondary" className="mb-4 text-lg px-4 py-2">
              <SimulatedBadge label="Prototype Website" className="mr-2" />
              Demo Mode - No Real Orders
            </Badge>
            <h1 className="text-4xl lg:text-5xl font-bold leading-tight mb-6">
              Quality Construction Supplies Delivered
            </h1>
            <p className="text-lg lg:text-xl mb-8 opacity-90">
              Rolando Construction Supply - Your trusted partner for building materials, hardware, and construction essentials in Metro Manila.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button size="lg" asChild className="bg-primary-foreground text-primary hover:bg-primary-foreground/90">
                <Link href="/shop/products">
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Shop Now
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="bg-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/50 hover:text-primary-foreground border-primary-foreground/50" asChild>
                <Link href="/shop/products">
                  Browse Categories
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Features */}
      <section className="py-12 bg-background">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {trustFeatures.map((feature) => (
              <div key={feature.title} className="text-center p-6">
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-4 text-primary">
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold">Shop by Category</h2>
              <p className="text-muted-foreground">Find what you need for your project</p>
            </div>
            <Button variant="ghost" asChild>
              <Link href="/shop/products">View All Categories <ArrowRight className="w-4 h-4 ml-1" /></Link>
            </Button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/shop/products?category=${category.id}`}
                className="group p-6 rounded-xl bg-background border border-border hover:border-primary/50 hover:shadow-lg transition-all text-center"
              >
                <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3 group-hover:bg-primary/20 transition-colors">
                  <category.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-medium mb-1">{category.name}</h3>
                <p className="text-sm text-muted-foreground">{category.count} products</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-12 bg-background">
        <div className="max-w-7xl mx-auto px-4 lg:px-6">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl font-bold">Featured Products</h2>
              <p className="text-muted-foreground">Popular items this week</p>
            </div>
            <Button variant="ghost" asChild>
              <Link href="/shop/products">View All Products <ArrowRight className="w-4 h-4 ml-1" /></Link>
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <Card key={product.id} className="h-full hover:shadow-lg transition-shadow">
                <div className="aspect-square bg-muted/50 relative overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Package className="w-16 h-16 text-muted-foreground/30" />
                  </div>
                  {!product.inStock && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <Badge variant="destructive" className="text-lg px-4 py-2">Out of Stock</Badge>
                    </div>
                  )}
                </div>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="text-xs">{product.category}</Badge>
                  </div>
                  <h3 className="font-medium mb-1 line-clamp-1">{product.name}</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xl font-bold text-foreground">{formatCurrency(product.price)}</p>
                      <p className="text-sm text-muted-foreground">per {product.unit}</p>
                    </div>
                    <Button size="sm" disabled={!product.inStock} variant={product.inStock ? "default" : "outline"}>
                      <ShoppingCart className="w-4 h-4 mr-1" />
                      Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Your Project?</h2>
          <p className="text-lg mb-8 opacity-90 max-w-2xl mx-auto">
            Browse our complete catalog of construction materials. Create an account to track orders, save favorites, and get exclusive pricing.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild className="bg-primary-foreground text-primary hover:bg-primary-foreground/90">
              <Link href="/shop/products">Start Shopping</Link>
            </Button>
            <Button size="lg" variant="outline" className="bg-primary-foreground/20 text-primary-foreground hover:bg-primary-foreground/50 hover:text-primary-foreground border-primary-foreground/50" asChild>
              <Link href="/shop/account/register">Create Free Account</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}