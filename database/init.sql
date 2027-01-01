-- ==============================================================================
-- ProgramADAs — Schema PostgreSQL 16 (Idempotente)
-- Domínio: programadas.decom.ufvjm.edu.br
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Função utilitária para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------------------------
-- 1. Usuárias Administradoras (Professoras Docentes)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(40)  NOT NULL DEFAULT 'docente'
                    CHECK (role IN ('coordenadora', 'docente')),
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_admin_users_updated_at ON admin_users;
CREATE TRIGGER trg_admin_users_updated_at
    BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Membros (Alunas, Egressas, Docentes, Colaboradoras)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS members (
    id              SERIAL PRIMARY KEY,
    full_name       VARCHAR(180) NOT NULL,
    email           VARCHAR(180) UNIQUE,
    course          VARCHAR(150) DEFAULT 'Sistemas de Informação',
    member_type     VARCHAR(40)  NOT NULL DEFAULT 'aluna'
                    CHECK (member_type IN ('aluna', 'egressa', 'docente', 'colaboradora')),
    bio             TEXT,
    photo_url       VARCHAR(500),
    linkedin_url    VARCHAR(500),
    github_url      VARCHAR(500),
    is_public       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_members_updated_at ON members;
CREATE TRIGGER trg_members_updated_at
    BEFORE UPDATE ON members
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------------------------
-- 3. Vínculos (Voluntária e/ou Bolsista, múltiplos por semestre e retroativos)
--    NÃO há constraint única impedindo dois vínculos no mesmo semestre.
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS affiliations (
    id                  SERIAL PRIMARY KEY,
    member_id           INTEGER      NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    role_type           VARCHAR(30)  NOT NULL
                        CHECK (role_type IN ('voluntaria', 'bolsista', 'docente')),
    semester            VARCHAR(20)  NOT NULL,
    start_date          DATE         NOT NULL,
    end_date            DATE,
    scholarship_source  VARCHAR(150),
    notes               TEXT,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_affiliation_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_affiliations_member_id ON affiliations(member_id);
CREATE INDEX IF NOT EXISTS idx_affiliations_semester  ON affiliations(semester);
CREATE INDEX IF NOT EXISTS idx_affiliations_role_type ON affiliations(role_type);
CREATE INDEX IF NOT EXISTS idx_affiliations_active    ON affiliations(end_date) WHERE end_date IS NULL;

DROP TRIGGER IF EXISTS trg_affiliations_updated_at ON affiliations;
CREATE TRIGGER trg_affiliations_updated_at
    BEFORE UPDATE ON affiliations
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- View auxiliar para tempo total de participação (evita contagem dupla em
-- vínculos simultâneos como Voluntária + Bolsista no mesmo período)
CREATE OR REPLACE VIEW v_member_participation AS
WITH normalized AS (
    SELECT
        member_id,
        role_type,
        start_date,
        end_date,
        daterange(start_date, COALESCE(end_date, CURRENT_DATE), '[]') AS period,
        (COALESCE(end_date, CURRENT_DATE) - start_date) + 1 AS single_days
    FROM affiliations
),
merged AS (
    SELECT
        member_id,
        range_agg(period) AS merged_periods,
        SUM(single_days)::INTEGER AS raw_days,
        MIN(start_date) AS first_start_date,
        BOOL_OR(end_date IS NULL) AS has_active_affiliation,
        MAX(end_date) FILTER (WHERE end_date IS NOT NULL) AS last_end_date,
        COUNT(*)::INTEGER AS affiliations_count,
        ARRAY_AGG(DISTINCT role_type ORDER BY role_type) AS role_types
    FROM normalized
    GROUP BY member_id
),
dedup_days AS (
    SELECT
        m.member_id,
        COALESCE(SUM((upper(r) - lower(r))), 0)::INTEGER AS total_days
    FROM merged m
    CROSS JOIN LATERAL unnest(m.merged_periods) AS r
    GROUP BY m.member_id
)
SELECT
    mem.id AS member_id,
    mem.full_name,
    mem.member_type,
    COALESCE(d.total_days, 0) AS total_days,
    COALESCE(mg.raw_days, 0) AS raw_affiliation_days,
    mg.first_start_date,
    mg.last_end_date,
    COALESCE(mg.has_active_affiliation, FALSE) AS is_currently_active,
    COALESCE(mg.affiliations_count, 0) AS affiliations_count,
    COALESCE(mg.role_types, ARRAY[]::VARCHAR[]) AS role_types
FROM members mem
LEFT JOIN merged mg ON mg.member_id = mem.id
LEFT JOIN dedup_days d ON d.member_id = mem.id;

-- ------------------------------------------------------------------------------
-- 4. Eventos / Oficinas / Help Hour e Participantes
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id                SERIAL PRIMARY KEY,
    title             VARCHAR(220) NOT NULL,
    slug              VARCHAR(240) NOT NULL UNIQUE,
    category          VARCHAR(40)  NOT NULL DEFAULT 'oficina'
                      CHECK (category IN ('oficina', 'palestra', 'desplugada', 'help_hour', 'evento')),
    summary           TEXT         NOT NULL,
    description       TEXT,
    event_date        DATE,
    location          VARCHAR(220),
    image_url         VARCHAR(500),
    registration_url  VARCHAR(500),
    status            VARCHAR(30)  NOT NULL DEFAULT 'agendado'
                      CHECK (status IN ('agendado', 'realizado', 'cancelado')),
    is_published      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_status ON events(status);
CREATE INDEX IF NOT EXISTS idx_events_date   ON events(event_date);

DROP TRIGGER IF EXISTS trg_events_updated_at ON events;
CREATE TRIGGER trg_events_updated_at
    BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS event_participants (
    id               SERIAL PRIMARY KEY,
    event_id         INTEGER     NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    member_id        INTEGER     NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    attendance_role  VARCHAR(40) NOT NULL DEFAULT 'participante'
                     CHECK (attendance_role IN ('participante', 'organizadora', 'ministrante', 'palestrante')),
    notes            TEXT,
    registered_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_event_member UNIQUE (event_id, member_id)
);

CREATE INDEX IF NOT EXISTS idx_event_participants_event  ON event_participants(event_id);
CREATE INDEX IF NOT EXISTS idx_event_participants_member ON event_participants(member_id);

-- ------------------------------------------------------------------------------
-- 5. CMS Simples (Seções Editáveis da Página Inicial)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cms_sections (
    id             SERIAL PRIMARY KEY,
    section_key    VARCHAR(80)  NOT NULL UNIQUE,
    title          VARCHAR(240) NOT NULL,
    subtitle       TEXT,
    body           TEXT         NOT NULL,
    cta_label      VARCHAR(120),
    cta_url        VARCHAR(500),
    image_url      VARCHAR(500),
    metadata_json  JSONB        NOT NULL DEFAULT '{}'::jsonb,
    is_visible     BOOLEAN      NOT NULL DEFAULT TRUE,
    updated_by     INTEGER      REFERENCES admin_users(id) ON DELETE SET NULL,
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_cms_sections_updated_at ON cms_sections;
CREATE TRIGGER trg_cms_sections_updated_at
    BEFORE UPDATE ON cms_sections
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------------------------
-- 6. Posts, Destaques e Artigos
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS posts (
    id               SERIAL PRIMARY KEY,
    kind             VARCHAR(30)  NOT NULL DEFAULT 'post'
                     CHECK (kind IN ('post', 'artigo', 'destaque')),
    title            VARCHAR(260) NOT NULL,
    slug             VARCHAR(260) NOT NULL UNIQUE,
    excerpt          TEXT         NOT NULL,
    content          TEXT         NOT NULL,
    author_label     VARCHAR(220),
    venue            VARCHAR(220),
    external_url     VARCHAR(500),
    cover_image_url  VARCHAR(500),
    published_at     DATE,
    is_featured      BOOLEAN      NOT NULL DEFAULT FALSE,
    is_published     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_kind      ON posts(kind);
CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(is_published);

DROP TRIGGER IF EXISTS trg_posts_updated_at ON posts;
CREATE TRIGGER trg_posts_updated_at
    BEFORE UPDATE ON posts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ==============================================================================
-- Seed Inicial (Apenas dados reais documentados nos arquivos oficiais e
-- placeholders explícitos [EDITAR NO ADMIN] onde faltam informações.)
-- ==============================================================================

-- Seções do CMS
INSERT INTO cms_sections (section_key, title, subtitle, body, cta_label, cta_url, image_url, metadata_json)
VALUES
(
    'hero',
    'Caminhos Femininos na Tecnologia',
    'Projeto de extensão criado em 2018 em Diamantina/MG para apresentar a Computação a meninas do ensino médio e fortalecer a permanência das mulheres na graduação.',
    'O ProgramADAs aproxima jovens da tecnologia com oficinas práticas, computação desplugada, rodas de conversa e acolhimento acadêmico — mostrando que tecnologia também é lugar de mulher.',
    'Conheça nossas ações',
    '#acoes',
    '/media/banner-programadas.png',
    '{"eyebrow": "Projeto de Extensão • Desde 2018", "secondary_cta_label": "Siga @projeto_programadas", "secondary_cta_url": "https://www.instagram.com/projeto_programadas/"}'::jsonb
),
(
    'about',
    'Por trás do nome, existe um propósito',
    'Duas mulheres, duas histórias: da história de Diamantina para a tecnologia.',
    'O ProgramADAs é um projeto de extensão vinculado ao curso de Sistemas de Informação e ao Departamento de Computação (DECOM), parceiro nacional do Programa Meninas Digitais da Sociedade Brasileira de Computação (SBC). Nosso propósito é combater a sub-representação feminina na Computação — atuando tanto nas escolas de ensino médio quanto no acolhimento de alunas da universidade.',
    'Ver Instagram Oficial',
    'https://www.instagram.com/projeto_programadas/',
    '/media/chica-mascote.png',
    '{"highlights": [
        {"title": "Ada Lovelace", "subtitle": "Inspiração no nome", "description": "As três letras finais de ProgramADAs homenageiam Ada Lovelace, pioneira que escreveu em 1843 o primeiro algoritmo de computador."},
        {"title": "Chica da Silva", "subtitle": "Identidade visual", "description": "Nossa personagem une a história de Diamantina ao universo binário, representando força, resistência e protagonismo feminino."}
    ], "identity_credit": "Identidade visual criada em 2018 por Luiz Otávio, aluno pioneiro do projeto."}'::jsonb
),
(
    'actions',
    'Como transformamos curiosidade em pertencimento',
    'Ações práticas, lúdicas e acolhedoras que conectam escolas e universidade.',
    'Atuamos da educação básica à graduação combinando criatividade, resolução de problemas reais e representatividade feminina.',
    NULL,
    NULL,
    NULL,
    '{"items": [
        {"icon": "puzzle", "title": "Computação Desplugada", "description": "Dinâmicas lúdicas sem uso inicial de computadores para estimular pensamento computacional, criatividade e lógica."},
        {"icon": "code", "title": "Oficinas Plugadas", "description": "Minicursos práticos como Scratch, Crie o seu próprio site, HTML e introdução à programação em C++."},
        {"icon": "sparkles", "title": "Eventos e Palestras", "description": "Rodas de conversa e divulgação de mulheres históricas e contemporâneas na tecnologia para ampliar referências."},
        {"icon": "heart", "title": "Help Hour", "description": "Encontro semanal de uma hora para tirar dúvidas, compartilhar vivências e fortalecer a rede de apoio na graduação."}
    ]}'::jsonb
),
(
    'methodology',
    'Nossa Metodologia em 6 Etapas',
    'Um ciclo contínuo de escuta, criação, ação e avaliação em parceria com escolas.',
    'Cada ciclo do ProgramADAs busca compreender o cenário local, desenvolver oficinas com significado e acompanhar o impacto das ações junto às participantes.',
    NULL,
    NULL,
    NULL,
    '{"steps": [
        {"step": "01", "title": "Estado da arte", "description": "Estudo de literatura e práticas de projetos parceiros do Meninas Digitais pelo Brasil."},
        {"step": "02", "title": "Levantamento local", "description": "Questionários com meninas do ensino médio e ingressantes para ouvir crenças e expectativas."},
        {"step": "03", "title": "Divulgação", "description": "Conteúdos, notícias e curiosidades sobre mulheres na Computação nas redes sociais."},
        {"step": "04", "title": "Apresentação nas escolas", "description": "Diálogo direto com coordenações escolares e estudantes interessadas."},
        {"step": "05", "title": "Realização das ações", "description": "Planejamento colaborativo, execução das oficinas/dinâmicas e avaliação."},
        {"step": "06", "title": "Avaliação de impacto", "description": "Escuta ao fim de cada ciclo para medir transformação e aprimorar futuras edições."}
    ]}'::jsonb
),
(
    'contact',
    'Quer levar o ProgramADAs para sua escola ou participar?',
    'Fale com nossa equipe e acompanhe as próximas chamadas e oficinas.',
    '[EDITAR NO ADMIN] Insira aqui os horários do Help Hour, e-mail oficial de contato e orientações para escolas parceiras.',
    'Acessar Instagram',
    'https://www.instagram.com/projeto_programadas/',
    NULL,
    '{"email": "[EDITAR NO ADMIN]", "location": "Diamantina/MG — DECOM / Sistemas de Informação", "instagram": "https://www.instagram.com/projeto_programadas/", "meninas_digitais_url": "https://meninas.sbc.org.br/"}'::jsonb
)
ON CONFLICT (section_key) DO NOTHING;

