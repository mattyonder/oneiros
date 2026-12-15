# Oneiros, Escopo e Requisitos do Projeto

## 1. Visão Geral e Propósito

- **Significado do Nome:** A escolha do nome Oneiros tem origem no grego antigo, termo que significa literalmente sonho e que, na mitologia clássica, designava as personificações dos sonhos. A palavra cria uma ponte direta com as raízes históricas da filosofia e da psicologia profunda, unindo a profundidade simbólica dos relatos pessoais com a precisão de uma arquitetura de software moderna.
- **Proposta da Aplicação:** O Oneiros é uma plataforma bilíngue (Português e Inglês) de cartografia pessoal e organização de repertório voltada para o registro estruturado de sonhos, símbolos e reflexões. Diferente de aplicativos que sugerem significados prontos ou interpretações automáticas, o sistema atua como um espelho objetivo e livre de vieses. O sistema não tira conclusões pelo usuário nem substitui o olhar clínico, mas separa o relato descritivo bruto das notas posteriores de associação livre, permitindo que cada pessoa construa sua própria taxonomia e visualize recorrências e conexões em grafos interativos, servindo tanto para autoconhecimento quanto como base organizada de repertório para acompanhamento com um profissional da área.

## 2. Stack Tecnológica (Versões Mais Recentes e LTS)

- **Frontend:** Angular 22 (versão ativa mais recente, com suporte a Angular 21 LTS, Standalone Components, Signals e detecção de mudanças Zoneless), TypeScript, Tailwind CSS 4, biblioteca de internacionalização (Transloco ou ngx-translate), biblioteca de grafos interativos (Cytoscape.js) e Vitest (ou Jest) para testes unitários.

* **Backend:** Java 25 LTS com Lombok, Spring Boot 4.2 (baseado no Spring Framework 7), Spring Security com autenticação stateless JWT, Spring Data JPA com prioridade para queries SQL nativas (`nativeQuery = true`), Flyway para migrações e JUnit 5 com Mockito.
* **Banco de Dados e Infraestrutura:** PostgreSQL 19 (versão estável mais recente, com Full Text Search nativo agnóstico de idioma utilizando o dicionário `simple` e índices GIN) e Docker com Docker Compose.

## 3. Divisão de Escopo

### MVP Inicial (Ciclo 1)

- Cadastro e autenticação stateless de usuários com Spring Security e JWT (armazenamento inicial do token em localStorage no frontend).
- Registro estruturado de entradas divididas em Sonhos (com subtipo e nível de clareza de 1 a 5) e Reflexões, separando fisicamente o relato descritivo bruto das notas de associação livre.
- Taxonomia definida pelo usuário: cadastro livre de categorias de símbolos, símbolos e arquétipos (com notas pessoais), emoções predominantes (com cor identificadora) e tags temáticas, com cadastro rápido inline durante a escrita.
- Busca textual indexada no PostgreSQL utilizando o dicionário `simple` agnóstico de idioma combinada com filtros múltiplos e paginação cronológica.
- Painel quantitativo de recorrência, linha do tempo e grafo interativo de coocorrência entre símbolos, emoções e tags.
- Interface completa em Português e Inglês com alternância dinâmica de idioma.

### Atualizações Pós MVP (Ciclos Futuros)

- Exportação de dossiê em formato Markdown estruturado, pronto para uso em ferramentas de notas como o Obsidian.
- Geração de relatório cronológico de repertório em PDF para facilitar o compartilhamento com profissionais da área.
- Camada de contexto diurno para registrar acontecimentos e leituras do dia anterior e cruzá-los com os temas das entradas.
- Exploração avançada de subgrafos com isolamento de nós específicos e expansão de conexões de primeiro e segundo grau.
- Evolução na segurança de sessão no frontend, migrando o armazenamento do token JWT do localStorage para memória ou cache seguro ou cookies HttpOnly com refresh token.

