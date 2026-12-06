import type { ComponentChildren } from 'preact';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { PerfilTela } from './PerfilTela';
import { ContextoSessao, type InfoSessao } from './papel';
import { RepositorioMemoria } from '../dados/memoria';
import { criarFicha, type Ficha } from '../dominio/ficha';
import { definirFace, facesDe } from '../dominio/faces';
import { criarSkill } from '../dominio/skills';
import { SKAR } from '../rules/fixtures/skar';
import { SKAR_SKILLS } from '../rules/fixtures/skarSkills';

const MESTRE: InfoSessao = { papel: 'mestre', jogadores: [] };
const JOGADOR: InfoSessao = { papel: 'jogador', uid: 'u1', jogadores: [] };
const com = (sessao: InfoSessao, filho: ComponentChildren) => (
  <ContextoSessao.Provider value={sessao}>{filho}</ContextoSessao.Provider>
);

afterEach(() => {
  vi.restoreAllMocks();
});

async function montar(sessao: InfoSessao, ajustar = (f: Ficha) => f) {
  const repo = new RepositorioMemoria();
  const ficha = ajustar(criarFicha({ nome: 'Skar Lionet', raca: 'Humano', classe: 'Pugilista', ...SKAR }));
  await repo.salvar(ficha);
  for (const [i, d] of SKAR_SKILLS.entries()) await repo.salvarSkill(criarSkill(ficha.id, d, 1000 + i));
  render(com(sessao, <PerfilTela repo={repo} id={ficha.id} />));
  await screen.findByRole('heading', { name: 'Skar Lionet' });
  await screen.findByRole('region', { name: 'Talentos' });
  const salva = async () => (await repo.obter(ficha.id))!;
  return { repo, ficha, salva };
}

