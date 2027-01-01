import { ExternalLink, Instagram } from "lucide-react";
import { assetUrl } from "../lib/assets";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-brand-magenta/15 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">
            Vínculos Institucionais &amp; Parcerias
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold text-brand-plum">
            Construindo caminhos femininos na tecnologia em rede
          </h3>
        </div>

        {/* Logos obrigatórias: Meninas Digitais, DECOM e Sistemas de Informação (SEM logo da UFVJM) */}
        <div className="grid grid-cols-1 items-center gap-6 rounded-3xl border border-brand-plum/10 bg-brand-blush/60 p-8 sm:grid-cols-3">
          <a
            href="https://meninas.sbc.org.br/"
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col items-center justify-center gap-2 rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-soft"
            title="Programa Meninas Digitais — SBC"
          >
            <img
              src={assetUrl("/media/logo-meninas-digitais.png")}
              alt="Programa Meninas Digitais (SBC)"
              className="h-14 w-auto object-contain"
            />
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-muted group-hover:text-brand-magenta">
              meninas.sbc.org.br <ExternalLink className="h-3 w-3" />
            </span>
          </a>

          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-white p-5 shadow-sm">
            <img
              src={assetUrl("/media/logo-decom.png")}
              alt="DECOM — Departamento de Computação"
              className="h-14 w-auto object-contain"
            />
            <span className="text-xs font-semibold text-brand-muted">Departamento de Computação</span>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-white p-5 shadow-sm">
            <img
              src={assetUrl("/media/logo-sistemas.png")}
              alt="Curso de Sistemas de Informação"
              className="h-14 w-auto object-contain"
            />
            <span className="text-xs font-semibold text-brand-muted">Sistemas de Informação</span>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-brand-plum/10 pt-8 text-sm text-brand-muted sm:flex-row">
          <div className="flex items-center gap-3">
            <img
              src={assetUrl("/media/chica-mascote.png")}
              alt="Mascote ProgramADAs"
              className="h-9 w-9 rounded-full border border-brand-magenta/20 object-cover"
            />
            <div>
              <p className="font-bold text-brand-plum">ProgramADAs</p>
              <p className="text-xs">
                © {year} • programadas.decom.ufvjm.edu.br
              </p>
            </div>
          </div>

          <a
            href="https://www.instagram.com/projeto_programadas/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-brand-magenta/25 bg-brand-blush px-4 py-2 text-xs font-bold text-brand-magenta transition hover:bg-brand-magenta hover:text-white"
          >
            <Instagram className="h-4 w-4" />
            @projeto_programadas
          </a>
        </div>
      </div>
    </footer>
  );
}
