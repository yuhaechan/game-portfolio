const historyGroups = [
  {
    title: "실무 경험",
    entries: [
      { title: "(주)나디아소프트", period: "2024.03.01 – 2024.11.29", detail: "개발 · 계약/프리랜서", description: "UI/UX 담당 및 외주 업무" },
      { title: "넥스트플레이(주)", period: "2023.08.01 – 2024.02.28", detail: "개발 · 계약/프리랜서", description: "UI/UX 담당 및 외주 업무" },
      { title: "(주)로이츠", period: "2023.01.02 – 2023.07.31", detail: "서버실 · 계약/프리랜서", description: "서버 상태 점검·백업·재시작" },
    ],
  },
  {
    title: "프로젝트 경험",
    entries: [
      { title: "For.EST", period: "2026.04.15 – 진행 중", detail: "UI/UX", description: "PowerPoint" },
      { title: "아트라스 오더 : 소트 히어로", period: "2026.05.07 – 2026.07.17", detail: "시스템 기획·QA", description: "Excel · Unity · PowerPoint" },
      { title: "용사는 오늘도 빙글빙글", period: "2026.02.05 – 2026.04.13", detail: "개발·시스템 기획", description: "메이플스토리 월드(MSW)" },
      { title: "DASTARDLY HERO", period: "2026.01.19 – 2026.01.23", detail: "개발", description: "메이플스토리 월드(MSW)" },
    ],
  },
  {
    title: "교육·수료",
    entries: [
      { title: "생성형 AI를 활용한 게임 기획자 부트캠프", period: "2026.08.03", detail: "경일아카데미" },
      { title: "AI 기반 게임 리뷰데이터 분석 어플리케이션 개발", period: "2026.05.19", detail: "경일아카데미" },
      { title: "풀스택 자바 웹 개발자 (풀스택)", period: "2022.11.25", detail: "이젠아카데미 DX교육센터" },
      { title: "OSMU 콘텐츠 기획자 양성과정", period: "2019.06.12", detail: "중부여성발전센터" },
    ],
  },
];

export default function ResumeHistory() {
  return <div className="resume-history">
    {historyGroups.map(group => <section className="resume-history-group" key={group.title} aria-label={group.title}>
      <h2>{group.title}</h2>
      <ul>
        {group.entries.map(entry => <li key={entry.title}>
          <h3>{entry.title}</h3>
          <p className="resume-period">{entry.period}</p>
          <p className="resume-role">{entry.detail}</p>
          {"description" in entry && <p className="resume-detail">{entry.description}</p>}
        </li>)}
      </ul>
    </section>)}
  </div>;
}
