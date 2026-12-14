# Oneiros

[Português](#português) | [English](#english)

---

## Português

Plataforma web bilíngue (Português e Inglês) de cartografia pessoal e organização de repertório voltada para o registro estruturado de sonhos, símbolos e reflexões.

### Proposta e Princípios

Diferente de ferramentas que sugerem significados prontos ou interpretações automáticas, o **Oneiros** atua como um espelho objetivo e livre de vieses. O sistema não tira conclusões pelo usuário nem substitui o olhar clínico, mas separa fisicamente o relato descritivo bruto das notas posteriores de associação livre. A partir disso, cada pessoa constrói sua própria taxonomia de símbolos, emoções e temas, visualizando recorrências e redes de conexão ao longo do tempo, seja para autoconhecimento, seja como base estruturada para acompanhamento profissional.

### Stack Tecnológica

- **Frontend:** Angular 22 (Zoneless, Standalone Components e Signals), TypeScript, Tailwind CSS 4, i18n (PT e EN), Cytoscape.js, Vitest
- **Backend:** Java 25 LTS, Spring Boot 4.2 (Spring Framework 7), Spring Security (JWT), Spring Data JPA, Flyway, JUnit 5, Mockito
- **Banco de Dados e Infraestrutura:** PostgreSQL 19 (Full Text Search bilíngue com índices GIN), Docker, Docker Compose

### Escopo do MVP

- Autenticação stateless com Spring Security e JWT
- Registro estruturado de Sonhos e Reflexões com separação entre narrativa bruta e associações livres
- Catálogo livre de categorias, símbolos, emoções e tags definido pelo próprio usuário
- Busca textual indexada em Português e Inglês combinada com filtros múltiplos e paginação cronológica
- Painel quantitativo de recorrência, linha do tempo e grafo interativo de coocorrência
- Interface completa com alternância dinâmica entre Português e Inglês

### Evoluções Planejadas (Pós MVP)

- Exportação de dossiê em Markdown estruturado (compatível com Obsidian)
- Geração de relatório cronológico de repertório em PDF
- Camada de contexto diurno para cruzamento factual com acontecimentos do dia anterior
- Exploração avançada de subgrafos por grau de conexão
- Evolução no armazenamento de sessão no frontend (migração do localStorage para memória ou cache seguro ou cookies HttpOnly com refresh token)

### Direitos Autorais

Copyright (c) 2026 Mateus de Jesus Santos. Todos os direitos reservados.

Este código é disponibilizado exclusivamente para visualização e avaliação técnica em portfólio. Nenhuma parte deste projeto pode ser copiada, modificada, distribuída ou utilizada comercialmente sem autorização prévia e expressa do autor.

---

## English

Bilingual web platform (Portuguese and English) for personal cartography and repertoire organization, designed for the structured recording of dreams, symbols, and reflections.

### Purpose and Core Principles

Unlike tools that suggest predefined meanings or automated interpretations, **Oneiros** acts as an objective, bias-free mirror. The system neither draws conclusions for the user nor replaces clinical analysis, instead physically separating the raw descriptive narrative from subsequent free-association notes. From there, each person builds their own taxonomy of symbols, emotions, and themes, visualizing recurrences and connection networks over time, whether for self-knowledge or as an organized repertoire to support professional guidance.

### Tech Stack

- **Frontend:** Angular 22 (Zoneless, Standalone Components, and Signals), TypeScript, Tailwind CSS 4, i18n (PT and EN), Cytoscape.js, Vitest
- **Backend:** Java 25 LTS, Spring Boot 4.2 (Spring Framework 7), Spring Security (JWT), Spring Data JPA, Flyway, JUnit 5, Mockito
- **Database and Infrastructure:** PostgreSQL 19 (Bilingual Full Text Search with GIN indexes), Docker, Docker Compose

### MVP Scope

- Stateless authentication with Spring Security and JWT
- Structured logging of Dreams and Reflections separating raw narrative from free associations
- User-defined catalog of categories, symbols, emotions, and tags
- Indexed full-text search in Portuguese and English combined with multi-criteria filters and chronological pagination
- Quantitative recurrence dashboard, timeline, and interactive co-occurrence graph
- Full interface with dynamic switching between Portuguese and English

### Planned Evolutions (Post-MVP)

- Structured Markdown dossier export (compatible with Obsidian)
- Chronological repertoire report generation in PDF
- Diurnal context layer for factual cross-referencing with previous-day events
- Advanced subgraph exploration by connection degree
- Frontend session storage upgrade (migrating from localStorage to secure in-memory cache or HttpOnly cookies with refresh tokens)

### Copyright

Copyright (c) 2026 Mateus de Jesus Santos. All rights reserved.

This source code is provided exclusively for viewing and technical portfolio evaluation. No part of this project may be copied, modified, distributed, or used commercially without prior express permission from the author.
