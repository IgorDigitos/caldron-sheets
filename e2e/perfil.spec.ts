// Aba Perfil: identidade, perícias, talentos e Faces da Alma.

import { expect, test } from '@playwright/test';
import { abrirComoNovoMestre, limparEmulador, recarregar } from './ajuda';

test.beforeEach(limparEmulador);

test('Mestre preenche o Perfil e tudo continua depois de reabrir', async ({ page }) => {
  await abrirComoNovoMestre(page);
  await page.getByRole('button', { name: 'Criar Skar de exemplo' }).click();
  await expect(page.getByRole('heading', { name: 'Skar Lionet' })).toBeVisible();
  await page.getByRole('tab', { name: 'Perfil' }).click();

  const identidade = page.getByRole('region', { name: 'Identidade' });
  await identidade.getByLabel('Classe informal').fill('Punho de Ferro');
  await identidade.getByLabel('Classe informal').press('Tab');

  await page.getByRole('checkbox', { name: 'Furtividade (DES)' }).check();
  await expect(page.getByRole('listitem').filter({ hasText: 'Furtividade' })).toContainText('Vantagem ou +5');

  // Talentos do Skar saíram da aba Skills e estão aqui.
  await expect(page.getByRole('region', { name: 'Talentos' }).getByRole('article', { name: 'Dupla Empunhadura' })).toBeVisible();

  const espirito = page.getByRole('group', { name: 'Espírito' });
  await espirito.getByLabel('Nome do novo atributo de Espírito').fill('Vazio');
  await espirito.getByRole('button', { name: '+ Adicionar' }).click();
  await espirito.getByLabel('Vazio', { exact: true }).fill('1');
  await espirito.getByLabel('Vazio', { exact: true }).press('Tab');
  await page.getByLabel('Ira', { exact: true }).fill('2');
  await page.getByLabel('Ira', { exact: true }).press('Tab');

  await recarregar(page);
  await expect(page.getByRole('region', { name: 'Identidade' }).getByLabel('Classe informal')).toHaveValue('Punho de Ferro');
  await expect(page.getByRole('checkbox', { name: 'Furtividade (DES)' })).toBeChecked();
  await expect(page.getByRole('group', { name: 'Espírito' }).getByLabel('Vazio', { exact: true })).toHaveValue('1');
  await expect(page.getByLabel('Ira', { exact: true })).toHaveValue('2');

  await page.getByRole('tab', { name: 'Skills' }).click();
  await expect(page.getByRole('article', { name: 'Guarda de Impacto' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Talentos' })).toHaveCount(0);
});
