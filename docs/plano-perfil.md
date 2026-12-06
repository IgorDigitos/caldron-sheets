# Plano — Aba "Perfil"

> Status: **planejamento** (nada implementado). Este documento vai receber mais adições antes de
> começar o código.

## 1. Objetivo

Criar uma nova aba na ficha chamada **Perfil**, com 4 seções, nesta ordem:

1. **Identidade** — Nome, Raça, Classe e Classe informal (saem do "Editar ficha", sem duplicata).
2. **Perícias** — lista fixa em ordem alfabética; caixa de marcar à esquerda; marcada mostra
   **"Vantagem ou +5"**.
3. **Talentos** — os talentos que hoje ficam na aba Skills passam a ficar aqui.
4. **Faces da Alma** — Espírito, Virtudes, Desejos e Atributos complementares, só com valor atual.

Rota nova: `#/ficha/<id>/perfil`, aba **Perfil** na barra de abas da ficha
(Ficha · **Perfil** · Inventário · Skills · Journal · Mesa — posição a confirmar, ver §10).

```
Perfil
├─ Identidade      Nome · Raça · Classe · Classe informal
├─ Perícias        [x] Atletismo  FOR  Vantagem ou +5 …
├─ Talentos        cartões de talento (criar / editar / Usar)
└─ Faces da Alma   Espírito · Virtudes · Desejos · Complementares
```

### Decisões já tomadas

| Assunto | Decisão |
| --- | --- |
| Talentos | **Movidos** da aba Skills para o Perfil (mesmos dados; não aparecem mais em Skills) |
| Faces da Alma | **Só o Mestre** muda valores e adiciona atributos de Espírito; jogador só vê |
| Raça | Vai para o Perfil junto com Nome, Classe e Classe informal |
| Atributos novos de Espírito | Valem **só para aquela ficha** |
| Perícias | Lista única em ordem alfabética (sem grupos por atributo) |

---

## 2. Seção Identidade

- Campos: **Nome**, **Raça**, **Classe**, **Classe informal** (campo novo, texto livre — ex.: um título
  ou apelido de classe).
- Editados com `<Entrada>` (`src/ui/comum.tsx`, salva ao sair do campo), igual ao `CampoTexto` de hoje.
- **Só o Mestre edita** (já é a regra para nome/raça/classe); o jogador vê como texto.
- **Sai do "Editar ficha"** (`src/ui/FichaTela.tsx`): os campos Nome, Raça e Classe e a função
  `mudarTexto` mudam para o Perfil. O "Editar ficha" fica com nível, dono e recursos especiais.
- O `Cabecalho` no topo de todas as abas continua mostrando nome · raça · classe · nível (é só
  exibição, não edição — não conta como duplicata).
- Dados: Ficha ganha `classeInformal?: string` (ausente = `''`).

## 3. Seção Perícias

### 3.1 Lista (fixa, do sistema)

| Atributo | Sigla | Perícias |
| --- | --- | --- |
| Força | `FOR` | Atletismo |
| Destreza | `DES` | Acrobacia, Furtividade, Prestidigitação |
| Constituição | `CON` | Fortitude |
| Sabedoria | `SAB` | Adestrar Animais, Intuição, Medicina, Percepção, Sobrevivência |
| Inteligência | `INT` | Arcanismo, História, Investigação, Natureza, Religião |
| Carisma | `CAR` | Atuação, Enganação, Intimidação, Persuasão |

Total: **19 perícias**. A tabela só diz qual atributo cada perícia usa. **Na ficha a lista é uma só,
em ordem alfabética**, com a sigla do atributo ao lado do nome:

Acrobacia (DES), Adestrar Animais (SAB), Arcanismo (INT), Atletismo (FOR), Atuação (CAR),
Enganação (CAR), Fortitude (CON), Furtividade (DES), História (INT), Intimidação (CAR),
Intuição (SAB), Investigação (INT), Medicina (SAB), Natureza (INT), Percepção (SAB),
Persuasão (CAR), Prestidigitação (DES), Religião (INT), Sobrevivência (SAB).

### 3.2 Tela

