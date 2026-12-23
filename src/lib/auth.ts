
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { prisma } from "./prisma";

import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcrypt";

import { NextAuthOptions } from "next-auth";

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),

  providers: [
    CredentialsProvider({
      name: "Credentials",

      credentials: {
        email: {},
        password: {},
      },

      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: {
            email: credentials.email,
          },
        });

        if (!user) {
          return null;
        }

        // Impedir el acceso a socios dados de baja.
        if (user.role === "SOCIO" && !user.activo) {
          return null;
        }

        const passwordCorrect = await compare(
          credentials.password,
          user.password
        );

        if (!passwordCorrect) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          accionNumber: user.accionNumber,
        };
      },
    }),
  ],

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accionNumber = user.accionNumber;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.accionNumber = token.accionNumber as string;
      }

      return session;
    },
  },

  pages: {
    signIn: "/login",
  },
};
