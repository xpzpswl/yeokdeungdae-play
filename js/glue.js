// 줄바꿈 규격: 떨어지면 어색한 낱말을 붙여 둔다. 문구를 하나하나 고치지 않아도 어느 화면에서나 같은 규칙으로 줄이 바뀐다
//   「방어 +15%」「회복 6~9」「3 / 5」는 한 덩어리, 가운뎃점은 앞말에 붙고, 「할 수」의 「수」나 문장 끝의 짧은 말은 혼자 남지 않는다
(function (root) {
  const YD = (root.YD = root.YD || {}), N = '\u00a0', J = '\u2060'; // N: 떨어지지 않는 빈칸, J: 자리를 차지하지 않는 이음새
  const RULE = [
    [/(\S) (?=[+−]\d)/g, '$1' + N],
    [/ (?=·(?: |$))/g, N],
    [/([%)」\d])(?=[가-힣])/g, '$1' + J], [/([가-힣)」])·(?=\S)/g, '$1' + J + '·'],
    [/(\d) \/ (?=\d)/g, '$1' + N + '/' + N],
    [/(^|\s)([한두세네이그저안못더다또제내온]) (?=[가-힣])/g, '$1$2' + N], // 「더 가려면」의 「더」가 줄 끝에 홀로 남지 않게
    [/([가-힣]) (?=\d+(?:~\d+)?(?:%|번|점|명|개|턴|쪽|$|[ ,.·)]))/g, '$1' + N],
    [/(\S) (?=(?:수|것|때|뿐|채|줄)(?:은|는|이|가|을|를|도|만|에|로|의|이다)?(?:[ .,!?·」)]|$))/g, '$1' + N],
  ];
  function glue(t) {
    if (!/[가-힣]/.test(t)) return t;
    RULE.forEach(([q, to]) => { t = t.replace(q, to); });
    t = t.replace(/「([^」]{2,9})」/g, (m) => m.replace(/ /g, N));
    return t.trim().length > 12 ? t.replace(/(\S) (\S{1,2}[.!?…”]*)(\s*)$/, '$1' + N + '$2$3') : t;
  }
  const one = (n) => { const p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.nodeName)) return; const t = glue(n.data); if (t !== n.data) n.data = t; };
  function all(e) { if (e.nodeType === 3) return one(e); if (e.nodeType !== 1 && e.nodeType !== 11) return; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) one(w.currentNode); }
  // 화면에 그려지기 전에 불리므로 줄이 바뀌는 모습은 보이지 않는다
  function watch(e) { all(e); new MutationObserver((l) => l.forEach((m) => (m.type === 'characterData' ? one(m.target) : m.addedNodes.forEach(all)))).observe(e, { childList: true, subtree: true, characterData: true }); }
  YD.glue = { glue, all, watch };
  if (document.body) watch(document.body); else document.addEventListener('DOMContentLoaded', () => watch(document.body));
})(window);
