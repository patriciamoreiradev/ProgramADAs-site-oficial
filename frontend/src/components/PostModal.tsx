import { AnimatePresence, motion } from "framer-motion";
import { Calendar, ExternalLink, MapPin, User, X } from "lucide-react";
import type { PostItem } from "../types";
import { assetUrl, formatDateBR } from "../lib/assets";

interface PostModalProps {
  post: PostItem | null;
  onClose: () => void;
}

const KIND_LABELS: Record<PostItem["kind"], string> = {
  artigo: "Artigo Científico",
  destaque: "Destaque",
  post: "Publicação",
};

export function PostModal({ post, onClose }: PostModalProps) {
  return (
    <AnimatePresence>
      {post && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-brand-plum-deep/65 p-4 backdrop-blur-sm"
        >
          <motion.article
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-brand-plum shadow hover:bg-brand-magenta hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            {post.cover_image_url && (
              <div className="h-52 w-full overflow-hidden bg-brand-blush sm:h-64">
                <img
                  src={assetUrl(post.cover_image_url)}
                  alt={post.title}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}

            <div className="p-6 sm:p-8">
              <span className="inline-flex rounded-full bg-brand-blush px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-magenta">
                {KIND_LABELS[post.kind]}
              </span>

              <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-brand-plum sm:text-3xl">
                {post.title}
              </h2>

              <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-brand-muted">
                {post.author_label && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-brand-magenta" />
                    {post.author_label}
                  </span>
                )}
                {post.venue && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-brand-magenta" />
                    {post.venue}
                  </span>
                )}
                {post.published_at && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-brand-magenta" />
                    {formatDateBR(post.published_at)}
                  </span>
                )}
              </div>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-brand-ink/85 sm:text-base">
                <p className="font-medium text-brand-plum">{post.excerpt}</p>
                <p className="whitespace-pre-line">{post.content}</p>
              </div>

              {post.external_url && (
                <div className="mt-8">
                  <a
                    href={post.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-brand-magenta px-6 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-brand-magenta-dark"
                  >
                    Acessar fonte oficial
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>
          </motion.article>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
