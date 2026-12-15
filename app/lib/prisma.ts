import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { currentUser } from "@clerk/nextjs/server";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const connectionString = process.env.DATABASE_URL || process.env.DIRECT_URL;

if (!connectionString) {
  throw new Error(
    "Missing database connection string. Set DATABASE_URL (or DIRECT_URL) in .env.local or .env."
  );
}

const adapter = new PrismaPg({
  connectionString,
  connectionTimeoutMillis: 10_000,
});

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export async function ensureUser(userId: string) {
  if (!userId) return null;

  try {
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (existingUser) {
      return existingUser;
    }

    const clerkUser = await currentUser();
    const email =
      clerkUser?.emailAddresses?.[0]?.emailAddress || `${userId}@interviewai.user`;

    return await prisma.user.upsert({
      where: { id: userId },
      update: {
        email,
        firstName: clerkUser?.firstName ?? null,
        lastName: clerkUser?.lastName ?? null,
        imageUrl: clerkUser?.imageUrl ?? null,
      },
      create: {
        id: userId,
        email,
        firstName: clerkUser?.firstName ?? null,
        lastName: clerkUser?.lastName ?? null,
        imageUrl: clerkUser?.imageUrl ?? null,
      },
    });
  } catch (error) {
    console.warn(
      "Error in ensureUser:",
      error instanceof Error ? error.message : error
    );
    return null;
  }
}