```
Perícias
[ ] Acrobacia          DES
[ ] Adestrar Animais   SAB
[ ] Arcanismo          INT
[x] Atletismo          FOR   Vantagem ou +5
[ ] Atuação            CAR
…
```

- Ordem alfabética pt-BR (`localeCompare(b, 'pt-BR')`: "Atuação" vem depois de "Atletismo").
  Tudo num `<fieldset>` com `<legend>Perícias</legend>`.
- Cada perícia é um `<label>` com `<input type="checkbox">` **à esquerda** + nome + sigla discreta;
  clicar no nome também marca.
- Marcada → selo **"Vantagem ou +5"** à direita (texto, não só cor). Desmarcada → some.
- Salva na hora ao clicar. Funciona offline.

### 3.3 Domínio — `src/dominio/pericias.ts` (novo, puro)

```ts
export const PERICIAS = [
  { id: 'atletismo', nome: 'Atletismo', atributo: 'FOR' },
  { id: 'acrobacia', nome: 'Acrobacia', atributo: 'DES' },
  // … as 19
] as const satisfies readonly { id: string; nome: string; atributo: Atributo }[];

export type IdPericia = (typeof PERICIAS)[number]['id'];
export const BONUS_PERICIA = 'Vantagem ou +5';

export function periciasEmOrdem(): readonly Pericia[];          // alfabética pt-BR
export function temPericia(ficha: Ficha, id: IdPericia): boolean;
export function marcarPericia(ficha: Ficha, id: IdPericia, tem: boolean, agora = Date.now()): Ficha;
```

- `id` sem acento e minúsculo (`adestrar-animais`, `prestidigitacao`).
- `marcarPericia` devolve ficha nova, atualiza `atualizadoEm`, ignora id desconhecido, nunca duplica.
- Ficha ganha `pericias?: IdPericia[]` (ausente = nenhuma).

### 3.4 Permissão

**Pendente** (§10). Se o jogador puder marcar: `'pericias'` entra em `edicaoDeJogador()` no
`firestore.rules`, validando lista com no máximo 19 ids conhecidos. Se só o Mestre: o jogador vê as
caixas desabilitadas (`ContextoSessao`).

## 4. Seção Talentos

- **Movidos da aba Skills.** Usam os mesmos dados de hoje: coleção `skills`, categoria `talento`
  (`src/dominio/skills.ts`). Nada muda no banco nem nas regras.
- No Perfil: mesma lista de cartões, formulário de criar/editar e botão **Usar** (`usarSkill`) que a aba
  Skills já tem — reaproveitar os componentes de `src/ui/SkillsTela.tsx` (extrair a lista/cartão de
  uma categoria para um componente comum, sem copiar código).
- A aba **Skills** passa a mostrar só **Magias, Técnicas e Habilidades**, e o seletor de categoria do
  formulário lá não oferece mais "Talento". No Perfil o formulário já abre com categoria `talento`.
- Permissões iguais às de hoje: só o Mestre cria/edita/apaga; o dono da ficha lê e usa.
- "Criar Skar de exemplo" continua igual (os talentos do Skar só passam a aparecer no Perfil).

## 5. Seção Faces da Alma

Só **valor atual** — sem base, extra, perda nem histórico de alterações.

| Grupo | Atributos | Lista |
| --- | --- | --- |
| **Espírito** | Luz, Sombra, Equilíbrio, Caos, Força | **Editável**: o Mestre adiciona novos no meio do jogo |
| **Virtudes** | Generosidade, Temperança, Humildade, Esperança, Honra, Fortaleza, Justiça, Fé, Valentia | Fixa |
| **Desejos** | Ganância, Ira, Orgulho, Melancolia, Infâmia, Covardia, Corrupção, Dúvida, Preguiça | Fixa |
| **Complementares** | Almas, Ambição | Fixa |

### 5.1 Tela

