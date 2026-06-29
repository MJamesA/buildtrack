"use server";

import { AuthError } from "next-auth";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";

export type LoginState = { error?: string };

export async function login(
  _prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const terms = formData.get("terms");
  if (!terms) {
    return { error: "You must accept the terms and conditions." };
  }
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  try {
    await signIn("credentials", {
      email,
      password: String(formData.get("password") || ""),
      redirect: false,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw error;
  }

  // Route by role (redirect throws — must be outside the try/catch).
  const user = await prisma.user.findUnique({
    where: { email },
    select: { role: true },
  });
  redirect(
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "STAFF"
      ? "/staff"
      : "/dashboard"
  );
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
