import { graph } from "./client";

export async function createDraft(opts: {
  toEmail: string | null;
  toName: string | null;
  subject: string;
  html: string;
}): Promise<{ id: string; webLink: string | null }> {
  const message: Record<string, unknown> = {
    subject: opts.subject,
    body: { contentType: "html", content: opts.html },
  };
  if (opts.toEmail) {
    message.toRecipients = [
      { emailAddress: { address: opts.toEmail, name: opts.toName ?? opts.toEmail } },
    ];
  }
  const res = await graph().api("/me/messages").post(message);
  return { id: res.id, webLink: res.webLink ?? null };
}
