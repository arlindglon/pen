import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
  providers: [
    // Phone-based provider: login with just a phone number (no password).
    // Users created via the application form use this flow. If the phone
    // matches the admin_login_phone site setting, the admin user is loaded.
    CredentialsProvider({
      id: "phone",
      name: "phone",
      credentials: {
        phone: { label: "Phone", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.phone) return null;
        const normalized = credentials.phone.replace(/[\s-]/g, "");

        // Check if this is the admin login phone (from site settings)
        const adminPhoneSetting = await db.siteSetting.findUnique({
          where: { key: "admin_login_phone" },
        });
        const adminPhone = adminPhoneSetting?.value?.replace(/[\s-]/g, "");

        if (adminPhone && normalized === adminPhone) {
          const admin = await db.user.findFirst({
            where: { role: "ADMIN" },
          });
          if (admin && !admin.isBanned) {
            return {
              id: admin.id,
              email: admin.email,
              name: admin.name ?? undefined,
              role: admin.role,
              image: admin.image ?? undefined,
            };
          }
          return null;
        }

        // Regular phone-based user
        const user = await db.user.findUnique({ where: { phone: normalized } });
        if (!user) return null;
        if (user.isBanned) return null;
        if (!user.isApproved) return null;
        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
          role: user.role,
          // DON'T include the image — phone-signup users store their
          // passport photo as a base64 data URL in `image` (2+ MB).
          // Putting that in the JWT would make encryption take 5+ seconds
          // and exceed the browser's cookie size limit.
          image: undefined,
        };
      },
    }),
    // Email + password provider (admin/moderator + legacy users)
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await db.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        if (user.isBanned) {
          throw new Error("Your account has been banned. Please contact support.");
        }

        const isValid = await bcrypt.compare(credentials.password, user.passwordHash);

        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
          role: user.role,
          image: user.image ?? undefined,
        };
      },
    }),
  ],
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: {
    signIn: "/",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "USER";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "parcelwork-secret-key-change-in-production",
};

export const ROLE_HIERARCHY: Record<string, number> = {
  USER: 1,
  BOT: 1,
  MODERATOR: 2,
  ADMIN: 3,
};

export function hasPermission(userRole: string, requiredRole: string): boolean {
  return (ROLE_HIERARCHY[userRole] ?? 0) >= (ROLE_HIERARCHY[requiredRole] ?? 0);
}

export function isAdmin(role?: string): boolean {
  return role === "ADMIN";
}

export function isStaff(role?: string): boolean {
  return role === "ADMIN" || role === "MODERATOR";
}
