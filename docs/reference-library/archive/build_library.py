"""Append researched items and create a portable, self-contained reference archive."""
import csv
import hashlib
import json
import re
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKSPACE = ROOT.parent.parent
PORTABLE = ROOT.parent / '웹디자인_레퍼런스_자료집'
DATE = '2026-11-28'
sources = {s['id']: s for s in json.loads((ROOT / 'archive/sources.json').read_text(encoding='utf-8'))}
saved = json.loads((ROOT / 'references.json').read_text(encoding='utf-8-sig'))
if any(r['id'] > 45 for r in saved):
    raise SystemExit('Newer references exist. Extend this builder before regenerating; nothing was written.')
original = [r for r in saved if r['id'] <= 33]
assert len(original) == 33
backup = ROOT / 'archive/references-before.json'
if not backup.exists():
    backup.write_text(json.dumps(saved, ensure_ascii=False, indent=2), encoding='utf-8')

# Editorial descriptions below are application proposals, not claims of measured UX results.
details = [
 (34,'Double Image · 표지 안의 재등장',0,'같은 이미지가 다른 경계로 다시 드러남',
  '정지된 표지 위에 짧은 반응을 더하고 싶을 때. 표지의 작은 영역만 드러내는 방식으로 응용해 클릭할 수 있는 대상임을 알린다.',
  '원본의 색 반전·글리치까지 적용하면 문서가 깨진 것으로 보일 수 있다. 이미지 영역 안의 단순한 경계 변화만 비교한다.', ['작품목록'],['호버'],['middle']),
 (35,'Grid Item Hover · 이미지와 문구의 반응',1,'가리킨 항목 안에서 이미지와 정보가 변함',
  '게임명·포트폴리오 제목은 고정하고 이미지나 보조 정보만 반응시키는 후보. 카드 전체를 움직이지 않아 이웃 작업과 정렬을 유지하기 좋다.',
  '원본의 흐림·색상·잘린 글자는 표현 실험이다. 실제 문서 제목과 설명을 가리거나 변형하는 방식은 피하는 편이 좋다.', ['작품목록'],['호버'],['middle']),
 (36,'Image Stack Entrance · 모여드는 이미지',0,'이미지 묶음이 모이며 첫 장면을 만듦',
  '상단 소개에 문서 표지들이 잠깐 모였다가 안정된 화면이 되는 시작 연출의 비교용. 여러 작업이 있다는 인상을 한 장면으로 만든다.',
  '매번 긴 인트로를 기다리게 하면 작업 탐색이 늦어진다. 현재 갤러리의 최종 배치를 바꾸는 제안은 아니며 시작 장면만 참고한다.', ['소개'],['화면진입'],['middle']),
 (37,'Typography Motion · 줄 안에서 드러나는 글자',0,'소개 화면 전환과 글자의 순차 등장',
  '소개 제목이나 짧은 한 줄에 움직임을 더하는 후보. 글자를 뒤틀기보다 줄의 경계 안에서 들어오고 곧바로 읽히는 방식으로 응용한다.',
  '영문 한 글자 간격을 한글에 그대로 옮기면 길고 산만해질 수 있다. 줄 또는 어절 단위의 짧은 연출을 먼저 비교한다.', ['소개','정보·탐색'],['클릭전환'],['start','middle']),
 (38,'Repeating Image · 잔상이 이어지는 전환',1,'선택한 이미지가 반복되며 큰 화면으로 연결',
  '클릭한 표지가 여러 겹의 잔상을 남기며 상세 화면으로 이어지는 과감한 비교안. 선택한 작업을 따라 들어간다는 느낌을 살핀다.',
  '12개 후보 중 강도가 높은 편이다. 긴 반복·큰 이동은 문서 열기를 지연시킬 수 있어 적용 시 짧게 줄이고 감소 모션 대안이 필요하다.', ['상세전환'],['클릭전환'],['start','middle']),
 (39,'Scroll Layout · 배열이 변하는 갤러리',0,'스크롤에 따라 이미지 배열과 크기 변화',
  '기획서에서 프로젝트로 넘어가는 연결을 비교할 때 참고. 최종 표지 위치는 유지하고 이미지 내부의 작은 크기 변화로 줄여 적용할 수 있다.',
  '원본의 긴 고정 구간과 레이아웃 교체를 그대로 쓰면 현재의 자연스러운 스크롤·동등한 작업 비중과 충돌할 수 있다.', ['작품목록','플레이이력'],['스크롤'],['middle']),
 (40,'Stefan Vitasović · 소개와 작품의 통일된 동작',0,'타이포그래피와 작업 화면을 잇는 실제 사례',
  '소개·메뉴·작품 목록의 움직임을 같은 성격으로 묶는 방식 참고. 개별 효과보다 사이트 전체에서 동작이 연결되는 느낌을 비교하기 좋다.',
  '개발자 포트폴리오의 시각 실험 자체가 작품이다. 게임 기획서 사이트에는 움직임의 통일감만 가져오고 표지와 제목을 우선 읽히게 한다.', ['소개','작품목록','상세전환'],['화면진입','클릭전환'],['start','middle']),
 (41,'Thibault Guignand · 장면 경계가 열리는 전환',3,'이미지와 화면 경계로 이어지는 실제 포트폴리오',
  '소개와 작업 장면 사이를 마스크로 연결하는 방식을 비교. 배경의 표현과 읽는 정보의 자리를 구분하는 아이디어를 참고한다.',
  '원본의 물결·텍스트 혼합·전면 장면을 전부 쓰면 문서 목록을 찾기 어려워질 수 있다. 짧은 전환 하나로 범위를 줄이는 안이다.', ['소개','상세전환'],['클릭전환'],['start','middle']),
 (42,'Brandon Yasin · 인쇄물 같은 정돈감과 움직임',1,'절제된 화면 안에서 움직이는 메뉴와 정보',
  '큰 이미지와 작은 정보의 정렬을 유지하며 메뉴나 제목에만 움직임을 주는 실제 사례. 모든 섹션을 크게 움직일 필요가 없는 비교안이다.',
  '원본의 가로 탐색·시계·로더를 모두 가져오는 제안은 아니다. 현재 세로 흐름을 유지하며 짧은 반응을 고르는 데 사용한다.', ['소개','정보·탐색','작품목록'],['화면진입','클릭전환'],['start','middle']),
 (43,'Design Embraced · 작업에서 작업으로 이어짐',2,'작품 장면과 다음 장면의 연속성',
  '작품 목록→상세→다른 작업으로 넘어갈 때 시각적 연결을 살피는 비교안. 실제 원본을 보며 전환의 길이와 탐색 속도를 판단한다.',
  '한 작업씩 크게 보여주는 원본 구성은 모든 문서를 동등하게 한눈에 보여주려는 현재 목적과 다르다. 연결 방식만 선별하고 원본 기사의 2024년 시연임을 구분한다.', ['작품목록','상세전환'],['스크롤','클릭전환'],['start','middle']),
 (44,'Brittany Chiang · 읽는 위치가 안정적인 탐색',None,'정돈된 정보와 섹션 이동을 중심으로 한 사례',
  '강한 연출과 비교할 절제된 기준점. 소개·경력·프로젝트를 읽는 순서와 현재 위치를 유지하며 이동하는 방식을 살핀다.',
  '현재 오픈 갤러리를 이 원본의 좌우 분할 구성으로 바꾸자는 제안은 아니다. 움직임이 적어도 탐색 반응을 줄 수 있는 비교용이다.', ['작품목록','정보·탐색'],['스크롤'],['start','middle']),
 (45,'Dennis Snellenberg · 소개에서 작업 탐색으로',None,'큰 소개와 명확한 작업 목록으로 이어지는 사례',
  '홈에서 Work로 들어가는 화면 연결과 목록의 조작 위치를 참고. 사용자가 무엇을 눌렀고 어디로 갔는지 알 수 있는 움직임을 비교한다.',
  '원본의 인사말 로더와 반복되는 이름을 전부 가져오면 작품보다 소개가 길어질 수 있다. 필요한 짧은 반응만 선별하는 자료다.', ['소개','작품목록','정보·탐색'],['클릭전환'],['start','middle']),
]

