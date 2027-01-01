import { FormEvent, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Download,
  FileText,
  Layers,
  Lock,
  LogOut,
  Plus,
  Save,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { api, getStoredToken, setStoredToken } from "../lib/api";
import { assetUrl, formatDateBR } from "../lib/assets";
import type {
  AdminUser,
  CmsSection,
  EventItem,
  EventParticipant,
  MemberAdmin,
  PostItem,
} from "../types";

type TabKey = "members" | "events" | "cms" | "posts";

const ROLE_LABEL: Record<string, string> = {
  voluntaria: "Voluntária",
  bolsista: "Bolsista",
  docente: "Docente",
};

const TODAY_ISO = new Date().toISOString().slice(0, 10);

export function AdminPage() {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const isPreviewMode = import.meta.env.VITE_PREVIEW_MODE === "true";

  const [tab, setTab] = useState<TabKey>("members");
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [members, setMembers] = useState<MemberAdmin[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [cmsSections, setCmsSections] = useState<CmsSection[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);

  // Novo membro
  const [newMember, setNewMember] = useState({
    full_name: "",
    email: "",
    course: "Sistemas de Informação",
    member_type: "aluna",
    bio: "",
    is_public: true,
  });

  // Novo vínculo (aceita datas retroativas e múltiplos por semestre)
  const [newAff, setNewAff] = useState({
    member_id: "",
    role_type: "voluntaria",
    semester: "2026.2",
    start_date: TODAY_ISO,
    end_date: "",
    scholarship_source: "",
    notes: "",
  });

  // Novo evento
  const [newEvent, setNewEvent] = useState({
    title: "",
    category: "oficina",
    event_date: "",
    location: "",
    status: "agendado",
    summary: "",
  });

  // Participantes de evento selecionado
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [participants, setParticipants] = useState<EventParticipant[]>([]);
  const [newParticipant, setNewParticipant] = useState({
    member_id: "",
    attendance_role: "participante",
  });

  // CMS em edição
  const [cmsDrafts, setCmsDrafts] = useState<Record<string, Partial<CmsSection>>>({});

  // Novo post/artigo
  const [newPost, setNewPost] = useState({
    kind: "post",
    title: "",
    excerpt: "",
    content: "",
    author_label: "Equipe ProgramADAs",
    venue: "",
    external_url: "",
    published_at: "",
    is_featured: false,
  });

  const flash = (type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4500);
  };

  const loadAll = useCallback(async () => {
    try {
      const [m, e, c, p] = await Promise.all([
        api.adminListMembers(),
        api.adminListEvents(),
        api.adminListCms(),
        api.adminListPosts(),
      ]);
      setMembers(m);
      setEvents(e);
      setCmsSections(c);
      setPosts(p);

      const drafts: Record<string, Partial<CmsSection>> = {};
      for (const s of c) {
        drafts[s.section_key] = {
          title: s.title,
          subtitle: s.subtitle || "",
          body: s.body,
          cta_label: s.cta_label || "",
          cta_url: s.cta_url || "",
          is_visible: s.is_visible,
        };
      }
      setCmsDrafts(drafts);
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao carregar dados do painel.");
    }
  }, []);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setCheckingAuth(false);
      return;
    }
    api
      .me()
      .then((u) => {
        setUser(u);
        return loadAll();
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setCheckingAuth(false));
  }, [loadAll]);

  useEffect(() => {
    if (!selectedEventId || !user) return;
    api
      .adminListEventParticipants(selectedEventId)
      .then(setParticipants)
      .catch((err) => flash("err", err instanceof Error ? err.message : "Erro ao listar participantes."));
  }, [selectedEventId, user]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setLoggingIn(true);
    try {
      const res = await api.login(email, password);
      setStoredToken(res.access_token);
      setUser(res.user);
      setPassword("");
      await loadAll();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Falha no login.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const handleCreateMember = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateMember({
        ...newMember,
        email: newMember.email.trim() || null,
        bio: newMember.bio.trim() || null,
      });
      setNewMember({
        full_name: "",
        email: "",
        course: "Sistemas de Informação",
        member_type: "aluna",
        bio: "",
        is_public: true,
      });
      flash("ok", "Integrante cadastrada com sucesso!");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao cadastrar integrante.");
    }
  };

  const handleDeleteMember = async (id: number, name: string) => {
    if (!confirm(`Remover "${name}" e todo o histórico de vínculos?`)) return;
    try {
      await api.adminDeleteMember(id);
      flash("ok", "Integrante removida.");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao remover.");
    }
  };

  const handleCreateAffiliation = async (e: FormEvent) => {
    e.preventDefault();
    if (!newAff.member_id) {
      flash("err", "Selecione uma integrante.");
      return;
    }
    try {
      await api.adminCreateAffiliation({
        member_id: Number(newAff.member_id),
        role_type: newAff.role_type,
        semester: newAff.semester.trim(),
        start_date: newAff.start_date,
        end_date: newAff.end_date || null,
        scholarship_source: newAff.scholarship_source.trim() || null,
        notes: newAff.notes.trim() || null,
      });
      setNewAff({
        member_id: "",
        role_type: "voluntaria",
        semester: newAff.semester,
        start_date: TODAY_ISO,
        end_date: "",
        scholarship_source: "",
        notes: "",
      });
      flash("ok", "Vínculo registrado (datas retroativas suportadas)!");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao registrar vínculo.");
    }
  };

  const handleCloseAffiliation = async (id: number) => {
    const endDate = prompt("Informe a data de saída (AAAA-MM-DD):", TODAY_ISO);
    if (!endDate) return;
    try {
      await api.adminCloseAffiliation(id, endDate.trim());
      flash("ok", "Vínculo encerrado preservando todo o histórico.");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao encerrar vínculo.");
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreateEvent({
        ...newEvent,
        event_date: newEvent.event_date || null,
        location: newEvent.location.trim() || null,
      });
      setNewEvent({
        title: "",
        category: "oficina",
        event_date: "",
        location: "",
        status: "agendado",
        summary: "",
      });
      flash("ok", "Evento cadastrado!");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao cadastrar evento.");
    }
  };

  const handleDeleteEvent = async (id: number, title: string) => {
    if (!confirm(`Remover evento "${title}"?`)) return;
    try {
      await api.adminDeleteEvent(id);
      if (selectedEventId === id) {
        setSelectedEventId(null);
        setParticipants([]);
      }
      flash("ok", "Evento removido.");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao remover evento.");
    }
  };

  const handleAddParticipant = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !newParticipant.member_id) return;
    try {
      await api.adminAddEventParticipant(selectedEventId, {
        member_id: Number(newParticipant.member_id),
        attendance_role: newParticipant.attendance_role,
      });
      setNewParticipant({ member_id: "", attendance_role: "participante" });
      const updated = await api.adminListEventParticipants(selectedEventId);
      setParticipants(updated);
      await loadAll();
      flash("ok", "Participante registrada no evento!");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao adicionar participante.");
    }
  };

  const handleRemoveParticipant = async (memberId: number) => {
    if (!selectedEventId) return;
    try {
      await api.adminRemoveEventParticipant(selectedEventId, memberId);
      const updated = await api.adminListEventParticipants(selectedEventId);
      setParticipants(updated);
      await loadAll();
      flash("ok", "Participação removida.");
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao remover participação.");
    }
  };

  const handleSaveCms = async (sectionKey: string) => {
    const draft = cmsDrafts[sectionKey];
    if (!draft) return;
    try {
      await api.adminUpdateCms(sectionKey, {
        title: draft.title,
        subtitle: draft.subtitle || null,
        body: draft.body,
        cta_label: draft.cta_label || null,
        cta_url: draft.cta_url || null,
        is_visible: draft.is_visible,
      });
      flash("ok", `Seção "${sectionKey}" atualizada no banco de dados!`);
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao salvar seção.");
    }
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.adminCreatePost({
        ...newPost,
        venue: newPost.venue.trim() || null,
        external_url: newPost.external_url.trim() || null,
        published_at: newPost.published_at || null,
      });
      setNewPost({
        kind: "post",
        title: "",
        excerpt: "",
        content: "",
        author_label: "Equipe ProgramADAs",
        venue: "",
        external_url: "",
        published_at: "",
        is_featured: false,
      });
      flash("ok", "Publicação criada!");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao criar publicação.");
    }
  };

  const handleDeletePost = async (id: number, title: string) => {
    if (!confirm(`Remover publicação "${title}"?`)) return;
    try {
      await api.adminDeletePost(id);
      flash("ok", "Publicação removida.");
      await loadAll();
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao remover publicação.");
    }
  };

  const handleExport = async (
    endpoint: "/admin/export/affiliations.csv" | "/admin/export/event-participants.csv",
    filename: string,
  ) => {
    try {
      await api.downloadCsv(endpoint, filename);
      flash("ok", `Arquivo ${filename} exportado!`);
    } catch (err) {
      flash("err", err instanceof Error ? err.message : "Erro ao exportar CSV.");
    }
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-brand-blush text-brand-plum">
        Verificando sessão…
      </div>
    );
  }

  // ================= TELA DE LOGIN =================
  if (!user) {
    return (
      <div className="bg-hero-mesh flex min-h-screen flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-brand-plum/10 bg-white p-8 shadow-soft">
          <div className="text-center">
            <img
              src={assetUrl("/media/logo-programadas.png")}
              alt="ProgramADAs"
              className="mx-auto h-10 w-auto object-contain"
            />
            <div className="mx-auto mt-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-blush text-brand-magenta">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold text-brand-plum">
              Área Admin — Docentes
            </h1>
            <p className="mt-1 text-sm text-brand-muted">
              Acesso exclusivo para gestão de alunas, vínculos, eventos, CMS e relatórios CSV.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            {isPreviewMode && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                <strong>Modo preview estático (GitHub Pages):</strong> o login JWT e a edição do banco requerem o back-end FastAPI + PostgreSQL em execução (via Docker Compose local ou VM do DECOM).
              </div>
            )}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-plum">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="docente@programadas.local"
                className="mt-1.5 w-full rounded-xl border border-brand-plum/20 px-4 py-2.5 text-sm outline-none focus:border-brand-magenta focus:ring-2 focus:ring-brand-magenta/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-brand-plum">
                Senha
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-brand-plum/20 px-4 py-2.5 text-sm outline-none focus:border-brand-magenta focus:ring-2 focus:ring-brand-magenta/20"
              />
            </div>

            {authError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-brand-magenta px-6 py-3 text-sm font-bold text-white shadow-glow transition hover:bg-brand-magenta-dark disabled:opacity-60"
            >
              {loggingIn ? "Entrando…" : "Entrar no Painel"}
            </button>
          </form>

          <Link
            to="/"
            className="mt-6 inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-magenta"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar para o site público
          </Link>
        </div>
      </div>
    );
  }

  // ================= PAINEL AUTENTICADO =================
  const selectedEvent = events.find((ev) => ev.id === selectedEventId) || null;

  return (
    <div className="min-h-screen bg-brand-blush/50">
      <header className="sticky top-0 z-30 border-b border-brand-plum/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <img
              src={assetUrl("/media/logo-programadas.png")}
              alt="ProgramADAs"
              className="h-8 w-auto object-contain"
            />
            <div className="hidden border-l border-brand-plum/15 pl-4 sm:block">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-magenta">
                Painel Admin
              </p>
              <p className="text-xs text-brand-muted">{user.name}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport("/admin/export/affiliations.csv", "programadas-vinculos.csv")}
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-plum/20 bg-white px-3.5 py-2 text-xs font-bold text-brand-plum hover:border-brand-magenta hover:text-brand-magenta"
            >
              <Download className="h-3.5 w-3.5" />
              CSV Vínculos
            </button>
            <button
              type="button"
              onClick={() =>
                handleExport("/admin/export/event-participants.csv", "programadas-participantes.csv")
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-brand-plum/20 bg-white px-3.5 py-2 text-xs font-bold text-brand-plum hover:border-brand-magenta hover:text-brand-magenta"
            >
              <Download className="h-3.5 w-3.5" />
              CSV Eventos
            </button>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-blush px-3.5 py-2 text-xs font-bold text-brand-plum hover:bg-brand-magenta hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Ver Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-plum px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-magenta"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {notice && (
          <div
            className={`mb-6 rounded-2xl px-4 py-3 text-sm font-semibold shadow-sm ${
              notice.type === "ok"
                ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Navegação de abas */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { key: "members" as const, label: "Alunas & Vínculos", icon: Users },
            { key: "events" as const, label: "Eventos & Participantes", icon: Calendar },
            { key: "cms" as const, label: "CMS da Home", icon: Layers },
            { key: "posts" as const, label: "Posts & Artigos", icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  tab === item.key
                    ? "bg-brand-magenta text-white shadow-glow"
                    : "bg-white text-brand-plum hover:bg-brand-blush"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* ================= ABA: ALUNAS & VÍNCULOS ================= */}
        {tab === "members" && (
          <div className="space-y-8">
            <div className="grid gap-6 lg:grid-cols-2">
              <form
                onSubmit={handleCreateMember}
                className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm"
              >
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-plum">
                  <UserPlus className="h-5 w-5 text-brand-magenta" />
                  Cadastrar Integrante
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Nome completo"
                    value={newMember.full_name}
                    onChange={(e) => setNewMember({ ...newMember, full_name: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                  />
                  <input
                    type="email"
                    placeholder="E-mail (opcional)"
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                  />
                  <select
                    value={newMember.member_type}
                    onChange={(e) => setNewMember({ ...newMember, member_type: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                  >
                    <option value="aluna">Aluna</option>
                    <option value="egressa">Egressa</option>
                    <option value="docente">Docente</option>
                    <option value="colaboradora">Colaboradora</option>
                  </select>
                  <input
                    placeholder="Curso"
                    value={newMember.course}
                    onChange={(e) => setNewMember({ ...newMember, course: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                  />
                  <textarea
                    placeholder="Mini bio (opcional)"
                    rows={2}
                    value={newMember.bio}
                    onChange={(e) => setNewMember({ ...newMember, bio: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-plum px-5 py-2.5 text-xs font-bold text-white hover:bg-brand-magenta"
                >
                  <Plus className="h-4 w-4" /> Salvar Integrante
                </button>
              </form>

              <form
                onSubmit={handleCreateAffiliation}
                className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm"
              >
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-plum">
                  <UserCheck className="h-5 w-5 text-brand-magenta" />
                  Adicionar Vínculo (Aceita Datas Retroativas)
                </h2>
                <p className="mt-1 text-xs text-brand-muted">
                  Uma mesma aluna pode ter vínculo de Voluntária e Bolsista no mesmo semestre.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <select
                    required
                    value={newAff.member_id}
                    onChange={(e) => setNewAff({ ...newAff, member_id: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                  >
                    <option value="">Selecione a integrante…</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.full_name} ({m.member_type})
                      </option>
                    ))}
                  </select>
                  <select
                    value={newAff.role_type}
                    onChange={(e) => setNewAff({ ...newAff, role_type: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                  >
                    <option value="voluntaria">Voluntária</option>
                    <option value="bolsista">Bolsista</option>
                    <option value="docente">Docente</option>
                  </select>
                  <input
                    required
                    placeholder="Semestre (ex.: 2026.2)"
                    value={newAff.semester}
                    onChange={(e) => setNewAff({ ...newAff, semester: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                  />
                  <div>
                    <label className="text-[11px] font-bold text-brand-muted">Data de início</label>
                    <input
                      type="date"
                      required
                      value={newAff.start_date}
                      onChange={(e) => setNewAff({ ...newAff, start_date: e.target.value })}
                      className="mt-0.5 w-full rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-brand-muted">
                      Data de saída (opcional)
                    </label>
                    <input
                      type="date"
                      value={newAff.end_date}
                      onChange={(e) => setNewAff({ ...newAff, end_date: e.target.value })}
                      className="mt-0.5 w-full rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    placeholder="Fonte da bolsa (se houver)"
                    value={newAff.scholarship_source}
                    onChange={(e) => setNewAff({ ...newAff, scholarship_source: e.target.value })}
                    className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-magenta px-5 py-2.5 text-xs font-bold text-white shadow-glow hover:bg-brand-magenta-dark"
                >
                  <Plus className="h-4 w-4" /> Registrar Vínculo
                </button>
              </form>
            </div>

            <div className="space-y-4">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-brand-plum">
                          {m.full_name}
                        </h3>
                        <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-xs font-bold uppercase text-brand-magenta">
                          {m.member_type}
                        </span>
                        {m.is_currently_active && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                            Ativa
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-brand-muted">
                        {m.course} {m.email ? `• ${m.email}` : ""} • Tempo total:{" "}
                        <strong className="text-brand-plum">
                          {m.total_duration_label} ({m.total_days} dias únicos)
                        </strong>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(m.id, m.full_name)}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Excluir
                    </button>
                  </div>

                  {m.affiliations.length > 0 ? (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-brand-plum/10 text-brand-muted">
                            <th className="py-2 pr-4">Vínculo</th>
                            <th className="py-2 pr-4">Semestre</th>
                            <th className="py-2 pr-4">Início</th>
                            <th className="py-2 pr-4">Saída</th>
                            <th className="py-2 pr-4">Duração</th>
                            <th className="py-2 pr-4">Status</th>
                            <th className="py-2 text-right">Ação</th>
                          </tr>
                        </thead>
                        <tbody>
                          {m.affiliations.map((aff) => (
                            <tr key={aff.id} className="border-b border-brand-plum/5">
                              <td className="py-2 pr-4 font-bold text-brand-plum">
                                {ROLE_LABEL[aff.role_type] || aff.role_type}
                              </td>
                              <td className="py-2 pr-4">{aff.semester}</td>
                              <td className="py-2 pr-4">{formatDateBR(aff.start_date)}</td>
                              <td className="py-2 pr-4">
                                {aff.end_date ? formatDateBR(aff.end_date) : "—"}
                              </td>
                              <td className="py-2 pr-4">{aff.duration_days} dias</td>
                              <td className="py-2 pr-4">
                                {aff.is_active ? (
                                  <span className="font-bold text-emerald-700">Ativo</span>
                                ) : (
                                  <span className="text-brand-muted">Encerrado</span>
                                )}
                              </td>
                              <td className="py-2 text-right">
                                {aff.is_active && (
                                  <button
                                    type="button"
                                    onClick={() => handleCloseAffiliation(aff.id)}
                                    className="rounded-full bg-amber-50 px-3 py-1 font-bold text-amber-800 hover:bg-amber-100"
                                  >
                                    Encerrar vínculo
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-brand-muted">Nenhum vínculo cadastrado ainda.</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= ABA: EVENTOS & PARTICIPANTES ================= */}
        {tab === "events" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleCreateEvent}
                className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm"
              >
                <h2 className="font-display text-lg font-bold text-brand-plum">Novo Evento</h2>
                <div className="mt-4 space-y-3">
                  <input
                    required
                    placeholder="Título do evento/oficina"
                    value={newEvent.title}
                    onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                    className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={newEvent.category}
                      onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                      className="rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    >
                      <option value="oficina">Oficina</option>
                      <option value="desplugada">Desplugada</option>
                      <option value="palestra">Palestra</option>
                      <option value="help_hour">Help Hour</option>
                      <option value="evento">Evento</option>
                    </select>
                    <select
                      value={newEvent.status}
                      onChange={(e) => setNewEvent({ ...newEvent, status: e.target.value })}
                      className="rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    >
                      <option value="agendado">Agendado</option>
                      <option value="realizado">Realizado</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="date"
                      value={newEvent.event_date}
                      onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
                      className="rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Local"
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                      className="rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    required
                    rows={3}
                    placeholder="Resumo do evento"
                    value={newEvent.summary}
                    onChange={(e) => setNewEvent({ ...newEvent, summary: e.target.value })}
                    className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-magenta px-5 py-2.5 text-xs font-bold text-white shadow-glow"
                >
                  <Plus className="h-4 w-4" /> Criar Evento
                </button>
              </form>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-3xl border bg-white p-5 shadow-sm transition ${
                    selectedEventId === ev.id
                      ? "border-brand-magenta ring-2 ring-brand-magenta/15"
                      : "border-brand-plum/10"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-brand-plum">{ev.title}</h3>
                      <p className="text-xs text-brand-muted">
                        {formatDateBR(ev.event_date)} • {ev.location || "[EDITAR NO ADMIN]"} •{" "}
                        {ev.participants_count} participante(s)
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedEventId(ev.id)}
                        className="rounded-full bg-brand-blush px-3 py-1.5 text-xs font-bold text-brand-plum hover:bg-brand-magenta hover:text-white"
                      >
                        Participantes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id, ev.title)}
                        className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {selectedEvent && (
                <div className="rounded-3xl border border-brand-magenta/25 bg-white p-6 shadow-soft">
                  <h3 className="font-display text-lg font-bold text-brand-plum">
                    Participantes: {selectedEvent.title}
                  </h3>
                  <form onSubmit={handleAddParticipant} className="mt-4 flex flex-wrap gap-3">
                    <select
                      required
                      value={newParticipant.member_id}
                      onChange={(e) =>
                        setNewParticipant({ ...newParticipant, member_id: e.target.value })
                      }
                      className="flex-1 rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    >
                      <option value="">Selecionar integrante…</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.full_name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={newParticipant.attendance_role}
                      onChange={(e) =>
                        setNewParticipant({ ...newParticipant, attendance_role: e.target.value })
                      }
                      className="rounded-xl border border-brand-plum/20 px-3 py-2 text-sm"
                    >
                      <option value="participante">Participante</option>
                      <option value="organizadora">Organizadora</option>
                      <option value="ministrante">Ministrante</option>
                      <option value="palestrante">Palestrante</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-full bg-brand-plum px-5 py-2 text-xs font-bold text-white hover:bg-brand-magenta"
                    >
                      Adicionar
                    </button>
                  </form>

                  <ul className="mt-4 divide-y divide-brand-plum/10 text-sm">
                    {participants.map((pt) => (
                      <li key={pt.id} className="flex items-center justify-between py-2.5">
                        <span>
                          <strong className="text-brand-plum">{pt.member_name}</strong>{" "}
                          <span className="text-xs text-brand-muted">({pt.attendance_role})</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(pt.member_id)}
                          className="text-xs font-bold text-rose-600 hover:underline"
                        >
                          Remover
                        </button>
                      </li>
                    ))}
                    {participants.length === 0 && (
                      <li className="py-3 text-xs text-brand-muted">
                        Nenhuma participante registrada neste evento ainda.
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= ABA: CMS DA HOME ================= */}
        {tab === "cms" && (
          <div className="space-y-6">
            {cmsSections.map((sec) => {
              const draft = cmsDrafts[sec.section_key] || {};
              return (
                <div
                  key={sec.section_key}
                  className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="rounded-full bg-brand-blush px-3 py-1 text-xs font-bold uppercase tracking-wider text-brand-magenta">
                      Seção: {sec.section_key}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSaveCms(sec.section_key)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-magenta px-4 py-2 text-xs font-bold text-white hover:bg-brand-magenta-dark"
                    >
                      <Save className="h-3.5 w-3.5" /> Salvar alterações
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      placeholder="Título"
                      value={draft.title || ""}
                      onChange={(e) =>
                        setCmsDrafts({
                          ...cmsDrafts,
                          [sec.section_key]: { ...draft, title: e.target.value },
                        })
                      }
                      className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      placeholder="Subtítulo"
                      value={draft.subtitle || ""}
                      onChange={(e) =>
                        setCmsDrafts({
                          ...cmsDrafts,
                          [sec.section_key]: { ...draft, subtitle: e.target.value },
                        })
                      }
                      className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                    />
                    <textarea
                      rows={3}
                      placeholder="Texto principal"
                      value={draft.body || ""}
                      onChange={(e) =>
                        setCmsDrafts({
                          ...cmsDrafts,
                          [sec.section_key]: { ...draft, body: e.target.value },
                        })
                      }
                      className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      placeholder="Texto do botão (CTA)"
                      value={draft.cta_label || ""}
                      onChange={(e) =>
                        setCmsDrafts({
                          ...cmsDrafts,
                          [sec.section_key]: { ...draft, cta_label: e.target.value },
                        })
                      }
                      className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                    />
                    <input
                      placeholder="URL do botão (CTA)"
                      value={draft.cta_url || ""}
                      onChange={(e) =>
                        setCmsDrafts({
                          ...cmsDrafts,
                          [sec.section_key]: { ...draft, cta_url: e.target.value },
                        })
                      }
                      className="rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= ABA: POSTS & ARTIGOS ================= */}
        {tab === "posts" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleCreatePost}
              className="rounded-3xl border border-brand-plum/10 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <h2 className="font-display text-lg font-bold text-brand-plum">
                Nova Publicação / Artigo
              </h2>
              <div className="mt-4 space-y-3">
                <select
                  value={newPost.kind}
                  onChange={(e) => setNewPost({ ...newPost, kind: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                >
                  <option value="post">Post</option>
                  <option value="destaque">Destaque</option>
                  <option value="artigo">Artigo Científico</option>
                </select>
                <input
                  required
                  placeholder="Título"
                  value={newPost.title}
                  onChange={(e) => setNewPost({ ...newPost, title: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                />
                <input
                  placeholder="Autoria"
                  value={newPost.author_label}
                  onChange={(e) => setNewPost({ ...newPost, author_label: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                />
                <input
                  placeholder="Evento / Revista / Canal (opcional)"
                  value={newPost.venue}
                  onChange={(e) => setNewPost({ ...newPost, venue: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                />
                <input
                  placeholder="Link externo (opcional)"
                  value={newPost.external_url}
                  onChange={(e) => setNewPost({ ...newPost, external_url: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Resumo curto"
                  value={newPost.excerpt}
                  onChange={(e) => setNewPost({ ...newPost, excerpt: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                />
                <textarea
                  required
                  rows={4}
                  placeholder="Conteúdo completo"
                  value={newPost.content}
                  onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                  className="w-full rounded-xl border border-brand-plum/20 px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-magenta px-5 py-2.5 text-xs font-bold text-white shadow-glow"
              >
                <Plus className="h-4 w-4" /> Publicar
              </button>
            </form>

            <div className="space-y-4 lg:col-span-7">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-3xl border border-brand-plum/10 bg-white p-5 shadow-sm"
                >
                  <div className="max-w-xl">
                    <span className="rounded-full bg-brand-blush px-2.5 py-0.5 text-[11px] font-bold uppercase text-brand-magenta">
                      {post.kind}
                    </span>
                    <h3 className="mt-2 font-display text-lg font-bold text-brand-plum">
                      {post.title}
                    </h3>
                    <p className="mt-1 text-xs text-brand-muted">{post.excerpt}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(post.id, post.title)}
                    className="rounded-full bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
