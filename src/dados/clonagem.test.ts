import { describe, expect, it } from 'vitest';
import { clonarFicha, clonarPacote } from './clonagem';
import { RepositorioMemoria } from './memoria';
import type { PacoteFicha } from './repositorio';
import { criarFicha } from '../dominio/ficha';

const IMG = 'data:image/webp;base64,AAAA';

function pacoteExemplo(): PacoteFicha {
  const ficha = { ...criarFicha({ nome: 'Skar', nivel: 3 }, 1000), donoUid: 'jogador-1', extras: { VIDA: 5 } };
  const f = ficha.id;
  return {
    ficha,
    itens: [
      { id: 'i1', fichaId: f, nome: 'Espada', qtd: 1, peso: 2, imagemId: 'img1', criadoEm: 1, atualizadoEm: 1 } as never,
      { id: 'i2', fichaId: f, nome: 'Corda', qtd: 3, peso: 1, criadoEm: 1, atualizadoEm: 1 } as never,
    ],
    imagens: [
      { id: 'img1', fichaId: f, dataUrl: IMG, tipo: 'image/webp', largura: 1, altura: 1, bytes: 4, criadoEm: 1 },
      { id: 'img2', fichaId: f, dataUrl: IMG, tipo: 'image/webp', largura: 1, altura: 1, bytes: 4, criadoEm: 1 },
    ],
    journal: [
      { id: 'j1', fichaId: f, data: '2026-11-01', titulo: 'Sessão 1', texto: 'oi', imagens: ['img2'], criadoEm: 1, atualizadoEm: 1 },
    ],
    skills: [{ id: 's1', fichaId: f, nome: 'Soco', categoria: 'Técnica', descricao: '', criadoEm: 1, atualizadoEm: 1 } as never],
  };
}

describe('clonarPacote', () => {
  it('copia tudo com ids novos, nome "(cópia)" e sem jogador', () => {
    const orig = pacoteExemplo();
    const copia = clonarPacote(orig, 5000);
    const { ficha } = copia;

    expect(ficha.id).not.toBe(orig.ficha.id);
    expect(ficha.nome).toBe('Skar (cópia)');
    expect(ficha.donoUid).toBeUndefined();
    expect(ficha.nivel).toBe(3);
    expect(ficha.atributos).toEqual(orig.ficha.atributos);
    expect(ficha.atuais).toEqual(orig.ficha.atuais);
    expect(ficha.extras).toEqual({ VIDA: 5 });
    expect(ficha.criadoEm).toBe(5000);
    expect(ficha.atualizadoEm).toBe(5000);

    const todos = [...copia.itens, ...copia.imagens, ...copia.journal, ...copia.skills];
    expect(todos).toHaveLength(6);
    for (const doc of todos) expect(doc.fichaId).toBe(ficha.id);
    const idsOrig = new Set([...orig.itens, ...orig.imagens, ...orig.journal, ...orig.skills].map((d) => d.id));
    for (const doc of todos) expect(idsOrig.has(doc.id)).toBe(false);

    expect(copia.itens.map((i) => i.nome)).toEqual(['Espada', 'Corda']);
    expect(copia.skills[0]!.nome).toBe('Soco');
  });

  it('foto do item e imagens do journal apontam para as cópias das imagens', () => {
    const copia = clonarPacote(pacoteExemplo(), 5000);
    const ids = copia.imagens.map((i) => i.id);
    expect(copia.itens[0]!.imagemId).toBe(ids[0]);
    expect(copia.itens[1]!.imagemId).toBeUndefined();
    expect(copia.journal[0]!.imagens).toEqual([ids[1]]);
  });

  it('duplica uma ficha arquivada como ativa', () => {
    const orig = pacoteExemplo();
    orig.ficha.arquivadaEm = 2000;
    expect(clonarPacote(orig, 5000).ficha.arquivadaEm).toBeUndefined();
    expect(orig.ficha.arquivadaEm).toBe(2000);
  });

  it('não altera o original (cópia profunda)', () => {
    const orig = pacoteExemplo();
    const antes = JSON.parse(JSON.stringify(orig));
    const copia = clonarPacote(orig, 5000);
    copia.ficha.atributos.FOR = { base: 99 };
    copia.ficha.historico.push({ id: 'x' } as never);
    expect(orig).toEqual(antes);
  });
});

describe('clonarFicha', () => {
  it('grava a cópia no repositório e devolve o id novo; o original fica igual', async () => {
    const repo = new RepositorioMemoria();
    await repo.gravarPacote(pacoteExemplo());
    const [orig] = await repo.listar();
    const novoId = await clonarFicha(repo, orig!.id);

    expect(novoId).not.toBe(orig!.id);
    expect((await repo.listar()).map((f) => f.nome).sort()).toEqual(['Skar', 'Skar (cópia)']);
    expect(await repo.listarItens(novoId)).toHaveLength(2);
    expect(await repo.listarJournal(novoId)).toHaveLength(1);
    expect(await repo.listarSkills(novoId)).toHaveLength(1);
    expect(await repo.listarItens(orig!.id)).toHaveLength(2);
  });

  it('ficha que não existe vira erro', async () => {
    await expect(clonarFicha(new RepositorioMemoria(), 'nada')).rejects.toThrow('Ficha não encontrada');
  });
});
