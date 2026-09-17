import { NextRequest, NextResponse } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const { mockUpdateSession, mockGetUser, mockCreateServerClient } = vi.hoisted(
  () => {
    const mockUpdateSession = vi.fn()
    const mockGetUser = vi.fn()
    const mockCreateServerClient = vi.fn(() => ({
      auth: { getUser: mockGetUser },
    }))
    return { mockUpdateSession, mockGetUser, mockCreateServerClient }
  }
)

vi.mock("@/lib/supabase/middleware", () => ({
  updateSession: (...args: unknown[]) => mockUpdateSession(...args),
}))

vi.mock("@supabase/ssr", () => ({
  createServerClient: (...args: unknown[]) => mockCreateServerClient(...args),
}))

import { middleware } from "./middleware"

function passthroughResponse(request: NextRequest) {
  return NextResponse.next({ request })
}

describe("middleware", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateSession.mockImplementation(async (request: NextRequest) =>
      passthroughResponse(request)
    )
  })

  it("redirects to /login with a next param when an unauthenticated user hits a protected route", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })
    const request = new NextRequest("http://localhost:3000/dashboard")

    const response = await middleware(request)

    expect(response.status).toBe(307)
    const location = new URL(response.headers.get("location")!)
    expect(location.pathname).toBe("/login")
    expect(location.searchParams.get("next")).toBe("/dashboard")
  })

  it("lets an authenticated user through to a protected route", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123" } },
      error: null,
    })
    const request = new NextRequest("http://localhost:3000/dashboard")

    const response = await middleware(request)

    expect(response.status).toBe(200)
    expect(response.headers.get("location")).toBeNull()
  })

  it("redirects to /login for nested protected routes too", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null }, error: null })
    const request = new NextRequest("http://localhost:3000/dashboard/settings")

    const response = await middleware(request)

    const location = new URL(response.headers.get("location")!)
    expect(location.pathname).toBe("/login")
    expect(location.searchParams.get("next")).toBe("/dashboard/settings")
  })

  it("does not check auth for public routes", async () => {
    const request = new NextRequest("http://localhost:3000/login")

    const response = await middleware(request)

    expect(mockGetUser).not.toHaveBeenCalled()
    expect(response.status).toBe(200)
  })
})
