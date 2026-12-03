"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { assetUrl } from "@/lib/portfolio";

type Icon = { appId: number; name: string; iconPath?: string };
type Props = { games: Icon[]; minutes: number; updatedAt: string; expanded: boolean; onToggle: () => void; children: ReactNode };
const hours = (minutes: number) => new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 }).format(minutes / 60);

// A clear center, with four bands of icons around it. Positions are stable on revisits.
const positions = Array.from({ length: 36 }, (_, index) => ({
  x: (index % 6 - 2.5) / 6,
  y: (Math.floor(index / 6) - 2.5) / 6,
})).filter(({ x, y }) => Math.abs(x) > .1 || Math.abs(y) > .2);
const passingPositions = [
  { x: -.3, y: -.38 }, { x: .28, y: -.32 }, { x: -.25, y: -.24 }, { x: .22, y: -.35 },
  { x: .3, y: -.25 }, { x: -.2, y: -.4 }, { x: -.28, y: -.28 }, { x: .3, y: -.22 },
];

export default function SteamExperience({ games, minutes, updatedAt, expanded, onToggle, children }: Props) {
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const libraryPanel = useRef<HTMLDivElement>(null);
  const withIcons = games.filter(game => game.iconPath);
  const icons = positions.slice(0, withIcons.length).map((position, index) => ({ ...position,
    game: withIcons[Math.floor(index * withIcons.length / positions.length)],
  })).filter(item => item.game);
  const passingIcons = passingPositions.slice(0, withIcons.length).map((position, index) => ({ ...position,
    game: withIcons[Math.floor((index + .5) * withIcons.length / passingPositions.length)],
  })).filter(item => item.game);

  useEffect(() => {
    const root = scene.current, canvas = stage.current;
    if (!root || !canvas) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const elements = [...canvas.querySelectorAll<HTMLElement>(".steam-flight-icon:not(.steam-flight-pass)")];
    const passingElements = [...canvas.querySelectorAll<HTMLElement>(".steam-flight-pass")];
    const genrePanel = root.querySelector<HTMLElement>(".steam-genre-experience");
    const genreWords = [...root.querySelectorAll<HTMLElement>(".steam-genre-word")];
    const conclusions = [...root.querySelectorAll<HTMLElement>(".steam-experience-statement,.steam-genre-basis")];
    const totalDuration = 2150 + genreWords.length * 180;
    let frame = 0, visible = false, arrived = false, elapsed = 0, lastTime = 0;
    const draw = (now: number) => {
      frame = 0;
      if (!visible || document.hidden || preference.matches) { lastTime = 0; return; }
      const box = root.getBoundingClientRect();
      // Finish on full viewport entry, then leave with the ordinary document flow.
      // Stop before all staggered icons converge to the same depth and form a grid.
      const entryDistance = window.innerHeight - box.top;
      const entryProgress = Math.max(0, Math.min(1, entryDistance / Math.max(1, window.innerHeight)));
      // The reading sequence starts only once the section has fully entered.
      if (!arrived && box.top <= 2) { arrived = true; lastTime = now; }
      if (arrived && lastTime) elapsed = Math.min(totalDuration, elapsed + Math.max(0, now - lastTime));
      lastTime = now;
      const smooth = (value: number) => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
      const dock = smooth(elapsed / 650);
      const reveal = smooth((elapsed - 650) / 300);
      const split = smooth((elapsed - 1150) / 650);
      const dockY = parseFloat(getComputedStyle(root).getPropertyValue("--steam-dock-y")) || 160;
      root.style.setProperty("--steam-header-offset", `${-(window.innerHeight / 2 - dockY) * dock}px`);
      root.style.setProperty("--steam-header-scale", String(1 - dock * .2));
      root.style.setProperty("--steam-list-opacity", String(reveal));
      root.style.setProperty("--steam-list-offset", `${(1 - reveal) * 16}px`);
      const gameContent = root.querySelector<HTMLElement>(".steam-game-content");
      const distance = libraryPanel.current && gameContent ? (libraryPanel.current.clientWidth - gameContent.clientWidth) / 2 : 0;
      root.style.setProperty("--steam-game-shift", `${window.innerWidth > 900 ? -distance * (1 - split) : 0}px`);
      const layout = root.querySelector<HTMLElement>(".steam-experience-layout");
      const verticalDistance = genrePanel && layout ? genrePanel.offsetHeight + (parseFloat(getComputedStyle(layout).rowGap) || 32) : 0;
      root.style.setProperty("--steam-game-shift-y", `${window.innerWidth <= 900 ? -verticalDistance * (1 - split) : 0}px`);
      if (genrePanel) genrePanel.setAttribute("aria-hidden", String(elapsed < 1500));
      genreWords.forEach((word, index) => {
        const amount = smooth((elapsed - 1800 - index * 180) / 260);
        word.style.opacity = String(amount);
        word.style.transform = `translateY(${(1 - amount) * 12}px)`;
        word.setAttribute("aria-hidden", String(amount < .95));
      });
      conclusions.forEach(statement => {
        const isHeading = statement.classList.contains("steam-experience-statement");
        const start = isHeading ? 1500 : 1800 + genreWords.length * 180;
        const amount = smooth((elapsed - start) / (isHeading ? 300 : 350));
        statement.style.opacity = String(amount);
        statement.setAttribute("aria-hidden", String(amount < .95));
      });
      if (libraryPanel.current) {
        libraryPanel.current.inert = reveal < .95;
        libraryPanel.current.setAttribute("aria-hidden", String(reveal < .95));
      }
      // Enter mid-flight: the nearest icons are already passing the viewport edges.
      const progress = .38 + entryProgress * .24;
      elements.forEach((element, index) => {
        const position = positions[index];
        const depth = Math.max(0, Math.min(1, (progress - (index % 3) * .12) / .76));
        const travel = .72 + depth * .95;
        const scale = .55 + depth * 1.05;
        element.style.transform = `translate(-50%,-50%) translate3d(${position.x * canvas.clientWidth * (travel - 1)}px,${position.y * canvas.clientHeight * (travel - 1)}px,0) scale(${scale})`;
        element.style.opacity = String(.28 * (1 - .7 * dock) * (.45 + Math.min(depth * 2, .55)) * (1 - .4 * Math.max(0, (depth - .78) / .22)));
      });
      // A nearer layer actually crosses the frame, while the distant library stays readable.
      passingElements.forEach((element, index) => {
        const position = passingPositions[index];
        const phase = Math.max(0, Math.min(1, entryProgress * 1.15 + .15 - index * .075));
        const travel = .5 + phase * phase * 4;
        element.style.transform = `translate(-50%,-50%) translate3d(${position.x * canvas.clientWidth * travel}px,${position.y * canvas.clientHeight * travel}px,0) scale(${.9 + phase * phase * 1.6})`;
        element.style.opacity = String(entryProgress >= 1 ? 0 : .36 * Math.min(1, phase * 8, (1 - phase) * 4));
      });
      if (arrived && elapsed < totalDuration) schedule();
    };
    const schedule = () => { if (!frame && visible && !document.hidden && !preference.matches) frame = requestAnimationFrame(draw); };
    const resetPresentation = () => {
      root.style.setProperty("--steam-header-offset", "0px");
      root.style.setProperty("--steam-header-scale", "1");
      root.style.setProperty("--steam-list-opacity", "0");
      root.style.setProperty("--steam-list-offset", "16px");
      genreWords.forEach(word => { word.style.opacity = "0"; word.style.transform = "translateY(12px)"; word.setAttribute("aria-hidden", "true"); });
      if (genrePanel) genrePanel.setAttribute("aria-hidden", "true");
      conclusions.forEach(statement => { statement.style.opacity = "0"; statement.setAttribute("aria-hidden", "true"); });
      if (libraryPanel.current) { libraryPanel.current.inert = true; libraryPanel.current.setAttribute("aria-hidden", "true"); }
    };
    const syncPreference = () => {
      root.dataset.animated = String(!preference.matches);
      if (preference.matches) {
        elements.forEach(element => { element.style.removeProperty("transform"); element.style.removeProperty("opacity"); });
        ["--steam-header-offset", "--steam-header-scale", "--steam-list-opacity", "--steam-list-offset", "--steam-game-shift", "--steam-game-shift-y"].forEach(name => root.style.removeProperty(name));
        genreWords.forEach(word => { word.style.removeProperty("opacity"); word.style.removeProperty("transform"); word.removeAttribute("aria-hidden"); });
        genrePanel?.removeAttribute("aria-hidden");
        conclusions.forEach(statement => { statement.style.removeProperty("opacity"); statement.removeAttribute("aria-hidden"); });
        if (libraryPanel.current) { libraryPanel.current.inert = false; libraryPanel.current.removeAttribute("aria-hidden"); }
      } else {
        resetPresentation();
        schedule();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) lastTime = 0;
      if (!visible && root.getBoundingClientRect().top >= window.innerHeight) {
        arrived = false; elapsed = 0;
        if (!preference.matches) resetPresentation();
      }
      if (!visible && root.getBoundingClientRect().bottom < 0) { arrived = true; elapsed = totalDuration; }
      if (visible) schedule();
    }, { rootMargin: "100px" });
    observer.observe(root);
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(canvas);
    syncPreference();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const resume = () => { lastTime = 0; schedule(); };
    const finishInteraction = () => { if (arrived) { elapsed = totalDuration; schedule(); } };
    document.addEventListener("visibilitychange", resume);
    libraryPanel.current?.addEventListener("click", finishInteraction);
    preference.addEventListener("change", syncPreference);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); resizeObserver.disconnect();
      window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", resume); preference.removeEventListener("change", syncPreference);
      libraryPanel.current?.removeEventListener("click", finishInteraction);
    };
  }, []);

  return <div className="steam-experience" ref={scene}>
    <div className="steam-experience-stage" ref={stage}>
      <div className="steam-flight" aria-hidden="true">
        {icons.map(({ game, x, y }) => <div key={game.appId} className="steam-flight-icon" style={{
          left: `${50 + x * 100}%`, top: `${50 + y * 100}%`,
        } as React.CSSProperties}>
          <img src={assetUrl(game.iconPath!)} alt="" width="64" height="64" loading="lazy" decoding="async" onError={event => { event.currentTarget.parentElement!.style.visibility = "hidden"; }} />
        </div>)}
        {passingIcons.map(({ game }, index) => <div key={`passing-${index}`} className="steam-flight-icon steam-flight-pass">
          <img src={assetUrl(game.iconPath!)} alt="" width="48" height="48" loading="lazy" decoding="async" onError={event => { event.currentTarget.parentElement!.style.visibility = "hidden"; }} />
        </div>)}
      </div>
      <div className="steam-experience-center">
        <h2 id="play-history-heading">총 플레이시간</h2>
        <p className="steam-experience-hours"><strong>{hours(minutes)}</strong><span>시간</span></p>
      </div>
      <div className="steam-experience-library" ref={libraryPanel}>{children}</div>
      <div className="steam-experience-footer">
        <p className="steam-experience-source"><span>Steam 라이브러리 기준</span>{updatedAt && <><span className="steam-footer-separator" aria-hidden="true">/</span><span>갱신 <time dateTime={updatedAt}>{new Date(updatedAt).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}</time></span></>}</p>
        <button type="button" className="steam-library-toggle" aria-label={expanded ? "전체 이력 접기" : "전체 이력 보기"} aria-expanded={expanded} aria-controls="steam-history-library" onClick={onToggle}>{expanded ? "전체 이력 접기" : "전체 이력 보기"}<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>
    </div>
  </div>;
}
