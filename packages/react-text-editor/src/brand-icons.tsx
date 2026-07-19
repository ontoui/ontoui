import type { LucideIcon } from 'lucide-react';
import type { ComponentType, SVGProps } from 'react';

/**
 * Props for the brand SVG marks below. Mirrors the `size`-driven API of the
 * Lucide icons they sit alongside so they drop into the same slots.
 */
export interface BrandIconProps extends SVGProps<SVGSVGElement> {
  /** Width and height in pixels. */
  size?: number | string;
}

/** An icon usable in menus and placeholders: a Lucide glyph or a brand mark. */
export type EditorIcon = LucideIcon | ComponentType<BrandIconProps>;

/** YouTube brand mark. Source: vectorlogo.zone. */
export function YouTubeIcon({ size = 24, ...props }: BrandIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      {...props}
    >
      <path
        d="M62.603 16.596a8.06 8.06 0 0 0-5.669-5.669C51.964 9.57 31.96 9.57 31.96 9.57s-20.005.04-24.976 1.397a8.06 8.06 0 0 0-5.669 5.669C0 21.607 0 32 0 32s0 10.393 1.356 15.404a8.06 8.06 0 0 0 5.669 5.669C11.995 54.43 32 54.43 32 54.43s20.005 0 24.976-1.356a8.06 8.06 0 0 0 5.669-5.669C64 42.434 64 32 64 32s-.04-10.393-1.397-15.404z"
        fill="red"
      />
      <path d="M25.592 41.612L42.187 32l-16.596-9.612z" fill="#fff" />
    </svg>
  );
}

/** Vimeo brand mark. Source: vectorlogo.zone. */
export function VimeoIcon({ size = 24, ...props }: BrandIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 8.32 8.324"
      {...props}
    >
      <path
        d="M8.318 2.232c-.037.808-.603 1.915-1.697 3.32-1.132 1.467-2.09 2.2-2.873 2.2-.485 0-.896-.448-1.23-1.343l-.67-2.462c-.25-.896-.517-1.343-.802-1.343-.062 0-.28.13-.653.392l-.392-.504L1.21 1.41c.547-.473.957-.72 1.23-.746C3.09.603 3.487 1.044 3.636 2l.336 1.903c.186.846.392 1.27.615 1.27.174 0 .435-.274.784-.82s.535-.964.56-1.25c.05-.473-.137-.71-.56-.71-.2 0-.404.044-.615.13.4-1.33 1.194-1.977 2.35-1.94.858.025 1.262.578 1.212 1.66z"
        fill="#1ca7cc"
      />
    </svg>
  );
}

/** Loom brand mark. Source: gilbarbara/logos. */
export function LoomIcon({ size = 24, ...props }: BrandIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 256 256"
      {...props}
    >
      <path
        d="M256,113.765147 L181.141896,113.765147 L245.972565,76.3351495 L231.735417,51.6684962 L166.904748,89.0983584 L204.326373,24.2728197 L179.659451,10.0271381 L142.237824,74.8525689 L142.237824,0 L113.761906,0 L113.761906,74.8597245 L76.3259685,10.0271381 L51.667011,24.265664 L89.0957931,89.0912028 L24.264989,51.6684962 L10.0268681,76.3279937 L74.8576993,113.757991 L0,113.757991 L0,142.235124 L74.8505437,142.235124 L10.0268681,179.664852 L24.264989,204.331774 L89.0886375,166.908798 L51.6598553,231.734067 L76.3259685,245.972565 L113.754751,181.140546 L113.754751,256 L142.231073,256 L142.231073,181.147296 L179.6527,245.972565 L204.318272,231.734067 L166.889896,166.902047 L231.720565,204.331774 L245.959064,179.664852 L181.135145,142.241874 L255.985148,142.241874 L255.985148,113.765147 L256,113.765147 Z M128,166.72923 C106.528301,166.72923 89.1244159,149.32602 89.1244159,127.853241 C89.1244159,106.380866 106.528301,88.9765765 128,88.9765765 C149.471835,88.9765765 166.875045,106.380866 166.875045,127.853241 C166.875045,149.32602 149.471835,166.72923 128,166.72923 Z"
        fill="#625DF5"
      />
    </svg>
  );
}
