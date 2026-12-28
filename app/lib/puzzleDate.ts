export function parsePuzzleDate(puzzleId: string): Date | null {
    const match = puzzleId.match(/(\d{4})(\d{2})(\d{2})$/);
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return null;
    }

    return date;
}

export function isFuturePuzzleId(puzzleId: string, now: Date = new Date()): boolean {
    const puzzleDate = parsePuzzleDate(puzzleId);
    if (!puzzleDate) return false;

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return puzzleDate.getTime() > today.getTime();
}
