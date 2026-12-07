// Rodapé que diz se este aparelho está na versão publicada. Confere /versao.json (gerado no build,
// sem cache) ao abrir e a cada 5 minutos. Desatualizado: botão que tira o service worker e o cache
// antigos e recarrega — resolve até o caso de o app ficar preso numa versão velha.

import { useEffect, useState } from 'preact/hooks';

export const INTERVALO_VERSAO = 5 * 60 * 1000;

/** Versão publicada no site; `null` sem rede ou resposta estranha (aí não dá para afirmar nada). */
export async function versaoPublicada(buscar: typeof fetch = fetch): Promise<string | null> {
  try {
    const r = await buscar('/versao.json', { cache: 'no-store' });
    if (!r.ok) return null;
    const { versao } = (await r.json()) as { versao?: unknown };
    return typeof versao === 'string' ? versao : null;
  } catch {
    return null;
  }
}

async function recarregar() {
  const registros = (await navigator.serviceWorker?.getRegistrations()) ?? [];
  await Promise.all(registros.map((r) => r.unregister()));
  if ('caches' in window) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
  location.reload();
}

export function RodapeVersao({
  atual = import.meta.env.VITE_VERSAO as string | undefined,
  buscar = fetch,
}: {
  atual?: string;
  buscar?: typeof fetch;
}) {
  const [desatualizada, setDesatualizada] = useState(false);
  useEffect(() => {
    const conferir = async () => {
      const publicada = await versaoPublicada(buscar);
      if (publicada && atual) setDesatualizada(publicada !== atual);
    };
    void conferir();
    const t = setInterval(() => void conferir(), INTERVALO_VERSAO);
    return () => clearInterval(t);
  }, [atual, buscar]);

  return (
    <footer class="rodape-versao" aria-live="polite">
      {desatualizada ? (
        <button type="button" class="btn btn-secundario" onClick={() => void recarregar()}>
          Versão desatualizada: recarregue a página
        </button>
      ) : (
        'Versão atualizada'
      )}
    </footer>
  );
}
