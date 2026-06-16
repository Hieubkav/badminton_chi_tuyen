import React from 'react';

interface RacketIconProps {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * RacketIcon — icon cầu lông từ file ảnh /icons/badminton.png
 * Dùng thay thế Lucide icon, compatible với size & className props
 */
export const RacketIcon = React.forwardRef<HTMLImageElement, RacketIconProps>(
  ({ className, size = 24, style }, ref) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src="/icons/badminton.png"
      alt="badminton"
      width={Number(size)}
      height={Number(size)}
      className={className}
      style={{ display: 'inline-block', objectFit: 'contain', ...style }}
    />
  )
);

RacketIcon.displayName = 'RacketIcon';
