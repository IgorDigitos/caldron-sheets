// Perícias da aba Perfil: lista fixa do sistema, cada uma ligada a um atributo. Marcada = o
// personagem tem a perícia e ganha "Vantagem ou +5" (por enquanto só um lembrete na tela).

import type { Atributo } from '../rules/caldronis';
import type { Ficha } from './ficha';

export const PERICIAS = [
  { id: 'atletismo', nome: 'Atletismo', atributo: 'FOR' },
  { id: 'acrobacia', nome: 'Acrobacia', atributo: 'DES' },
  { id: 'furtividade', nome: 'Furtividade', atributo: 'DES' },
  { id: 'prestidigitacao', nome: 'Prestidigitação', atributo: 'DES' },
  { id: 'fortitude', nome: 'Fortitude', atributo: 'CON' },
  { id: 'adestrar-animais', nome: 'Adestrar Animais', atributo: 'SAB' },
  { id: 'intuicao', nome: 'Intuição', atributo: 'SAB' },
  { id: 'medicina', nome: 'Medicina', atributo: 'SAB' },
  { id: 'percepcao', nome: 'Percepção', atributo: 'SAB' },
  { id: 'sobrevivencia', nome: 'Sobrevivência', atributo: 'SAB' },
  { id: 'arcanismo', nome: 'Arcanismo', atributo: 'INT' },
  { id: 'historia', nome: 'História', atributo: 'INT' },
  { id: 'investigacao', nome: 'Investigação', atributo: 'INT' },
  { id: 'natureza', nome: 'Natureza', atributo: 'INT' },
  { id: 'religiao', nome: 'Religião', atributo: 'INT' },
  { id: 'atuacao', nome: 'Atuação', atributo: 'CAR' },
  { id: 'enganacao', nome: 'Enganação', atributo: 'CAR' },
  { id: 'intimidacao', nome: 'Intimidação', atributo: 'CAR' },
  { id: 'persuasao', nome: 'Persuasão', atributo: 'CAR' },
] as const satisfies readonly { id: string; nome: string; atributo: Atributo }[];

export type Pericia = (typeof PERICIAS)[number];
export type IdPericia = Pericia['id'];

export const BONUS_PERICIA = 'Vantagem ou +5';

const IDS = new Set<string>(PERICIAS.map((p) => p.id));

export function ehPericia(id: string): id is IdPericia {
  return IDS.has(id);
}

/** As perícias em ordem alfabética (pt-BR), como aparecem na ficha. */
export function periciasEmOrdem(): readonly Pericia[] {
  return [...PERICIAS].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function temPericia(ficha: Pick<Ficha, 'pericias'>, id: IdPericia): boolean {
  return (ficha.pericias ?? []).includes(id);
}

/** Marca ou desmarca. Id desconhecido ou nada a mudar devolve a mesma ficha. */
export function marcarPericia(ficha: Ficha, id: string, tem: boolean, agora = Date.now()): Ficha {
  if (!ehPericia(id) || temPericia(ficha, id) === tem) return ficha;
  const atuais = (ficha.pericias ?? []).filter(ehPericia);
  const pericias = tem ? [...atuais, id] : atuais.filter((p) => p !== id);
  return { ...ficha, pericias, atualizadoEm: agora };
}
