import { beforeEach, describe, expect, it, vi } from "vitest"

const {
  mockGetUser,
  mockEq,
  mockUpdate,
  mockFrom,
  mockUploadAvatar,
  mockGetAvatarPublicUrl,
} = vi.hoisted(() => {
  const mockGetUser = vi.fn()
  const mockEq = vi.fn()
  const mockUpdate = vi.fn(() => ({ eq: mockEq }))
  const mockFrom = vi.fn(() => ({ update: mockUpdate }))
  const mockUploadAvatar = vi.fn()
  const mockGetAvatarPublicUrl = vi.fn()
  return {
    mockGetUser,
    mockEq,
    mockUpdate,
    mockFrom,
    mockUploadAvatar,
    mockGetAvatarPublicUrl,
  }
})

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}))

vi.mock("@/lib/supabase/storage", () => ({
  uploadAvatar: mockUploadAvatar,
  getAvatarPublicUrl: mockGetAvatarPublicUrl,
}))

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))

import { revalidatePath } from "next/cache"

import { updateAvatar } from "./actions"

const mockUser = { id: "user-123", email: "user@vanguarda.test" }

function buildFormData(file: File | null) {
  const formData = new FormData()
  if (file) formData.set("avatar", file)
  return formData
}

describe("updateAvatar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockEq.mockResolvedValue({ error: null })
  })

  it("throws when there is no authenticated user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } })
    const file = new File(["binary"], "avatar.png", { type: "image/png" })

    await expect(updateAvatar(buildFormData(file))).rejects.toThrow(
      "Not authenticated"
    )
    expect(mockUploadAvatar).not.toHaveBeenCalled()
  })

  it("throws when no file is provided", async () => {
    mockGetUser.mockResolvedValue({ data: { user: mockUser } })

    await expect(updateAvatar(buildFormData(null))).rejects.toThrow(
      "No file provided"
    )
    expect(mockUploadAvatar).not.toHaveBeenCalled()
  })

  it("throws when the provided file is empty", async () => {
    mockGetUser.mockResolvedValue({ data: { user: mockUser } })
    const emptyFile = new File([], "avatar.png", { type: "image/png" })

    await expect(updateAvatar(buildFormData(emptyFile))).rejects.toThrow(
      "No file provided"
    )
    expect(mockUploadAvatar).not.toHaveBeenCalled()
  })

  it("uploads the avatar, updates the profile and revalidates the dashboard on success", async () => {
    mockGetUser.mockResolvedValue({ data: { user: mockUser } })
    mockUploadAvatar.mockResolvedValue("user-123/avatar.png")
    mockGetAvatarPublicUrl.mockReturnValue(
      "https://example.supabase.co/storage/v1/object/public/avatars/user-123/avatar.png"
    )
    const file = new File(["binary"], "avatar.png", { type: "image/png" })

    await updateAvatar(buildFormData(file))

    expect(mockUploadAvatar).toHaveBeenCalledWith(mockUser.id, file)
    expect(mockGetAvatarPublicUrl).toHaveBeenCalledWith(
      "user-123/avatar.png"
    )
    expect(mockFrom).toHaveBeenCalledWith("profiles")
    expect(mockUpdate).toHaveBeenCalledWith({
      avatar_url:
        "https://example.supabase.co/storage/v1/object/public/avatars/user-123/avatar.png",
    })
    expect(mockEq).toHaveBeenCalledWith("id", mockUser.id)
    expect(revalidatePath).toHaveBeenCalledWith("/dashboard")
  })

  it("propagates the error and does not revalidate when the profile update fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: mockUser } })
    mockUploadAvatar.mockResolvedValue("user-123/avatar.png")
    mockGetAvatarPublicUrl.mockReturnValue("https://example.test/avatar.png")
    mockEq.mockResolvedValue({ error: new Error("update failed") })
    const file = new File(["binary"], "avatar.png", { type: "image/png" })

    await expect(updateAvatar(buildFormData(file))).rejects.toThrow(
      "update failed"
    )
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
