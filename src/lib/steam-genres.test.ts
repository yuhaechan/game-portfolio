import test from "node:test";
import assert from "node:assert/strict";
import { primaryGenreOf, summarizeGenres } from "./steam-genres";
import history from "../../content/steam-history.json";
import primaryGenres from "../../content/steam-primary-genres.json";

test("each game's whole minutes count once in its assigned primary genre", () => {
  const games = [
    { appId: 1, playtimeMinutes: 120, genres: ["액션", "RPG"] },
    { appId: 2, playtimeMinutes: 60, genres: ["시뮬레이션", "스포츠"] },
    { appId: 3, playtimeMinutes: 30, genres: ["액션"] },
    { appId: 4, playtimeMinutes: 0, genres: ["RPG"] },
  ];
  const groups = summarizeGenres(games, { "1": "RPG", "2": "스포츠", "3": "액션", "4": "RPG" });
  assert.deepEqual(groups, [
    { genre: "RPG", playtimeMinutes: 120, gameCount: 1 },
    { genre: "스포츠", playtimeMinutes: 60, gameCount: 1 },
    { genre: "액션", playtimeMinutes: 30, gameCount: 1 },
  ]);
  assert.equal(groups.reduce((sum, group) => sum + group.playtimeMinutes, 0), 210);
  assert.equal(groups.reduce((sum, group) => sum + group.gameCount, 0), 3);
});

test("unassigned games keep their time under 미분류, without guessing from store tags", () => {
  assert.equal(primaryGenreOf({ appId: 5, playtimeMinutes: 1 }, { "5": " " }), "미분류");
  assert.deepEqual(summarizeGenres([
    { appId: 5, playtimeMinutes: 45 }, { appId: 6, playtimeMinutes: 15 },
  ], {}), [{ genre: "미분류", playtimeMinutes: 60, gameCount: 2 }]);
  assert.deepEqual(summarizeGenres([], {}), []);
});

test("the saved library preserves every played minute and game in the summary", () => {
  const played = history.games.filter(game => game.playtimeMinutes > 0);
  const summary = summarizeGenres(played, primaryGenres);
  assert.equal(summary.reduce((sum, group) => sum + group.playtimeMinutes, 0), played.reduce((sum, game) => sum + game.playtimeMinutes, 0));
  assert.equal(summary.reduce((sum, group) => sum + group.gameCount, 0), played.length);
  for (const [appId, genre] of Object.entries(primaryGenres)) {
    const game = played.find(game => String(game.appId) === appId);
    assert.ok(game, `Assignment needs a saved game: ${appId}`);
    assert.ok(game.genres.includes(genre), `Primary genre must use an existing Steam genre: ${game.name}`);
  }
});
