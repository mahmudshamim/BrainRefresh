import type { CSSProperties, PropsWithChildren } from 'react';

type IconProps = {
  className?: string;
  style?: CSSProperties;
};

function BaseIcon({ children, className, style }: PropsWithChildren<IconProps>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      style={style}
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export function BrainIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M18 14a6 6 0 0 1 12 0 5 5 0 1 1 5 7v1a5 5 0 0 1-4 8 6 6 0 0 1-11 3 6 6 0 0 1-9-5 5 5 0 0 1 1-10 6 6 0 0 1 6-4Z" />
      <path d="M20 17v14" />
      <path d="M28 17v14" />
      <path d="M20 24h8" />
    </BaseIcon>
  );
}

export function CalculatorIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="12" y="8" width="24" height="32" rx="4" />
      <path d="M17 15h14" />
      <path d="M18 23h4" />
      <path d="M26 23h4" />
      <path d="M18 30h4" />
      <path d="M26 30h4" />
    </BaseIcon>
  );
}

export function TrainIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="12" y="8" width="24" height="24" rx="6" />
      <path d="M18 16h12" />
      <path d="M18 24h4" />
      <path d="M26 24h4" />
      <path d="M18 32l-4 8" />
      <path d="M30 32l4 8" />
    </BaseIcon>
  );
}

export function PaletteIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M24 10c9 0 16 6.5 16 14.5S33 38 24 38 8 31.5 8 23.5 15 10 24 10Z" />
      <circle cx="18" cy="19" r="2" />
      <circle cx="25" cy="16" r="2" />
      <circle cx="30" cy="22" r="2" />
      <path d="M20 31c0-2 2-4 5-4h3" />
    </BaseIcon>
  );
}

export function LightningIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M26 6 14 26h10l-2 16 12-20H24l2-16Z" />
    </BaseIcon>
  );
}

export function NumberIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M18 10 14 38" />
      <path d="M30 10 26 38" />
      <path d="M12 20h24" />
      <path d="M10 30h24" />
    </BaseIcon>
  );
}

export function TextIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M10 14h28" />
      <path d="M18 14v20" />
      <path d="M30 14v20" />
      <path d="M14 34h20" />
    </BaseIcon>
  );
}

export function EyeIcon(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M6 24s6-10 18-10 18 10 18 10-6 10-18 10S6 24 6 24Z" />
      <circle cx="24" cy="24" r="5" />
    </BaseIcon>
  );
}
