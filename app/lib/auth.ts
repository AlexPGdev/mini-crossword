
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function getAuthenticatedUser(req?: Request) {
  const authorization = req?.headers.get("authorization");

  // If a bearer token was supplied, validate it as a temporary session.
  // Do not fall back to the cookie if the bearer token is invalid.
  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.slice(7).trim();

    if (!token) return null;

    const session = await prisma.session.findUnique({
      where: {
        tokenHash: hashToken(token),
      },
      include: {
        user: true,
      },
    });

    if (!session || session.expiresAt <= new Date()) {
      return null;
    }

    return session.user;
  }

  // Otherwise, use the normal website cookie.
  const cookieStore = await cookies();
  const token = cookieStore.get("user_token")?.value;

  if (!token) return null;

  return prisma.user.findUnique({
    where: { token },
  });
}
