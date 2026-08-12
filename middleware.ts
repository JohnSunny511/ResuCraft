import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

// Secures all private dashboard, workspaces, and api channels.
// Excludes auth API routes, assets, and login pages.
export const config = {
  matcher: [
    "/",
    "/resumes/:path*",
    "/api/resumes/:path*",
    "/api/trash/:path*",
  ],
};
