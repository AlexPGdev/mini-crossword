
export const dynamic = "force-dynamic";

import { prisma } from "../../../lib/prisma";
import { isEmojiCell } from "../../../lib/crossword";
import { getAuthenticatedUser } from "../../../lib/auth";
import { NextResponse } from "next/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ crosswordId: string }> }
) {
  try {
    const { crosswordId } = await params;

    const authorization = req.headers.get("authorization");
    const user = await getAuthenticatedUser(req);

    if (authorization?.startsWith("Bearer ") && !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const puzzle = await prisma.puzzle.findFirst({
      where: {
        id: `bostonglobe-mini-${crosswordId}`,
      },
    });

    if (!puzzle) {
      return NextResponse.json(
        { error: "Not found" },
        { status: 404 }
      );
    }

    if (puzzle.date.getTime() > Date.now()) {
      return NextResponse.json(
        { error: "Locked" },
        { status: 403 }
      );
    }

    const data = puzzle.data as any;

    let progress = null;

    if (user) {
      progress = await prisma.progress.findUnique({
        where: {
          userId_puzzleId: {
            userId: user.id,
            puzzleId: puzzle.id,
          },
        },
      });
    }

    const emptyGrid = data.grid.map((row: string[]) =>
      row.map((cell: string) =>
        cell === "#"
          ? "#"
          : isEmojiCell(cell)
            ? cell
            : null
      )
    );

    const filledGrid = (
      progress?.filledGrid || emptyGrid
    ).map((row: string[], rowIndex: number) =>
      row.map((cell: string, col: number) =>
        isEmojiCell(data.grid[rowIndex]?.[col] || "")
          ? data.grid[rowIndex][col]
          : cell
      )
    );

    return NextResponse.json({
      id: puzzle.id,
      date: puzzle.date,
      filledGrid: data.grid,
      grid: filledGrid,
      clues: data.clues,
      size: data.size,
      timer: progress?.timer || 0,
      isCompleted: progress?.isCompleted || false,
      checkGridCount: progress?.checkGridCount || 0,
      revealedLetterCount: progress?.revealedLetterCount || 0,
    });

  } catch (error) {
    console.error("Puzzle retrieval error:", error);

    return NextResponse.json(
      { error: "Could not load puzzle" },
      { status: 500 }
    );
  }
}
