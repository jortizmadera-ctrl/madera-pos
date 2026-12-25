/* Madera POS · the first page as a short ad: one slide for each thing it does, pushed in from above or from the left like a presentation, and the last one opens into the sign-in.
   Only the first page loads this file. Everything that moves changes only its position, its size or its transparency, so an iPhone keeps it smooth in Low Power Mode (no steps(), no linear(...), nothing that repaints).
   Tap: next. Tap on the left side: back. Hold: pause. Swipe sideways: next or back. Swipe up: sign in. Keys: arrows, space and Escape. */
const LANGS = ["en", "es", "fr", "pt"];
const W = {      /* the words, in English, Spanish, French and Portuguese */
  name: ["Madera POS in half a minute", "Madera POS en medio minuto", "Madera POS en une demi-minute", "Madera POS em meio minuto"],
  sign: ["Sign in", "Entrar", "Se connecter", "Entrar"], pause: ["Pause", "Pausar", "Mettre en pause", "Pausar"], play: ["Play", "Seguir", "Reprendre", "Continuar"], of: ["of", "de", "sur", "de"],
  h: { orders: [["Order in.", "Ticket out."], ["Entra la orden,", "sale el ticket."], ["Commande reçue,", "ticket sorti."], ["Entra o pedido,", "sai a comanda."]],
    tables: [["Split it.", "Move it.", "Join it."], ["Divídela.", "Muévela.", "Júntala."], ["On divise.", "On déplace.", "On réunit."], ["Divida.", "Mova.", "Junte."]],
    offline: [["No internet?", "No problem."], ["¿Sin internet?", "Sin problema."], ["Pas d’internet\u00a0?", "Pas de souci."], ["Sem internet?", "Sem problema."]],
    pickup: [["They order.", "You’re ready."], ["Ellos ordenan.", "Tú entregas."], ["Ils commandent.", "C’est prêt."], ["Eles pedem.", "Você entrega."]],
    team: [["The whole crew,", "on the clock."], ["Todo el equipo,", "a su hora."], ["Toute l’équipe,", "à l’heure."], ["A equipe toda,", "na hora."]],
    sales: [["Watch the night", "add up."], ["Mira cómo suma", "la noche."], ["La soirée", "s’additionne."], ["Veja a noite", "somar."]],
    open: [["Ready to open?"], ["¿Abrimos?"], ["On ouvre\u00a0?"], ["Vamos abrir?"]] },
  p: { orders: ["It shows up on the kitchen screen or prints in one tap.", "Aparece en la pantalla de cocina o se imprime con un toque.", "Il s’affiche sur l’écran de cuisine ou s’imprime d’une touche.", "Aparece na tela da cozinha ou é impressa com um toque."],
    tables: ["Tables and bar tabs without losing track.", "Mesas y cuentas de barra sin perderte.", "Tables et comptes du bar, sans s’y perdre.", "Mesas e contas do bar sem se perder."],
    offline: ["Keep selling. It catches up by itself.", "Sigue vendiendo. Se pone al día solo.", "Continuez à vendre. Tout se met à jour tout seul.", "Continue vendendo. Ele se atualiza sozinho."],
    pickup: ["Your own online ordering page and QR sign, with Madera Pickup.", "Tu propia página para ordenar en línea y tu letrero QR, con Madera Pickup.", "Votre propre page de commande en ligne et votre affiche QR, avec Madera Pickup.", "Sua própria página de pedidos on-line e sua placa QR, com o Madera Pickup."],
    team: ["Each person has a PIN, clocks in and out, and sees their tips.", "Cada persona tiene su PIN, marca entrada y salida, y ve sus propinas.", "Chacun a son code PIN, pointe à l’arrivée et au départ, et voit ses pourboires.", "Cada pessoa tem seu PIN, marca entrada e saída e vê suas gorjetas."],
    sales: ["Sales, drawer and IVU, ready at closing time.", "Ventas, caja e IVU, listos a la hora del cierre.", "Ventes, caisse et IVU, prêts à la fermeture.", "Vendas, caixa e IVU prontos na hora de fechar."],
    open: ["Sign in, or try it on this device first.", "Entra, o pruébalo primero en este dispositivo.", "Connectez-vous, ou essayez-le d’abord sur cet appareil.", "Entre, ou teste primeiro neste dispositivo."] },
  table: ["Table 7", "Mesa 7", "Table 7", "Mesa 7"], food: [["Mofongo", "Skirt steak", "Piña colada"], ["Mofongo", "Churrasco", "Piña colada"], ["Mofongo", "Bavette", "Piña colada"], ["Mofongo", "Churrasco", "Piña colada"]],
  note: ["no onion", "sin cebolla", "sans oignon", "sem cebola"], ready: ["Ready", "Listo", "Prêt", "Pronto"], off: ["Offline, still selling", "Sin internet, vendiendo", "Hors ligne, ça vend", "Off-line, vendendo"], on: ["Back online, all saved", "Volvió, todo guardado", "De retour, tout est là", "Voltou, tudo salvo"],
  menu: ["Menu", "Menú", "Menu", "Cardápio"], order: ["Order", "Ordenar", "Commander", "Pedir"], tonight: ["Tonight", "Esta noche", "Ce soir", "Esta noite"], drawer: ["Drawer", "Caja", "Caisse", "Caixa"], closed: ["Closed", "Cerrado", "Fermé", "Fechado"], open: ["Open", "Abierto", "Ouvert", "Aberto"]
};
const SLIDES = ["orders", "tables", "offline", "pickup", "team", "sales", "open"];
const SECS = { orders: 4.5, tables: 5, offline: 5.1, pickup: 4.9, team: 4.7, sales: 4.8, open: 3.7 };
const FROM = ["top", "left", "top", "left", "top", "left", "top", "left"];      /* where each one comes in from; the last is the sign-in page itself */
const EXT = { orders: [23, 109], tables: [18, 101], offline: [13, 103], pickup: [2, 95], team: [2, 104], sales: [-4, 102], open: [1, 96] };      /* the first and the last thing of each picture, from the top, so it sits in the middle of its room */
const SAY = { orders: [.38, 1.42], tables: [.4, 1.95, 2.95], offline: [.4, 1.75], pickup: [.4, 2.75], team: [.4, 1.6], sales: [.36, .78], open: [.95] };      /* when each line of the headline lands, on the beat of the picture */

