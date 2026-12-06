import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Ficha } from '../dominio/ficha';
import {
  adicionarEspirito,
  COMPLEMENTARES,
  definirFace,
  DESEJOS,
  ESPIRITO_PADRAO,
  facesDe,
  MAX_ESPIRITO_EXTRA,
  MAX_NOME_FACE,
  removerEspirito,
  renomearEspirito,
  valorFace,
  VIRTUDES,
  type Face,
} from '../dominio/faces';
import { BONUS_PERICIA, marcarPericia, periciasEmOrdem, temPericia } from '../dominio/pericias';
import type { RepositorioFichas } from '../dados/repositorio';
import { AbasFicha, Cabecalho, Entrada, NaoEncontrada, useFicha } from './comum';
import { PainelSkills } from './PainelSkills';
import { useSessao } from './papel';

type CampoIdentidade = 'nome' | 'raca' | 'classe' | 'classeInformal' | 'idioma' | 'altura' | 'alinhamento' | 'idade';

const IDENTIDADE: { campo: CampoIdentidade; rotulo: string }[] = [
  { campo: 'nome', rotulo: 'Nome' },
  { campo: 'raca', rotulo: 'Raça' },
  { campo: 'classe', rotulo: 'Classe' },
  { campo: 'classeInformal', rotulo: 'Classe informal' },
  { campo: 'idioma', rotulo: 'Idioma' },
  { campo: 'altura', rotulo: 'Altura' },
  { campo: 'alinhamento', rotulo: 'Alinhamento' },
  { campo: 'idade', rotulo: 'Idade' },
];

