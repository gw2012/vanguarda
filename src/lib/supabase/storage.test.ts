import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { mockUpload, mockRemove, mockList, mockFrom } = vi.hoisted(() => {
  const mockUpload = vi.fn()
  const mockRemove = vi.fn()
  const mockList = vi.fn()
  const mockFrom = vi.fn(() => ({
    upload: mockUpload,
    remove: mockRemove,
    list: mockList,
  }))
  return { mockUpload, mockRemove, mockList, mockFrom }
})

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    storage: { from: mockFrom },
  })),
}))

import {
  deleteAvatar,
  getAvatarPublicUrl,
  listUserFiles,
  uploadAvatar,
} from "./storage"

describe("uploadAvatar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("uploads to '<userId>/avatar.<ext>' with upsert and content type, returning the stored path", async () => {
    mockUpload.mockResolvedValue({
      data: { path: "user-123/avatar.png" },
      error: null,
    })
    const file = new File(["binary"], "photo.png", { type: "image/png" })

    const path = await uploadAvatar("user-123", file)

    expect(mockFrom).toHaveBeenCalledWith("avatars")
    expect(mockUpload).toHaveBeenCalledWith("user-123/avatar.png", file, {
      upsert: true,
      contentType: "image/png",
    })
    expect(path).toBe("user-123/avatar.png")
  })

  it("throws the Supabase error when the upload fails", async () => {
    mockUpload.mockResolvedValue({
      data: null,
      error: new Error("storage unavailable"),
    })
    const file = new File(["binary"], "photo.png", { type: "image/png" })

    await expect(uploadAvatar("user-123", file)).rejects.toThrow(
      "storage unavailable"
    )
  })
})

describe("deleteAvatar", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("removes the file scoped to the user id", async () => {
    mockRemove.mockResolvedValue({ error: null })

    await deleteAvatar("user-123", "avatar.png")

    expect(mockFrom).toHaveBeenCalledWith("avatars")
    expect(mockRemove).toHaveBeenCalledWith(["user-123/avatar.png"])
  })

  it("throws the Supabase error when removal fails", async () => {
    mockRemove.mockResolvedValue({ error: new Error("not found") })

    await expect(deleteAvatar("user-123", "avatar.png")).rejects.toThrow(
      "not found"
    )
  })
})

describe("getAvatarPublicUrl", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

  beforeEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project-ref.supabase.co"
  })

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl
  })

  it("builds the public storage URL for the avatars bucket", () => {
    const url = getAvatarPublicUrl("user-123/avatar.png")

    expect(url).toBe(
      "https://project-ref.supabase.co/storage/v1/object/public/avatars/user-123/avatar.png"
    )
  })
})

describe("listUserFiles", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("lists files scoped to the user's folder, most recent first, capped at 10", async () => {
    const files = [{ name: "avatar.png" }]
    mockList.mockResolvedValue({ data: files, error: null })

    const result = await listUserFiles("user-123")

    expect(mockFrom).toHaveBeenCalledWith("avatars")
    expect(mockList).toHaveBeenCalledWith("user-123", {
      limit: 10,
      sortBy: { column: "created_at", order: "desc" },
    })
    expect(result).toBe(files)
  })

  it("throws the Supabase error when listing fails", async () => {
    mockList.mockResolvedValue({ data: null, error: new Error("denied") })

    await expect(listUserFiles("user-123")).rejects.toThrow("denied")
  })
})
