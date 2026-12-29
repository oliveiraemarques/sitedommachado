{
  const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const zap = msg => `https://wa.me/${DOM.whatsapp}?text=${encodeURIComponent(msg)}`;
  const reais = v => `R$ ${v.toFixed(2).replace(".", ",").replace(",00", "")}`;
  const arq = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const hora = t => t.replace(":", "h");

  // Lista única com tudo que se pode pedir
  const CATS = [...Object.keys(DOM.cardapio), ...Object.keys(DOM.outros)], P = [];
  for (const [cat, l] of Object.entries(DOM.cardapio)) for (const [nome, texto, m, g, sem] of l) P.push({ nome, texto, cat, pizza: true, precos: g ? { M: m, G: g } : { Única: m }, foto: !sem });
  for (const [cat, l] of Object.entries(DOM.outros)) for (const [nome, texto, v] of l) P.push({ nome, texto, cat, precos: { un: v } });
  P.forEach((p, i) => { p.id = i; });
  const TAM = { M: "média", G: "grande", Única: "tamanho único" };

  // Aberto ou fechado, pelo relógio de Mato Grosso do Sul
  const r = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Campo_Grande", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const hoje = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(r.weekday), h = `${r.hour}:${r.minute}`, dia = DOM.diasAbertos.includes(hoje);
  const aberto = dia && h >= DOM.abre && h < DOM.fecha;
  let quando = "hoje";
  if (!(dia && h < DOM.abre)) { let d = hoje; do d = (d + 1) % 7; while (!DOM.diasAbertos.includes(d)); quando = d === (hoje + 1) % 7 ? "amanhã" : DIAS[d]; }
  $("#status").textContent = aberto ? `Aberto agora, até as ${hora(DOM.fecha)}.` : `Abre ${quando} às ${hora(DOM.abre)}.`;

  // ---------- Pedido ----------
  let cesta = [];
  try { cesta = JSON.parse(localStorage.getItem("dom-pedido") || "[]").filter(x => P[x.id]?.nome === x.nome && P[x.id].precos[x.t]); } catch { cesta = []; }
  const borda = x => DOM.bordas.find(b => b[0] === x.borda)?.[1] || 0;
  // Meio a meio: cada sabor entra pela metade do preço
  const unit = x => { const a = P[x.id].precos[x.t], b = P[x.meia]?.precos[x.t]; return (b ? (a + b) / 2 : a) + borda(x); };
  const total = () => cesta.reduce((s, x) => s + unit(x) * x.q, 0);
  const grupo = p => p.cat === "Salgadas" || p.cat === "Premium" ? "s" : p.cat;
  const pares = p => P.filter(o => o.pizza && o !== p && grupo(o) === grupo(p) && o.precos.M);

  const mensagem = () => {
    const l = cesta.map(x => {
      const p = P[x.id], m = P[x.meia];
      const nome = p.pizza ? `Pizza ${TAM[x.t]} ${m ? `meio a meio: ${p.nome} e ${m.nome}` : `de ${p.nome}`}` : p.nome;
      return `${x.q}x ${nome}${x.borda ? `, borda de ${x.borda}` : ""}: ${reais(unit(x) * x.q)}`;
    });
    const j = $("[name=jeito]:checked").value, v = q => $(q).value.trim();
    return ["Olá! Quero fazer este pedido:", "", ...l, "", `Total: ${reais(total())}${j === "Entrega" ? " + taxa de entrega" : ""}`, "", j, v("#nome") && `Nome: ${v("#nome")}`, j === "Entrega" && v("#endereco") && `Endereço: ${v("#endereco")}`, `Pagamento: ${v("#pagar")}`, v("#obs") && `Observação: ${v("#obs")}`].filter((x, i, l) => x || (x === "" && l[i - 1])).join("\n").replace(/\n{3,}/g, "\n\n");
  };
  const resumo = () => {
    const n = cesta.reduce((s, x) => s + x.q, 0), ent = $("[name=jeito]:checked").value === "Entrega";
    $("#conta").textContent = n; $("#abrir").classList.toggle("cheio", n > 0); $("#abrir").setAttribute("aria-label", `Pedido, ${n} ${n === 1 ? "item" : "itens"}`);
    $("#barra").classList.toggle("tem", n > 0); $("#soma").textContent = reais(total()); $("#total").textContent = reais(total());
    $("#dados").hidden = $("#pe").hidden = !n; $("#l-end").hidden = !ent;
    $("#recado").textContent = `${ent ? "A taxa de entrega é somada no WhatsApp. " : ""}${aberto ? "A pizzaria confirma o pedido por lá." : `Agora está fechado: a resposta vem quando abrir, ${quando} às ${hora(DOM.abre)}.`}`;
    $("#enviar").href = zap(mensagem());
    try { localStorage.setItem("dom-pedido", JSON.stringify(cesta)); } catch { /* sem armazenamento, segue normal */ }
  };
  const desenhar = () => {
    $("#linhas").innerHTML = cesta.length ? cesta.map((x, i) => {
      const p = P[x.id], dupla = p.pizza && p.precos.M, m = P[x.meia];
      return `<div class="ped"><div class="l"><div>${esc(p.nome)}${m ? ` e ${esc(m.nome)}` : ""}${p.pizza ? `, ${TAM[x.t]}` : ""}</div><span>${reais(unit(x) * x.q)}</span></div>
      ${p.pizza ? `<div class="op">${dupla ? `<label>Outra metade<select id="meia-${i}" data-i="${i}" data-c="meia"><option value="">Pizza inteira</option>${pares(p).map(o => `<option value="${o.id}"${o.id === x.meia ? " selected" : ""}>${esc(o.nome)}</option>`).join("")}</select></label>` : ""}<label>Borda<select id="borda-${i}" data-i="${i}" data-c="borda"><option value="">Sem recheio</option>${DOM.bordas.map(([n, v]) => `<option value="${esc(n)}"${n === x.borda ? " selected" : ""}>${esc(n)}, + ${reais(v)}</option>`).join("")}</select></label></div>` : ""}
      <div class="qt"><button type="button" id="menos-${i}" data-i="${i}" data-d="-1" aria-label="Diminuir ${esc(p.nome)}">−</button><b>${x.q}</b><button type="button" id="mais-${i}" data-i="${i}" data-d="1" aria-label="Aumentar ${esc(p.nome)}">+</button><button type="button" class="tira" data-i="${i}" data-d="0">Tirar</button></div></div>`;
    }).join("") : `<p class="vazio">Seu pedido está vazio. Escolha uma pizza no cardápio tocando no preço.</p><button type="button" class="bt" data-ir>Ver o cardápio</button>`;
    resumo();
  };
  const por = (id, t, meia) => {
    const x = cesta.find(c => c.id === id && c.t === t && c.meia == null && !c.borda);
    if (x && meia == null) x.q++; else cesta.push({ id, nome: P[id].nome, t, q: 1, meia: meia ?? null, borda: "" });
    $("#aviso").textContent = `${P[id].nome} no pedido. Total ${reais(total())}.`; desenhar();
  };
  const dlg = $("#pedido"), abrir = () => { desenhar(); dlg.showModal(); document.documentElement.style.overflow = "hidden"; };
  $("#abrir").onclick = $("#abrir2").onclick = abrir; $("#fechar").onclick = () => dlg.close();
  dlg.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  $("#linhas").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if ("ir" in b.dataset) { dlg.close(); $("#cardapio").scrollIntoView(); return; }
    const x = cesta[b.dataset.i], d = +b.dataset.d; x.q = d ? x.q + d : 0;
    if (x.q < 1) cesta.splice(b.dataset.i, 1);
    desenhar(); ($(`#${b.id || "nada"}`) || $("#fechar")).focus();
  });
  $("#linhas").addEventListener("change", e => {
    const s = e.target, x = cesta[s.dataset.i];
    x[s.dataset.c] = s.dataset.c === "meia" ? (s.value === "" ? null : +s.value) : s.value; desenhar(); $(`#${s.id}`).focus();
  });
  $("#dados").addEventListener("input", resumo);

  // A foto da pizza voa até o botão do pedido
  const calmo = matchMedia("(prefers-reduced-motion:reduce)");
  const voar = b => {
    const p = P[b.dataset.p]; if (calmo.matches || !p.pizza || !p.foto) return;
    const de = (b.closest(".item")?.querySelector("img") || b).getBoundingClientRect(), ate = $("#conta").getBoundingClientRect(), i = new Image();
    i.src = `img/pizzas/${arq(p.nome)}.webp`; i.alt = ""; i.className = "voa"; i.style.cssText = `left:${de.left + de.width / 2 - 46}px;top:${de.top + de.height / 2 - 46}px`; document.body.append(i);
    const x = ate.left + ate.width / 2 - de.left - de.width / 2, y = ate.top + ate.height / 2 - de.top - de.height / 2;
    i.animate([{ transform: "none" }, { transform: `translate(${x * .45}px,${y * .45 - 90}px) rotate(200deg) scale(1.05)`, offset: .45 }, { transform: `translate(${x}px,${y}px) rotate(400deg) scale(.2)`, opacity: .6 }], { duration: 750, easing: "cubic-bezier(.4,0,.3,1)" }).onfinish = () => { i.remove(); $("#conta").animate([{ transform: "scale(1.6)" }, { transform: "none" }], 260); };
  };

  // ---------- Botões de preço (capa e cardápio) ----------
  const botoes = p => Object.entries(p.precos).map(([t, v]) => `<button type="button" data-p="${p.id}" data-t="${t}" aria-label="Pôr no pedido: ${esc(p.nome)}${p.pizza ? `, ${TAM[t]}` : ""}, ${reais(v)}">${t === "M" || t === "G" ? `<small>${t}</small>` : ""}${reais(v).replace("R$ ", p.precos.M ? "" : "R$ ")}</button>`).join("");
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-p]"); if (!b) return;
    por(+b.dataset.p, b.dataset.t);
    document.dispatchEvent(new CustomEvent("dom:pedido", { detail: P[b.dataset.p].nome })); voar(b);
    if (!b.dataset.txt) b.dataset.txt = b.innerHTML;
    b.classList.add("foi"); b.textContent = "Foi!"; clearTimeout(b.espera);
    b.espera = setTimeout(() => { b.classList.remove("foi"); b.innerHTML = b.dataset.txt; }, 1100);
  });

  // ---------- Capa: a pizza que gira ----------
  const F = DOM.fatias.map(n => P.find(p => p.nome === n)), estreito = matchMedia("(max-width:800px)");
  let sel = 0, ang = 0;
  $("#gira").innerHTML = F.map((p, i) => `<button type="button" style="--i:${i}" data-f="${i}" aria-label="${esc(p.nome)}"><img src="img/fatias/${arq(p.nome)}.webp" width="490" height="640" alt="" draggable="false"></button>`).join("");
  const alvo = () => estreito.matches ? 180 : 270; // a fatia escolhida aponta para o texto
  const mostrar = i => {
    sel = (i + 8) % 8; const p = F[sel];
    ang += ((alvo() - sel * 45 - ang) % 360 + 540) % 360 - 180;
    $("#gira").style.setProperty("--ang", `${ang}deg`);
    $$("#gira button").forEach((b, k) => b.setAttribute("aria-pressed", k === sel));
    document.dispatchEvent(new CustomEvent("dom:fatia", { detail: sel }));
    $("#ficha").innerHTML = `<div class="troca"><h2>${esc(p.nome)}</h2><button type="button" data-g="-1" aria-label="Sabor anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button><button type="button" data-g="1" aria-label="Próximo sabor"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg></button></div><p>${esc(p.texto)}.</p><div class="precos">${Object.entries(p.precos).map(([t, v], k) => `<button type="button" class="bt ${k ? "o" : "am"}" data-p="${p.id}" data-t="${t}" aria-label="Pôr no pedido: ${esc(p.nome)}, ${TAM[t]}, ${reais(v)}">${t === "M" ? "Média" : "Grande"}, ${reais(v)}</button>`).join("")}</div>`;
  };
  window.domCapa = { mostrar, sel: () => sel };
  const arruma = () => { (estreito.matches ? $(".capa .c") : $(".capa .c>div")).append($("#ficha")); mostrar(sel); };
  estreito.addEventListener("change", arruma); arruma();
  $("#ficha").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b) { const g = b.dataset.g; mostrar(sel + +g); $(`#ficha [data-g="${g}"]`).focus(); $("#aviso").textContent = F[sel].nome; } });
  // Arrastar gira; toque simples escolhe a fatia
  const roda = $("#roda"); let pega = null;
  const grau = e => { const b = roda.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
  roda.addEventListener("pointerdown", e => { pega = { a: grau(e), base: ang, soma: 0, mexeu: false }; });
  addEventListener("pointermove", e => {
    if (!pega) return;
    const a = grau(e); pega.soma += ((a - pega.a) % 360 + 540) % 360 - 180; pega.a = a;
    if (Math.abs(pega.soma) > 5) pega.mexeu = true;
    if (pega.mexeu) { $("#gira").classList.add("livre"); ang = pega.base + pega.soma; $("#gira").style.setProperty("--ang", `${ang}deg`); }
  });
  let arrastou = false;
  const solta = () => { if (!pega) return; $("#gira").classList.remove("livre"); arrastou = pega.mexeu; if (arrastou) { mostrar(Math.round((alvo() - ang) / 45) % 8); setTimeout(() => { arrastou = false; }, 60); } pega = null; };
  addEventListener("pointerup", solta); addEventListener("pointercancel", solta);
  $("#gira").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (b && !arrastou) { mostrar(+b.dataset.f); $("#aviso").textContent = F[sel].nome; } });

  // ---------- Cardápio ----------
  let cat = CATS[0];
  const limpo = s => arq(s).replaceAll("-", " ");
  const item = p => `<div class="item${p.pizza ? "" : " lisa"}">${p.pizza ? p.foto ? `<img src="img/pizzas/${arq(p.nome)}.webp" width="192" height="192" loading="lazy" alt="">` : `<div class="sem"><img src="img/fatia-logo.png" alt=""></div>` : ""}<div><b>${esc(p.nome)}</b>${p.texto ? `<span>${esc(p.texto)}</span>` : ""}</div><div class="mais">${botoes(p)}</div></div>`;
  $("#abas").innerHTML = CATS.map((c, i) => `<button type="button" id="aba-${i}">${c}</button>`).join("");
  const listar = () => {
    const q = limpo($("#busca").value).trim(), acha = q ? P.filter(p => q.split(" ").every(w => limpo(`${p.nome} ${p.texto}`).includes(w))) : P.filter(p => p.cat === cat);
    $$("#abas button").forEach((b, i) => b.setAttribute("aria-pressed", !q && CATS[i] === cat));
    $("#itens").innerHTML = acha.length ? q ? CATS.map(c => { const l = acha.filter(p => p.cat === c); return l.length ? `<h3>${c}</h3>${l.map(item).join("")}` : ""; }).join("") : acha.map(item).join("") : `<p class="vazio">Nada com “${esc($("#busca").value)}”. Tente um ingrediente, como bacon, catupiry ou morango.</p>`;
  };
  $("#abas").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; cat = b.textContent; $("#busca").value = ""; listar(); if ($(".abas").getBoundingClientRect().top < 90) $("#itens").scrollIntoView({ block: "start" }); });
  $("#busca").addEventListener("input", listar); listar();

  // ---------- Semana, festa e contatos ----------
  $("#promos").innerHTML = Object.entries(DOM.promocoes).map(([d, [n, t]]) => `<li>${+d === hoje ? "<mark>É hoje</mark>" : ""}<h3>${esc(n)}</h3><p>${esc(t)}</p></li>`).join("");
  $("#zap-promo").href = zap("Olá! Quais são as condições das promoções desta semana?");
  $("#zap-oi").href = zap("Olá! Vi o site da Dom Machado.");
  const festa = () => {
    const d = $("#dia").value, m = $("#motivo").value.trim();
    $("#zap-festa").href = zap(`Olá! Quero um orçamento de rodízio para ${$("#pessoas").value || "?"} pessoas, ${$("#onde").value}, ${d ? `no dia ${d.split("-").reverse().join("/")}` : "com data a combinar"}${m ? `, para ${m}` : ""}.`);
  };
  $(".frase").addEventListener("input", festa); festa(); desenhar();
}
