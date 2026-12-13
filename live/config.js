// 차길영 채널 강의 무대 화면 설정 (2027-01-09 순서·질문은 목차 v4)
// ntfyTopic이 비어 있으면 '로컬 모드'(같은 브라우저 안에서만 동작, 시험용)
window.LIVE_CONFIG = {
  // 실시간 중계: ntfy.sh 주제(받은 글은 12시간 뒤 자동 삭제). 시험은 주소 뒤 ?topic=다른이름 으로
  ntfyTopic: "cyl-live-2b23d3fc9943376d",
  // 1순위 중계(Cloudflare Worker cy-live, 와이파이 한 IP에 몰려도 됨). 비어 있으면 ntfy.sh만 쓴다
  relayUrl: "https://cy-live.kypsn-chat.workers.dev",
  relayPollMs: 2000,
  joinUrl: "https://comjingue.github.io/live/",
  title: "환자였던 의사과학자, 공부가 예배가 될 때",
  when: "2027년 1월 9일(토) 15:20",
  // 각 부 끝 질문(휴대폰으로 답을 받는다). key는 무대 단축키 순서와 같다
  parts: [
    { part: "p1", label: "1부", title: "하나님 없이 산 시간", qs: [
      "하나님을 몰랐을 때, 혹은 멀어졌을 때 내 삶은 어땠나요?",
      "하나님 밖에서 한 공부는 나를 행복하게 했나요?",
      "하나님을 몰랐던 시간이 밑거름이 된 적이 있나요?"] },
    { part: "p2", label: "2부", title: "다시 태어남", qs: [
      "전혀 뜻하지 않았던, 이겨 내기 버거웠던 일이 있었나요?",
      "그 일에 나는 어떻게 반응했나요?",
      "하나님이 주신 응답은 무엇이었고, 나는 어떻게 달라졌나요?"] },
    { part: "p3", label: "3부", title: "하나님과 함께, 한 질문을 붙잡은 의사과학자", qs: [
      "하나님과 함께하는 공부는 어떤 공부일까요?",
      "내가 오래 붙잡고 싶은 질문 하나는 무엇인가요?",
      "오늘 내 책상 위에 하나님은 계신가요?"] },
    { part: "qa", label: "질문", title: "질의응답", qs: [] }
  ],
  pollMs: 4000
};
