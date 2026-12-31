import React, { useEffect, useState } from 'react';

interface StoreImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'eager' | 'lazy';
  width?: number;
  height?: number;
  fallback: React.ReactNode;
}

export const StoreImage: React.FC<StoreImageProps> = ({
  src,
  alt,
  className = '',
  loading = 'lazy',
  width = 640,
  height = 400,
  fallback,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