/* ---- drawings: every size is in "u", a hundredth of the picture's side ---- */
const U = n => `calc(${n}*var(--u))`, I = "#2a0f02";
const B = (c, x, y, w, h, inner = "", st = "") => `<i class="${c}" style="left:${U(x)};top:${U(y)};width:${U(w)};height:${U(h)};${st}">${inner}</i>`;
const S = (w, h, d, c = "") => `<svg viewBox="0 0 ${w} ${h}"${c ? ` class="${c}"` : ""}>${d}</svg>`, L = `stroke="${I}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"`;
const eyes = (x, y, s) => B("ey", x, y, s * 2.24, s, `<i class="e"><i class="pu"></i></i><i class="e"><i class="pu"></i></i>`, `--e:${s}`);
const CHK = S(24, 24, `<path d="M4.5 12.5l5 5.2L19.5 6.8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, "ck");
const zig = (w, h, n, d) => { let p = `M.65 .65H${w - .65}V${h - d}`; const t = (w - 1.3) / n / 2; for (let i = 1; i <= n * 2; i++) p += `L${(w - .65 - t * i).toFixed(2)} ${i % 2 ? h - .8 : h - d}`; return p + "Z"; };
const PILON = S(30, 32, `<path d="M4 13C5 5 10 1.5 15 1.5S25 5 26 13z" fill="#f4c24a" ${L}/><path d="M10 7.5l2 1.5M17 5l1 2.2M20 10l1.8-1" fill="none" stroke="#a8641a" stroke-width="1.3" stroke-linecap="round"/><path d="M2 12.5h26l-3 9.5c-1 3-3 4-5 4.3l1 3h3V31H6v-1.7h3l1-3c-2-.3-4-1.3-5-4.3z" fill="#b8652a" ${L}/><path d="M5 17h20" stroke="#8a451a" stroke-width="1.3" stroke-linecap="round"/>`);
const COLADA = S(26, 36, `<path d="M15 12L20 1.2" stroke="#e23d28" stroke-width="2" stroke-linecap="round"/><path d="M4 11c2-4 16-4 18 0z" fill="#fff" ${L}/><path d="M4 11h18l-2 12c-.7 3.5-2.5 5-5 5.5V33h4v2H7v-2h4v-4.5c-2.5-.5-4.3-2-5-5.5z" fill="#fff3c4" ${L}/><path d="M20 12.5l5.3-6.3 .2 8z" fill="#ffc531" ${L}/><path d="M7 16h12l-1 6.5c-.5 2.5-2 3.5-5 3.5s-4.5-1-5-3.5z" fill="#ffe28a"/>`);
/* one wheel of the total, turned n digits: the small ones turn more, and the thousands turn once, when the hundreds go past nine, so the money only goes up */
const roll = (n, c = "") => `<b class="od${c}"><i style="--n:${n};--c:${n + 1}">${Array.from({ length: n + 1 }, (_, k) => `<u>${k % 10}</u>`).join("")}</i></b>`;
/* the crew: five people, each with their own hair, hat and shirt. [skin, shirt, what goes behind the head, what goes on it, what goes on the shirt] */
const HAIR = "#2f1509", CREW = {
  chef: ["#c98a55", "#fffdf7", "", `<path d="M9 14V9C2 9 1 0 9 .5 11-5 27-5 29 .5 37 0 36 9 29 9v5c-6-2-14-2-20 0z" fill="#fff" ${L}/><path d="M15 8V4M23 8V4" stroke="#d8cbb8" stroke-width="1.2" stroke-linecap="round"/>`, `<path d="M19 38v42" stroke="#d8cbb8" stroke-width="1.2"/><g fill="${I}"><circle cx="14" cy="47" r="1.2"/><circle cx="24" cy="47" r="1.2"/><circle cx="14" cy="55" r="1.2"/><circle cx="24" cy="55" r="1.2"/></g>`],
  bun: ["#f0c096", "#fff1de", `<circle cx="19" cy="3.5" r="5.5" fill="${HAIR}" ${L}/>`, `<path d="M7.5 20C5 8 11 6 19 6s14 2 11.5 14c-2-5-6-7-11.5-7s-9.5 2-11.5 7z" fill="${HAIR}" ${L}/>`, `<path d="M9 80V55c0-3 2-5 5-5h10c3 0 5 2 5 5v25z" fill="#1f8a4a" ${L}/><path d="M12 50l2-11M26 50l-2-11" stroke="${I}" stroke-width="1.3"/>`],
  cap: ["#7d4a28", "#ffc53d", "", `<path d="M7.5 15C7 6 12 3.5 19 3.5S31 6 30.5 15l9 1c1.5 .2 1.5 3 0 3H8.5c-1 0-1-2.5-1-4z" fill="#d63f1e" ${L}/>`, ""],
  curls: ["#a56a3f", "#35c9bf", `<g fill="${HAIR}" ${L}><circle cx="7.5" cy="15" r="6"/><circle cx="11" cy="7.5" r="6.5"/><circle cx="20" cy="4.5" r="6.5"/><circle cx="28.5" cy="8" r="6.5"/><circle cx="31" cy="16" r="6"/><circle cx="7.5" cy="23" r="5"/><circle cx="31" cy="23.5" r="5"/></g>`, `<path d="M9 15c3-5 17-5 20 0-1-6-4-8-10-8s-9 2-10 8z" fill="${HAIR}"/>`, ""],
  tail: ["#e3a877", "#6d7ff0", `<path d="M28 8c10-1 12 10 8 22-5-3-8-9-8-15z" fill="#8a3f16" ${L}/>`, `<path d="M7.5 20C5 8 11 5 19 5s14 3 11.5 15c-1-4-3-6-6-7-6 3-14 1-17 7z" fill="#8a3f16" ${L}/>`, ""] };
const person = ([skin, shirt, back, top, on]) => S(38, 80, `${back}<path d="M15 26h8v13h-8z" fill="${skin}" ${L}/><path d="M1 104V55C1 43 8 38.5 15 37.5c1 3 7 3 8 0 7 1 14 5.5 14 17.5v49z" fill="${shirt}" ${L}/>${on}<circle cx="19" cy="20" r="11.3" fill="${skin}" ${L}/>${top}<path d="M15.5 26.5c1.5 2 5.5 2 7 0" fill="none" stroke="${I}" stroke-width="1.4" stroke-linecap="round"/>`);
const BARS = [13, 21, 17, 28, 36, 46.5], BX = n => 5 + n * 15.2;      /* the night's sales, hour by hour */

const SCENE = {
  /* an order drops into the printer, the printer thinks, and the ticket comes out of its mouth */
  orders: t => B("oc", 36, 4, 28, 21, `<b>${t.table}</b><s></s><s></s>`) + B("pr", 12, 25, 76, 33, S(76, 33, `<rect x="13" y=".7" width="50" height="9" rx="3" fill="#8a451a" ${L}/><rect x="19" y="3.2" width="38" height="2.6" rx="1.3" fill="${I}"/><rect x=".7" y="6.5" width="74.6" height="25.8" rx="7" fill="#4a1f0c" ${L}/><rect x="6" y="25.5" width="64" height="4.5" rx="2.2" fill="#120500"/><circle cx="67" cy="13.5" r="1.8" fill="#7b3a1a"/>`) + B("led", 65.2, 11.7, 3.6, 3.6) + eyes(24.4, 9.6, 12.2))
    + B("cut", 19, 53, 62, 62, B("tk", 0, 0, 62, 55, S(62, 55, `<path d="${zig(62, 55, 7, 4)}" fill="#fffdf7" ${L}/>`) + `<div class="pa"><p class="hd"><b>${t.table}</b><em>8:42 PM</em></p><hr><p><s>2</s>${t.food[0]}</p><p><s>1</s>${t.food[1]} <small>${t.note}</small></p><p><s>3</s>${t.food[2]}</p></div>`)) + B("lip", 17, 51.6, 66, 2.6) + B("st", 58, 94, 28, 13.5, `<b>${t.ready}</b>`),
  /* a check splits in two, one half hops to the other table, the other half follows, and they are one check again */
  tables: () => [["ta", 1, 3], ["tz", 53, 7]].map(([c, x, n]) => B("tb " + c, x, 62, 46, 40, B("lg", 20.6, 6, 4.8, 28) + B("ft", 11, 33, 24, 4.4) + B("tp", 0, 0, 46, 8) + B("no", 16.5, 12, 13, 13, n))).join("")
    + B("bl k1", 8, 34, 32, 28, S(32, 28, `<path d="${zig(32, 28, 5, 3)}" fill="#fffdf7" ${L}/>`) + eyes(7.7, 4.2, 7.4) + "<b>$48.00</b>") + B("tear", 20, 28, 8, 38, S(8, 38, `<path d="M4 1L2 8l4 5-4 6 4 6-4 6 2 6" fill="none" stroke="#ffd766" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`))
    + [["ha", 2.5], ["hb", 25]].map(([c, x]) => B("hx " + c, x, 38, 21, 24, `<i class="hy"><i class="hs bl">${S(21, 24, `<path d="${zig(21, 24, 4, 2.6)}" fill="#fffdf7" ${L}/>`)}${eyes(4, 3.4, 5.8)}<b>$24.00</b></i></i>`)).join("")
    + B("ry", 44, 14, 64, 64, S(64, 64, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<path d="M32 7V${k % 2 ? 1.5 : -3}" transform="rotate(${k * 36} 32 32)" stroke="#ffd766" stroke-width="2.4" stroke-linecap="round"/>`).join(""))) + B("bl k2", 60, 34, 32, 28, S(32, 28, `<path d="${zig(32, 28, 5, 3)}" fill="#fffdf7" ${L}/>`) + eyes(7.7, 4.2, 7.4) + "<b>$48.00</b>"),
  /* the bars of the signal fall off; the dot looks around, shrugs, and keeps selling until they come back */
  offline: t => { const A = [[20, 1], [35, 2], [50, 3]].map(([r, n]) => { const q = r * Math.SQRT1_2; return [n, S(100, 100, `<path d="M${(50 - q).toFixed(2)} ${(75 - q).toFixed(2)}A${r} ${r} 0 0 1 ${(50 + q).toFixed(2)} ${(75 - q).toFixed(2)}" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/>`)]; });
    return A.map(([, s]) => B("gh", 0, 0, 100, 100, s)).join("") + B("rg", 38, 63, 24, 24) + A.map(([n, s]) => B("w w" + n, 0, 0, 100, 100, s)).join("") + [["c1", "+$12.00", 3, 42], ["c2", "+$8.50", 62, 36], ["c3", "+$31.00", 30, 14]].map(([c, s, x, y]) => B("cx " + c, x, y, 36, 13, `<i class="cy"><b>${s}</b></i>`)).join("")
      + B("dt", 38.5, 63.5, 23, 23, `<i class="dj">${eyes(3.1, 5.2, 7.6)}</i>`) + B("pl p1", 0, 91, 100, 11, `<b>${t.off}</b>`) + B("pl p2", 0, 91, 100, 11, `<b>${CHK}${t.on}</b>`); },
  /* two taps on the phone, the food jumps into the bag, and the bag is ready */
  pickup: t => B("ph", 5.5, 4, 46, 86, `<div class="sc"><b class="mn">${t.menu}</b><div class="rw r1"><i>${PILON}</i><span>${t.food[0]}</span></div><div class="rw r2"><i>${COLADA}</i><span>${t.food[2]}</span></div><div class="go"><b>${t.order}</b></div></div>` + B("rp q1", 8, 25, 12, 12) + B("rp q2", 8, 45, 12, 12) + B("rp q3", 17.5, 68.5, 12, 12) + B("fg", 8, 25, 12, 12))
    + B("hn", 63, 36, 26, 18, S(26, 18, `<path d="M3 18V10a10 9 0 0 1 20 0v8" fill="none" stroke="${I}" stroke-width="2.2" stroke-linecap="round"/>`)) + B("fx f1", 7, 21, 15, 16, `<i class="fy">${PILON}</i>`) + B("fx f2", 8, 39, 13, 18, `<i class="fy">${COLADA}</i>`)
    + B("bg", 54, 49, 44, 45, S(44, 45, `<path d="M2 1h40l-2.5 43h-35z" fill="#c98a45" ${L}/><path d="M2 1l5 4 5-4 5 4 5-4 5 4 5-4 5 4 5-4" fill="none" stroke="#8d5520" stroke-width="1.2" stroke-linejoin="round"/>`) + eyes(11.7, 9.5, 9.2) + B("sm", 16, 20, 12, 6, S(12, 6, `<path d="M1 1c2 4.5 8 4.5 10 0" fill="none" stroke="${I}" stroke-width="1.6" stroke-linecap="round"/>`)) + B("nm", 11, 28, 22, 13, "<b>27</b>") + B("ok", 29, -9, 17, 17, CHK)),
  /* the crew shows up one behind the other, everybody clocks in, and the tips land */
  team: () => B("crew", -20, -30, 140, 125, [["m5", 0, "tail"], ["m4", 62, "curls"], ["m3", 13, "cap"], ["m2", 49, "bun"], ["m1", 31, "chef"]].map(([c, x, h]) => B("m " + c, x + 20, (c === "m1" ? 34 : c < "m4" ? 25 : 16) + 30, 38, 80, `<i class="up"><i class="hp">${person(CREW[h])}${eyes(11.4, 17.6, 6.8)}</i></i>`)).join("")) + B("ct", -30, 94, 160, 9)
    + [["h1", 34, 13, "4:58"], ["h2", 66, 5, "5:00"], ["h3", 3, 5, "5:01"]].map(([c, x, y, s]) => B("ch " + c, x, y, 32, 12, `<b>${CHK}${s}</b>`)).join("") + [5, 26, 50, 74, 95].map((x, n) => B("cn", x - 5.5, 83.4, 11, 11, "<b>$</b>", `--n:${n}`)).join(""),
  /* the total rolls up while the hours climb, and a ball jumps from hour to hour to the top */
  sales: t => B("tot", 3, -3, 94, 38, `<small>${t.tonight}</small><strong>$${roll(1, " th")},${roll(12)}${roll(28)}${roll(34)}.${roll(35)}${roll(40)}</strong>`) + B("bars", 3, 30, 94, 70, BARS.map((h, n) => B("br", BX(n) - 3, 70 - h, 13, h + 14, "", `--n:${n}`)).join("")) + B("bs", 0, 99, 100, 2.4) + B("qx", 0, 0, 13, 13, `<i class="qy"><i class="qs">${eyes(.4, 2.2, 4.3)}</i></i>`) + B("tg g1", 5, 42, 34, 12, `<b>${CHK}IVU</b>`) + B("tg g2", 5, 56.5, 44, 12, `<b>${CHK}${t.drawer}</b>`),
  /* the wooden sign turns around */
  open: t => B("gl", -20, -10, 140, 110) + B("sw", 5, 3, 90, 96, B("cd", 0, 0, 90, 40, S(90, 40, `<path d="M45 1.5L12 39M45 1.5L78 39" fill="none" stroke="#e8c79a" stroke-width="1.7" stroke-linecap="round"/>`)) + `<i class="fl"><i class="bd ff"><b style="font-size:${U(Math.min(31, 79 / t.closed.length / .43))}">${t.closed}</b></i><i class="bd bb"><b style="font-size:${U(Math.min(31, 79 / t.open.length / .43))}">${t.open}</b></i></i>`) + B("nl", 47.5, 1.6, 5, 5)
};

