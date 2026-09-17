import { expect, test } from "@playwright/test"

test.describe("Login flow", () => {
  test("marks email and password as required", async ({ page }) => {
    await page.goto("/login")

    await expect(page.getByLabel("Email")).toHaveAttribute("required", "")
    await expect(page.getByLabel("Senha")).toHaveAttribute("required", "")
  })

  test("shows an error banner and stays on /login for invalid credentials", async ({
    page,
  }) => {
    await page.goto("/login")

    await page.getByLabel("Email").fill("qa-nonexistent-user@vanguarda.test")
    await page.getByLabel("Senha").fill("wrong-password-123")
    await page.getByRole("button", { name: "Entrar" }).click()

    await expect(page).toHaveURL(/\/login\?error=/)
    await expect(page.getByText(/invalid/i)).toBeVisible()
  })

  test("navigates to the signup page via the link", async ({ page }) => {
    await page.goto("/login")

    await page.getByRole("link", { name: "Cadastre-se" }).click()

    await expect(page).toHaveURL(/\/signup$/)
  })
})
