"use client";

import { useEffect, useRef, useState } from "react";
import history from "../../content/steam-history.json";
import primaryGenres from "../../content/steam-primary-genres.json";
import { assetUrl } from "@/lib/portfolio";
import { primaryGenreOf, summarizeGenres } from "@/lib/steam-genres";
import SteamExperience from "./steam-experience";

type SteamGame = { appId: number; name: string; playtimeMinutes: number; iconHash?: string; iconPath?: string; genres?: string[] };
const formatHours = (minutes: number) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 }).format(minutes / 60);
const PAGE_SIZE = 5;

function GameIcon({ game }: { game: SteamGame }) {
  const [attempt, setAttempt] = useState(0);
  const sources = [game.iconPath ? assetUrl(game.iconPath) : undefined,
    game.iconHash ? `https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/${game.appId}/${game.iconHash}.jpg` : undefined].filter((source): source is string => Boolean(source));
  return <span className="steam-icon" aria-hidden="true">
    <svg className="steam-icon-fallback" viewBox="0 0 32 32" fill="none"><path d="M10 11h12c3 0 5 3 5 7l-1 5c-.5 2-3 2-4 0l-2-3h-8l-2 3c-1 2-3.5 2-4 0l-1-5c0-4 2-7 5-7Z" stroke="currentColor" strokeWidth="1.6" /><path d="M11 13v6m-3-3h6" stroke="currentColor" strokeWidth="1.6" /><circle cx="22" cy="14" r="1.2" fill="currentColor" /><circle cx="24" cy="17" r="1.2" fill="currentColor" /></svg>
    {sources[attempt] && <img key={sources[attempt]} src={sources[attempt]} width="32" height="32" loading="lazy" alt="" onError={() => setAttempt(value => value + 1)} />}
  </span>;
}

