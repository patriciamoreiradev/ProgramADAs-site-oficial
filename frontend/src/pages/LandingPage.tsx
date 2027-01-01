import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Code2,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Instagram,
  Mail,
  MapPin,
  Puzzle,
  Sparkles,
  Users,
} from "lucide-react";
import { api } from "../lib/api";
import { assetUrl, formatDateBR } from "../lib/assets";
import { DEMO_CMS, DEMO_EVENTS, DEMO_MEMBERS, DEMO_POSTS, DEMO_STATS } from "../lib/demoData";
import type { CmsSection, EventItem, MemberPublic, PostItem, PublicStats } from "../types";
import { AnimatedCounter } from "../components/AnimatedCounter";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";
import { PostModal } from "../components/PostModal";

const ICON_MAP: Record<string, typeof Puzzle> = {
  puzzle: Puzzle,
  code: Code2,
  sparkles: Sparkles,
  heart: HeartHandshake,
};

const CATEGORY_LABEL: Record<string, string> = {
  oficina: "Oficina",
  palestra: "Palestra",
  desplugada: "Computação Desplugada",
  help_hour: "Help Hour",
  evento: "Evento",
};

const MEMBER_TYPE_LABEL: Record<string, string> = {
  docente: "Docente",
  aluna: "Aluna",
  egressa: "Egressa",
  colaboradora: "Colaboradora",
};