## 4. Requisitos Funcionais (RF)

### Módulo de Autenticação, Perfil e Idioma (MVP)

- **RF01 (Cadastro de Usuário):** Permitir o registro de novos usuários informando nome, e-mail único e senha forte.
- **RF02 (Autenticação Stateless):** Autenticar usuários via e-mail e senha, retornando um token JWT válido para acesso às rotas protegidas.
- **RF03 (Gestão Básica de Perfil):** Permitir que o usuário autenticado visualize e atualize seu nome de exibição, sua senha e seu idioma preferido.
- **RF04 (Alternância de Idioma na Interface):** Disponibilizar seletor de idioma (Português e Inglês) alternando todos os rótulos, menus e mensagens sem recarregar a página e persistindo a preferência.

### Módulo de Entradas, Sonhos e Reflexões (MVP)

- **RF05 (Criação de Entrada):** Permitir registrar uma nova entrada escolhendo o tipo principal (Sonho ou Reflexão), título, data do ocorrido e relato descritivo.
- **RF06 (Atributos Específicos de Sonho):** Permitir classificar a natureza do sonho (comum, recorrente, lúcido, pesadelo ou fragmento) e registrar o nível de clareza da lembrança de 1 a 5 quando o tipo for Sonho.
- **RF07 (Separação de Associação Livre):** Disponibilizar campo dedicado e separado do relato bruto para notas e associações livres posteriores, preservando a integridade da narrativa original.
- **RF08 (Edição e Exclusão de Entradas):** Permitir editar conteúdo, metadados e vínculos das entradas, bem como excluí-las permanentemente.
- **RF09 (Leitura Detalhada):** Exibir visualização focada na leitura apresentando separadamente o relato descritivo, as notas de associação livre e todos os elementos vinculados.

### Módulo de Taxonomia Própria (MVP)

- **RF10 (Categorias Personalizadas de Símbolos):** Permitir criar, editar e remover categorias organizacionais próprias para símbolos.
- **RF11 (Catálogo Livre de Símbolos e Arquétipos):** Permitir cadastrar símbolos informando nome, categoria vinculada e anotações pessoais livres, sem significados pré cadastrados pelo sistema.

* **RNF12 (Uso de Lombok e Queries Nativas nos Repositórios):** O código Java do backend deve utilizar a biblioteca Lombok para redução de boilerplate nas entidades e classes de serviço, além de optar por consultas SQL nativas (`@Query` com `nativeQuery = true`) nos repositórios para controle direto sobre o SQL executado no PostgreSQL 19.* **RNF12 (Uso de Lombok e Queries Nativas nos Repositórios):** O código Java do backend deve utilizar a biblioteca Lombok para redução de boilerplate nas entidades e classes de serviço, além de optar por consultas SQL nativas (`@Query` com `nativeQuery = true`) nos repositórios para controle direto sobre o SQL executado no PostgreSQL 19.

- **RF13 (Catálogo de Emoções e Tags Temáticas):** Permitir criar e gerenciar emoções predominantes (com cor hexadecimal) e tags temáticas livres.
- **RF14 (Associação Múltipla):** Permitir vincular múltiplos símbolos, emoções e tags a uma mesma entrada.

### Módulo de Busca Textual e Filtros Combinados (MVP)

- **RF15 (Busca Textual Indexada):** Permitir pesquisar entradas por palavras-chave no título, relato descritivo e notas de associação livre utilizando Full Text Search agnóstico de idioma (dicionário `simple`).
- **RF16 (Filtros Combinados e Paginação):** Combinar busca textual com filtros por tipo de entrada, subtipo de sonho, símbolo, categoria, emoção, tag e intervalo de datas, retornando resultados paginados cronologicamente.

### Módulo de Cartografia Visual e Recorrência (MVP)