additions = []
new_meta = {}
for id, name, video_index, kind, take, limit, sections, motions, phases in details:
    s = sources[id]
    link = s.get('url') or next(a['url'] for a in s['links'] if a['label'] in ('Demo','Visit'))
    link = link.replace('http:', 'https:')
    flow = [{'title': '관찰한 시작 화면' if phase == 'start' else '직접 확인한 일부 장면', 'image': f'{id}-{phase}.jpg'} for phase in phases]
    video = s['videos'][video_index] if video_index is not None else None
    r = dict(id=id,name=name,url=link,image=f'{id}-middle.jpg',kind=kind,
             tags=['추가 자료','작품·소개 연출','표지·이미지'] + (['스크롤 연출'] if '스크롤' in motions else []),
             take=take,limit=limit,flow=flow,
             note='원본 일부 화면을 직접 관찰한 자료입니다. 움직임의 세부 흐름은 제작자 시연 또는 원본 링크에서 비교합니다. 응용 제안은 현재 홈페이지에 대한 해석이며 실제 적용 결과가 아닙니다.')
    if s.get('article'): r['article']=s['article']
    if video: r['video']=video
    if id in (44,45): r['note']='원본 사이트의 소개·작업 영역과 이동을 직접 확인했습니다. 제작자 영상은 수록하지 않았습니다. 저장된 캡처는 일부 화면이며 동작 전체를 대체하지 않습니다.'
    if id==42: r['image']='42-start.jpg'
    additions.append(r)
    new_meta[id]=dict(sections=sections,motions=motions,sourceType='실제 포트폴리오' if id>=40 else '제작자 데모')

