// 장비 창: 능력, 진화(접두사와 칭호), 이력. 그리고 새 장비를 크게 보여 주고 바로 견주어 끼우는 창. (모양은 style-gearwin.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inTown = () => document.body.dataset.mode === 'town', U = () => YD.townUI, camp = () => U().campaign;
  let cur = null, tab = 'stat';

  // 마을과 탐험 어디에 있든 id로 찾는다
  function find(id) {
    const c = camp(), run = !inTown() && YD.ui.run;
    const l = (c ? K.all(c) : []).concat(run && run.g ? [].concat(run.loot, run.kept, ...run.left.map((x) => x.items), ...(run.pick ? run.pick.who.map((h) => h.items) : []), ...run.party.concat(run.fallen).map(G.items)) : []);
    return l.find((x) => x.id === id) || null;
  }
  const tone = (it) => `${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''}`;
  const big = (it) => `<span class="gw-pic ${tone(it)} ${it.broken ? 'broken' : ''}">${YD.art.icon(G.iconOf(it))}${it.up ? `<em>+${it.up}</em>` : ''}</span>`;
  const meter = (n, max) => `<span class="gw-bar" role="img" aria-label="${max} 가운데 ${n}"><i style="width:${(n / max) * 100}%"></i><b>${n} / ${max}</b></span>`;

  // ---------- 진화 ----------
  function tree(it) {
    const town = inTown(), l = G.roads(it), by = (k) => l.find((r) => r.k === k), plain = !it.log.evo;
    const node = (r) => `<button type="button" class="gw-node evo-${r.k} ${r.open ? 'open' : 'shut'} ${r.on ? 'on' : ''}" data-gw="evo" data-v="${r.k}" aria-pressed="${r.on}"><b>${r.name}<u>${r.kind}</u></b>${r.open ? `<em>${r.on ? '지금 모습' : town ? '눌러서 바꾸기' : '열림'}</em>` : `<small>${r.ask}</small>${meter(r.n, r.max)}`}<small class="gw-eff">${r.effect}</small></button>`;
    const base = `<button type="button" class="gw-node base open ${plain ? 'on' : ''}" data-gw="evo" data-v="" aria-pressed="${plain}"><b>처음 모습</b><em>${plain ? '지금 모습' : town ? '눌러서 바꾸기' : ''}</em></button>`;
    const t = G.titles(it).sort((a, b) => b.got - a.got || b.n / b.max - a.n / a.max);
    return `<section><h3>접두사 <small>${town ? '조건을 채우면 열린다. 열린 것은 언제든 골라 쓴다' : '바꾸는 일은 마을에서 한다'}</small></h3><div class="gw-tree"><div>${base}</div><div>${node(by('famed'))}</div><div>${['demon', 'divine', 'holy'].map((k) => node(by(k))).join('')}</div></div></section>
      <section><h3>칭호 <small>얻은 칭호의 효과는 모두 함께 걸린다. 앞세울 이름만 고른다</small></h3><div class="gw-titles">${t.map((x) => `<button type="button" class="gw-node ${x.got ? 'open' : 'shut'} ${x.on ? 'on' : ''}" data-gw="title" data-v="${x.k}" aria-pressed="${x.on}"><b>${x.name}</b>${x.got ? `<em>${x.on ? '앞세운 칭호' : town ? '앞세우기' : '얻음'}</em>` : `<small>${x.ask}</small>${meter(x.n, x.max)}`}<small class="gw-eff">${x.effect}</small></button>`).join('')}</div></section>`;
  }
  const TABS = { stat: ['능력', (it) => U().stats(it)], evo: ['진화', tree], past: ['이력', (it) => U().history(it)] };
  function draw() {
    const it = find(cur);
    if (!it) return;
    const o = G.BASES[it.b], h = K.holder(camp(), it.id), ready = G.roads(it).filter((r) => r.open).length > 1, was = document.querySelector('.gw-body'), top = was && was.dataset.tab === tab ? was.scrollTop : 0;
    YD.ui.over(`<div class="gw ${tone(it)}"><header>${big(it)}<div><p>${G.RARE[it.r].name} ${o.line ? G.LINES[o.line].name + ' ' : ''}${G.SLOT[o.slot]}${G.kindName(it) ? ` · ${G.kindName(it)}` : ''}${h ? ` · ${h.name} 착용 중` : ''}</p><h2>${esc(G.nameOf(it))}</h2>${G.lastTitle(it) ? `<p class="gw-title">${G.lastTitle(it)}</p>` : ''}</div></header>
      <nav class="gw-tabs">${Object.keys(TABS).map((k) => `<button type="button" class="${k === tab ? 'sel' : ''}" data-gw="tab" data-v="${k}" aria-pressed="${k === tab}">${TABS[k][0]}${k === 'evo' && ready ? ' ●' : k === 'past' && it.log.who.length ? ` ${it.log.who.length}대` : ''}</button>`).join('')}<button type="button" class="main" data-do="closeHelp">닫기</button></nav>
      <div class="gw-body" data-tab="${tab}">${TABS[tab][1](it)}</div></div>`, 'wide gwbox');
    document.querySelector('.gw-body').scrollTop = top;
  }
  function open(id, t) { cur = id; tab = t || 'stat'; if (find(id)) draw(); }

  // ---------- 견주기 ----------
  // 지금 낀 것과 바꾸면 달라지는 것: [글, 좋은가]
  function diff(h, it) {
    const s = G.BASES[it.b].slot, old = h.gear[s], a = old ? G.statsOf(old) : {}, b = G.statsOf(it), out = [];
    if (s === 'w') { const mid = (x) => { const [p, q] = YD.lab.armDmg({ key: h.key, gear: { w: x } }); return (p + q) / 2; }, d = Math.round((mid(it) - mid(old)) * 10) / 10; if (d) out.push([`평균 피해 ${d > 0 ? '+' : '−'}${Math.abs(d)}`, d > 0]); }
    new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => { const d = (b[k] || 0) - (a[k] || 0); if (Math.abs(d) >= (Math.abs(a[k] || b[k]) < 1 ? 0.005 : 0.5)) out.push([G.statText(k, d), k === 'stressTaken' ? d < 0 : d > 0]); });
    return out;
  }
  const chips = (l) => (l.length ? l.map(([t, ok]) => `<b class="${ok ? 'up' : 'down'}">${t}</b>`).join(' ') : '<b>달라지는 것이 없다</b>');
  function skillsNow(h, s) { return s === 'c' ? [] : h.gear[s] ? G.skillsOf(h.gear[s]) : s === 'w' ? G.WORN[h.key].slice(0, 2) : G.WORN[h.key].slice(2); }
  const burst = (it) => `<div class="gr-burst ${tone(it)}"><img src="assets/fx/crit_gold.webp" alt="">${big(it)}</div>`;
  // 던전에서 얻은 장비
  function found(id) {
    const run = YD.ui.run, it = run.loot.find((x) => x.id === id);
    if (!it) return false;
    const s = G.BASES[it.b].slot, own = it.x && G.NAMED[it.x], fit = run.party.filter((h) => G.fits(h, it)), names = (l) => l.map((k) => D.SKILLS[k].name).join(', ');
    YD.sound.play(it.r >= 3 ? 'perk' : 'reward');
    YD.ui.modal(`<div class="gr ${tone(it)}">${burst(it)}<div class="gr-in"><p class="over">${G.RARE[it.r].name} ${G.SLOT[s]}${G.BASES[it.b].line ? ` · ${G.LINES[G.BASES[it.b].line].name} 계열` : ''}</p><h2>${esc(G.nameOf(it))}</h2><p class="g-stat">${G.lines(it).filter((t) => !own || t !== own.desc).map((t) => `<b>${t}</b>`).join('')}</p>${own ? `<p class="g-own"><b>고유 효과</b> ${own.desc}</p>` : ''}${s === 'c' ? '' : `<p class="gr-sk">기술: <b>${names(G.skillsOf(it))}</b></p>`}</div>
      <div class="gr-fit">${fit.map((h) => `<div><span class="mini">${YD.art.head(h)}</span><p><b>${h.name}</b> <small>${h.gear[s] ? esc(G.nameOf(h.gear[s])) : s === 'c' ? '빈 장신구 칸' : `낡은 ${G.SLOT[s]}`}${s === 'c' ? '' : ` (${names(skillsNow(h, s))})`}</small><span class="gr-diff">${chips(diff(h, it))}</span></p><button type="button" data-gw="wear" data-v="${h.uid}" data-id="${it.id}">지금 끼운다</button></div>`).join('') || '<p class="note">지금 일행 가운데 쓸 수 있는 사람이 없다. 마을에서 임자를 찾아 주자.</p>'}</div>
      <div class="row"><button type="button" class="main" data-gw="pack">가방에 넣는다</button></div></div>`, 'wide');
    return true;
  }
  // 귀환 보고에서 장비가 자란 소식
  function news(l) {
    const it = l.id && find(l.id);
    return it ? `<li class="g-news ${l.big ? 'gw-grown ' + tone(it) : ''}"><button type="button" data-gear="${it.id}" data-tab="evo" aria-label="${esc(G.nameOf(it))} 진화 보기">${U().gi(it)}</button><span>${esc(l.text)}</span></li>` : `<li class="g-news">${esc(l.text)}</li>`;
  }

  // ---------- 전투에서 활약하는 순간 ----------
  // 무대 왼쪽 위에 장비 이름표를 띄운다
  function plate(o) {
    const stage = document.getElementById('stage');
    let box = stage.querySelector('.g-plates');
    if (!box) { box = document.createElement('div'); box.className = 'g-plates'; box.setAttribute('aria-live', 'polite'); stage.appendChild(box); }
    const el = document.createElement('div');
    el.className = `g-plate r${o.r} ${o.evo ? 'evo-' + o.evo : ''} ${o.big ? 'big' : ''}`;
    el.innerHTML = `${YD.art.icon(o.ico)}<span><b>${esc(o.name)}</b><small>${esc(o.text)}</small></span>`;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.remove(), (o.big ? 3400 : 2500) / YD.fx.speed);
  }
  const shine = (e) => plate({ r: e.r, evo: e.evo, ico: e.ico, name: `「${e.name}」`, text: e.text, big: true });
  function fame(e) {
    const got = e.title && e.n === e.max;
    plate({ r: e.r, evo: e.evo, ico: e.ico, big: got, name: got ? `「${e.title}」 자격을 얻었다` : `처치 ${e.kills}`, text: got ? '살아 돌아가면 칭호가 붙는다' : e.title ? `${e.title} ${e.n} / ${e.max}` : '이력에 새겨졌다' });
  }
  // 쓰러진 용병의 무기는 싸움이 끝날 때까지 그 자리에 꽂혀 있다
  function graves(run, fight, xOf) {
    const units = document.getElementById('units'), dead = fight && run.g ? run.fallen.filter((h) => G.items(h).length) : [], key = dead.map((h, i) => h.uid + (run.party.length + i)).join();
    if (graves.key === key && units.querySelectorAll('.g-grave').length === dead.length) return;
    graves.key = key;
    units.querySelectorAll('.g-grave').forEach((e) => e.remove());
    dead.forEach((h, i) => {
      const it = h.gear.w || G.items(h)[0], el = document.createElement('div');
      el.className = `g-grave ${tone(it)}`; el.style.left = xOf(run.party.length + i + 1) + '%'; el.title = `${h.name}의 ${G.tagOf(it)}. 이기면 거둘 수 있다`;
      el.innerHTML = `<span>${YD.art.icon(G.iconOf(it))}</span><small>${h.name}</small>`;
      units.appendChild(el);
    });
  }

  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-gear]'), t = e.target.closest('[data-gw]');
    if (g) { YD.sound.play('click'); open(g.dataset.gear, g.dataset.tab); return; }
    if (!t) return;
    const d = t.dataset, it = find(cur);
    if (d.gw === 'tab') { YD.sound.play('click'); tab = d.v; draw(); }
    if (d.gw === 'evo' || d.gw === 'title') {
      if (t.classList.contains('shut')) return YD.ui.toast('아직 열리지 않았다');
      if (!inTown()) return YD.ui.toast('마을에서 바꿀 수 있다');
      if (t.classList.contains('on')) return;
      if (d.gw === 'evo') G.choose(it, d.v); else G.showTitle(it, d.v);
      YD.sound.play('perk'); U().touch(); draw();
    }
    if (d.gw === 'wear') {
      const run = YD.ui.run, h = run.party.find((x) => x.uid === d.v);
      if (G.wear(run, h, d.id)) { YD.sound.play('buy/weapon'); YD.ui.toast(`${YD.util.josa(h.name, '이', '가')} ${G.tagOf(find(d.id))} 장비를 끼웠다`); }
      YD.ui.toReward();
    }
    if (d.gw === 'pack') { YD.sound.play('click'); YD.ui.toReward(); }
  });
  YD.gearUI = { open, found, news, shine, fame, graves, diff, chips, burst };
})(window);
