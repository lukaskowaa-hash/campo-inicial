'use strict';
/* ============================================================
   CAMPO INICIAL · dados do jogo (números, mapas, mobs, itens, missões)
   Tudo que é balanceamento mora aqui. Placeholders: nomes e números
   dos mapas 10-30 estão em espera para o balanceamento do capítulo 1.
   ============================================================ */

const BAL = {
  // EXP para passar do nível n (índice = nível), montada a partir do TEMPO (ver plano):
  // cap. 0 (1–10): ~15 min jogando; cap. 1 (10–30): ~7 dias com o automático ligado.
  // 10→11 leva ~2 h e cada nível seguinte +13,5% (o 29 leva ~22 h). Conta: tempo × 14 mobs/min (medido no automático em simulação acelerada) × EXP do mob do mapa.
  xpTable: [0, 15, 21, 27, 33, 36, 42, 48, 54, 60, ...Array.from({ length: 20 }, (_, i) => {
    const lv = 10 + i, min = 120 * Math.pow(1.135, i), mobXp = lv < 17 ? 12 : lv < 24 ? 18 : 24;
    return Math.round(min * 14 * mobXp / 10) * 10; })],
  lvCap: 30,                    // nível máximo deste lançamento
  hpBase: 40, hpPerLv: 4, hpPerPt: 5,
  mpBase: 40, mpPerLv: 2,
  regenHpBase: .01, regenHpPerPt: .006, oocDelay: 2, safeRegen: .06,   // área segura: descanso rápido (6%/s)     // % da vida por segundo, fora de combate
  regenMpBase: 1, regenMpPerPt: .8,                     // mana por segundo
  dashCost: 10, dashCostPerPt: 1, dashCd: .5, dashDist: 120, dashTime: .15,
  dmgEvery2Lv: 1, dmgPerPt: 1, critChance: .05, critMult: 1.6,
  apPerLv: 3, sspFrom: 2, sspTo: 10, gskMax: 5, spPerLv: 2, spOnJob: 1,
  ai: { chase: 160, back: 100, backRegen: .30, wander: 55, sight: 170, lose: 700, home: 1100, packCall: 200, roam: 160,
        lungeRange: 100, wind: .45, lungeSpeed: 470, lungeTime: .224, recover: .55, lungeCd: [1.0, 1.8], stick: [2, 4], touchCd: .6 },
  kbTouch: 60, kbLunge: 110, kbSword: 70, stunTouch: .18, stunLunge: .32,
  potNow: 10, potHot: 10, potHotT: 2, mpHeal: 20, potCd: 2, autoFlee: .30, autoBack: .80, lowHp: .30, magnet: 70, dropLife: 60,
  drop: { pot_hp: .04, pot_mp: .03, arma: .015, armadura: .03 },
  deathXpLoss: .05, zoom: 1.25,
  scrollChannel: 2.5, tpWait: 10,
  invW: 12, invH: 5, buyback: 10, shopSize: 12,
  autoUnlockMap: 'm2',   // o automático libera ao chegar no Vestíbulo
  groupBonus: [0, 0, .12, .30, .40], groupWindow: 5   // para o online (ainda não usado)
};

