# Plano — Aba "Perfil" (Perícias)

> Status: **planejamento** (nada implementado). Este documento vai receber mais adições antes de
> começar o código.

## 1. Objetivo

Criar uma nova aba na ficha chamada **Perfil**. A primeira seção dela é **Perícias**: uma lista fixa de
perícias agrupadas pelo atributo que usam. Cada perícia tem uma **caixa de confirmação à esquerda**;
marcada, indica que o personagem **tem a perícia** e passa a mostrar **"Vantagem ou +5"** ao lado dela.

## 2. Lista de perícias (fixa, do sistema)

| Atributo | Sigla | Perícias |
| --- | --- | --- |
| Força | `FOR` | Atletismo |
| Destreza | `DES` | Acrobacia, Furtividade, Prestidigitação |
| Constituição | `CON` | Fortitude |
| Sabedoria | `SAB` | Adestrar Animais, Intuição, Medicina, Percepção, Sobrevivência |
| Inteligência | `INT` | Arcanismo, História, Investigação, Natureza, Religião |
| Carisma | `CAR` | Atuação, Enganação, Intimidação, Persuasão |

Total: **19 perícias**. A tabela acima só diz qual atributo cada perícia usa. **Na ficha a lista é
uma só, em ordem alfabética** (sem grupos por atributo), e cada perícia mostra a sigla do atributo
ao lado do nome:

Acrobacia (DES), Adestrar Animais (SAB), Arcanismo (INT), Atletismo (FOR), Atuação (CAR),
Enganação (CAR), Fortitude (CON), Furtividade (DES), História (INT), Intimidação (CAR),
Intuição (SAB), Investigação (INT), Medicina (SAB), Natureza (INT), Percepção (SAB),
Persuasão (CAR), Prestidigitação (DES), Religião (INT), Sobrevivência (SAB).

## 3. Como fica na tela

Rota nova: `#/ficha/<id>/perfil`, aba **Perfil** na barra de abas da ficha
(Ficha · **Perfil** · Inventário · Skills · Journal · Mesa — posição a confirmar, ver §9).

```
Perfil
└─ Perícias
   [ ] Acrobacia          DES
   [ ] Adestrar Animais   SAB
   [ ] Arcanismo          INT
   [x] Atletismo          FOR   Vantagem ou +5
   [ ] Atuação            CAR
   [ ] Enganação          CAR
   [ ] Fortitude          CON
   [x] Furtividade        DES   Vantagem ou +5
   ...
```

- Lista única em **ordem alfabética** (pt-BR: `localeCompare(b, 'pt-BR')`, então acentos não
  bagunçam — "Atuação" vem depois de "Atletismo"). Tudo dentro de um `<fieldset>` com
  `<legend>Perícias</legend>`.
- A sigla do atributo (FOR, DES, CON, SAB, INT, CAR) aparece discreta ao lado do nome.
- Cada perícia é um `<label>` com `<input type="checkbox">` **à esquerda** e o nome; o clique no nome
  também marca (área de toque boa no celular).
- Marcada → aparece o selo **"Vantagem ou +5"** à direita (texto, não só cor).
- Desmarcada → selo some.
- Salva na hora ao clicar (sem botão "Salvar"), como os outros controles da ficha.
- Funciona offline (vai junto com a ficha no cache do Firestore).

## 4. Modelo de dados

### 4.1 Domínio — `src/dominio/pericias.ts` (novo, puro e testado)

```ts
export const PERICIAS = [
  { id: 'atletismo', nome: 'Atletismo', atributo: 'FOR' },
  { id: 'acrobacia', nome: 'Acrobacia', atributo: 'DES' },
  // … as 19 da tabela
] as const satisfies readonly { id: string; nome: string; atributo: Atributo }[];

export type IdPericia = (typeof PERICIAS)[number]['id'];

export const BONUS_PERICIA = 'Vantagem ou +5';

/** As 19 perícias em ordem alfabética (pt-BR), como aparecem na ficha. */
export function periciasEmOrdem(): readonly Pericia[];
export function temPericia(ficha: Ficha, id: IdPericia): boolean;
export function marcarPericia(ficha: Ficha, id: IdPericia, tem: boolean, agora = Date.now()): Ficha;
```

- `id` sem acento e em minúsculas (`adestrar-animais`, `prestidigitacao`) — estável mesmo se o nome
  exibido mudar.
- `marcarPericia` devolve ficha nova com `pericias` atualizado e `atualizadoEm = agora`; ignora id
  desconhecido; nunca duplica.

### 4.2 Ficha — campo novo

```ts
interface Ficha {
  // …
  /** Perícias que o personagem tem (ids de PERICIAS). Ausente em fichas antigas = nenhuma. */
  pericias?: IdPericia[];
}
```

Lista de ids (e não `Record<id, boolean>`) porque é pequena, fácil de validar nas regras
(`hasOnly`) e já pronta para quando entrar coisa como "especialista" (ver §9).

### 4.3 Onde mais o campo precisa entrar

