// Links of the header, shared by the desktop bar and the mobile menu.
export const NAV_ITEMS = [
  { label: "Home", href: "/", page: "home" },
  { label: "Products", href: "/products", page: "products" },
  { label: "Education", href: "/education", page: "education" },
  { label: "EcoScan", href: "/ai-scan", page: "ecoscan" },
  { label: "About", href: "/about", page: "about" },
] as const;

export const ACCOUNT_ITEMS = [
  { label: "My orders", href: "/orders", icon: "box" },
  { label: "Favorites", href: "/favorites", icon: "heart" },
  { label: "Notifications", href: "/notifications", icon: "bell" },
  { label: "Addresses", href: "/addresses", icon: "pin" },
  { label: "My account", href: "/profile", icon: "user" },
] as const;

export const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
