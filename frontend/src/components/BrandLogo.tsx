export function BrandLogo({ className = 'size-8' }: { className?: string }) {
  return (
    <img src="/logo.png" alt="" width={512} height={512} draggable={false} className={`object-contain ${className}`} />
  );
}
