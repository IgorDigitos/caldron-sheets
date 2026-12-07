import { render, screen, waitFor, act } from '@testing-library/preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { INTERVALO_VERSAO, RodapeVersao, versaoPublicada } from './RodapeVersao';

const resposta = (corpo: unknown, ok = true) => (async () => ({ ok, json: async () => corpo }) as Response) as typeof fetch;

afterEach(() => vi.useRealTimers());

describe('versaoPublicada', () => {
  it('lê a versão; sem rede ou resposta estranha = null', async () => {
    expect(await versaoPublicada(resposta({ versao: 'b2' }))).toBe('b2');
    expect(await versaoPublicada(resposta({ versao: 'b2' }, false))).toBeNull();
    expect(await versaoPublicada(resposta({ outra: 1 }))).toBeNull();
    expect(await versaoPublicada((async () => Promise.reject(new Error('offline'))) as typeof fetch)).toBeNull();
  });
});

describe('RodapeVersao', () => {
  it('mesma versão: "Versão atualizada"', async () => {
    render(<RodapeVersao atual="b1" buscar={resposta({ versao: 'b1' })} />);
    await waitFor(() => expect(screen.getByText('Versão atualizada')).toBeTruthy());
  });

  it('confere de novo a cada 5 minutos e pede para recarregar quando sai versão nova', async () => {
    vi.useFakeTimers();
    let publicada = 'b1';
    const buscar = vi.fn(async () => ({ ok: true, json: async () => ({ versao: publicada }) }) as Response);
    render(<RodapeVersao atual="b1" buscar={buscar as typeof fetch} />);
    await act(async () => {});
    expect(screen.queryByRole('button')).toBeNull();
    publicada = 'b2';
    await act(async () => {
      vi.advanceTimersByTime(INTERVALO_VERSAO);
    });
    await act(async () => {});
    expect(buscar).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('button', { name: 'Versão desatualizada: recarregue a página' })).toBeTruthy();
  });

  it('sem rede não acusa versão velha', async () => {
    render(<RodapeVersao atual="b1" buscar={resposta({}, false)} />);
    await waitFor(() => expect(screen.getByText('Versão atualizada')).toBeTruthy());
  });
});
