#!/bin/bash
# Clique duas vezes: liga o Campo Inicial e cria o link da internet. Feche a janela para desligar tudo.
# Usa a porta 3001 e só desliga o que ele mesmo ligou (o D-0 pode ficar ligado junto).
cd "$(dirname "$0")" || exit 1
pausa() { echo; read -n 1 -s -r -p "Aperte qualquer tecla para fechar"; exit 1; }
for f in .servidor.pid .tunel.pid; do [ -f "$f" ] && kill "$(cat "$f")" 2>/dev/null; rm -f "$f"; done
command -v node >/dev/null 2>&1 || { echo "O Node.js não está instalado. Instale em https://nodejs.org e tente de novo."; pausa; }
if ! command -v cloudflared >/dev/null 2>&1; then
  command -v brew >/dev/null 2>&1 || { echo "Falta o Homebrew para instalar o cloudflared. Veja https://brew.sh e tente de novo."; pausa; }
  echo "Instalando o cloudflared (só na primeira vez)..."; brew install cloudflared || pausa
fi
rm -f .link.txt .tunel.log
PORT=3001 node server.js > .servidor.log 2>&1 &
SERV=$!; echo $SERV > .servidor.pid
sleep 1
cloudflared tunnel --url http://localhost:3001 > .tunel.log 2>&1 &
TUN=$!; echo $TUN > .tunel.pid
trap 'kill $SERV $TUN 2>/dev/null; rm -f .servidor.pid .tunel.pid; exit' INT TERM EXIT
echo "Criando o link..."
LINK=""
for i in $(seq 1 40); do
  LINK=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' .tunel.log | head -1)
  [ -n "$LINK" ] && break; sleep 1
done
echo "=============================================="
if [ -n "$LINK" ]; then
  echo "$LINK" > .link.txt; printf "%s" "$LINK" | pbcopy
  echo " LINK DA INTERNET (já copiado):"
  echo "   $LINK"
else
  echo " Não consegui criar o link da internet. Veja o arquivo .tunel.log nesta pasta."
fi
echo " Você joga em: http://localhost:3001"
( sleep 1; open "http://localhost:3001" ) &
echo "=============================================="
echo " Deixe esta janela aberta. Feche-a para desligar o jogo e o link."
wait $SERV
