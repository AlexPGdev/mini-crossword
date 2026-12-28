const emojiPattern = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\u20E3]/u;

export function isEmojiCell(cell: string): boolean {
    return emojiPattern.test(cell);
}

export function isBlockedCell(cell: string): boolean {
    return cell === "#" || isEmojiCell(cell);
}
