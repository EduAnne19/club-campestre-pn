import { withAuth } from "next-auth/middleware";

export default withAuth(
  function middleware(req) {},

  {
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname;

        if (!token) {
          return false;
        }

        if (
          path.startsWith("/admin") &&
          token.role !== "ADMIN"
        ) {
          return false;
        }

        if (
          path.startsWith("/socio") &&
          token.role !== "SOCIO"
        ) {
          return false;
        }

        return true;
      },
    },
  }
);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/socio/:path*",
  ],
};