import React from 'react';

/** OPD Desk open-stethoscope mark. Uses currentColor. */
export const LogoMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
    <path
      fill="currentColor"
      fillRule="evenodd"
      d="M24 18 h8 v32 a12 12 0 0 0 24 0 v-32 h8 v32 a20 20 0 0 1 -40 0 Z M41 70 h6 v4 a11 11 0 0 0 22 0 v-2 h6 v2 a17 17 0 0 1 -34 0 Z M23.5 11 a4.5 4.5 0 1 1 9.0 0 a4.5 4.5 0 1 1 -9.0 0 Z M55.5 11 a4.5 4.5 0 1 1 9.0 0 a4.5 4.5 0 1 1 -9.0 0 Z M63 60 a9 9 0 1 1 18 0 a9 9 0 1 1 -18 0 Z M68.5 60 a3.5 3.5 0 1 1 7.0 0 a3.5 3.5 0 1 1 -7.0 0 Z"
    />
  </svg>
);

export const LogoTile: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const box = size === 'lg' ? 'w-14 h-14 rounded-2xl' : size === 'sm' ? 'w-8 h-8 rounded-lg' : 'w-10 h-10 rounded-xl';
  const icon = size === 'lg' ? 'w-9 h-9' : size === 'sm' ? 'w-5 h-5' : 'w-6 h-6';
  return (
    <div className={`${box} bg-brand-700 text-white flex items-center justify-center shadow-md shadow-brand-700/25 shrink-0`}>
      <LogoMark className={icon} />
    </div>
  );
};

export const Lockup: React.FC<{ size?: 'sm' | 'md' | 'lg'; inverted?: boolean; badge?: string }> = ({
  size = 'md',
  inverted,
  badge,
}) => (
  <div className="flex items-center gap-2.5">
    {inverted ? (
      <div className={`${size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-10 h-10 rounded-xl'} bg-white/15 text-white flex items-center justify-center`}>
        <LogoMark className={size === 'lg' ? 'w-9 h-9' : 'w-6 h-6'} />
      </div>
    ) : (
      <LogoTile size={size} />
    )}
    <span
      className={`font-brand font-extrabold tracking-tight ${inverted ? 'text-white' : 'text-slate-900'} ${
        size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-base' : 'text-lg'
      }`}
    >
      OPD Desk
    </span>
    {badge && (
      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-100">
        {badge}
      </span>
    )}
  </div>
);
