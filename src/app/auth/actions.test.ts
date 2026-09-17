import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockSignInWithPassword, mockSignUp, mockSignOut } = vi.hoisted(() => ({
  mockSignInWithPassword: vi.fn(),
  mockSignUp: vi.fn(),
  mockSignOut: vi.fn(),
}))

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signUp: mockSignUp,
      signOut: mockSignOut,
    },
  })),
}))

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`)
  }),
}))

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

import { login, logout, signup } from "./actions"

function buildFormData(fields: Record<string, string>) {
  const formData = new FormData()
  Object.entries(fields).forEach(([key, value]) => formData.set(key, value))
  return formData
}

describe("login", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("signs in with the submitted credentials, revalidates and redirects to /dashboard on success", async () => {
    mockSignInWithPassword.mockResolvedValue({ error: null })
    const formData = buildFormData({
      email: "user@vanguarda.test",
      password: "correct-horse",
    })

    await expect(login(formData)).rejects.toThrow("REDIRECT:/dashboard")

    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: "user@vanguarda.test",
      password: "correct-horse",
    })
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    expect(redirect).toHaveBeenCalledWith("/dashboard")
  })

  it("redirects back to /login with the encoded error message on failure and does not revalidate", async () => {
    mockSignInWithPassword.mockResolvedValue({
      error: { message: "Invalid login credentials" },
    })
    const formData = buildFormData({
      email: "user@vanguarda.test",
      password: "wrong-password",
    })

    await expect(login(formData)).rejects.toThrow(
      "REDIRECT:/login?error=Invalid%20login%20credentials"
    )

    expect(redirect).toHaveBeenCalledWith(
      "/login?error=Invalid%20login%20credentials"
    )
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("rejects an invalid email before calling Supabase", async () => {
    const formData = buildFormData({
      email: "not-an-email",
      password: "correct-horse",
    })

    await expect(login(formData)).rejects.toThrow(
      "REDIRECT:/login?error=Email%20inv%C3%A1lido."
    )

    expect(mockSignInWithPassword).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("rejects a short password before calling Supabase", async () => {
    const formData = buildFormData({
      email: "user@vanguarda.test",
      password: "abc",
    })

    await expect(login(formData)).rejects.toThrow(/^REDIRECT:\/login\?error=/)

    expect(mockSignInWithPassword).not.toHaveBeenCalled()
  })
})

describe("signup", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("signs up with the submitted credentials, revalidates and redirects with a confirmation message", async () => {
    mockSignUp.mockResolvedValue({ error: null })
    const formData = buildFormData({
      email: "new-user@vanguarda.test",
      password: "correct-horse",
    })

    await expect(signup(formData)).rejects.toThrow(/^REDIRECT:\/signup\?message=/)

    expect(mockSignUp).toHaveBeenCalledWith({
      email: "new-user@vanguarda.test",
      password: "correct-horse",
    })
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    expect(redirect).toHaveBeenCalledWith(
      "/signup?message=" +
        encodeURIComponent("Verifique seu email para confirmar o cadastro.")
    )
  })

  it("redirects back to /signup with the encoded error message on failure and does not revalidate", async () => {
    mockSignUp.mockResolvedValue({
      error: { message: "User already registered" },
    })
    const formData = buildFormData({
      email: "existing-user@vanguarda.test",
      password: "correct-horse",
    })

    await expect(signup(formData)).rejects.toThrow(
      "REDIRECT:/signup?error=User%20already%20registered"
    )

    expect(redirect).toHaveBeenCalledWith(
      "/signup?error=User%20already%20registered"
    )
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("rejects an invalid email before calling Supabase", async () => {
    const formData = buildFormData({
      email: "not-an-email",
      password: "correct-horse",
    })

    await expect(signup(formData)).rejects.toThrow(
      "REDIRECT:/signup?error=Email%20inv%C3%A1lido."
    )

    expect(mockSignUp).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

describe("logout", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("signs the user out, revalidates and redirects to /login", async () => {
    mockSignOut.mockResolvedValue({ error: null })

    await expect(logout()).rejects.toThrow("REDIRECT:/login")

    expect(mockSignOut).toHaveBeenCalledTimes(1)
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    expect(redirect).toHaveBeenCalledWith("/login")
  })
})
