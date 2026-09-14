import type { NavItem } from "@/types";

// Root-relative hashes so the nav also works from sub-pages (e.g. /register)
export const navItems: NavItem[] = [
  { label: "My Approach", href: "/#approach" },
  { label: "Expeditions", href: "/#expeditions" },
  { label: "Stories", href: "/#stories" },
  { label: "Journal", href: "/#journal" },
  { label: "Preparation", href: "/#preparation" },
  { label: "Let's Connect", href: "/#connect" },
];