/* ---- movement: one line of time per piece, in seconds from the moment its slide starts coming in: [second, transform, transparency, how it moves to the next one] ---- */
const EZ = { l: "linear", i: "cubic-bezier(.5,0,.9,.55)", o: "cubic-bezier(.12,.7,.3,1)", io: "cubic-bezier(.6,0,.2,1)", b: "cubic-bezier(.3,1.7,.45,1)", s: "cubic-bezier(.16,1,.3,1)" };
let KF = "", RL = "", KN = 0;
function T(sl, sel, fr) {
  const D = SECS[sl], n = "m" + KN++, op = fr.some(f => f[2] != null); let tf = "none", o = 1, last = 0; const f = fr[0][0] ? [[0, fr[0][1], fr[0][2]], ...fr] : fr;
  KF += `@keyframes ${n}{` + f.map(([t, a, b, e]) => { if (a != null) tf = a; if (b != null) o = b; last = t; return `${+(t / D * 100).toFixed(3)}%{transform:${tf};${op ? `opacity:${o};` : ""}${e ? `animation-timing-function:${EZ[e]}` : ""}}`; }).join("") + (last < D ? `100%{transform:${tf};${op ? `opacity:${o}` : ""}}` : "") + "}";
  RL += `.s-${sl}.on ${sel}{animation:${n} ${D}s linear both}`;
}
const pop = (t, r = "") => [[0, r + " scale(0)"], [t, r + " scale(0)", null, "b"], [t + .36, r + " scale(1)"]], out = (t, r = "") => [[t, r + " scale(1)", null, "i"], [t + .16, r + " scale(0)"]];
const squash = (t, a = 1.13, b = .82) => [[t, "scale(1)", null, "o"], [t + .07, `scale(${a},${b})`, null, "io"], [t + .19, `scale(${2 - a},${2 - b - .08})`, null, "io"], [t + .32, "scale(1)"]];
const blink = t => [[t, "scaleY(1)"], [t + .06, "scaleY(.08)"], [t + .15, "scaleY(1)"]], drift = (d = -30) => [[0, `translateX(${d}u)`, null, "o"], [.74, "translateX(2.6u)", null, "io"], [1, "translateX(0u)"]];

