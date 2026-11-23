"use client";

import Link from "next/link";
import NextImage from "next/image";
import { useState, useEffect } from "react";
import { MapPin, Phone, Mail, Truck, Shield, Clock, ArrowUp, Share2, Image as LucideImage, MessageSquare } from "lucide-react";
import { LanguageToggle } from "@/components/shared/language-toggle";

export function CustomerFooter() {
  const [currentYear, setCurrentYear] = useState(2024);
  const [mounted, setMounted] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect -- Intentional: initialize client-only state on mount */
  useEffect(() => {
    setMounted(true);
    setCurrentYear(new Date().getFullYear());
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const footerLinks = {
    company: [
      { title: "About Us", href: "/shop/about" },
      { title: "Careers", href: "/shop/careers" },
      { title: "Press", href: "/shop/press" },
      { title: "Blog", href: "/shop/blog" },
    ],
    support: [
      { title: "Help Center", href: "/shop/help" },
      { title: "Contact Us", href: "/shop/contact" },
      { title: "Shipping Info", href: "/shop/shipping" },
      { title: "Returns Policy", href: "/shop/returns" },
      { title: "FAQs", href: "/shop/faq" },
    ],
    legal: [
      { title: "Privacy Policy", href: "/shop/privacy" },
      { title: "Terms of Service", href: "/shop/terms" },
      { title: "Cookie Policy", href: "/shop/cookies" },
      { title: "Accessibility", href: "/shop/accessibility" },
    ],
    account: [
      { title: "My Account", href: "/shop/account" },
      { title: "Order History", href: "/shop/account/orders" },
      { title: "Wishlist", href: "/shop/account/wishlist" },
      { title: "Addresses", href: "/shop/account/addresses" },
    ],
  };

  const socialLinks = [
    { name: "Facebook", href: "https://facebook.com", icon: Share2 },
    { name: "Twitter", href: "https://twitter.com", icon: MessageSquare },
    { name: "Instagram", href: "https://instagram.com", icon: LucideImage },
  ];

  const contactInfo = [
    { icon: MapPin, text: "123 Epifanio delos Santos Ave, Quezon City, Metro Manila" },
    { icon: Phone, text: "+63 2 8123 4567" },
    { icon: Mail, text: "info@rcs.com.ph" },
  ];

  const trustBadges = [
    { icon: Shield, text: "Secure Payment" },
    { icon: Truck, text: "Free Delivery ₱5K+" },
    { icon: Clock, text: "7-Day Returns" },
  ];

  return (
    <footer className="bg-muted/30 border-t border-border" role="contentinfo">
      {/* Main footer content */}
      <div className="max-w-7xl mx-auto px-4 py-12 lg:px-6 lg:py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/shop" className="flex items-center gap-2 mb-4" aria-label="RCS Home">
              <NextImage
                src="/images/Logo.png"
                alt="Rolando Construction Supply"
                width={180}
                height={40}
                className="h-10 w-auto max-w-[180px] object-contain"
              />
            </Link>
            <p className="text-sm text-muted-foreground mb-4">
              Your trusted construction supply partner since 2020. Quality materials, fair prices, reliable delivery.
            </p>
            <div className="flex items-center gap-4">
              {socialLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={social.name}
                >
                  <social.icon className="w-5 h-5" />
                </a>
              ))}
            </div>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-foreground mb-4">Company</h3>
            <ul className="space-y-2" role="list">
              {footerLinks.company.map((link) => (
                <li key={link.title}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-foreground mb-4">Support</h3>
            <ul className="space-y-2" role="list">
              {footerLinks.support.map((link) => (
                <li key={link.title}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-foreground mb-4">Legal</h3>
            <ul className="space-y-2" role="list">
              {footerLinks.legal.map((link) => (
                <li key={link.title}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="font-semibold text-sm uppercase tracking-wider text-foreground mb-4">My Account</h3>
            <ul className="space-y-2" role="list">
              {footerLinks.account.map((link) => (
                <li key={link.title}>
                  <Link href={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Trust badges */}
        <div className="mt-12 pt-8 border-t border-border">
          <div className="flex flex-wrap items-center justify-center gap-8">
            {trustBadges.map((badge) => (
              <div key={badge.text} className="flex items-center gap-2 text-sm text-muted-foreground">
                <badge.icon className="w-4 h-4 text-primary" />
                <span>{badge.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Contact info */}
        <div className="mt-8 pt-8 border-t border-border">
          <div className="flex flex-col md:flex-row items-center justify-center gap-6 text-sm text-muted-foreground">
            {contactInfo.map((contact) => (
              <div key={contact.text} className="flex items-center gap-2">
                <contact.icon className="w-4 h-4" />
                <span>{contact.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="bg-muted/50 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 py-4 lg:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground text-center md:text-left">
              © {mounted ? currentYear : 2024} Rolando Construction Supply. All rights reserved.
            </p>
            <p className="text-sm text-muted-foreground text-center md:text-left">
              Prototype — Not for production use
            </p>
            <LanguageToggle />
            <button
              className="fixed bottom-6 right-6 lg:static p-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-lg"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              aria-label="Scroll to top"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}