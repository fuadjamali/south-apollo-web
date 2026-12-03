import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt";
import { db } from "@/lib/db";
import { clientIp, signInFailed, signInPaused, signInSucceeded } from "@/lib/rateLimit";

// Shown by components/AdminLoginForm.js when sign-in is paused after too many wrong passwords.
const TOO_MANY_ATTEMPTS = "TooManyAttempts";

export const authOptions = {
  session: { strategy: "jwt" },
  pages: {
    signIn: "/admin/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        // Paused after too many wrong passwords (see lib/rateLimit.js), before the password is checked.
        const email = String(credentials.email).trim();
        const ip = clientIp(req?.headers);
        if (await signInPaused("admin", email, ip)) {
          throw new Error(TOO_MANY_ATTEMPTS);
        }

        const result = await db.query(
          "SELECT id, email, password_hash FROM admins WHERE email = $1",
          [credentials.email]
        );
        const admin = result.rows[0];

        if (!admin) {
          await signInFailed("admin", email, ip);
          return null;
        }

        const isValid = await bcrypt.compare(
          credentials.password,
          admin.password_hash
        );

        if (!isValid) {
          await signInFailed("admin", email, ip);
          return null;
        }

        await signInSucceeded("admin", email);

        return { id: String(admin.id), email: admin.email };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.loginAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.loginAt = token.loginAt;
      }
      return session;
    },
  },
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
