import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/app/auth/actions", () => ({
  signup: vi.fn(),
}))

const mockUseSearchParams = vi.fn()
vi.mock("next/navigation", () => ({
  useSearchParams: () => mockUseSearchParams(),
}))

import SignupPage from "./page"

describe("SignupPage", () => {
  beforeEach(() => {
    mockUseSearchParams.mockReturnValue(new URLSearchParams())
  })

  it("renders the title, labelled email/password inputs and submit button", () => {
    const { container } = render(<SignupPage />)

    // NOTE: CardTitle (src/components/ui/card.tsx) renders a <div>, not a
    // semantic heading element, so this page has no real <h1>/<h2>. Flagged
    // as an a11y finding (WCAG 2.1 AA — heading hierarchy) — see QA report.
    expect(
      container.querySelector('[data-slot="card-title"]')
    ).toHaveTextContent("Criar conta")

    const email = screen.getByLabelText("Email")
    expect(email).toHaveAttribute("type", "email")
    expect(email).toHaveAttribute("name", "email")
    expect(email).toBeRequired()

    const password = screen.getByLabelText("Senha")
    expect(password).toHaveAttribute("type", "password")
    expect(password).toHaveAttribute("name", "password")
    expect(password).toHaveAttribute("minlength", "6")
    expect(password).toBeRequired()

    expect(
      screen.getByRole("button", { name: "Criar conta" })
    ).toBeInTheDocument()
  })

  it("shows neither error nor message banners when the URL has none", () => {
    const { container } = render(<SignupPage />)

    expect(
      container.querySelector('[class*="bg-destructive/10"]')
    ).not.toBeInTheDocument()
    expect(
      container.querySelector('[class*="bg-primary/10"]')
    ).not.toBeInTheDocument()
  })

  it("shows the decoded error message from the URL when present", () => {
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams("error=User+already+registered")
    )

    render(<SignupPage />)

    expect(screen.getByText("User already registered")).toBeInTheDocument()
  })

  it("shows the decoded confirmation message from the URL when present", () => {
    mockUseSearchParams.mockReturnValue(
      new URLSearchParams(
        "message=" +
          encodeURIComponent("Verifique seu email para confirmar o cadastro.")
      )
    )

    render(<SignupPage />)

    expect(
      screen.getByText("Verifique seu email para confirmar o cadastro.")
    ).toBeInTheDocument()
  })

  it("links to the login page", () => {
    render(<SignupPage />)

    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute(
      "href",
      "/login"
    )
  })
})
