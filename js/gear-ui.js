// 장비를 찾고 견주는 일과 전투에서 돋보이는 순간. 장비 창은 bench-ui.js에 있다. (모양은 style-gearwin.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, K = YD.camp;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inTown = () => document.body.dataset.mode === 'town', U = () => YD.townUI, camp = () => U().campaign;

  // 마을과 탐험 어디에 있든 id로 찾는다
  function find(id) {
    const c = camp(), run = !inTown() && YD.ui.run;
    const l = (c ? K.every(c) : []).concat(run && run.g ? [].concat(run.loot, run.kept, ...run.left.map((x) => x.items), ...(run.pick ? run.pick.who.map((h) => h.items) : []), ...run.party.concat(run.fallen).map(G.items)) : []);
    return l.find((x) => x.id === id) || null;
  }
  const tone = (it) => `${G.RARE[it.r].cls} ${it.log.evo ? 'evo-' + it.log.evo : ''}`;
  // ---------- 아끼는 장비, 꺼리는 장비 ----------
  const HR = YD.heart, tag = (h, it) => { const f = HR.feel(h, it); return f ? `<u class="hr-tag ${f.k}">${{ love: '아낌', shun: '꺼림', tame: '익숙함' }[f.k]}</u> ` : ''; };
  const mood = (h) => `<p class="hr-mood"><b>${HR.temper(h).name}</b> ${HR.temper(h).desc}</p>`;
  // ---------- 네임드 ----------
  const named = (it) => (it && it.x ? `<u class="nm-tag">네임드</u> ${G.NAMED[it.x].aka} · ` : '');
  // 어느 종족의 것인지
  const kin = (it) => { const k = YD.tale.kinOf(it); return `<u class="kin-tag ${k}">${k === 'none' ? '주인 모름' : k === 'both' ? '천족 · 악마족' : YD.tale.KIN[k]}</u> `; };
  const story = (it) => { const a = YD.tale.born(it), b = YD.tale.kinOf(it); return `<div class="nm-tale plain ${b}"><b>${YD.tale.KIN[a]}의 장비${a === b ? '' : ` · 깨어나 ${YD.tale.KIN[b]}의 것이 됐다`}</b><span>${YD.tale.storyOf(it)}</span></div>`; };
  const tale = (it) => { const t = YD.tale.taleOf(it); return !it.x ? story(it) : t ? `<div class="nm-tale"><b>${t[0]} · ${t[1]}</b><span>${t[2]}</span></div>` : ''; };
  // ---------- 장비끼리의 인연 ----------
  const TI = YD.tie, tied = (h, it) => { const t = TI.active(h); return t && (t.a === it || t.b === it) ? 'tied' : ''; };
  const pair = (a, b, cls) => `<span class="ti-pair ${cls || ''}">${U().gi(a)}<i></i>${b ? U().gi(b) : '<span class="g-i none"></span>'}</span>`;
  // 짝이 지금 어디 있나
  function whereIs(it, m) {
    if (!inTown()) { const h = YD.ui.run.party.find((x) => tied(x, it)); return h ? [1, `${h.name}의 손에서 깨어났다`] : [0, '함께 장착하면 깨어난다']; }
    const c = camp(), h = K.holder(c, it.id), o = K.holder(c, m.id), p = c.piles.find((x) => x.thief && x.thief.it.id === m.id);
    if (h && tied(h, it)) return [1, `${h.name}의 손에서 깨어났다`];
    return [0, p ? `짝은 ${YD.thief.nameOf(p.thief)}의 손에 있다. 이 장비를 지니고 가면 그 괴물에게 피해 +${Math.round(TI.CALL * 100)}%` : YD.thief.field(c).some((x) => x.id === m.id) ? '짝이 아직 던전에 있다' : o ? `짝은 ${o.name}에게 있다. 한 사람이 함께 장착하면 깨어난다` : '짝은 창고에 있다. 함께 장착하면 깨어난다'];
  }
  const pageCard = (p) => (p ? `<p class="gl-got evo-${p.k}">${YD.art.icon('blueprint')}<span><b>비전서를 주웠다</b>${esc(p.text)}</span></p>` : '');
  // ---------- 견주기 ----------
  // 지금 낀 것과 바꾸면 달라지는 것: [글, 좋은가]
  function diff(h, it) {
    const s = G.BASES[it.b].slot, old = h.gear[s], a = old ? G.statsOf(old) : {}, b = G.statsOf(it), out = [];
    if (s === 'w') { const mid = (x) => { const [p, q] = YD.lab.armDmg({ key: h.key, gear: { w: x } }); return (p + q) / 2; }, d = Math.round((mid(it) - mid(old)) * 10) / 10; if (d) out.push([`평균 피해 ${d > 0 ? '+' : '−'}${Math.abs(d)}`, d > 0]); }
    new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => { const d = (b[k] || 0) - (a[k] || 0); if (Math.abs(d) >= (Math.abs(a[k] || b[k]) < 1 ? 0.005 : 0.5)) out.push([G.statText(k, d), k === 'stressTaken' ? d < 0 : d > 0]); });
    const now = TI.active(h), w = TI.wakes(h, it); // 바꾸면 잠들거나 깨어나는 인연
    if (now && (now.a === old || now.b === old)) out.push([`인연 「${TI.KIND[now.m.kind].name}」 잠듦`, false]);
    if (w) out.push([`인연 「${TI.KIND[w.kind].name}」 깨어남`, true]);
    const f = HR.feel(h, it), was = old && HR.feel(h, old);
    if (was && (!f || f.k !== was.k)) out.push([{ love: '아끼던 장비를 내려놓음', shun: '꺼리던 장비를 내려놓음', tame: '손에 익은 장비를 내려놓음' }[was.k], was.k === 'shun']);
    if (f) out.push([{ love: '아끼는 장비', shun: '꺼리는 장비', tame: '손에 익은 장비' }[f.k], f.k !== 'shun']);
    return out;
  }
  const chips = (l) => (l.length ? l.map(([t, ok]) => `<b class="${ok ? 'up' : 'down'}">${t}</b>`).join(' ') : '<b>달라지는 것이 없다</b>');
  function skillsNow(h, s) { return s === 'c' ? [] : h.gear[s] ? G.skillsOf(h.gear[s]) : s === 'w' ? G.WORN[h.key].slice(0, 2) : G.WORN[h.key].slice(2); }
  // 던전에서 얻은 장비
  let held = '';
  let want = ''; // 견주어 보는 사람
  function fits(it) {
    const s = G.BASES[it.b].slot, fit = YD.ui.run.party.filter((h) => G.fits(h, it)), h = fit.find((x) => x.uid === want), pack = '<button type="button" class="sc-btn" data-gw="pack">가방에 넣기</button>';
    if (!h) return `<p class="gr-no">지금 일행 중에는 쓸 사람이 없다</p>${pack}`;
    const all = G.lines(it), old = h.gear[s], l = diff(h, it).filter((x) => old || !all.includes(x[0])); // 빈 칸이면 위에 적은 능력이 그대로 늘어난다
    return `<div class="gr-who">${fit.map((x) => `<button type="button" class="sc-pick ${x === h ? 'on' : ''}" data-gw="who" data-v="${x.uid}" aria-pressed="${x === h}"><i class="gb-face">${YD.art.head(x)}</i><b>${esc(x.name)}</b></button>`).join('')}</div>
      <section class="sc-note"><small>${old ? `${esc(G.nameOf(old))} 대신` : s === 'c' ? '빈 장신구 칸' : `낡은 ${G.SLOT[s]} 대신`}</small>${old || l.length ? `<p class="gr-diff">${chips(l)}</p>` : ''}</section>
      <div class="gr-acts"><button type="button" class="sc-btn pri" data-gw="wear" data-v="${h.uid}" data-id="${it.id}">지금 장착하기</button>${pack}</div>`;
  }
  function found(id, top, quiet, late) { // late: 자리만 잡아 두고 reveal()이 꺼낸다
    const run = YD.ui.run, it = run.loot.find((x) => x.id === id);
    if (!it) return false;
    const B = YD.benchUI, s = G.BASES[it.b].slot, own = it.x && G.NAMED[it.x], fit = run.party.filter((h) => G.fits(h, it)), all = G.lines(it);
    const sk = s === 'c' ? [] : G.skillsOf(it); want = (fit.find((h) => !h.gear[s]) || fit[0] || {}).uid;
    const ring = it.r >= 3 ? 'perk' : 'reward'; held = late ? ring : ''; if (!quiet && !late) YD.sound.play(ring);
    YD.ui.modal(`<div class="sp${late ? ' wait' : ''}${top ? ' won' : ''}">${top || ''}<div class="gr ${tone(it)}">${B.mat(it)}<div class="gr-in"><h2 class="sc-h">${esc(G.nameOf(it))}</h2><p class="sc-sub">${top ? '' : '새 장비 · '}${B.kind(it)}</p><section class="sc-note"><p class="gb-num">${all.filter((t) => !own || t !== own.desc).map((t) => `<b>${t}</b>`).join('')}</p>${own ? `<p class="gb-own"><b>고유 효과</b> ${own.desc}</p>` : ''}${sk.length ? `<p class="gr-sk">${sk.map((k) => `<span>${YD.art.icon(k)}${D.SKILLS[k].name}</span>`).join('')}</p>` : ''}</section></div>
      <div class="gr-fit" data-id="${it.id}">${fits(it)}</div></div></div>`, `full spoils ${YD.fight.on ? '' : 'alone'}`);
    return true;
  }
  function reveal() { const e = document.querySelector('.sp.wait'); if (!e) return; e.classList.remove('wait'); YD.sound.play(held); const b = e.querySelector('.gr button'); if (b) b.focus({ preventScroll: true }); }
  // 귀환 보고에서 장비가 자란 소식
  function news(l) {
    if (l.page) return `<li class="gl-li">${pageCard({ k: l.page, text: l.text })}</li>`;
    const it = l.id && find(l.id);
    return it ? `<li class="g-news ${l.big ? 'gw-grown ' + tone(it) : ''}"><button type="button" data-gear="${it.id}" data-tab="${l.tie || l.will ? 'stat' : 'evo'}" aria-label="${esc(G.nameOf(it))} 진화 보기">${l.tie && find(l.tie) ? pair(it, find(l.tie)) : U().gi(it)}</button><span>${esc(l.text)}</span></li>` : `<li class="g-news">${esc(l.text)}</li>`;
  }

  // ---------- 전투에서 활약하는 순간 ----------
  // 무대 왼쪽 위에 장비 이름표를 띄운다
  function plate(o) {
    const stage = document.getElementById('stage');
    let box = stage.querySelector('.g-plates');
    if (!box) { box = document.createElement('div'); box.className = 'g-plates'; box.setAttribute('aria-live', 'polite'); stage.appendChild(box); }
    const el = document.createElement('div');
    el.className = `g-plate r${o.r} ${o.mem ? 'mem' : ''} ${o.foe ? 'taken' : ''} ${o.tie ? 'tie' : ''} ${o.will ? 'will' : ''} ${o.evo ? 'evo-' + o.evo : ''} ${o.big ? 'big' : ''}`;
    el.innerHTML = `${o.ico2 ? `<span class="ti-pair">${YD.art.icon(o.ico)}<i></i>${YD.art.icon(o.ico2)}</span>` : YD.art.icon(o.ico)}<span><b>${esc(o.name)}</b><small>${esc(o.text)}</small></span>`;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.remove(), (o.mem || o.foe || o.tie || o.will ? 4600 : o.big ? 3400 : 2500) / YD.fx.speed);
  }
  const shine = (e) => plate({ r: e.r, mem: e.mem, foe: e.foe, tie: e.tie, will: e.will, ico2: e.ico2, evo: e.evo, ico: e.ico, name: `「${e.name}」`, text: e.text, big: true });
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
      el.className = `g-grave ${tone(it)}`; el.style.left = xOf(run.party.length + i + 1) + '%'; el.title = `${h.name}의 ${G.tagOf(it)}. 이기면 되찾을 수 있다`;
      el.innerHTML = `<span>${YD.art.icon(G.iconOf(it))}</span><small>${h.name}</small>`;
      units.appendChild(el);
    });
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-gw]');
    if (t && t.dataset.gw === 'who') { const b = t.closest('.gr-fit'); want = t.dataset.v; YD.sound.play('click'); b.innerHTML = fits(item(b.dataset.id)); const f = b.querySelector('.gr-who .on'); if (f) f.focus({ preventScroll: true }); return; }
    if (!t) return;
    const d = t.dataset;
    if (d.gw === 'wear') {
      const run = YD.ui.run, h = run.party.find((x) => x.uid === d.v);
      if (G.wear(run, h, d.id)) { YD.sound.play('buy/weapon'); YD.ui.toast(`${YD.util.josa(h.name, '이', '가')} ${G.tagOf(find(d.id))} 장착했다`); }
      YD.ui.toReward();
    }
    if (d.gw === 'pack') { YD.sound.play('click'); YD.ui.toReward(); }
  });
  YD.gearUI = { item: find, tone, named, kin, tale, mood, tag, tied, whereIs, skillsNow, pageCard, found, reveal, news, shine, fame, graves, diff, chips }; // 장비 창과 큰 장면은 bench-ui.js가 더한다
})(window);
