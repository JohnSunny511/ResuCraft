import NextAuth, { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { connectToDatabase } from "@/lib/db";
import User from "@/models/User";
import bcrypt from "bcryptjs";

export const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
    CredentialsProvider({
      name: "Passcode",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "admin@example.com" },
        password: { label: "Passcode", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and passcode are required.");
        }

        await connectToDatabase();

        const envAdminEmail = process.env.ADMIN_EMAIL || "admin@example.com";
        const envAdminPassword = process.env.ADMIN_PASSWORD;

        // 1. If it's the admin logging in, check against preconfigured password first
        if (
          credentials.email.toLowerCase() === envAdminEmail.toLowerCase() &&
          envAdminPassword
        ) {
          if (credentials.password === envAdminPassword) {
            let adminUser = await User.findOne({ email: envAdminEmail.toLowerCase() });
            
            if (!adminUser) {
              // Seed the admin user into the database for schema consistency
              const hashedPassword = await bcrypt.hash(envAdminPassword, 10);
              adminUser = new User({
                name: "Admin User",
                email: envAdminEmail.toLowerCase(),
                hashedPassword,
                provider: "credentials",
              });
              await adminUser.save();
            }
            
            return {
              id: adminUser._id.toString() as string,
              name: adminUser.name,
              email: adminUser.email,
              image: adminUser.image,
            };
          } else {
            throw new Error("Invalid admin passcode.");
          }
        }

        // 2. Otherwise look up standard credentials user in DB
        const user = await User.findOne({ email: credentials.email.toLowerCase() });
        if (!user) {
          throw new Error("No user found with this email. Set ADMIN_PASSWORD in env to auto-seed Admin.");
        }

        if (user.provider !== "credentials" || !user.hashedPassword) {
          throw new Error("This account is configured for Google sign-in.");
        }

        const isPasswordValid = await bcrypt.compare(credentials.password, user.hashedPassword);
        if (!isPasswordValid) {
          throw new Error("Incorrect passcode.");
        }

        return {
          id: user._id.toString() as string,
          name: user.name,
          email: user.email,
          image: user.image,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        await connectToDatabase();
        const email = user.email?.toLowerCase();
        if (!email) return false;

        let dbUser = await User.findOne({ email });
        if (!dbUser) {
          // Check if this is a personal application - we can allow the first google user or require admin list
          // Since it's personal use, we can auto-register the Google user as the owner
          dbUser = new User({
            name: user.name || "Google User",
            email,
            image: user.image || "",
            provider: "google",
          });
          await dbUser.save();
        }
        user.id = dbUser._id.toString() as string;
      }
      return true;
    },
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET || "super-secret-resume-key-12345",
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
