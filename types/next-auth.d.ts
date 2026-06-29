import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    role: "ADMIN" | "CLIENT" | "STAFF";
  }
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "CLIENT" | "STAFF";
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: "ADMIN" | "CLIENT" | "STAFF";
  }
}
