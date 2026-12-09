import type { OnceUIDataStyleConfig, OnceUIStyleConfig } from "@once-ui-system/core";

// Once UI theme. While pages are still styled with Tailwind, these settings
// are chosen so Once UI changes nothing visible on them.
export const style: OnceUIStyleConfig = {
  // Locked to light: the existing Tailwind pages have no dark styles, and the
  // site has no theme switch. Change to theme: "system" + defaultTheme once
  // pages are migrated and a switch exists.
  theme: "light",
  defaultTheme: "light",
  neutral: "gray",
  // D79 brand blue (tailwind.config.js `d79.blue`) as step 500 of the brand scale.
  brand: "custom",
  brandSeed: "#539be1",
  accent: "indigo",
  solid: "color", // primary buttons use the brand colour
  solidStyle: "flat",
  // "conservative" makes --radius-xl 0.75rem, the same as Tailwind's own
  // rounded-xl, which the Once UI bridge maps onto that token.
  border: "conservative",
  surface: "filled",
  transition: "all",
  scaling: "100",
  // Once UI defaults the root font to 15px on phones, which would shrink every
  // Tailwind rem value. Keep 16px everywhere until Tailwind is gone.
  desktopSize: "16",
  tabletSize: "16",
  mobileSize: "16",
};

export const dataStyle: OnceUIDataStyleConfig = {
  variant: "gradient",
  mode: "categorical",
  height: 24,
  axis: { stroke: "var(--neutral-alpha-weak)" },
  tick: { fill: "var(--neutral-on-background-weak)", fontSize: 11, line: false },
};
