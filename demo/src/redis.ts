// Stand-in for the redis package: the commands the app uses, in memory. Sessions are also
// written to localStorage, so a signed-in person stays signed in after closing the page.
interface Entry {
  value: string | string[];
  expires: number;
}
type Options = { EX?: number; NX?: boolean };

const KEY = "ecoshop-demo-redis";
const kept = (key: string) => key.startsWith("refresh");
const storage = typeof localStorage === "undefined" ? null : localStorage;
const toRegex = (glob: string) => new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`);

class MemoryRedis {
  private data = new Map<string, Entry>(Object.entries(JSON.parse(storage?.getItem(KEY) ?? "{}") as Record<string, Entry>));

  private entry(key: string): Entry | undefined {
    const found = this.data.get(key);
    if (found && found.expires <= Date.now()) this.data.delete(key);
    return this.data.get(key);
  }
  private put(key: string, value: Entry["value"], expires = Infinity) {
    this.data.set(key, { value, expires });
    this.save(key);
  }
  private save(key: string) {
    if (!kept(key)) return;
    const now = Date.now();
    const rows = [...this.data].filter(([k, e]) => kept(k) && e.expires > now).map(([k, e]) => [k, { ...e, expires: Math.min(e.expires, now + 1e12) }]);
    storage?.setItem(KEY, JSON.stringify(Object.fromEntries(rows)));
  }

  on() {
    return this;
  }
  async connect() {
    return this;
  }
  async quit() {}
  async ping() {
    return "PONG";
  }
  async get(key: string) {
    return (this.entry(key)?.value as string | undefined) ?? null;
  }
  async set(key: string, value: string | number, options: Options = {}) {
    if (options.NX && this.entry(key)) return null;
    this.put(key, String(value), options.EX ? Date.now() + options.EX * 1000 : Infinity);
    return "OK";
  }
  async incr(key: string) {
    const current = this.entry(key);
    const next = Number(current?.value ?? 0) + 1;
    this.put(key, String(next), current?.expires);
    return next;
  }
  async getDel(key: string) {
    const value = await this.get(key);
    await this.del(key);
    return value;
  }
  async del(keys: string | string[]) {
    let total = 0;
    for (const key of [keys].flat()) {
      if (this.data.delete(key)) total++;
      this.save(key);
    }
    return total;
  }
  async expire(key: string, seconds: number) {
    const found = this.entry(key);
    if (found) this.put(key, found.value, Date.now() + seconds * 1000);
    return !!found;
  }
  async ttl(key: string) {
    const found = this.entry(key);
    if (!found) return -2;
    return found.expires === Infinity ? -1 : Math.ceil((found.expires - Date.now()) / 1000);
  }
  async sMembers(key: string) {
    return [...((this.entry(key)?.value as string[] | undefined) ?? [])];
  }
  async sAdd(key: string, member: string) {
    const members = await this.sMembers(key);
    if (members.includes(member)) return 0;
    this.put(key, [...members, member], this.entry(key)?.expires);
    return 1;
  }
  async sRem(key: string, member: string) {
    const members = await this.sMembers(key);
    if (!members.includes(member)) return 0;
    this.put(key, members.filter((m) => m !== member), this.entry(key)?.expires);
    return 1;
  }
  async keys(pattern: string) {
    const match = toRegex(pattern);
    return [...this.data.keys()].filter((k) => match.test(k) && this.entry(k));
  }
  async *scanIterator({ MATCH }: { MATCH: string; COUNT?: number }) {
    yield* await this.keys(MATCH);
  }
  multi() {
    const steps: (() => Promise<unknown>)[] = [];
    const chain = {
      set: (...a: [string, string | number, Options?]) => (steps.push(() => this.set(...a)), chain),
      incr: (key: string) => (steps.push(() => this.incr(key)), chain),
      sAdd: (key: string, member: string) => (steps.push(() => this.sAdd(key, member)), chain),
      expire: (key: string, seconds: number) => (steps.push(() => this.expire(key, seconds)), chain),
      exec: async () => {
        const results: unknown[] = [];
        for (const step of steps) results.push(await step());
        return results;
      },
    };
    return chain;
  }
}

export type RedisClientType = MemoryRedis;
export const createClient = (_options?: unknown) => new MemoryRedis();
