import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import { getDatabaseUrl } from "./env";

export const db = drizzle(getDatabaseUrl());
