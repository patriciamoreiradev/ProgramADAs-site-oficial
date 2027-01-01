# ProgramADAs — Site Oficial (`programadas.decom.ufvjm.edu.br`)

Plataforma web oficial do projeto de extensão **ProgramADAs — Caminhos Femininos na Tecnologia**, vinculada ao **Departamento de Computação (DECOM)**, ao curso de **Sistemas de Informação** e ao programa **Meninas Digitais (SBC)**.



   <img width="800" height="389" alt="ProgramADAs" src="https://github.com/user-attachments/assets/7212e5dc-3bf9-41fe-9365-c47bf3284311" />


## Arquitetura

- **Banco de Dados:** PostgreSQL 16 (volume persistente `programadas_pgdata`, schema idempotente em `database/init.sql`)
- **Back-end:** API REST em Python (FastAPI) + SQLAlchemy 2.0 + autenticação JWT (`bcrypt`) + exportação CSV
- **Front-end:** React 18 + Vite + TypeScript + Tailwind CSS + Framer Motion (mobile-first, servido por Nginx em produção)
- **Infraestrutura:** Docker Compose com portas vinculadas apenas a `127.0.0.1`, atrás de proxy reverso **Apache 2** em `programadas.decom.ufvjm.edu.br`

## Opção A — Ambiente Local Completo (Docker Compose)

1. Copie o arquivo de variáveis de ambiente e preencha os valores reais:
   ```bash
   cp .env.example .env
   ```
   Gere uma chave JWT forte com:
   ```bash
   openssl rand -hex 32
   ```
   Configure `ADMIN_1_*` e `ADMIN_2_*` para o seed automático das docentes no startup da API.

2. Suba todos os serviços:
   ```bash
   docker compose up -d --build
   ```

3. Acesse no navegador:
   - **Site público:** `http://localhost:8080`
   - **Painel Admin (JWT):** `http://localhost:8080/#/admin`
   - **Documentação Swagger da API:** `http://localhost:8000/docs`
   - **Healthcheck da API:** `http://localhost:8000/api/health`
   - **PostgreSQL 16 (local):** `127.0.0.1:5432`

## Opção B — Preview Visual no GitHub Pages (GitHub Actions)

O workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) gera o build estático do front-end com `base` configurado para `/programadas.decom.ufvjm.edu.br/` e **modo preview/demo automático** (quando a API não responde, os dados demonstrativos oficiais são carregados com aviso discreto).

Para ativar em 1 clique:
1. No GitHub, abra **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Todo push na branch `main` (ou execução manual em **Actions → Deploy Front-end Preview to GitHub Pages**) publicará o preview em:
   `https://patriciamoreiradev.github.io/programadas.decom.ufvjm.edu.br/`

## Proxy Reverso Apache 2 (VM do DECOM)

O arquivo [deploy/apache-vhost.conf](deploy/apache-vhost.conf) traz a configuração pronta para o analista de TI do DECOM (`programadas.decom.ufvjm.edu.br`), com HTTP→HTTPS, cabeçalhos de segurança e `ProxyPass` / `ProxyPassReverse`.

## Fluxo Git e Gestão

- `main`: branch estável (sem commits diretos).
- `develop`: branch de integração.
- Branches por etapa a partir da `develop`, usando **Conventional Commits**.
- Acompanhamento via Issues e quadro Kanban no GitHub Projects.
