import React, { useState } from 'react';
import { DONG_SON_EMBLEM_SRC } from '../data/curriculum';

export function DongSonSunIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.75" opacity="0.55" />
      <circle cx="24" cy="24" r="15.5" stroke="currentColor" strokeWidth="1.25" strokeDasharray="2 3" opacity="0.7" />
      <path
        d="M24 9L26.4 17.6L33.5 12.2L29.6 20.1L38.5 19.6L30.8 24L38.5 28.4L29.6 27.9L33.5 35.8L26.4 30.4L24 39L21.6 30.4L14.5 35.8L18.4 27.9L9.5 28.4L17.2 24L9.5 19.6L18.4 20.1L14.5 12.2L21.6 17.6L24 9Z"
        fill="currentColor"
      />
      <circle cx="24" cy="24" r="3.5" fill="#705E38" />
    </svg>
  );
}

export function KhueVanCacIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      {/* Upper curved roof */}
      <path
        d="M11 16C16 14.5 20.5 12 24 8.5C27.5 12 32 14.5 37 16L34.5 19.5H13.5L11 16Z"
        fill="currentColor"
      />
      {/* Lower curved roof */}
      <path d="M8.5 24.5C13 23.5 17 22 24 21.5C31 22 35 23.5 39.5 24.5L37 27.5H11L8.5 24.5Z" fill="currentColor" />
      {/* Sun window */}
      <rect x="16" y="19.5" width="16" height="4.5" fill="currentColor" opacity="0.25" />
      <circle cx="24" cy="21.5" r="2.6" stroke="currentColor" strokeWidth="1.5" fill="#F1E8D8" />
      {/* Pillars */}
      <rect x="14" y="27.5" width="3" height="12.5" rx="0.5" fill="currentColor" />
      <rect x="31" y="27.5" width="3" height="12.5" rx="0.5" fill="currentColor" />
      <rect x="10" y="39.5" width="28" height="2.5" rx="1" fill="currentColor" />
    </svg>
  );
}

export function BrandSeal({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';

  if (failed) {
    return (
      <div
        className={`${dim} rounded-full bg-[#705E38] border border-[#E0C88B]/60 flex items-center justify-center text-[#E0C88B] shrink-0`}
      >
        <DongSonSunIcon className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={DONG_SON_EMBLEM_SRC}
      alt="Biểu trưng Trống đồng Đông Sơn - Sử ký 7"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${dim} rounded-full object-cover border border-[#E0C88B]/70 shadow-xs shrink-0`}
    />
  );
}

export function HistoricalBanner({
  src,
  alt,
  caption,
  className = '',
}: {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#705E38] via-[#836F44] to-[#5B4B2C] p-6 flex items-center justify-center text-[#E0C88B] ${className}`}
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <KhueVanCacIcon className="w-12 h-12 text-[#E0C88B]" />
          <span className="text-sm font-medium text-[#F1E8D8]">{alt}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#F1E8D8] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover"
      />
      {caption && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3F341D]/85 via-[#3F341D]/40 to-transparent px-4 py-2.5">
          <p className="text-xs font-medium text-[#F1E8D8]">{caption}</p>
        </div>
      )}
    </div>
  );
}
