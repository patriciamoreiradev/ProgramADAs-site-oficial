import type { CmsSection, EventItem, MemberPublic, PostItem, PublicStats } from "../types";

const NOW_ISO = new Date().toISOString();

export const DEMO_STATS: PublicStats = {
  total_members: 2,
  active_members: 2,
  total_egressas: 0,
  total_docentes: 2,
  active_affiliations: 0,
  total_events: 2,
  realized_events: 0,
  total_posts: 3,
  total_articles: 1,
  total_participations: 0,
  founded_year: 2018,
};

export const DEMO_CMS: CmsSection[] = [
  {
    id: 1,
    section_key: "hero",
    title: "Caminhos Femininos na Tecnologia",
    subtitle:
      "Projeto de extensão criado em 2018 em Diamantina/MG para apresentar a Computação a meninas do ensino médio e fortalecer a permanência das mulheres na graduação.",
    body: "O ProgramADAs aproxima jovens da tecnologia com oficinas práticas, computação desplugada, rodas de conversa e acolhimento acadêmico — mostrando que tecnologia também é lugar de mulher.",
    cta_label: "Conheça nossas ações",
    cta_url: "#acoes",
    image_url: "/media/banner-programadas.png",
    metadata_json: {
      eyebrow: "Projeto de Extensão • Desde 2018",
      secondary_cta_label: "Siga @projeto_programadas",
      secondary_cta_url: "https://www.instagram.com/projeto_programadas/",
    },
    is_visible: true,
    updated_at: NOW_ISO,
  },
  {
    id: 2,
    section_key: "about",
    title: "Por trás do nome, existe um propósito",
    subtitle: "Duas mulheres, duas histórias: da história de Diamantina para a tecnologia.",
    body: "O ProgramADAs é um projeto de extensão vinculado ao curso de Sistemas de Informação e ao Departamento de Computação (DECOM), parceiro nacional do Programa Meninas Digitais da Sociedade Brasileira de Computação (SBC). Nosso propósito é combater a sub-representação feminina na Computação — atuando tanto nas escolas de ensino médio quanto no acolhimento de alunas da universidade.",
    cta_label: "Ver Instagram Oficial",
    cta_url: "https://www.instagram.com/projeto_programadas/",
    image_url: "/media/chica-mascote.png",
    metadata_json: {
      highlights: [
        {
          title: "Ada Lovelace",
          subtitle: "Inspiração no nome",
          description:
            "As três letras finais de ProgramADAs homenageiam Ada Lovelace, pioneira que escreveu em 1843 o primeiro algoritmo de computador.",
        },
        {
          title: "Chica da Silva",
          subtitle: "Identidade visual",
          description:
            "Nossa personagem une a história de Diamantina ao universo binário, representando força, resistência e protagonismo feminino.",
        },
      ],
      identity_credit: "Identidade visual criada em 2018 por Luiz Otávio, aluno pioneiro do projeto.",
    },
    is_visible: true,
    updated_at: NOW_ISO,
  },
  {
    id: 3,
    section_key: "actions",
    title: "Como transformamos curiosidade em pertencimento",
    subtitle: "Ações práticas, lúdicas e acolhedoras que conectam escolas e universidade.",
    body: "Atuamos da educação básica à graduação combinando criatividade, resolução de problemas reais e representatividade feminina.",
    cta_label: null,
    cta_url: null,
    image_url: null,
    metadata_json: {
      items: [
        {
          icon: "puzzle",
          title: "Computação Desplugada",
          description:
            "Dinâmicas lúdicas sem uso inicial de computadores para estimular pensamento computacional, criatividade e lógica.",
        },
        {
          icon: "code",
          title: "Oficinas Plugadas",
          description:
            "Minicursos práticos como Scratch, Crie o seu próprio site, HTML e introdução à programação em C++.",
        },
        {
          icon: "sparkles",
          title: "Eventos e Palestras",
          description:
            "Rodas de conversa e divulgação de mulheres históricas e contemporâneas na tecnologia para ampliar referências.",
        },
        {
          icon: "heart",
          title: "Help Hour",
          description:
            "Encontro semanal de uma hora para tirar dúvidas, compartilhar vivências e fortalecer a rede de apoio na graduação.",
        },
      ],
    },
    is_visible: true,
    updated_at: NOW_ISO,
  },
  {
    id: 4,
    section_key: "methodology",
    title: "Nossa Metodologia em 6 Etapas",
    subtitle: "Um ciclo contínuo de escuta, criação, ação e avaliação em parceria com escolas.",
    body: "Cada ciclo do ProgramADAs busca compreender o cenário local, desenvolver oficinas com significado e acompanhar o impacto das ações junto às participantes.",
    cta_label: null,
    cta_url: null,
    image_url: null,
    metadata_json: {
      steps: [
        {
          step: "01",
          title: "Estado da arte",
          description:
            "Estudo de literatura e práticas de projetos parceiros do Meninas Digitais pelo Brasil.",
        },
        {
          step: "02",
          title: "Levantamento local",
          description:
            "Questionários com meninas do ensino médio e ingressantes para ouvir crenças e expectativas.",
        },
        {
          step: "03",
          title: "Divulgação",
          description:
            "Conteúdos, notícias e curiosidades sobre mulheres na Computação nas redes sociais.",
        },
        {
          step: "04",
          title: "Apresentação nas escolas",
          description: "Diálogo direto com coordenações escolares e estudantes interessadas.",
        },
        {
          step: "05",
          title: "Realização das ações",
          description: "Planejamento colaborativo, execução das oficinas/dinâmicas e avaliação.",
        },
        {
          step: "06",
          title: "Avaliação de impacto",
          description:
            "Escuta ao fim de cada ciclo para medir transformação e aprimorar futuras edições.",
        },
      ],
    },
    is_visible: true,
    updated_at: NOW_ISO,
  },
  {
    id: 5,
    section_key: "contact",
    title: "Quer levar o ProgramADAs para sua escola ou participar?",
    subtitle: "Fale com nossa equipe e acompanhe as próximas chamadas e oficinas.",
    body: "[EDITAR NO ADMIN] Insira aqui os horários do Help Hour, e-mail oficial de contato e orientações para escolas parceiras.",
    cta_label: "Acessar Instagram",
    cta_url: "https://www.instagram.com/projeto_programadas/",
    image_url: null,
    metadata_json: {
      email: "[EDITAR NO ADMIN]",
      location: "Diamantina/MG — DECOM / Sistemas de Informação",
      instagram: "https://www.instagram.com/projeto_programadas/",
      meninas_digitais_url: "https://meninas.sbc.org.br/",
    },
    is_visible: true,
    updated_at: NOW_ISO,
  },
];

