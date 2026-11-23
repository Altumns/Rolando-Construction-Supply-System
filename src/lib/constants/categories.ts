/**
 * Product categories for construction supply business
 * Based on typical construction supply inventory
 */

import { BaseEntity, UnitOfMeasurement } from "@/types/entities";

export interface Category extends BaseEntity {
  name: string;
  description?: string;
  icon?: string;
  sortOrder: number;
  parentId?: string; // For subcategories
  isActive: boolean;
  productCount?: number; // computed
}

const BASE_TIMESTAMP = "2024-01-01T00:00:00Z";

export const DEFAULT_CATEGORIES: Category[] = [
  // Building Materials
  { id: "cement", name: "Cement", description: "Portland cement, blended cement", icon: "📦", sortOrder: 1, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "aggregates", name: "Aggregates", description: "Sand, gravel, crushed stone", icon: "🪨", sortOrder: 2, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "steel", name: "Steel & Rebar", description: "Deformed bars, wire mesh, steel sheets", icon: "⛓️", sortOrder: 3, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "blocks", name: "Concrete Blocks", description: "CHB, hollow blocks, paving blocks", icon: "🧱", sortOrder: 4, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "bricks", name: "Bricks", description: "Clay bricks, fire bricks, pavers", icon: "🧱", sortOrder: 5, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Lumber & Wood
  { id: "lumber", name: "Lumber", description: "Construction lumber, plywood, form lumber", icon: "🪵", sortOrder: 10, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "plywood", name: "Plywood", description: "Marine, ordinary, form plywood", icon: "📄", sortOrder: 11, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "wood-panels", name: "Wood Panels", description: "Particle board, MDF, hardboard", icon: "📄", sortOrder: 12, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Roofing
  { id: "roofing-sheets", name: "Roofing Sheets", description: "GI sheets, pre-painted, polycarbonate", icon: "🏠", sortOrder: 20, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "roofing-accessories", name: "Roofing Accessories", description: "Ridge rolls, flashing, gutters, sealants", icon: "🔧", sortOrder: 21, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Plumbing
  { id: "pipes", name: "Pipes & Fittings", description: "PVC, PPR, GI, copper pipes & fittings", icon: "🔧", sortOrder: 30, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "valves", name: "Valves", description: "Gate, ball, check, angle valves", icon: "⚙️", sortOrder: 31, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "sanitary", name: "Sanitary Wares", description: "Toilets, lavatories, urinals, bidets", icon: "🚽", sortOrder: 32, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "faucets", name: "Faucets & Fixtures", description: "Lavatory, kitchen, shower faucets", icon: "🚰", sortOrder: 33, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "water-tanks", name: "Water Tanks", description: "Stainless, plastic, elevated tanks", icon: "🛢️", sortOrder: 34, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Electrical
  { id: "wires", name: "Wires & Cables", description: "THHN, TW, Romex, service drop", icon: "⚡", sortOrder: 40, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "conduits", name: "Conduits & Fittings", description: "PVC, EMT, IMC, flexible conduits", icon: "🔌", sortOrder: 41, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "switches", name: "Switches & Outlets", description: "Switches, outlets, plates, covers", icon: "🔘", sortOrder: 42, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "breakers", name: "Circuit Breakers", description: "Main, branch, GFCI, AFCI breakers", icon: "⚡", sortOrder: 43, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "lighting", name: "Lighting Fixtures", description: "LED bulbs, tubes, panels, downlights", icon: "💡", sortOrder: 44, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "electrical-boxes", name: "Electrical Boxes", description: "Junction, utility, octagonal boxes", icon: "📦", sortOrder: 45, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Paint & Hardware
  { id: "paints", name: "Paints", description: "Latex, enamel, epoxy, primer, thinner", icon: "🎨", sortOrder: 50, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "paint-tools", name: "Paint Tools", description: "Brushes, rollers, trays, sprayers", icon: "🖌️", sortOrder: 51, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "hardware", name: "General Hardware", description: "Nails, screws, bolts, hinges, locks", icon: "🔩", sortOrder: 52, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "tools", name: "Tools", description: "Hand tools, power tools, measuring tools", icon: "🛠️", sortOrder: 53, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "safety", name: "Safety Equipment", description: "Hard hats, gloves, boots, vests, goggles", icon: "🦺", sortOrder: 54, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Adhesives & Sealants
  { id: "adhesives", name: "Adhesives", description: "Construction adhesive, epoxy, contact cement", icon: "🧴", sortOrder: 60, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "sealants", name: "Sealants", description: "Silicone, polyurethane, butyl sealants", icon: "🧴", sortOrder: 61, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "waterproofing", name: "Waterproofing", description: "Membranes, coatings, cementitious", icon: "🌊", sortOrder: 62, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },

  // Others
  { id: "insulation", name: "Insulation", description: "Fiberglass, foam, reflective insulation", icon: "🧣", sortOrder: 70, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "drywall", name: "Drywall & Ceiling", description: "Gypsum board, metal furring, ceiling tiles", icon: "📐", sortOrder: 71, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "tiles", name: "Tiles", description: "Ceramic, porcelain, granite, vinyl tiles", icon: "🟦", sortOrder: 72, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
  { id: "adhesives-mortar", name: "Tile Adhesive & Grout", description: "Thin-set, mastic, epoxy grout", icon: "🧱", sortOrder: 73, isActive: true, createdAt: BASE_TIMESTAMP, updatedAt: BASE_TIMESTAMP },
];

export const CATEGORY_GROUPS = [
  { group: "Building Materials", categories: ["cement", "aggregates", "steel", "blocks", "bricks"] },
  { group: "Lumber & Wood", categories: ["lumber", "plywood", "wood-panels"] },
  { group: "Roofing", categories: ["roofing-sheets", "roofing-accessories"] },
  { group: "Plumbing", categories: ["pipes", "valves", "sanitary", "faucets", "water-tanks"] },
  { group: "Electrical", categories: ["wires", "conduits", "switches", "breakers", "lighting", "electrical-boxes"] },
  { group: "Paint & Hardware", categories: ["paints", "paint-tools", "hardware", "tools", "safety"] },
  { group: "Adhesives & Sealants", categories: ["adhesives", "sealants", "waterproofing"] },
  { group: "Others", categories: ["insulation", "drywall", "tiles", "adhesives-mortar"] },
];

export function getCategory(id: string): Category | undefined {
  return DEFAULT_CATEGORIES.find((c) => c.id === id);
}

export function getActiveCategories(): Category[] {
  return DEFAULT_CATEGORIES.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getCategoriesByGroup(group: string): Category[] {
  const groupConfig = CATEGORY_GROUPS.find((g) => g.group === group);
  if (!groupConfig) return [];
  return groupConfig.categories.map((id) => getCategory(id)).filter((c): c is Category => c !== undefined);
}

export const UNITS_OF_MEASUREMENT: UnitOfMeasurement[] = [
  { id: "bag", name: "Bag", symbol: "bag", type: "count" },
  { id: "piece", name: "Piece", symbol: "pc", type: "count" },
  { id: "set", name: "Set", symbol: "set", type: "count" },
  { id: "box", name: "Box", symbol: "box", type: "count" },
  { id: "pack", name: "Pack", symbol: "pack", type: "count" },
  { id: "roll", name: "Roll", symbol: "roll", type: "length" },
  { id: "meter", name: "Meter", symbol: "m", type: "length" },
  { id: "kilogram", name: "Kilogram", symbol: "kg", type: "weight" },
  { id: "ton", name: "Ton", symbol: "ton", type: "weight" },
  { id: "cubic-meter", name: "Cubic Meter", symbol: "cu.m", type: "volume" },
  { id: "liter", name: "Liter", symbol: "L", type: "volume" },
  { id: "gallon", name: "Gallon", symbol: "gal", type: "volume" },
  { id: "square-meter", name: "Square Meter", symbol: "sq.m", type: "area" },
  { id: "linear-meter", name: "Linear Meter", symbol: "lm", type: "length" },
];

export function getUnit(id: string) {
  return UNITS_OF_MEASUREMENT.find((u) => u.id === id);
}