refs = original + additions
assert len(refs)==45 and len({r['id'] for r in refs})==45 and refs[:33]==original
for r in refs:
    for filename in [r['image'], *[f['image'] for f in r.get('flow',[])]]:
        assert Path(filename).name == filename, filename
        assert (ROOT/'images'/filename).is_file(), filename

def classify(r):
    id=r['id']
    if id in new_meta: return new_meta[id]
    if id<=20:
        return dict(sections=['플레이이력'] + (['작품목록'] if id in (2,8,10,18,19,20) else []),motions=['정적배치'],sourceType='서비스 화면')
    mapping={
      21:(['플레이이력','소개'],['스크롤']),22:(['소개','작품목록'],['스크롤']),
      23:(['플레이이력','작품목록'],['스크롤']),24:(['플레이이력','소개'],['스크롤']),
      25:(['플레이이력','작품목록'],['스크롤']),26:(['플레이이력','작품목록'],['스크롤']),27:(['플레이이력','작품목록'],['스크롤']),
      28:(['소개','작품목록','상세전환'],['화면진입','클릭전환']),29:(['작품목록'],['화면진입','스크롤']),
      30:(['작품목록'],['호버']),31:(['작품목록','상세전환'],['호버']),32:(['소개'],['스크롤']),33:(['작품목록'],['스크롤'])}
    sections,motions=mapping[id]
    return dict(sections=sections,motions=motions,sourceType='실제 포트폴리오' if id==28 else '제작자 데모')

