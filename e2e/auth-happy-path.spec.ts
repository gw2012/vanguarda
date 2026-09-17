import { expect, test } from "@playwright/test"

/**
 * Fluxo autenticado completo (login -> dashboard -> logout).
 *
 * Requer um usuario de teste ja confirmado no projeto Supabase (nao criamos
 * contas novas automaticamente aqui para nao poluir a base de auth/profiles
 * em producao). Defina E2E_TEST_EMAIL e E2E_TEST_PASSWORD no ambiente (ex:
 * .env.local, nunca commitado) apontando para uma conta de teste dedicada
 * para habilitar este spec.
 */
const email = process.env.E2E_TEST_EMAIL
const password = process.env.E2E_TEST_PASSWORD

test.describe("Authenticated flow", () => {
  test.skip(
    !email || !password,
    "Defina E2E_TEST_EMAIL e E2E_TEST_PASSWORD (conta de teste pre-confirmada) para rodar este spec."
  )

  test("logs in, reaches the dashboard and logs out", async ({ page }) => {
    await page.goto("/login")
    await page.getByLabel("Email").fill(email!)
    await page.getByLabel("Senha").fill(password!)
    await page.getByRole("button", { name: "Entrar" }).click()

    await expect(page).toHaveURL(/\/dashboard$/)
    await expect(page.getByText(`Logado como: ${email}`)).toBeVisible()

    await page.getByRole("button", { name: "Sair" }).click()

    await expect(page).toHaveURL(/\/login$/)
  })
})
