#!/bin/bash
# 等 sqlservr 起来后执行 init SQL(幂等)
set -u

SA_PWD="${MSSQL_SA_PASSWORD:-Pass@word1}"
SQLCMD=/opt/mssql-tools18/bin/sqlcmd
if [ ! -x "$SQLCMD" ]; then SQLCMD=/opt/mssql-tools/bin/sqlcmd; fi

echo "[init] waiting for SQL Server to be ready..."
for i in $(seq 1 60); do
  if "$SQLCMD" -S localhost -U sa -P "$SA_PWD" -C -l 3 -Q "SELECT 1" > /dev/null 2>&1; then
    break
  fi
  sleep 2
done

if ! "$SQLCMD" -S localhost -U sa -P "$SA_PWD" -C -Q "SELECT 1" > /dev/null 2>&1; then
  echo "[init] SQL Server not reachable, abort init"
  exit 0
fi

echo "[init] running mssql-init.sql"
if "$SQLCMD" -S localhost -U sa -P "$SA_PWD" -C -i /init/mssql-init.sql; then
  echo "[init] done"
else
  echo "[init] init failed (non-fatal)"
fi