| Lugar | O que fazer |
| --- | --- |
| `src/dados/dexie.ts` | `version(6)` com `upgrade()` preenchendo `pericias: []` (regra do AGENTS.md) + teste de migração em `repositorio.test.ts` |
| `src/dados/firestore.ts` | Nada especial (documento inteiro); conferir que o campo vai e volta na `suiteRepositorio.ts` |
| `src/dados/exportacao.ts` | Exportar `pericias`; na importação `ficha.pericias ??= []` e validar que só tem ids conhecidos |
| `firestore.rules` | Ver §5 |
| `criarFicha` | Começa com `pericias: []` |
| Skar de exemplo (`fixtures/skar.ts`) | Marcar as perícias do Skar **se** a planilha tiver — perguntar ao Mestre |

## 5. Permissões (Mestre × Jogador)

**Decisão pendente** (ver §9). Proposta: **Mestre e dono da ficha podem marcar/desmarcar**.

- Se o jogador puder: acrescentar `'pericias'` na lista de `affectedKeys().hasOnly([...])` de
  `edicaoDeJogador()` em `firestore.rules`, e validar
  `d.pericias is list && d.pericias.size() <= 19` (+ `hasOnly` com os 19 ids).
- Se só o Mestre puder: regras não mudam para o jogador (já recusa); na tela o jogador vê as caixas
  **desabilitadas** (`disabled`) usando `ContextoSessao`.
- Em ambos os casos: testes em `regras.nuvem.test.ts` / `regrasJogador.nuvem.test.ts`.
- ⚠️ Mudou `firestore.rules` → publicar à mão (`npx firebase deploy --only firestore:rules`), o CI não
  publica regras.

## 6. Arquivos a criar/alterar

**Novos**
- `src/dominio/pericias.ts` + `pericias.test.ts`
- `src/ui/PerfilTela.tsx` + `PerfilTela.test.tsx`
- `e2e/perfil.spec.ts`

**Alterados**
- `src/ui/comum.tsx` — `Aba` ganha `'perfil'`; `ABAS` ganha `{ id: 'perfil', nome: 'Perfil', sufixo: '/perfil' }`
- `src/app.tsx` — regex da rota aceita `perfil`; renderiza `<PerfilTela>`
- `src/dominio/ficha.ts` — campo `pericias`, `criarFicha`
- `src/dados/dexie.ts`, `src/dados/exportacao.ts`, `firestore.rules`
- CSS da aba (lista com checkbox à esquerda, selo do bônus)
- `AGENTS.md` — seção nova "Perfil e perícias"

## 7. Testes

- **Unitário (domínio)**: 19 perícias, ids únicos, todo atributo válido; `periciasEmOrdem` sai em ordem alfabética pt-BR (Acrobacia primeiro, Sobrevivência por último);
  `marcarPericia` liga/desliga, não duplica, ignora id inválido, atualiza `atualizadoEm`; ficha antiga
  sem campo = nenhuma perícia.
- **Tela (RepositorioMemoria)**: renderiza as caixas na ordem alfabética, cada uma com a sigla do atributo; checkbox fica à esquerda do nome;
  marcar mostra "Vantagem ou +5" e salva no repositório; desmarcar esconde; jogador sem permissão vê
  desabilitado (se for a decisão).
- **Abas**: `FichaTela.test.tsx` confere o link da aba Perfil.
- **Migração Dexie** e **backup** (exporta e importa com/sem `pericias`).
- **Nuvem**: regras aceitam/recusam conforme §5.
- **E2E**: abrir ficha → aba Perfil → marcar Furtividade → recarregar → continua marcada com o selo.

## 8. Etapas sugeridas

1. Domínio `pericias.ts` + testes.
2. Campo na ficha + Dexie v6 + exportação + testes.
3. Tela `PerfilTela` + aba + rota + testes de tela.
4. Regras do Firestore + testes de nuvem.
5. E2E, AGENTS.md, `npm run check` verde.

## 9. Perguntas em aberto (para o Mestre)

1. **Quem marca as perícias?** Só o Mestre, ou o jogador dono da ficha também?
2. **"Vantagem ou +5" é só um lembrete na tela** ou deve mudar alguma coisa nas rolagens da Mesa
   (ex.: botão de rolar perícia mandando `d30+DES+5` ou rolagem com vantagem para o bot)? Se for
   integrar com a Mesa, precisa mudar `ponte/servico.py` no bot — fica para uma etapa própria.
3. Posição da aba: logo depois de **Ficha** ou no fim?
4. Lista fixa do sistema ou o Mestre pode criar perícias novas (como o catálogo de recursos)?
5. Existe nível acima (ex.: "especialista") ou é só tem/não tem?
6. O Skar tem perícias na planilha para vir marcadas no exemplo?
7. Mostrar no **Board do Mestre**? (proposta: não, por enquanto)

## 10. Adições futuras na aba Perfil

_(reservado para as próximas seções que você vai mandar)_
