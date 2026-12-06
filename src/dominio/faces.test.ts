import { describe, expect, it } from 'vitest';
import { criarFicha, type Ficha } from './ficha';
import {
  adicionarEspirito,
  COMPLEMENTARES,
  definirFace,
  DESEJOS,
  ESPIRITO_PADRAO,
  espiritoDe,
  FaceInvalida,
  facesDe,
  MAX_ESPIRITO_EXTRA,
  removerEspirito,
  renomearEspirito,
  valorFace,
  VIRTUDES,
} from './faces';

const T = 1_700_000_000_000;
const ficha = () => criarFicha({ nome: 'Skar' }, T);
const nomes = (l: readonly { nome: string }[]) => l.map((f) => f.nome);

describe('Faces da Alma — listas', () => {
  it('Espírito, Virtudes, Desejos e complementares', () => {
    expect(nomes(ESPIRITO_PADRAO)).toEqual(['Luz', 'Sombra', 'Equilíbrio', 'Caos', 'Força']);
    expect(nomes(VIRTUDES)).toEqual([
      'Generosidade',
      'Temperança',
      'Humildade',
      'Esperança',
      'Honra',
      'Fortaleza',
      'Prudência',
      'Justiça',
      'Fé',
      'Valentia',
    ]);
    expect(nomes(DESEJOS)).toEqual(['Ganância', 'Ira', 'Orgulho', 'Melancolia', 'Infâmia', 'Covardia', 'Luxúria', 'Corrupção', 'Dúvida', 'Preguiça']);
    expect(nomes(COMPLEMENTARES)).toEqual(['Almas', 'Ambição']);
    const ids = [...ESPIRITO_PADRAO, ...VIRTUDES, ...DESEJOS, ...COMPLEMENTARES].map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ficha nova e ficha antiga: tudo 0, Espírito padrão', () => {
    const antiga: Ficha = { ...ficha() };
    delete antiga.faces;
    for (const f of [ficha(), antiga]) {
      expect(valorFace(f, 'luz')).toBe(0);
      expect(valorFace(f, 'ambicao')).toBe(0);
      expect(nomes(espiritoDe(f))).toEqual(nomes(ESPIRITO_PADRAO));
    }
    expect(facesDe(antiga)).toEqual({ valores: {}, espiritoExtra: [] });
  });
});

describe('Faces da Alma — valores', () => {
  it('define valor atual (inteiro, pode ser negativo)', () => {
    const a = definirFace(ficha(), 'ira', 2, T + 1);
    expect(valorFace(a, 'ira')).toBe(2);
    expect(a.atualizadoEm).toBe(T + 1);
    expect(valorFace(definirFace(a, 'ira', -1), 'ira')).toBe(-1);
    expect(definirFace(a, 'ira', 2, T + 5)).toBe(a); // nada mudou
  });

  it('recusa decimal e atributo desconhecido', () => {
    expect(() => definirFace(ficha(), 'luz', 1.5)).toThrow('número inteiro');
    expect(() => definirFace(ficha(), 'FOR', 1)).toThrow(FaceInvalida);
  });
});

describe('Faces da Alma — Espírito criado no jogo', () => {
  it('adiciona com valor 0, depois dos padrão, e aceita valor', () => {
    const a = adicionarEspirito(ficha(), '  Vazio   Eterno ', T + 1);
    const novo = facesDe(a).espiritoExtra[0]!;
    expect(novo.nome).toBe('Vazio Eterno');
    expect(novo.id).toMatch(/^esp-/);
    expect(nomes(espiritoDe(a)).at(-1)).toBe('Vazio Eterno');
    expect(valorFace(a, novo.id)).toBe(0);
    expect(valorFace(definirFace(a, novo.id, 4), novo.id)).toBe(4);
    expect(a.atualizadoEm).toBe(T + 1);
  });

  it('nome vazio, longo ou repetido (sem ligar para maiúsculas/acentos) é recusado', () => {
    expect(() => adicionarEspirito(ficha(), '   ')).toThrow('precisa de um nome');
    expect(() => adicionarEspirito(ficha(), 'x'.repeat(41))).toThrow('longo demais');
    expect(() => adicionarEspirito(ficha(), 'equilibrio')).toThrow('Já existe');
    const a = adicionarEspirito(ficha(), 'Vazio');
    expect(() => adicionarEspirito(a, 'VAZIO')).toThrow('Já existe');
  });

  it(`no máximo ${MAX_ESPIRITO_EXTRA}`, () => {
    let f = ficha();
    for (let i = 0; i < MAX_ESPIRITO_EXTRA; i++) f = adicionarEspirito(f, `Novo ${i}`);
    expect(() => adicionarEspirito(f, 'Mais um')).toThrow(`No máximo ${MAX_ESPIRITO_EXTRA}`);
  });

  it('renomeia (pode manter o próprio nome) e remove junto com o valor', () => {
    const a = adicionarEspirito(ficha(), 'Vazio');
    const id = facesDe(a).espiritoExtra[0]!.id;
    const b = renomearEspirito(definirFace(a, id, 3), id, 'Abismo', T + 2);
    expect(nomes(espiritoDe(b)).at(-1)).toBe('Abismo');
    expect(renomearEspirito(b, id, 'abismo').faces!.espiritoExtra[0]!.nome).toBe('abismo');
    expect(() => renomearEspirito(b, id, 'Luz')).toThrow('Já existe');
    const c = removerEspirito(b, id, T + 3);
    expect(facesDe(c)).toEqual({ valores: {}, espiritoExtra: [] });
    expect(c.atualizadoEm).toBe(T + 3);
  });

  it('os padrão não podem ser renomeados nem removidos', () => {
    expect(() => removerEspirito(ficha(), 'luz')).toThrow('Só atributos criados');
    expect(() => renomearEspirito(ficha(), 'forca', 'Poder')).toThrow(FaceInvalida);
  });
});
