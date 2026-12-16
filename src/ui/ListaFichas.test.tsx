import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { ListaFichas } from './ListaFichas';
import { ContextoSessao } from './papel';
import { RepositorioMemoria } from '../dados/memoria';
import { criarFicha } from '../dominio/ficha';
import { exportarFicha } from '../dados/exportacao';
import type { RepositorioFichas } from '../dados/repositorio';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ListaFichas', () => {
  it('Nova ficha cria, salva e navega', async () => {
    const repo = new RepositorioMemoria();
    const navegar = vi.fn();
    render(<ListaFichas repo={repo} navegar={navegar} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Nova ficha' }));
    await waitFor(() => expect(navegar).toHaveBeenCalled());
    const [resumo] = await repo.listar();
    expect(resumo!.nome).toBe('Novo personagem');
    expect(navegar).toHaveBeenCalledWith(`/ficha/${resumo!.id}`);
  });

  it('lista com raça, classe e nível', async () => {
    const repo = new RepositorioMemoria();
    await repo.salvar(criarFicha({ nome: 'Skar', raca: 'Humano', classe: 'Pugilista', nivel: 2 }));
    render(<ListaFichas repo={repo} navegar={() => {}} />);
    expect(await screen.findByText('Humano · Pugilista · Nível 2')).toBeTruthy();
  });

  it('se criar falhar, o erro aparece na tela em vez de não fazer nada', async () => {
    const repo = new RepositorioMemoria();
    vi.spyOn(repo, 'salvar').mockRejectedValue(new Error('banco travado'));
    const navegar = vi.fn();
    render(<ListaFichas repo={repo} navegar={navegar} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Criar Skar de exemplo' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível criar a ficha: banco travado');
    expect(navegar).not.toHaveBeenCalled();
  });

  it('se listar falhar, o erro aparece na tela', async () => {
    const repo = new RepositorioMemoria();
    vi.spyOn(repo as RepositorioFichas, 'observarFichas').mockImplementation((_, erro) => {
      erro?.(new Error('sem acesso ao armazenamento'));
      return () => {};
    });
    render(<ListaFichas repo={repo} navegar={() => {}} />);
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Não foi possível carregar as fichas: sem acesso ao armazenamento',
    );
  });

  it('importar backup cria a ficha e abre', async () => {
    const origem = new RepositorioMemoria();
    const f = criarFicha({ nome: 'Skar' });
    await origem.salvar(f);
    const texto = JSON.stringify(await exportarFicha(origem, f.id));

    const repo = new RepositorioMemoria();
    const navegar = vi.fn();
    render(<ListaFichas repo={repo} navegar={navegar} />);
    const arquivo = new File([texto], 'skar.caldron.json', { type: 'application/json' });
    fireEvent.change(await screen.findByLabelText('Importar backup (JSON)'), { target: { files: [arquivo] } });
    await waitFor(() => expect(navegar).toHaveBeenCalledWith(`/ficha/${f.id}`));
    expect((await repo.obter(f.id))!.nome).toBe('Skar');
  });

  it('importar por cima pede confirmação; recusar não mexe', async () => {
    const repo = new RepositorioMemoria();
    const f = criarFicha({ nome: 'Skar' });
    await repo.salvar(f);
    const texto = JSON.stringify(await exportarFicha(repo, f.id)).replace('"Skar"', '"Skar do backup"');
    const navegar = vi.fn();
    render(<ListaFichas repo={repo} navegar={navegar} />);
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.change(await screen.findByLabelText('Importar backup (JSON)'), {
      target: { files: [new File([texto], 'b.json')] },
    });
    await waitFor(() => expect(confirmar).toHaveBeenCalled());
    expect(confirmar.mock.calls[0]![0]).toContain('A ficha de Skar já existe');
    expect(navegar).not.toHaveBeenCalled();
    expect((await repo.obter(f.id))!.nome).toBe('Skar');
  });

  it('arquivo inválido mostra o erro', async () => {
    render(<ListaFichas repo={new RepositorioMemoria()} navegar={() => {}} />);
    fireEvent.change(await screen.findByLabelText('Importar backup (JSON)'), {
      target: { files: [new File(['{"oi":1}'], 'x.json')] },
    });
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Não foi possível importar o backup: Este arquivo não é uma ficha do Caldron Sheets',
    );
  });

  it('Duplicar cria a cópia e abre ela', async () => {
    const repo = new RepositorioMemoria();
    await repo.salvar(criarFicha({ nome: 'Skar' }));
    const navegar = vi.fn();
    render(<ListaFichas repo={repo} navegar={navegar} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Duplicar Skar' }));
    await waitFor(() => expect(navegar).toHaveBeenCalled());
    const copia = (await repo.listar()).find((f) => f.nome === 'Skar (cópia)');
    expect(copia).toBeTruthy();
    expect(navegar).toHaveBeenCalledWith(`/ficha/${copia!.id}`);
  });

  it('arquiva sem excluir e restaura para a lista Ativas', async () => {
    const repo = new RepositorioMemoria();
    const f = criarFicha({ nome: 'Skar' });
    await repo.salvar(f);
    const excluir = vi.spyOn(repo, 'excluir');
    render(<ListaFichas repo={repo} navegar={() => {}} />);

    fireEvent.click(await screen.findByRole('button', { name: 'Arquivar Skar' }));
    expect(await screen.findByText('Nenhuma ficha ativa.')).toBeTruthy();
    expect(excluir).not.toHaveBeenCalled();
    expect(await repo.obter(f.id)).toMatchObject({ id: f.id, arquivadaEm: expect.any(Number) });

    fireEvent.click(screen.getByRole('button', { name: 'Arquivadas (1)' }));
    expect(screen.getByRole('link', { name: /^Skar/ }).getAttribute('href')).toBe(`#/ficha/${f.id}`);
    expect(screen.queryByRole('button', { name: 'Excluir Skar' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Restaurar Skar' }));
    expect(await screen.findByText('Nenhuma ficha arquivada.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ativas' }));
    expect(await screen.findByRole('link', { name: /^Skar/ })).toBeTruthy();
    expect((await repo.obter(f.id))!.arquivadaEm).toBeNull();
  });

  it('jogador vê a própria ficha arquivada, sem controles de arquivo', async () => {
    const repo = new RepositorioMemoria();
    const f = { ...criarFicha({ nome: 'Skar' }), donoUid: 'j' };
    await repo.salvar(f);
    await repo.definirArquivamento(f.id, 2000);
    render(<ContextoSessao.Provider value={{ papel: 'jogador', uid: 'j', jogadores: [] }}>
      <ListaFichas repo={repo} navegar={() => {}} />
    </ContextoSessao.Provider>);
    expect(screen.queryByRole('link', { name: /^Skar/ })).toBeNull();
    fireEvent.click(await screen.findByRole('button', { name: 'Arquivadas (1)' }));
    expect(screen.getByRole('link', { name: /^Skar/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /arquivar|restaurar/i })).toBeNull();
  });

  it('excluir pede confirmação', async () => {
    const repo = new RepositorioMemoria();
    await repo.salvar(criarFicha({ nome: 'Skar' }));
    render(<ListaFichas repo={repo} navegar={() => {}} />);

    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir Skar' }));
    expect(confirmar).toHaveBeenCalledWith('Excluir a ficha de Skar? Isso não pode ser desfeito.');
    expect(await repo.listar()).toHaveLength(1);

    confirmar.mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: 'Excluir Skar' }));
    expect(await screen.findByText('Nenhuma ficha ainda.')).toBeTruthy();
    expect(await repo.listar()).toHaveLength(0);
  });
});
