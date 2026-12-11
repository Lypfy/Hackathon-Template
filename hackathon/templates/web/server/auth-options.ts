import "server-only";
import type { NextAuthOptions } from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";

function authMode() {
  return process.env.AUTH_MODE ?? (process.env.NODE_ENV === "development" ? "local" : "entra");
}

export function localAuthEnabled() {
  return process.env.NODE_ENV === "development" && authMode() === "local";
}

export function entraEnabled() {
  return authMode() === "entra" && Boolean(process.env.ENTRA_CLIENT_ID && process.env.ENTRA_CLIENT_SECRET
    && process.env.ENTRA_TENANT_ID && process.env.NEXTAUTH_SECRET && process.env.NEXTAUTH_URL);
}

export function authOptions(): NextAuthOptions {
  const tenantId = process.env.ENTRA_TENANT_ID!;
  return {
    providers: [
      AzureADProvider({
        tenantId,
        clientId: process.env.ENTRA_CLIENT_ID!,
        clientSecret: process.env.ENTRA_CLIENT_SECRET!,
        idToken: true,
        authorization: { params: { scope: "openid profile email" } },
        checks: ["pkce", "state", "nonce"],
        profile(profile) {
          return { id: profile.oid, name: profile.name, email: profile.email };
        },
      }),
    ],
    secret: process.env.NEXTAUTH_SECRET,
    session: { strategy: "jwt" },
    callbacks: {
      signIn({ profile }) {
        const claims = profile as { tid?: string; oid?: string } | undefined;
        return claims?.tid?.toLowerCase() === tenantId.toLowerCase() && Boolean(claims?.oid);
      },
    },
  };
}
