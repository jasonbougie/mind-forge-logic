import { graph } from "./client";

export type GraphMessage = {
  id: string;
  receivedDateTime: string;
  subject: string | null;
  bodyPreview: string;
  from: { emailAddress: { name: string; address: string } } | null;
  body: { contentType: "html" | "text"; content: string };
};

async function findFolderIdByName(name: string): Promise<string | null> {
  if (name === "Inbox") return "inbox";
  const res = await graph()
    .api("/me/mailFolders")
    .filter(`displayName eq '${name.replace(/'/g, "''")}'`)
    .select("id,displayName")
    .top(1)
    .get();
  const folder = res?.value?.[0];
  return folder?.id ?? null;
}

export async function listRecentMessages(folderName: string, limit: number): Promise<GraphMessage[]> {
  const folderId = (await findFolderIdByName(folderName)) || "inbox";
  const path = folderId === "inbox" ? "/me/mailFolders/inbox/messages" : `/me/mailFolders/${folderId}/messages`;
  const res = await graph()
    .api(path)
    .select("id,receivedDateTime,subject,bodyPreview,from,body")
    .orderby("receivedDateTime desc")
    .top(limit)
    .get();
  return (res?.value as GraphMessage[]) ?? [];
}
