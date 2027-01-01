/** Still render shown only when the live 3D stage is unavailable. */
export function Still({ src, alt = "", on }: { src: string; alt?: string; on?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="still" data-on={on} src={src} alt={alt} loading="lazy" decoding="async" />;
}
