import React, { useState } from 'react';
import { Compass } from 'lucide-react';

interface DestinationImageProps {
  src?: string;
  alt: string;
  name: string;
  region?: string;
  category?: string;
  className?: string;
}

export function DestinationImage({
  src,
  alt,
  name,
  region,
  category,
  className = 'w-full h-48 object-cover',
}: DestinationImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex flex-col justify-between p-5 bg-gradient-to-br from-slate-800 via-slate-900 to-sky-950 text-white overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span className="capitalize">{category || 'Destination'}</span>
          <Compass className="w-4 h-4 text-sky-300" />
        </div>
        <div>
          <div className="text-lg font-semibold font-display tracking-tight">{name}</div>
          {region && <div className="text-xs text-slate-300">{region} India</div>}
        </div>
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
