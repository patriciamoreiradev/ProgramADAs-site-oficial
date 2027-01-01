import { useState } from "react";
import { Link } from "react-router-dom";
import { Lock, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { assetUrl } from "../lib/assets";

const NAV_LINKS = [
  { href: "#sobre", label: "Sobre" },
  { href: "#acoes", label: "Ações" },
  { href: "#publicacoes", label: "Destaques" },
  { href: "#eventos", label: "Eventos" },
  { href: "#equipe", label: "Equipe" },
  { href: "#contato", label: "Contato" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-magenta/10 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <a href="#inicio" className="flex items-center gap-3 focus:outline-none">
          <img
            src={assetUrl("/media/logo-programadas.png")}
            alt="ProgramADAs — Caminhos Femininos na Tecnologia"
            className="h-9 w-auto object-contain sm:h-10"
          />
        </a>

        <nav className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-semibold text-brand-ink/80 transition hover:text-brand-magenta"
            >
              {item.label}
            </a>
          ))}
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-plum px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-sm transition hover:bg-brand-magenta"
          >
            <Lock className="h-3.5 w-3.5" />
            Área Admin
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-xl border border-brand-plum/15 p-2 text-brand-plum md:hidden"
          aria-label="Abrir menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden border-t border-brand-magenta/10 bg-white md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-blush hover:text-brand-magenta"
                >
                  {item.label}
                </a>
              ))}
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-brand-plum px-4 py-2.5 text-sm font-bold text-white"
              >
                <Lock className="h-4 w-4" />
                Área Admin (Docentes)
              </Link>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
