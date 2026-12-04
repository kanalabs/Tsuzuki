import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
// `next build` imports this module but needs no database (see sitemap.ts). The pool connects at the first query.
if (!url && process.env.NEXT_PHASE !== "phase-production-build") throw new Error("DATABASE_URL is not set");

// Reuse one pool across hot reloads in development.
const g = globalThis as unknown as { pg?: ReturnType<typeof postgres> };
export const pg = (g.pg ??= postgres(url ?? "", { max: 10, onnotice: () => {} }));

export const db = drizzle(pg, { schema });
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export { schema };