catalog=[dict(r,**classify(r),reviewedAt='2026-11-27' if r['id']<=27 else DATE) for r in refs]
base_path=ROOT/'references.json'
base_path.write_text(json.dumps(refs,ensure_ascii=False,indent=2),encoding='utf-8')
(ROOT/'catalog.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=2),encoding='utf-8')
old_html=(ROOT/'index.html').read_text(encoding='utf-8-sig')
prefix=old_html.split('<main class="wrap">',1)[0]
prefix=re.sub(r'<style(?: id="library-style")?>\s*\.library-links.*?</style>','',prefix,flags=re.S)
prefix=re.sub(r'<title>.*?</title>','<title>웹디자인 레퍼런스 자료집 · 45</title>',prefix)
dialog=re.search(r'<dialog id="viewer".*?</dialog>',old_html,re.S)[0]
dialog=dialog.replace('aria-label="스크롤 연출 자료"','aria-label="제작자 연출 자료"')
extra_style='''<style id="library-style">
.library-links,.backup-tools{display:flex;align-items:center;flex-wrap:wrap;gap:10px}.library-links{margin:20px 0}.search-tools{display:grid;grid-template-columns:minmax(180px,1.6fr) repeat(2,minmax(140px,1fr)) auto;gap:12px;margin:20px 0}.search-tools label{display:grid;gap:6px;min-width:0;font-size:13px}.search-tools input,.search-tools select{min-width:0;width:100%;height:44px;border:1px solid var(--rule);border-radius:8px;background:var(--card);color:var(--ink);padding:8px 12px}.search-tools>button{align-self:end}.classification{font-size:12px;color:var(--accent);margin:5px 0 10px}.backup-tools{margin:16px 0}.backup-tools p{margin:0;font-size:12px;color:var(--muted)}.backup-tools input{max-width:240px;font-size:12px}.backup-tools label{font-size:13px}.toolbar{position:relative;top:auto}.results{flex-wrap:wrap}#save-status{font-size:13px;color:var(--muted);min-height:1.6em}
@media(max-width:800px){.search-tools{grid-template-columns:repeat(2,minmax(0,1fr))}.search-tools label:first-child{grid-column:1/-1}}
</style>'''
filters=['전체','추가 자료','작품·소개 연출','스크롤 연출','표지·이미지','큰 숫자·기록','화면·챕터','여백·분할','선택']
labels={'전체':'전체 45','추가 자료':'이번 추가 12','작품·소개 연출':'소개·작품 연출','선택':'선택한 것'}
buttons=''.join(f'<button type="button" data-filter="{f}" aria-pressed="false">{labels.get(f,f)}</button>' for f in filters)
def options(values): return '<option value="전체">전체</option>'+''.join(f'<option>{v}</option>' for v in values)
main=f'''<main class="wrap"><header><h1>웹디자인 레퍼런스 자료집</h1>
<p>기존 1–33번에 새 자료 <strong>34–45번 12개</strong>를 추가했습니다. 원본의 동작과 현재 페이지에 응용할 제안을 구분해 보관했습니다. 이미지·메모는 오프라인으로 볼 수 있고, 원본 영상·사이트는 인터넷 연결이 필요합니다.</p>
<div class="library-links"><a href="자료집_목록.md">전체 목록 문서</a><a href="references.csv">엑셀용 CSV</a><a href="README.md">보관·사용 안내</a></div>
<div class="terms"><span><strong>마스크</strong> 틀 안에서 내용 드러내기</span><span><strong>스태거</strong> 항목을 짧은 간격으로 등장시키기</span><span><strong>호버</strong> 마우스를 올렸을 때의 반응</span><span><strong>연결 전환</strong> 표지에서 상세 화면으로 이어지기</span></div></header>
<div class="toolbar"><div class="filters" aria-label="자료 묶음">{buttons}</div><p id="selection" class="selection" role="status"></p></div>
<div class="search-tools"><label>레퍼런스 검색<input id="reference-search" type="search" placeholder="번호·이름·효과·적용 메모"></label><label>쓸 영역<select id="section-filter">{options(['소개','작품목록','상세전환','플레이이력','정보·탐색'])}</select></label><label>동작<select id="motion-filter">{options(['정적배치','화면진입','스크롤','호버','클릭전환'])}</select></label><button id="reset-filters" class="action" type="button">조건 초기화</button></div>
<div class="backup-tools"><button id="export-picks" class="action" type="button">내 선택 저장</button><label>선택 불러오기 <input id="import-picks" type="file" accept=".json,application/json"></label><p>선택은 이 브라우저에 저장됩니다. 파일로 보관하면 다른 브라우저에서도 이어 볼 수 있습니다.</p></div><p id="save-status" role="status"></p>
<div class="results"><span id="result-count"></span><span>고정 번호 01–45 · 기존 번호·출처 유지</span></div><section class="grid" id="grid" aria-label="레퍼런스 목록"></section>
<footer class="bottom">자료집 갱신 {DATE}. 1–27번은 11월27일, 28–45번은 11월28일에 확인한 자료입니다. 새 사진·영상은 제작자의 작업이며 사용자 포트폴리오가 아닙니다. 분류와 응용 제안은 편집한 해석입니다. 원본 사이트의 전체 기능·모바일 성능을 검증한 자료는 아닙니다. 홈페이지 구현·GitHub 게시 변경 없음.</footer></main>'''
js=(ROOT/'archive/library.js').read_text(encoding='utf-8')
html=prefix+extra_style+main+dialog+'<script id="reference-data" type="application/json">'+json.dumps(catalog,ensure_ascii=False,indent=2)+'</script><script>\n'+js+'\n</script></html>'
(ROOT/'index.html').write_text(html,encoding='utf-8')

readme='''# 웹디자인 레퍼런스 자료집

자료집 기준일: 2026-11-28. 총45개. 기존1–33번을 유지하고34–45번을 추가했습니다.

## 다시 여는 방법
1. ZIP을 풀고 폴더 안의 index.html을 더블클릭합니다. 로컬 서버나 Codex 실행 없이 목록·이미지·검색·필터를 사용할 수 있습니다.
2. 원본 영상·사이트는 인터넷 연결이 필요합니다. 외부 주소가 바뀌거나 없어져도 저장한 캡처·설명·출처 목록은 남습니다. 영상 자체를 다운로드해 보관한 자료집은 아닙니다.
3. images 폴더를 index.html과 함께 보관하세요. Google Drive 등에는 ZIP 전체를 보관하면 편합니다. 이번 작업에서 외부 서비스에 업로드하지 않았습니다.

## 파일 구성
- index.html: 사진·영상 링크·필터를 보는 화면. 카드를 누르면 원본 시연과 캡처를 비교합니다.
- 자료집_목록.md:45개 전체 설명과 출처를 읽는 문서.
- references.csv:엑셀에서 검색·분류하는 목록(UTF-8 BOM).
- references.json:원래 항목과 고정번호. catalog.json:영역·동작·확인일 분류를 포함한 목록.
- images/:직접 관찰해 보관한 화면.
- manifest.json:포함 파일 목록과 SHA-256. ZIP 손상 검사는 별도로 수행했습니다.

## 선택과 재사용
‘마음에 듦’은 브라우저의 기존 portfolio-reference-picks-v1 저장 키를 사용합니다. 브라우저·파일 위치가 달라지면 같은 선택을 자동 공유하지 않습니다. ‘내 선택 저장’으로 reference-picks.json을 보관하고 ‘선택 불러오기’로 복원하세요. 불러오기는 기존 선택에 합칩니다.

자료 번호는 고정입니다. 다음 요청은 ‘자료집28번의 표지 등장과37번의 소개 문구를 비교해줘’처럼 번호로 시작할 수 있습니다. 분류·응용 제안은 편집한 해석이고, 원본 동작의 전체 검증이나 현재 홈페이지의 적용 결과가 아닙니다.

## 앞으로 추가할 때
새 번호부터 원본 링크·제작자 설명·동작이 보이는 화면·응용할 부분·주의할 점·확인일을 붙입니다. 기존 번호는 재사용하지 않습니다. 모든 애니메이션을 추천하는 목록이 아니라, 절제된 방식과 과감한 방식을 비교하는 라이브러리입니다.

저작자와 원본 출처는 각 항목에 연결했습니다. 외부 시연과 이미지는 개인 참고·비교 자료로 모았으며 홈페이지 제작물로 표시하지 않습니다.

## 검증 범위
45개 데이터와 저장 화면76개, 기존33개 보존, CSV·Markdown·HTML 포함 데이터 일치, ZIP CRC와 포함 파일 해시를 확인했습니다. HTTP 로컬 보드에서 번호 검색, 영역+동작 조합 필터, 조건 초기화, 신규10개 원본 시연 영상의 재생 진행을 확인했습니다.

도구의 URL 정책으로 file:// 직접 열기는 확인하지 못했습니다. 파일은 외부 라이브러리·서버 요청 없이 목록을 그리는 구성입니다. 선택 파일 다운로드 확인 중 브라우저 도구 응답이 중단되어 저장·불러오기 기능의 자동 검증은 미완료입니다. 원본 사이트의 전체 기능·실제 기기 성능은 검증 범위가 아닙니다.
'''
guide=['# 웹디자인 레퍼런스 자료집 — 45개',f'\n갱신 {DATE}. 고정 번호를 기준으로 다시 찾는 개인 참고 자료입니다. 영상은 외부 연결, 캡처와 설명은 로컬 보관입니다.','\n## 영역별 찾아보기']
for section_name in ['소개','작품목록','상세전환','플레이이력','정보·탐색']:
    ids=[f"{r['id']:02}" for r in catalog if section_name in r['sections']]
    guide.append(f"- {section_name}: {', '.join(ids)}")
guide+=['\n## 빠른 비교 방향','- 정돈된 표지·짧은 반응:28,30,34,35,37,44.','- 과감한 시작·상세 전환:24,36,38,40,41,43.','- 읽기 흐름·탐색 연결:22,33,39,42,44,45.','\n분류는 편집한 응용 제안입니다. 원본 레이아웃을 그대로 적용하자는 뜻이 아닙니다.','\n## 전체 목록','|번호|이름|쓸 영역|동작|출처|','|---|---|---|---|---|']
for r in catalog:
    guide.append(f"|{r['id']:02}|{r['name']}|{' · '.join(r['sections'])}|{' · '.join(r['motions'])}|[원본]({r['url']})|")
guide.append('\n## 항목별 적용 메모')
for r in catalog:
    guide += [f"\n### {r['id']:02} · {r['name']}",f"- 볼 부분: {r['kind']}",f"- 응용 제안: {r['take']}",f"- 주의할 점: {r['limit']}",f"- 확인 범위: {r['note']}",f"- 자료 확인일: {r['reviewedAt']} / 유형: {r['sourceType']}",f"- [원본 사이트·데모]({r['url']})"]
    if r.get('article'): guide.append(f"- [제작자 설명]({r['article']})")
    if r.get('video'): guide.append(f"- [제작자 시연 영상]({r['video']})")
    guide.append(f"- 저장 화면: [보기](images/{r['image']})")
guide='\n'.join(guide)+'\n'
(ROOT/'README.md').write_text(readme,encoding='utf-8')
(ROOT/'자료집_목록.md').write_text(guide,encoding='utf-8')
with (ROOT/'references.csv').open('w',newline='',encoding='utf-8-sig') as f:
    writer=csv.writer(f)
    writer.writerow(['번호','이름','유형','쓸 영역','동작','볼 부분','응용 제안','주의할 점','확인 범위','확인일','원본','제작자 설명','영상','저장 이미지'])
    for r in catalog:
        writer.writerow([r['id'],r['name'],r['sourceType'],' / '.join(r['sections']),' / '.join(r['motions']),r['kind'],r['take'],r['limit'],r['note'],r['reviewedAt'],r['url'],r.get('article',''),r.get('video',''),'images/'+r['image']])

PORTABLE.mkdir(parents=True,exist_ok=True)
(PORTABLE/'images').mkdir(exist_ok=True)
files=['index.html','README.md','자료집_목록.md','references.csv','references.json','catalog.json']
images=sorted({file for r in refs for file in [r['image'],*[f['image'] for f in r.get('flow',[])]]})
for file in files: shutil.copy2(ROOT/file,PORTABLE/file)
for file in images: shutil.copy2(ROOT/'images'/file,PORTABLE/'images'/file)
paths=[PORTABLE/f for f in files]+[PORTABLE/'images'/f for f in images]
manifest={'date':DATE,'references':45,'images':len(images),'externalVideosOnly':True,'files':[{'path':p.relative_to(PORTABLE).as_posix(),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in paths]}
(PORTABLE/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
zip_path=ROOT.parent/f'웹디자인_레퍼런스_자료집_{DATE}.zip'
with zipfile.ZipFile(zip_path,'w',zipfile.ZIP_DEFLATED) as z:
    for p in paths+[PORTABLE/'manifest.json']: z.write(p,p.relative_to(PORTABLE.parent))
with zipfile.ZipFile(zip_path) as z: assert z.testzip() is None
doc=WORKSPACE/'docs/웹디자인_레퍼런스_자료집.md'
doc.write_text(guide.replace('(images/','(../output/play-history-references/images/'),encoding='utf-8')
print(f'Built {len(refs)} references, {len(images)} images, portable HTML/CSV/Markdown/JSON and verified ZIP ({zip_path.stat().st_size} bytes).')
