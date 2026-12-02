type PlayedGame = { appId: number; playtimeMinutes: number };
export type PrimaryGenres = Readonly<Record<string, string>>;
export type GenrePlaytime = { genre: string; playtimeMinutes: number; gameCount: number };

export function primaryGenreOf(game: PlayedGame, assignments: PrimaryGenres): string {
  return assignments[String(game.appId)]?.trim() || "미분류";
}

export function summarizeGenres(games: readonly PlayedGame[], assignments: PrimaryGenres): GenrePlaytime[] {
  const groups = new Map<string, GenrePlaytime>();
  for (const game of games) {
    if (game.playtimeMinutes <= 0) continue;
    const genre = primaryGenreOf(game, assignments);
    const group = groups.get(genre) || { genre, playtimeMinutes: 0, gameCount: 0 };
    group.playtimeMinutes += game.playtimeMinutes;
    group.gameCount += 1;
    groups.set(genre, group);
  }
  return [...groups.values()].sort((a, b) => b.playtimeMinutes - a.playtimeMinutes || a.genre.localeCompare(b.genre, "ko"));
}