// ---------- classes e skills ----------
const CLS = {
  guerreiro: { name: 'Guerreiro', wpn: 'espada', hpLv: 3, desc: 'Espada · aguenta mais de perto', inst: 'Mestre Bruno' },
  cacador: { name: 'Caçador', wpn: 'arco', hpLv: 1, desc: 'Arco Curto · luta à distância', inst: 'Caçadora Iara' },
  ladino: { name: 'Ladino', wpn: 'adagas', hpLv: 0, desc: 'Adagas · rápido, frágil, debuffs', inst: 'Lis, a Sombra' }
};
// skills gerais (Aprendiz): 1 ponto por nível do 2 ao 10, máx. 5 cada
const GSK = [
  { id: 'esq', name: 'Esquiva', ic: '»', tip: l => l ? `Libera o dodge (Espaço) · custa ${BAL.dashCost - (l - 1) * BAL.dashCostPerPt} de mana` : 'Libera o dodge (Espaço)' },
  { id: 'rhp', name: 'Regen de Vida', ic: '+', tip: l => `+${(l * BAL.regenHpPerPt * 100).toFixed(1)}% da vida por segundo fora de combate` },
  { id: 'rmp', name: 'Regen de Mana', ic: '~', tip: l => `+${(l * BAL.regenMpPerPt).toFixed(1)} de mana por segundo` }
];
const SK = {
  guerreiro: [
    { id: 'pesado', name: 'Golpe Pesado', ic: 'P', key: '1', req: 10, max: 15, cd: l => 3, v: l => ({ mult: 1.6 + .07 * l }), tip: l => `${Math.round((1.6 + .07 * l) * 100)}% de dano em 1 alvo · recarga 3s` },
    { id: 'largo', name: 'Golpe Largo', ic: 'L', key: '2', req: 15, max: 10, cd: l => 4 - .1 * l, v: l => ({ mult: 1.1 + .04 * l, n: l >= 10 ? 3 : 2 }), tip: l => `${Math.round((1.1 + .04 * l) * 100)}% de dano em até ${l >= 10 ? 3 : 2} alvos · recarga ${(4 - .1 * l).toFixed(1)}s` },
    { id: 'pele', name: 'Pele Dura', ic: 'D', passive: true, req: 10, max: 15, v: l => ({ flat: l }), tip: l => `-${l} de dano em cada golpe recebido` }
  ],
  cacador: [
    { id: 'veneno', name: 'Flecha Envenenada', ic: 'V', key: '1', req: 10, max: 15, cd: l => 2.5, v: l => ({ pois: .7 + .07 * l }), tip: l => `flecha que estoura em veneno: ${Math.round((.7 + .07 * l) * 100)}% do dano em 3s nas Gosmas por perto · recarga 2.5s` },
    { id: 'empurrao', name: 'Empurrão', ic: 'E', key: '2', req: 15, max: 10, cd: l => 6 - .2 * l, v: l => ({ kb: 160 + 8 * l, stun: .6 + .04 * l }), tip: l => `chuta a Gosma colada ${160 + 8 * l}px para trás e atordoa ${(.6 + .04 * l).toFixed(1)}s · recarga ${(6 - .2 * l).toFixed(1)}s` },
    { id: 'falcao', name: 'Olho de Falcão', ic: 'O', passive: true, req: 10, max: 15, v: l => ({ crit: .015 * l }), tip: l => `+${(1.5 * l).toFixed(1)}% de chance de crítico` }
  ],
  ladino: [
    { id: 'duplo', name: 'Golpe Duplo', ic: '2', key: '1', req: 10, max: 15, cd: l => 1.2, v: l => ({ mult: .9 + .05 * l }), tip: l => `2 facadas de ${Math.round((.9 + .05 * l) * 100)}% · recarga 1.2s` },
    { id: 'desor', name: 'Desorientar', ic: '?', key: '2', req: 15, max: 10, cd: l => 12, v: l => ({ n: 1 + Math.floor(l / 3), t: 3 + .2 * l }), tip: l => `até ${1 + Math.floor(l / 3)} inimigos em volta: -20% de dano, +20% de dano recebido e sem bote por ${(3 + .2 * l).toFixed(1)}s · recarga 12s` },
    { id: 'reflexos', name: 'Reflexos', ic: 'R', passive: true, req: 10, max: 15, v: l => ({ dodge: .01 * l }), tip: l => `${l}% de chance de esquivar de um golpe` }
  ]
};

