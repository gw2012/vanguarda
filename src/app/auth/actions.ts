"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"

const credentialsSchema = z.object({
  email: z.email("Email inválido."),
  password: z.string().min(6, "A senha deve ter no mínimo 6 caracteres."),
})

export async function login(formData: FormData) {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    redirect(
      "/login?error=" +
        encodeURIComponent(parsed.error.issues[0]?.message ?? "Dados inválidos.")
    )
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)

  if (error) {
    redirect("/login?error=" + encodeURIComponent(error.message))
  }

  revalidatePath("/", "layout")
  redirect("/dashboard")
}

export async function signup(formData: FormData) {
  const parsed = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    redirect(
      "/signup?error=" +
        encodeURIComponent(parsed.error.issues[0]?.message ?? "Dados inválidos.")
    )
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signUp(parsed.data)

  if (error) {
    redirect("/signup?error=" + encodeURIComponent(error.message))
  }

  revalidatePath("/", "layout")
  redirect(
    "/signup?message=" +
      encodeURIComponent("Verifique seu email para confirmar o cadastro.")
  )
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath("/", "layout")
  redirect("/login")
}
