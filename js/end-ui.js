// 탐험 결과 화면: 왼쪽에 가장 활약한 용병, 오른쪽에 전리품·피해·회복·막은 피해·소식 탭. 숫자는 battle.js의 credit이 모은다. (모양은 style-end.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TAB = { loot: '전리품', dmg: '피해', heal: '회복', block: '막은 피해', news: '소식' };
  const coinOf = (t) => { const m = /은화 \+(\d+)/.exec(t); return m ? +m[1] : 0; };

  // 왼쪽: 가장 활약한 사람. 피해, 회복, 막은 피해를 더하고 큰 적을 쓰러뜨리면 더 얹는다
  function star(run, lose) {
    const by = run.stats.by || {}, l = Object.keys(by).filter((id) => by[id].pt > 0).sort((a, b) => by[b].pt - by[a].pt), here = (id) => run.party.find((h) => h.uid === id), id = lose ? l[0] : l.find(here);
    return id ? here(id) || run.fallen.find((h) => h.uid === id) || null : null;
  }
  // 전멸하면 정산하면서 장비를 벗기므로, 정산하기 전에 누가 무엇을 들었는지 적어 둔다
  const before = (run) => { const m = star(run, run.end === 'lose'), h = m || run.party[0] || run.fallen[0]; return h ? { h, m: !!m, w: (h.gear && h.gear.w) || null } : null; };
  function man(run, was, lose) {
    if (!was) return '';
    const { m, w } = was, h = was.h.gear && was.h.gear.w ? was.h : Object.assign({}, was.h, { gear: Object.assign({}, was.h.gear, { w }) }), k0 = (run.k0 || {})[w && w.id], grew = w && k0 !== undefined && w.log.kills > k0;
    return `${m ? `<div class="en-mvp ${lose ? 'sad' : ''}">${lose ? '마지막 활약' : 'MVP'}</div>` : ''}<div class="en-man">${YD.forgeUI.stand(h)}</div>
      <${w ? `button type="button" data-gear="${w.id}" data-tab="past"` : 'div'} class="en-name">${w ? YD.art.icon(G.iconOf(w)) : ''}<span><b>${esc(h.name)}</b><small>${w ? `<em class="${G.RARE[w.r].cls}">${esc(G.nameOf(w))}</em>${grew ? `<span class="en-k">처치 ${k0} → ${w.log.kills}</span>` : ''}` : h.role}</small></span></${w ? 'button' : 'div'}>`;
  }
  // 순위
  function board(run, k) {
    const by = run.stats.by || {}, ids = run.party.concat(run.fallen).map((h) => h.uid), l = ids.map((id) => [id, by[id] ? by[id][k] : 0]).sort((a, b) => b[1] - a[1]), top = Math.max(1, l[0] ? l[0][1] : 0);
    if (!l.some((x) => x[1])) return `<p class="en-none">${{ dmg: '싸우지 않았다.', heal: '아무도 치료하지 않았다.', block: '아무도 막지 않았다.' }[k]}</p>`;
    return l.map(([id, n], i) => {
      const dead = run.fallen.find((h) => h.uid === id), h = dead || run.party.find((x) => x.uid === id), w = (by[id] || {}).w;
      return `<div class="en-row ${i || !n ? '' : 'on'} ${dead ? 'dead' : ''}"><i>${i + 1}</i>${YD.art.face(h)}<span class="n">${esc(h.name)}${dead ? '<small>전사</small>' : ''}</span>${w ? YD.art.icon(G.iconOf(w)) : '<img class="icon" alt="">'}<span class="en-bar ${k}"><u style="width:${(n / top) * 100}%"></u></span><b>${n}</b></div>`;
    }).join('');
  }
  function loot(run, coin) {
    const it = (x, t) => `<button type="button" class="en-row it ${G.RARE[x.r].cls}" data-gear="${x.id}">${YD.art.icon(G.iconOf(x))}<span><b>${esc(G.nameOf(x))}</b><small>${t} · ${G.RARE[x.r].name}</small></span></button>`, mat = (p, t, n, cls) => `<div class="en-row mat ${cls || ''}">${YD.art.icon(p)}<span>${t}</span><b>${n}</b></div>`;
    const l = run.kept.map((x) => it(x, '챙겨 온 장비')).concat(run.loot.map((x) => it(x, '얻은 장비'))), M = Object.keys(G.MAT).filter((k) => run.gm[k]).sort((a, b) => (b === 'm_scroll') - (a === 'm_scroll'));
    return `<div class="en-grid">${l.join('')}${coin ? mat('silver', '은화', `+${coin}`) : ''}${M.map((k) => mat(G.MAT[k].ico, G.MAT[k].name, run.gm[k], k === 'm_scroll' ? 'gold' : '')).join('')}</div>${l.length || coin || M.length ? '' : '<p class="en-none">가져온 것이 없다.</p>'}`;
  }
  // 이번 탐험으로 강해진 장비: 한 점에 한 장씩. 짝이 된 것은 둘을 나란히 따로 보인다. 잃어버린 장비는 빼고, 처치 수 같은 기록은 소식에만 둔다
  function risen(lines, home) {
    const l = [];
    lines.filter((x) => x.up).forEach((x) => {
      const it = home.find((o) => o.id === x.id), b = x.tie && home.find((o) => o.id === x.tie); if (!it || (x.tie && !b)) return;
      const same = !x.tie && l.find((o) => o.it === it && !o.b); if (same) same.up.push(x.up); else l.push({ it, b, up: [x.up] });
    });
    return l;
  }
  function pop(l) {
    if (!l.length) return '';
    return `<div class="en-pop" role="dialog" aria-label="강해진 장비">${l.map(({ it, b, up }, i) => {
      const old = up.map((u) => u.old).find(Boolean), why = up.map((u) => u.why).find(Boolean);
      return `<div class="en-up ${G.RARE[it.r].cls}" ${i ? 'hidden' : ''}>${YD.gearUI.burst(it, b)}<div class="en-ut"><p class="en-uh">${b ? (up[0].deep ? '두 장비가 깊은 인연이 되었다' : '두 장비가 짝이 되었다') : '장비가 강해졌다'}</p>
        <h3>${old && !it.nick ? `<s>${esc(old)}</s>` : ''}<b>${esc(G.nameOf(it))}</b>${b ? `<b class="${G.RARE[b.r].cls} two">${esc(G.nameOf(b))}</b>` : ''}</h3>${why ? `<p class="en-uy">${why}</p>` : ''}
        <ul>${up.map((u) => `<li><span>${esc(u.tag)}</span><b>${esc(u.gain)}</b></li>`).join('')}</ul><div class="en-ub">${l.length > 2 && i < l.length - 1 ? '<button type="button" class="en-all" data-up="all">모두 넘기기</button>' : ''}<button type="button" class="main" data-up>확인${l.length > 1 ? ` <small>${i + 1} / ${l.length}</small>` : ''}</button></div></div></div>`;
    }).join('')}</div>`;
  }
  // 결과 화면을 띄운 뒤에 부른다. 창은 이미 덮여 있고, 소리와 초점만 맞춘다
  function show() { const p = document.querySelector('.en-pop'); if (!p) return; p.querySelector('.main').focus({ preventScroll: true }); setTimeout(() => { if (p.isConnected) YD.sound.play('perk'); }, 700); }
  // t: { over, name, text }, lines: 정산 결과, more: 소식 맨 위에 둘 것, report: 줄글을 그리는 함수
  function html(run, was, t, lines, more, report) {
    const lose = run.end === 'lose', money = lines.filter((l) => !l.evo && !l.bad && !l.items && /^(은화 \+|귀중품을 팔았다)/.test(l.text)), coin = money.reduce((n, l) => n + coinOf(l.text), 0);
    const rest = lines.filter((l) => !money.includes(l) && (l.evo || l.bad || !/^(재료: |얻은 장비: |챙겨 온 장비: )/.test(l.text))), long = t.text && t.text.length > 40;
    const tabs = Object.keys(TAB).filter((k) => !(lose && k === 'loot')), first = lose || run.fallen.length ? 'news' : 'loot';
    const foot = { loot: money.map((l) => (/보수 \d+ 포함/.exec(l.text) || [''])[0]).concat(money.length > 1 ? '귀중품 판 값 포함' : []).filter(Boolean).join(' · '), dmg: [run.stats.crits && `치명타 ${run.stats.crits}번`, run.stats.kills && `쓰러뜨린 적 ${run.stats.kills}`].filter(Boolean).join(' · ') };
    const pane = { loot: () => loot(run, coin), dmg: () => board(run, 'dmg'), heal: () => board(run, 'heal'), block: () => board(run, 'block'), news: () => `${long ? `<p>${t.text}</p>` : ''}${more}${report(rest) || (more || long ? '' : '<p class="en-none">별일 없이 돌아왔다.</p>')}` };
    return `<div class="en" data-at="${first}"><div class="en-l">${man(run, was, lose)}</div><div class="en-r"><h2><small class="${lose ? 'bad' : ''}">${t.over}</small>${t.name}</h2>
      <div class="en-tabs" role="tablist">${tabs.map((k) => `<button type="button" role="tab" data-end="${k}" aria-selected="${k === first}">${TAB[k]}${k === 'news' && rest.length ? `<i>${rest.length}</i>` : ''}</button>`).join('')}</div>
      <div class="en-b">${tabs.map((k) => `<div class="en-p" data-p="${k}">${pane[k]()}</div>`).join('')}</div>
      <div class="en-f"><p>${tabs.map((k) => `<span data-p="${k}">${foot[k] || (long ? '' : t.text || '')}</span>`).join('')}</p><button type="button" class="main" data-do="home">마을로</button></div></div></div>`;
  }
  document.addEventListener('click', (e) => {
    const u = e.target.closest('[data-up]');
    if (u) {
      const c = u.closest('.en-up'), n = u.dataset.up ? null : c.nextElementSibling;
      if (n) { c.hidden = true; n.hidden = false; YD.sound.play('perk'); n.querySelector('.main').focus({ preventScroll: true }); } else { c.parentNode.remove(); YD.sound.play('click'); const m = document.querySelector('.en-f .main'); if (m) m.focus({ preventScroll: true }); }
      return;
    }
    const t = e.target.closest('[data-end]'); if (!t) return;
    const box = t.closest('.en'); box.dataset.at = t.dataset.end; YD.sound.play('click');
    box.querySelectorAll('[data-end]').forEach((x) => x.setAttribute('aria-selected', x === t));
  });
  YD.endUI = { html, before, risen, pop, show };
})(window);
