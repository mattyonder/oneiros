# Oneiros, Modelagem de Dados e Diagrama de Classes

## 1. Decisões Principais da Modelagem

- **Isolamento por Usuário:** Todas as entidades principais como `entries`, `symbol_categories`, `symbols`, `emotions` e `tags` carregam a chave estrangeira `user_id` com índices compostos únicos, garantindo que cada pessoa construa sua própria taxonomia sem colisão de nomes nem vazamento de dados.
- **Integridade do Relato vs. Associação Livre:** Na tabela `entries`, os campos `raw_narrative` destinado ao relato descritivo e `free_associations` referente a notas posteriores ficam separados fisicamente, preservando o texto original do sonho intacto.
- **Busca Textual Indexada Bilíngue:** A coluna `search_vector` do tipo `tsvector` é mantida no PostgreSQL 19 aplicando o dicionário correspondente ao campo `language` que assume `PT` ou `EN` com suporte do índice GIN.
- **Base para o Grafo de Coocorrência:** As tabelas associativas `entry_symbols`, `entry_emotions` e `entry_tags` possuem chaves primárias compostas, permitindo calcular arestas e pesos de coocorrência diretamente via SQL agregado.
- **Uso de Lombok e Queries Nativas nos Repositórios:** As entidades de domínio são escritas com anotações do Lombok para reduzir boilerplate (e Java records ou classes com Lombok para DTOs), enquanto os repositórios Spring Data JPA optam por consultas SQL nativas (`@Query` com `nativeQuery = true`) para controle direto das operações no PostgreSQL 19.

## 2. Código DBML (Pronto para dbdiagram.io)

```dbml
Enum entry_type {
  DREAM
  REFLECTION
}

Enum dream_subtype {
  COMMON
  RECURRENT
  LUCID
  NIGHTMARE
  FRAGMENT
}

Enum entry_language {
  PT
  EN
}

Table users {
  id uuid [pk]
  name varchar(120) [not null]
  email varchar(180) [unique, not null]
  password_hash varchar(255) [not null]
  preferred_language varchar(10) [not null, default: 'pt-BR']
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]
}

Table entries {
  id uuid [pk]
  user_id uuid [not null, ref: > users.id]
  title varchar(200) [not null]
  entry_type entry_type [not null]
  dream_subtype dream_subtype [note: 'Preenchido apenas quando entry_type for DREAM']
  clarity_level smallint [note: 'Escala de 1 a 5 para sonhos']
  language entry_language [not null, default: 'PT', note: 'Define o dicionario usado no Full Text Search']
  occurred_at date [not null]
  raw_narrative text [not null, note: 'Relato descritivo bruto sem edicoes interpretativas']
  free_associations text [note: 'Notas e associacoes livres posteriores do autor']
  search_vector tsvector [note: 'Vetor indexado via GIN para Full Text Search em portugues ou ingles']
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    (user_id, occurred_at)
    search_vector [type: gin]
  }
}

Table symbol_categories {
  id uuid [pk]
  user_id uuid [not null, ref: > users.id]
  name varchar(80) [not null]
  description varchar(255)
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (user_id, name) [unique]
  }
}

Table symbols {
  id uuid [pk]
  user_id uuid [not null, ref: > users.id]
  category_id uuid [not null, ref: > symbol_categories.id]
  name varchar(100) [not null]
  personal_notes text [note: 'Anotacoes livres do proprio usuario sobre o simbolo']
  created_at timestamptz [not null, default: `now()`]
  updated_at timestamptz [not null, default: `now()`]

  indexes {
    (user_id, name) [unique]
  }
}

Table emotions {
  id uuid [pk]
  user_id uuid [not null, ref: > users.id]
  name varchar(80) [not null]
  color_hex varchar(7) [not null, default: '#64748B']
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (user_id, name) [unique]
  }
}

Table tags {
  id uuid [pk]
  user_id uuid [not null, ref: > users.id]
  name varchar(80) [not null]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (user_id, name) [unique]
  }
}

Table entry_symbols {
  entry_id uuid [not null, ref: > entries.id]
  symbol_id uuid [not null, ref: > symbols.id]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (entry_id, symbol_id) [pk]
  }
}

Table entry_emotions {
  entry_id uuid [not null, ref: > entries.id]
  emotion_id uuid [not null, ref: > emotions.id]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (entry_id, emotion_id) [pk]
  }
}

Table entry_tags {
  entry_id uuid [not null, ref: > entries.id]
  tag_id uuid [not null, ref: > tags.id]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (entry_id, tag_id) [pk]
  }
}
```

## 3. Detalhamento das Tabelas e Índices