export const DEMO_POSTS: PostItem[] = [
  {
    id: 1,
    kind: "artigo",
    title:
      "Ações de extensão na formação de mulheres em Computação: um relato de experiência do Ensino Médio ao Mestrado",
    slug: "artigo-csbc-wit-2026-relato-experiencia",
    excerpt:
      "Relato de experiência publicado no CSBC 2026 (20º WIT) sobre o impacto do ProgramADAs na trajetória de uma estudante de escola pública até o mestrado em Ciência da Computação.",
    content:
      "Publicado no 46º Congresso da Sociedade Brasileira de Computação (CSBC 2026) — 20º Women In Information Technology (WIT 2026), o artigo analisa como ações de extensão baseadas em pensamento computacional, oficinas práticas, mentoria e representatividade feminina contribuem para reduzir a invisibilidade da Computação entre meninas e fortalecer a permanência na área. [EDITAR NO ADMIN] Adicione o link oficial do PDF/anais quando disponível.",
    author_label:
      "Karolina Azevedo, Caroline Queiroz Santos, Maria Lúcia B. Villela, Letícia Machado",
    venue: "CSBC 2026 • 20º WIT (Gramado/RS)",
    external_url: null,
    cover_image_url: "/media/banner-logotipo.png",
    published_at: null,
    is_featured: true,
    is_published: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: 2,
    kind: "destaque",
    title: "Por trás do nome: Ada Lovelace e Chica da Silva",
    slug: "historia-ada-lovelace-chica-da-silva",
    excerpt:
      "Conheça a inspiração que une a primeira programadora da história e um ícone de força e resistência de Diamantina na identidade do ProgramADAs.",
    content:
      'O "ADA" de ProgramADAs homenageia Ada Lovelace, autora do primeiro algoritmo pensado para ser processado por uma máquina em 1843. Já a mascote criada em 2018 por Luiz Otávio é inspirada em Chica da Silva, figura histórica de Diamantina/MG, unindo ancestralidade, cultura local e código binário para inspirar meninas a ocupar espaços na tecnologia.',
    author_label: "Equipe ProgramADAs",
    venue: "Instagram @projeto_programadas",
    external_url: "https://www.instagram.com/projeto_programadas/",
    cover_image_url: "/media/chica-mascote.png",
    published_at: null,
    is_featured: true,
    is_published: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: 3,
    kind: "post",
    title: "Acompanhe o dia a dia das ações no Instagram oficial",
    slug: "acompanhe-instagram-programadas",
    excerpt:
      "Chamadas para oficinas, dicas de estudo, histórias de mulheres na tecnologia e bastidores do Help Hour publicados diretamente pela equipe.",
    content:
      "Nosso canal oficial de comunicação é o @projeto_programadas no Instagram. [EDITAR NO ADMIN] Cadastre aqui os novos destaques, posts e novidades conforme forem publicados pela equipe.",
    author_label: "Equipe ProgramADAs",
    venue: "Instagram @projeto_programadas",
    external_url: "https://www.instagram.com/projeto_programadas/",
    cover_image_url: "/media/banner-programadas.png",
    published_at: null,
    is_featured: false,
    is_published: true,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export const DEMO_EVENTS: EventItem[] = [
  {
    id: 1,
    title: "Help Hour — Encontro Semanal de Apoio",
    slug: "help-hour-semanal",
    category: "help_hour",
    summary:
      "Momento semanal de uma hora para alunas tirarem dúvidas sobre disciplinas, trocarem experiências e fortalecerem a rede de apoio.",
    description: "[EDITAR NO ADMIN] Informe o dia da semana, horário e sala atual do Help Hour.",
    event_date: null,
    location: "[EDITAR NO ADMIN]",
    image_url: null,
    registration_url: null,
    status: "agendado",
    is_published: true,
    participants_count: 0,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
  {
    id: 2,
    title: "Oficina de Computação Desplugada nas Escolas",
    slug: "oficina-computacao-desplugada",
    category: "desplugada",
    summary:
      "Atividades lúdicas que apresentam lógica, algoritmos e pensamento computacional antes mesmo do contato com o código.",
    description:
      "[EDITAR NO ADMIN] Registre aqui a próxima escola parceira, data e participantes da edição.",
    event_date: null,
    location: "[EDITAR NO ADMIN]",
    image_url: null,
    registration_url: null,
    status: "agendado",
    is_published: true,
    participants_count: 0,
    created_at: NOW_ISO,
    updated_at: NOW_ISO,
  },
];

export const DEMO_MEMBERS: MemberPublic[] = [
  {
    id: 1,
    full_name: "Caroline Queiroz Santos",
    course: "Sistemas de Informação • DECOM",
    member_type: "docente",
    bio: "Professora orientadora e coordenadora do ProgramADAs. [EDITAR NO ADMIN] Complete biografia, e-mail e links.",
    photo_url: null,
    linkedin_url: null,
    github_url: null,
    total_days: 0,
    total_duration_label: "Vínculo: [EDITAR NO ADMIN]",
    is_currently_active: true,
    role_types: ["docente"],
    first_start_date: null,
  },
  {
    id: 2,
    full_name: "Kattiana Fernandes Constantino",
    course: "Sistemas de Informação • DECOM",
    member_type: "docente",
    bio: "Docente vinculada ao projeto ProgramADAs. [EDITAR NO ADMIN] Complete biografia, e-mail e links.",
    photo_url: null,
    linkedin_url: null,
    github_url: null,
    total_days: 0,
    total_duration_label: "Vínculo: [EDITAR NO ADMIN]",
    is_currently_active: true,
    role_types: ["docente"],
    first_start_date: null,
  },
];
