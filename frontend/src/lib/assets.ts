/**
 * Resolve caminhos de mídia locais respeitando o `base` configurado no Vite
 * (`/` em Docker/Apache ou `/programadas.decom.ufvjm.edu.br/` no GitHub Pages).
 */
export function assetUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (/^(https?:)?\/\//.test(path) || path.startsWith("data:")) {
    return path;
  }
  const base = import.meta.env.BASE_URL || "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  const normalizedPath = path.startsWith("/") ? path.slice(1) : path;
  return `${normalizedBase}${normalizedPath}`;
}

export function formatDateBR(isoDate: string | null | undefined): string {
  if (!isoDate) return "[EDITAR NO ADMIN]";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}
