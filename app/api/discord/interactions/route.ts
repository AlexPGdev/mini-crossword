
import { NextRequest, NextResponse } from "next/server";
import nacl from "tweetnacl";
import { prisma } from "@/app/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    const signature = req.headers.get("X-Signature-Ed25519");
    const timestamp = req.headers.get("X-Signature-Timestamp");

    if (!signature || !timestamp) {
        return new NextResponse("Missing signature headers", {
            status: 401,
        });
    }

    const rawBody = await req.text();
    const publicKey = process.env["DISCORD_PUBLIC_KEY"];

    if (!publicKey) {
        console.error("Missing DISCORD_PUBLIC_KEY");
        return new NextResponse("Server configuration error", {
            status: 500,
        });
    }

    // Verify that this request genuinely came from Discord.
    const verified = nacl.sign.detached.verify(
        Buffer.from(timestamp + rawBody),
        Buffer.from(signature, "hex"),
        Buffer.from(publicKey, "hex")
    );

    if (!verified) {
        return new NextResponse("Invalid signature", {
            status: 401,
        });
    }

    const interaction = JSON.parse(rawBody);

    // Discord endpoint verification.
    if (interaction.type === 1) {
        return NextResponse.json({ type: 1 });
    }

    // Only handle application commands.
    // Entry Point commands have data.type === 4.
    if (
        interaction.type !== 2 ||
        interaction.data?.type !== 4
    ) {
        return new NextResponse("Unsupported interaction", {
            status: 400,
        });
    }

    const discordUserId =
        interaction.member?.user?.id ??
        interaction.user?.id;

    const channelId = interaction.channel_id;
    const applicationId = interaction.application_id;
    const interactionToken = interaction.token;

    if (
        !discordUserId ||
        !channelId ||
        !applicationId ||
        !interactionToken
    ) {
        return new NextResponse("Missing interaction data", {
            status: 400,
        });
    }

    try {
        // Save the interaction token for the crossword completion.
        await prisma.discordInteraction.create({
            data: {
                discordUserId,
                channelId,
                guildId: interaction.guild_id ?? null,
                applicationId,
                interactionToken,
                expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            },
        });

        // Tell Discord to launch the Activity.
        return NextResponse.json({
            type: 12,
        });
    } catch (error) {
        console.error("Failed to process Discord interaction:", error);

        return new NextResponse("Failed to process interaction", {
            status: 500,
        });
    }
}