- **RF17 (Painel Quantitativo de Recorrência):** Exibir indicadores objetivos contendo total de entradas, distribuição entre sonhos e reflexões e ranking dos símbolos, emoções e tags mais frequentes.
- **RF18 (Linha do Tempo Cronológica):** Exibir evolução temporal de registros e frequência de aparição de elementos ao longo das semanas ou meses.
- **RF19 (Grafo Interativo de Conexões):** Renderizar grafo interativo onde os nós representam símbolos, emoções e tags e as arestas representam a coocorrência entre eles nas mesmas entradas, ajustando tamanho e espessura conforme a frequência.

### Requisitos Funcionais, Atualizações Pós MVP

- **RF20 (Exportação de Dossiê em Markdown) [Pós MVP]:** Exportar entrada individual ou conjunto filtrado em formato Markdown estruturado compatível com Obsidian.
- **RF21 (Geração de Relatório de Repertório em PDF) [Pós MVP]:** Gerar relatório cronológico em PDF com relatos, notas de associação e estatísticas de recorrência para acompanhamento profissional.
- **RF22 (Camada de Contexto Diurno) [Pós MVP]:** Adicionar bloco opcional nas entradas de sonho para registrar acontecimentos e estados do dia anterior, cruzando-os no grafo.
- **RF23 (Exploração Avançada de Subgrafos) [Pós MVP]:** Isolar um nó específico no grafo para expandir suas conexões de primeiro e segundo grau dentro de um recorte temporal.

## 5. Requisitos Não Funcionais (RNF)

- **RNF01 (Isolamento Estrito de Dados):** Todas as consultas e operações de escrita na API devem filtrar registros pelo identificador do usuário extraído do token JWT.
- **RNF02 (Segurança de Credenciais):** Senhas armazenadas exclusivamente com hash BCrypt e validação rigorosa de entrada com Bean Validation.
- **RNF03 (Neutralidade e Ausência de Viés):** Proibição de mensagens diagnósticas, classificações clínicas automáticas ou bancos de significados prontos no sistema.
- **RNF04 (Desempenho na Busca Textual):** Pesquisa textual no PostgreSQL utilizando colunas indexadas com `tsvector` no dicionário `simple` agnóstico de idioma e índices GIN.
- **RNF05 (Eficiência na Consulta de Grafos):** Cálculo de nós e arestas de coocorrência resolvido via consultas SQL nativas agregadas otimizadas nos repositórios.
- **RNF06 (Versionamento de Esquema de Banco):** Evolução estrutural do PostgreSQL versionada via scripts SQL do Flyway.
- **RNF07 (Arquitetura Reativa e Modular no Frontend):** Frontend em Angular 22 com Standalone Components, detecção de mudanças Zoneless, gerenciamento de estado com Signals e estilização responsiva com Tailwind CSS 4.
- **RNF08 (Internacionalização):** Isolamento de todos os textos estáticos da interface em arquivos JSON de tradução (PT e EN) e respeito ao cabeçalho Accept-Language nas mensagens da API.
- **RNF09 (Cobertura de Testes Automatizados):** Regras críticas do backend testadas com JUnit 5 e Mockito e componentes principais do frontend testados com Vitest ou Jest.
- **RNF10 (Padronização de Ambiente):** Configuração completa via Docker e Docker Compose para execução imediata.
- **RNF11 (Evolução no Armazenamento de Sessão) [Pós MVP]:** Migrar o armazenamento do token JWT no frontend, que no MVP utiliza localStorage, para armazenamento em memória ou cache seguro ou cookies HttpOnly com estratégia de refresh token.
- **RNF12 (Java Puro sem Lombok e Queries Nativas nos Repositórios):** O código Java do backend deve dispensar o uso da biblioteca Lombok, utilizando Java records para DTOs e métodos explícitos nas entidades JPA, além de optar por consultas SQL nativas (`@Query` com `nativeQuery = true`) nos repositórios para controle direto sobre o SQL executado no PostgreSQL 19.
