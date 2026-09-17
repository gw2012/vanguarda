import { expect, test } from "@playwright/test"

test.describe("Signup flow", () => {
  test("enforces required fields and a minimum password length of 6", async ({
    page,
  }) => {
    await page.goto("/signup")

    const email = page.getByLabel("Email")
    const password = page.getByLabel("Senha")

    await expect(email).toHaveAttribute("required", "")
    await expect(password).toHaveAttribute("required", "")
    await expect(password).toHaveAttribute("minlength", "6")
  })

  test("navigates to the login page via the link", async ({ page }) => {
    await page.goto("/signup")

    await page.getByRole("link", { name: "Entrar" }).click()

    await expect(page).toHaveURL(/\/login$/)
  })
})
