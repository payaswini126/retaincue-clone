export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="20" fill="#FF8A3D" />
      <path d="M20 44V22h24" fill="none" stroke="#1A1423" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="42" cy="40" r="8" fill="#C9F25B" stroke="#1A1423" strokeWidth="4" />
    </svg>
  );
}
