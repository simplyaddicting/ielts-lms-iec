import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface BrandIdentityProps {
  className?: string;
}

const LOGO_PATHS = ['/logo.png', '/logo.jpg'];

export const BrandIdentity: React.FC<BrandIdentityProps> = ({ className = '' }) => {
  const [logoIndex, setLogoIndex] = useState(0);
  const [logoUnavailable, setLogoUnavailable] = useState(false);

  if (!logoUnavailable) {
    return (
      <img
        src={LOGO_PATHS[logoIndex]}
        alt="IELTS Cô Hòa"
        className={`${className} object-contain object-left`}
        onError={() => {
          if (logoIndex < LOGO_PATHS.length - 1) setLogoIndex((index) => index + 1);
          else setLogoUnavailable(true);
        }}
      />
    );
  }

  return (
    <div className={`flex items-center gap-3 text-left ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-500 text-white shadow-glow-purple">
        <GraduationCap className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <div className="font-extrabold text-[15px] tracking-tight text-brand-950 leading-tight">
          IELTS <span className="text-accent-500">Cô Hòa</span>
        </div>
        <div className="text-[11px] font-medium text-slate-400">Luyện thi chuẩn CBT</div>
      </div>
    </div>
  );
};
