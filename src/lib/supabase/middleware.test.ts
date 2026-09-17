import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockGetUser, mockCreateServerClient } = vi.hoisted(() => {
  const mockGetUser = vi.fn()
  const mockCreateServerClient = vi.fn(() => ({
    auth: { getUser: mockGetUser },
  }))
  return { mockGetUser, mockCreateServerClient }
})

vi.mock("@supabase/ssr", () => ({
  createServerClient: (
    ...args: Parameters<typeof mockCreateServerClient>
  ) => mockCreateServerClient(...args),
}))

import { updateSession } from "./middleware"

describe("updateSession", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })
  })

  it("calls supabase.auth.getUser() to refresh the session", async () => {
    const request = new NextRequest("http://localhost:3000/dashboard")

    await updateSession(request)

    expect(mockCreateServerClient).toHaveBeenCalledTimes(1)
    expect(mockGetUser).toHaveBeenCalledTimes(1)
  })

  it("returns a NextResponse that lets the request continue", async () => {
    const request = new NextRequest("http://localhost:3000/dashboard")

    const response = await updateSession(request)

    expect(response).toBeInstanceOf(Response)
    expect(response.status).toBe(200)
  })

  it("propagates cookies set by Supabase onto the outgoing response", async () => {
    mockCreateServerClient.mockImplementationOnce((..._args: unknown[]) => {
      const cookiesConfig = (
        _args[2] as {
          cookies: {
            setAll: (
              cookies: { name: string; value: string; options?: object }[]
            ) => void
          }
        }
      ).cookies
      cookiesConfig.setAll([
        { name: "sb-access-token", value: "token-value", options: {} },
      ])
      return { auth: { getUser: mockGetUser } }
    })
    const request = new NextRequest("http://localhost:3000/dashboard")

    const response = await updateSession(request)

    expect(response.cookies.get("sb-access-token")?.value).toBe(
      "token-value"
    )
  })
})