export function PerfilTela({ repo, id }: { repo: RepositorioFichas; id: string }) {
  const [ficha, setFicha] = useFicha(repo, id);
  const [erro, setErro] = useState('');
  const ehMestre = useSessao().papel === 'mestre';

  if (ficha === undefined) return <p class="carregando">Carregando…</p>;
  if (ficha === null) return <NaoEncontrada />;

  const salvar = async (nova: Ficha) => {
    if (nova === ficha) return;
    setFicha(nova);
    try {
      await repo.salvar(nova);
      setErro('');
    } catch (e) {
      setErro(`Não foi possível salvar: ${(e as Error).message}`);
    }
  };

  /** Roda uma mudança que pode ser recusada (ex.: nome repetido) e mostra o motivo. */
  const tentar = (mudar: () => Ficha): boolean => {
    try {
      void salvar(mudar());
      return true;
    } catch (e) {
      setErro((e as Error).message);
      return false;
    }
  };

  const mudarTexto = (campo: CampoIdentidade, valor: string) => {
    const limpo = campo === 'nome' ? valor.trim() || 'Sem nome' : valor;
    if ((ficha[campo] ?? '') === limpo) return;
    void salvar({ ...ficha, [campo]: limpo, atualizadoEm: Date.now() });
  };

  return (
    <main class="pagina perfil">
      <AbasFicha fichaId={id} aba="perfil" />
      <Cabecalho ficha={ficha} />

      {erro && (
        <p class="erro" role="alert">
          {erro}
        </p>
      )}

      <section class="identidade" aria-label="Identidade">
        <h2>Identidade</h2>
        {ehMestre ? (
          <div class="campos-texto">
            {IDENTIDADE.map(({ campo, rotulo }) => (
              <label key={campo} class="campo">
                <span>{rotulo}</span>
                <Entrada type="text" valor={ficha[campo] ?? ''} onConfirmar={(v) => mudarTexto(campo, v)} />
              </label>
            ))}
          </div>
        ) : (
          <dl class="identidade-leitura">
            {IDENTIDADE.map(({ campo, rotulo }) => (
              <div key={campo}>
                <dt>{rotulo}</dt>
                <dd>{ficha[campo] || '—'}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <fieldset class="pericias">
        <legend>Perícias</legend>
        <ul>
          {periciasEmOrdem().map((p) => {
            const tem = temPericia(ficha, p.id);
            return (
              <li key={p.id} class={tem ? 'pericia tem' : 'pericia'}>
                <label>
                  <input
                    type="checkbox"
                    aria-label={`${p.nome} (${p.atributo})`}
                    checked={tem}
                    onChange={(e) => void salvar(marcarPericia(ficha, p.id, e.currentTarget.checked))}
                  />
                  <span class="pericia-nome">{p.nome}</span>
                  <span class="pericia-atributo">{p.atributo}</span>
                </label>
                {tem && <span class="selo-pericia">{BONUS_PERICIA}</span>}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <PainelSkills repo={repo} ficha={ficha} onFicha={setFicha} categorias={['talento']} />

      <section class="faces-alma" aria-label="Faces da Alma">
        <h2>Faces da Alma</h2>
        <div class="grade-faces">
          <GrupoFaces
            titulo="Espírito"
            classe="espirito"
            faces={ESPIRITO_PADRAO}
            // Almas e Ambição numa lista à parte; os criados no jogo, em outra embaixo.
            extras={[COMPLEMENTARES, facesDe(ficha).espiritoExtra]}
            ficha={ficha}
            ehMestre={ehMestre}
            criados={facesDe(ficha).espiritoExtra.map((f) => f.id)}
            onValor={(fid, v) => tentar(() => definirFace(ficha, fid, v))}
            onRenomear={(f) => {
              const nome = prompt(`Novo nome para ${f.nome}:`, f.nome);
              if (nome !== null) tentar(() => renomearEspirito(ficha, f.id, nome));
            }}
            onRemover={(f) => {
              if (confirm(`Remover ${f.nome} do Espírito? O valor dele some junto.`)) {
                tentar(() => removerEspirito(ficha, f.id));
              }
            }}
          >
            {ehMestre && facesDe(ficha).espiritoExtra.length < MAX_ESPIRITO_EXTRA && (
              <NovoEspirito onCriar={(nome) => tentar(() => adicionarEspirito(ficha, nome))} />
            )}
          </GrupoFaces>
          {(
            [
              ['Virtudes', VIRTUDES],
              ['Desejos', DESEJOS],
            ] as const
          ).map(([titulo, faces]) => (
            <GrupoFaces
              key={titulo}
              titulo={titulo}
              faces={faces}
              ficha={ficha}
              ehMestre={ehMestre}
              onValor={(fid, v) => tentar(() => definirFace(ficha, fid, v))}
            />
          ))}
        </div>
      </section>
    </main>
  );
}

function GrupoFaces(props: {
  titulo: string;
  classe?: string;
  faces: readonly Face[];
  extras?: (readonly Face[])[];
  ficha: Ficha;
  ehMestre: boolean;
  /** Ids que podem ser renomeados/removidos (Espírito criado no jogo). */
  criados?: string[];
  onValor: (id: string, valor: number) => boolean;
  onRenomear?: (f: Face) => void;
  onRemover?: (f: Face) => void;
  children?: ComponentChildren;
}) {
  const { ficha, ehMestre } = props;
  const item = (f: Face) => {
    const valor = valorFace(ficha, f.id);
    const criado = props.criados?.includes(f.id);
    return (
      <li key={f.id} class="face">
        {ehMestre ? (
          <label class="campo face-campo">
            <span>{f.nome}</span>
            <Entrada
              type="number"
              inputMode="numeric"
              step={1}
              valor={String(valor)}
              onConfirmar={(texto) => {
                const n = texto.trim() === '' ? 0 : Number(texto);
                return props.onValor(f.id, n);
              }}
            />
          </label>
        ) : (
          <>
            <span class="face-nome">{f.nome}</span>
            <span class="face-valor" data-testid={`face-${f.id}`}>
              {valor}
            </span>
          </>
        )}
        {ehMestre && criado && (
          <span class="face-acoes">
            <button type="button" class="btn-icone" aria-label={`Renomear ${f.nome}`} onClick={() => props.onRenomear?.(f)}>
              ✎
            </button>
            <button type="button" class="btn-icone" aria-label={`Remover ${f.nome}`} onClick={() => props.onRemover?.(f)}>
              ✕
            </button>
          </span>
        )}
      </li>
    );
  };
  return (
    <fieldset class={`grupo-faces ${props.classe ?? ''}`}>
      <legend>{props.titulo}</legend>
      <ul>{props.faces.map(item)}</ul>
      {props.extras?.map(
        (lista, i) =>
          lista.length > 0 && (
            <ul key={i} class="faces-extras">
              {lista.map(item)}
            </ul>
          ),
      )}
      {props.children}
    </fieldset>
  );
}

function NovoEspirito({ onCriar }: { onCriar: (nome: string) => boolean }) {
  const [nome, setNome] = useState('');
  return (
    <form
      class="novo-espirito"
      aria-label="Novo atributo de Espírito"
      onSubmit={(e) => {
        e.preventDefault();
        if (onCriar(nome)) setNome('');
      }}
    >
      <label class="campo">
        <span class="sr-only">Nome do novo atributo de Espírito</span>
        <input
          type="text"
          placeholder="Novo atributo"
          maxLength={MAX_NOME_FACE}
          value={nome}
          onInput={(e) => setNome(e.currentTarget.value)}
        />
      </label>
      <button type="submit" class="btn-link">
        + Adicionar
      </button>
    </form>
  );
}