{ /* orders */
  const s = "orders", sh = []; for (let t = 1.74, k = 0; t < 2.92; t += .07, k++) sh.push([t, `translate(${k % 2 ? .5 : -.5}u,${k % 3 ? .25 : -.2}u)`]);
  T(s, ".oc", [[0, "translateY(-150u) rotate(-14deg)"], [.52, null, null, "i"], [1.06, "translateY(0u) rotate(0deg)"], [1.22, "translateY(-1.5u) rotate(0deg)", null, "io"], [1.46, "translateY(29u) rotate(0deg)"]]);
  T(s, ".pr", [[1.05, "translate(0u,0u)"], [1.11, "translate(0u,1.6u) scale(1.03,.95)"], [1.24, "translate(0u,-.4u) scale(.99,1.02)"], [1.4, "translate(0u,0u)"], [1.48, "translate(0u,1u) scale(1.05,.92)"], [1.6, "translate(0u,-.6u) scale(.98,1.04)"], [1.7, "translate(0u,0u)"], ...sh, [3, "translate(0u,0u)"], [3.24, "translate(0u,0u)"], [3.29, "translate(0u,.9u)"], [3.42, "translate(0u,0u)"]]);
  T(s, ".led", [[0, "none", 0], [1.5, null, 0], [1.51, null, 1], [1.68, null, 1], [1.69, null, 0], [1.8, null, 0], [1.81, null, 1]]);
  T(s, ".pr .pu", [[.3, "translate(0,0)"], [.5, "translate(0,-28%)"], [1.06, "translate(0,-22%)"], [1.44, "translate(0,28%)"], [2.95, null], [3.08, "translate(16%,24%)"], [3.7, null], [3.85, "translate(0,0)"]]);
  T(s, ".pr .ey", [[1.44, "scaleY(1)"], [1.52, "scaleY(1.14)"], [1.7, "scaleY(.52)"], [2.88, null], [2.98, "scaleY(1.1)"], [3.06, "scaleY(1)"], ...blink(3.95)]);
  T(s, ".tk", [[0, "translateY(-101%)"], [1.72, null, null, "io"], [1.95, "translateY(-74%)"], [2.03, null, null, "io"], [2.26, "translateY(-49%)"], [2.34, null, null, "io"], [2.57, "translateY(-23%)"], [2.65, null, null, "io"], [2.9, "translateY(1.6%)"], [3.02, "translateY(0%)"], [3.24, "translateY(0%)"], [3.29, "translateY(2.4%)"], [3.44, "translateY(0%)"]]);
  T(s, ".st", [[0, "rotate(-11deg) scale(3)", 0], [3.04, null, 0, "i"], [3.24, "rotate(-11deg) scale(.9)", 1], [3.34, "rotate(-11deg) scale(1.05)"], [3.44, "rotate(-11deg) scale(1)"]]);
}
{ /* tables */
  const s = "tables", sh = [0, 1, 2, 3, 4, 5].map(k => [1.3 + k * .045, `translateX(${k % 2 ? 1 : -1}u) scale(${1 + k * .012})`]);
  T(s, ".ta", [...drift(-34)]); T(s, ".tz", [...drift(-46), [2.6, "translateX(0u)"], [2.66, "translateX(0u) scale(1.03,.93)"], [2.78, "translateX(0u) scale(.99,1.03)"], [2.9, "translateX(0u) scale(1)"], [3.66, "translateX(0u) scale(1)"], [3.72, "translateX(0u) scale(1.05,.89)"], [3.86, "translateX(0u) scale(.98,1.04)"], [4, "translateX(0u) scale(1)"]]);
  T(s, ".k1", [[0, "translateY(-170u) rotate(14deg)", 1], [.44, null, 1, "i"], [.9, "translateY(0u)"], [.96, "scale(1.13,.8)"], [1.08, "scale(.94,1.08)"], [1.2, "scale(1)"], ...sh, [1.6, "scale(1.08)", 1], [1.601, null, 0]]);
  T(s, ".k1 .pu", [[.9, "translate(0,20%)"], [1.18, "translate(0,0)"], [1.28, "translate(-26%,10%)"], [1.42, "translate(26%,10%)"], [1.54, "translate(0,0)"]]);
  T(s, ".tear", [[0, "scaleY(0)", 1], [1.42, null, 1, "o"], [1.58, "scaleY(1)", 1], [1.66, null, 1], [1.76, "scaleY(1) scaleX(.2)", 0]]);
  T(s, ".ha", [[0, "translateX(9u)", 0], [1.6, null, 0], [1.601, null, 1, "b"], [1.94, "translateX(0u)"], [3.2, null, null, "l"], [3.68, "translateX(63u)", 1], [3.681, null, 0]]);
  T(s, ".hb", [[0, "translateX(-10u)", 0], [1.6, null, 0], [1.601, null, 1, "b"], [1.94, "translateX(0u)"], [2.18, null, null, "l"], [2.62, "translateX(40.5u)"], [3.68, null, 1], [3.681, null, 0]]);
  T(s, ".ha .hy", [[3.2, "translateY(0u)", null, "o"], [3.44, "translateY(-34u) rotate(-14deg)", null, "i"], [3.68, "translateY(0u)"]]);
  T(s, ".hb .hy", [[2.18, "translateY(0u)", null, "o"], [2.4, "translateY(-27u) rotate(12deg)", null, "i"], [2.62, "translateY(0u)"]]);
  T(s, ".ha .hs", [[1.6, "scale(.9)"], ...squash(1.72, 1.06, .93), [3.02, "scale(1)"], [3.16, "scale(1.16,.76)"], [3.26, "scale(.9,1.12)"], [3.6, "scale(1)"]]);
  T(s, ".hb .hs", [[1.6, "scale(.9)"], ...squash(1.72, 1.06, .93), [2.04, "scale(1)"], [2.14, "scale(1.16,.76)"], [2.24, "scale(.9,1.12)"], [2.54, "scale(1)"], ...squash(2.62, 1.16, .78)]);
  T(s, ".ha .pu", [[1.9, "translate(0,0)"], [2, "translate(26%,-8%)"], [2.4, "translate(26%,-26%)"], [2.65, "translate(28%,4%)"]]);
  T(s, ".hb .pu", [[1.9, "translate(0,0)"], [2, "translate(28%,4%)"], [2.75, null], [2.86, "translate(-28%,4%)"], [3.4, "translate(-24%,-24%)"], [3.62, "translate(0,-26%)"]]);
  T(s, ".ha .ey", blink(2.3)); T(s, ".no", [[0, "scale(1)", 1]]);
  T(s, ".ry", [[0, "scale(.3) rotate(0deg)", 0], [3.66, null, 0, "s"], [3.7, "scale(.45) rotate(2deg)", 1, "s"], [4.05, "scale(1) rotate(12deg)", 1], [4.45, "scale(1.12) rotate(18deg)", 0]]);
  T(s, ".k2", [[0, "scale(.7)", 0], [3.679, null, 0], [3.68, "scale(1.2,.74)", 1, "o"], [3.8, "scale(.92,1.14)", null, "io"], [3.93, "scale(1.05,.95)"], [4.06, "scale(1)"]]);
  T(s, ".k2 .ey", [[3.68, "scaleY(.3)"], [3.8, "scaleY(1.15)"], [3.95, "scaleY(1)"], ...blink(4.5)]);
}
{ /* offline */
  const s = "offline", hop = t => [[t, "scale(1)"], [t + .09, "scale(1.14,.8)", null, "o"], [t + .2, "translateY(-6u) scale(.92,1.1)", null, "i"], [t + .33, "translateY(0u) scale(1.09,.9)"], [t + .43, "scale(1)"]];
  [[3, .92, 24], [2, 1.12, -20], [1, 1.32, 16]].forEach(([n, t, r]) => T(s, ".w" + n, [[0, "none", 1], [t - .12, null], [t, "scale(1.04)", 1, "i"], [t + .62, `translateY(135u) rotate(${r}deg)`, 1], [t + .621, null, 0], [3.7 - n * .001 + (n - 1) * .13, "scale(.15)", 0], [3.7 + (n - 1) * .13 + .001, "scale(.15)", 1, "b"], [4.08 + (n - 1) * .13, "scale(1)", 1]]));
  T(s, ".dt .pu", [[.85, "translate(0,0)"], [.98, "translate(0,-28%)"], [1.32, null], [1.66, "translate(0,28%)"], [1.8, null], [1.88, "translate(-28%,4%)"], [2.02, null], [2.1, "translate(28%,4%)"], [2.22, null], [2.3, "translate(0,-24%)"], [3.6, null], [3.75, "translate(0,-28%)"], [4.35, null], [4.45, "translate(0,0)"]]);
  T(s, ".dt .ey", [...blink(1.72), [2.14, "scaleY(1)"], [2.2, "scaleY(.08)"], [2.28, "scaleY(1)"], [4.1, "scaleY(1)"], [4.2, "scaleY(1.12)"], [4.3, "scaleY(1)"], ...blink(4.66)]);
  T(s, ".dj", [...hop(2.24), ...hop(2.68), ...hop(3.12), ...hop(4)]);
  [["c1", 2.4, 29, 27, -7, 29, -36], ["c2", 2.84, -30, 33, 6, -30, -30], ["c3", 3.28, 2, 55, -3, 2, -10]].forEach(([c, t, x, y, r, x1, y1], k) => T(s, "." + c, [[0, `translate(${x}u,${y}u) scale(0)`, 1], [t, null, 1, "b"], [t + .4, `translate(0u,0u) scale(1) rotate(${r}deg)`], [4.06 + k * .1, null, 1, "i"], [4.36 + k * .1, `translate(${x1}u,${y1}u) scale(.12) rotate(${r}deg)`, 1], [4.361 + k * .1, null, 0]]));
  T(s, ".p1", [...pop(1.86), ...out(3.72)]); T(s, ".p2", pop(3.9));
  T(s, ".rg", [[0, "scale(1)", 0], [3.7, null, 0], [3.71, "scale(1)", .55, "o"], [4.6, "scale(8)", 0]]);
}
{ /* pickup */
  const s = "pickup", tap = t => [[t, "scale(.3)", 0], [t + .001, null, .9, "o"], [t + .4, "scale(1.7)", 0]];
  T(s, ".ph", [[0, "translateX(-34u) rotate(-5deg)", null, "o"], [.74, "translateX(2.4u) rotate(-5deg)", null, "io"], [1, "translateX(0u) rotate(-5deg)"], ...[1.14, 1.5, 1.88].flatMap(t => [[t, "translateX(0u) rotate(-5deg)"], [t + .06, "translateX(0u) rotate(-5deg) scale(.982)"], [t + .18, "translateX(0u) rotate(-5deg)"]]), [2.1, "translateX(0u) rotate(-5deg)"], [2.18, "translateY(1.4u) rotate(-5deg) scale(1.02,.98)"], [2.3, "translateY(-4u) rotate(-7deg)"], [2.5, "translateY(0u) rotate(-5deg)"]]);
  T(s, ".fg", [[0, "translate(38u,70u)", 0], [.78, null, 0], [.8, null, 1, "io"], [1.1, "translate(0u,0u)"], [1.14, "scale(.78)"], [1.24, "scale(1)", null, "io"], [1.46, "translate(0u,20u)"], [1.5, "translate(0u,20u) scale(.78)"], [1.6, "translate(0u,20u) scale(1)", null, "io"], [1.84, "translate(9.5u,43.5u)"], [1.88, "translate(9.5u,43.5u) scale(.78)"], [1.98, "translate(9.5u,43.5u) scale(1)", 1, "io"], [2.2, "translate(26u,72u)", 0]]);
  T(s, ".q1", tap(1.14)); T(s, ".q2", tap(1.5)); T(s, ".q3", tap(1.88)); T(s, ".r1 i", squash(1.16, 1.14, .86)); T(s, ".r2 i", squash(1.52, 1.14, .86));
  T(s, ".go", [[1.86, "scale(1)"], [1.92, "scale(.93)"], [2.04, "scale(1.03)"], [2.14, "scale(1)"]]);
  T(s, ".f1", [[0, "translateX(0u)", 0], [2.16, null, 0], [2.161, null, 1, "l"], [2.72, "translateX(61u)", 1], [2.721, null, 0]]); T(s, ".f1 .fy", [[2.16, "translateY(0u)", null, "o"], [2.42, "translateY(-24u) rotate(-16deg) scale(1.35)", null, "i"], [2.72, "translateY(37u) rotate(10deg)"]]);
  T(s, ".f2", [[0, "translateX(0u)", 0], [2.42, null, 0], [2.421, null, 1, "l"], [2.98, "translateX(62u)", 1], [2.981, null, 0]]); T(s, ".f2 .fy", [[2.42, "translateY(0u)", null, "o"], [2.7, "translateY(-40u) rotate(18deg) scale(1.35)", null, "i"], [2.98, "translateY(20u) rotate(-8deg)"]]);
  T(s, ".bg", [...drift(-50), ...squash(2.68, 1.07, .9), ...squash(3, 1.09, .86).slice(0, 3), [3.24, "scale(1.05,.93)", null, "o"], [3.42, "translateY(-9u) rotate(-3deg) scale(.97,1.04)", null, "i"], [3.6, "translateY(0u) scale(1.06,.92)"], [3.72, "scale(.99,1.02)"], [3.84, "scale(1)"]]);
  T(s, ".hn", [...drift(-50), ...squash(2.68, 1.02, .97), [3.24, "translateY(2u)", null, "o"], [3.42, "translateY(-10u) rotate(-3deg)", null, "i"], [3.6, "translateY(2.5u)"], [3.72, "translateY(-.6u)"], [3.84, "translateY(0u)"]]);
  T(s, ".bg .pu", [[.9, "translate(0,0)"], [1.05, "translate(-28%,-4%)"], [2.2, null], [2.42, "translate(-14%,-28%)"], [2.72, "translate(0,-28%)"], [3.1, null], [3.24, "translate(0,0)"]]);
  T(s, ".bg .ey", [...blink(1.62), [2.66, "scaleY(1)"], [2.72, "scaleY(.3)"], [2.84, "scaleY(1.1)"], [2.96, "scaleY(1)"], [3.02, "scaleY(.3)"], [3.16, "scaleY(1)"], ...blink(4.2)]);
  T(s, ".sm", pop(3.12)); T(s, ".nm", pop(3.3)); T(s, ".ok", [[0, "rotate(-50deg) scale(0)"], [3.42, null, null, "b"], [3.8, "rotate(0deg) scale(1)"]]);
}
{ /* team */
  const s = "team"; [["m1", .5], ["m2", .72], ["m3", .86], ["m4", 1.04], ["m5", 1.16]].forEach(([c, t], k) => {
    T(s, `.${c} .up`, [[0, "translateY(100%)"], [t, null, null, "o"], [t + .34, "translateY(-6%) scale(.96,1.05)", null, "io"], [t + .52, "translateY(1%) scale(1.03,.97)", null, "io"], [t + .68, "translateY(0%) scale(1)"]]);
    const j = [2.98, 3.2, 2.84, 3.32, 2.7][k]; T(s, `.${c} .hp`, [[j, "translateY(0u)"], [j + .07, "translateY(1u) scale(1.03,.96)", null, "o"], [j + .2, "translateY(-4.5u) scale(.98,1.03)", null, "i"], [j + .34, "translateY(0u) scale(1.02,.98)"], [j + .44, "translateY(0u) scale(1)"]]);
    T(s, `.${c} .pu`, [[1.55, "translate(0,0)"], [1.75, `translate(${[0, 18, -18, -10, 10][k]}%,-28%)`], [2.4, null], [2.56, "translate(0,28%)"], [3.5, null], [3.7, "translate(0,0)"]]); T(s, `.${c} .ey`, blink([4, 1.5, 3.9, 2.3, 4.1][k]));
  });
  [["h1", 1.72, -2], ["h2", 1.9, 4], ["h3", 2.08, -5]].forEach(([c, t, r]) => T(s, "." + c, pop(t, `rotate(${r}deg)`)));
  [2.38, 2.52, 2.66, 2.88, 3].forEach((t, n) => T(s, `.cn:nth-last-child(${5 - n})`, [[0, "translateY(-190u) rotateY(0deg)"], [t - .06, null, null, "i"], [t + .42, "translateY(0u) rotateY(540deg)", null, "o"], [t + .57, "translateY(-8u) rotateY(660deg)", null, "i"], [t + .72, "translateY(0u) rotateY(720deg)", null, "o"], [t + .79, "translateY(-1.6u) rotateY(720deg)", null, "i"], [t + .86, "translateY(0u) rotateY(720deg)"]]));
}
{ /* sales: the ball drops in and lands on each hour just as it stops growing */
  const s = "sales", at = n => 1.12 + n * .3, cx = n => BX(n) + 3.5 - 3, top = n => 100 - BARS[n] - 13.2, X = [[0, `translateX(${cx(0)}u)`]], Y = [[0, "translateY(-150u)"], [.66, null, null, "i"]], Q = [];
  BARS.forEach((h, n) => { X.push([at(n), `translateX(${cx(n)}u)`, null, "l"]); Y.push([at(n), `translateY(${top(n)}u)`, null, "o"]); if (n < 5) { const m = Math.min(top(n), top(n + 1)) - 8; Y.push([at(n) + .15, `translateY(${m}u)`, null, "i"]); } Q.push([at(n) - .02, `rotate(${n * 72}deg) scale(1)`], [at(n) + .05, `rotate(${n * 72}deg) scale(1.12,.86)`], [at(n) + .14, `rotate(${n * 72 + 30}deg) scale(1)`]); });
  const e = at(5), y = top(5); Y.push([e + .2, `translateY(${y - 13}u)`, null, "i"], [e + .4, `translateY(${y}u)`, null, "o"], [e + .5, `translateY(${y - 4}u)`, null, "i"], [e + .6, `translateY(${y}u)`]);
  Q.splice(Q.length - 1, 1, [e + .16, "rotate(400deg) scale(1)", null, "io"], [e + .4, "rotate(720deg) scale(1)"], [e + .45, "rotate(720deg) scale(1.14,.84)"], [e + .55, "rotate(720deg) scale(1)"]);
  T(s, ".qx", X); T(s, ".qy", Y); T(s, ".qs", Q); T(s, ".qs .ey", blink(3.9)); T(s, ".tot", [[0, "translateX(-26u)", null, "o"], [.74, "translateX(2.2u)", null, "io"], [1, "translateX(0u)"], [2.96, "scale(1)"], [3.04, "scale(1.045)"], [3.2, "scale(1)"]]);
  T(s, ".g1", pop(3.06, "rotate(-3deg)")); T(s, ".g2", pop(3.24, "rotate(2deg)"));
}
{ /* open */
  const s = "open"; T(s, ".sw", [[0, "translateY(-170u) rotate(0deg)"], [.26, null, null, "i"], [.72, "translateY(0u) rotate(0deg)", null, "o"], [.86, "translateY(-3u) rotate(5deg)", null, "io"], [1.12, "translateY(0u) rotate(-4deg)", null, "io"], [1.4, "rotate(2.4deg)", null, "io"], [1.66, "rotate(-1.2deg)", null, "io"], [1.86, "rotate(0deg)", null, "io"], [2.2, "rotate(-3deg)", null, "io"], [2.5, "rotate(2deg)", null, "io"], [2.78, "rotate(-1deg)", null, "io"], [3, "rotate(0deg)"]]);
  T(s, ".fl", [[1.62, "rotateX(0deg)", null, "io"], [2.14, "rotateX(-196deg)", null, "io"], [2.36, "rotateX(-172deg)", null, "io"], [2.54, "rotateX(-180deg)"]]);
  T(s, ".gl", [[0, "scale(.5)", 0], [1.9, null, 0, "o"], [2.4, "scale(1)", 1]]);
}

