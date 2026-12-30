export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function POST(req: Request) {
  try {
    const { appToken, discordAccessToken } = await req.json();

    if (!appToken || !discordAccessToken) {
      return NextResponse.json(
        { error: "Missing authentication credentials" },
        { status: 400 }
      );
    }

    // 1. Find the existing Mini Crossword account.
    const appUser = await prisma.user.findUnique({
      where: { token: appToken },
    });

    if (!appUser) {
      return NextResponse.json(
        { error: "Invalid Mini Crossword token" },
        { status: 401 }
      );
    }

    // 2. Verify the Discord identity.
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
        { error: "Invalid Discord authentication" },
        { status: 401 }
      );
    }

    const discordUser = await discordResponse.json();

    // 3. Check whether Discord is already linked.
    const existingUser = await prisma.user.findUnique({
      where: { discordId: discordUser.id },
    });

    if (existingUser && existingUser.id !== appUser.id) {
      return NextResponse.json(
        {
          error: "This Discord account is already linked to another account.",
        },
        { status: 409 }
      );
    }

    // 4. Link the accounts.
    await prisma.user.update({
      where: { id: appUser.id },
      data: {
        discordId: discordUser.id,
      },
    });

    return NextResponse.json({
      success: true,
      user: {
        id: appUser.id,
        name: appUser.name,
      },
    });

  } catch (error) {
    console.error("Discord linking error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}