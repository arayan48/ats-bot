import React from 'react';

interface BrandLogoProps {
  size?: number;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 30 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className="brand-logo-svg"
  >
    <rect width="32" height="32" rx="8" fill="var(--primary)" />
    {/* Optical viewfinder corners */}
    <path
      d="M9 11.2V9.6C9 8.72 9.72 8 10.6 8H12.4"
      stroke="var(--on-primary)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M23 11.2V9.6C23 8.72 22.28 8 21.4 8H19.6"
      stroke="var(--on-primary)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M9 20.8V22.4C9 23.28 9.72 24 10.6 24H12.4"
      stroke="var(--on-primary)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M23 20.8V22.4C23 23.28 22.28 24 21.4 24H19.6"
      stroke="var(--on-primary)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    {/* CV text lines + active scan beam */}
    <line
      x1="12"
      y1="12.5"
      x2="18.2"
      y2="12.5"
      stroke="var(--on-primary)"
      strokeOpacity="0.5"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <line
      x1="7.5"
      y1="16"
      x2="24.5"
      y2="16"
      stroke="var(--logo-beam)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <line
      x1="12"
      y1="19.5"
      x2="16.2"
      y2="19.5"
      stroke="var(--on-primary)"
      strokeOpacity="0.5"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="20.2" cy="19.5" r="1.7" fill="var(--logo-beam)" />
  </svg>
);
