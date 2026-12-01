import { useEffect, useRef, useState } from "react";
import { bildLaden } from "./daten.ts";

// Bild eines Rezepts. Lädt erst, wenn es in die Nähe des sichtbaren Bereichs kommt.
export function Bild({ id, version, klein, alt, className }: { id: string; version: string; klein: boolean; alt: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [sichtbar, setSichtbar] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { setSichtbar(true); io.disconnect(); } }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!sichtbar) return;
    let aktiv = true;
    void bildLaden(id, version, klein).then(u => { if (aktiv) setUrl(u); });
    return () => { aktiv = false; };
  }, [sichtbar, id, version, klein]);

  return url
    ? <img className={className} src={url} alt={alt} />
    : <div ref={ref} className={`${className ?? ""} bild-laedt`} aria-label={alt} />;
}
