
export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { code } = await req.json();

    if (!code) {
      return NextResponse.json(
        { error: "Missing authorization code" },
        { status: 400 }
      );
    }

    const clientId = process.env['DISCORD_CLIENT_ID'];
    const clientSecret = process.env['DISCORD_CLIENT_SECRET'];

    if (!clientId || !clientSecret) {
      console.error("Missing Discord OAuth environment variables");

      return NextResponse.json(
        { error: "Discord OAuth is not configured" },
        { status: 500 }
      );
    }

    // Exchange the authorization code for a Discord access token.
    const discordResponse = await fetch(
      "https://discord.com/api/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: "authorization_code",
          code,
        }),
        cache: "no-store",
      }
    );

    const data = await discordResponse.json();

    if (!discordResponse.ok) {
      console.error("Discord OAuth error:", data);

      return NextResponse.json(
        { error: "Failed to exchange Discord authorization code" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      access_token: data.access_token,
      token_type: data.token_type,
      expires_in: data.expires_in,
    });

  } catch (error) {
    console.error("Discord token exchange error:", error);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
