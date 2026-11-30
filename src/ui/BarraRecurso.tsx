import { useState } from 'preact/hooks';
import { ehBasico, NOMES_RECURSOS, type IdRecurso, type Recurso, type TipoMudanca } from '../dominio/ficha';
import { formatar } from '../rules/motor';
import { Entrada } from './comum';

interface Props {
  /** Vida, STA, Mana ou o id de um recurso personalizado. */
  recurso: IdRecurso;
  /** Nome para mostrar (obrigatório para personalizados). */
  nome?: string;
  /** Cor da barra (personalizados). */
  cor?: string;
  atual: number;
  max: number;
  /** Extra temporário (efeito de item, magia…). */
  extra?: number;
  onAplicar: (tipo: TipoMudanca, valor: number) => void;
  /** Ajuste manual do extra. Sem isto, o campo não aparece. */
  onExtra?: (valor: number) => void;
  /** Prefixo do id do campo, quando há vários cartões do mesmo recurso na página (board). */
  idPrefixo?: string;
}

const BOTOES: Record<Recurso, Record<TipoMudanca, string>> = {
  VIDA: { dano: 'Dano', cura: 'Cura' },
  STA: { dano: 'Gastar', cura: 'Recuperar' },
  MANA: { dano: 'Gastar', cura: 'Recuperar' },
};

export function BarraRecurso({ recurso, nome: nomeDado, cor, atual, max, extra = 0, onAplicar, onExtra, idPrefixo = 'qtd' }: Props) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const nome = nomeDado ?? (ehBasico(recurso) ? NOMES_RECURSOS[recurso] : 'Recurso');
  const botoes = ehBasico(recurso) ? BOTOES[recurso] : BOTOES.STA;
  const classe = ehBasico(recurso) ? `recurso-${recurso.toLowerCase()}` : 'recurso-personalizado';
  // Com extra, a barra vai até máximo + extra: o extra é um trecho mais claro logo depois do atual
  // (é o primeiro a sair no dano).
  const escala = max + Math.max(0, extra);
  const limitar = (v: number) => (escala > 0 ? Math.max(0, Math.min(100, (v / escala) * 100)) : 0);
  const pct = limitar(atual);
  const pctExtra = extra > 0 ? Math.min(limitar(extra), 100 - pct) : 0;
  const idInput = `${idPrefixo}-${recurso}`;

  const enviar = (tipo: TipoMudanca) => {
    const valor = Number(texto.replace(',', '.'));
    if (!texto.trim() || !Number.isFinite(valor) || valor <= 0) {
      setErro('Informe um número maior que zero');
      return;
    }
    setErro('');
    setTexto('');
    onAplicar(tipo, valor);
  };

  return (
    <section class={`recurso ${classe}`} aria-label={nome} style={cor ? { '--cor-recurso': cor } : undefined}>
      <div class="recurso-topo">
        <span class="recurso-nome">{nome}</span>
        <span class="recurso-valores">
          {extra > 0 && (
            <span class="selo-extra" data-testid={`extra-${recurso}`}>
              +{formatar(extra)} extra
            </span>
          )}
          <span class="recurso-valor" data-testid={`valor-${recurso}`} data-negativo={atual < 0}>
            {formatar(atual)} / {formatar(max)}
          </span>
        </span>
      </div>
      <div
        class="barra"
        role="meter"
        aria-label={`${nome} atual`}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={atual}
        aria-valuetext={`${formatar(atual)} de ${formatar(max)}${extra > 0 ? `, mais ${formatar(extra)} extra` : ''}`}
      >
        <div class="barra-preenchida" style={{ width: `${pct}%` }} />
        {pctExtra > 0 && <div class="barra-extra" style={{ width: `${pctExtra}%` }} />}
      </div>
      <div class="recurso-acoes">
        <label class="sr-only" for={idInput}>
          Quantidade de {nome}
        </label>
        <input
          id={idInput}
          type="text"
          inputMode="decimal"
          placeholder="0"
          value={texto}
          onInput={(e) => setTexto(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') enviar('dano');
          }}
        />
        <button type="button" class="btn btn-dano" onClick={() => enviar('dano')}>
          {botoes.dano}
        </button>
        <button type="button" class="btn btn-cura" onClick={() => enviar('cura')}>
          {botoes.cura}
        </button>
      </div>
      {onExtra && (
        <div class="campo-extra">
          <label>
            <span>
              Extra<span class="sr-only"> de {nome}</span>
            </span>
            <Entrada
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              valor={String(extra)}
              onConfirmar={(t) => {
                const v = t.trim() === '' ? 0 : Number(t);
                if (!Number.isFinite(v) || v < 0) {
                  setErro('O extra precisa ser um número maior ou igual a zero');
                  return false;
                }
                setErro('');
                onExtra(v);
              }}
            />
          </label>
        </div>
      )}
      {erro && (
        <p class="erro" role="alert">
          {erro}
        </p>
      )}
    </section>
  );
}
