# ProgramADAs — Site Oficial (`programadas.decom.ufvjm.edu.br`)

Plataforma web oficial do projeto **ProgramADAs**, vinculada ao **Departamento de Computação (DECOM)**, ao curso de **Sistemas de Informação** e ao programa **Meninas Digitais**.

## Arquitetura

- **Banco de Dados:** PostgreSQL 16 (volume persistente `programadas_pgdata`)
- **Back-end:** API REST em Python (FastAPI) + SQLAlchemy + autenticação JWT + exportação CSV
- **Front-end:** React + Vite + Tailwind CSS + Framer Motion (mobile-first, servido por Nginx em produção)
- **Infraestrutura:** Docker Compose com portas vinculadas apenas a `127.0.0.1`, atrás de proxy reverso **Apache 2** em `programadas.decom.ufvjm.edu.br`

## Estrutura Inicial

```text
.
├── backend/              # Dockerfile e API FastAPI (Issue #3)
├── database/             # init.sql para PostgreSQL 16 (Issue #2)
├── deploy/
│   └── apache-vhost.conf # Exemplo de VirtualHost Apache 2 (proxy reverso + SSL)
├── frontend/             # Dockerfile, nginx.conf e app React/Vite (Issues #5 e #6)
├── .env.example          # Modelo de variáveis de ambiente
├── docker-compose.yml    # Orquestração PostgreSQL + FastAPI + Front-end
└── README.md
```

## Configuração Rápida (Docker Compose)

1. Copie o arquivo de variáveis de ambiente e preencha os valores reais:
   ```bash
   cp .env.example .env
   ```
   Gere uma chave JWT forte com:
   ```bash
   openssl rand -hex 32
   ```

2. Valide a configuração do Compose:
   ```bash
   docker compose config
   ```

3. Quando os serviços de back-end e front-end estiverem concluídos (Issues #2–#6), suba a stack:
   ```bash
   docker compose up -d --build
   ```

## Proxy Reverso Apache 2 (VM do DECOM)

O arquivo [deploy/apache-vhost.conf](deploy/apache-vhost.conf) traz a configuração pronta para entregar ao analista de TI do DECOM:
- Redirecionamento automático de HTTP (`:80`) para HTTPS (`:443`).
- Encaminhamento de `/api/` para `http://127.0.0.1:8000/api/` (FastAPI).
- Encaminhamento de `/` para `http://127.0.0.1:8080/` (Front-end Nginx).
- Cabeçalhos de segurança e suporte a `X-Forwarded-Proto` / `X-Forwarded-Port`.

## Fluxo Git e Gestão

- `main`: branch estável (sem commits diretos).
- `develop`: branch de integração.
- Branches por etapa a partir da `develop` (ex.: `chore/docker-setup`, `feat/database-schema`, `feat/backend-api`, `feat/frontend-landing`, `feat/frontend-admin`), usando **Conventional Commits**.
- Acompanhamento via Issues e quadro Kanban no GitHub Projects.
