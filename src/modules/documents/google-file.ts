export type GoogleFile = { type: "doc" | "driveFile"; id: string };

/**
 * Reads the file ID from a Google Docs or Google Drive link. Returns null for
 * anything else. Only the ID is used later, never the address itself, so a
 * link cannot make the server open another website.
 */
export function parseGoogleLink(link: string): GoogleFile | null {
  if (!URL.canParse(link)) {
    return null;
  }

  const { protocol, hostname, pathname, searchParams } = new URL(link);

  if (protocol !== "https:") {
    return null;
  }

  const type =
    hostname === "docs.google.com"
      ? "doc"
      : hostname === "drive.google.com"
        ? "driveFile"
        : null;
  const pattern =
    type === "doc"
      ? /^\/document\/(?:u\/\d+\/)?d\/([\w-]{20,100})(?:\/|$)/
      : /^\/file\/(?:u\/\d+\/)?d\/([\w-]{20,100})(?:\/|$)/;
  const id =
    pathname.match(pattern)?.[1] ??
    (type === "driveFile" && ["/open", "/uc"].includes(pathname)
      ? searchParams.get("id")?.match(/^[\w-]{20,100}$/)?.[0]
      : undefined);

  return type && id ? { type, id } : null;
}
