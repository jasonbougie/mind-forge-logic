import { PublicClientApplication, type Configuration, type AccountInfo, CryptoProvider } from "@azure/msal-node";
import { loadCache, saveCache } from "./tokenStore";

export const REDIRECT_URI = "http://localhost:3000/api/auth/callback";
export const SCOPES = ["Mail.Read", "Mail.ReadWrite", "User.Read", "offline_access"];

let cached: PublicClientApplication | null = null;
let cryptoProvider: CryptoProvider | null = null;

function client(): PublicClientApplication {
  if (cached) return cached;
  const clientId = process.env.MS_CLIENT_ID;
  if (!clientId) throw new Error("MS_CLIENT_ID is not set in .env.local");
  const tenant = process.env.MS_TENANT_ID || "common";

  const config: Configuration = {
    auth: {
      clientId,
      authority: `https://login.microsoftonline.com/${tenant}`,
    },
    cache: {
      cachePlugin: {
        beforeCacheAccess: async (ctx) => {
          ctx.tokenCache.deserialize(loadCache());
        },
        afterCacheAccess: async (ctx) => {
          if (ctx.cacheHasChanged) saveCache(ctx.tokenCache.serialize());
        },
      },
    },
  };

  cached = new PublicClientApplication(config);
  return cached;
}

function crypto(): CryptoProvider {
  if (!cryptoProvider) cryptoProvider = new CryptoProvider();
  return cryptoProvider;
}

const pkceStore = new Map<string, { verifier: string; challenge: string }>();

export async function buildAuthUrl(state: string): Promise<string> {
  const { verifier, challenge } = await crypto().generatePkceCodes();
  pkceStore.set(state, { verifier, challenge });
  return client().getAuthCodeUrl({
    scopes: SCOPES,
    redirectUri: REDIRECT_URI,
    codeChallenge: challenge,
    codeChallengeMethod: "S256",
    state,
  });
}

export async function exchangeCodeForToken(code: string, state: string): Promise<AccountInfo | null> {
  const pkce = pkceStore.get(state);
  pkceStore.delete(state);
  if (!pkce) throw new Error("PKCE state not found or expired");
  const result = await client().acquireTokenByCode({
    code,
    scopes: SCOPES,
    redirectUri: REDIRECT_URI,
    codeVerifier: pkce.verifier,
  });
  return result?.account ?? null;
}

export async function getAccessToken(): Promise<{ token: string; account: AccountInfo } | null> {
  const pca = client();
  const accounts = await pca.getTokenCache().getAllAccounts();
  if (accounts.length === 0) return null;
  const account = accounts[0]!;
  const result = await pca.acquireTokenSilent({ account, scopes: SCOPES });
  if (!result) return null;
  return { token: result.accessToken, account };
}

export async function getSignedInAccount(): Promise<AccountInfo | null> {
  const pca = client();
  const accounts = await pca.getTokenCache().getAllAccounts();
  return accounts[0] ?? null;
}

export async function signOut(): Promise<void> {
  const pca = client();
  const accounts = await pca.getTokenCache().getAllAccounts();
  for (const a of accounts) await pca.getTokenCache().removeAccount(a);
}
