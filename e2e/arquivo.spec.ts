import { expect, test } from '@playwright/test';
import { abrirComoNovoMestre, esperarServiceWorker, esperarSincronizado, limparEmulador, recarregar } from './ajuda';

test.beforeEach(limparEmulador);

test('arquiva offline, mantém a ficha ao reabrir e sincroniza a restauração', async ({ page, context }) => {
  await abrirComoNovoMestre(page);
  await page.getByRole('button', { name: 'Criar Skar de exemplo' }).click();
  await expect(page.getByRole('heading', { name: 'Skar Lionet' })).toBeVisible();
  const rota = new URL(page.url()).hash;
  await page.getByRole('link', { name: '← Fichas' }).click();
  await esperarSincronizado(page);
  await esperarServiceWorker(page);
  await expect(page.getByRole('link', { name: /^Skar Lionet/ })).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByTestId('status')).toHaveAttribute('data-online', 'false');
  await page.getByRole('button', { name: 'Arquivar Skar Lionet' }).click();
  await expect(page.getByText('Nenhuma ficha ativa.')).toBeVisible();
  await recarregar(page);
  await page.getByRole('button', { name: 'Arquivadas (1)' }).click();
  await expect(page.getByRole('link', { name: /^Skar Lionet/ })).toHaveAttribute('href', rota);
  await expect(page.getByRole('button', { name: 'Excluir Skar Lionet' })).toHaveCount(0);

  await context.setOffline(false);
  await esperarSincronizado(page);
  await page.getByRole('link', { name: /^Skar Lionet/ }).click();
  await expect(page.getByText('Ficha arquivada', { exact: true })).toBeVisible();
  await expect(page.getByTestId('valor-VIDA')).toContainText('45');
  await page.getByRole('link', { name: '← Fichas' }).click();
  await page.getByRole('link', { name: 'Board do Mestre' }).click();
  await expect(page.getByText('Nenhuma ficha ainda.')).toBeVisible();
  await page.getByRole('link', { name: '← Fichas' }).click();

  await page.getByRole('button', { name: 'Arquivadas (1)' }).click();
  await page.getByRole('button', { name: 'Restaurar Skar Lionet' }).click();
  await esperarSincronizado(page);
  await page.getByRole('button', { name: 'Ativas' }).click();
  await expect(page.getByRole('link', { name: /^Skar Lionet/ })).toHaveAttribute('href', rota);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