```
Faces da Alma
Espírito                       Virtudes             Desejos            Complementares
Luz         [ 2 ]              Generosidade [ 0 ]   Ganância   [ 1 ]   Almas    [ 0 ]
Sombra      [ 0 ]              Temperança   [ 0 ]   Ira        [ 0 ]   Ambição  [ 0 ]
Equilíbrio  [ 1 ]              …                    …
Caos        [ 0 ]
Força       [ 0 ]
Vazio       [ 1 ]  ✕   ← criado no meio do jogo
[+ Adicionar atributo de Espírito]
```

- Um `<fieldset>` por grupo; no celular os grupos empilham, no PC ficam lado a lado.
- Valor: campo numérico com `<Entrada>` (salva ao sair do campo).
- **"+ Adicionar atributo de Espírito"** (só Mestre): pede o nome e cria com valor 0.
- Atributos de Espírito **criados no jogo** podem ser renomeados/removidos (com confirmação). Os 5
  padrão não podem ser removidos.
- Jogador: vê os valores como texto, sem botões.
- ⚠️ "Força" do Espírito **não** é o atributo FOR — ids diferentes, sem ligação com fórmulas.
- Não entra em fórmulas, rolagens, Board nem bot (por enquanto).

### 5.2 Domínio — `src/dominio/faces.ts` (novo, puro)

```ts
export const ESPIRITO_PADRAO = [{ id: 'luz', nome: 'Luz' }, … { id: 'forca', nome: 'Força' }];
export const VIRTUDES = [{ id: 'generosidade', nome: 'Generosidade' }, …];
export const DESEJOS  = [{ id: 'ganancia', nome: 'Ganância' }, …];
export const COMPLEMENTARES = [{ id: 'almas', nome: 'Almas' }, { id: 'ambicao', nome: 'Ambição' }];

export interface FacesAlma {
  /** id → valor atual. Ausente = 0. */
  valores: Record<string, number>;
  /** Atributos de Espírito criados no jogo (os padrão não ficam aqui). */
  espiritoExtra: { id: string; nome: string }[];
}

export function facesDe(ficha: Ficha): FacesAlma;                 // ficha antiga → tudo 0
export function espiritoDe(ficha: Ficha): { id: string; nome: string }[]; // padrão + criados
export function definirFace(ficha: Ficha, id: string, valor: number, agora?): Ficha;
export function adicionarEspirito(ficha: Ficha, nome: string, agora?): Ficha;
export function renomearEspirito(ficha: Ficha, id: string, nome: string, agora?): Ficha;
export function removerEspirito(ficha: Ficha, id: string, agora?): Ficha; // apaga o valor junto
```

- Ids dos novos: `esp-…` (`novoId`). Nome obrigatório, até 40 caracteres, sem repetir nome do
  Espírito (ignorando maiúsculas e acentos).
- Limite de atributos de Espírito criados: 10 (a confirmar).
- Ficha ganha `faces?: FacesAlma`.

### 5.3 Permissão

Só o Mestre: `faces` **não** entra em `edicaoDeJogador()` no `firestore.rules` (jogador que tentar mudar
é recusado). Teste em `regrasJogador.nuvem.test.ts`.

---

## 6. Dados — onde os campos novos entram

Campos novos na `Ficha`: `classeInformal`, `pericias`, `faces`. Talentos não mudam dados.

| Lugar | O que fazer |
| --- | --- |
| `src/dominio/ficha.ts` | Campos novos; `criarFicha` começa com `classeInformal: ''`, `pericias: []`, `faces` vazio |
| `src/dados/dexie.ts` | `version(6)` com `upgrade()` preenchendo os 3 campos nas fichas antigas + teste de migração em `repositorio.test.ts` |
| `src/dados/firestore.ts` | Nada especial; conferir ida e volta na `suiteRepositorio.ts` |
| `src/dados/exportacao.ts` | Exportar; na importação preencher ausentes e validar (ids de perícia conhecidos, valores numéricos, nomes de Espírito ≤ 40) |
| `firestore.rules` | Perícias conforme §3.4; `faces` e `classeInformal` só Mestre (fora de `edicaoDeJogador`) |
| Skar de exemplo | Perícias, classe informal e Faces do Skar **se** a planilha tiver — perguntar ao Mestre |

⚠️ Mudou `firestore.rules` → publicar à mão (`npx firebase deploy --only firestore:rules`); o CI não
publica regras.

