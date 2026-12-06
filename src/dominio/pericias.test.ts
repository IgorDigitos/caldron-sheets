import { describe, expect, it } from 'vitest';
import { criarFicha, type Ficha } from './ficha';
import { BONUS_PERICIA, ehPericia, marcarPericia, PERICIAS, periciasEmOrdem, temPericia } from './pericias';
import { ATRIBUTOS } from '../rules/caldronis';

const T = 1_700_000_000_000;

describe('perícias — lista', () => {
  it('são 19, com ids únicos e atributos válidos', () => {
    expect(PERICIAS).toHaveLength(19);
    expect(new Set(PERICIAS.map((p) => p.id)).size).toBe(19);
    for (const p of PERICIAS) expect(ATRIBUTOS).toContain(p.atributo);
    expect(BONUS_PERICIA).toBe('Vantagem ou +5');
  });

  it('quantas por atributo', () => {
    const contar = (a: string) => PERICIAS.filter((p) => p.atributo === a).length;
    expect([contar('FOR'), contar('DES'), contar('CON'), contar('SAB'), contar('INT'), contar('CAR')]).toEqual([1, 3, 1, 5, 5, 4]);
  });

  it('ordem alfabética pt-BR (acento não bagunça)', () => {
    expect(periciasEmOrdem().map((p) => p.nome)).toEqual([
      'Acrobacia',
      'Adestrar Animais',
      'Arcanismo',
      'Atletismo',
      'Atuação',
      'Enganação',
      'Fortitude',
      'Furtividade',
      'História',
      'Intimidação',
      'Intuição',
      'Investigação',
      'Medicina',
      'Natureza',
      'Percepção',
      'Persuasão',
      'Prestidigitação',
      'Religião',
      'Sobrevivência',
    ]);
  });

  it('ehPericia', () => {
    expect(ehPericia('furtividade')).toBe(true);
    expect(ehPericia('voar')).toBe(false);
  });
});

describe('perícias — marcar', () => {
  const ficha = () => criarFicha({ nome: 'Skar' }, T);

  it('ficha nova e ficha antiga (sem o campo) não têm nenhuma', () => {
    expect(ficha().pericias).toEqual([]);
    const antiga: Ficha = { ...ficha() };
    delete antiga.pericias;
    expect(temPericia(antiga, 'atletismo')).toBe(false);
    expect(marcarPericia(antiga, 'atletismo', true, T + 1).pericias).toEqual(['atletismo']);
  });

  it('liga, desliga e atualiza atualizadoEm', () => {
    const a = marcarPericia(ficha(), 'furtividade', true, T + 1);
    expect(temPericia(a, 'furtividade')).toBe(true);
    expect(a.atualizadoEm).toBe(T + 1);
    const b = marcarPericia(marcarPericia(a, 'atletismo', true, T + 2), 'furtividade', false, T + 3);
    expect(b.pericias).toEqual(['atletismo']);
    expect(b.atualizadoEm).toBe(T + 3);
  });

  it('não duplica, ignora id desconhecido e nada a mudar devolve a mesma ficha', () => {
    const a = marcarPericia(ficha(), 'medicina', true, T + 1);
    expect(marcarPericia(a, 'medicina', true, T + 2)).toBe(a);
    expect(marcarPericia(a, 'atletismo', false, T + 2)).toBe(a);
    expect(marcarPericia(a, 'voar', true, T + 2)).toBe(a);
  });
});
