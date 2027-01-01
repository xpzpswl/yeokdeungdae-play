// 장비의 계보(이력 칸)와 물려받는 장면. 규칙은 heir.js에 있다. (모양은 style-heir.css)
(function (root) {
  const YD = root.YD, D = YD.data, G = YD.gear, H = YD.heir, M = YD.memory, L = YD.will;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HAS = ['archive', 'chapel', 'deep', 'garden', 'pump', 'salt', 'shallow', 'ship'];
  const placeOf = (name) => { const k = Object.keys(D.EXPEDITIONS).find((x) => D.EXPEDITIONS[x].name === name); return `bg_${HAS.includes(k) ? k : k === 'well' ? 'shallow' : 'deep'}`; };
  const back = (e) => (e.end ? placeOf(e.end) : e.grad !== undefined ? 'hill' : 'camp');
  const pic = (e) => YD.art.portrait({ key: M.jobOf(e), skin: e.skin });
  const face = (k) => `<img class="hr-foe" src="assets/foes/${k}_face.webp" alt="" onerror="this.remove()">`;
  const icon = (id) => YD.art.icon(id);

  // ---------- 계보 ----------
  let cur = '', at = 0; // 보고 있는 장비와 고른 칸
  function cells(it) {
    const out = [{ t: 'born' }], beasts = (n) => (it.log.foes || []).filter((f) => f.at === n).forEach((f) => out.push({ t: 'beast', f }));
    it.log.who.forEach((e, i) => { out.push({ t: 'man', e, n: i + 1 }); beasts(i + 1); });
    return out;
  }
  const holds = (it, e) => { const c = YD.townUI && YD.townUI.campaign, h = YD.ui.run && YD.ui.run.party ? YD.ui.run.party.find((x) => x.gear && G.items(x).includes(it)) : c && YD.camp.holder(c, it.id); return !!h && h.uid === e.uid; };
  function cell(it, x, i) {
    const a = `type="button" data-line="${i}" aria-pressed="${i === at}"`, sel = i === at ? 'sel' : '';
    if (x.t === 'born') return `<button ${a} class="ln-c born ${sel}" style="--bg:url(assets/scene/memory.jpg)">${icon(G.iconOf(it))}<span><b>처음</b></span></button>`;
    if (x.t === 'beast') return `<button ${a} class="ln-c beast ${sel}" style="--bg:url(assets/scene/${placeOf(x.f.exp)}.jpg)">${face(x.f.key)}<span><small>빼앗김</small><b>${esc(x.f.name)}</b></span></button>`;
    const e = x.e, foe = H.foeOf(e), marks = `${e.mem && e.mem.got ? icon('mem_' + e.mem.got) : ''}${e.will ? `<i class="${L.isDone(e) ? '' : 'yet'}">${icon('will')}</i>` : ''}${e.even && foe ? `<i class="even">${face(foe)}</i>` : ''}`;
    return `<button ${a} class="ln-c ${e.end ? 'late' : e.grad !== undefined ? 'grad' : 'live'} ${e.uid === 'first' ? 'blank' : ''} ${sel}" style="--bg:url(assets/scene/${back(e)}.jpg)">${pic(e)}<em>${marks}</em><span><small>${x.n}대${holds(it, e) ? ' · 지금 주인' : ''}</small><b>${esc(e.name)}</b></span></button>`;
  }
  function about(it, x) {
    if (x.t === 'born') return `${YD.gearUI.tale(it)}${YD.gearUI.riseSay(it)}${it.log.who.length ? '' : '<p class="ln-none">아직 주인이 없다.</p>'}${it.log.back || it.log.lone ? `<p>${it.log.back ? `죽을 고비를 ${it.log.back}번 넘겼다.` : ''}${it.log.lone ? ` 짝이던 ${esc(YD.util.josa(it.log.lone, '은', '는'))} 돌아오지 않았다.` : ''}</p>` : ''}`;
    if (x.t === 'beast') return `<h4>${esc(x.f.name)}</h4><p>「${x.f.exp}」에서 차지했다${x.f.kills ? ` · 용병 ${x.f.kills}명을 쓰러뜨렸다` : ''} · ${x.f.won ? '<u class="grad">싸워서 되찾음</u>' : '<u>아직 쥐고 있다</u>'}</p>`;
    const e = x.e, k = H.foeOf(e);
    return `<h4>${x.n}대 주인 ${esc(e.name)}<small>${e.role}</small></h4>${e.uid === 'first' ? '' : `<p class="ln-n"><span>탐험 <b>${e.trips || 0}</b></span><span>돌파 <b>${e.clears || 0}</b></span><span>처치 <b>${e.kills || 0}</b></span></p>`}
      ${e.end ? `<p class="ln-end">${k ? face(k) : ''}<span><u>「${e.end}」에서 쓰러짐</u> · 향년 ${e.age || 27}세<br>${k ? `쓰러뜨린 적: ${esc(e.cause)} · ${e.even ? `<b class="ok">설욕함 · ${esc(e.even)}</b>` : `<b>이 장비로 잡으면 설욕, 스트레스 −${H.CALM}</b>`}` : `사망 원인: ${esc(e.cause || '어둠')}`}</span></p>` : e.grad !== undefined ? '<p><u class="grad">무사히 졸업함</u></p>' : ''}${YD.gearUI.trace(it, e)}`;
  }
  function line(it) {
    const l = cells(it);
    if (cur !== it.id) { cur = it.id; at = l.length - 1; }
    at = Math.min(at, l.length - 1);
    setTimeout(center, 0);
    return `<div class="ln"><div class="ln-row">${l.map((x, i) => cell(it, x, i)).join('')}</div><div class="ln-say g-hist">${about(it, l[at])}</div></div>`;
  }
  function center() { const r = document.querySelector('.ln-row'), s = r && r.querySelector('.sel'); if (s) r.scrollLeft = s.offsetLeft - r.offsetLeft - (r.clientWidth - s.offsetWidth) / 2; }
  const reset = () => { cur = ''; };
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-line]');
    if (!t) return;
    const it = YD.gearUI.item(cur);
    if (!it) return;
    at = +t.dataset.line; YD.sound.play('click');
    document.querySelectorAll('[data-line]').forEach((x) => { const on = x === t; x.classList.toggle('sel', on); x.setAttribute('aria-pressed', on); });
    const s = document.querySelector('.ln-say'); s.innerHTML = about(it, cells(it)[at]); s.scrollTop = 0;
  });

  // ---------- 물려받는 장면 ----------
  // l: 방금 쥔 장비들. 보여 줄 것이 있으면 하나만 보여 주고 참
  function scene(h, l) {
    const x = l.map((it) => H.heir(h, it)).filter(Boolean).sort((a, b) => YD.legacy.years(b.it) - YD.legacy.years(a.it))[0];
    if (!x) return false;
    const { it, e, nth } = x, f = YD.heart.feel(h, it), foe = H.owed(h).find((o) => o.it === it);
    const got = M.held(it).map((o) => `<span>${icon('mem_' + o.mem.got)}${M.MEM[o.mem.got].name}</span>`).concat(L.open(it).slice(0, 1).map((o) => `<span>${icon('will')}${esc(o.name)}의 유언</span>`), foe ? [`<span>${face(H.foeOf(foe.e))}${esc(foe.e.name)}의 원수</span>`] : []);
    H.meet(h, it); YD.sound.play('perk');
    YD.ui.modal(`<div class="hr ${G.RARE[it.r].cls}"><div class="hr-stage"><figure class="old ${e.end ? '' : 'grad'}" style="--bg:url(assets/scene/${back(e)}.jpg)">${pic(e)}<figcaption><small>${it.log.who.indexOf(e) + 1}대</small><b>${esc(e.name)}</b></figcaption></figure><div class="hr-it">${icon(G.iconOf(it))}</div><figure class="new" style="--bg:url(assets/scene/camp.jpg)">${YD.art.portrait(h)}<figcaption><small>${nth}대</small><b>${esc(h.name)}</b></figcaption></figure></div>
      <h2>${esc(G.nameOf(it))}</h2><p class="hr-say">“${esc(f && f.k !== 'tame' ? f.say : H.say(h, e))}”</p>${got.length ? `<p class="hr-got">${got.join('')}</p>` : ''}<div class="row"><button type="button" class="main" data-t="shutModal">이어받기</button></div></div>`, 'wide hrbox');
    return true;
  }
  // 장비 카드의 한 줄과, 골랐을 때 아래에 나오는 한 줄
  const kept = (it) => M.held(it).slice(-1)[0];
  const debt = (it, uid) => H.debts(it, uid).slice(-1)[0];
  const tag = (it, uid) => { const o = it && debt(it, uid); return o ? `<b class="debt">${face(H.foeOf(o.e))}${esc(o.e.name)}의 원수</b>` : kept(it) ? `<b class="debt">${icon('mem_' + kept(it).mem.got)}${esc(kept(it).name)}의 기억</b>` : ''; };
  const want = (c, it, uid) => { const o = it && debt(it, uid); if (!o) { const e = it && kept(it); return e ? `<span class="debt">${esc(e.name)}의 기억: ${M.MEM[e.mem.got].desc}</span>` : ''; } const k = H.foeOf(o.e), at = H.lair(c, o.e); return `<span class="debt">${D.FOES[k].name}에게 피해 +${H.DMG * 100}%${at ? ` · ${D.EXPEDITIONS[at].name}` : ''}</span>`; };
  YD.heirUI = { line, reset, scene, face, tag, want };
})(window);