// ---------- itens ----------
// tamanho no inventário [largura, altura]
const SIZE = { arma: [2, 3], capacete: [2, 2], macacao: [2, 3], luvas: [2, 2], botas: [2, 2], pot_hp: [1, 1], pot_mp: [1, 1], perg: [1, 2] };
const EQUIP_SLOTS = ['arma', 'capacete', 'macacao', 'luvas', 'botas'];
const QUAL = ['Gasta', 'Comum', 'Boa', 'Excelente'];
const QUAL_G = { f: QUAL, m: ['Gasto', 'Comum', 'Bom', 'Excelente'], fp: ['Gastas', 'Comuns', 'Boas', 'Excelentes'], mp: ['Gastos', 'Comuns', 'Bons', 'Excelentes'] };
const QUAL_SELL = [.2, .6, 1, 1.6];      // revenda ao Mercador (× valor base)
const QUAL_BUY = [.6, 1, 1.8, 3];        // preço no Ferreiro (× valor base)
const AFX_CHANCE = [0, .05, .25, 1];     // chance de 1 afixo por qualidade (Excelente: quase sempre)
const AFX_TWO = .10;                     // Excelente: chance de 2 afixos
const AFX = {                            // afixos pequenos (só armas, por enquanto)
  crit: { name: 'crítico', v: .03, fmt: v => `+${Math.round(v * 100)}% de crítico` },
  vida: { name: 'vida', v: 5, fmt: v => `+${v} de vida` },
  vel: { name: 'velocidade de ataque', v: .05, fmt: v => `+${Math.round(v * 100)}% de velocidade de ataque` },
  esq: { name: 'esquiva', v: .02, fmt: v => `+${Math.round(v * 100)}% de esquiva` }
};
// atributos de equipamento: valor base de um item de nível 7
const STAT = {
  vida: { name: 'Vida', base: 10, fmt: v => `+${v} de vida` },
  defesa: { name: 'Defesa', base: 2, fmt: v => `-${v} de dano recebido` },
  mana: { name: 'Mana', base: 8, fmt: v => `+${v} de mana` },
  crit: { name: 'Crítico', base: .03, fmt: v => `+${(v * 100).toFixed(1)}% de crítico` },
  esq: { name: 'Esquiva', base: .03, fmt: v => `+${(v * 100).toFixed(1)}% de esquiva` },
  dano: { name: 'Dano', base: 2, fmt: v => `+${v} de dano` },
  vel: { name: 'Vel. de ataque', base: .06, fmt: v => `+${Math.round(v * 100)}% de velocidade de ataque` }
};
const BASES = {
  treino: { slot: 'arma', name: 'Espada de Treino', g: 'f', ic: '†', kind: 'melee', dmg: [6, 9], cd: .45, reach: 40, arc: .75, value: 20 },
  espada: { slot: 'arma', name: 'Espada', g: 'f', ic: '†', kind: 'melee', dmg: [8, 12], cd: .5, reach: 44, arc: .8, value: 100, cls: 'guerreiro' },
  arco: { slot: 'arma', name: 'Arco Curto', g: 'm', ic: ')', kind: 'bow', dmg: [10, 14], cd: .5, range: 330, speed: 600, value: 100, cls: 'cacador' },
  adagas: { slot: 'arma', name: 'Adagas', g: 'fp', ic: '‡', kind: 'melee', dmg: [4, 6], cd: .28, reach: 34, arc: .7, value: 100, cls: 'ladino' },
  capacete: { slot: 'capacete', name: 'Capacete', g: 'm', ic: '∩', value: 70, prof: { todos: ['vida', 'defesa'] } },
  macacao: { slot: 'macacao', name: 'Cota', g: 'f', ic: 'Ш', value: 90,
    prof: { guerreiro: ['vida', 'defesa'], cacador: ['mana', 'crit'], ladino: ['esq', 'crit', 'mana'] } },
  luvas: { slot: 'luvas', name: 'Luvas', g: 'fp', ic: 'ʍ', value: 70,
    prof: { guerreiro: ['dano', 'defesa'], cacador: ['vel', 'crit'], ladino: ['crit', 'esq'] } },
  botas: { slot: 'botas', name: 'Botas', g: 'fp', ic: 'ʟ', value: 70,
    prof: { guerreiro: ['defesa', 'vida'], cacador: ['esq', 'mana'], ladino: ['esq', 'crit'] } },
  pot_hp: { slot: 'pot_hp', name: 'Poção Vermelha', ic: '♥', value: 10, stack: 99, use: 'hp' },
  pot_mp: { slot: 'pot_mp', name: 'Poção Azul', ic: '♦', value: 12, stack: 99, use: 'mp' },
  perg: { slot: 'perg', name: 'Pergaminho da Vila', ic: '§', value: 40, stack: 20, use: 'perg' }
};
const ilvlMult = il => 1 + Math.max(0, il - 7) * .06;   // itens de mapas mais altos são mais fortes