-- Posts / Destaques / Artigos iniciais (apenas conteúdo real dos PDFs/artes)
INSERT INTO posts (kind, title, slug, excerpt, content, author_label, venue, external_url, cover_image_url, published_at, is_featured, is_published)
VALUES
(
    'artigo',
    'Ações de extensão na formação de mulheres em Computação: um relato de experiência do Ensino Médio ao Mestrado',
    'artigo-csbc-wit-2026-relato-experiencia',
    'Relato de experiência publicado no CSBC 2026 (20º WIT) sobre o impacto do ProgramADAs na trajetória de uma estudante de escola pública até o mestrado em Ciência da Computação.',
    'Publicado no 46º Congresso da Sociedade Brasileira de Computação (CSBC 2026) — 20º Women In Information Technology (WIT 2026), o artigo analisa como ações de extensão baseadas em pensamento computacional, oficinas práticas, mentoria e representatividade feminina contribuem para reduzir a invisibilidade da Computação entre meninas e fortalecer a permanência na área. [EDITAR NO ADMIN] Adicione o link oficial do PDF/anais quando disponível.',
    'Karolina Azevedo, Caroline Queiroz Santos, Maria Lúcia B. Villela, Letícia Machado',
    'CSBC 2026 • 20º WIT (Gramado/RS)',
    NULL,
    '/media/banner-logotipo.png',
    NULL,
    TRUE,
    TRUE
),
(
    'destaque',
    'Por trás do nome: Ada Lovelace e Chica da Silva',
    'historia-ada-lovelace-chica-da-silva',
    'Conheça a inspiração que une a primeira programadora da história e um ícone de força e resistência de Diamantina na identidade do ProgramADAs.',
    'O "ADA" de ProgramADAs homenageia Ada Lovelace, autora do primeiro algoritmo pensado para ser processado por uma máquina em 1843. Já a mascote criada em 2018 por Luiz Otávio é inspirada em Chica da Silva, figura histórica de Diamantina/MG, unindo ancestralidade, cultura local e código binário para inspirar meninas a ocupar espaços na tecnologia.',
    'Equipe ProgramADAs',
    'Instagram @projeto_programadas',
    'https://www.instagram.com/projeto_programadas/',
    '/media/chica-mascote.png',
    NULL,
    TRUE,
    TRUE
),
(
    'post',
    'Acompanhe o dia a dia das ações no Instagram oficial',
    'acompanhe-instagram-programadas',
    'Chamadas para oficinas, dicas de estudo, histórias de mulheres na tecnologia e bastidores do Help Hour publicados diretamente pela equipe.',
    'Nosso canal oficial de comunicação é o @projeto_programadas no Instagram. [EDITAR NO ADMIN] Cadastre aqui os novos destaques, posts e novidades conforme forem publicados pela equipe.',
    'Equipe ProgramADAs',
    'Instagram @projeto_programadas',
    'https://www.instagram.com/projeto_programadas/',
    '/media/banner-programadas.png',
    NULL,
    FALSE,
    TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- Eventos / frentes recorrentes (sem datas fictícias!)
INSERT INTO events (title, slug, category, summary, description, event_date, location, status, is_published)
VALUES
(
    'Help Hour — Encontro Semanal de Apoio',
    'help-hour-semanal',
    'help_hour',
    'Momento semanal de uma hora para alunas tirarem dúvidas sobre disciplinas, trocarem experiências e fortalecerem a rede de apoio.',
    '[EDITAR NO ADMIN] Informe o dia da semana, horário e sala atual do Help Hour.',
    NULL,
    '[EDITAR NO ADMIN]',
    'agendado',
    TRUE
),
(
    'Oficina de Computação Desplugada nas Escolas',
    'oficina-computacao-desplugada',
    'desplugada',
    'Atividades lúdicas que apresentam lógica, algoritmos e pensamento computacional antes mesmo do contato com o código.',
    '[EDITAR NO ADMIN] Registre aqui a próxima escola parceira, data e participantes da edição.',
    NULL,
    '[EDITAR NO ADMIN]',
    'agendado',
    TRUE
)
ON CONFLICT (slug) DO NOTHING;

-- Docentes coordenadoras reais citadas na documentação oficial (sem datas fictícias)
INSERT INTO members (full_name, email, course, member_type, bio, is_public)
SELECT 'Caroline Queiroz Santos', NULL, 'Sistemas de Informação • DECOM', 'docente',
       'Professora orientadora e coordenadora do ProgramADAs. [EDITAR NO ADMIN] Complete biografia, e-mail e links.', TRUE
WHERE NOT EXISTS (SELECT 1 FROM members WHERE full_name = 'Caroline Queiroz Santos');

INSERT INTO members (full_name, email, course, member_type, bio, is_public)
SELECT 'Kattiana Fernandes Constantino', NULL, 'Sistemas de Informação • DECOM', 'docente',
       'Docente vinculada ao projeto ProgramADAs. [EDITAR NO ADMIN] Complete biografia, e-mail e links.', TRUE
WHERE NOT EXISTS (SELECT 1 FROM members WHERE full_name = 'Kattiana Fernandes Constantino');