export default function SteamHistory() {
  const [expanded, setExpanded] = useState(false);
  const [genre, setGenre] = useState("");
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);
  const [groupPage, setGroupPage] = useState(1);
  const [groupSize, setGroupSize] = useState(4);
  const filter = useRef<HTMLDivElement>(null);
  const filterButton = useRef<HTMLButtonElement>(null);
  const library = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 640px)");
    const resize = () => { setGroupSize(narrow.matches ? 2 : 4); setGroupPage(1); };
    resize(); narrow.addEventListener("change", resize);
    return () => narrow.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    if (!expanded) return;
    library.current?.focus({ preventScroll: true });
    library.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [expanded]);
  useEffect(() => {
    if (!filterOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !filter.current?.contains(event.target)) setFilterOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setFilterOpen(false); filterButton.current?.focus(); }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => { document.removeEventListener("pointerdown", closeOutside); document.removeEventListener("keydown", closeOnEscape); };
  }, [filterOpen]);
  const games = (history.games as SteamGame[]).filter(game => game.playtimeMinutes > 0)
    .sort((a, b) => b.playtimeMinutes - a.playtimeMinutes || a.appId - b.appId);
  const genreSummary = summarizeGenres(games, primaryGenres);
  const genreGroups = genreSummary.map(group => ({ ...group, games: games.filter(game => primaryGenreOf(game, primaryGenres) === group.genre) }));
  const groupPages = Math.max(1, Math.ceil(genreGroups.length / groupSize));
  const currentGroupPage = Math.min(groupPage, groupPages);
  const genres = genreSummary.map(group => group.genre).sort((a, b) => a.localeCompare(b, "ko"));
  const filtered = games.filter(game => !genre || primaryGenreOf(game, primaryGenres) === genre);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const total = games.reduce((sum, game) => sum + game.playtimeMinutes, 0);
  const largest = filtered[0]?.playtimeMinutes || 1;
  function toggleLibrary() {
    if (expanded) {
      setGenre("");
      setPage(1);
      setFilterOpen(false);
    }
    setExpanded(value => !value);
  }
  return <section className="play-history" id="play-history" aria-labelledby="play-history-heading">
    {games.length ? <>
      <SteamExperience games={games} minutes={total} updatedAt={history.updatedAt} expanded={expanded} onToggle={toggleLibrary}>
      <div className="steam-experience-layout">
      <aside className="steam-genre-experience" aria-label="플레이시간순 장르 경험">
        <ol className="steam-genre-words">{genreSummary.filter(group => group.genre !== "미분류").map(group => <li className="steam-genre-word" key={group.genre}><span>{group.genre}</span><small>{formatHours(group.playtimeMinutes)}시간</small></li>)}</ol>
        <p className="steam-experience-statement"><strong>다양한 장르<br />플레이 경험</strong></p>
        <p className="steam-genre-basis">플레이시간순 · 대표 장르 기준</p>
      </aside>
      <div className="steam-game-content">
      <div className="steam-library" id="steam-history-library" ref={library} tabIndex={-1}>
      <div className="steam-library-header"><h3>{expanded ? "전체 게임 이력" : "플레이한 게임"} <span>{expanded ? filtered.length : games.length}개 게임</span></h3>{expanded && <button type="button" className="steam-library-toggle" onClick={() => { toggleLibrary(); document.querySelector<HTMLButtonElement>(".steam-experience-footer .steam-library-toggle")?.focus(); }}>접기</button>}</div>
      {!expanded && <>
        <div className="steam-game-groups">{genreGroups.slice((currentGroupPage - 1) * groupSize, currentGroupPage * groupSize).map(group => <section className="steam-game-group" key={group.genre} aria-label={`${group.genre} 플레이 게임`}>
          <div className="steam-game-group-header"><h4>{group.genre}</h4><span>{group.gameCount}개</span></div>
          <ul>{group.games.slice(0, 3).map((game, index) => <li key={game.appId} style={{ "--row": index } as React.CSSProperties}><a href={`https://store.steampowered.com/app/${game.appId}/`} target="_blank" rel="noopener noreferrer"><GameIcon game={game} /><span>{game.name}</span></a><small>{formatHours(game.playtimeMinutes)}시간</small></li>)}</ul>
          <button type="button" className="steam-group-more" onClick={() => { setGenre(group.genre); setPage(1); setExpanded(true); }}>{group.genre} 모두 보기</button>
        </section>)}</div>
        <div className="steam-group-bottom"><p>각 묶음의 플레이시간 상위 3개 게임</p><nav className="steam-group-pagination" aria-label="장르별 게임 묶음 페이지"><button type="button" disabled={currentGroupPage === 1} onClick={() => setGroupPage(currentGroupPage - 1)}>이전</button><span role="status">{currentGroupPage} / {groupPages}</span><button type="button" disabled={currentGroupPage === groupPages} onClick={() => setGroupPage(currentGroupPage + 1)}>다음</button></nav></div>
      </>}
      {expanded && <div className="steam-filter-controls" ref={filter}>
        <button type="button" className="filter-trigger" ref={filterButton} aria-label={genre ? `장르 필터 · ${genre}` : "장르 필터"} title="장르 필터" aria-expanded={filterOpen} aria-controls="steam-genre-filter" data-filter-active={Boolean(genre)} onClick={() => setFilterOpen(value => !value)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10m-7 6h4" /></svg>
        </button>
        {genre && <button type="button" className="steam-selected-genre" aria-label={`${genre} 필터 해제`} title="필터 해제" onClick={() => { setGenre(""); setPage(1); setFilterOpen(false); filterButton.current?.focus(); }}>
          {genre}<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m5 5 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
        </button>}
        <div id="steam-genre-filter" className="steam-filter-panel" role="group" aria-label="Steam 게임 장르" hidden={!filterOpen}>
          {["", ...genres].map(name => <button key={name} type="button" className="steam-genre-option" aria-pressed={genre === name} onClick={() => { setGenre(name); setPage(1); setFilterOpen(false); filterButton.current?.focus(); }}>
            {name || "전체 장르"}
          </button>)}
        </div>
      </div>}
      {expanded && <ul className="steam-games" aria-label="게임 플레이 이력">{filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE).map(game => <li key={game.appId}>
        <a className="steam-game-title" href={`https://store.steampowered.com/app/${game.appId}/`} target="_blank" rel="noopener noreferrer">
          <GameIcon key={`${game.appId}-${game.iconHash}`} game={game} />
          <span>{game.name}</span>
        </a>
        <div className="steam-time"><span className="steam-time-track" aria-hidden="true"><span style={{ width: `${game.playtimeMinutes / largest * 100}%` }} /></span><span>{formatHours(game.playtimeMinutes)}시간</span></div>
      </li>)}</ul>}
      {expanded && <nav className="steam-pagination" aria-label="게임 플레이 이력 페이지">
        <button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} aria-label="이전 게임 페이지"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m12 5-5 5 5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <span role="status" aria-live="polite" aria-atomic="true">{currentPage} / {pageCount}</span>
        <button type="button" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)} aria-label="다음 게임 페이지"><svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m8 5 5 5-5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </nav>}
      </div>
      </div>
      </div>
      </SteamExperience>
    </> : <><h2 id="play-history-heading">게임 플레이 이력</h2><p className="play-history-empty">등록된 플레이 이력이 없습니다.</p></>}
  </section>;
}
