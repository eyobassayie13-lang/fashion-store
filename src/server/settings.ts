import "server-only";
import { prisma } from "@/lib/db";

export async function getSettings() {
  return prisma.storeSettings.upsert({ where: { id: "store" }, create: { id: "store" }, update: {} });
}
export type Settings = Awaited<ReturnType<typeof getSettings>>;