/* ---- how it looks. Colours from the kitchen and the bar: achiote, plátano, night, piña, flor de maga, sea, and the wood of the logo ---- */
const D = `"Barlow Condensed","Avenir Next Condensed","Arial Narrow","Roboto Condensed","sans-serif-condensed",sans-serif`, CSS = `
*,*::before,*::after{box-sizing:border-box}
.box{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;background:#230b00;color:#fff;font:400 16px/1.3 var(--font-body,"Inter",system-ui,sans-serif);text-align:left;touch-action:pinch-zoom;cursor:default;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;-webkit-text-size-adjust:100%;text-size-adjust:100%}
.box:focus{outline:0}.box.bye{background:none}i,b,s,u,em{font-style:normal;text-decoration:none}i{position:absolute;display:block}svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}
.hold *,.hold *::before,.hold *::after{animation-play-state:paused!important}
.bar{position:relative;z-index:3;display:flex;align-items:center;gap:2px;background:#230b00;padding:calc(env(safe-area-inset-top,0px) + 7px) max(14px,env(safe-area-inset-right,0px)) 13px max(18px,env(safe-area-inset-left,0px))}
@media (max-width:350px){.bar{padding-left:12px;padding-right:8px}.go2{padding:0 9px}}.wl{margin-right:auto;display:inline-flex;font:900 min(27px,7.9vw - 7.7px)/1.15 "MaderaWood",Montserrat,system-ui,sans-serif;letter-spacing:-.022em;white-space:nowrap;transform:scaleY(1.15);transform-origin:0 50%}.wl b{font-weight:900;background:var(--wood) 0 50%/100% 116%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;padding-right:.03em;margin-right:-.03em}.wl span{color:#12891f;margin-left:.012em}
button{-webkit-appearance:none;appearance:none;margin:0;border:0;background:none;color:#ffe9cc;font:inherit;min-width:44px;min-height:44px;cursor:pointer;touch-action:manipulation}button:focus-visible{outline:3px solid #ffc06b;outline-offset:2px}
.pz{position:relative;border-radius:50%}.pz svg{inset:11px;width:22px;height:22px}.pz,.go2{flex:none}.go2{border-radius:22px;font-size:min(16px,4.7vw);background:#ffe9cc;color:#2a0f02;font-weight:700;padding:0 clamp(11px,3.6vw,17px);white-space:nowrap}.go2:active{background:#ffd79d}
.segs{position:absolute;left:0;right:0;bottom:1px;display:flex;gap:4px;padding:0 max(14px,env(safe-area-inset-right,0px)) 0 max(18px,env(safe-area-inset-left,0px))}.segs i{position:relative;flex:1;height:4px;border-radius:2px;background:#5d4433;overflow:hidden}.segs b{position:absolute;inset:0;border-radius:2px;background:#f3b566;transform:translateX(-101%)}.segs .full b{transform:none}.segs .run b{animation:mrun var(--s) linear both}@keyframes mrun{from{transform:translateX(-101%)}to{transform:translateX(0%)}}
.fld{position:relative;flex:1 1 0;min-height:0;overflow:hidden}
.sd{position:absolute;inset:0;overflow:hidden;display:grid;grid-template:auto minmax(0,1fr) auto/minmax(0,1fr);background:var(--sb);color:var(--sf,#fff);--pl:max(20px,env(safe-area-inset-left,0px));--pr:max(20px,env(safe-area-inset-right,0px))}.sd[hidden]{display:none}
.hl{margin:0;padding:clamp(12px,2.4vh,28px) var(--pr) 0 var(--pl);font:700 calc(var(--h,60)*1px)/.93 ${D};letter-spacing:-.008em}.ln{display:block;overflow:hidden;white-space:nowrap;padding:.17em .06em .15em 0;margin:-.17em 0 -.15em}.ln span{display:inline-block;will-change:transform}
.on .ln span{animation:mlt .6s cubic-bezier(.18,1,.26,1) var(--t) both}.f-left.on .ln span{animation-name:mll}@keyframes mlt{from{transform:translateY(-152%) rotate(-4deg)}to{transform:translateY(0%) rotate(0deg)}}@keyframes mll{from{transform:translateX(-112%)}to{transform:translateX(0%)}}
.sub{grid-area:3/1;margin:0;padding:0 var(--pr) calc(env(safe-area-inset-bottom,0px) + clamp(16px,3vh,30px)) var(--pl);font-size:clamp(17px,4.7vw,25px);line-height:1.34;font-weight:500;text-wrap:balance}.sub span{display:block;max-width:27em}.on .sub span{animation:msu .55s cubic-bezier(.18,1,.26,1) .95s both}@keyframes msu{from{transform:translateY(16px);opacity:0}to{transform:translateY(0px);opacity:1}}
.hl,.sub{position:relative;z-index:1}.cell{position:relative;z-index:2;grid-area:2/1;min-width:0;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;pointer-events:none}.stg{position:relative;top:calc(var(--dy,0)*var(--u));flex:none;width:100u;height:100u;color:${I}}.bk{z-index:0}.sp{position:relative;width:144u;height:144u;flex:none;border-radius:50%;background:var(--ss)}
@media (min-aspect-ratio:1/1) and (min-width:600px){.sd{grid-template:minmax(0,1fr) auto auto minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr);--pl:max(5vw,env(safe-area-inset-left,0px))}.hl{grid-area:2/1;padding:0}.sub{grid-area:3/1;padding:clamp(10px,3vh,26px) 0 0;font-size:clamp(16px,1.75vw,27px)}.hl,.sub{padding-left:var(--pl)}.cell{grid-area:1/2/5/3}}
.s-orders{--sb:#c93a16;--ss:#d2431d}.s-tables{--sb:#0c6340;--ss:#0f7049}.s-offline{--sb:#131f47;--ss:#1b2b5e}.s-pickup{--sb:#f5b428;--ss:#ffc84a;--sf:${I}}.s-team{--sb:#a31c49;--ss:#b32754}.s-sales{--sb:#064d55;--ss:#095d66}.s-open{--sb:#230b00 radial-gradient(120% 60% at 50% 46%,#3a1604 0%,#230b00 75%);--ss:none}
.ey{display:flex;justify-content:space-between}.e{position:relative;width:calc(var(--e)*var(--u));height:calc(var(--e)*var(--u));border-radius:50%;background:#fff;border:.9u solid ${I};overflow:hidden}.pu{left:27%;top:27%;width:46%;height:46%;border-radius:50%;background:${I}}.pu::after{content:"";position:absolute;left:12%;top:12%;width:34%;height:34%;border-radius:50%;background:#fff}
.oc{background:#ffc53d;border:1.3u solid ${I};border-radius:3u;text-align:center;padding-top:2.7u}.oc b{display:block;font:700 7.6u/1 ${D}}.oc s{display:block;width:17u;height:1.7u;border-radius:1u;background:#8a5a10;margin:1.6u auto 0}.oc s+s{width:11u}
.pr,.tb,.bl,.hs,.dj,.bg,.hp,.up{transform-origin:50% 100%}.led{border-radius:50%;background:#46e676;box-shadow:0 0 2u .5u rgba(70,230,118,.6)}.cut{overflow:hidden}.lip{border-radius:1.3u;background:#8a451a;border:.7u solid ${I}}
.pa{position:absolute;left:5u;right:3.6u;top:5.6u;font:600 6.5u/1.24 ${D}}.pa p{margin:0;white-space:nowrap;transform-origin:0 60%}.mn,.rw span,.tot strong{transform-origin:0 50%}.pa .hd{display:flex;justify-content:space-between;align-items:baseline;line-height:1}.hd b{font-size:10.4u}.hd em{font-size:6u;color:#7a5a45}.pa hr{border:0;border-top:.7u dashed #a58a72;margin:1.9u 0 1.8u}.pa s{display:inline-block;width:5.4u;color:#b8330f}.pa small{font-size:.8em;color:#7a5a45}
.st{border:1.5u solid #0f7a1d;border-radius:2.6u;color:#0f7a1d;background:#fffdf7;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}.st b{font:700 10.6u/1 ${D}}
.tp,.ct{background:var(--wood) 50% 50%/auto 260%;border:1.3u solid ${I};border-radius:3.6u}.ct{background-size:101% auto}.lg,.ft{background:${I};border-radius:1.4u}.no{border-radius:50%;background:#fff3dc;border:1.3u solid ${I};display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;font:700 9u/1 ${D}}.hy,.hs{inset:0}
.bl b{position:absolute;left:.8u;right:.8u;bottom:5.2u;text-align:center;transform-origin:0 50%;font:700 10.8u/1 ${D}}.hs b{font-size:7.6u;bottom:4.7u}
.w,.gh{color:#fff2da;transform-origin:50% 75%}.gh{opacity:.12}.dj{inset:0;border-radius:50%;background:#fff2da}.rg{border-radius:50%;background:#6f9bff}.cy{inset:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}
.ch{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}.tg{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center start}.tg b{transform-origin:0 50%}.cx b,.ch b,.tg b,.pl b{display:flex;width:max-content;align-items:center;justify-content:center;gap:1.5u;height:12.4u;padding:0 4u;border-radius:6.4u;background:#fffdf7;border:1.2u solid ${I};color:${I};font:700 8.6u/1 ${D};white-space:nowrap}.cx b{color:#0f7a1d}.ch b svg,.tg b svg{color:#12891f}.pl{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center}.pl b{height:11.6u;font:600 6.1u/1 var(--font-body,"Inter",system-ui,sans-serif);background:#ffc53d}.p2 b{background:#0f7a1d;color:#fff}.ck{position:relative;inset:auto;width:1em;height:1em;flex:none}
.ph{background:${I};border-radius:7.6u}.sc{position:absolute;inset:1.8u;border-radius:6u;background:#fffaf0;overflow:hidden}.mn{position:absolute;left:4.4u;top:8.4u;font:700 10u/1 ${D}}.rw{position:absolute;left:2.6u;right:2.6u;top:20.6u;height:17.4u;border-radius:3.6u;background:#f5e4c6}.r2{top:40.6u}.rw i{left:1.7u;top:1.9u;width:14u;height:13.6u}.rw span{position:absolute;left:17.4u;right:.6u;top:0;bottom:0;display:flex;align-items:center;font:600 5.7u/1.02 ${D}}
.go{position:absolute;left:2.6u;right:2.6u;top:65.4u;height:14.4u;border-radius:4u;background:#12801e;color:#fff;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;font:700 8u/1 ${D}}.rp{border-radius:50%;border:1.3u solid ${I}}.fg{border-radius:50%;background:rgba(42,15,2,.36);border:1u solid rgba(255,255,255,.92)}.fy{inset:0}
.nm{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;background:#fffdf7;border:1.2u solid ${I};border-radius:2.4u;font:700 10u/1 ${D}}.ok{border-radius:50%;background:#12891f;border:1.3u solid ${I};color:#fff}.ok svg{inset:21%;width:58%;height:58%}
.crew{overflow:hidden}.up,.hp{inset:0}.cn{display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;border-radius:50%;background:#ffc53d;border:1.2u solid ${I};font:700 7.6u/1 ${D}}
.tot{background:#04292e;border:1.3u solid #021b1f;border-radius:5u;color:#fff}.tot small{position:absolute;left:5.4u;top:4u;font-size:5.4u;font-weight:600;line-height:1;color:#a7e3df}.tot strong{position:absolute;left:5u;bottom:2.6u;display:flex;font:700 21.5u/1 ${D}}.od{position:relative;width:1ch;height:1em;overflow:hidden}.od i{left:0;right:0;top:0}.od u{display:block;height:1em;text-align:center}
.on .od i{animation:mro 2.15s cubic-bezier(.3,.35,.25,1) .78s both}.on .th i{animation-duration:.2s;animation-delay:1.63s;animation-timing-function:ease-in-out}@keyframes mro{from{transform:translateY(0%)}to{transform:translateY(calc(var(--n)*-100%/var(--c)))}}.bars{overflow:hidden}.br{background:#35c9bf;border:1.3u solid ${I};border-radius:2.8u 2.8u 0 0}.br:last-child{background:#ffc53d}.on .br{animation:mba .46s cubic-bezier(.25,1.5,.5,1) calc(.7s + var(--n)*.3s) both}@keyframes mba{from{transform:translateY(102%)}to{transform:translateY(0%)}}
.bs{background:${I};border-radius:1.2u}.qy,.qs{inset:0}.qs{border-radius:50%;background:#ff7a3d;border:1.3u solid ${I}}
.gl{background:radial-gradient(closest-side,rgba(255,186,92,.55),rgba(255,186,92,0))}.sw{perspective:240u;transform-origin:50% 0}.fl{left:0;top:38u;width:90u;height:54u;transform-style:preserve-3d;-webkit-transform-style:preserve-3d}.bd{inset:0;border-radius:6u;background:var(--wood) 50% 50%/cover;border:1.8u solid ${I};display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;-webkit-backface-visibility:hidden;backface-visibility:hidden}.bd::after{content:"";position:absolute;inset:2u;border:.8u solid rgba(42,15,2,.5);border-radius:3.6u}.bd b{font:700 26u/1 ${D};color:${I}}.bb{transform:rotateX(180deg)}.bb b{color:#0b5a17}.nl{border-radius:50%;background:#e8c79a;border:.9u solid ${I}}
`, unit = s => s.replace(/(-?\d*\.?\d+)u\b/g, "calc($1*var(--u))");

