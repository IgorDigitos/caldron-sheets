import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { criarFicha, fichaArquivada } from '../dominio/ficha';
import { importarFicha, lerArquivo } from '../dados/exportacao';
import { clonarFicha } from '../dados/clonagem';
import { resumir, type RepositorioFichas, type ResumoFicha } from '../dados/repositorio';
import { nomeDoJogador, useSessao } from './papel';
import { criarSkill, type DadosSkill } from '../dominio/skills';
import { SKAR } from '../rules/fixtures/skar';
import { SKAR_SKILLS } from '../rules/fixtures/skarSkills';

interface Props {
  repo: RepositorioFichas;
  navegar: (rota: string) => void;
  aviso?: ComponentChildren;
}

export function ListaFichas({ repo, navegar, aviso }: Props) {
  const { papel, jogadores } = useSessao();
  const ehMestre = papel === 'mestre';
  const [fichas, setFichas] = useState<ResumoFicha[] | null>(null);
  const [erro, setErro] = useState('');
  const [verArquivo, setVerArquivo] = useState(false);
  const [alterando, setAlterando] = useState<string | null>(null);
  const numArquivadas = fichas?.filter(fichaArquivada).length ?? 0;
  const visiveis = fichas?.filter((f) => fichaArquivada(f) === verArquivo);

  // Nenhum botão falha em silêncio: qualquer erro aparece na tela.
  const tentar = async (acao: string, fn: () => Promise<void>) => {
    try {
      setErro('');
      await fn();
    } catch (e) {
      setErro(`Não foi possível ${acao}: ${(e as Error).message}`);
    }
  };

  useEffect(() => {
    setFichas(null);
    return repo.observarFichas(
      (lista) => setFichas(lista.map(resumir)),
      (e) => setErro(`Não foi possível carregar as fichas: ${(e as Error).message}`),
    );
  }, [repo]);

  const mudarArquivo = (f: ResumoFicha) => {
    if (!ehMestre || alterando !== null) return;
    const restaurar = fichaArquivada(f);
    setAlterando(f.id);
    return tentar(restaurar ? 'restaurar a ficha' : 'arquivar a ficha', () =>
      repo.definirArquivamento(f.id, restaurar ? null : Date.now()),
    ).finally(() => setAlterando(null));
  };

  const criar = (dados: Parameters<typeof criarFicha>[0], skills: DadosSkill[] = []) =>
    tentar('criar a ficha', async () => {
      const f = criarFicha(dados);
      await repo.salvar(f);
      const agora = Date.now();
      for (const [i, s] of skills.entries()) await repo.salvarSkill(criarSkill(f.id, s, agora + i));
      navegar(`/ficha/${f.id}`);
    });

  const importar = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const arquivo = input.files?.[0];
    input.value = '';
    if (!arquivo) return;
    return tentar('importar o backup', async () => {
      const dados = lerArquivo(await arquivo.text());
      const existente = await repo.obter(dados.ficha.id);
      if (
        existente &&
        !confirm(`A ficha de ${existente.nome} já existe neste aparelho. Substituir pelo backup? Isso não pode ser desfeito.`)
      ) {
        return;
      }
      navegar(`/ficha/${await importarFicha(repo, dados)}`);
    });
  };

  const duplicar = (f: ResumoFicha) =>
    tentar('duplicar a ficha', async () => {
      navegar(`/ficha/${await clonarFicha(repo, f.id)}`);
    });

  const excluir = (f: ResumoFicha) =>
    tentar('excluir a ficha', async () => {
      if (!confirm(`Excluir a ficha de ${f.nome}? Isso não pode ser desfeito.`)) return;
      await repo.excluir(f.id);
    });

  return (
    <main class="pagina home">
      <h1>Caldron Sheets</h1>
      <p class="subtitle">Ficha · Inventário · Journal</p>

      {aviso}

      {erro && (
        <p class="erro" role="alert">
          {erro}
        </p>
      )}

      {(numArquivadas > 0 || verArquivo) && (
        <div class="filtros-arquivo" role="group" aria-label="Filtrar fichas">
          <button type="button" class="btn btn-secundario" aria-pressed={!verArquivo} onClick={() => setVerArquivo(false)}>
            Ativas
          </button>
          <button type="button" class="btn btn-secundario" aria-pressed={verArquivo} onClick={() => setVerArquivo(true)}>
            Arquivadas ({numArquivadas})
          </button>
        </div>
      )}

      {visiveis === undefined ? (
        !erro && <p class="carregando">Carregando…</p>
      ) : visiveis.length === 0 ? (
        <p class="vazio">
          {verArquivo ? 'Nenhuma ficha arquivada.' : numArquivadas > 0 ? 'Nenhuma ficha ativa.'
            : ehMestre ? 'Nenhuma ficha ainda.' : 'O Mestre ainda não te deu nenhuma ficha.'}
        </p>
      ) : (
        <ul class="lista-fichas">
          {visiveis.map((f) => (
            <li key={f.id}>
              <a href={`#/ficha/${f.id}`} class="cartao-ficha">
                <strong>{f.nome}</strong>
                <span>{[f.raca, f.classe, `Nível ${f.nivel}`].filter(Boolean).join(' · ')}</span>
                {ehMestre && (
                  <span class="dono" data-testid={`dono-${f.nome}`}>
                    {nomeDoJogador(jogadores, f.donoUid) ?? 'sem jogador'}
                  </span>
                )}
              </a>
              {ehMestre && (
                <button
                  type="button"
                  class="btn-icone"
                  aria-label={`${verArquivo ? 'Restaurar' : 'Arquivar'} ${f.nome}`}
                  title={verArquivo ? 'Restaurar ficha' : 'Arquivar ficha'}
                  disabled={alterando !== null}
                  onClick={() => void mudarArquivo(f)}
                >
                  <span aria-hidden="true">{verArquivo ? '↶' : '↓'}</span>
                </button>
              )}
              {ehMestre && !verArquivo && (
                <button
                  type="button"
                  class="btn-icone"
                  aria-label={`Duplicar ${f.nome}`}
                  title="Duplicar ficha"
                  onClick={() => void duplicar(f)}
                >
                  ⧉
                </button>
              )}
              {ehMestre && !verArquivo && (
                <button
                  type="button"
                  class="btn-icone"
                  aria-label={`Excluir ${f.nome}`}
                  onClick={() => void excluir(f)}
                >
                  ✕
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <a href="#/mesa" class="btn btn-secundario botao-arquivo largo">
        Mesa: chat e dados
      </a>

      {ehMestre && (
        <div class="acoes-lista">
          <button type="button" class="btn btn-primario" onClick={() => void criar({ nome: 'Novo personagem' })}>
            Nova ficha
          </button>
          <button
            type="button"
            class="btn btn-secundario"
            onClick={() =>
              void criar({ nome: 'Skar Lionet', raca: 'Humano', classe: 'Pugilista', ...SKAR }, SKAR_SKILLS)
            }
          >
            Criar Skar de exemplo
          </button>
          <label class="btn btn-secundario botao-arquivo">
            Importar backup (JSON)
            <input
              type="file"
              accept="application/json,.json"
              class="sr-only"
              onChange={(e) => void importar(e)}
              aria-label="Importar backup (JSON)"
            />
          </label>
          <a href="#/board" class="btn btn-secundario botao-arquivo">
            Board do Mestre
          </a>
          <a href="#/jogadores" class="btn btn-secundario botao-arquivo">
            Jogadores
          </a>
          <a href="#/recursos" class="btn btn-secundario botao-arquivo">
            Recursos
          </a>
        </div>
      )}
    </main>
  );
}