// ---------- mobs (nomes do Inferno; a arte ainda é placeholder) ----------
// drop: tendência de arma do mob (a arma da sua classe ganha +15 pontos)
const MOBT = {
  gosma: { name: 'Perdido', lv: 1, hp: 30, touch: 5, lunge: 8, xp: 3, r: 11, gold: [1, 3], fill: '#fff', eye: '#000', drop: { espada: 1, arco: 1, adagas: 1 } },
  escura: { name: 'Porta-bandeira', lv: 6, hp: 55, touch: 7, lunge: 12, xp: 6, r: 13, gold: [2, 5], fill: '#4a4a4a', eye: '#fff', drop: { espada: 1, arco: 1, adagas: 2 } },
  musgo: { name: 'Colados', lv: 12, hp: 160, touch: 17, lunge: 27, xp: 12, r: 13, gold: [4, 8], fill: '#9bb08f', eye: '#000', drop: { espada: 1, arco: 2, adagas: 1 } },
  lodo: { name: 'Cata-vento', lv: 17, hp: 230, touch: 21, lunge: 34, xp: 18, r: 14, gold: [6, 11], fill: '#7d6b55', eye: '#fff', drop: { espada: 2, arco: 1, adagas: 1 } },
  lodo2: { name: 'Espelho-de-bolso', lv: 22, hp: 310, touch: 26, lunge: 42, xp: 24, r: 15, gold: [8, 14], fill: '#4f4234', eye: '#fff', drop: { espada: 1, arco: 1, adagas: 2 } },
  pedra: { name: 'Servo de Minos', lv: 27, hp: 400, touch: 30, lunge: 48, xp: 30, r: 15, gold: [10, 18], fill: '#9a9a9a', eye: '#000', drop: { espada: 2, arco: 1, adagas: 1 } },
  loba: { name: 'A Loba', lv: 5, hp: 300, touch: 7, lunge: 14, xp: 0, r: 26, gold: [40, 40], fill: '#6b6b6b', eye: '#fff', boss: true, gift: 'esq', drop: { espada: 1, arco: 1, adagas: 1 } },
  rei: { name: 'Caronte', lv: 10, hp: 700, touch: 12, lunge: 22, xp: 0, r: 34, gold: [150, 150], fill: '#2a2a2a', eye: '#fff', boss: true, drop: { espada: 1, arco: 1, adagas: 1 } },
  minos: { name: 'Minos', lv: 30, hp: 9000, touch: 40, lunge: 75, xp: 0, r: 38, gold: [900, 900], fill: '#3a2440', eye: '#fff', boss: true, drop: { espada: 1, arco: 1, adagas: 1 } }
};
const BOSS = { lungeRange: 300, wind: .9, lungeSpeed: 640, lungeTime: .5, lungeCd: [2.2, 3.2], enrage: .2, enrageMult: 1.4, chase: 110, respawn: 180, lineW: 46 };