/* ---- the player ---- */
const E = "cubic-bezier(.72,0,.13,1)", PUSH = 640, PZ = `<svg viewBox="0 0 22 22" fill="currentColor"><rect x="4" y="3" width="5" height="16" rx="1.6"/><rect x="13" y="3" width="5" height="16" rx="1.6"/></svg>`, PL = `<svg viewBox="0 0 22 22" fill="currentColor"><path d="M6 3.4c0-1 1-1.5 1.8-1L18.5 10c.7.500.7 1.5 0 2L7.8 19.6c-.8.500-1.8 0-1.8-1z"/></svg>`;
let live = null;
export const playing = () => !!live;
export function stop() { if (live) live.kill(); }
/* gate: the page's box · card: the sign-in page under the slides · lang · at: the slide to start on · done(how): called when the sign-in page is back, "end" or "skip" */
export function play({ gate, card, lang, at = 0, done }) {
  if (live) live.kill();
  const l = Math.max(0, LANGS.indexOf(lang)), t = {}; for (const k in W) if (k !== "h" && k !== "p") t[k] = W[k][l];
  const host = document.createElement("div"), N = SLIDES.length; host.style.cssText = "position:fixed;inset:0;z-index:9;display:block"; host.dataset.show = "1";
  const tex = getComputedStyle(gate.querySelector(".wlogo b") || gate).backgroundImage.match(/url\((["']?)data:[^)]+\)/); if (tex) host.style.setProperty("--wood", tex[0]);
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>${unit(CSS + KF)}${RL}</style><section class="box" tabindex="-1" aria-roledescription="carousel" aria-label="${t.name}"><div class="bar"><span class="wl" role="img" aria-label="Madera POS"><b>MADERA</b><span>POS</span></span><button type="button" class="pz"></button><button type="button" class="go2">${t.sign}</button><div class="segs" aria-hidden="true">${SLIDES.map(k => `<i style="--s:${SECS[k]}s"><b></b></i>`).join("")}</div></div>
    <div class="fld" aria-live="off">${SLIDES.map((k, i) => `<div class="sd s-${k} f-${FROM[i]}" role="group" aria-roledescription="slide" aria-label="${i + 1} ${t.of} ${N}" hidden><p class="hl">${W.h[k][l].map((x, n) => `<span class="ln"><span style="--t:${SAY[k][n]}s">${x}</span></span> `).join("")}</p><div class="cell bk" aria-hidden="true"><i class="sp"></i></div><div class="cell" aria-hidden="true"><div class="stg">${SCENE[k](t)}</div></div><p class="sub"><span>${W.p[k][l]}</span></p></div>`).join("")}</div></section>`;
  const $ = q => root.querySelector(q), box = $(".box"), bar = $(".bar"), fld = $(".fld"), pz = $(".pz"), sds = [...root.querySelectorAll(".sd")], segs = [...root.querySelectorAll(".segs i")];
  let n = -1, mv = [], over = false, mine = false, free = false, rest = false, held = false, dn = null, wt = 0;
  /* the words as big as they fit, and the picture as big as the room that is left */
  const pen = document.createElement("canvas").getContext("2d"), fit = i => { const s = sds[i]; if (!s || s.hidden) return; const f = fld.getBoundingClientRect(), wide = f.width >= 600 && innerWidth >= innerHeight, hl = s.querySelector(".hl"), c = getComputedStyle(hl); pen.font = `700 100px ${c.fontFamily}`;
    const ls = W.h[SLIDES[i]][l], em = Math.max(...ls.map(x => pen.measureText(x).width / 100 + .07)), room = (wide ? f.width / 2 : f.width - parseFloat(c.paddingRight)) - parseFloat(c.paddingLeft), h = Math.min(room / em, (wide ? .56 : .3) * f.height / ls.length / .93, wide ? 170 : f.width * .23);
    s.style.setProperty("--h", h.toFixed(2)); const r = s.querySelector(".cell").getBoundingClientRect(), [t0, t1] = EXT[SLIDES[i]]; s.style.setProperty("--u", Math.max(1, Math.min(r.width / (wide ? 112 : 100), r.height / (t1 - t0 + (wide ? 12 : 7)))).toFixed(3) + "px"); s.style.setProperty("--dy", 50 - (t0 + t1) / 2); squeeze(s); };
  const TX = [[".pa p", 0], [".st b", 2], [".go b", 4], [".mn", 6], [".rw span", 0], [".oc b", 2], [".bd b", 9], [".bl b", 2.4], [".tot strong", 10], [".pl b", 0], [".tg b", 0], [".ch b", 0], [".cx b", 0], [".nm b", 2]], squeeze = s => { const u = parseFloat(s.style.getPropertyValue("--u")); for (const [q, m] of TX) for (const e of s.querySelectorAll(q)) { e.style.transform = ""; const w = Math.max(e.scrollWidth, e.offsetWidth), room = (e.classList.contains("mn") ? e.offsetParent : e.parentElement).clientWidth - m * u; if (e.matches(".rw span") ? e.scrollWidth > e.clientWidth : w > room + .5) e.style.transform = `scale(${((e.matches(".rw span") ? e.clientWidth / e.scrollWidth : room / w) * .995).toFixed(3)})`; } };
  const ready = i => { const s = sds[i]; if (s && s.hidden) { s.hidden = false; s.style.transform = "translate3d(0,-300%,0)"; fit(i); } };
  const still = () => (mine && !free) || held || document.hidden, hold = () => box.classList.toggle("hold", still());      /* a slide that is on its way always lands; what waits is what happens on it */
  const name = () => { pz.innerHTML = mine ? PL : PZ; pz.setAttribute("aria-label", mine ? t.play : t.pause); fld.setAttribute("aria-live", mine ? "polite" : "off"); };
  const settle = () => { const m = mv; mv = []; m.forEach(a => { a.onfinish = null; a.cancel(); }); sds.forEach((s, i) => { if (i !== n) { s.hidden = true; s.classList.remove("on"); s.style.transform = ""; } }); };
  const to = (k, dir = 1) => {      /* while it is paused, a tap still brings the next slide in: its scene plays once and waits there */
    if (over) return; if (k >= N) return end("end"); free = mine; rest = false; if (mv.length) settle(); k = Math.max(0, k);
    const a = n >= 0 && n !== k ? sds[n] : null, b = sds[k], first = n < 0, ax = FROM[dir > 0 ? k : n] === "top" ? "Y" : "X", sg = dir > 0 ? -100 : 100;
    ready(k); b.style.transform = ""; b.classList.remove("on"); void b.offsetWidth; b.classList.add("on");
    segs.forEach((s, i) => { s.className = i < k ? "full" : ""; }); void segs[k].offsetWidth; segs[k].className = "run"; n = k;
    if (a || first) {
      const o = { duration: PUSH, easing: E, fill: "both" }; mv = [b.animate([{ transform: `translate${ax}(${sg}%)` }, { transform: `translate${ax}(0%)` }], o)]; if (a) mv.push(a.animate([{ transform: `translate${ax}(0%)` }, { transform: `translate${ax}(${-sg}%)` }], o));
      mv[0].onfinish = () => { settle(); ready(k + 1); };
    }
    hold();
  };
  /* the page itself is the last slide: it comes in from the left and pushes the slides away */
  const end = how => {
    if (over) return; over = true; if (mv.length) settle(); mine = held = false; box.classList.remove("hold"); box.classList.add("bye"); fld.style.pointerEvents = bar.style.pointerEvents = "none";
    card.inert = false; lock(false); scrollTo(0, 0); const o = { duration: PUSH + 60, easing: E, fill: "both" }, w = innerWidth;
    if (n >= 0) sds[n].animate([{ transform: "translateX(0%)" }, { transform: "translateX(100%)" }], o); bar.animate([{ transform: "translateY(0%)" }, { transform: "translateY(-110%)" }], { ...o, duration: 380 });
    gate.classList.add("ixin"); const c = card.animate([{ transform: `translateX(${-w}px)` }, { transform: "translateX(0px)" }], o); c.onfinish = () => { c.cancel(); kill(); scrollTo(0, 0); setTimeout(() => gate.classList.remove("ixin"), 1600); if (done) done(how); };
  };
  /* on a computer with a scroll bar at the side, the bar goes away while the slides play. Phones don't have one, and there nothing is touched */
  const lock = on => { const r = document.documentElement; if (!on) r.style.removeProperty("overflow"); else if (innerWidth > r.clientWidth) r.style.setProperty("overflow", "hidden", "important"); };
  const seen = () => { if (!over) hold(); }, size = () => { sds.forEach((s, i) => fit(i)); };
  const kill = () => { if (live !== me) return; live = null; over = true; document.removeEventListener("visibilitychange", seen); document.removeEventListener("keydown", keys, true); removeEventListener("resize", size); card.inert = false; lock(false); host.remove(); };
  root.addEventListener("animationend", e => { if (e.animationName !== "mrun" || over) return; if (mine) rest = true; else to(n + 1); });
  pz.onclick = () => { mine = !mine; free = false; name(); if (!mine && rest) to(n + 1); else hold(); }; $(".go2").onclick = () => end("skip");
  fld.addEventListener("pointerdown", e => { if (!e.isPrimary || e.button || over) return; dn = { x: e.clientX, y: e.clientY, h: setTimeout(() => { held = true; hold(); }, 200) }; try { fld.setPointerCapture(e.pointerId); } catch (x) {} });
  const up = (e, off) => { if (!dn) return; const d = dn, x = e.clientX - d.x, y = e.clientY - d.y, was = held; dn = null; clearTimeout(d.h); held = false; if (off) return hold(); if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) return x < 0 ? to(n + 1) : to(n - 1, -1); if (y < -50) return end("skip"); if (was || Math.abs(x) > 14 || Math.abs(y) > 14) return hold(); const r = fld.getBoundingClientRect(); if (d.x < r.left + r.width * .3) to(n - 1, -1); else to(n + 1); };
  fld.addEventListener("pointerup", e => up(e)); fld.addEventListener("pointercancel", e => up(e, true)); fld.addEventListener("contextmenu", e => e.preventDefault());
  box.addEventListener("wheel", e => { if (e.ctrlKey) return; e.preventDefault(); wt = e.deltaY > 0 ? wt + e.deltaY : 0; if (wt > 90) end("skip"); }, { passive: false });
  const keys = e => { if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, on = e.composedPath()[0]; if (k === "Escape") end("skip"); else if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") to(n + 1); else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") to(n - 1, -1); else if (k === " " && on.tagName !== "BUTTON") pz.click(); else return; e.preventDefault(); e.stopPropagation(); }; document.addEventListener("keydown", keys, true);
  const me = live = { kill, to, end }; document.addEventListener("visibilitychange", seen); addEventListener("resize", size); name();
  card.inert = true; lock(true); gate.appendChild(host); try { box.focus({ preventScroll: true }); } catch (e) {}
  /* the opening with the wood logo is the title slide: the first slide pushes it down and out. Without it (someone asked to watch), the bar drops in */
  const sp = document.getElementById("splash"), begin = () => { if (over) return; if (sp && sp.isConnected) { sp.style.transition = "none"; sp.style.opacity = "1"; sp.style.visibility = "visible"; sp.animate([{ transform: "translateY(0%)" }, { transform: "translateY(100%)" }], { duration: PUSH, easing: E, fill: "both" }); } else bar.animate([{ transform: "translateY(-105%)" }, { transform: "translateY(0%)" }], { duration: 460, easing: "cubic-bezier(.18,1,.26,1)", fill: "both" }); to(Math.min(N - 1, Math.max(0, at))); };
  const wait = () => { if (over) return; if (!sp || !sp.isConnected || sp.classList.contains("is-done")) return begin(); let go = () => { go = () => {}; mo.disconnect(); clearInterval(iv); begin(); }; const mo = new MutationObserver(() => { if (sp.classList.contains("is-done")) go(); }), iv = setInterval(() => { if (over || !sp.isConnected) go(); }, 200); mo.observe(sp, { attributes: true, attributeFilter: ["class"] }); };
  Promise.race([document.fonts ? document.fonts.load(`700 60px "Barlow Condensed"`).catch(() => {}) : 0, new Promise(r => setTimeout(r, 700))]).then(wait); if (document.fonts) for (const w of [600, 700]) document.fonts.load(`${w} 20px "Barlow Condensed"`).then(() => { if (!over) size(); }, () => {});
  return me;
}
export const slides = SLIDES;
