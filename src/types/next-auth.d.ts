import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      role: string;
      accionNumber: string;
    } & DefaultSession["user"];
  }

  interface User {
    role: string;
    accionNumber: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    accionNumber: string;
  }
}