// ---------- mapas ----------
// cols: [x inicial, passo] · rows: linhas dos grupos · size(f): [mín, máx] por grupo conforme avança (f de 0 a 1)
const MAPS = {
  m1: { name: 'Selva Escura', lv: '1-5', w: 3600, h: 1300, start: { x: 220, y: 650 }, safe: 380, mob: 'gosma', seed: 13, respawn: [25, 40],
    cols: [620, 420], rows: [300, 650, 1000], size: f => f < .35 ? [1, 2] : [2, 3], arena: { x: 3200, y: 650, r: 300 }, boss: 'loba',
    portals: [{ x: 3460, y: 650, to: 'm2', needBoss: true, label: 'Vestíbulo' }] },
  m2: { name: 'Vestíbulo dos Indiferentes', lv: '5-10', w: 3400, h: 1300, start: { x: 320, y: 650 }, safe: 450, mob: 'escura', seed: 5, respawn: [20, 35],
    cols: [800, 420], rows: [250, 650, 1050], size: f => [2, 3],
    npcs: [{ id: 'guarda', x: 470, y: 560 }],
    portals: [{ x: 110, y: 650, to: 'm1', arrive: { x: 2900, y: 650 }, label: 'Selva Escura' },
              { x: 3280, y: 650, to: 'm3', label: 'Margem do Aqueronte' }] },
  m3: { name: 'Margem do Aqueronte', lv: '10', w: 3000, h: 800, start: { x: 200, y: 400 }, safe: 400, mob: 'escura', seed: 21, respawn: [60, 90],
    cols: [800, 450], rows: [250, 550], size: f => f < .6 ? [1, 2] : [0, 0], arena: { x: 2550, y: 400, r: 330 }, boss: 'rei',
    portals: [{ x: 90, y: 400, to: 'm2', arrive: { x: 3100, y: 650 }, label: 'Vestíbulo' },
              { x: 2550, y: 400, to: 'vila', needBoss: true, label: 'Barca para o Limbo' }] },
  vila: { name: 'Limbo', lv: 'base', w: 1800, h: 1400, start: { x: 900, y: 1150 }, safe: 99999, city: true, seed: 3,
    npcs: [{ id: 'mercador', x: 600, y: 700 }, { id: 'ferreiro', x: 1200, y: 700 }, { id: 'bau', x: 760, y: 560 },
           { id: 'quadro', x: 1040, y: 560 }, { id: 'guia', x: 900, y: 900 },
           { id: 'inst_guerreiro', x: 500, y: 420 }, { id: 'inst_cacador', x: 900, y: 360 }, { id: 'inst_ladino', x: 1300, y: 420 }],
    portals: [] },
  bosque: { name: 'Rochedo de Minos', lv: '10-17', w: 4200, h: 1400, start: { x: 260, y: 700 }, safe: 600, mob: 'musgo', seed: 31, respawn: [60, 90],
    cols: [950, 500], rows: [200, 560, 920, 1250], size: f => [2, 3],
    portals: [{ x: 100, y: 700, to: 'vila', arrive: { x: 900, y: 1010 }, label: 'Limbo' }] },
  pantano1: { name: 'Vendaval', lv: '17-24', w: 4200, h: 1400, start: { x: 260, y: 700 }, safe: 600, mob: 'lodo', seed: 41, respawn: [60, 90],
    cols: [950, 500], rows: [200, 560, 920, 1250], size: f => [2, 3],
    portals: [{ x: 100, y: 700, to: 'vila', arrive: { x: 900, y: 1010 }, label: 'Limbo' }] },
  pantano2: { name: 'A Ruína', lv: '24-30', w: 4200, h: 1400, start: { x: 260, y: 700 }, safe: 600, mob: 'lodo2', seed: 51, respawn: [60, 90],
    cols: [950, 500], rows: [200, 560, 920, 1250], size: f => [2, 3],
    portals: [{ x: 100, y: 700, to: 'vila', arrive: { x: 900, y: 1010 }, label: 'Limbo' }] },
  ruinas: { name: 'Trono de Minos', lv: '30', w: 3000, h: 800, start: { x: 200, y: 400 }, safe: 400, mob: 'pedra', seed: 61, respawn: [60, 90],
    cols: [800, 450], rows: [250, 550], size: f => f < .6 ? [1, 2] : [0, 0], arena: { x: 2550, y: 400, r: 330 }, boss: 'minos',
    portals: [{ x: 90, y: 400, to: 'vila', arrive: { x: 900, y: 1010 }, label: 'Limbo' }] }
};
// mapa-múndi (M): posição de cada mapa no desenho e ligações
const WORLD = {
  m1: [80, 330], m2: [230, 330], m3: [380, 330], vila: [530, 330],
  bosque: [530, 170], pantano1: [680, 230], pantano2: [820, 230], ruinas: [680, 430], cap2: [530, 480]
};
const LINKS = [['m1', 'm2'], ['m2', 'm3'], ['m3', 'vila'], ['vila', 'bosque'], ['vila', 'pantano1'], ['vila', 'pantano2'], ['vila', 'ruinas'], ['vila', 'cap2']];

// ---------- Virgílio (o guia das fases) ----------
// como cada mapa entra na lista: 'visit' = chegar nele andando; número = nível mínimo
const GUIDE = [
  { id: 'm1', unlock: 'visit' }, { id: 'm2', unlock: 'visit', via: 'a Selva Escura' }, { id: 'm3', unlock: 'visit', via: 'o Vestíbulo' },
  { id: 'bosque', unlock: 10 }, { id: 'pantano1', unlock: 17 }, { id: 'pantano2', unlock: 24 }, { id: 'ruinas', unlock: 30 },
  { id: 'cap2', locked: '3º círculo, a Gula · em breve' }
];
const STYLE_TXT = { bote: 'param e dão um bote em linha (faixa vermelha)', gruda: 'grudam em você e batem de perto antes do bote' };

