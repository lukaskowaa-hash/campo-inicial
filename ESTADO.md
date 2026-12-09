# Campo Inicial · Estado do projeto (ler primeiro)

Atualizado em 05/12/2026.

## O jogo
- ARPG isométrico de navegador, placeholder em preto e branco (arte vem depois, tudo é provisório). Mescla de MapleStory, Path of Exile, Last Epoch e Pokeidle.
- No ar: https://campo-inicial-kowa.vercel.app (GitHub lukaskowaa-hash/campo-inicial, branch main; cada push publica sozinho na Vercel). O GitHub é a versão oficial.
- Ligar: clique duas vezes em **Ligar Jogo.command** (porta 3001 + link da internet via cloudflared). Sozinho: abrir `index.html`. O progresso fica salvo no navegador.
- Código: `js/data.js` (todos os números, mapas, mobs, itens, NPCs, missões), `js/game.js` (lógica e desenho), `js/ui.js` (janelas, HUD, teclas), `server.js` (só serve arquivos).
- Teclas: WASD, clique/segurar ataca, Espaço dodge (mana), Q/E poções, F fala, C atributos, K skills, I inventário, J missões, M mapa, Z caça automática, 1/2 skills, R renasce.

## Capítulo 1 (nível 1 ao 30) — aplicado
Campo Inicial (1-5) → Trilha Sombria (5-10, Guarda: 65 kills, escolha de classe) → Covil do Rei (boss Rei Gosma, fase enfurecida nos últimos 20%) → Vila (Mercador com recompra, Ferreiro com estoque por nível, Baú, Pedra de Teleporte, Quadro do Mercado, 3 instrutores) → Bosque (10-15), Pântano I (15-20) → Pântano II (20-25), Ruínas (25-30). Missões só com o instrutor da própria classe. 4º portal fechado (capítulo 2).
Itens: qualidade Gasta/Comum/Boa/Excelente no nome, afixos pequenos só em armas, perfis de classe em macacão/luvas/botas, capacete igual para todos; inventário 12×5 estilo PoE com tamanhos; qualquer classe equipa tudo, skills pedem a arma da classe.
Skills gerais (Esquiva, Regen de Vida, Regen de Mana): 1 ponto por nível do 2 ao 10, máx. 5. Dodge custa 10 de mana (−1 por ponto extra de Esquiva), recarga 0,5 s.

## Pendente / em espera
1. Balanceamento do capítulo 1: mobs de cada mapa (hoje são Gosmas placeholder com números provisórios), tempo até o nível 30, tempo em cada mapa.
2. Online: grupo (até 4, bônus 12/30/40%, janela de 5 níveis), troca direta, casa de leilão (taxa 15%). O Quadro do Mercado só avisa por enquanto.
3. 2º job (instrutores no nível 30) — falta desenhar.
4. Arte: tudo é placeholder; nada gerado ainda.

## 07/12/2026
- Cidade é um hub: o Guia de Caçadas leva para cada mapa (10 s de contagem). Pedra de Teleporte e portais da cidade saíram.
- Pendente para o online: grupo viajando junto, contador real de jogadores, regra de crédito (EXP por dano, drop para quem deu mais dano).

## 09/12/2026 · Fase 1 do Inferno
- O plano e o roadmap estão no doc "Inferno · Plano e Roadmap" (claude.ai). Pilares aprovados.
- Jogo idle em primeiro lugar: o automático roda com a aba escondida e é o modo principal.
- Próximo: fase 2 (arte no Pixel Lab; a conta lukaskowaa@gmail.com está sem assinatura ativa) e o GDD curto da fatia vertical (economia, falas do tutorial).
