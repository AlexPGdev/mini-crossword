
export const dynamic = "force-dynamic";

import { prisma } from "../../lib/prisma";
import { getAuthenticatedUser } from "../../lib/auth";
import { NextResponse } from "next/server";

function generateToken() {
    return crypto.randomUUID();
}

export async function GET(request: Request) {

    console.log("GET /api/user called. Request headers:", request.headers);

    const authorization = request.headers.get("authorization");

    const user = await getAuthenticatedUser(request);

    // An invalid Discord app token must not create an anonymous user.
    if (authorization?.startsWith("Bearer ") && !user) {
        return NextResponse.json(
            { error: "Invalid authentication token" },
            { status: 401 }
        );
    }

    console.log("GET /api/user called. Authenticated user:", user);

    if (user) {
        const { token, ...safeUser } = user;
        return NextResponse.json(safeUser);
    }

    // No authenticated user: preserve the old anonymous-user behavior.
    const token = generateToken();

    const newUser = await prisma.user.create({
        data: { token },
    });

    const { token: _, ...safeUser } = newUser;

    const response = NextResponse.json(safeUser);

    response.cookies.set("user_token", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
    });

    return response;
}

export async function POST(request: Request) {
    const { token } = await request.json();

    // Legacy login using an existing user token.
    if (!token) {
        return NextResponse.json(
            { error: "Missing token" },
            { status: 400 }
        );
    }

    const user = await prisma.user.findUnique({
        where: { token },
    });

    if (!user) {
        return NextResponse.json(
            { error: "Invalid token" },
            { status: 401 }
        );
    }

    const { token: _, ...safeUser } = user;

    const response = NextResponse.json(safeUser);

    response.cookies.set("user_token", token, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
    });

    return response;
}
