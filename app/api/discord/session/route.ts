
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/app/lib/prisma";

const SESSION_DURATION_DAYS = 30;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function createAppSession(userId: string) {
  // The raw token is only returned to the client.
  // Only its SHA-256 hash is stored in the database.
  const appSessionToken = randomBytes(32).toString("base64url");

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  );

  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(appSessionToken),
      expiresAt,
    },
  });

  return appSessionToken;
}

function safeUser(user: { id: string; name: string | null }) {
  return {
    id: user.id,
    name: user.name,
  };
}

export async function POST(req: Request) {
  try {
    const {
      discordAccessToken,
      appToken,
      createAccount,
    } = await req.json();

    if (!discordAccessToken) {
      return NextResponse.json(
        { error: "Missing Discord access token" },
        { status: 400 }
      );
    }

    // 1. Verify the Discord identity.
    const discordResponse = await fetch(
      "https://discord.com/api/users/@me",
      {
        headers: {
          Authorization: `Bearer ${discordAccessToken}`,
        },
        cache: "no-store",
      }
    );

    if (!discordResponse.ok) {
      return NextResponse.json(
        { error: "Discord authentication expired or invalid" },
        { status: 401 }
      );
    }

    const discordUser = await discordResponse.json();

    // 2. Check whether this Discord account is already linked.
    const linkedUser = await prisma.user.findUnique({
      where: { discordId: discordUser.id },
    });

    if (linkedUser) {
      const sessionToken = await createAppSession(linkedUser.id);

      return NextResponse.json({
        status: "linked",
        appSessionToken: sessionToken,
        user: safeUser(linkedUser),
      });
    }

    // 3. Link an existing crossword account.
    // appToken is the user's existing permanent account token.
    if (appToken) {
      const existingUser = await prisma.user.findUnique({
        where: { token: appToken },
      });

      if (!existingUser) {
        return NextResponse.json(
          { error: "Invalid Mini Crossword token" },
          { status: 401 }
        );
      }

      if (existingUser.discordId) {
        return NextResponse.json(
          {
            error:
              "This account is already linked to another Discord account",
          },
          { status: 409 }
        );
      }

      const updatedUser = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          discordId: discordUser.id,
        },
      });

      const sessionToken = await createAppSession(updatedUser.id);

      return NextResponse.json({
        status: "linked",
        appSessionToken: sessionToken,
        user: safeUser(updatedUser),
      });
    }

    // 4. Create a new crossword account.
    if (createAccount === true) {
      const newUser = await prisma.user.create({
        data: {
          token: randomBytes(32).toString("hex"),
          discordId: discordUser.id,
          name: discordUser.global_name || discordUser.username,
        },
      });

      const sessionToken = await createAppSession(newUser.id);

      return NextResponse.json({
        status: "created",
        appSessionToken: sessionToken,
        user: safeUser(newUser),
      });
    }

    // 5. Discord account is not linked yet.
    return NextResponse.json({
      status: "unlinked",
      discordUser: {
        id: discordUser.id,
        username: discordUser.username,
        global_name: discordUser.global_name,
        avatar: discordUser.avatar,
      },
    });
  } catch (error) {
    console.error("Discord session error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
