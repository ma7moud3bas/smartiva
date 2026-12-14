import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "@/utils/db";
import { tenantDb } from "@/shared/tenant-db.cjs";

export function authOptions(tenantId: string | undefined, host?: string | null): NextAuthOptions {
  return {
    providers: [CredentialsProvider({
      credentials: { email: {}, password: { type: "password" } },
      async authorize(input) {
        if (!tenantId || !input?.email || !input.password || input.password.length > 128) return null;
        const db = tenantDb(prisma, tenantId);
        const user = await db.user.findFirst({ where: { email: input.email.trim().toLowerCase() } });
        if (!user?.password || !await bcrypt.compare(input.password, user.password)) return null;
        return { id: user.id, email: user.email, name: user.name, role: user.role || "user" };
      },
    })],
    session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
    secret: process.env.NEXTAUTH_SECRET,
    pages: { signIn: "/login", error: "/login" },
    callbacks: {
      async jwt({ token, user }) {
        if (user) return { ...token, id: user.id, role: user.role, tenantId };
        return token;
      },
      async session({ session, token }) {
        if (!tenantId || token.tenantId !== tenantId) return { ...session, user: undefined } as unknown as typeof session;
        return { ...session, user: { ...session.user, id: token.id, role: token.role, tenantId } };
      },
      async redirect({ url, baseUrl }) {
        const current = new URL(baseUrl);
        if (host) current.host = host;
        try {
          const target = new URL(url, current);
          return target.origin === current.origin ? target.href : current.origin;
        } catch {
          return current.origin;
        }
      },
    },
  };
}
