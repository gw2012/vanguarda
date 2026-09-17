import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/app/auth/actions", () => ({
  login: vi.fn(),
}))

const mockUseSearchParams = vi.fn()
vi.mock("next/navigation", () => ({
  useSearchParams: () => mockUseSearchParams(),
}))

import LoginPage from "./page"

describe("LoginPage", () => {
  beforeEach(() => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams())
  })

  it("renders the title, labelled email/password inputs and submit button", () => {
    const { container } = render(<LoginPage />)

    // NOTE: CardTitle (src/components/ui/card.tsx) renders a <div>, not a
    // semantic heading element, so this page has no real <h1>/<h2>. Flagged
    // as an a11y finding (WCAG 2.1 AA — heading hierarchy) — see QA report.
    expect(
      container.querySelector('[data-slot="card-title"]')
    ).toHaveTextContent("Entrar")

    const email = screen.getByLabelText("Email")
    expect(email).toHaveAttribute("type", "email")
    expect(email).toHaveAttribute("name", "email")
    expect(email).toBeRequired()

    const password = screen.getByLabelText("Senha")
    expect(password).toHaveAttribute("type", "password")
    expect(password).toHaveAttribute("name", "password")
    expect(password).toBeRequired()

    expect(
      screen.getByRole("button", { name: "Entrar" })
    ).toBeInTheDocument()
  })

  it("does not show an error banner when there is no error in the URL", () => {
    const { container } = render(<LoginPage />)

    expect(
      container.querySelector('[class*="bg-destructive/10"]')
    ).not.toBeInTheDocument()
  })

  it("shows the decoded error message from the URL when present", () => {
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams("error=Invalid+login+credentials")
    )

    render(<LoginPage />)

    expect(screen.getByText("Invalid login credentials")).toBeInTheDocument()
  })

  it("links to the signup page", () => {
    render(<LoginPage />)

    expect(screen.getByRole("link", { name: "Cadastre-se" })).toHaveAttribute(
      "href",
      "/signup"
    )
  })
})
