import { expect, test } from "@playwright/test"

test.describe("Route protection (middleware)", () => {
  test("redirects an unauthenticated user from /dashboard to /login with a next param", async ({
    page,
  }) => {
    await page.goto("/dashboard")

    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/)
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
  })

  test("redirects an unauthenticated user from a nested protected route, preserving the path", async ({
    page,
  }) => {
    await page.goto("/dashboard/settings")

    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fsettings/)
  })

  test("allows unauthenticated access to public routes", async ({ page }) => {
    const response = await page.goto("/login")

    expect(response?.status()).toBeLessThan(400)
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible()
  })
})