export function LandingPage() {
  const [cms, setCms] = useState<Record<string, CmsSection>>({});
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [members, setMembers] = useState<MemberPublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewMode, setPreviewMode] = useState(false);

  const [postFilter, setPostFilter] = useState<"todos" | "artigo" | "destaque" | "post">("todos");
  const [selectedPost, setSelectedPost] = useState<PostItem | null>(null);

  useEffect(() => {
    let active = true;
    const applyDemo = () => {
      if (!active) return;
      const map: Record<string, CmsSection> = {};
      for (const section of DEMO_CMS) {
        map[section.section_key] = section;
      }
      setCms(map);
      setStats(DEMO_STATS);
      setPosts(DEMO_POSTS);
      setEvents(DEMO_EVENTS);
      setMembers(DEMO_MEMBERS);
      setPreviewMode(true);
    };

    async function load() {
      if (import.meta.env.VITE_PREVIEW_MODE === "true") {
        applyDemo();
        if (active) setLoading(false);
        return;
      }

      try {
        const [cmsRows, statsData, postRows, eventRows, memberRows] = await Promise.all([
          api.getCms(),
          api.getStats(),
          api.getPosts(),
          api.getEvents(),
          api.getMembers(),
        ]);
        if (!active) return;
        const map: Record<string, CmsSection> = {};
        for (const section of cmsRows) {
          map[section.section_key] = section;
        }
        setCms(map);
        setStats(statsData);
        setPosts(postRows);
        setEvents(eventRows);
        setMembers(memberRows);
        setPreviewMode(false);
      } catch {
        applyDemo();
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const hero = cms.hero;
  const about = cms.about;
  const actions = cms.actions;
  const methodology = cms.methodology;
  const contact = cms.contact;

  const filteredPosts = useMemo(() => {
    if (postFilter === "todos") return posts;
    return posts.filter((p) => p.kind === postFilter);
  }, [posts, postFilter]);

  const actionItems =
    (actions?.metadata_json?.items as Array<{ icon: string; title: string; description: string }> | undefined) || [];
  const methodologySteps =
    (methodology?.metadata_json?.steps as Array<{ step: string; title: string; description: string }> | undefined) || [];
  const aboutHighlights =
    (about?.metadata_json?.highlights as Array<{ title: string; subtitle: string; description: string }> | undefined) || [];

  const reveal = {
    initial: { opacity: 0, y: 24 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: "some" as const },
    transition: { duration: 0.55, ease: "easeOut" as const },
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-brand-blush">
        <img
          src={assetUrl("/media/chica-mascote.png")}
          alt="Carregando ProgramADAs"
          className="h-24 w-24 animate-bounce rounded-full object-cover shadow-glow"
        />
        <p className="mt-4 font-display text-lg font-bold text-brand-plum">Carregando ProgramADAs…</p>
      </div>
    );
  }

  return (
    <div id="inicio" className="min-h-screen bg-white">
      <Navbar />

      {previewMode && (
        <div className="border-b border-brand-gold/30 bg-brand-plum-deep px-4 py-2 text-center text-xs font-medium text-white/90">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand-gold" />
          Modo preview visual ativo (dados demonstrativos) — conecte à API FastAPI + PostgreSQL para dados em tempo real.
        </div>
      )}

      {/* ================= HERO ================= */}
      <section className="bg-hero-mesh relative overflow-hidden">
        <div className="bg-halftone-pink pointer-events-none absolute right-0 top-0 h-72 w-72 opacity-60" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-magenta/20 bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-brand-magenta shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {String(hero?.metadata_json?.eyebrow || "Projeto de Extensão • Desde 2018")}
            </span>

            <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-brand-plum sm:text-5xl lg:text-6xl">
              {hero?.title || "Caminhos Femininos na Tecnologia"}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-brand-ink/80 sm:text-lg">
              {hero?.subtitle ||
                "Projeto de extensão voltado a apresentar a Computação a meninas do ensino médio e fortalecer a permanência das mulheres na graduação."}
            </p>

            {hero?.body && (
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-brand-muted sm:text-base">{hero.body}</p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={hero?.cta_url || "#acoes"}
                className="inline-flex items-center gap-2 rounded-full bg-brand-magenta px-7 py-3.5 text-sm font-bold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-brand-magenta-dark"
              >
                {hero?.cta_label || "Conheça nossas ações"}
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href={String(hero?.metadata_json?.secondary_cta_url || "https://www.instagram.com/projeto_programadas/")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-brand-plum/20 bg-white px-6 py-3.5 text-sm font-bold text-brand-plum transition hover:border-brand-magenta hover:text-brand-magenta"
              >
                <Instagram className="h-4 w-4 text-brand-magenta" />
                {String(hero?.metadata_json?.secondary_cta_label || "Siga @projeto_programadas")}
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative flex justify-center lg:col-span-5"
          >
            <div className="relative">
              <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-tr from-brand-magenta/25 via-brand-gold/20 to-brand-plum/25 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2.25rem] border border-white/80 bg-white/90 p-5 shadow-soft backdrop-blur">
                <motion.img
                  src={assetUrl("/media/chica-mascote.png")}
                  alt="Personagem do ProgramADAs inspirada em Chica da Silva"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
                  className="mx-auto h-72 w-72 object-contain sm:h-80 sm:w-80"
                />
                <div className="mt-3 rounded-2xl bg-brand-blush px-4 py-3 text-center">
                  <p className="font-display text-sm font-bold text-brand-plum">
                    Tecnologia também é lugar de mulher
                  </p>
                  <p className="text-xs text-brand-muted">
                    Meninas Digitais (SBC) • DECOM • Sistemas de Informação
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= CONTADORES EM TEMPO REAL ================= */}
      <section className="relative z-10 -mt-4 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 rounded-3xl bg-brand-plum p-6 text-white shadow-soft sm:grid-cols-4 sm:p-8">
          <div className="text-center">
            <p className="font-display text-3xl font-bold text-brand-gold sm:text-4xl">
              <AnimatedCounter value={stats?.founded_year ?? 2018} />
            </p>
            <p className="mt-1 text-xs font-medium text-white/80 sm:text-sm">Ano de criação</p>
          </div>
          <div className="text-center">
            <p className="font-display text-3xl font-bold sm:text-4xl">
              <AnimatedCounter value={stats?.total_members ?? 0} />
            </p>
            <p className="mt-1 text-xs font-medium text-white/80 sm:text-sm">Integrantes no banco</p>
          </div>
          <div className="text-center">
            <p className="font-display text-3xl font-bold sm:text-4xl">
              <AnimatedCounter value={stats?.total_events ?? 0} />
            </p>
            <p className="mt-1 text-xs font-medium text-white/80 sm:text-sm">Ações &amp; eventos</p>
          </div>
          <div className="text-center">
            <p className="font-display text-3xl font-bold sm:text-4xl">
              <AnimatedCounter value={stats?.total_posts ?? 0} />
            </p>
            <p className="mt-1 text-xs font-medium text-white/80 sm:text-sm">Posts &amp; artigos</p>
          </div>
        </div>
      </section>

      {/* ================= SOBRE & IDENTIDADE ================= */}
      <section id="sobre" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-brand-magenta/15 bg-brand-blush p-3 shadow-soft">
              <img
                src={assetUrl("/media/banner-programadas.png")}
                alt="Banner oficial ProgramADAs"
                className="h-auto w-full rounded-2xl object-cover"
              />
            </div>
            {Boolean(about?.metadata_json?.identity_credit) && (
              <p className="mt-3 text-center text-xs text-brand-muted">
                {String(about?.metadata_json?.identity_credit)}
              </p>
            )}
          </div>

          <div className="lg:col-span-7">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">
              Nossa História
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-brand-plum sm:text-4xl">
              {about?.title || "Por trás do nome, existe um propósito"}
            </h2>
            {about?.subtitle && (
              <p className="mt-2 font-display text-lg font-medium text-brand-magenta">
                {about.subtitle}
              </p>
            )}
            <p className="mt-5 text-base leading-relaxed text-brand-ink/80">
              {about?.body ||
                "Projeto de extensão parceiro do Programa Meninas Digitais (SBC), dedicado a aproximar meninas do ensino médio da Computação e apoiar mulheres na graduação."}
            </p>

            {aboutHighlights.length > 0 && (
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                {aboutHighlights.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-brand-plum/10 bg-brand-blush/50 p-5"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-brand-magenta">
                      {item.subtitle}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-brand-plum">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-brand-muted">{item.description}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </section>

      {/* ================= FRENTES DE ATUAÇÃO ================= */}
      <section id="acoes" className="bg-brand-blush/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">
              O que fazemos
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-brand-plum sm:text-4xl">
              {actions?.title || "Como transformamos curiosidade em pertencimento"}
            </h2>
            <p className="mt-3 text-base text-brand-muted">{actions?.subtitle}</p>
          </motion.div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {actionItems.map((item, idx) => {
              const Icon = ICON_MAP[item.icon] || Sparkles;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: "some" }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="group rounded-3xl border border-brand-magenta/10 bg-white p-6 shadow-sm transition hover:-translate-y-1.5 hover:shadow-soft"
                >
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blush text-brand-magenta transition group-hover:bg-brand-magenta group-hover:text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-brand-plum">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                    {item.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= METODOLOGIA EM 6 ETAPAS ================= */}
      {methodologySteps.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">
              Como trabalhamos
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-brand-plum sm:text-4xl">
              {methodology?.title || "Nossa Metodologia em 6 Etapas"}
            </h2>
            <p className="mt-3 text-base text-brand-muted">{methodology?.subtitle}</p>
          </motion.div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {methodologySteps.map((st, idx) => (
              <motion.div
                key={st.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="relative rounded-2xl border border-brand-plum/10 bg-white p-6 shadow-sm"
              >
                <span className="font-display text-3xl font-bold text-brand-magenta/25">
                  {st.step}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-brand-plum">{st.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">{st.description}</p>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* ================= DESTAQUES / POSTS / ARTIGOS ================= */}
      <section id="publicacoes" className="bg-brand-plum-deep py-20 text-white">
        <div className="bg-halftone-light mx-auto max-w-7xl rounded-[2rem] px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">
                Conteúdos &amp; Produção Científica
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                Destaques, Posts &amp; Artigos
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {(["todos", "artigo", "destaque", "post"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPostFilter(tab)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                    postFilter === tab
                      ? "bg-brand-magenta text-white shadow-glow"
                      : "bg-white/10 text-white/80 hover:bg-white/20"
                  }`}
                >
                  {tab === "todos" ? "Todos" : tab === "artigo" ? "Artigos" : tab === "destaque" ? "Destaques" : "Posts"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredPosts.map((post) => (
              <motion.article
                key={post.id}
                whileHover={{ y: -5 }}
                onClick={() => setSelectedPost(post)}
                className="flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-white/10 bg-white text-brand-ink shadow-xl"
              >
                {post.cover_image_url && (
                  <div className="h-44 overflow-hidden bg-brand-blush">
                    <img
                      src={assetUrl(post.cover_image_url)}
                      alt={post.title}
                      className="h-full w-full object-cover transition duration-300 hover:scale-105"
                    />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-brand-blush px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-magenta">
                      {post.kind}
                    </span>
                    {post.venue && (
                      <span className="truncate text-xs font-medium text-brand-muted">
                        {post.venue}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold leading-snug text-brand-plum">
                    {post.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-brand-muted">
                    {post.excerpt}
                  </p>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-brand-magenta">
                    <BookOpen className="h-4 w-4" />
                    Ler completo
                    <ArrowRight className="h-4 w-4" />
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {filteredPosts.length === 0 && (
            <p className="mt-10 rounded-2xl bg-white/10 p-6 text-center text-sm text-white/80">
              Nenhuma publicação encontrada nesta categoria.
            </p>
          )}
        </div>
      </section>

      {/* ================= EVENTOS & OFICINAS ================= */}
      <section id="eventos" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <motion.div {...reveal} className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">
              Agenda &amp; Histórico
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-brand-plum sm:text-4xl">
              Eventos, Oficinas &amp; Help Hour
            </h2>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-blush px-4 py-2 text-xs font-bold text-brand-plum">
            <Calendar className="h-4 w-4 text-brand-magenta" />
            {stats?.realized_events ?? 0} realizados • {stats?.total_participations ?? 0} participações registradas
          </span>
        </motion.div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-col justify-between rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm transition hover:shadow-soft"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-brand-blush px-3 py-1 text-xs font-bold text-brand-magenta">
                    {CATEGORY_LABEL[ev.category] || ev.category}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
                      ev.status === "realizado"
                        ? "bg-emerald-50 text-emerald-700"
                        : ev.status === "cancelado"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-xl font-bold text-brand-plum">{ev.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted">{ev.summary}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-brand-plum/10 pt-4 text-xs font-medium text-brand-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-brand-magenta" />
                  {formatDateBR(ev.event_date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-brand-magenta" />
                  {ev.location || "[EDITAR NO ADMIN]"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-brand-magenta" />
                  {ev.participants_count} participante{ev.participants_count === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= EQUIPE / MEMBROS / EGRESSAS ================= */}
      <section id="equipe" className="bg-brand-blush/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div {...reveal} className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-magenta">
              Quem faz acontecer
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-brand-plum sm:text-4xl">
              Coordenação, Membros &amp; Egressas
            </h2>
            <p className="mt-3 text-sm text-brand-muted sm:text-base">
              Cadastro dinâmico atualizado diretamente pelas professoras docentes no painel Admin, com tempo total de participação calculado automaticamente.
            </p>
          </motion.div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {members.map((member) => {
              const initials = member.full_name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p) => p[0])
                .join("")
                .toUpperCase();
              return (
                <div
                  key={member.id}
                  className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-soft"
                >
                  <div className="flex items-center gap-4">
                    {member.photo_url ? (
                      <img
                        src={assetUrl(member.photo_url)}
                        alt={member.full_name}
                        className="h-14 w-14 rounded-2xl object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-magenta to-brand-plum font-display text-lg font-bold text-white">
                        {initials}
                      </div>
                    )}
                    <div>
                      <span className="inline-flex rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand-magenta">
                        {MEMBER_TYPE_LABEL[member.member_type] || member.member_type}
                      </span>
                      <h3 className="mt-1 font-display text-lg font-bold leading-tight text-brand-plum">
                        {member.full_name}
                      </h3>
                    </div>
                  </div>

                  {member.course && (
                    <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted">
                      <GraduationCap className="h-3.5 w-3.5 text-brand-magenta" />
                      {member.course}
                    </p>
                  )}

                  {member.bio && (
                    <p className="mt-2 text-sm leading-relaxed text-brand-ink/80">{member.bio}</p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-brand-plum/10 pt-4 text-xs text-brand-muted">
                    <span>
                      {member.total_days > 0
                        ? `Tempo no projeto: ${member.total_duration_label}`
                        : "Vínculo: [EDITAR NO ADMIN]"}
                    </span>
                    {member.is_currently_active && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                        Ativa
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= CONTATO ================= */}
      <section id="contato" className="mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-brand-plum via-brand-plum to-brand-magenta p-8 text-white shadow-soft sm:p-12">
          <div className="grid items-center gap-8 md:grid-cols-12">
            <div className="md:col-span-8">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">
                Participe &amp; Conecte-se
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                {contact?.title || "Quer levar o ProgramADAs para sua escola ou participar?"}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-white/85 sm:text-base">
                {contact?.body ||
                  "[EDITAR NO ADMIN] Adicione informações de contato e horários do Help Hour."}
              </p>

              <div className="mt-6 flex flex-wrap gap-4 text-sm text-white/90">
                <span className="inline-flex items-center gap-2">
                  <Mail className="h-4 w-4 text-brand-gold" />
                  {String(contact?.metadata_json?.email || "[EDITAR NO ADMIN]")}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand-gold" />
                  {String(contact?.metadata_json?.location || "Diamantina/MG — DECOM / SI")}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3 md:col-span-4">
              <a
                href={contact?.cta_url || "https://www.instagram.com/projeto_programadas/"}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-bold text-brand-plum shadow transition hover:-translate-y-0.5 hover:bg-brand-gold hover:text-brand-plum-deep"
              >
                <Instagram className="h-4 w-4" />
                {contact?.cta_label || "Acessar Instagram"}
              </a>
              <a
                href="https://meninas.sbc.org.br/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Meninas Digitais (SBC)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <PostModal post={selectedPost} onClose={() => setSelectedPost(null)} />
    </div>
  );
}
