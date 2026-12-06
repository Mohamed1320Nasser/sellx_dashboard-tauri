import React from 'react';

/** The SellX mark (same as sellxpos.com): a green tile with an X, one stroke drawn like a barcode */
const BrandMark: React.FC<{ size?: number; className?: string }> = ({ size = 40, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 40 40" className={`flex-shrink-0 ${className}`} role="img" aria-label="SellX">
    <rect width="40" height="40" rx="10" fill="#047857" />
    <path d="M13 13 27 27" stroke="#fff" strokeWidth="4.6" strokeLinecap="round" />
    <path d="M27 13 13 27" stroke="#A7F3D0" strokeWidth="4.6" strokeDasharray="2.6 2" />
  </svg>
);

export default BrandMark;