describe('PerfilTela — seções', () => {
  it('aba Perfil selecionada e as 4 seções na ordem', async () => {
    await montar(JOGADOR);
    expect(screen.getByRole('tab', { name: 'Perfil' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Identidade',
      'Talentos',
      'Faces da Alma',
    ]);
    expect(screen.getByRole('group', { name: 'Perícias' })).toBeTruthy();
  });
});

describe('PerfilTela — Identidade', () => {
  it('Mestre muda nome, raça, classe, classe informal, idioma, altura, alinhamento e idade', async () => {
    const { salva } = await montar(MESTRE);
    const id = screen.getByRole('region', { name: 'Identidade' });
    fireEvent.change(within(id).getByLabelText('Nome'), { target: { value: 'Skar' } });
    expect(screen.getByRole('heading', { level: 1, name: 'Skar' })).toBeTruthy();
    fireEvent.change(within(id).getByLabelText('Classe'), { target: { value: 'Monge' } });
    fireEvent.change(within(id).getByLabelText('Raça'), { target: { value: 'Anão' } });
    fireEvent.change(within(id).getByLabelText('Classe informal'), { target: { value: 'Punho de Ferro' } });
    await waitFor(async () => expect((await salva()).classeInformal).toBe('Punho de Ferro'));
    const extra = { idioma: 'Comum, Anão', altura: '1,45 m', alinhamento: 'Leal e Bom', idade: '87' };
    for (const [rotulo, valor] of [['Idioma', extra.idioma], ['Altura', extra.altura], ['Alinhamento', extra.alinhamento], ['Idade', extra.idade]]) {
      fireEvent.change(within(id).getByLabelText(rotulo!), { target: { value: valor } });
    }
    await waitFor(async () => expect(await salva()).toMatchObject(extra));
    expect(await salva()).toMatchObject({ nome: 'Skar', raca: 'Anão', classe: 'Monge' });
    fireEvent.change(within(id).getByLabelText('Nome'), { target: { value: '  ' } });
    expect(screen.getByRole('heading', { level: 1, name: 'Sem nome' })).toBeTruthy();
  });

  it('jogador só lê', async () => {
    await montar(JOGADOR, (f) => ({ ...f, classeInformal: 'Punho de Ferro' }));
    const id = screen.getByRole('region', { name: 'Identidade' });
    expect(within(id).queryByRole('textbox')).toBeNull();
    expect(within(id).getByText('Punho de Ferro')).toBeTruthy();
    expect(within(id).getByText('Pugilista')).toBeTruthy();
  });
});

describe('PerfilTela — Perícias', () => {
  it('lista em ordem alfabética, caixa à esquerda e sigla do atributo', async () => {
    await montar(JOGADOR);
    const grupo = screen.getByRole('group', { name: 'Perícias' });
    const caixas = within(grupo).getAllByRole('checkbox');
    expect(caixas).toHaveLength(19);
    const nomes = within(grupo)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.pericia-nome')!.textContent);
    expect(nomes.slice(0, 5)).toEqual(['Acrobacia', 'Adestrar Animais', 'Arcanismo', 'Atletismo', 'Atuação']);
    expect(nomes.at(-1)).toBe('Sobrevivência');
    const label = caixas[0]!.closest('label')!;
    expect(label.firstElementChild).toBe(caixas[0]); // caixa vem antes do nome
    expect(label.textContent).toBe('AcrobaciaDES');
    expect(within(grupo).queryByText('Vantagem ou +5')).toBeNull();
  });

  it('jogador marca: mostra "Vantagem ou +5" e salva; desmarcar tira', async () => {
    const { salva } = await montar(JOGADOR);
    const furtividade = screen.getByRole('checkbox', { name: 'Furtividade (DES)' });
    fireEvent.click(furtividade);
    const item = furtividade.closest('li')!;
    expect(within(item).getByText('Vantagem ou +5')).toBeTruthy();
    await waitFor(async () => expect((await salva()).pericias).toEqual(['furtividade']));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Furtividade (DES)' }));
    expect(within(item).queryByText('Vantagem ou +5')).toBeNull();
    await waitFor(async () => expect((await salva()).pericias).toEqual([]));
  });
});

describe('PerfilTela — Talentos', () => {
  it('mostra os talentos do Skar e o jogador usa', async () => {
    const { salva } = await montar(JOGADOR);
    const talentos = screen.getByRole('region', { name: 'Talentos' });
    const dupla = within(talentos).getByRole('article', { name: 'Dupla Empunhadura' });
    expect(within(talentos).queryByRole('article', { name: 'Punhos de Pedra' })).toBeNull(); // técnica
    expect(within(talentos).queryByRole('button', { name: '+ Talento' })).toBeNull();
    fireEvent.click(within(dupla).getByRole('button', { name: 'Usar (−1 Stamina)' }));
    expect((await screen.findByRole('status')).textContent).toBe('Usou Dupla Empunhadura: −1 Stamina');
    await waitFor(async () => expect((await salva()).atuais.STA).toBe(19));
  });

  it('Mestre cria um talento (sem escolher tipo)', async () => {
    const { repo, ficha } = await montar(MESTRE);
    fireEvent.click(screen.getByRole('button', { name: '+ Talento' }));
    const form = screen.getByRole('form', { name: 'Nova skill' });
    expect(within(form).getByRole('heading', { name: 'Novo talento' })).toBeTruthy();
    expect(within(form).queryByLabelText('Tipo')).toBeNull();
    fireEvent.input(within(form).getByLabelText('Nome'), { target: { value: 'Olhar Atento' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Salvar skill' }));
    const talentos = await screen.findByRole('region', { name: 'Talentos' });
    await waitFor(() => expect(within(talentos).getByRole('article', { name: 'Olhar Atento' })).toBeTruthy());
    expect((await repo.listarSkills(ficha.id)).find((s) => s.nome === 'Olhar Atento')!.categoria).toBe('talento');
  });
});

describe('PerfilTela — Faces da Alma', () => {
  it('mostra os 3 grupos (Almas e Ambição dentro do Espírito); Mestre muda valor', async () => {
    const { salva } = await montar(MESTRE);
    const faces = screen.getByRole('region', { name: 'Faces da Alma' });
    expect(within(faces).getAllByRole('group').map((g) => g.querySelector('legend')!.textContent)).toEqual([
      'Espírito',
      'Virtudes',
      'Desejos',
    ]);
    const espirito = within(faces).getByRole('group', { name: 'Espírito' });
    expect(within(espirito).getAllByRole('spinbutton')).toHaveLength(7);
    fireEvent.change(within(faces).getByLabelText('Ira'), { target: { value: '3' } });
    fireEvent.change(within(faces).getByLabelText('Almas'), { target: { value: '-2' } });
    await waitFor(async () => expect(facesDe(await salva()).valores).toEqual({ ira: 3, almas: -2 }));
  });

  it('valor decimal é recusado e o campo volta', async () => {
    const { salva } = await montar(MESTRE);
    const luz = screen.getByLabelText('Luz') as HTMLInputElement;
    fireEvent.change(luz, { target: { value: '1.5' } });
    expect((await screen.findByRole('alert')).textContent).toBe('O valor precisa ser um número inteiro');
    expect(luz.value).toBe('0');
    expect(facesDe(await salva()).valores).toEqual({});
  });

  it('Mestre adiciona, renomeia e remove atributo de Espírito', async () => {
    const { salva } = await montar(MESTRE);
    const espirito = () => screen.getByRole('group', { name: 'Espírito' });
    fireEvent.input(within(espirito()).getByLabelText('Nome do novo atributo de Espírito'), { target: { value: 'Vazio' } });
    fireEvent.click(within(espirito()).getByRole('button', { name: '+ Adicionar' }));
    fireEvent.change(await within(espirito()).findByLabelText('Vazio'), { target: { value: '1' } });
    await waitFor(async () => expect(facesDe(await salva()).espiritoExtra.map((f) => f.nome)).toEqual(['Vazio']));
    expect(within(espirito()).queryByRole('button', { name: 'Remover Luz' })).toBeNull();

    vi.spyOn(window, 'prompt').mockReturnValue('Abismo');
    fireEvent.click(within(espirito()).getByRole('button', { name: 'Renomear Vazio' }));
    expect(await within(espirito()).findByLabelText('Abismo')).toBeTruthy();

    // nome repetido avisa e não cria
    fireEvent.input(within(espirito()).getByLabelText('Nome do novo atributo de Espírito'), { target: { value: 'luz' } });
    fireEvent.click(within(espirito()).getByRole('button', { name: '+ Adicionar' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Já existe luz no Espírito');

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    fireEvent.click(within(espirito()).getByRole('button', { name: 'Remover Abismo' }));
    await waitFor(async () => expect(facesDe(await salva())).toEqual({ valores: {}, espiritoExtra: [] }));
    expect(within(espirito()).queryByLabelText('Abismo')).toBeNull();
  });

  it('jogador só vê os valores', async () => {
    await montar(JOGADOR, (f) => definirFace(f, 'fe', 2));
    const faces = screen.getByRole('region', { name: 'Faces da Alma' });
    expect(within(faces).queryByRole('spinbutton')).toBeNull();
    expect(within(faces).queryByRole('button')).toBeNull();
    expect(within(faces).queryByRole('form')).toBeNull();
    expect(screen.getByTestId('face-fe').textContent).toBe('2');
  });
});
