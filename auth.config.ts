import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth config (no Prisma / Node APIs). Used by middleware and merged
 * into the full config in auth.ts.
 */
export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [], // real providers added in auth.ts
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = (user as { id: string }).id;
        token.role = (user as { role: string }).role;
        token.name = user.name ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "CLIENT" | "STAFF";
        session.user.name = (token.name as string) ?? null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
