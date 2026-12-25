import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

type Reply = { status?: number; body: unknown; delayMs?: number };

/** A successful answer from Gemini or another OpenAI-compatible service. */
export const chatAnswer = (answer: unknown, finishReason = "stop"): Reply => ({
  body: {
    model: "gemini-helium",
    choices: [
      {
        finish_reason: finishReason,
        message: { role: "assistant", content: JSON.stringify(answer) },
      },
    ],
  },
});

/** A successful Claude answer whose text is the given JSON. */
export const claudeAnswer = (
  answer: unknown,
  stopReason = "end_turn",
): Reply => ({
  body: {
    id: "msg_test",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-6",
    content: [{ type: "text", text: JSON.stringify(answer) }],
    stop_reason: stopReason,
    stop_sequence: null,
    usage: { input_tokens: 1, output_tokens: 1 },
  },
});

export const aiError = (status: number, message = "test error"): Reply => ({
  status,
  body: { type: "error", error: { type: "api_error", message } },
});

/**
 * A local stand-in for the AI service. Tests make real requests that never
 * leave this computer, so they cost nothing. Set `reply` before each request.
 */
export async function startFakeAi(port = 0) {
  const fake = {
    reply: chatAnswer({ suggestions: [] }),
    requests: [] as string[],
    authorization: "" as string | undefined,
    path: "" as string | undefined,
    url: "",
    stop: () => server.close(),
  };
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    fake.requests.push(body);
    fake.authorization = request.headers.authorization;
    fake.path = request.url;

    const { status = 200, body: reply, delayMs = 0 } = fake.reply;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    response.writeHead(status, {
      "content-type": "application/json",
      "x-should-retry": "false",
    });
    response.end(JSON.stringify(reply));
  });

  await new Promise<void>((resolve) =>
    server.listen(port, "127.0.0.1", resolve),
  );
  fake.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return fake;
}
