
export const dynamic = "force-dynamic";

import { prisma } from "../../lib/prisma";
import { getAuthenticatedUser } from "../../lib/auth";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  try {
    const authorization = req.headers.get("authorization");

    const user = await getAuthenticatedUser(req);

    // An explicitly supplied but invalid bearer token must not
    // silently become an anonymous request.
    if (authorization?.startsWith("Bearer ") && !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const puzzles = await prisma.puzzle.findMany({
      orderBy: { date: "desc" },
      select: {
        id: true,
        date: true,
      },
    });

    let progressList: {
      puzzleId: string;
      isCompleted: boolean;
      timer: number;
      updatedAt: Date;
    }[] = [];

    if (user) {
      progressList = await prisma.progress.findMany({
        where: {
          userId: user.id,
        },
        select: {
          puzzleId: true,
          isCompleted: true,
          timer: true,
          updatedAt: true,
        },
      });
    }

    const progressMap = new Map(
      progressList.map(p => [p.puzzleId, p])
    );

    const result = puzzles.map(puzzle => {
      const progress = progressMap.get(puzzle.id);

      const datePart = puzzle.id.split("-").pop();

      return {
        puzzleId: datePart,
        date: puzzle.date,
        hasProgress: !!progress,
        isSolved: progress?.isCompleted ?? false,
        timer: progress?.timer ?? null,
        updatedAt: progress?.updatedAt ?? null,
      };
    });

    return NextResponse.json(result);

  } catch (error) {
    console.error("Puzzle list error:", error);

    return NextResponse.json(
      { error: "Could not load puzzles" },
      { status: 500 }
    );
  }
}
