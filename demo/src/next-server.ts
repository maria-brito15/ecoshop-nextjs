// The part of next/server and next/headers the API uses, on top of the browser's own Request
// and Response. A page cannot set httpOnly cookies, so they live in a small jar.
export interface StoredCookie {
  value: string;
  expires: number;
}

const KEY = "ecoshop-demo-cookies";

export function readJar(): Record<string, StoredCookie> {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, StoredCookie>;
    return Object.fromEntries(Object.entries(all).filter(([, c]) => c.expires > Date.now()));
  } catch {
    return {};
  }
}

export function applyCookies(res: Response): void {
  if (!(res instanceof NextResponse) || res.changes.size === 0) return;
  const jar = readJar();
  for (const [name, cookie] of res.changes) {
    if (cookie) jar[name] = cookie;
    else delete jar[name];
  }
  localStorage.setItem(KEY, JSON.stringify(jar));
}

export const readCookie = (name: string): string | undefined => readJar()[name]?.value;

export class NextRequest extends Request {
  get nextUrl(): URL {
    return new URL(this.url);
  }
  readonly cookies = {
    get: (name: string) => {
      const value = readCookie(name);
      return value === undefined ? undefined : { name, value };
    },
  };
}

export class NextResponse extends Response {
  readonly changes = new Map<string, StoredCookie | null>();
  readonly cookies = {
    set: (name: string, value: string, options?: { maxAge?: number }) => {
      this.changes.set(name, { value, expires: Date.now() + (options?.maxAge ?? 86_400) * 1000 });
    },
    delete: (name: string) => {
      this.changes.set(name, null);
    },
  };

  static json(body: unknown, init?: ResponseInit): NextResponse {
    const headers = new Headers(init?.headers);
    headers.set("Content-Type", "application/json");
    return new NextResponse(JSON.stringify(body), { ...init, headers });
  }

  static redirect(url: string | URL): NextResponse {
    return new NextResponse(null, { status: 307, headers: { Location: String(url) } });
  }

  static next(): NextResponse {
    return new NextResponse(null, { headers: { "x-middleware-next": "1" } });
  }
}

export async function cookies() {
  return new NextRequest(location.href).cookies;
}
