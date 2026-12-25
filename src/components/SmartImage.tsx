import { useEffect, useState } from 'react';
import { Dumbbell, Package } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackKind?: 'gym' | 'product';
  title?: string;
}

export function SmartImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackKind = 'gym',
  title,
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center select-none ${
          fallbackKind === 'gym'
            ? 'bg-gradient-to-br from-zinc-200 via-zinc-100 to-zinc-200 dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-800'
            : 'bg-gradient-to-br from-zinc-100 via-stone-100 to-zinc-200 dark:from-zinc-900 dark:via-zinc-800/80 dark:to-zinc-900'
        }`}
        role="img"
        aria-label={alt}
      >
        <div className="w-10 h-10 rounded-xl bg-white/80 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-500 dark:text-zinc-400">
          {fallbackKind === 'gym' ? (
            <Dumbbell className="w-5 h-5" />
          ) : (
            <Package className="w-5 h-5" />
          )}
        </div>
        {title && (
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 max-w-[180px] truncate">
            {title}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
