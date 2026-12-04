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
import { ShoppingCart, User, LogOut, Menu, X, Truck, Clock, MapPin, Search } from "lucide-react";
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
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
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

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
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
    <header className="sticky top-0 z-50" role="banner">
      {/* Top bar - full width, solid background, content aligned to same container as main navbar */}
      <div className="w-full border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 transition-colors duration-300">
        <div className="mx-auto max-w-7xl px-4 md:px-5 lg:px-6">
          <div className="flex items-center justify-between gap-4 py-2 text-xs flex-wrap">
            <div className="flex items-center gap-6 flex-wrap flex-1 min-w-0">
              <span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                <MapPin className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                <span>Rolando Construction Supply, Quezon City</span>
              </span>
              <span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap hidden sm:inline-flex">
                <Clock className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                <span>Mon-Sat: 7:00 AM - 6:00 PM | Sun: Closed</span>
              </span>
              <span className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300 whitespace-nowrap hidden md:inline-flex">
                <Truck className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
                <span>Free delivery within 10km for orders ₱5,000+</span>
              </span>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <LanguageToggle />
              <ThemeToggle size="icon" showLabel={false} />
            </div>
          </div>
        </div>
      </div>

      {/* Main header - 3 columns: Left (Logo), Center (Nav), Right (Search, Cart, Auth) */}
      <div className="w-full bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800 transition-colors duration-300">
        <div className="mx-auto max-w-7xl px-4 py-3 lg:px-6">
          <div className="grid grid-cols-[1fr_auto_1fr] gap-4 items-center">
            {/* Left column: Logo + Mobile Menu Button */}
            <div className="flex items-center justify-start gap-3">
              {/* Logo - always visible */}
              <Link href="/shop" className="flex items-center gap-2" aria-label="RCS Home">
                <NextImage
                  src="/images/Logo.png"
                  alt="Rolando Construction Supply"
                  width={40}
                  height={40}
                  className="h-10 w-auto object-contain"
                />
                <span className="hidden sm:block font-bold text-xl text-gray-900 dark:text-white">RCS</span>
              </Link>

              {/* Mobile menu button (hamburger) - only on mobile */}
              <button
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 transition-colors"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-menu"
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>

            {/* Center column: Navigation (Desktop) - truly centered */}
            <nav className="hidden lg:flex items-center gap-1 justify-center" aria-label="Main navigation">
              {navigation.map((item) => (
                <Link
                  key={item.title}
                  href={item.href}
                  className={cn(
                    "px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                    isActive(item.href)
                      ? "bg-primary/10 text-primary"
                      : "text-gray-700 dark:text-gray-300 hover:text-primary hover:bg-primary/5"
                  )}
                  aria-current={isActive(item.href) ? "page" : undefined}
                >
                  {item.title}
                </Link>
              ))}
            </nav>

            {/* Right column: Search, Cart, Auth - right aligned */}
            <div className="flex items-center gap-2 justify-end">
              {/* Search (Desktop) */}
              <div className="hidden lg:block relative">
                <button
                  onClick={() => setSearchOpen(true)}
                  className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center transition-colors text-gray-700 dark:text-gray-300"
                  aria-label="Search products"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>

              {/* Cart */}
              <Link
                href="/shop/cart"
                className="relative w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center transition-all duration-200 group"
                aria-label={cartCount > 0 ? `Cart with ${cartCount} items` : "Empty cart"}
              >
                <ShoppingCart className="w-5 h-5 text-gray-700 dark:text-gray-300" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs font-medium rounded-full flex items-center justify-center animate-bounce-in">
                    {cartCount > 9 ? "9+" : cartCount}
                  </span>
                )}
                {/* Tooltip */}
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 text-xs bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
                  {cartCount > 0 ? `${cartCount} item${cartCount > 1 ? "s" : ""} in cart` : "Cart is empty"}
                </span>
              </Link>

              {/* User Menu / Auth */}
              <div className="flex items-center gap-2" ref={userMenuRef}>
                {isAuthenticated && currentUser ? (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                        aria-label="User menu"
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="text-xs bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary">
                            {currentUser.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="hidden sm:block text-sm font-medium text-gray-900 dark:text-white">{currentUser.name.split(" ")[0]}</span>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60 border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 shadow-xl">
                      <div className="px-3 py-3 border-b border-gray-200 dark:border-gray-800">
                        <p className="font-medium text-sm text-gray-900 dark:text-white">{currentUser.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{currentUser.email}</p>
                        <Badge variant="secondary" className="mt-2 capitalize px-2 py-1 text-xs">
                          {currentUser.role}
                        </Badge>
                      </div>
                      <DropdownMenuItem asChild>
                        <Link href="/shop/account/profile" className="flex items-center gap-2 w-full px-2 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
                          <User className="w-4 h-4" />
                          My Profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/shop/account/orders" className="flex items-center gap-2 w-full px-2 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
                          <ShoppingCart className="w-4 h-4" />
                          My Orders
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/shop/account/addresses" className="flex items-center gap-2 w-full px-2 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800">
                          <MapPin className="w-4 h-4" />
                          Addresses
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="my-1 border-gray-200 dark:border-gray-800" />
                      <DropdownMenuItem
                        onClick={() => logout()}
                        className="flex items-center gap-2 w-full px-2 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" asChild>
                      <Link href="/shop/account/login" className="text-gray-900 dark:text-white hover:text-primary dark:hover:text-primary font-medium">Sign in</Link>
                    </Button>
                    <Button size="sm" className="px-4" asChild>
                      <Link href="/shop/account/register">Create Account</Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm lg:hidden animate-fade-in">
          <div className="absolute top-20 left-4 right-4">
            <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-200 dark:border-gray-800 p-4 animate-slide-up">
              <form action="/shop/products" className="relative">
                <label htmlFor="mobile-search" className="sr-only">Search products</label>
                <input
                  id="mobile-search"
                  type="search"
                  name="q"
                  autoFocus
                  placeholder="Search products..."
                  className="w-full pl-10 pr-4 py-3 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-base text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              </form>
              <button
                onClick={() => setSearchOpen(false)}
                className="absolute top-3 right-3 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"
                aria-label="Close search"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer - Centered */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm animate-fade-in"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      {mobileMenuOpen && (
        <aside
          id="mobile-menu"
          className="lg:hidden fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-xl animate-scale-in"
          ref={mobileMenuRef}
          role="navigation"
          aria-label="Mobile menu"
        >
          <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900 dark:text-white">Menu</h2>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="p-4 space-y-1" aria-label="Mobile navigation">
            {navigation.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className={cn(
                  "block px-4 py-3 rounded-lg text-base font-medium transition-all duration-200",
                  isActive(item.href)
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                )}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {item.title}
              </Link>
            ))}
            <hr className="my-4 border-gray-200 dark:border-gray-800" />
            {isAuthenticated && currentUser ? (
              <div className="space-y-1">
                <Link
                  href="/shop/account/profile"
                  className="block px-4 py-3 rounded-lg text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <User className="w-5 h-5 inline mr-2" />
                  My Profile
                </Link>
                <Link
                  href="/shop/account/orders"
                  className="block px-4 py-3 rounded-lg text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <ShoppingCart className="w-5 h-5 inline mr-2" />
                  My Orders
                </Link>
                <button
                  onClick={() => { logout(); setMobileMenuOpen(false); }}
                  className="w-full text-left px-4 py-3 rounded-lg text-base font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors flex items-center gap-2"
                >
                  <LogOut className="w-5 h-5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/shop/account/login"
                  className="block px-4 py-3 rounded-lg text-base font-medium text-gray-700 dark:text-gray-300 hover:bg-primary/10 hover:text-primary transition-colors"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Sign in
                </Link>
                <Link
                  href="/shop/account/register"
                  className="block px-4 py-3 rounded-lg text-base font-medium bg-primary text-white hover:bg-primary-hover transition-colors text-center"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Create Account
                </Link>
              </div>
            )}
          </nav>
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-800">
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
    <Suspense fallback={<header className="sticky top-0 z-50 h-16 lg:h-20 w-full bg-white/95 dark:bg-gray-950/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-800"><div className="h-full animate-pulse bg-gray-100 dark:bg-gray-800" /></header>}>
      <CustomerHeaderContent />
    </Suspense>
  );
}