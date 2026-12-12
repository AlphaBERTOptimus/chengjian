/** A small robots.txt parser. Longest matching user-agent, then longest path. Allow wins a tie. */

function patternToRegExp(pattern) {
  let source = "^";
  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i];
    if (ch === "*") source += ".*";
    else if (ch === "$" && i === pattern.length - 1) source += "$";
    else source += ch.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(source);
}

export function parseRobots(text) {
  const groups = [];
  const sitemaps = [];
  let current = null;
  const lines = String(text || "").split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i].split("#")[0].trim();
    if (!raw) {
      current = null;
      continue;
    }
    const match = raw.match(/^([^:]+):\s*(.*)$/);
    if (!match) continue;
    const key = match[1].trim().toLowerCase();
    const value = match[2].trim();
    if (key === "sitemap") {
      sitemaps.push({ value, line: i + 1 });
      continue;
    }
    if (key === "user-agent") {
      if (!current || current.rules.length) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value);
      continue;
    }
    if ((key === "allow" || key === "disallow") && current) {
      current.rules.push({ type: key, path: value, line: i + 1, text: lines[i].trim() });
    }
  }
  return { groups, sitemaps, uncertain: false };
}

export function ruleFor(robots, ua, path) {
  if (!robots || robots.uncertain) return { allowed: false, uncertain: true, rule: null };
  const name = String(ua || "").toLowerCase();
  let best = null;
  let bestLen = -1;
  for (const group of robots.groups || []) {
    for (const agent of group.agents) {
      const token = agent.toLowerCase();
      if (token === "*") {
        if (bestLen < 0) {
          best = group;
          bestLen = 0;
        }
      } else if (token && name.startsWith(token) && token.length > bestLen) {
        best = group;
        bestLen = token.length;
      }
    }
  }
  if (!best) return { allowed: true, uncertain: false, rule: null };
  let winner = null;
  for (const rule of best.rules) {
    if (!rule.path) continue;
    if (!patternToRegExp(rule.path).test(path || "/")) continue;
    if (!winner || rule.path.length > winner.path.length) winner = rule;
    else if (rule.path.length === winner.path.length && rule.type === "allow" && winner.type !== "allow") winner = rule;
  }
  if (!winner || winner.type === "allow") return { allowed: true, uncertain: false, rule: winner };
  return { allowed: false, uncertain: false, rule: winner };
}

export function isAllowed(robots, ua, path) {
  return ruleFor(robots, ua, path).allowed && !ruleFor(robots, ua, path).uncertain;
}

export function blockedBots(robots, bots, path = "/") {
  if (!robots || robots.uncertain) return [];
  const hits = [];
  for (const bot of bots) {
    const result = ruleFor(robots, bot, path);
    if (!result.allowed && result.rule) {
      hits.push({
        bot,
        line: result.rule.line,
        text: String(result.rule.text || "").slice(0, 180),
      });
    }
  }
  return hits;
}