## 7. Arquivos a criar/alterar

**Novos**
- `src/dominio/pericias.ts` + teste
- `src/dominio/faces.ts` + teste
- `src/ui/PerfilTela.tsx` + teste (pode ser dividida em `PerfilIdentidade`, `PerfilPericias`,
  `PerfilFaces` se ficar grande)
- `e2e/perfil.spec.ts`

**Alterados**
- `src/ui/comum.tsx` — `Aba` ganha `'perfil'`; `ABAS` ganha a aba Perfil
- `src/app.tsx` — rota aceita `perfil`; renderiza `<PerfilTela>`
- `src/ui/FichaTela.tsx` — tira Nome/Raça/Classe do "Editar ficha"
- `src/ui/SkillsTela.tsx` — tira Talentos; extrai lista/cartão por categoria para reaproveitar no Perfil
- `src/dominio/ficha.ts`, `src/dados/dexie.ts`, `src/dados/exportacao.ts`, `firestore.rules`
- CSS (lista de perícias, selo do bônus, grade das Faces)
- `AGENTS.md` — seção nova "Perfil"

## 8. Testes

- **Domínio — perícias**: 19 perícias, ids únicos, atributos válidos; ordem alfabética pt-BR
  (Acrobacia primeiro, Sobrevivência por último); `marcarPericia` liga/desliga, não duplica, ignora id
  inválido, atualiza `atualizadoEm`.
- **Domínio — faces**: ficha antiga = tudo 0 e Espírito padrão; `definirFace`; adicionar Espírito
  (id novo, nome obrigatório, sem repetir, limite); renomear; remover apaga o valor; padrão não remove.
- **Tela — Perfil**: Identidade salva nome/raça/classe/classe informal (Mestre) e é só texto para o
  jogador; perícias em ordem com checkbox à esquerda e selo; talentos aparecem e dá para criar um;
  Faces mostram os 4 grupos, salvam valor, adicionam/removem Espírito; jogador não vê botões.
- **Tela — Ficha**: "Editar ficha" não tem mais Nome/Raça/Classe; link da aba Perfil.
- **Tela — Skills**: não lista Talentos nem oferece a categoria.
- **Migração Dexie** e **backup** (com e sem os campos novos).
- **Nuvem**: jogador não muda `faces` nem `classeInformal`; perícias conforme decisão.
- **E2E**: abrir ficha → Perfil → mudar classe informal → marcar Furtividade → adicionar Espírito
  "Vazio" com valor 1 → recarregar → tudo continua.

## 9. Etapas sugeridas

1. Aba Perfil vazia + rota + **Identidade** (e tirar do "Editar ficha").
2. **Perícias** (domínio, campo, tela).
3. **Talentos** (extrair componente da SkillsTela, mover).
4. **Faces da Alma** (domínio, campo, tela).
5. Dexie v6 + exportação + regras do Firestore + testes de nuvem.
6. E2E, AGENTS.md, `npm run check` verde.

## 10. Perguntas em aberto (para o Mestre)

1. **Quem marca as perícias?** Só o Mestre, ou o jogador dono da ficha também?
2. **"Vantagem ou +5" é só um lembrete na tela** ou deve mudar as rolagens da Mesa? (Integrar com a
   Mesa exige mudar o bot — fica para uma etapa própria.)
3. Posição da aba Perfil: logo depois de **Ficha** ou no fim?
4. Perícias: lista fixa ou o Mestre pode criar novas? Só tem/não tem, ou existe "especialista"?
5. **Faces da Alma**: valores começam em 0? Podem ser negativos? Têm máximo? Aceitam decimal?
6. Limite de atributos de Espírito criados por ficha (proposta: 10).
7. A **Classe informal** aparece no cabeçalho, na lista de fichas ou no Board?
8. O Skar tem perícias, classe informal e Faces na planilha para virem no exemplo?
9. Mostrar Perícias ou Faces no **Board do Mestre**? (proposta: não, por enquanto)

## 11. Adições futuras na aba Perfil

_(reservado para as próximas seções)_