- **users:** Armazena credenciais incluindo id UUID, nome, endereço de correio eletrônico único, hash BCrypt da senha, idioma preferido e timestamps de controle.
- **entries:** Núcleo de sonhos e reflexões contendo metadados de classificação como `entry_type`, `dream_subtype`, `clarity_level`, `language` e `occurred_at`, campos textuais separados como `raw_narrative` e `free_associations`, coluna `search_vector` indexada com GIN e o índice composto com base em `user_id` e `occurred_at`.
- **symbol_categories:** Categorias personalizadas de símbolos por usuário com unicidade garantida pela chave composta formada por `user_id` e `name`.
- **symbols:** Catálogo individual de símbolos vinculados a uma categoria específica e com anotações pessoais livres.
- **emotions:** Estados emocionais com identificador visual em notação hexadecimal registrado em `color_hex`.
- **tags:** Marcadores temáticos livres mantidos por usuário.
- **entry_symbols, entry_emotions e entry_tags:** Tabelas associativas de relação muitos para muitos com chave primária composta que impedem vínculos duplicados e aceleram as consultas analíticas de coocorrência.

## 4. Diagrama de Classes do Domínio (Mermaid)

```mermaid
classDiagram
    class User {
        -UUID id
        -String name
        -String email
        -String passwordHash
        -String preferredLanguage
        -OffsetDateTime createdAt
        -OffsetDateTime updatedAt
        +updateProfile(String name) void
        +changePassword(String newPasswordHash) void
        +changeLanguage(String language) void
    }

    class Entry {
        -UUID id
        -String title
        -EntryType entryType
        -DreamSubtype dreamSubtype
        -Integer clarityLevel
        -EntryLanguage language
        -LocalDate occurredAt
        -String rawNarrative
        -String freeAssociations
        -OffsetDateTime createdAt
        -OffsetDateTime updatedAt
        +addSymbol(Symbol symbol) void
        +removeSymbol(Symbol symbol) void
        +addEmotion(Emotion emotion) void
        +addTag(Tag tag) void
        +updateFreeAssociations(String notes) void
    }

    class EntryType {
        <<enumeration>>
        DREAM
        REFLECTION
    }

    class DreamSubtype {
        <<enumeration>>
        COMMON
        RECURRENT
        LUCID
        NIGHTMARE
        FRAGMENT
    }

    class EntryLanguage {
        <<enumeration>>
        PT
        EN
    }

    class SymbolCategory {
        -UUID id
        -String name
        -String description
        -OffsetDateTime createdAt
    }

    class Symbol {
        -UUID id
        -String name
        -String personalNotes
        -OffsetDateTime createdAt
        -OffsetDateTime updatedAt
    }

    class Emotion {
        -UUID id
        -String name
        -String colorHex
        -OffsetDateTime createdAt
    }

    class Tag {
        -UUID id
        -String name
        -OffsetDateTime createdAt
    }

    class CooccurrenceGraph {
        -List~GraphNode~ nodes
        -List~GraphEdge~ edges
    }

    class GraphNode {
        -UUID referenceId
        -String label
        -String nodeType
        -Long occurrenceCount
    }

    class GraphEdge {
        -UUID sourceNodeId
        -UUID targetNodeId
        -Long sharedEntriesCount
    }

    User "1" --> "*" Entry : owns
    User "1" --> "*" SymbolCategory : defines
    User "1" --> "*" Symbol : catalogs
    User "1" --> "*" Emotion : defines
    User "1" --> "*" Tag : defines

    Entry "*" --> "1" EntryType : classified as
    Entry "*" --> "0..1" DreamSubtype : categorized by
    Entry "*" --> "1" EntryLanguage : written in
    Symbol "*" --> "1" SymbolCategory : belongs to

    Entry "*" o-- "*" Symbol : links
    Entry "*" o-- "*" Emotion : associates
    Entry "*" o-- "*" Tag : labels

    CooccurrenceGraph "1" *-- "*" GraphNode : contains
    CooccurrenceGraph "1" *-- "*" GraphEdge : connects
```

## 5. Detalhamento das Classes e Relacionamentos

- **Entidades de Domínio:** `User`, `Entry`, `SymbolCategory`, `Symbol`, `Emotion` e `Tag` são implementadas em Java 25 com Lombok, encapsulando regras de negócio, métodos explícitos e integridade estrutural das associações, apoiadas por repositórios baseados em queries SQL nativas.
- **Modelos de Projeção do Grafo:** `CooccurrenceGraph`, `GraphNode` e `GraphEdge` representam estruturas de leitura geradas a partir de consultas SQL agregadas para alimentar a renderização visual da rede de conexões na interface.
- **Relacionamentos:** Posse direta do usuário sobre todas as entidades base, agregação entre `Entry` e os elementos taxonômicos preservando esses elementos na hipótese de exclusão de uma entrada, além da composição estrutural entre `CooccurrenceGraph` e o conjunto de seus nós e arestas.
