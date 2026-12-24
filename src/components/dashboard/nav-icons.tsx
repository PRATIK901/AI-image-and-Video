import {
  ClapperboardIcon,
  CoinsIcon,
  GiftIcon,
  ImageIcon,
  LayoutTemplateIcon,
  PackageIcon,
  PaletteIcon,
  SettingsIcon,
  SparklesIcon,
  UsersRoundIcon,
  type LucideIcon,
} from "lucide-react";
import type { AppNavId } from "@config/app";

// Icon for each app section (config/app.ts).
export const navIcons: Record<AppNavId, LucideIcon> = {
  create: SparklesIcon,
  ads: ClapperboardIcon,
  products: PackageIcon,
  presenters: UsersRoundIcon,
  brandKit: PaletteIcon,
  images: ImageIcon,
  templates: LayoutTemplateIcon,
  billing: CoinsIcon,
  referrals: GiftIcon,
  settings: SettingsIcon,
};

/** Is this link the current page (or a page under it)? */
export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
