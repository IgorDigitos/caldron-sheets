// Faces da Alma (aba Perfil): Espírito, Virtudes, Desejos e atributos complementares. Só valor
// atual — sem base/extra/perda e sem histórico. O Espírito começa com 5 atributos e o Mestre pode
// criar outros no meio do jogo, só para aquela ficha. Nada aqui entra em fórmula ou rolagem.

import type { Ficha } from './ficha';
import { novoId } from './id';

export interface Face {
  id: string;
  nome: string;
}

export const ESPIRITO_PADRAO: readonly Face[] = [
  { id: 'luz', nome: 'Luz' },
  { id: 'sombra', nome: 'Sombra' },
  { id: 'equilibrio', nome: 'Equilíbrio' },
  { id: 'caos', nome: 'Caos' },
  // Não é o atributo FOR: id próprio, sem ligação com fórmulas.
  { id: 'forca', nome: 'Força' },
];

export const VIRTUDES: readonly Face[] = [
  { id: 'generosidade', nome: 'Generosidade' },
  { id: 'temperanca', nome: 'Temperança' },
  { id: 'humildade', nome: 'Humildade' },
  { id: 'esperanca', nome: 'Esperança' },
  { id: 'honra', nome: 'Honra' },
  { id: 'fortaleza', nome: 'Fortaleza' },
  { id: 'prudencia', nome: 'Prudência' },
  { id: 'justica', nome: 'Justiça' },
  { id: 'fe', nome: 'Fé' },
  { id: 'valentia', nome: 'Valentia' },
];

export const DESEJOS: readonly Face[] = [
  { id: 'ganancia', nome: 'Ganância' },
  { id: 'ira', nome: 'Ira' },
  { id: 'orgulho', nome: 'Orgulho' },
  { id: 'melancolia', nome: 'Melancolia' },
  { id: 'infamia', nome: 'Infâmia' },
  { id: 'covardia', nome: 'Covardia' },
  { id: 'luxuria', nome: 'Luxúria' },
  { id: 'corrupcao', nome: 'Corrupção' },
  { id: 'duvida', nome: 'Dúvida' },
  { id: 'preguica', nome: 'Preguiça' },
];

export const COMPLEMENTARES: readonly Face[] = [
  { id: 'almas', nome: 'Almas' },
  { id: 'ambicao', nome: 'Ambição' },
];

export interface FacesAlma {
  /** id → valor atual. Ausente = 0. */
  valores: Record<string, number>;
  /** Atributos de Espírito criados no jogo (os padrão não ficam aqui). Ids `esp-…`. */
  espiritoExtra: Face[];
}

export const MAX_ESPIRITO_EXTRA = 10;
export const MAX_NOME_FACE = 40;

export class FaceInvalida extends Error {}

const FIXOS = new Set([...ESPIRITO_PADRAO, ...VIRTUDES, ...DESEJOS, ...COMPLEMENTARES].map((f) => f.id));

export function facesVazias(): FacesAlma {
  return { valores: {}, espiritoExtra: [] };
}

export function facesDe(ficha: Pick<Ficha, 'faces'>): FacesAlma {
  return ficha.faces ?? facesVazias();
}

/** Espírito completo: os 5 padrão e depois os criados no jogo. */
export function espiritoDe(ficha: Pick<Ficha, 'faces'>): Face[] {
  return [...ESPIRITO_PADRAO, ...facesDe(ficha).espiritoExtra];
}

export function valorFace(ficha: Pick<Ficha, 'faces'>, id: string): number {
  return facesDe(ficha).valores[id] ?? 0;
}

function existe(ficha: Pick<Ficha, 'faces'>, id: string): boolean {
  return FIXOS.has(id) || facesDe(ficha).espiritoExtra.some((f) => f.id === id);
}

/** Valor atual de uma face. Precisa ser inteiro (pode ser negativo). */
export function definirFace(ficha: Ficha, id: string, valor: number, agora = Date.now()): Ficha {
  if (!existe(ficha, id)) throw new FaceInvalida('Atributo desconhecido');
  if (!Number.isInteger(valor)) throw new FaceInvalida('O valor precisa ser um número inteiro');
  if (valorFace(ficha, id) === valor) return ficha;
  const faces = facesDe(ficha);
  return { ...ficha, faces: { ...faces, valores: { ...faces.valores, [id]: valor } }, atualizadoEm: agora };
}

const comparavel = (nome: string) =>
  nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

function validarNome(ficha: Pick<Ficha, 'faces'>, nome: string, ignorar?: string): string {
  const limpo = nome.trim().replace(/\s+/g, ' ');
  if (!limpo) throw new FaceInvalida('O atributo precisa de um nome');
  if (limpo.length > MAX_NOME_FACE) throw new FaceInvalida(`Nome longo demais (máximo ${MAX_NOME_FACE})`);
  const repetido = espiritoDe(ficha).some((f) => f.id !== ignorar && comparavel(f.nome) === comparavel(limpo));
  if (repetido) throw new FaceInvalida(`Já existe ${limpo} no Espírito`);
  return limpo;
}

/** Novo atributo de Espírito (só desta ficha), começando em 0. */
export function adicionarEspirito(ficha: Ficha, nome: string, agora = Date.now()): Ficha {
  const faces = facesDe(ficha);
  if (faces.espiritoExtra.length >= MAX_ESPIRITO_EXTRA) {
    throw new FaceInvalida(`No máximo ${MAX_ESPIRITO_EXTRA} atributos novos de Espírito`);
  }
  const face = { id: `esp-${novoId()}`, nome: validarNome(ficha, nome) };
  return { ...ficha, faces: { ...faces, espiritoExtra: [...faces.espiritoExtra, face] }, atualizadoEm: agora };
}

function exigirCriado(ficha: Ficha, id: string): void {
  if (!facesDe(ficha).espiritoExtra.some((f) => f.id === id)) {
    throw new FaceInvalida('Só atributos criados no jogo podem ser renomeados ou removidos');
  }
}

export function renomearEspirito(ficha: Ficha, id: string, nome: string, agora = Date.now()): Ficha {
  exigirCriado(ficha, id);
  const limpo = validarNome(ficha, nome, id);
  const faces = facesDe(ficha);
  const espiritoExtra = faces.espiritoExtra.map((f) => (f.id === id ? { ...f, nome: limpo } : f));
  return { ...ficha, faces: { ...faces, espiritoExtra }, atualizadoEm: agora };
}

/** Remove um atributo criado no jogo, junto com o valor dele. */
export function removerEspirito(ficha: Ficha, id: string, agora = Date.now()): Ficha {
  exigirCriado(ficha, id);
  const faces = facesDe(ficha);
  const valores = { ...faces.valores };
  delete valores[id];
  return {
    ...ficha,
    faces: { valores, espiritoExtra: faces.espiritoExtra.filter((f) => f.id !== id) },
    atualizadoEm: agora,
  };
}