// ---------- NPCs ----------
const NPCS = {
  guarda: { name: 'Virgílio', look: 'guarda' },
  mercador: { name: 'Mercador', look: 'm', intro: 'Sou o Mercador. Compro o que você trouxer da caça e vendo poções e pergaminhos de volta para o Limbo. Vendeu sem querer? Eu guardo os últimos itens para você recomprar.', opens: 'mercador' },
  ferreiro: { name: 'Ferreiro', look: 'f', intro: 'Sou o Ferreiro. Tenho armas e equipamentos de todo tipo, e o estoque muda cada vez que você sobe de nível.', opens: 'ferreiro' },
  bau: { name: 'Baú', look: 'bau', intro: 'Seu baú pessoal. O que você guardar aqui fica seguro.', opens: 'bau' },
  quadro: { name: 'Quadro do Mercado', look: 'quadro', intro: 'O quadro do mercado entre jogadores (casa de leilão, taxa de 15%). Ele abre quando o jogo ficar online.' },
  guia: { name: 'Virgílio', look: 'pedra', intro: 'Daqui do Limbo eu te levo a cada círculo que você já pode enfrentar. Cada lugar tem o nível dos condenados, como eles atacam e o que costuma cair. Escolha e eu te guio até lá.', opens: 'guia' },
  inst_guerreiro: { name: 'Mestre Bruno', look: 'i', cls: 'guerreiro', intro: 'Sou Mestre Bruno, instrutor dos Guerreiros.' },
  inst_cacador: { name: 'Caçadora Iara', look: 'i', cls: 'cacador', intro: 'Sou Iara, instrutora dos Caçadores.' },
  inst_ladino: { name: 'Lis, a Sombra', look: 'i', cls: 'ladino', intro: 'Sou Lis, instrutora dos Ladinos.' }
};

// ---------- missões ----------
// texto por classe nas missões dos instrutores (todas as classes passam pelos mesmos mapas)
const QUESTS = {
  guarda: { giver: 'guarda', title: 'Os Indiferentes', kill: 'escura', n: 15, reward: { xpFrac: .5 }, desc: 'Derrote 15 Porta-bandeiras no Vestíbulo e volte a Virgílio.' },
  covil: { giver: 'guarda', title: 'A Barca de Caronte', kill: 'rei', n: 1, reward: {}, desc: 'Vá até a Margem do Aqueronte e vença Caronte. A barca te leva ao Limbo.' },
  inst1: { giver: 'inst', lv: 10, title: 'O Rochedo de Minos', kill: 'musgo', n: 40, reward: { xpFrac: .3, gold: 120 }, map: 'bosque',
    desc: { guerreiro: 'Os Colados giram presos para sempre. Mostre que aguenta o tranco: derrote 40 no Rochedo de Minos.', cacador: 'Treine a mira nos Colados do Rochedo de Minos: derrote 40.', ladino: 'Corte a fita que prende os Colados: derrote 40 no Rochedo de Minos.' } },
  inst2: { giver: 'inst', lv: 17, title: 'Dentro do Vendaval', kill: 'lodo', n: 50, reward: { xpFrac: .3, gold: 200 }, map: 'pantano1',
    desc: { guerreiro: 'Firme os pés contra o vento: derrote 50 Cata-ventos no Vendaval.', cacador: 'Atire contra o vento: derrote 50 Cata-ventos no Vendaval.', ladino: 'Use as rajadas a seu favor: derrote 50 Cata-ventos no Vendaval.' } },
  inst3: { giver: 'inst', lv: 24, title: 'A Ruína', kill: 'lodo2', n: 60, reward: { xpFrac: .3, gold: 300 }, map: 'pantano2',
    desc: { guerreiro: 'Quebre os Espelhos-de-bolso da Ruína: derrote 60.', cacador: 'Não deixe os Espelhos copiarem seus tiros: derrote 60 na Ruína.', ladino: 'Ataque pelas costas dos Espelhos: derrote 60 na Ruína.' } },
  inst4: { giver: 'inst', lv: 29, title: 'Diante de Minos', kill: 'minos', n: 1, reward: { xpFrac: 1, gold: 400 }, map: 'ruinas',
    desc: { guerreiro: 'Minos julga quem desce. Vá ao Trono de Minos e vença o juiz.', cacador: 'Minos julga quem desce. Vá ao Trono de Minos e vença o juiz.', ladino: 'Minos julga quem desce. Vá ao Trono de Minos e vença o juiz.' } },
  job2: { giver: 'inst', lv: 30, title: 'O Próximo Círculo', kill: null, n: 0, reward: {}, desc: 'A Gula, o 3º círculo, ainda está sendo preparada. Volte em breve.' }
};
const INST_CHAIN = ['inst1', 'inst2', 'inst3', 'inst4', 'job2'];
