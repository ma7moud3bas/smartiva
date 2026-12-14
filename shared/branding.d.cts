export type Palette = {
  primary: string;
  textPrimary: string;
  heroEnd: string;
  accent: string;
  onPrimary: string;
  page: string;
  surface: string;
  soft: string;
  ink: string;
  muted: string;
  border: string;
  radius: number;
};
export type StoreBrand = {
  preset: string;
  name: string;
  logo: string | null;
  heroImage: string | null;
  tagline: string;
  heroTitle: string;
  heroDescription: string;
  searchPlaceholder: string;
  supportEmail: string;
  theme: Palette;
};
export const presets: Record<string, Omit<Palette, "onPrimary" | "textPrimary" | "heroEnd"> & { label: string }>;
export function resolveBrand(tenant: {
  name?: string; logo?: string | null; themeColor?: string; brandProfile?: unknown;
} | null): StoreBrand;
