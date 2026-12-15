# Oneiros

[Português](#português) | [English](#english)

---

## Português

Plataforma web bilíngue (**Português** e **Inglês**) de cartografia pessoal e organização de repertório voltada para o registro estruturado de sonhos, símbolos e reflexões.

### Visão Geral e Princípios do Domínio

Diferente de aplicativos que oferecem significados pré-prontos ou interpretações automáticas, o **Oneiros** atua exclusivamente como um espelho objetivo e livre de vieses:

- **Neutralidade estrita:** o sistema não possui dicionários de símbolos pré-cadastrados, não sugere interpretações automáticas nem emite mensagens diagnósticas ou clínicas.
- **Separação física e visual:** o relato descritivo bruto (`rawNarrative`) e as notas posteriores de associação livre (`freeAssociations`) permanecem separados no banco de dados, na API e na interface.
- **Taxonomia própria:** categorias de símbolos, símbolos (com anotações pessoais livres), emoções (com cor hexadecimal) e tags temáticas nascem exclusivamente do cadastro livre de cada usuário.
- **Isolamento estrito por conta:** todas as entidades e consultas são filtradas pelo `user_id` extraído do token JWT autenticado.

### Arquitetura e Stack Tecnológica

| Camada | Tecnologias |
| --- | --- |
| **Frontend** | Angular 22 (Standalone Components, Signals e detecção de mudanças Zoneless), TypeScript, Tailwind CSS 4, `@jsverse/transloco` (`pt-BR` e `en-US`), Cytoscape.js e Vitest |
| **Backend** | Java 25 LTS com Lombok, Spring Boot 4.2 (Spring Framework 7), Spring Security (autenticação stateless JWT), Spring Data JPA com queries SQL nativas (`nativeQuery = true`), Flyway, JUnit 5 e Mockito |
| **Banco de Dados e Infraestrutura** | PostgreSQL 19 (Full Text Search agnóstico de idioma com `tsvector` no dicionário `simple` + índice `GIN`), Docker e Docker Compose |

#### Estrutura do Repositório

```text
Oneiros/
├── backend/              # API REST Spring Boot 4.2, segurança JWT, migrações Flyway e testes JUnit 5 / Mockito
├── frontend/             # Aplicação Angular 22 Zoneless, traduções pt-BR/en-US, Cytoscape.js e testes Vitest
├── docs/                 # Escopo, requisitos, modelagem DBML e diagramas do domínio
├── docker-compose.yml    # Infraestrutura local do PostgreSQL 19 com volume persistente e healthcheck
└── .env.example          # Modelo das variáveis de ambiente do projeto
```

#### Principais Endpoints da API

- **Autenticação e Perfil:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/me`, `PATCH /api/users/me`
- **Taxonomia Pessoal:** `/api/symbol-categories`, `/api/symbols`, `/api/emotions`, `/api/tags` (CRUD completo com paginação e filtros)
- **Entradas (Sonhos e Reflexões):** `GET /api/entries` (busca textual agnóstica de idioma com dicionário `simple` + filtros combinados + paginação cronológica), `GET /api/entries/{id}`, `POST /api/entries`, `PUT /api/entries/{id}`, `PATCH /api/entries/{id}/free-associations`, `DELETE /api/entries/{id}`
- **Cartografia Analítica:** `GET /api/analytics/summary` (indicadores quantitativos, rankings e evolução temporal) e `GET /api/analytics/graph` (nós e arestas de coocorrência calculados via SQL nativo no PostgreSQL 19)

### Variáveis de Ambiente

Copie `.env.example` para `.env` na raiz do repositório e ajuste os valores conforme o ambiente:

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `POSTGRES_DB` | `oneiros` | Nome do banco de dados no container PostgreSQL 19 |
| `POSTGRES_USER` | `oneiros` | Usuário do banco de dados no container |
| `POSTGRES_PASSWORD` | `oneiros` | Senha do banco de dados no container |
| `POSTGRES_PORT` | `5432` | Porta exposta localmente pelo container do PostgreSQL |
| `DB_URL` | `jdbc:postgresql://localhost:5432/oneiros` | URL JDBC utilizada pelo backend Spring Boot |
| `DB_USERNAME` | `oneiros` | Usuário JDBC utilizado pelo backend |
| `DB_PASSWORD` | `oneiros` | Senha JDBC utilizada pelo backend |
| `SERVER_PORT` | `8080` | Porta HTTP da API Spring Boot |
| `JWT_SECRET` | `oneiros-dev-secret-key-...` | Chave secreta HMAC para assinatura JWT (mínimo de 32 bytes; altere em produção) |
| `JWT_EXPIRATION_SECONDS` | `86400` | Tempo de expiração dos tokens JWT em segundos (padrão: 24 horas) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | Origens permitidas para CORS separadas por vírgula |

### Execução Passo a Passo (Docker Compose + Local)

#### Pré-requisitos

- Docker e Docker Compose
- Java 25 LTS e Maven 3.9+
- Node.js 22+ e npm

#### 1. Clonar o repositório e configurar o ambiente

```bash
git clone <url-do-repositorio>
cd Oneiros
cp .env.example .env
```

#### 2. Subir o banco de dados PostgreSQL 19 via Docker Compose

```bash
docker compose up -d
docker compose ps
```

Aguarde o container `oneiros-postgres` atingir o estado `healthy`.

#### 3. Iniciar o backend (Spring Boot + Flyway)

```bash
mvn -f backend/pom.xml spring-boot:run
```

As migrações SQL em `backend/src/main/resources/db/migration` são aplicadas automaticamente pelo Flyway na inicialização. A API ficará disponível em `http://localhost:8080`.

#### 4. Iniciar o frontend (Angular 22)

```bash
npm --prefix frontend install
npm --prefix frontend start
```

Acesse a aplicação em `http://localhost:4200`.

### Execução das Suítes de Testes e Validação

- **Backend (JUnit 5 e Mockito + testes de integração com PostgreSQL 19):**
  ```bash
  mvn -f backend/pom.xml test
  ```
- **Frontend (Vitest):**
  ```bash
  npm --prefix frontend run test -- --watch=false
  ```
- **Build de produção e formatação do Frontend:**
  ```bash
  npm --prefix frontend run build
  npm --prefix frontend run format:check
  ```

### Escopo do MVP

- Autenticação stateless com Spring Security e JWT (armazenamento inicial em `localStorage` no ciclo do MVP)
- Registro, edição, leitura detalhada e exclusão de Sonhos (`dreamSubtype` e `clarityLevel` de 1 a 5) e Reflexões com separação física e visual entre relato bruto e associações livres
- Cadastro completo de taxonomia própria (categorias de símbolos, símbolos com notas pessoais livres, emoções com cor hexadecimal e tags temáticas) com criação rápida inline durante o registro de entradas
- Linha do tempo paginada com busca textual agnóstica de idioma via Full Text Search do PostgreSQL 19 (dicionário `simple`) combinada com filtros múltiplos
- Painel analítico quantitativo, rankings de recorrência, evolução temporal e grafo interativo de coocorrência em Cytoscape.js
- Alternância dinâmica de idioma entre Português (`pt-BR`) e Inglês (`en-US`) sem recarregar a página, com sincronização no perfil autenticado

### Evoluções Planejadas (Pós-MVP)

- Exportação de dossiê em Markdown estruturado (compatível com Obsidian)
- Geração de relatório cronológico de repertório em PDF
- Camada de contexto diurno para cruzamento factual com acontecimentos do dia anterior
- Exploração avançada de subgrafos por grau de conexão
- Evolução na segurança de sessão no frontend (migração do `localStorage` para memória segura ou cookies `HttpOnly` com refresh token)

### Direitos Autorais

Copyright (c) 2026 Mateus de Jesus Santos. Todos os direitos reservados.

Este código é disponibilizado exclusivamente para visualização e avaliação técnica em portfólio. Nenhuma parte deste projeto pode ser copiada, modificada, distribuída ou utilizada comercialmente sem autorização prévia e expressa do autor.

---

## English

Bilingual web platform (**Portuguese** and **English**) for personal cartography and repertoire organization, designed for the structured recording of dreams, symbols, and reflections.

### Project Overview and Domain Principles

Unlike applications that provide preset meanings or automated interpretations, **Oneiros** acts strictly as an objective, bias-free mirror:

- **Strict neutrality:** the system contains no predefined symbol dictionaries, never suggests automated interpretations, and displays no diagnostic or clinical messages.
- **Physical and visual separation:** the raw descriptive narrative (`rawNarrative`) and subsequent free-association notes (`freeAssociations`) remain separated in persistence, in the API, and in the user interface.
- **User-defined taxonomy:** symbol categories, symbols (with free personal notes), emotions (with hexadecimal color), and thematic tags originate exclusively from each user's own entries.
- **Strict account isolation:** every entity and query is scoped by the `user_id` extracted from the authenticated JWT token.

### Architecture and Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Angular 22 (Standalone Components, Signals, and Zoneless change detection), TypeScript, Tailwind CSS 4, `@jsverse/transloco` (`pt-BR` and `en-US`), Cytoscape.js, and Vitest |
| **Backend** | Java 25 LTS with Lombok, Spring Boot 4.2 (Spring Framework 7), Spring Security (stateless JWT auth), Spring Data JPA with native SQL queries (`nativeQuery = true`), Flyway, JUnit 5, and Mockito |
| **Database & Infrastructure** | PostgreSQL 19 (language-agnostic Full Text Search using `tsvector` with the `simple` dictionary + `GIN` index), Docker, and Docker Compose |

#### Repository Layout

```text
Oneiros/
├── backend/              # Spring Boot 4.2 REST API, JWT security, Flyway migrations, and JUnit 5 / Mockito tests
├── frontend/             # Angular 22 Zoneless web app, pt-BR/en-US translations, Cytoscape.js, and Vitest tests
├── docs/                 # Scope, functional/non-functional requirements, DBML schema, and domain diagrams
├── docker-compose.yml    # Local PostgreSQL 19 container with persistent volume and healthcheck
└── .env.example          # Environment variable template
```

#### Main API Endpoints

- **Authentication & Profile:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/users/me`, `PATCH /api/users/me`
- **Personal Taxonomy:** `/api/symbol-categories`, `/api/symbols`, `/api/emotions`, `/api/tags` (full CRUD with pagination and filtering)
- **Entries (Dreams & Reflections):** `GET /api/entries` (language-agnostic full-text search using the `simple` dictionary + combined filters + chronological pagination), `GET /api/entries/{id}`, `POST /api/entries`, `PUT /api/entries/{id}`, `PATCH /api/entries/{id}/free-associations`, `DELETE /api/entries/{id}`
- **Analytical Cartography:** `GET /api/analytics/summary` (quantitative indicators, rankings, and temporal evolution) and `GET /api/analytics/graph` (co-occurrence nodes and weighted edges computed via native SQL in PostgreSQL 19)

### Environment Variables

Copy `.env.example` to `.env` in the repository root and customize values for your environment:

| Variable | Default | Description |
| --- | --- | --- |
| `POSTGRES_DB` | `oneiros` | Database name inside the PostgreSQL 19 container |
| `POSTGRES_USER` | `oneiros` | Database username inside the container |
| `POSTGRES_PASSWORD` | `oneiros` | Database password inside the container |
| `POSTGRES_PORT` | `5432` | Host port mapped to PostgreSQL |
| `DB_URL` | `jdbc:postgresql://localhost:5432/oneiros` | JDBC URL used by the Spring Boot backend |
| `DB_USERNAME` | `oneiros` | JDBC username used by the backend |
| `DB_PASSWORD` | `oneiros` | JDBC password used by the backend |
| `SERVER_PORT` | `8080` | HTTP port for the Spring Boot API |
| `JWT_SECRET` | `oneiros-dev-secret-key-...` | HMAC secret key for JWT signing (at least 32 bytes; replace in production) |
| `JWT_EXPIRATION_SECONDS` | `86400` | JWT expiration time in seconds (default: 24 hours) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:4200` | Comma-separated allowed CORS origins |

### Step-by-Step Setup (Docker Compose + Local)

#### Prerequisites

- Docker and Docker Compose
- Java 25 LTS and Maven 3.9+
- Node.js 22+ and npm

#### 1. Clone the repository and configure environment variables

```bash
git clone <repository-url>
cd Oneiros
cp .env.example .env
```

#### 2. Start PostgreSQL 19 with Docker Compose

```bash
docker compose up -d
docker compose ps
```

Wait until the `oneiros-postgres` container reaches the `healthy` status.

#### 3. Run the backend (Spring Boot + Flyway)

```bash
mvn -f backend/pom.xml spring-boot:run
```

Flyway automatically applies the SQL migrations located in `backend/src/main/resources/db/migration` at startup. The API will listen on `http://localhost:8080`.

#### 4. Run the frontend (Angular 22)

```bash
npm --prefix frontend install
npm --prefix frontend start
```

Open `http://localhost:4200` in your browser.

### Running Tests and Quality Checks

- **Backend (JUnit 5 & Mockito + PostgreSQL 19 integration tests):**
  ```bash
  mvn -f backend/pom.xml test
  ```
- **Frontend (Vitest):**
  ```bash
  npm --prefix frontend run test -- --watch=false
  ```
- **Frontend production build & formatting check:**
  ```bash
  npm --prefix frontend run build
  npm --prefix frontend run format:check
  ```

### MVP Scope

- Stateless authentication with Spring Security and JWT (initial `localStorage` storage during the MVP cycle)
- Creation, editing, focused reading view, and deletion of Dreams (`dreamSubtype` and `clarityLevel` from 1 to 5) and Reflections with physical and visual separation between raw narrative and free associations
- Complete management of personal taxonomy (symbol categories, symbols with free personal notes, emotions with hexadecimal colors, and thematic tags) plus inline creation while writing entries
- Chronological paginated timeline with language-agnostic Full Text Search in PostgreSQL 19 (`simple` dictionary) combined with multi-criteria filters
- Quantitative analytics dashboard, recurrence rankings, temporal evolution, and interactive co-occurrence graph powered by Cytoscape.js
- Dynamic language switching between Portuguese (`pt-BR`) and English (`en-US`) without page reload, synced with the authenticated profile

### Planned Evolutions (Post-MVP)

- Structured Markdown dossier export (compatible with Obsidian)
- Chronological repertoire report generation in PDF
- Diurnal context layer for factual cross-referencing with previous-day events
- Advanced subgraph exploration by connection degree
- Frontend session storage upgrade (migrating from `localStorage` to secure in-memory storage or `HttpOnly` cookies with refresh tokens)

### Copyright

Copyright (c) 2026 Mateus de Jesus Santos. All rights reserved.

This source code is provided exclusively for viewing and technical portfolio evaluation. No part of this project may be copied, modified, distributed, or used commercially without prior express permission from the author.
