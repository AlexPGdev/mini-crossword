import "dotenv/config";
import { readFile } from "fs/promises";

import { PrismaClient, Prisma } from "@prisma/client";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const pool = new Pool({ connectionString: process.env["DATABASE_URL"] });
const adapter = new PrismaPg(pool);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: ["error"],
  });

if (process.env["NODE_ENV"] === "production") {
  globalForPrisma.prisma = prisma;
}

interface PuzzleInput {
  puzzleId: string;
  size: number;
  grid: string[][];
  clues: {
    across: Array<{ number: number; row: number; col: number; answer: string; clue: string }>;
    down: Array<{ number: number; row: number; col: number; answer: string; clue: string }>;
  };
}

function parsePuzzleDate(puzzleId: string): Date {
  const match = puzzleId.match(/(\d{8})$/);
  if (!match || !match[1]) {
    throw new Error(`Unable to parse date from puzzleId: ${puzzleId}`);
  }

  const dateString = match[1];
  const year = Number(dateString.slice(0, 4));
  const month = Number(dateString.slice(4, 6));
  const day = Number(dateString.slice(6, 8));
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
}

async function main() {
  const outputFile = new URL("../new_output.json", import.meta.url);
  const raw = await readFile(outputFile, "utf-8");
  const puzzles = JSON.parse(raw) as PuzzleInput[];

  let createdCount = 0;
  let updatedCount = 0;

  for (const puzzle of puzzles) {
    const date = parsePuzzleDate(puzzle.puzzleId);
    const existing = await prisma.puzzle.findUnique({ where: { id: puzzle.puzzleId } });

    if (existing) {
      await prisma.puzzle.update({
        where: { id: puzzle.puzzleId },
        data: { data: puzzle as unknown as Prisma.InputJsonValue, date },
      });
      updatedCount += 1;
    } else {
      await prisma.puzzle.create({
        data: { id: puzzle.puzzleId, data: puzzle as unknown as Prisma.InputJsonValue, date },
      });
      createdCount += 1;
    }
  }

  console.log(`Imported ${puzzles.length} puzzles from new_output.json.`);
  console.log(`Created ${createdCount}, updated ${updatedCount}.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
