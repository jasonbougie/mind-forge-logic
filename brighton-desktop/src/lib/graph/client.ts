import { Client, type AuthenticationProvider } from "@microsoft/microsoft-graph-client";
import "isomorphic-fetch";
import { getAccessToken } from "../auth/msal";

class MsalAuthProvider implements AuthenticationProvider {
  async getAccessToken(): Promise<string> {
    const t = await getAccessToken();
    if (!t) throw new Error("Not signed in");
    return t.token;
  }
}

let cached: Client | null = null;

export function graph(): Client {
  if (cached) return cached;
  cached = Client.initWithMiddleware({ authProvider: new MsalAuthProvider() });
  return cached;
}
