import React, { useState } from 'react';
import { Tv } from 'lucide-react';

interface ChannelLogoProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export const ChannelLogo: React.FC<ChannelLogoProps> = ({ src, name, size = 'md' }) => {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-[11px]'
      : size === 'lg'
        ? 'w-14 h-14 text-base'
        : 'w-10 h-10 text-xs';

  const initials = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} shrink-0 rounded-md bg-slate-800/90 border border-slate-700/70 flex items-center justify-center font-display font-semibold text-sky-300 select-none`}
        aria-hidden="true"
      >
        {initials || <Tv className="w-4 h-4 text-slate-400" />}
      </div>
    );
  }

  return (
    <div
      className={`${sizeClass} shrink-0 rounded-md bg-slate-900/90 border border-slate-700/60 overflow-hidden flex items-center justify-center p-1`}
    >
      <img
        src={src}
        alt={`${name} logo`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
