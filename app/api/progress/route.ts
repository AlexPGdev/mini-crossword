
export const dynamic = "force-dynamic";

import { prisma } from "../../lib/prisma";
import { getAuthenticatedUser } from "../../lib/auth";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser(req);

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const {
      puzzleId,
      filledGrid,
      timeSpent,
      checkGridCount,
      revealedLetterCount,
    } = await req.json();

    if (
      typeof puzzleId !== "string" ||
      !Array.isArray(filledGrid) ||
      !Number.isFinite(timeSpent) ||
      !Number.isFinite(checkGridCount) ||
      !Number.isFinite(revealedLetterCount)
    ) {
      return NextResponse.json(
        { error: "Invalid progress data" },
        { status: 400 }
      );
    }

    const puzzle = await prisma.puzzle.findUnique({
      where: { id: puzzleId },
    });

    if (!puzzle) {
      return NextResponse.json(
        { error: "Puzzle not found" },
        { status: 404 }
      );
    }

    const solution = (puzzle.data as any).grid;

    if (
      !Array.isArray(solution) ||
      filledGrid.length !== solution.length ||
      filledGrid.some(
        (row: unknown, index: number) =>
          !Array.isArray(row) ||
          row.length !== solution[index].length
      )
    ) {
      return NextResponse.json(
        { error: "Invalid grid dimensions" },
        { status: 400 }
      );
    }

    const result = filledGrid.map(
      (row: (string | null)[], rowIndex: number) =>
        row.map((cell, colIndex: number) => {
          if (solution[rowIndex][colIndex] === "#") {
            return "#";
          }

          if (!cell) return null;

          return cell === solution[rowIndex][colIndex];
        })
    );

    const isSolved = result.every(
      (row: (boolean | string | null)[]) =>
        row.every(
          cell => cell === true || cell === "#"
        )
    );

    const progress = await prisma.progress.upsert({
      where: {
        userId_puzzleId: {
          userId: user.id,
          puzzleId,
        },
      },
      update: {
        filledGrid,
        timer: Math.max(0, Math.floor(timeSpent)),
        isCompleted: isSolved,
        updatedAt: new Date(),
        checkGridCount: Math.max(0, Math.floor(checkGridCount)),
        revealedLetterCount: Math.max(0, Math.floor(revealedLetterCount)),
      },
      create: {
        userId: user.id,
        puzzleId,
        filledGrid,
        timer: Math.max(0, Math.floor(timeSpent)),
        isCompleted: isSolved,
        checkGridCount: Math.max(0, Math.floor(checkGridCount)),
        revealedLetterCount: Math.max(0, Math.floor(revealedLetterCount)),
      },
    });

    return NextResponse.json(progress);

  } catch (error) {
    console.error("Progress save error:", error);

    return NextResponse.json(
      { error: "Could not save progress" },
      { status: 500 }
    );
  }
}
