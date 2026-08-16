import type { CSSProperties, FC, ReactNode } from 'react';

interface DemoProps {
  children: ReactNode;
  /** Stack the children in a column instead of laying them out in a row. */
  column?: boolean;
  /** Space between the children, in pixels. */
  gap?: number;
  /** Let the children fill the frame width instead of hugging their own content. */
  stretch?: boolean;
  /** Cap the content width, in pixels. Never exceeds the frame. */
  maxWidth?: number;
}

/**
 * The bordered frame every docs example renders inside. It gives the previews a
 * consistent surface and centers whatever the example puts in it. Layout stays
 * here so the examples themselves only describe the component being shown.
 */
export const Demo: FC<DemoProps> = ({
  children,
  column = false,
  gap = 12,
  stretch = false,
  maxWidth,
}) => {
  const content: CSSProperties = {
    flexDirection: column ? 'column' : 'row',
    flexWrap: column ? 'nowrap' : 'wrap',
    alignItems: stretch ? 'stretch' : 'center',
    gap: `${gap}px`,
    width: stretch ? '100%' : undefined,
    maxWidth: maxWidth === undefined ? undefined : `min(${maxWidth}px, 100%)`,
  };

  return (
    <div className="not-content demo">
      <div className="demo__content" style={content}>
        {children}
      </div>
    </div>
  );
};
