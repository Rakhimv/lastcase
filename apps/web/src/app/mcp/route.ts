import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { getTokenAuthor } from "@/lib/api-tokens";
import { createMcpServer } from "@/lib/mcp-server";

/**
 * MCP для авторов (Streamable HTTP, без сессий): ИИ собирает дела через lib/case-drafts.
 * Вход — личный токен из мастерской: Authorization: Bearer lc_…
 */
const MAX_BODY = 2 * 1024 * 1024;

const fail = (status: number, message: string, headers?: HeadersInit) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }, { status, headers });

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const userId = token ? await getTokenAuthor(token) : null;
  if (!userId) return fail(401, "Нужен токен автора из мастерской LastCase", { "WWW-Authenticate": "Bearer" });

  const body = await request.text();
  if (body.length > MAX_BODY) return fail(413, "Слишком большой запрос");
  let message: unknown;
  try {
    message = JSON.parse(body);
  } catch {
    return fail(400, "Некорректный JSON");
  }

  // за прокси адрес запроса внутренний — внешний берём из заголовков
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const origin = `${request.headers.get("x-forwarded-proto") ?? url.protocol.slice(0, -1)}://${host}`;

  const server = createMcpServer(userId, origin);
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(request, { parsedBody: message });
}

// сервер без сессий: поток событий и закрытие сессии не нужны
const notAllowed = () => fail(405, "Метод не поддерживается", { Allow: "POST" });
export { notAllowed as GET, notAllowed as DELETE };
