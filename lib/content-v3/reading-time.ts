export function readingMinutes(markdown: string) {
  const prose = markdown.replace(/^---[\s\S]*?\n---/, "")
    .replace(/^ {0,3}(`{3,})[^\n]*\n[\s\S]*?^ {0,3}\1`*[ \t]*\r?$/gm, " ")
    .replace(/^[ \t]*(?:import|export)\b[^\n]*/gm, " ")
    .replace(/<[^>]+>|\]\([^)]*\)/g, " ");
  return Math.max(1, Math.ceil((prose.match(/[\p{L}\p{N}]+/gu)?.length ?? 0) / 180));
}
