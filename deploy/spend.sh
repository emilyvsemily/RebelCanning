#!/usr/bin/env bash
# Show Azure spend: by resource group, then rebel-canning by service, then budgets.
#   deploy/spend.sh                  # month to date
#   deploy/spend.sh TheLastMonth     # or WeekToDate, BillingMonthToDate, ...
# Azure's billing data lags 8-24 hours. The Cost Management API is rate limited,
# so don't run this more than a few times a minute.
set -uo pipefail
TIMEFRAME="${1:-MonthToDate}"
SUB=$(az account show --query id -o tsv 2>/dev/null) || { echo "Not signed in. Run: az login" >&2; exit 1; }
URL="https://management.azure.com/subscriptions/$SUB/providers/Microsoft.CostManagement/query?api-version=2023-11-01"

# query <grouping dimension> [resource group filter]  -> prints JSON rows
query() {
  local filter=""
  [[ -n "${2:-}" ]] && filter=",\"filter\":{\"dimensions\":{\"name\":\"ResourceGroupName\",\"operator\":\"In\",\"values\":[\"$2\"]}}"
  local body="{\"type\":\"ActualCost\",\"timeframe\":\"$TIMEFRAME\",\"dataset\":{\"granularity\":\"None\",\"aggregation\":{\"total\":{\"name\":\"Cost\",\"function\":\"Sum\"}},\"grouping\":[{\"type\":\"Dimension\",\"name\":\"$1\"}]$filter}}"
  local out
  if ! out=$(az rest --method post --url "$URL" --body "$body" --query 'properties.rows' -o json 2>&1); then
    echo "  Couldn't get costs: $(grep -i -m1 'error\|throttl\|too many' <<<"$out")" >&2
    return 1
  fi
  sed -n '/^\[/,$p' <<<"$out" # drop any CLI warnings before the JSON
}

# table: reads JSON rows of [cost, name, currency] on stdin
table() {
  node -e '
    const rows = JSON.parse(require("fs").readFileSync(0, "utf8") || "[]");
    if (!rows.length) return console.log("  nothing billed yet");
    let total = 0, cur = "";
    for (const [cost, name, c] of rows.sort((a, b) => b[0] - a[0])) {
      total += cost; cur = c;
      console.log("  " + String(name || "(none)").padEnd(30) + cost.toFixed(2).padStart(9) + " " + c);
    }
    if (rows.length > 1) console.log("  " + "TOTAL".padEnd(30) + total.toFixed(2).padStart(9) + " " + cur);
  '
}

echo "== Spend ($TIMEFRAME) by resource group"
rows=$(query ResourceGroupName) && table <<<"$rows"

echo "== rebel-canning by service"
rows=$(query MeterCategory rebel-canning) && table <<<"$rows"

echo "== Budgets"
az consumption budget list --query '[].[name, amount, currentSpend.amount, timeGrain]' -o tsv 2>/dev/null |
  awk -F'\t' '{printf "  %-22s spent %s of %s (%s)\n", $1, $3, $2, $4} END{if(NR==0) print "  none"}'
