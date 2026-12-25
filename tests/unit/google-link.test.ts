import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { parseGoogleLink } from "@/modules/documents/google-file";
import { downloadGooglePdf } from "@/modules/documents/google-link";

const ID = "1AbC-dEf_2345678901234567890";
const LINK = `https://docs.google.com/document/d/${ID}/edit`;

/** Answers each request in turn and records the addresses. */
function fakeGoogle(t: TestContext, ...responses: Response[]) {
  const urls: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    urls.push(String(url));
    return responses.shift();
  });

  return urls;
}

const redirect = (location: string) =>
  new Response(null, { status: 307, headers: { location } });

test("only Google Docs and Drive file links are accepted", () => {
  for (const link of [
    LINK,
    `https://docs.google.com/document/u/1/d/${ID}/edit?usp=sharing#heading=h.1`,
  ]) {
    assert.deepEqual(parseGoogleLink(link), { type: "doc", id: ID });
  }

  for (const link of [
    `https://drive.google.com/file/d/${ID}/view?usp=sharing`,
    `https://drive.google.com/open?id=${ID}`,
  ]) {
    assert.deepEqual(parseGoogleLink(link), { type: "driveFile", id: ID });
  }

  for (const link of [
    "notes",
    LINK.replace("https", "http"),
    LINK.replace("google.com", "google.com.evil.test"),
    `https://evil.test/document/d/${ID}/edit`,
    `https://docs.google.com@evil.test/document/d/${ID}`,
    `https://drive.google.com/drive/folders/${ID}`,
    `https://docs.google.com/spreadsheets/d/${ID}/edit`,
    "https://drive.google.com/open?id=../../secret-file-name",
  ]) {
    assert.equal(parseGoogleLink(link), null, link);
  }
});

test("a shared document is downloaded through Google's redirect", async (t) => {
  const urls = fakeGoogle(
    t,
    redirect("https://doc-01-docstext.googleusercontent.com/export/x"),
    new Response("%PDF-1.4", { headers: { "content-type": "application/pdf" } }),
  );

  assert.equal(
    new TextDecoder().decode(await downloadGooglePdf(LINK)),
    "%PDF-1.4",
  );
  assert.equal(
    urls[0],
    `https://docs.google.com/document/d/${ID}/export?format=pdf`,
  );
});

test("private files and strange redirects are refused", async (t) => {
  for (const location of [
    "https://accounts.google.com/ServiceLogin",
    "http://169.254.169.254/latest/meta-data",
    "https://googleusercontent.com.evil.test/x",
  ]) {
    const urls = fakeGoogle(t, redirect(location));
    await assert.rejects(downloadGooglePdf(LINK), /Anyone with the link/);
    assert.equal(urls.length, 1); // The redirect was not followed.
    t.mock.restoreAll();
  }

  fakeGoogle(
    t,
    new Response("<html>", { headers: { "content-type": "text/html" } }),
  );
  await assert.rejects(downloadGooglePdf(LINK), /Anyone with the link/);
});

test("a file that is too large is refused", async (t) => {
  fakeGoogle(t, new Response(new Uint8Array(20 * 1024 * 1024 + 1)));
  await assert.rejects(downloadGooglePdf(LINK), /20 MB/);
});
