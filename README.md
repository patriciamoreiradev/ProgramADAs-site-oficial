# ProgramADAs — Site Oficial (`programadas.decom.ufvjm.edu.br`)

Base oficial da plataforma web do projeto **ProgramADAs**, vinculada ao **Departamento de Computação (DECOM)**, ao curso de **Sistemas de Informação** e ao programa **Meninas Digitais**.

## Arquitetura

- **Banco de Dados:** PostgreSQL 16 (volume persistente)
- **Back-end:** API REST em Python (FastAPI) + SQLAlchemy + autenticação JWT + exportação CSV
- **Front-end:** React + Vite + Tailwind CSS + Framer Motion (mobile-first)
- **Infraestrutura:** Docker Compose atrás de proxy reverso Apache 2 (`programadas.decom.ufvjm.edu.br`)

## Fluxo Git

- `main`: branch estável (sem commits diretos)
- `develop`: branch de integração
- Branches por etapa a partir da `develop` (ex.: `chore/docker-setup`, `feat/database-schema`, `feat/backend-api`, `feat/frontend-landing`, `feat/frontend-admin`) seguindo Conventional Commits.

## Documentação

As instruções detalhadas de configuração local, variáveis de ambiente e deploy na VM do DECOM serão adicionadas nas respectivas etapas (`chore/docker-setup` e `docs/deploy-and-tests`).
