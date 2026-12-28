// 전투와 탐험 화면의 장비 카드. 기술 단추는 그 기술을 주는 장비 안에 놓인다. (모양은 style-arms.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SLOTS = ['w', 'a', 'c'];
  const of = (h, s) => (h.gear && h.gear[s]) || null;
  const own = (it) => (it.x && G.NAMED[it.x]) || null;
  // 기술을 준 장비별로 나눈다. 무기와 방어구가 같은 기술을 주면 무기 쪽에 둔다 (gear.js의 sync와 같은 순서)
  function split(h, ids) {
    const it = of(h, 'w'), w = it ? G.skillsOf(it) : G.WORN[h.key].slice(0, 2);
    const raw = h.skills || ids; // 탈을 쓰면 기술 이름이 바뀌므로 원래 기술로 따진다
    return { w: ids.filter((k, i) => w.includes(raw[i])), a: ids.filter((k, i) => !w.includes(raw[i])) };
  }
  const tone = (it) => (it ? `${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''} ${it.broken ? 'broken' : ''}` : 'worn');
  const pic = (h, s) => {
    const it = of(h, s), old = s === 'c' ? '' : G.wornIcon(h.key, s);
    return `<span class="g-i ${tone(it)}">${it ? YD.art.icon(G.iconOf(it)) : old ? YD.art.icon(old) : `<i>${G.SLOT[s][0]}</i>`}${it && it.up ? `<em>+${it.up}</em>` : ''}</span>`;
  };
  // 강화 수치는 그림에 붙어 있으므로 이름에서는 뺀다
  const label = (h, s) => { const it = of(h, s); return it ? (it.nick ? `「${it.nick}」 ${G.kindName(it)}` : G.nameOf(it).replace(/ \+\d+$/, '')).trim() : s === 'c' ? '빈 장신구 칸' : `낡은 ${G.SLOT[s]}`; };
  const short = (h) => { const it = of(h, 'w'); return !it ? '낡은 무기' : it.nick ? `「${it.nick}」` : it.x ? G.NAMED[it.x].name : G.BASES[it.b].name; };
  const nth = (h, it) => { const i = it.log.who.findIndex((e) => e.uid === h.uid); return i < 0 ? 0 : i + 1; };
  function sub(h, s, dmg) {
    const it = of(h, s), out = [];
    if (s === 'w') out.push(`피해 <b>${dmg.join('–')}</b>`);
    if (it) {
      if (s !== 'w') out.push(G.lines(it)[0]);
      if (s === 'w' && nth(h, it)) out.push(`${nth(h, it)}대 사용자`);
      if (s === 'w' && it.log.kills) out.push(`처치 ${it.log.kills}`);
    } else if (s === 'c') out.push('마을에서 장착');
    return out.join(' · ');
  }
  // 고유 효과와 칭호 효과: 한 줄
  const power = (it) => (!it || it.broken ? '' : own(it) ? own(it).desc : it.log.evo ? G.evoText(it) : '');
  const head = (h, s, dmg) => `<button type="button" class="arm-h" data-arm="${s}" aria-label="${G.SLOT[s]} ${esc(label(h, s))} 자세히">${pic(h, s)}<span><b>${esc(label(h, s))}</b><small>${sub(h, s, dmg)}</small></span></button>`;
  // btn(id): 기술 단추를 그리는 함수. rest: 장비와 상관없는 동작들
  function deck(h, ids, rest, btn, o) {
    const { w, a } = split(h, ids), all = ids.length + rest.length;
    const card = (s, l) => { const p = s === 'w' ? power(of(h, s)) : ''; return `<section class="arm arm-${s} ${tone(of(h, s))} ${tied(h, s)}" style="flex-grow:${s === 'w' ? Math.max(2.4, l.length * 1.15) : Math.max(1.6, l.length)}">${head(h, s, o.dmg)}${p ? `<p class="arm-p">${esc(p)}</p>` : ''}<div class="skills ${o.cls}">${l.map(btn).join('')}</div></section>`; };
    return `<div class="arms n${all}">${card('w', w)}${card('a', a)}<section class="arm arm-c ${tone(of(h, 'c'))} ${tied(h, 'c')}" style="flex-grow:${Math.max(1.7, rest.length * 0.85)}">${head(h, 'c', o.dmg)}<div class="skills ${o.cls}">${rest.map(btn).join('')}</div></section></div>`;
  }
  const tied = (h, s) => { const it = of(h, s); return it ? YD.gearUI.tied(h, it) : ''; };
  // 장비 이름을 눌렀을 때 아래 설명 칸에 나오는 글
  function about(h, s) {
    const it = of(h, s);
    if (!it) return `<div class="say-skill arm-say"><h3>${label(h, s)}</h3><p>${s === 'c' ? '장신구는 능력치를 올린다. 던전에서 찾거나 대장간에서 만든다.' : `누구나 처음부터 가진 것. 더 좋은 ${G.SLOT[s]}를 장착하면 쓰는 기술도 바뀐다.`}</p></div>`;
    const past = it.log.who.filter((e) => e.uid !== h.uid).length;
    return `<div class="say-skill arm-say"><b>${G.RARE[it.r].name}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''} · ${past ? `앞선 주인 ${past}명` : '첫 주인이다'} · 누르면 이력</b><p>${G.lines(it).slice(0, tied(h, s) ? 3 : 4).join(' · ')}${tied(h, s) ? ` · ${YD.tie.nameOf(it.log.mate)} ${YD.tie.text(it.log.mate)}` : ''}</p></div>`;
  }
  // 무대 위 용병의 체력 아래에 붙는 무기 표
  const badge = (h) => `<span class="held ${tone(of(h, 'w'))}" title="${esc(label(h, 'w'))}">${YD.art.icon(of(h, 'w') ? G.iconOf(of(h, 'w')) : G.wornIcon(h.key, 'w'))}<b>${esc(short(h))}</b></span>`;
  // 유품을 차지한 괴물이 쥔 장비
  const stolen = (it) => `<span class="held stolen ${tone(it)}" title="빼앗긴 장비: ${esc(G.nameOf(it))}">${YD.art.icon(G.iconOf(it))}<b>${esc(it.nick ? `「${it.nick}」` : it.x ? G.NAMED[it.x].name : G.BASES[it.b].name)}</b></span>`;
  YD.arms = { split, deck, about, badge, stolen };
})(typeof window === 'undefined' ? globalThis : window);
