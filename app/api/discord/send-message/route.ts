
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
    try {
        const { discordUserId, content } = await req.json();

        if (!discordUserId || !content) {
            return NextResponse.json(
                { error: "Missing discordUserId or content" },
                { status: 400 }
            );
        }

        // Find the latest unexpired interaction for this user.
        const interaction = await prisma.discordInteraction.findFirst({
            where: {
                discordUserId,
                expiresAt: {
                    gt: new Date(),
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        if (!interaction) {
            return NextResponse.json(
                { error: "No valid Discord interaction found" },
                { status: 404 }
            );
        }

        // Send a follow-up message to Discord.
        const discordResponse = await fetch(
            `https://discord.com/api/v10/webhooks/${interaction.applicationId}/${interaction.interactionToken}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    content,
                }),
            }
        );

        if (!discordResponse.ok) {
            const error = await discordResponse.text();

            console.error("Discord API error:", error);

            return NextResponse.json(
                { error: "Failed to send Discord message" },
                { status: discordResponse.status }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Discord message sent!",
        });

    } catch (error) {
        console.error("Send Discord message error:", error);

        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
