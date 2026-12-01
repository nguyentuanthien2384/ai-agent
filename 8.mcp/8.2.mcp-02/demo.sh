#!/usr/bin/env bash
# demo.sh — chạy demo bài 1.3
# Dùng:  ./demo.sh stateless    → 2 instance + LB + client, giỏ hàng CHẠY
#        ./demo.sh session      → 2 instance kiểu cũ + LB + client, giỏ hàng VỠ
#        ./demo.sh stop         → dọn hết

set -u
cd "$(dirname "$0")/code"

stop() {
  for p in 3000 3001 3002; do lsof -ti:$p 2>/dev/null | xargs kill -9 2>/dev/null; done
  sleep 0.4
}

case "${1:-}" in
  stateless)
    stop
    rm -f /tmp/mcp-gio-hang.json
    PORT=3001 INSTANCE=A node gio-hang-server.mjs 2>/tmp/mcp-A.log &
    PORT=3002 INSTANCE=B node gio-hang-server.mjs 2>/tmp/mcp-B.log &
    node lb.mjs 2>/tmp/mcp-LB.log &
    sleep 1
    node client.mjs
    echo
    echo "─── log load balancer ───"
    cat /tmp/mcp-LB.log
    stop
    ;;

  session)
    stop
    PORT=3001 INSTANCE=A node doi-chung-session.mjs 2>/tmp/mcp-A.log &
    PORT=3002 INSTANCE=B node doi-chung-session.mjs 2>/tmp/mcp-B.log &
    node lb.mjs 2>/tmp/mcp-LB.log &
    sleep 1
    node doi-chung-client.mjs
    echo
    echo "─── log instance A ───"; cat /tmp/mcp-A.log
    echo "─── log instance B ───"; cat /tmp/mcp-B.log
    stop
    ;;

  stop) stop; echo "đã dọn" ;;

  *)
    echo "Dùng: ./demo.sh [stateless|session|stop]"
    echo "  stateless  — handle + kho dùng chung → CHẠY qua LB"
    echo "  session    — session trong RAM → VỠ qua LB"
    ;;
esac
