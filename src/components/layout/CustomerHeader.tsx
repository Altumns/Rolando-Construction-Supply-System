"use client";

import Link from "next/link";
import NextImage from "next/image";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/lib/store/useAuthStore";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ShoppingCart, User, LogOut, Menu, X, Truck, Clock, MapPin } from "lucide-react";
import { useState, useRef, useEffect, Suspense } from "react";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Badge } from "@/components/ui/badge";

const navigation = [
  { title: "Home", href: "/shop" },
  { title: "Products", href: "/shop/products" },
  { title: "Track Order", href: "/shop/tracking" },
];

function CustomerHeaderContent() {
  const pathname = usePathname();
  const { currentUser, logout, isAuthenticated } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Load cart count from localStorage
  useEffect(() => {
    const updateCartCount = () => {
      if (typeof window !== "undefined") {
        const cart = localStorage.getItem("rcs-cart");
        if (cart) {
          try {
            const items = JSON.parse(cart) as Array<{ quantity: number }>;
            setCartCount(items.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0));
          } catch {
            setCartCount(0);
          }
        } else {
          setCartCount(0);
        }
      }
    };
    updateCartCount();
    window.addEventListener("storage", updateCartCount);
    return () => window.removeEventListener("storage", updateCartCount);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isActive = (href: string) => pathname === href || (href !== "/shop" && pathname.startsWith(href + "/"));

  return (
    <header
      className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border"
      role="banner"
    >
      {/* Top bar - announcements, business hours */}
      <div className="hidden md:flex items-center justify-between px-6 py-1.5 text-xs text-muted-foreground bg-muted/50 border-b border-border">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            <span>Rolando Construction Supply, Quezon City</span>
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>Mon-Sat: 7:00 AM - 6:00 PM | Sun: Closed</span>
          </span>
          <span className="flex items-center gap-1">
            <Truck className="w-3 h-3" />
            <span>Free delivery within 10km for orders ₱5,000+</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <ThemeToggle size="icon" showLabel={false} />
        </div>
      </div>

      {/* Main header */}
      <div className="flex items-center justify-between px-4 py-3 lg:px-6">
        {/* Left: Logo & Desktop Navigation */}
        <div className="flex items-center gap-6 lg:gap-8">
          <Link href="/shop" className="flex items-center gap-2" aria-label="RCS Home">
            <NextImage
              src="/images/Logo.png"
              alt="Rolando Construction Supply"
              width={180}
              height={40}
              className="h-10 w-auto max-w-[180px] object-contain"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-primary hover:bg-primary/10"
                )}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.title}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right: Search, Cart, Language, User Menu */}
        <div className="flex items-center gap-3">
          {/* Search (Desktop) */}
          <div className="hidden lg:block relative">
            <form action="/shop/products" className="relative">
              <label htmlFor="header-search" className="sr-only">Search products</label>
              <input
                id="header-search"
                type="search"
                name="q"
                placeholder="Search products..."
                className="w-64 pl-10 pr-4 py-2 bg-muted border border-input rounded-md text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent"
              />
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </form>
          </div>

          {/* Cart */}
          <Link href="/shop/cart" className="relative p-2 rounded-lg hover:bg-primary/10 hover:text-primary transition-colors" aria-label={cartCount > 0 ? `Cart with ${cartCount} items` : "Empty cart"}>
            <ShoppingCart className="w-5 h-5 text-foreground" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs font-medium rounded-full flex items-center justify-center">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </Link>

          {/* Language Toggle (Mobile) */}
          <LanguageToggle className="lg:hidden" />

          {/* Mobile Menu Button */}
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-accent transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* User Menu / Auth */}
          <div className="relative" ref={userMenuRef}>
            {isAuthenticated && currentUser ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-accent transition-colors"
                    aria-label="User menu"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-xs">
                        {currentUser.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:block text-sm font-medium">{currentUser.name.split(" ")[0]}</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-2 border-b border-border">
                    <p className="font-medium text-sm">{currentUser.name}</p>
                    <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                    <Badge variant="outline" className="mt-1 capitalize">
                      Customer
                    </Badge>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link href="/shop/account/profile" className="flex items-center gap-2 w-full px-2 py-1.5 text-sm">
                      <User className="w-4 h-4" />
                      My Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/shop/account/orders" className="flex items-center gap-2 w-full px-2 py-1.5 text-sm">
                      <ShoppingCart className="w-4 h-4" />
                      My Orders
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/shop/account/addresses" className="flex items-center gap-2 w-full px-2 py-1.5 text-sm">
                      <MapPin className="w-4 h-4" />
                      Addresses
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => logout()}
                    className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-destructive"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/shop/account/login">Sign in</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/shop/account/register">Create Account</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      {mobileMenuOpen && (
        <aside
          className="lg:hidden fixed top-0 right-0 bottom-0 z-50 w-72 bg-background border-l border-border shadow-xl"
          ref={mobileMenuRef}
          role="navigation"
          aria-label="Mobile menu"
        >
          <div className="p-4 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold">Menu</h2>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-lg hover:bg-accent"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="p-4 space-y-2" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className={cn(
                  "block px-4 py-3 rounded-lg text-base font-medium transition-colors",
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-foreground hover:bg-accent"
                )}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.title}
              </Link>
            ))}
            <hr className="my-4 border-border" />
            {isAuthenticated && currentUser ? (
              <div className="space-y-2">
                <Link
                  href="/shop/account/profile"
                  className="block px-4 py-3 rounded-lg text-base font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My Profile
                </Link>
                <Link
                  href="/shop/account/orders"
                  className="block px-4 py-3 rounded-lg text-base font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  My Orders
                </Link>
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-destructive hover:bg-destructive/10 transition-colors"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/shop/account/login"
                  className="block px-4 py-3 rounded-lg text-base font-medium hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign in
                </Link>
                <Link
                  href="/shop/account/register"
                  className="block px-4 py-3 rounded-lg text-base font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Create Account
                </Link>
              </div>
            )}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border">
            <div className="flex items-center justify-between">
              <LanguageToggle />
              <ThemeToggle size="default" showLabel />
            </div>
          </div>
        </aside>
      )}
    </header>
  );
}

export function CustomerHeader() {
  return (
    <Suspense fallback={<header className="sticky top-0 z-50 bg-background/95 backdrop-blur-sm border-b border-border"><div className="h-16 lg:h-20 animate-pulse bg-muted/50" /></header>}>
      <CustomerHeaderContent />
    </Suspense>
  );
}