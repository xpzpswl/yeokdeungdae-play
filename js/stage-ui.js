// 사람이 서 있는 장면 창의 조각: 바탕 그림 위에 사람을 세우고, 말풍선과 얼굴 줄을 놓는다. 일행·단장 뽑기·졸업이 같이 쓴다. (모양은 style-stage.css)
(function (root) {
  const YD = root.YD;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const scene = (cls, bg, html) => `<div class="sc sg ${cls}"><div class="sc-bg" style="background-image:url(${bg})"></div>${html}</div>`;
  const body = (h) => `<span class="sg-sh"></span>${typeof h === 'string' ? YD.art.portrait(h) : YD.forgeUI.stand(h)}`;
  const head = (title, sub) => `<header class="sg-hd"><h2 class="sc-h">${title}</h2>${sub ? `<p class="sc-sub">${sub}</p>` : ''}</header>`;
  // who: 용병이거나 { name, img }
  const say = (who, text, cls) => `<div class="sg-say ${cls || ''}"><span>${who.img ? `<img src="${who.img}" alt="">` : who.key ? YD.art.head(who) : ''}</span><p><b>${esc(who.name)}</b>${text}</p></div>`;
  // 얼굴 줄: 누르면 그 사람을 고른다
  const faces = (l, on, attr) => `<div class="sg-faces">${l.map((h) => `<button type="button" class="sc-pick sg-f ${h.uid === on ? 'on' : ''}" ${attr} data-v="${h.uid}" aria-pressed="${h.uid === on}">${YD.art.head(h)}<b>${esc(h.name)}</b></button>`).join('')}</div>`;
  const bar = (cls, v, max, text) => `<u class="sg-bar ${cls}"><i style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></i>${text ? `<em>${text}</em>` : ''}</u>`;
  const life = (h) => bar('hp', h.hp, h.maxHp, `${h.hp}/${h.maxHp}`) + bar('mind', h.stress, 100);
  // 네 사람이 한 줄로 선 모습. 맨 앞(1번)이 오른쪽, 싸울 때와 같은 차례다
  const row = (l, attr, note) => `<div class="sg-row">${l.map((h, i) => `<button type="button" class="sc-pick sg-man" style="--i:${(l.length - 1) / 2 - i}" ${attr} data-v="${h.uid}" aria-label="${i + 1}번 자리 ${esc(h.name)}, ${h.role}">${body(h)}<span class="sg-n"><i>${i + 1}</i>${esc(h.name)}</span>${life(h)}${note ? note(h, i) : ''}</button>`).join('')}</div>`;
  YD.stageUI = { esc, scene, body, head, say, faces, life, row };
})(window);
