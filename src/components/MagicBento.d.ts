import type { CSSProperties, MouseEvent, ReactNode } from "react";

export interface MagicBentoItem {
  id?: string | number;
  label?: string;
  title?: string;
  description?: string;
  icon?: ReactNode;
  visual?: string | ReactNode;
  image?: string;
  href?: string;
  target?: string;
  rel?: string;
  colSpan?: number;
  rowSpan?: number;
  content?: ReactNode;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
}

export interface MagicBentoProps {
  items?: MagicBentoItem[];
  cols?: number;
  rowHeight?: number;
  gap?: number;
  radius?: number;
  theme?: "dark" | "light";
  glowColor?: string;
  spotlightRadius?: number;
  enableStars?: boolean;
  enableSpotlight?: boolean;
  enableBorderGlow?: boolean;
  enableTilt?: boolean;
  enableMagnetism?: boolean;
  clickEffect?: boolean;
  textAutoHide?: boolean;
  disableAnimations?: boolean;
  intro?: boolean;
  className?: string;
  style?: CSSProperties & Record<string, string | number>;
  onItemClick?: (item: MagicBentoItem, index: number) => void;
}

declare const MagicBento: React.FC<MagicBentoProps>;
export default MagicBento;
