import PostalMime from "postal-mime";

export interface ParsedEmailText {
  rawText: string;
  isEmail: boolean;
  subject?: string;
}

function stripHtmlTags(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  // Remove scripts, styles, and tracking pixels
  doc
    .querySelectorAll("script, style, img, iframe")
    .forEach((el) => el.remove());
  return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

export async function parseEmailOrTextFile(
  file: File
): Promise<ParsedEmailText> {
  const isEml = file.name.toLowerCase().endsWith(".eml");
  if (!isEml) {
    const text = await file.text();
    return { rawText: text, isEmail: false };
  }

  const buffer = await file.arrayBuffer();
  const parser = new PostalMime();
  const email = await parser.parse(buffer);

  const headerLines: string[] = [];
  if (email.from?.address) {
    headerLines.push(
      `From: ${email.from.name ? `${email.from.name} <${email.from.address}>` : email.from.address}`
    );
  }
  if (email.to && email.to.length > 0) {
    const toList = email.to
      .map((a) => (a.name ? `${a.name} <${a.address}>` : a.address))
      .join(", ");
    headerLines.push(`To: ${toList}`);
  }
  if (email.cc && email.cc.length > 0) {
    const ccList = email.cc
      .map((a) => (a.name ? `${a.name} <${a.address}>` : a.address))
      .join(", ");
    headerLines.push(`CC: ${ccList}`);
  }
  if (email.date) headerLines.push(`Date: ${email.date}`);
  if (email.subject) headerLines.push(`Subject: ${email.subject}`);

  const body =
    email.text?.trim() || (email.html ? stripHtmlTags(email.html) : "");

  return {
    rawText: `${headerLines.join("\n")}\n\n${body}`.trim(),
    isEmail: true,
    subject: email.subject,
  };
}
