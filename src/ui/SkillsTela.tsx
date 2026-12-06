import { atualDe, extraDe, maxDe, NOMES_RECURSOS, RECURSOS, type IdRecurso } from '../dominio/ficha';
import { idsPersonalizados, nomeRecurso } from '../dominio/recursos';
import type { CategoriaSkill } from '../dominio/skills';
import type { RepositorioFichas } from '../dados/repositorio';
import { formatar } from '../rules/motor';
import { AbasFicha, Cabecalho, NaoEncontrada, useCatalogo, useFicha } from './comum';
import { PainelSkills } from './PainelSkills';

/** Talentos ficam na aba Perfil. */
export const CATEGORIAS_ABA_SKILLS: readonly CategoriaSkill[] = ['magia', 'tecnica', 'habilidade'];

export function SkillsTela({ repo, id }: { repo: RepositorioFichas; id: string }) {
  const [ficha, setFicha] = useFicha(repo, id);
  const defs = useCatalogo(repo);
  const nome = (rid: IdRecurso) => nomeRecurso(rid, defs, NOMES_RECURSOS);

  if (ficha === undefined) return <p class="carregando">Carregando…</p>;
  if (ficha === null) return <NaoEncontrada />;

  return (
    <main class="pagina skills">
      <AbasFicha fichaId={id} aba="skills" />
      <Cabecalho ficha={ficha} />

      <p class="resumo-recursos" data-testid="resumo-recursos">
        {[...RECURSOS, ...idsPersonalizados(ficha)].map((r) => (
          <span key={r}>
            {nome(r)} {formatar(atualDe(ficha, r))}/{formatar(maxDe(ficha, r))}
            {extraDe(ficha, r) > 0 && <small> +{formatar(extraDe(ficha, r))}</small>}
          </span>
        ))}
      </p>

      <PainelSkills repo={repo} ficha={ficha} onFicha={setFicha} categorias={CATEGORIAS_ABA_SKILLS} />
    </main>
  );
}
