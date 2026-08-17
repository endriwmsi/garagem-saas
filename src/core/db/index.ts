import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { requireEnv } from "#/shared/lib/env";
import * as schema from "./schema";

// Driver HTTP da Neon — cada query é uma chamada HTTP isolada, sem pool para
// gerenciar. É o driver certo para a maioria das queries num Worker (isolate
// por requisição, sem processo persistente para segurar conexões). Ver 9.1.
const sql = neon(requireEnv("DATABASE_URL"));

export const db = drizzle(sql, { schema, casing: "snake_case" });

export { schema };
