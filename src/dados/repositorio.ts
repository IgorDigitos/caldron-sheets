// A tela só conhece esta interface. Etapas 2–3: Dexie (IndexedDB). Etapa 4: Firestore.

import type { Ficha } from '../dominio/ficha';
import type { Item } from '../dominio/inventario';
import type { EntradaJournal } from '../dominio/journal';
import type { DefRecurso } from '../dominio/recursos';
import type { Skill } from '../dominio/skills';
import type { Imagem } from '../midia/imagem';

export interface ResumoFicha {
  id: string;
  nome: string;
  nivel: number;
  raca: string;
  classe: string;
  atualizadoEm: number;
  donoUid?: string;
  arquivadaEm?: number | null;
}

/** Tudo de um personagem, como vai no arquivo de exportação. */
export interface PacoteFicha {
  ficha: Ficha;
  itens: Item[];
  imagens: Imagem[];
  journal: EntradaJournal[];
  skills: Skill[];
}

export interface RepositorioFichas {
  /** Inclui arquivadas. Cada tela aplica seu próprio filtro; migração e catálogo precisam de todas. */
  listar(): Promise<ResumoFicha[]>;
  obter(id: string): Promise<Ficha | undefined>;
  /** Edita os dados sem mudar o estado de arquivamento. */
  salvar(ficha: Ficha): Promise<void>;
  /** Altera apenas o arquivo; null restaura. Na nuvem, só o Mestre pode gravar. */
  definirArquivamento(id: string, em: number | null): Promise<void>;
  /** Exclui a ficha e tudo dela (itens, imagens, journal, skills). */
  excluir(id: string): Promise<void>;
  /**
   * Acompanha ao vivo todas as fichas que este repositório enxerga (board do Mestre). Chama `ouvinte`
   * com a lista completa logo ao começar e a cada mudança, inclusive vinda de outro aparelho.
   * Devolve o "parar".
   */
  observarFichas(ouvinte: (fichas: Ficha[]) => void, erro?: (e: unknown) => void): () => void;

  listarItens(fichaId: string): Promise<Item[]>;
  salvarItem(item: Item): Promise<void>;
  excluirItem(id: string): Promise<void>;

  obterImagem(id: string): Promise<Imagem | undefined>;
  salvarImagem(imagem: Imagem): Promise<void>;
  excluirImagem(id: string): Promise<void>;

  listarJournal(fichaId: string): Promise<EntradaJournal[]>;
  salvarEntrada(entrada: EntradaJournal): Promise<void>;
  excluirEntrada(id: string): Promise<void>;

  /** Catálogo de recursos personalizados da campanha (ex.: Ímpeto). */
  listarRecursos(): Promise<DefRecurso[]>;
  salvarRecurso(def: DefRecurso): Promise<void>;
  excluirRecurso(id: string): Promise<void>;

  listarSkills(fichaId: string): Promise<Skill[]>;
  salvarSkill(skill: Skill): Promise<void>;
  excluirSkill(id: string): Promise<void>;

  /** Lê tudo de uma ficha de uma vez (para exportar). */
  obterPacote(fichaId: string): Promise<PacoteFicha | undefined>;
  /** Grava o pacote inteiro, substituindo o que existir com o mesmo id da ficha. Tudo ou nada. */
  gravarPacote(pacote: PacoteFicha): Promise<void>;
}

export function resumir(f: Ficha): ResumoFicha {
  return {
    id: f.id,
    nome: f.nome,
    nivel: f.nivel,
    raca: f.raca,
    classe: f.classe,
    atualizadoEm: f.atualizadoEm,
    ...(f.donoUid ? { donoUid: f.donoUid } : {}),
    ...(f.arquivadaEm != null ? { arquivadaEm: f.arquivadaEm } : {}),
  };
}

/** Sem mutar a ficha nem copiar uma marcação antiga de arquivamento. */
export function preservarArquivamento(ficha: Ficha, existente?: Ficha): Ficha {
  const nova = { ...ficha };
  delete nova.arquivadaEm;
  if (existente?.arquivadaEm !== undefined) nova.arquivadaEm = existente.arquivadaEm;
  return nova;
}
