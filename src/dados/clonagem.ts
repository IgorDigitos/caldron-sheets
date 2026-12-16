// Duplica um personagem inteiro (ficha, itens, fotos, journal e skills) com ids novos.

import { novoId } from '../dominio/id';
import type { PacoteFicha, RepositorioFichas } from './repositorio';

/**
 * Cópia profunda do pacote com ids novos em tudo. A foto do item e as imagens do journal passam a
 * apontar para as cópias das imagens. A cópia se chama "<nome> (cópia)" e fica sem jogador (o Mestre
 * escolhe em "Editar ficha").
 */
export function clonarPacote(original: PacoteFicha, agora = Date.now()): PacoteFicha {
  const p = structuredClone(original);
  const fichaId = novoId();
  const idsImagens = new Map(p.imagens.map((i) => [i.id, novoId()]));
  const imagem = (id: string) => idsImagens.get(id) ?? id;

  const ficha = p.ficha;
  delete ficha.donoUid;
  delete ficha.arquivadaEm;
  return {
    ficha: { ...ficha, id: fichaId, nome: `${ficha.nome} (cópia)`, criadoEm: agora, atualizadoEm: agora },
    imagens: p.imagens.map((i) => ({ ...i, id: imagem(i.id), fichaId })),
    itens: p.itens.map((i) => ({
      ...i,
      id: novoId(),
      fichaId,
      ...(i.imagemId ? { imagemId: imagem(i.imagemId) } : {}),
    })),
    journal: p.journal.map((e) => ({
      ...e,
      id: novoId(),
      fichaId,
      ...(e.imagens ? { imagens: e.imagens.map(imagem) } : {}),
    })),
    skills: p.skills.map((s) => ({ ...s, id: novoId(), fichaId })),
  };
}

/** Grava a cópia da ficha e devolve o id dela. */
export async function clonarFicha(repo: RepositorioFichas, fichaId: string, agora = Date.now()): Promise<string> {
  const pacote = await repo.obterPacote(fichaId);
  if (!pacote) throw new Error('Ficha não encontrada');
  const copia = clonarPacote(pacote, agora);
  await repo.gravarPacote(copia);
  return copia.ficha.id;
}
