import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface BrandIdentityProps {
  className?: string;
}

const LOGO_PATHS = ['/logo.jpg', '/logo.png'];

const makeDarkThemeLogo = (image: HTMLImageElement): string => {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable');

  context.drawImage(image, 0, 0);
  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = 0;
  let maxY = 0;

  // Remove the white matte from the JPG and restore the logo's edge colors.
  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i];
    const green = pixels[i + 1];
    const blue = pixels[i + 2];
    const sourceAlpha = pixels[i + 3];
    if (sourceAlpha < 255) {
      if (sourceAlpha > 12) {
        const x = (i / 4) % canvas.width;
        const y = Math.floor(i / 4 / canvas.width);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
      continue;
    }
    const minChannel = Math.min(red, green, blue);
    const alpha = 255 - minChannel;

    if (alpha < 12) {
      pixels[i + 3] = 0;
      continue;
    }

    let restoredRed = Math.min(255, Math.round(((red - minChannel) * 255) / alpha));
    let restoredGreen = Math.min(255, Math.round(((green - minChannel) * 255) / alpha));
    let restoredBlue = Math.min(255, Math.round(((blue - minChannel) * 255) / alpha));

    // Lift the navy ink so it stays visible on the app's dark background.
    if (restoredBlue > restoredRed * 1.15 && restoredBlue > restoredGreen * 1.15) {
      restoredRed = Math.max(restoredRed, 64);
      restoredGreen = Math.max(restoredGreen, 64);
      restoredBlue = Math.max(restoredBlue, 160);
    }

    pixels[i] = restoredRed;
    pixels[i + 1] = restoredGreen;
    pixels[i + 2] = restoredBlue;
    pixels[i + 3] = alpha;

    const x = (i / 4) % canvas.width;
    const y = Math.floor(i / 4 / canvas.width);
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  const padding = 24;
  const left = Math.max(0, minX - padding);
  const top = Math.max(0, minY - padding);
  const right = Math.min(canvas.width, maxX + padding + 1);
  const bottom = Math.min(canvas.height, maxY + padding + 1);
  const croppedCanvas = document.createElement('canvas');
  croppedCanvas.width = right - left;
  croppedCanvas.height = bottom - top;
  const croppedContext = croppedCanvas.getContext('2d');
  if (!croppedContext) throw new Error('Canvas is unavailable');

  croppedContext.putImageData(imageData, -left, -top);
  return croppedCanvas.toDataURL('image/png');
};

export const BrandIdentity: React.FC<BrandIdentityProps> = ({ className = '' }) => {
  const [logoSource, setLogoSource] = useState<string | null>(null);
  const [logoUnavailable, setLogoUnavailable] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadLogo = (index: number) => {
      const image = new Image();
      image.onload = () => {
        if (cancelled) return;
        try {
          setLogoSource(makeDarkThemeLogo(image));
        } catch {
          setLogoSource(LOGO_PATHS[index]);
        }
      };
      image.onerror = () => {
        if (cancelled) return;
        if (index < LOGO_PATHS.length - 1) loadLogo(index + 1);
        else setLogoUnavailable(true);
      };
      image.src = LOGO_PATHS[index];
    };

    loadLogo(0);
    return () => {
      cancelled = true;
    };
  }, []);

  if (logoSource) {
    return (
      <span className={`${className} flex shrink-0 items-center justify-center`}>
        <img src={logoSource} alt="IELTS Cô Hòa" className="h-full w-full object-contain object-center" />
      </span>
    );
  }

  if (logoUnavailable) return (
    <div className={`flex items-center justify-center gap-3 text-left ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-700 via-brand-600 to-accent-500 text-white shadow-glow-purple">
        <GraduationCap className="h-6 w-6" />
      </div>
      <div className="min-w-0">
        <div className="font-extrabold text-[15px] tracking-tight text-white leading-tight">
          IELTS <span className="text-accent-500">Cô Hòa</span>
        </div>
        <div className="text-[11px] font-medium text-slate-400">Luyện thi chuẩn CBT</div>
      </div>
    </div>
  );

  return <span className={`${className} block`} aria-hidden="true" />;
};
