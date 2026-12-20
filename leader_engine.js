// 龙头战法面板 · 客户端渲染引擎（自动生成，勿手改）
var f2 = v => (Number(v) || 0).toFixed(2);
var yi = v => Math.round((Number(v) || 0) / 1e8 * 100) / 100;
var strategyText = function strategyText(emo) {
  if (!emo) return '—';
  const risk = emo.risk || 0;
  const pos = risk >= 60 ? '控仓≤3成 / 防守' : risk >= 45 ? '半仓 / 严选前排' : '7成+ / 积极试错';
  const focus = emo.oneRatio >= 0.4
    ? '回避一字加速（无换手介入点），只做前排换手龙分歧低吸'
    : '聚焦前排换手龙 + 题材确认期 2 板';
  const avoid = '回避中位股(3-4板)缩量加速、后排跟风、炸板回封无力';
  const jz = emo.jiezhi
    ? ('昨日连板晋级率 ' + (emo.jiezhi.jinjiRate != null ? emo.jiezhi.jinjiRate + '%' : 'MISS') + '，昨日涨停今日溢价 ' + (emo.jiezhi.premium != null ? emo.jiezhi.premium + '%' : 'MISS'))
    : '接力效应样本不足［MISSING］';
  const idx = emo.index
    ? ('上证 ' + (emo.index.sh > 0 ? '+' : '') + emo.index.sh + '% / 创业板 ' + (emo.index.cyb > 0 ? '+' : '') + emo.index.cyb + '%')
    : '大盘［MISSING］';
  return '仓位：' + pos + ' ｜ 聚焦：' + focus + ' ｜ 回避：' + avoid + '<br/>接力：' + jz + ' ｜ 大盘：' + idx + (emo.cycle && emo.cycle.warn ? ' ｜ ' + emo.cycle.warn : '');
};
function candleSVG(bars) {
  if (!bars || !bars.length) return '';
  const n = bars.length;
  const W = n * 8, H = 280, padB = 6;
  const pTop = 10, pBot = 150, vTop = 158, vBot = 196, mTop = 204, mBot = 262;
  let lo = Infinity, hi = -Infinity, vmax = 0;
  for (const b of bars) { if (b[3] < lo) lo = b[3]; if (b[4] > hi) hi = b[4]; if (b[5] > vmax) vmax = b[5]; }
  if (lo === hi) { lo *= 0.99; hi *= 1.01; }
  const pp = (hi - lo) * 0.06; lo -= pp; hi += pp;
  const yP = p => pTop + (hi - p) / (hi - lo) * (pBot - pTop);
  // MACD: EMA12/26 -> DIF, EMA9(DIF) -> DEA, 柱=2*(DIF-DEA)
  const close = bars.map(b => b[2]);
  const ema = (arr, N) => { const k = 2 / (N + 1); const out = []; let prev = arr[0]; out.push(prev); for (let i = 1; i < arr.length; i++) { prev = arr[i] * k + prev * (1 - k); out.push(prev); } return out; };
  const e12 = ema(close, 12), e26 = ema(close, 26);
  const dif = e12.map((v, i) => v - e26[i]);
  const dea = ema(dif, 9);
  const hist = dif.map((v, i) => 2 * (v - dea[i]));
  let mlo = 0, mhi = 0;
  for (const h of hist) { if (h < mlo) mlo = h; if (h > mhi) mhi = h; }
  if (mlo === mhi) { mlo -= 1; mhi += 1; }
  const yM = v => mBot - (v - mlo) / (mhi - mlo) * (mBot - mTop);
  const parts = [];
  // 价格蜡烛 + 成交量
  for (let i = 0; i < n; i++) {
    const b = bars[i];
    const up = b[2] >= b[1], col = up ? '#f85149' : '#3fb950', xi = i * 8 + 4;
    parts.push(`<line x1="${xi}" y1="${yP(b[4])}" x2="${xi}" y2="${yP(b[3])}" stroke="${col}" stroke-width="1"/>`);
    const yo = yP(b[1]), yc = yP(b[2]), top = Math.min(yo, yc), hgt = Math.max(1, Math.abs(yo - yc));
    parts.push(`<rect x="${xi - 2.5}" y="${top}" width="5" height="${hgt}" fill="${col}"/>`);
    const vh = vmax ? b[5] / vmax * (vBot - vTop) : 0;
    parts.push(`<rect x="${xi - 2.5}" y="${vBot - vh}" width="5" height="${vh}" fill="${col}" opacity="0.3"/>`);
  }
  // MACD 柱
  for (let i = 0; i < n; i++) {
    const h = hist[i] || 0, xi = i * 8 + 4, y0 = yM(0), yh = yM(h), top = Math.min(y0, yh), hgt = Math.max(1, Math.abs(y0 - yh));
    parts.push(`<rect x="${xi - 2}" y="${top}" width="4" height="${hgt}" fill="${h >= 0 ? '#f85149' : '#3fb950'}" opacity="0.6"/>`);
  }
  // DIF / DEA 线
  const line = (arr, col) => { let d = ''; for (let i = 0; i < n; i++) { const xi = i * 8 + 4; d += (i ? ' L' : 'M') + xi + ' ' + yM(arr[i] || 0); } return `<path d="${d}" fill="none" stroke="${col}" stroke-width="1"/>`; };
  parts.push(line(dif, '#58a6ff'));
  parts.push(line(dea, '#d29922'));
  parts.push(`<line x1="0" y1="${yM(0)}" x2="${W}" y2="${yM(0)}" stroke="#30363d" stroke-width="0.5" stroke-dasharray="2 2"/>`);
  parts.push(`<text x="2" y="${mBot - 4}" fill="#8b949e" font-size="9">MACD(12,26,9) 柱红涨/绿跌 · DIF蓝 DEA黄</text>`);
  return `<svg class="candle-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
}
function renderHTML(data) {
  const { tradeDate, emotion, downNote, phase, genTime, klines = {}, decision } = data;
  const d = decision || { mode: '候选雷达', totalRaw: 0, groupA: [], groupB: [], excluded: [], themeRank: [], watchA: [], watchB: [], cycleBg: {} };
  const bg = d.cycleBg || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hasData = d.totalRaw > 0;
  // 带动板块票四档预期差卡（与 node 端同源，浏览器端刷新时实时重算）
  const driveCards = (typeof buildDriveCards === 'function') ? buildDriveCards(d, { klines }) : [];

  // 题材强度概览
  const themeRows = (d.themeRank || []).slice(0, 8).map((t, i) =>
    `<tr><td>${i + 1}</td><td><b>${esc(t.name)}</b></td><td>${t.count}</td><td>${t.maxLbc}板</td><td>${t.score}</td><td>${esc(t.leader || '—')}</td></tr>`).join('');
  const themeTable = themeRows
    ? `<table class="rank-tb"><tr><th>#</th><th>题材</th><th>涨停</th><th>最高</th><th>强度</th><th>龙头</th></tr>${themeRows}</table>`
    : '<div class="muted">无题材聚类数据</div>';

  // 价格轴 SVG：横轴价格从低到高，四档色带 + 关键点位刻度
  const axisSVG = (c) => {
    const P = parseFloat(c.ztPrice) || 0;
    if (!P || !c.axis || !c.axis.length) return '';
    const pts = c.axis;
    const lo = Math.min.apply(null, pts.map(x => x.p)) * 0.995;
    const hi = Math.max.apply(null, pts.map(x => x.p)) * 1.005;
    const W = 680, H = 96, x0 = 12, x1 = 668, yBar = 40;
    const X = p => x0 + (p - lo) / (hi - lo) * (x1 - x0);
    const dn6 = P * 0.94, dn3 = P * 0.97, up3 = P * 1.03, up5 = P * 1.05;
    const band = (a, b, col) => { const xa = X(a), xb = X(b); return `<rect x="${xa}" y="${yBar - 10}" width="${Math.max(0, xb - xa)}" height="20" fill="${col}" opacity="0.30"/>`; };
    const parts = [];
    parts.push(band(lo, dn6, '#3fb950'));
    parts.push(band(dn6, dn3, '#f0883e'));
    parts.push(band(dn3, up3, '#d29922'));
    parts.push(band(up3, up5, '#f85149'));
    parts.push(band(up5, hi, '#ff7b72'));
    // 刻度线 + 交替标签
    let k = 0;
    pts.forEach(pt => {
      const x = X(pt.p);
      const col = ({ super: '#f85149', base: '#e6edf3', bad: '#3fb950', ma: '#58a6ff', lim: '#bc8cff', line: '#8b949e' })[pt.kind] || '#8b949e';
      parts.push(`<line x1="${x}" y1="${yBar - 14}" x2="${x}" y2="${yBar + 14}" stroke="${col}" stroke-width="1.4"/>`);
      const ly = (k % 2 === 0) ? 20 : 70;
      parts.push(`<text x="${x}" y="${ly}" fill="${col}" font-size="10" text-anchor="middle">${esc(pt.lab)}</text>`);
      k++;
    });
    return `<svg class="axis-svg" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">${parts.join('')}</svg>`;
  };

  // 单只带动票四档评分卡
  const driveCard = (c, i) => {
    const bars = klines[c.code];
    const kline = bars
      ? `<details class="dc-sub"><summary>近90交易日日K（红涨绿跌）· 点击展开</summary>${candleSVG(bars)}</details>`
      : '';
    const roleCls = ({ 空间龙: 'role-space', 情绪龙: 'role-mood', 换手龙: 'role-swap', 题材龙: 'role-theme', 首板带动: 'role-first' })[c.driveRole] || 'role-theme';
    const tierCls = { super: 'tk-super', ok: 'tk-ok', weak: 'tk-weak', bad: 'tk-bad' };
    const tiersHtml = (c.tiers || []).map(t =>
      `<div class="tier ${tierCls[t.key] || ''}">
        <div class="tier-head"><span class="tier-name">${esc(t.label)}</span><span class="tier-tag">${esc(t.tag)}</span><span class="tier-score">${t.score}分</span></div>
        <div class="tier-price">${esc(t.price)}</div>
        <div class="tier-cond">触发：${esc(t.cond)}</div>
        <div class="tier-op"><b>操作：${esc(t.op)}</b> · ${esc(t.why)}</div>
      </div>`).join('');
    const lhb = c.lhbEval || {};
    const lhbHtml = lhb.have
      ? (lhb.tags || []).map(x => `<span class="lhb-tag ${lhb.score < 0 ? 'neg' : 'pos'}">${esc(x)}</span>`).join('')
      : '<span class="lhb-tag dim">暂无龙虎榜，以分时承接、量价为准</span>';
    const failedHtml = (c.failed && c.failed.length)
      ? c.failed.map(f => `<span class="chip warn-chip">${esc(f)}</span>`).join('')
      : '<span class="chip ok-chip">无未通过项</span>';
    const trigHtml = (c.triggers || []).map(t => `<li>${esc(t)}</li>`).join('');
    return `<div class="dc">
      <div class="dc-head">
        <div class="dc-title"><span class="dc-rank">${i + 1}</span><span class="dc-name">${esc(c.name)}</span><span class="dc-code">${esc(c.code)}</span><span class="dc-lbc">${c.lbc}板</span></div>
        <div class="dc-badges"><span class="role ${roleCls}">${esc(c.driveRole)}</span><span class="badge">${esc(c.theme)}主线</span><span class="badge dim">板块 ${c.boardScore}分 · ${c.boardCount}家涨停</span></div>
      </div>
      <div class="dc-narr">当日分时：${esc(c.narrative)}</div>
      ${axisSVG(c) ? `<div class="dc-axis"><div class="dc-cap">次日竞价预期差价格轴（相对今收 · 红涨绿跌）</div>${axisSVG(c)}</div>` : ''}
      <div class="dc-tiers">${tiersHtml}</div>
      <div class="dc-extra">
        <div class="mod"><div class="mod-k">带动性依据</div><div class="mod-v">${esc(c.identity)} · ${esc(c.statusNote || c.status)}</div></div>
        <div class="mod"><div class="mod-k">次日观察触发信号</div><div class="mod-v"><ul class="trig">${trigHtml}</ul></div></div>
        <div class="mod"><div class="mod-k">未通过条件（保留备注）</div><div class="mod-v chips">${failedHtml}</div></div>
        <div class="mod"><div class="mod-k">龙虎榜筹码</div><div class="mod-v"><div class="lhb-tags">${lhbHtml}</div></div></div>
        ${kline}
      </div>
    </div>`;
  };

  const driveBlock = driveCards.length
    ? `<div class="sec-t sec-drive">带动板块的票 · 竞价预期差评分卡 <em>${driveCards.length} 只 · 只列带动核心，补涨/跟风已剔除</em></div>
       <div class="dc-note">每只按<b>次日开盘价相对今收</b>分四档：超预期(20)／符合(10)／不及(5)／严重不及(0)。价格线全部由真实涨停收盘价推算，分时叙事来自真实封板数据；竞价实际落在哪档，就按该档操作执行。</div>
       ${driveCards.map(driveCard).join('')}`
    : '<div class="muted">暂无带动板块的核心票，不做推测填充。</div>';

  // 完整名单 A/B 分层（折叠保留）
  const candRow = (c, tier) => `<tr><td><span class="tier tier-${tier}">${tier}</span></td><td><b>${esc(c.name)}</b> ${esc(c.code)}</td><td>${esc(c.theme)}</td><td>${esc(c.identity)}</td><td>${c.lbc}板</td><td><span class="badge">${esc(c.status)}</span></td><td>${c.score}</td></tr>`;
  const fullRows = [].concat((d.groupA || []).map(c => candRow(c, 'A')), (d.groupB || []).map(c => candRow(c, 'B'))).join('');
  const fullTable = fullRows
    ? `<details class="fold"><summary>完整候选名单 · A/B 分层（${(d.groupA || []).length + (d.groupB || []).length} 只）· 点击展开</summary><table class="rank-tb"><tr><th>档</th><th>标的</th><th>题材</th><th>身份</th><th>板位</th><th>状态</th><th>分</th></tr>${fullRows}</table></details>`
    : '';

  // 硬排除清单
  const exRows = (d.excluded || []).map(c =>
    `<tr><td>${esc(c.code)}</td><td>${esc(c.name)}</td><td>${esc(c.theme)}</td><td><span class="ex-cat">${esc(c.cat)}</span></td><td>${esc(c.reason)}</td></tr>`).join('');
  const exBlock = exRows
    ? `<details class="fold"><summary>硬排除清单（${d.totalExcluded} 只 · 仅5类硬条件）· 点击展开</summary><table class="rank-tb ex-tb"><tr><th>代码</th><th>名称</th><th>题材</th><th>排除类型</th><th>原因</th></tr>${exRows}</table></details>`
    : '';

  const moodMini = `<div class="mood-mini">
    <span>涨停 <b>${emotion.zt}</b></span><span>连板 <b>${emotion.lb}</b></span><span>最高 <b class="pos">${emotion.maxLbc}板</b></span>
    <span>炸板 <b>${emotion.diverge}%</b></span><span>一字 <b>${emotion.oneRatio != null ? (emotion.oneRatio * 100).toFixed(0) + '%' : '—'}</b></span>
    <span>情绪背景 <b>${esc(bg.phase || '—')}</b></span>
  </div>`;

  return `<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1.0"/>
<meta name="theme-color" content="#0e1117"/>
<title>带动板块龙头 · 竞价预期差 ${tradeDate}</title>
<style>
:root{--bg:#0e1117;--panel:#161b22;--panel2:#1c2128;--line:#30363d;--text:#e6edf3;--muted:#8b949e;--red:#f85149;--green:#3fb950;--yellow:#d29922;--blue:#58a6ff;--purple:#bc8cff;--orange:#f0883e;}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;padding:12px;max-width:820px;margin:0 auto}
#topbar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
#refreshBtn{background:#21262d;color:var(--blue);border:1px solid var(--line);border-radius:8px;padding:7px 14px;font-size:13px;cursor:pointer}
#refreshBtn:disabled{opacity:.6}
#refreshInfo{font-size:11px;color:var(--muted)}
header{margin-bottom:10px}
h1{font-size:19px;font-weight:700}h1 small{color:var(--muted);font-weight:400;font-size:12px;margin-left:6px}
.src{color:var(--muted);font-size:11px;margin-top:3px;line-height:1.6}
.pos{color:var(--red)}.neg{color:var(--green)}.dim{color:var(--muted)}.muted{color:var(--muted);font-size:11px;margin-top:5px;line-height:1.7}
.cyc-wrap{margin:12px 0;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:var(--panel)}
.cyc-wrap .lab{font-size:11px;color:var(--muted);margin-bottom:6px}
.cyc-badge{display:inline-block;font-size:15px;font-weight:800;padding:4px 14px;border-radius:20px}
.cyc-badge.hi{background:rgba(63,185,80,.16);color:var(--green)}
.cyc-badge.md{background:rgba(210,153,34,.16);color:var(--yellow)}
.cyc-reason{font-size:12px;color:#c9d1d9;margin-top:8px}
.mood-mini{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;font-size:11px;color:var(--muted)}
.mood-mini b{color:var(--text);font-size:12px}
.sec-t{font-size:14px;font-weight:700;color:var(--blue);margin:18px 2px 8px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px}
.sec-t em{font-style:normal;font-size:11px;color:var(--muted);font-weight:400}
.sec-drive{color:var(--red)}
.rank-tb{width:100%;border-collapse:collapse;font-size:12px;background:var(--panel);border-radius:10px;overflow:hidden}
.rank-tb th,.rank-tb td{padding:7px 6px;text-align:center;border-bottom:1px solid var(--line)}
.rank-tb th{background:var(--panel2);color:var(--muted);font-weight:500}
.rank-tb td:nth-child(2){text-align:left}
.ex-tb td:nth-child(5){text-align:left;color:#c9d1d9;font-size:11px}
.ex-cat{color:var(--green);font-size:11px;white-space:nowrap}
.dc-note{font-size:12px;color:#c9d1d9;background:rgba(88,166,255,.08);border:1px solid rgba(88,166,255,.22);border-radius:10px;padding:10px 12px;margin-bottom:12px;line-height:1.7}
/* 带动票卡 */
.dc{background:var(--panel);border:1px solid var(--line);border-radius:14px;margin-bottom:14px;overflow:hidden}
.dc-head{padding:13px 14px 8px}
.dc-title{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.dc-rank{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--red);color:#fff;font-size:12px;font-weight:800}
.dc-name{font-size:19px;font-weight:800}
.dc-code{font-size:11px;color:var(--muted)}
.dc-lbc{font-size:15px;font-weight:800;color:var(--red);margin-left:auto}
.dc-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
.role{font-size:11px;padding:2px 9px;border-radius:6px;font-weight:700}
.role-space{background:rgba(248,81,73,.16);color:var(--red);border:1px solid rgba(248,81,73,.4)}
.role-mood{background:rgba(188,140,255,.16);color:var(--purple);border:1px solid rgba(188,140,255,.4)}
.role-swap,.role-theme{background:rgba(88,166,255,.14);color:var(--blue);border:1px solid rgba(88,166,255,.35)}
.role-first{background:rgba(210,153,34,.14);color:var(--yellow);border:1px solid rgba(210,153,34,.35)}
.badge{font-size:11px;padding:2px 8px;border-radius:6px;background:rgba(188,140,255,.14);color:var(--purple);border:1px solid rgba(188,140,255,.28)}
.badge.dim{background:rgba(139,148,158,.12);color:var(--muted);border-color:var(--line)}
.dc-narr{font-size:11px;color:var(--muted);padding:0 14px 8px}
.dc-axis{padding:0 10px 6px}
.dc-cap{font-size:10px;color:var(--muted);margin:2px 4px 0}
.axis-svg{width:100%;height:auto;display:block}
.dc-tiers{padding:4px 12px 12px;display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.tier{border-radius:10px;padding:9px 10px;border:1px solid var(--line);background:var(--panel2)}
.tk-super{border-left:3px solid var(--red);background:rgba(248,81,73,.07)}
.tk-ok{border-left:3px solid var(--yellow);background:rgba(210,153,34,.06)}
.tk-weak{border-left:3px solid var(--orange);background:rgba(240,136,62,.06)}
.tk-bad{border-left:3px solid var(--green);background:rgba(63,185,80,.06)}
.tier-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tier-name{font-size:14px;font-weight:800}
.tk-super .tier-name{color:var(--red)}.tk-ok .tier-name{color:var(--yellow)}.tk-weak .tier-name{color:var(--orange)}.tk-bad .tier-name{color:var(--green)}
.tier-tag{font-size:10px;color:var(--muted)}
.tier-score{margin-left:auto;font-size:12px;font-weight:800;color:#c9d1d9}
.tier-price{font-size:13px;font-weight:700;margin:4px 0;color:var(--text)}
.tier-cond{font-size:11px;color:#c9d1d9;line-height:1.5}
.tier-op{font-size:11px;color:var(--muted);line-height:1.5;margin-top:4px}
.tier-op b{color:#c9d1d9}
.dc-extra{padding:0 14px 12px}
.mod{margin-bottom:10px;padding-bottom:10px;border-bottom:1px dashed var(--line)}
.mod:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
.mod-k{font-size:11px;font-weight:700;color:var(--blue);margin-bottom:4px}
.mod-v{font-size:12px;color:#c9d1d9;line-height:1.6}
.chips{display:flex;flex-wrap:wrap;gap:5px}
.chip{font-size:11px;padding:2px 8px;border-radius:6px}
.warn-chip{background:rgba(210,153,34,.12);color:var(--yellow);border:1px solid rgba(210,153,34,.3)}
.ok-chip{background:rgba(63,185,80,.12);color:var(--green);border:1px solid rgba(63,185,80,.3)}
.trig{margin:0;padding-left:16px}.trig li{margin-bottom:3px;font-size:12px}
.lhb-tags{display:flex;flex-wrap:wrap;gap:5px}
.lhb-tag{font-size:11px;padding:2px 8px;border-radius:6px;background:rgba(139,148,158,.12);border:1px solid var(--line)}
.lhb-tag.pos{color:var(--red);border-color:rgba(248,81,73,.35);background:rgba(248,81,73,.08)}
.lhb-tag.neg{color:var(--green);border-color:rgba(63,185,80,.35);background:rgba(63,185,80,.08)}
.dc-sub{margin-top:6px}
.dc-sub summary{font-size:11px;color:var(--blue);cursor:pointer;list-style:none}
.dc-sub summary::-webkit-details-marker{display:none}
.candle-svg{width:100%;height:auto;display:block;border-radius:6px;background:#0d1117;margin-top:6px}
.fold{background:var(--panel);border:1px solid var(--line);border-radius:10px;margin-bottom:10px;padding:10px 12px}
.fold summary{font-size:12px;color:var(--blue);cursor:pointer;list-style:none}
.fold summary::-webkit-details-marker{display:none}
.fold table{margin-top:8px}
.tier-A,.tier-B{display:inline-block;font-size:11px;font-weight:800;padding:1px 6px;border-radius:5px;color:#fff}
.tier-A{background:var(--red)}.tier-B{background:var(--orange)}
.note{font-size:11px;color:var(--muted);line-height:1.8;margin:16px 2px}
.note b{color:#c9d1d9}
footer{font-size:11px;color:var(--muted);text-align:center;margin:18px 2px 6px;padding:12px;border-top:1px solid var(--line);line-height:1.7}
@media(max-width:560px){.dc-tiers{grid-template-columns:1fr}.dc-name{font-size:17px}}
</style></head>
<body>
<div id="topbar"><button id="refreshBtn" type="button">🔄 刷新数据</button><span id="refreshInfo">数据口径：${phase} · 生成于 ${genTime}</span></div>
<header>
  <h1>带动板块龙头 · 竞价预期差<small>${tradeDate}</small></h1>
  <div class="src">只列真正带动板块的核心票（空间龙/情绪龙/换手龙/题材龙/首板带动），补涨与跟风已剔除。每只按次日开盘价相对今收分四档给触发条件与操作。${downNote || '真实公开接口'}</div>
</header>

<div class="cyc-wrap">
  <div class="lab">市场情绪背景（参照项，非筛选开关）</div>
  <span class="cyc-badge ${bg.riskLevel === 'high' ? 'hi' : 'md'}">${esc(bg.phase || '—')}</span>
  <div class="cyc-reason">${esc(bg.reason || '')}</div>
  ${moodMini}
</div>

<div class="sec-t">题材强度概览 <em>当日最强资金方向 · 强度分/涨停家数</em></div>
${hasData ? themeTable : '<div class="muted">实时数据未就绪，暂缺，不做任何推测填充。</div>'}

${hasData ? driveBlock : '<div class="muted">实时数据未就绪，带动票暂缺，不做任何推测填充。</div>'}

${hasData ? `<div class="sec-t">候选跟踪区 <em>全量名单与排除明细 · 点击展开</em></div>${fullTable}${exBlock}` : ''}

<div class="note">
<b>四档预期差：</b>以今日涨停收盘价为基准，次日高开≥+5%且早盘快速封板为超预期(20)；平开至±3%承接健康为符合(10)；低开-3%~-6%为不及(5)；低开>6%或跌破MA5为严重不及(0)。竞价落在哪档就按该档操作，不猜测、不追高。<br>
<b>带动票口径：</b>只列空间龙/情绪龙/换手龙/题材龙/首板带动等真正带动板块的核心；补涨龙、跟风、后排一律剔除。价格线与分时叙事均来自真实涨停价与封板数据，取不到标［MISSING］。<br>
数据源为真实公开接口，龙虎榜为上一交易日盘后数据。本面板为短线跟踪参考，不构成投资建议。
</div>
<footer>不是每天交易才能做好超短，而是知道哪些交易不该做，才能留住真正的机会。</footer>
<script>
window.KL = ${JSON.stringify(klines)};
function renderKline(bars){

  if(!bars||!bars.length) return '';
  var n=bars.length, W=n*8, H=280, padB=6;
  var pTop=10, pBot=150, vTop=158, vBot=196, mTop=204, mBot=262;
  var lo=Infinity, hi=-Infinity, vmax=0, i, b;
  for(i=0;i<n;i++){ b=bars[i]; if(b[3]<lo)lo=b[3]; if(b[4]>hi)hi=b[4]; if(b[5]>vmax)vmax=b[5]; }
  if(lo===hi){ lo*=0.99; hi*=1.01; }
  var pp=(hi-lo)*0.06; lo-=pp; hi+=pp;
  function yP(p){ return pTop+(hi-p)/(hi-lo)*(pBot-pTop); }
  var close=[], ema=function(arr,N){ var k=2/(N+1), out=[], prev=arr[0]; out.push(prev); for(var j=1;j<arr.length;j++){ prev=arr[j]*k+prev*(1-k); out.push(prev);} return out; };
  for(i=0;i<n;i++) close.push(bars[i][2]);
  var e12=ema(close,12), e26=ema(close,26), dif=[], j;
  for(i=0;i<n;i++) dif.push(e12[i]-e26[i]);
  var dea=ema(dif,9), hist=[];
  for(i=0;i<n;i++) hist.push(2*(dif[i]-dea[i]));
  var mlo=0, mhi=0;
  for(i=0;i<n;i++){ if(hist[i]<mlo)mlo=hist[i]; if(hist[i]>mhi)mhi=hist[i]; }
  if(mlo===mhi){ mlo-=1; mhi+=1; }
  function yM(v){ return mBot-(v-mlo)/(mhi-mlo)*(mBot-mTop); }
  var parts=[];
  for(i=0;i<n;i++){
    b=bars[i]; var up=b[2]>=b[1], col=up?'#f85149':'#3fb950', xi=i*8+4;
    parts.push('<line x1="'+xi+'" y1="'+yP(b[4])+'" x2="'+xi+'" y2="'+yP(b[3])+'" stroke="'+col+'" stroke-width="1"/>');
    var yo=yP(b[1]), yc=yP(b[2]), top=Math.min(yo,yc), hgt=Math.max(1,Math.abs(yo-yc));
    parts.push('<rect x="'+(xi-2.5)+'" y="'+top+'" width="5" height="'+hgt+'" fill="'+col+'"/>');
    var vh=vmax? b[5]/vmax*(vBot-vTop):0;
    parts.push('<rect x="'+(xi-2.5)+'" y="'+(vBot-vh)+'" width="5" height="'+vh+'" fill="'+col+'" opacity="0.3"/>');
  }
  for(i=0;i<n;i++){
    var h=hist[i]||0, xi=i*8+4, y0=yM(0), yh=yM(h), top=Math.min(y0,yh), hgt=Math.max(1,Math.abs(y0-yh));
    parts.push('<rect x="'+(xi-2)+'" y="'+top+'" width="4" height="'+hgt+'" fill="'+(h>=0?'#f85149':'#3fb950')+'" opacity="0.6"/>');
  }
  var line=function(arr,col){ var d=''; for(var k=0;k<n;k++){ var xi=k*8+4; d+=(k?' L':'M')+xi+' '+yM(arr[k]||0); } return '<path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="1"/>'; };
  parts.push(line(dif,'#58a6ff'));
  parts.push(line(dea,'#d29922'));
  parts.push('<line x1="0" y1="'+yM(0)+'" x2="'+W+'" y2="'+yM(0)+'" stroke="#30363d" stroke-width="0.5" stroke-dasharray="2 2"/>');
  parts.push('<text x="2" y="'+(mBot-4)+'" fill="#8b949e" font-size="9">MACD(12,26,9) 柱红涨/绿跌 · DIF蓝 DEA黄</text>');
  return '<svg class="candle-svg" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">'+parts.join('')+'</svg>';
}
</script>
<script src="./leader_engine.js"></script>
</body></html>`;
}
// ===== 实时刷新管线（与 node 端同源，纯函数 stringify 注入） =====
var THEME_DICT = [{"name":"机器人","kw":["机器人","减速器","伺服","人形","灵巧手"]},{"name":"华为概念","kw":["华为","鸿蒙","昇腾","海思","鲲鹏"]},{"name":"AI算力","kw":["算力","智算","数据中心","IDC","英伟达","GB200","算力租赁"]},{"name":"CPO光模块","kw":["CPO","光模块","光通信","光芯片"]},{"name":"PCB","kw":["PCB","印制电路板","覆铜板"]},{"name":"半导体","kw":["半导体","芯片","集成电路","存储","封测","光刻"]},{"name":"固态电池","kw":["固态电池","钠离子","锂电池","锂电","电池"]},{"name":"光伏","kw":["光伏","钙钛矿","HJT","BC电池","硅料"]},{"name":"储能","kw":["储能"]},{"name":"汽车链","kw":["新能源车","汽车零部件","智能驾驶","汽车","一体化压铸"]},{"name":"低空经济","kw":["低空","飞行汽车","eVTOL","通航"]},{"name":"商业航天","kw":["商业航天","卫星","火箭","星链"]},{"name":"军工","kw":["军工","国防","航空装备","中航"]},{"name":"医药","kw":["创新药","中药","CXO","医疗","医药","生物"]},{"name":"消费","kw":["白酒","零售","食品","消费","百货","免税"]},{"name":"地产链","kw":["地产","物业","城投","棚改"]},{"name":"有色金属","kw":["黄金","铜","铝","稀土","有色","金属","锂矿"]},{"name":"能源","kw":["煤炭","电力","油气","石油","天然气","核电","风电"]},{"name":"化工","kw":["化工","化学","材料","化纤","塑料"]},{"name":"金融","kw":["数字货币","跨境支付","券商","银行","期货","信托"]},{"name":"AI应用","kw":["传媒","游戏","AI应用","多模态","短剧"]},{"name":"消费电子","kw":["消费电子","MR","AR","VR","可穿戴"]},{"name":"农业","kw":["农业","种业","养殖"]},{"name":"基建","kw":["钢铁","水泥","基建","水利","装配式"]},{"name":"航运物流","kw":["航运","港口","物流","快递"]},{"name":"氢能源","kw":["氢能源","燃料电池","氢能"]},{"name":"环保","kw":["环保","可降解","绿化"]},{"name":"国产替代","kw":["国产替代","自主可控","信创"]},{"name":"数据要素","kw":["数据要素","数据确权","政务数据"]}];
var emTime = v => {
  if (v == null || v === '') return '';
  const s = String(v).trim();
  // 10 位以上数字 = Unix 秒级时间戳（同花顺 first_limit_up_time 是时间戳，非 HHMMSS）
  if (/^\d{10,}$/.test(s)) {
    const d = new Date(Number(s) * 1000);
    const hh = String((d.getUTCHours() + 8) % 24).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    const ss = String(d.getUTCSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
  // 6 位 HHMMSS（东财 fbt/lbt）
  const t = ('000000' + s).slice(-6);
  const hh = t.slice(0, 2), mm = t.slice(2, 4), ss = t.slice(4, 6);
  if (Number(hh) > 23 || Number(mm) > 59) return '';   // 非法（如 74:..）直接空，避免误导
  return `${hh}:${mm}:${ss}`;
};
var classify = function classify(reason, industry) {
  const text = String(reason || '') + ' ' + String(industry || '');
  const hit = [];
  for (const t of THEME_DICT) if (t.kw.some(k => text.includes(k))) hit.push(t.name);
  if (hit.length) return hit;
  // 未命中词典：用行业/原因首词兜底
  const fb = String(reason || '').split(/[+、，,\s]/).filter(Boolean)[0];
  if (fb && fb.length >= 2) return [fb.slice(0, 6)];
  if (industry) return [industry.slice(0, 6)];
  return ['其他'];
};
var filterMain = function filterMain(rows) { return rows.filter(r => /^(60|000|001|002|003)/.test(r.code)); };
var scoreLeaders = function scoreLeaders(rows, maxLbc) {
  // 题材热度表
  const themeCount = {};
  for (const r of rows) {
    const themes = classify(r.reason, r.industry);
    r.themes = themes;
    r.mainTheme = themes[0];
    const t = r.mainTheme;
    themeCount[t] = (themeCount[t] || 0) + 1;
  }
  for (const r of rows) r.themeSize = themeCount[r.mainTheme] || 1;

  for (const r of rows) {
    const lbc = r.lbc;
    // 空间高度 35
    const hScore = lbc >= 7 ? 35 : lbc === 6 ? 32 : lbc === 5 ? 28 : lbc === 4 ? 24 : lbc === 3 ? 18 : lbc === 2 ? 12 : 6;
    // 封单强度 15（封单/流通市值 比值，越大越好；无市值则用绝对值对数）
    let fScore = 6;
    if (r.floatCap > 0) {
      const ratio = r.fund / r.floatCap;
      fScore = Math.min(15, Math.round(ratio * 600)); // 0.025 占比≈15分
    } else if (r.fund > 0) {
      fScore = Math.min(15, Math.round(Math.log10(r.fund) * 1.6));
    }
    // 上板时间 10（越早越好）
    let tScore = 5;
    const hh = parseInt((r.firstTime || '15:00').slice(0, 2));
    const mm = parseInt((r.firstTime || '15:00').slice(3, 5));
    const mins = hh * 60 + mm;
    if (mins > 0) {
      if (mins <= 9 * 60 + 45) tScore = 10;
      else if (mins <= 10 * 60 + 30) tScore = 8;
      else if (mins <= 11 * 60 + 30) tScore = 6;
      else if (mins <= 14 * 60) tScore = 4;
      else tScore = 2;
    }
    // 题材地位 20
    const tSizeScore = r.themeSize >= 8 ? 20 : r.themeSize >= 5 ? 16 : r.themeSize >= 3 ? 12 : r.themeSize >= 2 ? 8 : 3;
    // 换手健康 10
    let hthScore = 5;
    const turn = r.turnoverRate || 0;
    const isOne = /一字/.test(r.sealType);
    if (isOne) hthScore = 3;                       // 一字无法介入
    else if (turn >= 5 && turn <= 18) hthScore = 10;
    else if (turn > 0) hthScore = 6;
    if ((r.zbc || 0) > 0 && !isOne) hthScore = Math.max(2, hthScore - 3);
    // 市值适配 10
    let capScore = 6;
    const cap = r.floatCap || 0;
    if (cap >= 50e8 && cap <= 250e8) capScore = 10;
    else if (cap > 250e8 && cap <= 600e8) capScore = 7;
    else if (cap >= 20e8 && cap < 50e8) capScore = 7;
    else if (cap > 0 && cap < 20e8) capScore = 4;
    else if (cap > 600e8) capScore = 4;

    r.score = hScore + fScore + tScore + tSizeScore + hthScore + capScore;
    r.scoreDetail = { hScore, fScore, tScore, tSizeScore, hthScore, capScore };
  }

  // 标签
  const byTheme = {};
  for (const r of rows) (byTheme[r.mainTheme] || (byTheme[r.mainTheme] = [])).push(r);
  for (const t of Object.keys(byTheme)) byTheme[t].sort((a, b) => b.lbc - a.lbc || b.score - a.score);
  const spaceMax = maxLbc;

  for (const r of rows) {
    const badges = [];
    if (r.lbc === spaceMax && spaceMax >= 2) badges.push('空间龙');
    const tk = byTheme[r.mainTheme];
    if (tk && tk[0] === r && r.lbc >= 2 && tk.length >= 2) badges.push(r.mainTheme + '龙');
    const isOne = /一字/.test(r.sealType);
    if (isOne && r.lbc >= 2) badges.push('一字龙');
    if (!isOne && r.lbc >= 2 && (r.zbc || 0) === 0) badges.push('换手龙');
    const topOfTheme = tk && tk[0];
    if (topOfTheme && r.lbc < topOfTheme.lbc && r.lbc >= 2 && tk.length >= 2) badges.push('补涨龙');
    if (r.lbc === 1 && tk && tk.length >= 3) badges.push('首板先锋');
    r.badges = badges;
  }

  // 决策评级
  for (const r of rows) {
    const isOne = /一字/.test(r.sealType);
    const tk = byTheme[r.mainTheme] || [];
    const themeHot = tk.length >= 3;
    let decision, level, reason;
    if (r.lbc === spaceMax && spaceMax >= 2) {
      // 空间龙：市场最高板，优先于一切孤立判断
      if (isOne) {
        decision = '持强不接力'; level = 'hold';
        reason = `市场最高空间板（${r.lbc}板）连续一字加速，未持筹者无介入点，仅持筹者格局，破板即离场`;
      } else {
        decision = '分歧低吸/打高度'; level = 'buy';
        reason = `市场最高空间板（${r.lbc}板）换手充分，回封或分时均线低吸，破涨停价-3%离场，重点观察能否继续打开高度`;
      }
    } else if (tk[0] === r && r.lbc >= 2 && tk.length >= 2) {
      // 题材龙（非空间龙）：该主线最高标
      if (isOne) {
        decision = '持强不接力'; level = 'hold';
        reason = `${r.mainTheme}题材龙（${r.lbc}板）一字加速，未持筹者不接`;
      } else if (r.lbc >= 3) {
        decision = '分歧低吸/打回封'; level = 'buy';
        reason = `${r.mainTheme}题材龙（${r.lbc}板）换手确认，回封或分时均线低吸，破涨停价-3%`;
      } else {
        decision = '启动可参与'; level = 'buy';
        reason = `${r.mainTheme}题材确认期龙头（${tk.length}家涨停），竞价或打板介入，次日看晋级`;
      }
    } else if (isOne && r.lbc >= 2) {
      decision = '持强不接力'; level = 'hold';
      reason = '连续一字加速，未持筹者无介入点，仅适合持筹者格局';
    } else if (r.lbc >= 4 && (r.zbc || 0) > 0 && r.turnoverRate > 18) {
      decision = '高位爆量·控仓'; level = 'reduce';
      reason = `高度 ${r.lbc} 板且爆量烂板，去弱留强，跌破涨停价-3% 离场`;
    } else if (r.lbc >= 3 && !isOne && (r.zbc || 0) <= 1 && themeHot) {
      decision = '分歧低吸/打回封'; level = 'buy';
      reason = `高位 ${r.lbc} 板换手确认，题材仍强，回封或分时均线低吸，止损涨停价-3%`;
    } else if (r.lbc === 2 && themeHot) {
      decision = '启动可参与'; level = 'buy';
      reason = `题材确认期（${r.mainTheme} ${tk.length} 家涨停），竞价或打板介入，次日看晋级`;
    } else if (r.lbc === 1) {
      decision = '首板观察'; level = 'watch';
      reason = '首板观察，次日能弱转强/晋级再确认地位';
    } else if (tk.length < 2) {
      decision = '孤立涨停·观望'; level = 'watch';
      reason = '无题材联动支撑，独立行情持续性待验';
    } else {
      decision = '持强不接力'; level = 'hold';
      reason = '非核心前排，跟风属性，不追高';
    }
    r.decision = decision; r.level = level; r.decisionReason = reason;
  }
  rows.sort((a, b) => b.score - a.score);
  return rows;
};
var scoreSecondBoard = function scoreSecondBoard(r, theme) {
  const tSize = theme.count;
  const themeScore = tSize >= 8 ? 30 : tSize >= 5 ? 24 : tSize >= 4 ? 20 : tSize >= 3 ? 15 : 8;
  const hh = parseInt((r.firstTime || '15:00').slice(0, 2)), mm = parseInt((r.firstTime || '15:00').slice(3, 5)), mins = hh * 60 + mm;
  let timeScore = 4;
  if (mins > 0) {
    if (mins <= 9 * 60 + 45) timeScore = 20;
    else if (mins <= 10 * 60 + 30) timeScore = 16;
    else if (mins <= 11 * 60 + 30) timeScore = 12;
    else if (mins <= 14 * 60) timeScore = 8;
  }
  const turn = r.turnoverRate || 0;
  const hthScore = turn >= 5 && turn <= 18 ? 15 : (turn > 0 ? 8 : 5);
  const cap = r.floatCap || 0;
  const capScore = cap >= 50e8 && cap <= 250e8 ? 15 : (cap > 20e8 && cap < 600e8 ? 9 : 6);
  const ratio = cap > 0 ? r.fund / cap : 0;
  const fundScore = Math.min(10, Math.round(ratio * 400));
  const isOne = /一字/.test(r.sealType);
  const sealPenalty = isOne ? -6 : 0;
  const score = Math.max(0, themeScore + timeScore + hthScore + capScore + fundScore + sealPenalty);
  const reasons = [];
  reasons.push(`题材「${theme.name}」${tSize}家涨停${tSize >= 5 ? '（强）' : tSize >= 3 ? '（中）' : '（弱）'}`);
  reasons.push(`上板 ${r.firstTime || '—'}${mins > 0 && mins <= 9 * 60 + 45 ? '（早盘抢筹）' : mins > 10 * 60 + 30 ? '（午后封板·偏弱）' : ''}`);
  reasons.push(`换手 ${turn ? turn.toFixed(1) + '%' : '—'}${turn >= 5 && turn <= 18 ? '（健康）' : turn > 18 ? '（偏爆）' : '（偏低）'}`);
  reasons.push(`流通 ${cap ? (cap / 1e8).toFixed(0) + '亿' : '—'}${cap >= 50e8 && cap <= 250e8 ? '（适中）' : '（偏大/小）'}`);
  if (r.fund) reasons.push(`封单 ${(r.fund / 1e8).toFixed(2)}亿（${ratio > 0.01 ? '强' : '一般'}）`);
  if (isOne) reasons.push('一字板（未给换手介入点，次日开板换手再看）');
  const reason = reasons.join('；') + ' → 次日弱转强晋级2板' + (score >= 70 ? '概率高' : score >= 55 ? '概率中高' : score >= 45 ? '概率中等' : '需盘面配合');
  const isCandidate = score >= 50 && !isOne && tSize >= 3;
  return { score, reason, isCandidate };
};
var snapshotFromRows = function snapshotFromRows(rows, dateC) {
  const zt = rows.length;
  const maxLbc = rows.reduce((m, r) => Math.max(m, r.lbc), 0);
  const lb = rows.filter(r => r.lbc >= 2).length;
  const opened = rows.filter(r => (r.zbc || 0) > 0 || (r.firstTime && r.lastTime && r.firstTime !== r.lastTime)).length;
  const diverge = zt ? Math.round(opened / zt * 100) : 0;
  const oneCount = rows.filter(r => r.isOne).length;
  const oneRatio = zt ? +(oneCount / zt).toFixed(2) : 0;
  return {
    date: dateC, zt, lb, maxLbc, diverge, oneCount, oneRatio,
    codes: rows.map(r => ({ code: r.code, lbc: r.lbc, isOne: !!r.isOne })),
  };
};
var thsLbc = function thsLbc(highDays) {
  if (!highDays) return 1;
  const m = /(\d+)\s*板/.exec(String(highDays));
  return m ? Number(m[1]) : 1;
};
var computeJiezhi = function computeJiezhi(ySnap, todayRows, changeMap) {
  if (!ySnap) return null;
  const yCodes = ySnap.codes || [];
  const todayByCode = {}; todayRows.forEach(r => todayByCode[r.code] = r);
  const lianban = yCodes.filter(c => c.lbc >= 2);
  let up = 0;
  for (const c of lianban) { const t = todayByCode[c.code]; if (t && t.lbc >= c.lbc + 1) up++; }
  const jinjiRate = lianban.length ? +(up / lianban.length * 100).toFixed(0) : null;
  let sum = 0, n = 0;
  for (const c of yCodes) { const chg = changeMap[c.code]; if (typeof chg === 'number') { sum += chg; n++; } }
  const premium = n ? +(sum / n).toFixed(2) : null;
  return { jinjiRate, premium, sample: n, yCount: yCodes.length };
};
var detectCycle = function detectCycle(history) {
  const days = (history.days || []).slice(-6);
  if (days.length < 2) return { phase: '样本不足', dir: 0, trend: days, warn: '' };
  const last = days[days.length - 1], prev = days[days.length - 2];
  const dir = last.maxLbc > prev.maxLbc ? 1 : (last.maxLbc < prev.maxLbc ? -1 : 0);
  let phase;
  if (last.maxLbc >= 6 && last.zt >= 55) phase = '高潮';
  else if (last.maxLbc <= 2 && last.zt < 35) phase = '冰点';
  else if (dir >= 0 && last.maxLbc >= 3 && days.slice(-3).every(d => d.maxLbc >= 3)) phase = '主升';
  else if (last.zt > prev.zt && last.maxLbc >= prev.maxLbc) phase = '回暖';
  else if (last.diverge >= 55 || last.zt < prev.zt) phase = '退潮';
  else phase = '平稳';
  let warn = '';
  if (prev.maxLbc >= 5 && last.maxLbc <= prev.maxLbc - 2) warn = '注意：空间高度自 ' + prev.maxLbc + ' 板降至 ' + last.maxLbc + ' 板，退潮转折';
  return { phase, dir, trend: days, warn };
};
var emotion = function emotion(rows, ctx) {
  const zt = rows.length;
  const lb = rows.filter(r => r.lbc >= 2).length;
  const maxLbc = rows.reduce((m, r) => Math.max(m, r.lbc), 0);
  const opened = rows.filter(r => (r.zbc || 0) > 0 || (r.firstTime && r.lastTime && r.firstTime !== r.lastTime)).length;
  const diverge = zt ? Math.round(opened / zt * 100) : 0;
  const sealRate = zt ? 100 - diverge : 0;
  const oneCount = rows.filter(r => r.isOne).length;
  const oneRatio = zt ? +(oneCount / zt).toFixed(2) : 0;
  const down = ctx.down == null ? null : ctx.down.length;
  const zddb = (down == null || !zt) ? null : +(zt / down).toFixed(2);
  const idx = ctx.indexEnv;
  const jz = ctx.jiezhi;
  const cycle = ctx.cycle || { phase: '—', warn: '' };

  // 退潮风险系数 0-100（越高越危险）
  let risk = 0; const risks = [];
  if (diverge >= 60) { risk += 30; risks.push('炸板率' + diverge + '%偏高'); }
  else if (diverge >= 40) { risk += 18; risks.push('炸板率' + diverge + '%中等'); }
  else if (diverge >= 25) { risk += 8; }
  if (oneRatio >= 0.35) { risk += 22; risks.push('一字占比' + (oneRatio * 100).toFixed(0) + '%虚胖'); }
  else if (oneRatio >= 0.22) { risk += 12; risks.push('一字占比偏高'); }
  if (zddb != null) { if (zddb < 1.5) { risk += 20; risks.push('涨跌停比' + zddb + '弱势'); } else if (zddb < 3) { risk += 10; } }
  else { risk += 8; risks.push('跌停池缺失'); }
  if (jz) {
    if (jz.jinjiRate != null) { if (jz.jinjiRate < 40) { risk += 22; risks.push('晋级率' + jz.jinjiRate + '%接力亏钱'); } else if (jz.jinjiRate < 60) { risk += 10; } }
    if (jz.premium != null) { if (jz.premium < 0) { risk += 18; risks.push('昨日涨停溢价' + jz.premium + '%为负'); } else if (jz.premium < 2) { risk += 8; } }
  } else { risk += 10; risks.push('接力效应缺失'); }
  if (idx) { const bad = (idx.sh != null && idx.sh < 0 ? 1 : 0) + (idx.cyb != null && idx.cyb < 0 ? 1 : 0); if (bad >= 2) { risk += 18; risks.push('指数双杀'); } else if (bad === 1) { risk += 8; } }
  else { risk += 6; risks.push('大盘缺失'); }
  if (cycle.phase === '退潮') risk += 12; else if (cycle.phase === '高潮') risk += 6;
  risk = Math.max(0, Math.min(100, risk));

  // 情绪分级（修正分歧日偏乐观）
  let mood, moodDesc;
  if (diverge >= 60 && maxLbc < 7) { mood = '分歧退潮'; moodDesc = '封板率仅' + sealRate + '%，盘中大量开板，退潮/强分歧，仅前排换手龙可分歧低吸'; }
  else if (maxLbc >= 7 && risk < 40) { mood = '高潮'; moodDesc = '高位连板打开空间，注意加速后分歧'; }
  else if (maxLbc >= 5 && risk < 55) { mood = '活跃'; moodDesc = '连板高度充足，题材可操作，但需控仓聚焦前排换手龙'; }
  else if (maxLbc >= 3 && zt >= 50 && risk < 60) { mood = '回暖'; moodDesc = '赚钱效应恢复，可积极试错'; }
  else if (maxLbc <= 1 && zt < 25) { mood = '冰点'; moodDesc = '情绪极致压缩，等待新周期启动'; }
  else if (risk >= 55 || maxLbc <= 2) { mood = '低迷/退潮'; moodDesc = '接力意愿弱、分歧大，控仓防守、回避中位'; }
  else { mood = '平稳'; moodDesc = '结构性机会，重个股轻指数'; }

  const note = (risks.length ? '风险点：' + risks.join('、') : '多维指标均衡') + (cycle.warn ? ' ｜ ' + cycle.warn : '');
  return { zt, lb, maxLbc, diverge, sealRate, oneCount, oneRatio, down, zddb, mood, moodDesc, risk, risks, note, jiezhi: jz, index: idx, cycle };
};
var themePlan = function themePlan(t, ctx) {
  const leader = t.stocks[0];                 // 已按 lbc 降序
  const L = leader.lbc;
  const P = leader.ztPrice || 0;              // 涨停价（元）
  const isOne = /一字/.test(leader.sealType);
  const turn = leader.turnoverRate || 0;
  const zbc = leader.zbc || 0;
  const back = t.stocks.slice(1);
  const backFirst = back.filter(s => s.lbc === 1).length;
  const backNames = back.map(s => s.name + (s.lbc > 1 ? `(${s.lbc}板)` : ''));

  const actionable = leader.level === 'buy' ? 'buy' : leader.level === 'hold' ? 'hold' : 'watch';
  const decision = leader.level === 'buy' ? leader.decision
    : leader.level === 'hold' ? '持强不接力·仅持筹'
    : (t.count >= 2 ? '题材观望·等确认' : '孤立·观望');

  // 买入区间 + 止损（绝对元价，缺失则退为百分比）
  let buy, stop; const stopPct = L >= 4 ? 0.95 : 0.93;
  if (actionable === 'buy') {
    if (L >= 4) {
      buy = P ? `分歧低吸 ${f2(P * 0.93)}~${f2(P * 0.97)} 元；打回封 / 回封打板 ${f2(P)} 元`
              : `分歧低吸 涨停价×0.93~0.97；打回封 涨停价`;
    } else {
      buy = P ? `竞价弱转强（开盘价附近）或打板 ${f2(P)} 元；分歧低吸 ${f2(P * 0.97)}~${f2(P * 0.99)} 元`
              : `竞价弱转强或打板（涨停价）；分歧低吸 涨停价×0.97~0.99`;
    }
    stop = P ? `${f2(P * stopPct)} 元（涨停价×${stopPct}，破位即走）` : `涨停价×${stopPct}`;
  } else if (actionable === 'hold') {
    buy = '一字加速，未持筹者无介入点；持筹者破板即离场';
    stop = '—';
  } else {
    buy = '等次日弱转强 / 晋级确认后再介入';
    stop = '—';
  }

  // 板块预计高度
  const heightBonus = t.count >= 7 ? 3 : t.count >= 5 ? 2 : t.count >= 3 ? 1 : 0;
  const sectorHeight = Math.min(L + heightBonus, ctx.maxLbc + 1);
  // 板块预计高度（红色加粗标注「预计高度几板」，与页面已有红色 #f85149 一致）
  const heightMark = `<span style="color:#f85149;font-weight:700">${sectorHeight} 板</span>`;
  const heightText = P
    ? `${heightMark}（当前 ${L} 板｜题材 ${t.count} 家 / ${yi(t.amount)} 亿支撑｜市场最高 ${ctx.maxLbc} 板封顶）。晋级至 ${sectorHeight} 板对应 ≈ ${f2(P * Math.pow(1.10, sectorHeight - L))} 元`
    : `${heightMark}（当前 ${L} 板｜题材 ${t.count} 家支撑｜市场最高 ${ctx.maxLbc} 板封顶）`;

  // 预判走势
  let trend;
  if (isOne) {
    trend = `${leader.name} 一字 ${L} 板加速，持筹者格局盛宴；未上车不追。开板放量即视为分歧转弱，回封无力则见顶，优先止盈。`;
  } else if (L >= 4) {
    trend = `${leader.name} 是市场最高空间板（${L} 板），换手充分、资金博弈激烈。重点观察能否继续打开高度至 ${L + 1} 板；若爆量长上影 / 天地板即确认见顶，必须撤退。`;
  } else if (actionable === 'buy') {
    trend = `${leader.name} 为 ${t.name} 题材龙（${L} 板换手确认）。次日关键看竞价能否弱转强高开、量能温和（换手 8-15%）封板晋级 ${L + 1} 板；若高开秒板则确认主线地位，板块有望成为新周期核心。`;
  } else {
    trend = `${t.name} 题材家数偏少 / 梯队不完整，暂作观察；待龙头弱转强或后排扩员再确认地位。`;
  }

  // 量能 / 换手：出货 vs 洗盘 决策表
  const volTable = [
    ['缩量封板（换手<5% 且不开板）', '持筹锁仓·强', '不卖；未上车继续等分歧，不追缩量加速'],
    ['缩量开板 → 快速回封（zbc>0 但回封）', '洗盘', '回封即是低吸买点，可打回封'],
    [`放量不回封（换手>15%${turn > 20 ? '，本股 ' + turn + '%' : '，尤其>20%'}）`, '出货 / 派发', '减仓或离场，不接飞刀'],
    ['放量后回封（充分换手再封死）', '分歧转一致', '可打回封确认，龙头质量提升'],
  ];
  const vol = { table: volTable, anchor: `本股参考：换手 ${turn}%、盘中炸板 ${zbc} 次、封板方式 ${leader.sealType || '—'}` };

  // 后排跟进
  let backRow;
  if (backFirst >= 3) {
    backRow = `后排首板梯队完整（${backFirst} 只：${backNames.slice(0, 6).join('、')}${backNames.length > 6 ? '…' : ''}），资金认可题材，呈"前排带后排"结构，次日看后排是否继续扩员 / 晋级。`;
  } else if (backFirst >= 1) {
    backRow = `后排偏弱（仅 ${backFirst} 只：${backNames.join('、') || '—'}），题材合力不足；需中军 / 大盘股共振才具持续性，否则易冲高回落。`;
  } else if (back.length) {
    backRow = `后排为 ${backNames.join('、') || '—'}，无首板扩员，题材宽度有限。`;
  } else {
    backRow = `无后排联动，独立行情，持续性存疑。`;
  }

  // 持续性
  let persist;
  const healthy = turn >= 5 && turn <= 18;
  if (t.count >= 5 && backFirst >= 3 && healthy) persist = '强：主线容量足 + 后排完整 + 换手健康，有望走成周期核心，重点跟踪。';
  else if (t.count >= 3 && backFirst >= 1) persist = '中：题材初成，看次日后排是否扩员、龙头是否晋级，确认后加仓。';
  else if (isOne) persist = '中偏强（持筹角度）：一字封单未松动前延续，但无换手介入点，开板即分歧。';
  else persist = '弱：家数少 / 无后排，独立或一日游概率大，仅作观察。';

  // 题材星级：5星=无脑买，4星=积极参与，3星=可参与/持强不接力，2星=观望但有结构，1星=弱观望
  let star = 1;
  if (actionable === 'buy') {
    if (t.count >= 5 && backFirst >= 3 && healthy && !isOne) star = 5;
    else if ((t.count >= 3 && backFirst >= 1) || t.maxLbc >= 3) star = 4;
    else star = 3;
  } else if (actionable === 'hold') {
    star = t.count >= 5 ? 4 : t.count >= 3 ? 3 : 2;
  } else {
    star = t.count >= 3 ? 2 : 1;
  }

  return { actionable, decision, buy, stop, stopPct, heightText, trend, vol, backRow, persist, star };
};
var stockPlan = function stockPlan(r, ctx) {
  const P = r.ztPrice || 0;                 // 涨停价（元）
  const L = r.lbc;
  const isOne = /一字/.test(r.sealType);
  const turn = r.turnoverRate || 0;
  const zbc = r.zbc || 0;
  const themeHot = r.themeSize >= 3;

  // 买入区间 / 成本线 / 止损 / 止盈
  let buyText, entryLow, entryHigh, entryMid, stop, stopPct, t1, t2, rr1, rr2, execute, winLose;
  if (r.level === 'buy') {
    if (L >= 4) {
      entryLow = P * 0.93; entryHigh = P * 0.97;
      stopPct = 0.93;
      buyText = `分歧低吸 ${f2(entryLow)}~${f2(entryHigh)} 元；打回封 / 回封打板 ${f2(P)} 元`;
      execute = `次日开盘观察分时：回踩 ${f2(entryLow)}~${f2(entryHigh)} 区间且缩量企稳则分批低吸；若直接高开秒板或盘中放量回封，可打板确认。`;
    } else if (L >= 2) {
      entryLow = P * 0.97; entryHigh = P * 0.99;
      stopPct = 0.93;
      buyText = `竞价弱转强（开盘价附近）或打板 ${f2(P)} 元；分歧低吸 ${f2(entryLow)}~${f2(entryHigh)} 元`;
      execute = `次日竞价高开 3% 以上、竞价换手率 >0.5% 视为弱转强，可竞价或开盘介入；否则等盘中回踩 ${f2(entryLow)}~${f2(entryHigh)} 低吸。`;
    } else {
      entryLow = P * 0.98; entryHigh = P;
      stopPct = 0.93;
      buyText = `次日弱转强高开打板 ${f2(P)} 元；分歧低吸 ${f2(entryLow)}~${f2(entryHigh)} 元`;
      execute = `首板仅观察，次日高开 3% 以上且竞价放量方可试仓；盘中放量烂板则放弃。`;
    }
    entryMid = (entryLow + entryHigh) / 2;
    stop = P * stopPct;
    t1 = P * 1.10;
    t2 = P * 1.21;
    rr1 = stop < entryMid ? (t1 - entryMid) / (entryMid - stop) : 0;
    rr2 = stop < entryMid ? (t2 - entryMid) / (entryMid - stop) : 0;
    winLose = `以成本线 ${f2(entryMid)} 计，止损 ${f2(stop)}（${((stop / entryMid - 1) * 100).toFixed(1)}%），到 T1 ${f2(t1)} 盈亏比 ${rr1.toFixed(2)}；到 T2 ${f2(t2)} 盈亏比 ${rr2.toFixed(2)}。`;
  } else if (r.level === 'hold') {
    buyText = isOne ? '一字加速，未持筹者无介入点；持筹者破板即离场' : '非核心跟风，不追高；已持筹者破板离场';
    entryLow = entryHigh = entryMid = stop = t1 = t2 = 0;
    stopPct = 0;
    execute = '不新建仓位。持筹者若开板放量且 3 分钟内无法回封，果断止盈。';
    winLose = '无介入价值，不计算盈亏比。';
  } else if (r.level === 'reduce') {
    buyText = '高位爆量烂板，去弱留强，只卖不买';
    entryLow = entryHigh = entryMid = stop = t1 = t2 = 0;
    stopPct = 0;
    execute = '次日低开或冲高无量即减仓；跌破昨日涨停价-3% 清仓。';
    winLose = '撤退优先，不计算盈亏比。';
  } else {
    buyText = '等次日弱转强 / 晋级确认后再介入';
    entryLow = entryHigh = entryMid = stop = t1 = t2 = 0;
    stopPct = 0;
    execute = '当前地位未明，次日看竞价是否弱转强、题材是否持续，确认后再跟随。';
    winLose = '观察期，不计算盈亏比。';
  }

  // 预判走势
  let trend;
  if (isOne) {
    trend = `${r.name} 连续一字加速（${L}板），筹码断层严重；次日若继续一字则持筹格局，一旦开板放量换手>15%且3分钟不回封，即见顶信号，优先止盈。`;
  } else if (L === ctx.maxLbc && L >= 3) {
    trend = `${r.name} 为市场最高空间板（${L}板），资金博弈核心。明日若能温和换手（8-15%）晋级 ${L+1} 板，则打开新高度；若爆量长上影或天地板，则周期见顶。`;
  } else if (L >= 3) {
    trend = `${r.name} 处于高位（${L}板），题材地位${r.badges.includes(r.mainTheme + '龙') ? '核心' : '跟风'}。明日关键看能否分歧转一致，缩量加速则持筹，放量不回封则见顶。`;
  } else if (L === 2) {
    trend = `${r.name} 处于题材启动确认期（2板），${themeHot ? '题材热度足，次日弱转强可晋级3板' : '题材合力不足，需后排跟风配合'}。`;
  } else {
    trend = `${r.name} 为首板，次日需弱转强确认地位；若无题材联动或竞价低于预期，则大概率冲高回落。`;
  }

  // 量能 / 换手操作表
  const volTable = [
    ['缩量封板（换手<5% 且不开板）', '持筹锁仓·强', '不卖；未上车者不追，等分歧'],
    ['缩量开板→快速回封（炸板后迅速封死）', '洗盘', '回封即买点，可打回封'],
    [`放量不回封（换手>15%${turn > 20 ? '，本股 ' + turn.toFixed(1) + '%' : ''}）`, '出货/派发', '减仓或离场，不接飞刀'],
    ['放量后回封（充分换手再封死）', '分歧转一致', '可打回封确认，龙头质量提升'],
  ];

  // 分数阈值操作建议
  const s = r.score;
  let scoreGrade = s >= 70 ? '无脑买' : s >= 55 ? '可参与' : s >= 40 ? '观察' : '放弃';
  let scoreReason = s >= 70 ? '龙头分顶级，空间/封单/题材/换手共振，次日竞价或打板直接上仓位。'
    : s >= 55 ? '龙头分优良，买点清晰，按买入区间分批参与。'
    : s >= 40 ? '龙头分一般，需次日弱转强/晋级确认后再跟随。'
    : '龙头分偏低，跟风或孤立，放弃参与。';
  // 题材地位/决策级别可升一档：已识别为 buy 级别但分数落在观察区间，标记为低位可参与
  if (r.level === 'buy' && scoreGrade === '观察') { scoreGrade = '可参与（低位）'; scoreReason = '题材地位核心（空间龙/题材龙/启动确认），但分数未达 55，可轻仓按买点参与。'; }
  else if (r.level === 'buy' && scoreGrade === '可参与') { scoreReason = '题材地位核心 + 龙头分优良，积极参与。'; }

  return {
    buyText, execute, stop: stop ? f2(stop) + ' 元' : '—', stopPct,
    entryLow: entryLow ? f2(entryLow) : '—', entryHigh: entryHigh ? f2(entryHigh) : '—',
    entryMid: entryMid ? f2(entryMid) : '—', t1: t1 ? f2(t1) : '—', t2: t2 ? f2(t2) : '—',
    rr1: rr1 ? rr1.toFixed(2) : '—', rr2: rr2 ? rr2.toFixed(2) : '—',
    winLose, trend, volTable, scoreGrade, scoreReason,
    volAnchor: `本股参考：涨停价 ${P ? f2(P) : '—'} 元、换手 ${turn ? turn.toFixed(1) : '—'}%、炸板 ${zbc} 次、封板方式 ${r.sealType || '—'}`
  };
};
var detectCycle6 = function detectCycle6(history, emoBase) {
  const days = (history && history.days || []).slice(-6);
  const last = days[days.length - 1] || {};
  const prev = days[days.length - 2] || {};
  const zt = emoBase.zt || 0, maxLbc = emoBase.maxLbc || 0, diverge = emoBase.diverge || 0;
  const jz = emoBase.jiezhi || {}, jinji = jz.jinjiRate, premium = jz.premium;
  const zddb = emoBase.zddb, down = emoBase.down;
  const drop = prev.maxLbc ? (prev.maxLbc - maxLbc) : 0;   // 高度回落幅度
  const trendUp = days.length >= 3 && days[days.length - 3].maxLbc <= maxLbc && maxLbc >= 3;
  let phase, reason, riskLevel;
  // 退潮（需赚钱效应实质恶化，避免仅凭高度回落误判）：
  //   a) 高度断层 drop>=2 且 连板晋级率<30%（高标断板+接力失效）
  //   b) 晋级率<25% 且 溢价转负（接力双杀）
  //   c) 跌停多于涨停（跌停潮）
  const heightBreak = drop >= 2 && jinji != null && jinji < 30;
  const doubleKill = jinji != null && jinji < 25 && premium != null && premium < 0;
  const downTide = zddb != null && zddb < 1 && down > zt;
  if (heightBreak || doubleKill || downTide) {
    phase = '退潮'; riskLevel = 'high';
    const rsn = [];
    if (heightBreak) rsn.push('空间高度自 ' + (prev.maxLbc || '—') + ' 板降至 ' + maxLbc + ' 板');
    if (jinji != null && jinji < 30) rsn.push('昨日连板晋级率 ' + jinji + '%');
    if (premium != null && premium < 0) rsn.push('昨日涨停溢价 ' + premium + '% 转负');
    if (downTide) rsn.push('跌停 ' + down + ' 家多于涨停 ' + zt + ' 家');
    reason = rsn.join('、') + '，赚钱效应崩塌';
  } else if (maxLbc <= 2 && zt < 25) {
    phase = '冰点'; riskLevel = 'mid'; reason = '涨停仅 ' + zt + ' 家、最高 ' + maxLbc + ' 板，情绪极致压缩，等新周期启动';
  } else if (diverge >= 55 && ((jinji != null && jinji < 40) || (premium != null && premium < 0))) {
    phase = '恶性分歧'; riskLevel = 'high'; reason = '炸板率 ' + diverge + '% 高位分歧，接力' + (jinji != null ? '晋级率' + jinji + '%' : '溢价转负') + '，分歧转弱';
  } else if (diverge >= 30 && ((jinji != null && jinji >= 40) || (premium != null && premium >= 1))) {
    phase = '良性分歧'; riskLevel = 'mid'; reason = '炸板率 ' + diverge + '% 有分歧，但' + (jinji != null ? '晋级率' + jinji + '%' : '溢价' + premium + '%') + '承接尚可，分歧中前排换手';
  } else if (maxLbc >= 4 && trendUp && (jinji == null || jinji >= 40)) {
    phase = '发酵主升'; riskLevel = 'low'; reason = '最高 ' + maxLbc + ' 板且高度延续，晋级' + (jinji != null ? jinji + '%' : '尚强') + '，题材发酵主升';
  } else if (prev.maxLbc && prev.maxLbc <= 2 && maxLbc >= 3) {
    phase = '启动'; riskLevel = 'low'; reason = '空间高度自 ' + prev.maxLbc + ' 板回升至 ' + maxLbc + ' 板，新周期启动试错';
  } else {
    phase = diverge >= 45 ? '恶性分歧' : '良性分歧'; riskLevel = 'mid';
    reason = '结构分化（炸板 ' + diverge + '%、最高 ' + maxLbc + ' 板），按' + phase + '对待';
  }
  const ban = phase === '退潮';
  return { phase, riskLevel, reason, ban, trend: days, drop };
};
var themeStrength = function themeStrength(t, ctx) {
  const parts = [];
  // 家数/宽度 25：题材涨停家数
  const w = t.count >= 8 ? 25 : t.count >= 6 ? 22 : t.count >= 4 ? 18 : t.count >= 3 ? 14 : t.count >= 2 ? 10 : 5;
  parts.push(['涨停家数', w, 25, t.count + ' 家']);
  // 连板高度 25：题材内最高板
  const h = t.maxLbc >= 6 ? 25 : t.maxLbc >= 5 ? 22 : t.maxLbc >= 4 ? 18 : t.maxLbc >= 3 ? 14 : t.maxLbc >= 2 ? 9 : 4;
  parts.push(['连板高度', h, 25, '最高 ' + t.maxLbc + ' 板']);
  // 资金体量 20：题材成交额
  const a = t.amount >= 30e8 ? 20 : t.amount >= 15e8 ? 17 : t.amount >= 8e8 ? 13 : t.amount >= 3e8 ? 9 : 4;
  parts.push(['资金体量', a, 20, yi(t.amount) + ' 亿']);
  // 梯队结构 15：有 2 板以上中军加分，一字虚胖扣分
  const lid = t.stocks[0] || {};
  const mid = t.stocks.filter(s => s.lbc >= 2 && s !== lid).length;
  const oneRatio = t.count ? (t.stocks.filter(s => s.isOne).length / t.count) : 0;
  let s = mid >= 3 ? 15 : mid >= 2 ? 12 : mid >= 1 ? 9 : 4;
  if (oneRatio >= 0.5) s -= 5; else if (oneRatio >= 0.35) s -= 2;
  s = Math.max(0, s);
  parts.push(['梯队结构', s, 15, '中军 ' + mid + ' 家 · 一字占比 ' + Math.round(oneRatio * 100) + '%']);
  // 持续性 15：该题材昨日是否出现（跨日延续）
  const prevThemes = (ctx && ctx.prevThemes) || {};
  const cont = prevThemes[t.name] ? 15 : (t.count >= 4 ? 9 : 5);
  parts.push(['题材持续性', cont, 15, prevThemes[t.name] ? '昨日延续' : (t.count >= 4 ? '今日新增·宽度足' : '今日新增')]);
  const score = Math.min(100, parts.reduce((sum, p) => sum + p[1], 0));
  return { score, parts, oneRatio, pass: score >= 60 };
};
var verifyDragon6 = function verifyDragon6(L, t, ctx) {
  const items = [];
  const same = t.stocks || [];
  const add = (name, pass, note) => items.push({ name, pass: !!pass, note });
  // 1 启动时序：板块内上板最早（或并列最早）
  const ftList = same.map(s => s.firstTime || '99:99').filter(Boolean).sort();
  const earliest = ftList[0] || '99:99';
  const first = L.firstTime ? L.firstTime <= earliest : false;
  add('启动时序', first, L.firstTime ? ('首封 ' + L.firstTime + '，板块最早 ' + earliest + (first ? ' · 抢先启动' : ' · 非最早')) : '首封时间缺失［MISSING］');
  // 2 板块带动性：最高板领涨 + 题材宽度
  const leadHigh = L.lbc === t.maxLbc && t.count >= 3;
  add('板块带动性', leadHigh, '题材 ' + t.count + ' 家 · 最高 ' + t.maxLbc + ' 板 · 本票 ' + L.lbc + ' 板' + (leadHigh ? '（领涨核心）' : '（非领涨或宽度不足）'));
  // 3 它涨后排跟随：板块内除它外涨停家数（后排响应）
  const follow = same.filter(s => s !== L).length;
  add('后排跟随', follow >= 2, '本票涨停后板块内另有 ' + follow + ' 家涨停' + (follow >= 2 ? '（梯队共振）' : '（跟随不足·孤军）'));
  // 4 它分歧板块是否紧张：本票炸板时板块整体炸板联动（收盘快照用炸板比例近似，标注口径）
  const zbc = L.zbc || 0;
  const tZbc = same.filter(s => (s.zbc || 0) > 0).length;
  const tOpenRatio = same.length ? tZbc / same.length : 0;
  const tenseOk = zbc === 0 ? true : (tOpenRatio < 0.5); // 本票无炸板=不触发；有炸板时板块未大面积炸板=承接尚可
  add('分歧时板块紧张度', tenseOk, '本票炸板 ' + zbc + ' 次 · 板块炸板 ' + tZbc + '/' + same.length + ' 家（' + Math.round(tOpenRatio * 100) + '%）' + (zbc > 0 ? '［收盘快照近似·需盘中确认分歧瞬间承接］' : '（无分歧不触发）'));
  // 5 它走弱板块同步退潮：昨日板块龙头今日表现（跨日快照近似，标注口径）
  const yCodes = (ctx && ctx.yCodes) || [];
  const yHit = yCodes.filter(c => (c.lbc || 0) >= 2).length;
  const premiumOk = ctx && ctx.emoBase && ctx.emoBase.jiezhi && ctx.emoBase.jiezhi.premium != null
    ? ctx.emoBase.jiezhi.premium >= 0 : null;
  const syncOk = premiumOk !== false; // 溢价为正/未知不否决；溢价为负提示退潮联动
  add('走弱时板块退潮', syncOk, '昨日连板股 ' + yHit + ' 只 · 昨日涨停今日溢价 ' + (premiumOk == null ? 'MISS' : (premiumOk ? '为正' : '转负')) + '［跨日快照近似·需盘中确认联动］');
  // 6 成交承接健康：换手 + 封单 + 非一字 + 成交额
  const turn = L.turnoverRate || 0;
  const isOne = /一字/.test(L.sealType || '') || L.isOne;
  const dealOk = !isOne && turn >= 3 && turn <= 28 && (L.fund || 0) > 0 && (L.amount || 0) > 0;
  add('成交承接健康', dealOk, (isOne ? '一字无换手' : '换手 ' + turn.toFixed(1) + '%') + ' · 封单 ' + yi(L.fund || 0) + '亿 · 成交 ' + yi(L.amount || 0) + '亿' + (dealOk ? '（承接健康）' : '（承接不足）'));
  // 总评：一字直接否；至少4项通过且必含带动性+承接
  const passCount = items.filter(x => x.pass).length;
  const core2 = items[1].pass && items[5].pass;
  const pass = !isOne && passCount >= 4 && core2;
  return { pass, passCount, total: items.length, items, isOne, first, leadHigh, follow, dealOk };
};
var evalLHB = function evalLHB(lhb, seats) {
  if (!lhb || !lhb.tradeId) return { have: false, score: 0, tags: [], text: '暂无龙虎榜，以分时承接、量价为准' };
  const tags = []; let score = 0;
  const net = lhb.net || 0;
  if (net > 0) { score += 10; tags.push('龙虎榜净买入 ' + yi(net) + ' 亿（合力）'); }
  else { score -= 12; tags.push('龙虎榜净卖出 ' + yi(Math.abs(net)) + ' 亿（出货）'); }
  if (seats && seats.buy && seats.buy.length) {
    const buy = seats.buy, sell = seats.sell || [];
    const buyNet = buy.reduce((a, x) => a + (x.net || 0), 0);
    const selNet = sell.reduce((a, x) => a + (x.net || 0), 0);
    if (buyNet > 0 && buyNet > Math.abs(selNet) * 0.6) { score += 8; tags.push('买方席位合力 ' + yi(buyNet) + ' 亿'); }
    const lasaBuy = buy.filter(x => /拉萨/.test(x.name || '')).length;
    const lasaSell = sell.filter(x => /拉萨/.test(x.name || '')).length;
    if (lasaBuy || lasaSell) {
      score -= 10; tags.push('拉萨量化席位' + (lasaBuy ? '买' + lasaBuy : '') + (lasaSell ? '卖' + lasaSell : '') + '（不稳定资金）');
    }
    const buyNames = buy.map(x => x.name);
    const overlap = sell.filter(x => buyNames.indexOf(x.name) >= 0).length;
    const lowRise = buy.filter(x => x.rise3 != null && x.rise3 < 25).length;
    if (overlap >= 2 || lowRise >= 3) { score -= 8; tags.push('一日游席位特征（买卖重叠' + overlap + ' / 低成功率' + lowRise + '）'); }
    if (buyNet > 0 && overlap === 0 && !lasaBuy) { score += 4; tags.push('席位结构干净'); }
  }
  score = Math.max(-30, Math.min(25, score));
  return { have: true, score, tags, text: tags.join('；'), net };
};
var heightExpect = function heightExpect(L, t, ctx) {
  const maxLbc = (ctx && ctx.maxLbc) || L;
  const room = t.count >= 6 ? 2 : (t.count >= 4 ? 1 : 0);
  const target = Math.min(L + room + 1, maxLbc + 1);
  let reg = '', cash = '';
  if (target >= 7) { reg = '⚠️ ' + target + ' 板进入异动监管重点区，随时可能特停/窗口指导'; cash = '临近监管红线，冲高即兑现，不恋战'; }
  else if (target >= 5) { reg = '⚠️ ' + target + ' 板关注异动公告与监管问询'; cash = '达到 ' + target + ' 板先减半，剩余看承接'; }
  else { reg = target + ' 板以下监管压力可控'; cash = '达到 ' + target + ' 板（次日再板）兑现大半'; }
  return { target, reg, cash, text: '动态高度 ' + L + ' 板 → 目标 ' + target + ' 板' };
};
var threeQuestions = function threeQuestions(L, t, ctx) {
  const zbc = L.zbc || 0;
  const opened = zbc > 0 || (L.firstTime && L.lastTime && L.firstTime !== L.lastTime);
  if (!opened) return { triggered: false, pass: true, items: [], text: '无炸板/开板分歧，三问不触发' };
  const same = t.stocks || [];
  // Q1 板块有没有集体走弱：板块炸板比例 < 50% 视为未集体走弱
  const tZbc = same.filter(s => (s.zbc || 0) > 0).length;
  const ratio = same.length ? tZbc / same.length : 0;
  const q1 = ratio < 0.5;
  // Q2 炸板后是否持续承接并稳住价格：收盘仍封住（在涨停池）+ 封板率/封单（收盘快照近似）
  const sealRate = L.sealRate || 0;
  const q2 = (L.fund || 0) > 0 && (sealRate >= 50 || !sealRate);
  // Q3 随后有没有资金回流、重新转强：分时资金流收盘快照无法还原，用龙虎榜净买入代理 + 如实标注
  const lh = ctx && ctx.lhbEval;
  const q3 = lh && lh.have ? lh.net > 0 : null; // null=无据，按不严判但标注
  const items = [
    { q: '① 板块有没有集体走弱？', pass: q1, note: '板块炸板 ' + tZbc + '/' + same.length + '（' + Math.round(ratio * 100) + '%）' + (q1 ? ' · 未集体走弱' : ' · 集体走弱') },
    { q: '② 炸板后是否持续承接并稳住价格？', pass: q2, note: '收盘封住 · 封单 ' + yi(L.fund || 0) + '亿 · 封板率 ' + (sealRate || '—') + '［收盘快照近似］' },
    { q: '③ 随后是否有资金回流、重新转强？', pass: q3, note: q3 == null ? '无当日分时资金流数据［MISSING·需盘中确认］' : (q3 ? '龙虎榜净买入·资金回流' : '龙虎榜净卖出·未确认回流') + '［代理口径］' }
  ];
  const pass = q1 && q2 && q3 !== false; // 三项全过，或有据但不否决（缺据不硬凑买点，见 makePlan 的 MISSING 处理）
  const strictPass = q1 && q2 && q3 === true; // 严格三项全过
  return { triggered: true, pass, strictPass, items, text: '分歧三问：' + (strictPass ? '三项全过' : '未全过/缺据') };
};
var volumeAccel = function volumeAccel(bars) {
  if (!bars || bars.length < 4) return { hit: false, text: 'K线不足，缩量加速无法判定' };
  const v = bars.slice(-3).map(b => Number(b[5]) || 0);
  const c = bars.slice(-3).map(b => Number(b[2]) || 0);
  const shrink = v[2] < v[1] && v[1] < v[0] && v[0] > 0;
  const rising = c[2] >= c[1] && c[1] >= c[0];
  const hit = shrink && rising;
  return { hit, text: hit ? ('近3日量能 ' + v.map(x => (x / 1e4).toFixed(0) + '万').join('→') + ' 连续缩量且价升，属缩量加速') : '非连续缩量加速' };
};
var positionCap = function positionCap(c6, verify, lhbEval) {
  const ph = c6 && c6.phase;
  let cap = ph === '发酵主升' ? 50 : ph === '启动' ? 30 : ph === '良性分歧' ? 20 : 0;
  if (verify && verify.passCount >= 5) cap += 10;
  if (lhbEval && lhbEval.have && lhbEval.score < 0) cap -= 10;
  cap = Math.max(0, Math.min(50, cap));
  return { cap, text: cap ? ('单票仓位上限 ' + cap + '%（' + ph + '周期，' + (verify ? verify.passCount + '/6项核验' : '') + '）') : '情绪周期不支持接力，仓位上限 0（空仓）' };
};
var exitCheck = function exitCheck(L, t, ctx) {
  const items = [];
  const add = (name, ok, note) => items.push({ name, ok: !!ok, note });
  // 分歧后是否修复：炸板后收盘仍封住
  const repaired = (L.zbc || 0) === 0 || ((L.fund || 0) > 0);
  add('分歧后是否修复', repaired, (L.zbc || 0) === 0 ? '未分歧' : ('炸板 ' + L.zbc + ' 次，收盘' + (repaired ? '回封修复' : '未修复')));
  // 板块资金是否撤退：成交额 + 昨日溢价
  const pr = ctx && ctx.emoBase && ctx.emoBase.jiezhi && ctx.emoBase.jiezhi.premium;
  const fundNotOut = (t.amount || 0) > 0 && !(pr != null && pr < 0);
  add('板块资金是否撤退', fundNotOut, '板块成交 ' + yi(t.amount || 0) + '亿 · 昨日涨停溢价 ' + (pr == null ? 'MISS' : pr + '%') + (fundNotOut ? ' · 未见撤退' : ' · 资金撤退迹象'));
  // 后排是否大面积亏钱：板块炸板比例
  const same = t.stocks || [];
  const tZbc = same.filter(s => (s.zbc || 0) > 0).length;
  const badRatio = same.length ? tZbc / same.length : 0;
  add('后排亏钱效应', badRatio < 0.5, '板块炸板 ' + tZbc + '/' + same.length + '（' + Math.round(badRatio * 100) + '%）' + (badRatio < 0.5 ? ' · 可控' : ' · 大面积亏钱'));
  // 原买入逻辑是否成立：情绪仍允许 + 真龙核验仍通过
  const logicOk = ctx && ctx.dragon && ctx.dragon.pass && ctx.c6 && ['启动', '发酵主升', '良性分歧'].indexOf(ctx.c6.phase) >= 0;
  add('原买入逻辑是否成立', logicOk, logicOk ? '情绪允许 + 真龙核验通过' : '情绪不支持或真龙核验已失效');
  const invalid = items.some(x => !x.ok);
  return { invalid, items, text: invalid ? '买入逻辑失效：核心条件消失，禁止补仓摊低成本，按结构止损离场' : '核心条件仍在，持有期按结构止损执行' };
};
var makePlan = function makePlan(leader, t, cycle6, lhbEval, ctx, opts) {
  const P = leader.ztPrice || 0, L = leader.lbc;
  const isOne = /一字/.test(leader.sealType) || leader.isOne;
  const turn = leader.turnoverRate || 0;
  const op = opts || {};
  const dragon = op.dragon || null, tq = op.threeQ || null, va = op.volumeAccel || null;
  // 无买点判定（不给价格）：一字 / 缩量加速 / 分歧三问未全过 / 情绪不支持
  const noBuy = isOne || (va && va.hit) || (tq && tq.triggered && !tq.strictPass) || (cycle6 && cycle6.ban);
  let noBuyWhy = '';
  if (isOne) noBuyWhy = '一字加速无换手，未给介入点，只观察';
  else if (va && va.hit) noBuyWhy = '连续缩量加速，禁止追高，只观察等量能换手';
  else if (tq && tq.triggered && !tq.strictPass) noBuyWhy = '分歧三问未全过/缺当日分时资金数据，不硬凑买点，只观察';
  else if (cycle6 && cycle6.ban) noBuyWhy = '情绪周期不支持接力，空仓观望';
  let mode, modeName, trigger, entryLow, entryHigh, stopStruct, maxLoss, stops = [];
  if (noBuy) {
    mode = 'observe'; modeName = '只观察·不推荐买入';
    trigger = noBuyWhy + '；观察条件：' + (isOne ? '开板换手且分歧转强后再评估' : '次日竞价不弱、分时承接站稳、板块继续共振再评估');
  } else if (L === 1) {
    mode = 'first'; modeName = '破局首板试错';
    trigger = '竞价高开 3%+ 且竞价量能放大、题材有联动 → 开盘试仓；低开或平开无量为弱，放弃';
    entryLow = P ? P * 0.98 : 0; entryHigh = P ? P * 1.02 : 0; maxLoss = 0.08;
  } else if (L >= 3 && turn >= 8) {
    mode = 'ruan'; modeName = '弱转强低吸';
    trigger = '昨分歧/烂板，今竞价高开超预期（+3%以上）且承接强 → 分时回踩均价线低吸';
    entryLow = P ? P * 0.96 : 0; entryHigh = P ? P * 0.99 : 0; maxLoss = 0.06;
  } else if (L >= 2 && turn >= 3) {
    mode = 'board'; modeName = '换手确认打板';
    trigger = '换手充分后放量回封 → 打回封确认；或竞价弱转强高开直接打板';
    entryLow = P ? P * 0.97 : 0; entryHigh = P ? P * 1.00 : 0; maxLoss = 0.07;
  } else {
    mode = 'back'; modeName = '龙回头低吸';
    trigger = '龙头调整后回踩 5 日/10 日线缩量企稳 → 低吸博反包';
    entryLow = P ? P * 0.93 : 0; entryHigh = P ? P * 0.97 : 0; maxLoss = 0.06;
  }
  // 结构止损（优先）+ 最大允许亏损
  const ma5 = leader.ma5 || 0, ma10 = leader.ma10 || 0;
  if (ma5) stops.push('跌破 5 日线 ' + f2(ma5));
  if (ma10) stops.push('跌破 10 日线 ' + f2(ma10));
  stops.push('分时关键承接位跌破且 3 分钟不回封');
  stops.push('板块共振破位（题材龙头/中军跳水）');
  const priceStop = (entryLow && maxLoss) ? f2(entryLow * (1 - maxLoss)) : null;
  const he = heightExpect(L, t, ctx);
  // 分批止盈（无买点模式不适用）
  const t1 = P ? f2(P * 1.10) : '—', t2 = P ? f2(P * 1.21) : '—';
  const takeProfit = noBuy
    ? '无合格买点，止盈不适用；仅观察，持有者按退出校验与结构止损处理'
    : 'T1 ' + t1 + ' 元（+10%）先减半；T2 ' + t2 + ' 元再减；剩余以 5 日线为生命线。' + he.cash;
  const risks = [];
  if (cycle6 && cycle6.riskLevel === 'high') risks.push('情绪周期' + cycle6.phase + '，高风险');
  if (lhbEval && lhbEval.have && lhbEval.score < 0) risks.push('龙虎榜席位偏出货');
  if (t.oneRatio >= 0.5) risks.push('题材一字占比虚胖');
  if (dragon && !dragon.pass) risks.push('真龙核验 ' + dragon.passCount + '/' + dragon.total + ' 项，未达标');
  if (tq && tq.triggered && !tq.strictPass) risks.push('分歧三问未全过');
  if (va && va.hit) risks.push('连续缩量加速');
  if (P && maxLoss && !noBuy) risks.push('最大允许亏损 ' + (maxLoss * 100).toFixed(0) + '%（' + priceStop + ' 元）');
  return {
    noBuy, noBuyWhy, mode, modeName, trigger,
    entryLow: entryLow ? f2(entryLow) : '—', entryHigh: entryHigh ? f2(entryHigh) : '—',
    stopStruct: stops.join(' / '), priceStop: priceStop || '—', maxLoss, takeProfit,
    height: he, risks: risks.join('；') || '无特别风险',
  };
};
var buildDecision = function buildDecision(themes, ctx) {
  const c6 = ctx.cycle6 || detectCycle6({ days: ctx.history && ctx.history.days || [] }, ctx.emoBase || {});
  const emo = ctx.emoBase || {};
  const jz = emo.jiezhi || {};
  // ===== 顶层窗口判定（规则1/2）：四条件同时满足才进龙窗口 =====
  const checks = [];
  const addC = (name, pass, detail) => checks.push({ name, pass: !!pass, detail });
  // 情绪周期是否允许龙头接力
  const moodAllow = ['启动', '发酵主升', '良性分歧'].indexOf(c6.phase) >= 0;
  addC('情绪周期允许接力', moodAllow, c6.phase + '：' + (moodAllow ? '允许龙头接力' : '不支持接力（退潮/恶性分歧/冰点）'));
  // 明确最强资金方向：最强板块≥60分且领先次强
  const scored0 = themes.map(t => ({ t, st: themeStrength(t, ctx) })).filter(s => s.st.pass);
  scored0.sort((a, b) => b.st.score - a.st.score || b.t.count - a.t.count);
  const top = scored0[0] || null;
  const lead = top ? (scored0[1] ? top.st.score - scored0[1].st.score : 15) : 0;
  const dirOk = !!top && lead >= 5;
  addC('明确最强资金方向', dirOk, top ? (top.t.name + ' ' + top.st.score + '分，领先次强 ' + lead + '分') : '无板块达60分，方向不明');
  // 持续赚钱效应 + 梯队共振
  const profit = (jz.premium != null ? jz.premium >= 0 : null);
  const ladder = top ? (top.t.count >= 3 && top.t.stocks.filter(s => s.lbc >= 2).length >= 1) : false;
  const moneyOk = !!top && ladder && profit !== false;
  addC('板块赚钱效应+梯队共振', moneyOk, top ? ('梯队 ' + top.t.count + '家/连板 ' + top.t.stocks.filter(s => s.lbc >= 2).length + ' · 昨日溢价 ' + (profit == null ? 'MISS' : (profit ? '正' : '负'))) : '无合格主线');
  // 合格真龙（在最强方向内核验）
  const lid = top ? top.t.stocks[0] : null;
  const dragon = lid ? verifyDragon6(lid, top.t, ctx) : null;
  addC('合格真龙（辨识度/带动/活跃）', dragon && dragon.pass, dragon ? ('核验 ' + dragon.passCount + '/' + dragon.total + ' 项' + (dragon.pass ? ' · 达标' : ' · 未达标')) : '无候选核心');
  const allPass = checks.every(c => c.pass);
  // ===== 空窗口：不生成任何标的 =====
  if (!allPass || !top) {
    const failNames = checks.filter(c => !c.pass).map(c => c.name);
    let emptyKind = '无主线';
    if (!moodAllow) emptyKind = '情绪不支持';
    else if (!dirOk || !moneyOk) emptyKind = '无主线';
    else if (!dragon || !dragon.pass) emptyKind = '无合格真龙';
    return {
      mode: '空窗口', emptyKind, ban: true, checks, cycle6: c6,
      themeRank: [], main: null, watch: null, backup: null,
      emptyReason: '未同时满足龙窗口四条件：' + failNames.join('、') + '。进入空仓等待，不生成可买标的，不硬凑早盘计划。',
      impulseGuard: '上一笔利润不得自动授权下一笔交易，继续空仓等待。',
      banText: '空窗口：' + emptyKind + '，空仓等待，无标的',
    };
  }
  // ===== 龙窗口：④ 分歧承接（三问）+ ⑤ 可执行买点 =====
  // 龙虎榜评估（对真龙）
  const lhb = (ctx.lhbMap || {})[lid.code];
  const lhbEval = evalLHB(lhb, lhb && lhb.seats);
  const tq = threeQuestions(lid, top.t, { lhbEval });
  const va = { hit: false, text: 'K线待补算' }; // 真实缩量加速在 K线就绪后重判（浏览器端用 window.KL）
  const plan = makePlan(lid, top.t, c6, lhbEval, ctx, { dragon, threeQ: tq, volumeAccel: va });
  const cap = positionCap(c6, dragon, lhbEval);
  const ex = exitCheck(lid, top.t, { emoBase: emo, dragon, c6 });
  const main = { lid, t: top.t, st: top.st, verify: dragon, threeQ: tq, lhbEval, volumeAccel: va, plan, positionCap: cap, exitCheck: ex };
  // 观察备选：最多1只次强票，明确「只观察，不推荐买入」
  let watch = null;
  if (scored0[1]) {
    const w = scored0[1];
    const wLid = w.t.stocks[0];
    const wLhb = (ctx.lhbMap || {})[wLid.code];
    const wLhbEval = evalLHB(wLhb, wLhb && wLhb.seats);
    const wPlan = makePlan(wLid, w.t, c6, wLhbEval, ctx, { dragon: null, threeQ: { triggered: false, strictPass: false }, volumeAccel: { hit: false } });
    watch = { lid: wLid, t: w.t, st: w.st, lhbEval: wLhbEval, plan: wPlan, watchOnly: true,
      note: '只观察，不推荐买入：用于观察板块强弱，非真龙，不进入推荐区' };
  }
  // 强度排序表：每条带唯一龙头 + 席位评估（供 renderHTML 展示）
  const rank = scored0.map(s => {
    const sLid = s.t.stocks[0];
    const sLhb = (ctx.lhbMap || {})[sLid.code];
    return { t: s.t, st: s.st, lid: sLid, lhbEval: evalLHB(sLhb, sLhb && sLhb.seats) };
  });
  return {
    mode: '龙窗口', emptyKind: '', ban: false, checks, cycle6: c6,
    themeRank: rank, main, watch, backup: null,
    emptyReason: '', impulseGuard: '', banText: '',
  };
};
var radarMA = function radarMA(bars, n, idx) {
  if (!bars || bars.length < n) return 0;
  let s = 0; for (let i = bars.length - n; i < bars.length; i++) s += (+bars[i][idx] || 0);
  return s / n;
};
var radarIsOne = function radarIsOne(r) { return /一字/.test(r.sealType || '') || !!r.isOne; };
var radarStatus = function radarStatus(r, bars) {
  const isOne = radarIsOne(r), zbc = r.zbc || 0, ft = r.firstTime || '';
  let volRatio = null;
  if (bars && bars.length >= 6) {
    const v5 = radarMA(bars.slice(0, -1), 5, 5), vt = +bars[bars.length - 1][5] || 0;
    if (v5 > 0) volRatio = +(vt / v5).toFixed(2);
  }
  if (isOne && zbc === 0) return { label: '加速', note: '连续一字/秒板封死，无换手，未持筹者无介入点' };
  if (zbc > 0) return { label: '分歧', note: '盘中开板' + zbc + '次后回封，分歧转一致待次日确认' };
  if (bars && bars.length >= 4) {
    const p2 = bars[bars.length - 2];
    if (p2 && +p2[2] < +p2[1]) return { label: '回踩', note: '昨日收阴回踩，今日反包涨停，关注承接延续' };
  }
  if (volRatio != null && volRatio < 0.7) return { label: '缩量', note: '今日量能仅为5日均量' + (volRatio * 100).toFixed(0) + '%，缩量涨停，需次日补量' };
  if (ft && ft <= '10:00:00') return { label: '换手', note: '早盘' + ft.slice(0, 5) + '快速封板，换手健康' };
  return { label: '换手', note: '盘中换手封板，非一字，有介入点' };
};
var radarScore = function radarScore(r, bars) {
  const items = [], failed = [];
  const turn = r.turnoverRate || 0;
  let v = 5, note = '换手数据缺失';
  if (turn >= 2 && turn <= 15) { v = 10; note = '换手' + turn.toFixed(1) + '%健康'; }
  else if (turn > 15) { v = 5; note = '换手' + turn.toFixed(1) + '%偏高，仅标风险不剔除'; failed.push('换手率' + turn.toFixed(1) + '%>15%（标风险不删）'); }
  else if (turn > 0) { v = 4; note = '换手' + turn.toFixed(1) + '%，缩量一字/秒板'; failed.push('换手率不足2%，参与度低'); }
  items.push({ name: '换手健康', val: v, max: 10, note });
  const lbc = r.lbc || 1, hv = Math.min(10, lbc * 2.5);
  items.push({ name: '连板高度', val: hv, max: 10, note: lbc + '板' + (lbc < 3 ? '，高度偏低仅备注' : '') });
  if (lbc < 2) failed.push('首板，带动性未确认');
  let vv = 5, volNote = '量能数据缺失';
  if (bars && bars.length >= 6) {
    const v5 = radarMA(bars.slice(0, -1), 5, 5), vt = +bars[bars.length - 1][5] || 0, ratio = v5 > 0 ? vt / v5 : 0;
    if (ratio >= 1 && ratio <= 2.5) { vv = 10; volNote = '放量' + ratio.toFixed(2) + '倍健康'; }
    else if (ratio < 0.7) { vv = 4; volNote = '缩量' + ratio.toFixed(2) + '倍，需补量'; failed.push('缩量涨停（量比' + ratio.toFixed(2) + '），次日需补量'); }
    else if (ratio > 3) { vv = 6; volNote = '爆量' + ratio.toFixed(2) + '倍，注意分歧'; failed.push('爆量（量比' + ratio.toFixed(2) + '）'); }
    else { vv = 7; volNote = '量比' + ratio.toFixed(2); }
  }
  items.push({ name: '量能', val: vv, max: 10, note: volNote });
  let m60v = 5, m60note = 'K线不足60日';
  if (bars && bars.length >= 60) {
    const close = +bars[bars.length - 1][2] || 0, ma60 = radarMA(bars, 60, 2);
    if (close > ma60 * 1.05) { m60v = 10; m60note = '站上MA60 ' + ((close / ma60 - 1) * 100).toFixed(0) + '%'; }
    else if (close > ma60) { m60v = 7; m60note = '略高于MA60'; }
    else { m60v = 2; m60note = '低于MA60，弱势'; failed.push('收盘低于MA60（差' + (close - ma60).toFixed(2) + '元），仅标注不删'); }
  }
  items.push({ name: '60日线', val: m60v, max: 10, note: m60note });
  let chv = 5, chnote = 'K线不足';
  if (bars && bars.length >= 20) {
    const m5 = radarMA(bars, 5, 2), m10 = radarMA(bars, 10, 2), m20 = radarMA(bars, 20, 2);
    if (m5 > m10 && m10 > m20) { chv = 10; chnote = 'MA5>MA10>MA20 多头排列'; }
    else if (m5 > m10) { chv = 7; chnote = 'MA5>MA10，中期未完全转多'; failed.push('非完整上升通道（MA10≤MA20）'); }
    else { chv = 3; chnote = '均线空头/纠缠'; failed.push('均线非多头排列，趋势待修复'); }
  }
  items.push({ name: '上升通道', val: chv, max: 10, note: chnote });
  return { total: items.reduce((a, b) => a + b.val, 0), items, failed };
};
var radarHardExclude = function radarHardExclude(r, bars, t) {
  const isOne = radarIsOne(r), zbc = r.zbc || 0, lbc = r.lbc || 1;
  if (t.count <= 1 && !r.reason) return { cat: '纯蹭概念', reason: '无板块共振，独立涨停且无明确题材驱动' };
  if (bars && bars.length >= 60) {
    const close = +bars[bars.length - 1][2] || 0, ma60 = radarMA(bars, 60, 2), ma60prev = radarMA(bars.slice(0, -5), 60, 2);
    if (ma60 > 0 && close < ma60 && ma60prev >= ma60) return { cat: '跌破60日线', reason: '收盘' + close.toFixed(2) + '低于MA60 ' + ma60.toFixed(2) + '且均线走平下行，反抽无力' };
  }
  if (bars && bars.length >= 20) {
    const p2 = bars[bars.length - 2], v5 = radarMA(bars.slice(0, -2), 5, 5), gain20 = (+bars[bars.length - 1][2] / +bars[bars.length - 20][2] - 1);
    if (p2 && v5 > 0 && gain20 > 0.5) {
      const body = (+p2[1] - +p2[2]) / +p2[1];
      if (body > 0.05 && +p2[5] > v5 * 1.8) return { cat: '高位放量长阴', reason: '近20日涨幅' + (gain20 * 100).toFixed(0) + '%，前日放量长阴（实体' + (body * 100).toFixed(0) + '%）出货形态' };
    }
  }
  if (lbc >= 8) return { cat: '监管异动', reason: '连续' + lbc + '板，触发严重异常波动监管压力' };
  if (bars && bars.length >= 20) {
    const gain20 = (+bars[bars.length - 1][2] / +bars[bars.length - 20][2] - 1);
    if (gain20 > 1.8) return { cat: '监管异动', reason: '近20日涨幅' + (gain20 * 100).toFixed(0) + '%，累计涨幅过大，监管问询风险高' };
  }
  if (isOne && lbc >= 3 && zbc > 0) return { cat: '一字承接崩坏', reason: '连续' + lbc + '板一字后开板' + zbc + '次，承接转弱' };
  return null;
};
var radarIdentity = function radarIdentity(r, t, maxLbc, themeTop) {
  const p = [];
  if ((r.lbc || 1) === maxLbc && maxLbc >= 2) p.push('空间龙(' + r.lbc + '板)');
  if (themeTop && r.code === themeTop.code && r.lbc >= 2) p.push(t.name + '题材龙');
  if (radarIsOne(r)) p.push('一字龙');
  else if (r.lbc >= 2 && (r.zbc || 0) === 0) p.push('换手龙');
  if (themeTop && r.code !== themeTop.code && r.lbc >= 2) p.push('补涨龙');
  if ((r.lbc || 1) === 1 && t.count >= 3) p.push('首板带动');
  if (!p.length) p.push('前排个股');
  return p.join('·');
};
var radarTriggers = function radarTriggers(r, bars, t, st) {
  const out = [];
  if (st === '加速') out.push('竞价高开≥3%且封单不减 → 排板试错；开板即走，不接一字');
  else if (st === '分歧') out.push('回踩分时均价不破 + 量能温和 → 低吸；放量跌破均价线 → 放弃');
  else if (st === '缩量') out.push('次日量比>1.2补量且站稳5日线 → 跟进；继续缩量冲高 → 不追');
  else if (st === '回踩') out.push('EMA5/10不破 + 分时承接 → 低吸；有效跌破 → 放弃');
  else out.push('竞价承接强 + 板块≥3家共振 → 打板/回封；板块走弱 → 观望');
  if (t.count >= 3) out.push('板块共振：题材次日≥3家涨停且龙头不A杀，才确认持续性');
  return out;
};
var buildRadar = function buildRadar(themes, ctx) {
  const cycle6 = ctx.cycle6 || { phase: '—', riskLevel: 'mid', reason: '', ban: false };
  const emo = ctx.emoBase || {}, maxLbc = ctx.maxLbc || 0, klines = ctx.klines || {};
  const scored = themes.map(t => ({ t, st: themeStrength(t, ctx) })).sort((a, b) => b.st.score - a.st.score || b.t.count - a.t.count);
  const themeRank = scored.map(s => ({ name: s.t.name, count: s.t.count, maxLbc: s.t.maxLbc, amount: s.t.amount, score: s.st.score, leader: s.t.leader }));
  let raw = 0; const groupA = [], groupB = [], excluded = [];
  scored.forEach(s => {
    const t = s.t, top = t.stocks[0];
    t.stocks.forEach(r => {
      raw++;
      const bars = klines[r.code] || null;
      const ex = radarHardExclude(r, bars, t);
      if (ex) { excluded.push({ code: r.code, name: r.name, theme: t.name, cat: ex.cat, reason: ex.reason }); return; }
      const st = radarStatus(r, bars), sc = radarScore(r, bars);
      const lhb = (ctx.lhbMap || {})[r.code], lhbEval = evalLHB(lhb, lhb && lhb.seats);
      const cand = {
        code: r.code, name: r.name, lbc: r.lbc || 1, theme: t.name,
        identity: radarIdentity(r, t, maxLbc, top), badges: r.badges || [],
        status: st.label, statusNote: st.note, score: sc.total, scoreItems: sc.items, failed: sc.failed,
        triggers: radarTriggers(r, bars, t, st.label),
        isOne: radarIsOne(r), sealType: r.sealType || '', firstTime: r.firstTime || '', lastTime: r.lastTime || '',
        zbc: r.zbc || 0, turnoverRate: r.turnoverRate || 0, fund: r.fund || 0, floatCap: r.floatCap || 0, ztPrice: r.ztPrice || 0,
        lhbEval, themeScore: s.st.score,
      };
      const isSpace = (r.lbc === maxLbc && maxLbc >= 2);
      const isThemeTop = (r.code === top.code && r.lbc >= 2);
      const isTurnDragon = (!cand.isOne && r.lbc >= 2 && (r.zbc || 0) <= 1);
      if (isSpace || isThemeTop || (isTurnDragon && r.lbc >= 3 && t.count >= 3)) groupA.push(cand);
      else if (r.lbc >= 2 || (r.lbc === 1 && t.count >= 3 && r.firstTime && r.firstTime <= '09:45:00')) groupB.push(cand);
      // 后排跟风/纯低位首板：不硬排除，但不进 A/B 推荐区（规则5）
    });
  });
  const cmp = (a, b) => b.themeScore - a.themeScore || b.lbc - a.lbc || b.score - a.score;
  groupA.sort(cmp); groupB.sort(cmp);
  const pickWatch = (arr, n) => { const seen = {}, out = []; for (const c of arr) { if (seen[c.theme]) continue; seen[c.theme] = 1; out.push(c); if (out.length >= n) break; } return out; };
  return {
    mode: '候选雷达', cycleBg: { phase: cycle6.phase, riskLevel: cycle6.riskLevel, reason: cycle6.reason, mood: emo.mood || '' },
    totalRaw: raw, totalExcluded: excluded.length, themeRank,
    groupA, groupB, watchA: pickWatch(groupA, 2), watchB: pickWatch(groupB, 2), excluded,
  };
};
var driveSelect = function driveSelect(radar, ctx) {
  const klines = (ctx && ctx.klines) || {};
  const themeRank = (radar && radar.themeRank) || [];
  const all = [].concat((radar && radar.groupA) || [], (radar && radar.groupB) || []);
  // 带动身份判定：名称含"空间龙/题材龙/换手龙/情绪龙/龙头"且非纯补涨；或题材龙头且板块强度≥60
  const driveRole = c => {
    const id = c.identity || '', bg = (c.badges || []).join('/');
    // 真带动身份优先（空间/情绪/换手龙）
    if (/空间龙/.test(id)) return '空间龙';
    if (/情绪龙/.test(id)) return '情绪龙';
    if (/换手龙/.test(id)) return '换手龙';
    // 补涨龙/跟风/后排是跟随者，不是带动者 → 剔除（除非同时带上面的真龙身份）
    if (/补涨|跟风|后排/.test(id + bg)) return '';
    if (/题材龙/.test(id)) return '题材龙';
    if (/首板带动/.test(id)) return '首板带动';
    return '';
  };
  const picked = [];
  all.forEach(c => {
    const role = driveRole(c);
    if (!role) return;
    const tr = themeRank.find(t => t.name === c.theme) || {};
    picked.push(Object.assign({}, c, {
      driveRole: role,
      boardCount: tr.count || 0, boardMaxLbc: tr.maxLbc || 0, boardScore: tr.score || c.themeScore || 0,
      bars: klines[c.code] || null,
    }));
  });
  // 排序：题材强度 → 连板高度 → 带动角色权重
  const roleW = { 空间龙: 4, 情绪龙: 3, 换手龙: 3, 题材龙: 2, 首板带动: 1 };
  picked.sort((a, b) => (b.boardScore - a.boardScore) || (b.lbc - a.lbc) || ((roleW[b.driveRole] || 0) - (roleW[a.driveRole] || 0)));
  // 同一题材最多保留 2 只（龙头 + 换手龙），避免堆票
  const seen = {}, out = [];
  picked.forEach(c => { const k = c.theme; seen[k] = (seen[k] || 0) + 1; if (seen[k] <= 2) out.push(c); });
  return out;
};
var driveTiers = function driveTiers(c) {
  const P = Number(c.ztPrice) || 0;
  if (!P) return null;
  const f2 = x => (Math.round(x * 100) / 100).toFixed(2);
  const pc = x => ((x - P) / P * 100).toFixed(1);
  const bars = c.bars || null;
  let ma5 = 0;
  if (bars && bars.length >= 5) { const cl = bars.slice(-5).map(b => Number(b[2]) || 0); ma5 = cl.reduce((a, b) => a + b, 0) / 5; }
  // 四档价格线（相对今日涨停收盘价 P）
  const up5 = P * 1.05, up3 = P * 1.03, dn3 = P * 0.97, dn6 = P * 0.94;
  const tiers = [
    {
      key: 'super', label: '超预期', tag: '缩量强封', score: 20, op: '加仓／确认龙头',
      price: '≥ ' + f2(up5) + ' 元（+' + pc(up5) + '%）',
      cond: '次日高开 ≥ +5%、10:00 前快速封板且封单不撤，量能温和（不放巨量）',
      why: '竞价即给足溢价 + 早盘快速一致 → 主线延续、龙头地位强化，可加仓或打板确认',
    },
    {
      key: 'ok', label: '符合预期', tag: '稍有分歧', score: 10, op: '持有／低吸',
      price: f2(dn3) + ' ~ ' + f2(up3) + ' 元（' + pc(dn3) + '% ~ +' + pc(up3) + '%）',
      cond: '平开至小幅高开、开盘不破分时均价，盘中回踩有承接',
      why: '分歧在合理区间、承接健康 → 持有观察；回踩均价不破可低吸',
    },
    {
      key: 'weak', label: '不及预期', tag: '减仓', score: 5, op: '减仓防守',
      price: f2(dn6) + ' ~ ' + f2(dn3) + ' 元（' + pc(dn6) + '% ~ ' + pc(dn3) + '%）',
      cond: '低开 -3% ~ -6%、开盘冲高无力或快速跌破分时均价',
      why: '资金分歧转弱、板块配合度下降 → 降低仓位，等回踩 EMA 或板块共振确认',
    },
    {
      key: 'bad', label: '严重不及', tag: '清仓', score: 0, op: '清仓／放弃',
      price: '≤ ' + f2(dn6) + ' 元（' + pc(dn6) + '%）或破 ' + (ma5 ? f2(ma5) + ' 元(MA5)' : '分时关键承接'),
      cond: '低开 >6% 或跌破 MA5／涨停价下沿，板块无共振、无资金回流',
      why: '带动逻辑破坏、买点失效 → 清仓放弃，不补仓摊低成本',
    },
  ];
  const axis = [
    { p: P * 1.10, lab: '次日涨停', kind: 'lim' },
    { p: up5, lab: '超预期线 +5%', kind: 'super' },
    { p: up3, lab: '+3%', kind: 'line' },
    { p: P, lab: '今收(涨停价) ' + f2(P), kind: 'base' },
    { p: dn3, lab: '-3%', kind: 'line' },
    { p: dn6, lab: '严重线 -6%', kind: 'bad' },
    { p: ma5, lab: ma5 ? 'MA5 ' + f2(ma5) : '', kind: 'ma' },
  ].filter(x => x.p > 0);
  return { P: f2(P), tiers, axis, ma5: ma5 ? f2(ma5) : '' };
};
var driveNarrative = function driveNarrative(c) {
  const parts = [];
  if (c.firstTime) parts.push('首封 ' + c.firstTime);
  if (c.firstTime && c.firstTime === c.lastTime) parts.push('封死全天未开板');
  else if (c.lastTime) parts.push('末封 ' + c.lastTime);
  const zbc = Number((c.raw && c.raw.zbc) || c.zbc || 0);
  if (zbc > 0) parts.push('开板 ' + zbc + ' 次');
  if (c.sealType) parts.push(c.sealType);
  if (c.turnoverRate) parts.push('换手 ' + (Number(c.turnoverRate).toFixed(1)) + '%');
  if (c.fund) parts.push('封单 ' + (c.fund >= 1e8 ? (c.fund / 1e8).toFixed(2) + '亿' : (c.fund / 1e4).toFixed(0) + '万'));
  if (c.floatCap) parts.push('流通 ' + (c.floatCap / 1e8).toFixed(0) + '亿');
  return parts.join(' · ');
};
var buildDriveCards = function buildDriveCards(radar, ctx) {
  const list = driveSelect(radar, ctx);
  return list.map(c => {
    const t = driveTiers(c);
    return {
      code: c.code, name: c.name, theme: c.theme, lbc: c.lbc,
      identity: c.identity, driveRole: c.driveRole, badges: c.badges || [],
      status: c.status, statusNote: c.statusNote, score: c.score,
      boardCount: c.boardCount, boardMaxLbc: c.boardMaxLbc, boardScore: c.boardScore,
      ztPrice: c.ztPrice, firstTime: c.firstTime, lastTime: c.lastTime,
      turnoverRate: c.turnoverRate, fund: c.fund, floatCap: c.floatCap, sealType: c.sealType,
      narrative: driveNarrative(c),
      tiers: t ? t.tiers : [], axis: t ? t.axis : [], ma5: t ? t.ma5 : '',
      failed: c.failed || [], triggers: c.triggers || [], scoreItems: c.scoreItems || [],
      lhbEval: c.lhbEval || { have: false },
    };
  });
};
(function LIVE_PIPELINE_IMPL() {
  var UT = '7eea3edcaed734bea9cbfc24409ed989';
  function pdate(d) { return '' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function b_fetchJSON(url, ref) {
    var r = await fetch(url, { headers: { 'Referer': ref || 'https://quote.eastmoney.com/' } });
    var t = await r.text();
    if (/^\s*</.test(t)) throw new Error('WAF/HTML');
    return JSON.parse(t);
  }
  async function b_fetchEM(dc) {
    var url = 'https://push2ex.eastmoney.com/getTopicZTPool?ut=' + UT + '&dpt=wz.ztzt&Pageindex=0&pagesize=400&sort=fbt%3Aasc&date=' + dc + '&_=' + Date.now();
    var j = await b_fetchJSON(url, 'https://quote.eastmoney.com/ztb/detail');
    var data = (j && j.data) || {};
    return { qdate: data.qdate, pool: data.pool || [] };
  }
  async function b_fetchTHS(dateStr) {
    var url = 'https://data.10jqka.com.cn/dataapi/limit_up/limit_up_pool?page=1&limit=200&field=199112,10,9001,330323,330324,330325,9002,330329,133971,133970,1968584,3475914,9003,9004&filter=HS,GEM2STAR&order_field=330324&order_type=0&date=' + dateStr + '&_=' + Date.now();
    var j = await b_fetchJSON(url, 'https://data.10jqka.com.cn/datacenterph/limitup/limtupInfo.html');
    var info = ((j && j.data) || {}).info || [];
    var out = {};
    for (var i = 0; i < info.length; i++) {
      var x = info[i];
      out[String(x.code || '').padStart(6, '0')] = {
        code: String(x.code || '').padStart(6, '0'), name: x.name,
        firstTime: x.first_limit_up_time ? emTime(x.first_limit_up_time) : '',
        lastTime: x.last_limit_up_time ? emTime(x.last_limit_up_time) : '',
        sealType: x.limit_up_type || '', highDays: x.high_days || '', reason: x.reason_type || '',
        orderAmount: Math.round(Number(x.order_amount) || 0), turnoverRate: Number(x.turnover_rate) || 0,
        floatCap: Math.round(Number(x.currency_value) || 0), sealRate: Number(x.limit_up_suc_rate) || 0,
        openNum: Number(x.open_num) || 0,
      };
    }
    return out;
  }
  async function b_fetchEMDTZB(dc) {
    try {
      var url = 'https://push2ex.eastmoney.com/getTopicDTZB?ut=' + UT + '&dpt=wz.ztzt&Pageindex=0&pagesize=400&sort=fbt%3Aasc&date=' + dc + '&_=' + Date.now();
      var j = await b_fetchJSON(url, 'https://quote.eastmoney.com/ztb/detail');
      return ((j && j.data) || {}).pool || [];
    } catch (e) { return null; }
  }
  async function b_fetchLHB(dateDash) {
    var map = {};
    if (!dateDash) return map;
    try {
      var flt = encodeURIComponent("(TRADE_DATE='" + dateDash + "')");
      var u = 'https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_DAILYBILLBOARD_DETAILSNEW&columns=ALL&filter=' + flt + '&pageNumber=1&pageSize=500&source=WEB&client=WEB&_=' + Date.now();
      var j = await b_fetchJSON(u, 'https://data.eastmoney.com/');
      var arr = (j && j.result && j.result.data) || [];
      arr.forEach(function (x) {
        var code = String(x.SECURITY_CODE || '').padStart(6, '0');
        map[code] = { net: Math.round(Number(x.BILLBOARD_NET_AMT) || 0), buy: Math.round(Number(x.BILLBOARD_BUY_AMT) || 0), sell: Math.round(Number(x.BILLBOARD_SELL_AMT) || 0), tradeId: x.TRADE_ID, reason: x.EXPLANATION || '', ratio: Number(x.DEAL_AMOUNT_RATIO) || 0 };
      });
    } catch (e) {}
    return map;
  }
  async function b_fetchLHSSeats(tradeId) {
    if (!tradeId) return null;
    try {
      var mk = function (rn) { return 'https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=' + rn + '&columns=ALL&filter=' + encodeURIComponent('(TRADE_ID="' + tradeId + '")') + '&pageNumber=1&pageSize=20&source=WEB&client=WEB&_=' + Date.now(); };
      var jb = await b_fetchJSON(mk('RPT_BILLBOARD_DAILYDETAILSBUY'), 'https://data.eastmoney.com/');
      var js = await b_fetchJSON(mk('RPT_BILLBOARD_DAILYDETAILSSELL'), 'https://data.eastmoney.com/');
      var pick = function (j) { return ((j && j.result && j.result.data) || []).map(function (x) { return { name: x.OPERATEDEPT_NAME || '', buy: Math.round(Number(x.BUY) || 0), sell: Math.round(Number(x.SELL) || 0), net: Math.round(Number(x.NET) || 0), rise3: x.RISE_PROBABILITY_3DAY == null ? null : Math.round(Number(x.RISE_PROBABILITY_3DAY)) }; }); };
      return { buy: pick(jb), sell: pick(js) };
    } catch (e) { return null; }
  }
  function txSecid(code) { code = String(code).padStart(6, '0'); if (/^(60|68|90|5|11|9)/.test(code)) return 'sh' + code; return 'sz' + code; }
  async function b_txChg(secids) {
    var out = {};
    for (var i = 0; i < secids.length; i += 40) {
      var sub = secids.slice(i, i + 40).join(',');
      try {
        var t = await (await fetch('https://qt.gtimg.cn/q=' + sub)).text();
        t.split(';').forEach(function (line) {
          var m = line.match(/v_(\w+)="(.+)"/);
          if (!m) return;
          var a = m[2].split('~');
          var cur = parseFloat(a[3]), prev = parseFloat(a[4]);
          if (cur > 0 && prev > 0) out[m[1]] = { chg: +(((cur - prev) / prev) * 100).toFixed(2), prev: prev, cur: cur };
        });
      } catch (e) {}
      await sleep(60);
    }
    return out;
  }
  async function runLive() {
    var dc = pdate(new Date());
    var r = await b_fetchEM(dc);
    if (!r.pool || !r.pool.length) throw new Error('当日涨停池为空/未就绪（盘前接口尚未返回），请于交易时间刷新');
    var realDs = r.qdate ? String(r.qdate) : dc;
    var ths = await b_fetchTHS(realDs).catch(function () { return {}; });
    var rows = r.pool.map(function (x) {
      var t = ths[String(x.c)] || {};
      return {
        code: String(x.c), name: String(x.n || '').replace(/\s/g, ''),
        lbc: Number(x.lbc) || 1, fund: Math.round(Number(x.fund) || 0), zbc: Number(x.zbc) || 0,
        industry: x.hybk || '', reason: t.reason || '',
        firstTime: t.firstTime || emTime(x.fbt), lastTime: t.lastTime || emTime(x.lbt),
        sealType: t.sealType || '', sealRate: t.sealRate || 0,
        turnoverRate: t.turnoverRate || Number(x.hs) || 0,
        floatCap: t.floatCap || 0, amount: Math.round(Number(x.amount) || 0),
        emZt: +(Number(x.p || 0) / 1000).toFixed(2),
      };
    });
    // 跌停池：优先同域注入（妙想MCP真实数据），回退东财 DTZB
    var dataDown = null, downNote = '';
    try {
      var inj = await (await fetch('./down_inject.json?t=' + Date.now())).json();
      if (inj && inj.date === realDs && Array.isArray(inj.down) && inj.down.length) {
        dataDown = inj.down.map(function (y) { return { c: String(y.code || '').padStart(6, '0'), n: y.name || '', chg: y.chg }; });
        downNote = '跌停池：妙想MCP注入(' + dataDown.length + '只·实时刷新)';
      }
    } catch (e) {}
    if (!dataDown) { var dx = await b_fetchEMDTZB(realDs).catch(function () { return null; }); if (dx && dx.length) dataDown = dx; }
    if (!downNote) downNote = dataDown == null ? '跌停池缺失［MISSING］' : '真实公开接口';
    rows = filterMain(rows);
    rows.forEach(function (r) { var ft = r.firstTime || '', lt = r.lastTime || ''; r.isOne = /一字/.test(r.sealType) || ((r.zbc || 0) === 0 && ft && lt && ft === lt); });
    // 历史缓存（同域 zt_daily.json）+ 周期 + 大盘 + 接力
    var history = { days: [] };
    try { history = await (await fetch('./zt_daily.json?t=' + Date.now())).json(); } catch (e) {}
    var cycle = detectCycle(history);
    var idx = await b_txChg(['sh000001', 'sz399001', 'sz399006']).catch(function () { return null; });
    var indexEnv = idx ? { sh: idx['sh000001'] ? idx['sh000001'].chg : null, sz: idx['sz399001'] ? idx['sz399001'].chg : null, cyb: idx['sz399006'] ? idx['sz399006'].chg : null } : null;
    var yDays = history.days.filter(function (d) { return d.date !== realDs; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var ySnap = yDays[0] || null;
    var changeMap = {};
    if (ySnap) {
      var sids = ySnap.codes.map(function (c) { return txSecid(c.code); });
      var cm = await b_txChg(sids).catch(function () { return {}; });
      ySnap.codes.forEach(function (c) { var sid = txSecid(c.code); if (cm[sid]) changeMap[String(c.code)] = cm[sid].chg; });
    }
    var jiezhi = ySnap ? computeJiezhi(ySnap, rows, changeMap) : null;
    var maxLbc = rows.reduce(function (m, r) { return Math.max(m, r.lbc); }, 0);
    rows = scoreLeaders(rows, maxLbc);
    // 题材主线榜
    var themeMap = {};
    for (var i = 0; i < rows.length; i++) {
      var r2 = rows[i]; var t = r2.mainTheme;
      if (!themeMap[t]) themeMap[t] = { name: t, count: 0, amount: 0, maxLbc: 0, stocks: [], leader: '' };
      var g = themeMap[t]; g.count++; g.amount += (r2.amount || 0); g.maxLbc = Math.max(g.maxLbc, r2.lbc); g.stocks.push(r2);
    }
    var themes = Object.keys(themeMap).map(function (k) { return themeMap[k]; })
      .filter(function (t) { return t.count >= 2 || t.maxLbc >= 3; })
      .map(function (t) { t.stocks.sort(function (a, b) { return b.lbc - a.lbc || b.score - a.score; }); t.leader = t.stocks[0].name; return t; });
    // 涨停价（腾讯昨收×1.10，避免东财 push2 冷却）
    var sidsAll = rows.map(function (r) { return r.code; }).map(txSecid);
    var uniqSids = []; sidsAll.forEach(function (s) { if (uniqSids.indexOf(s) < 0) uniqSids.push(s); });
    var chgMap = await b_txChg(uniqSids).catch(function () { return {}; });
    rows.forEach(function (r) { var m = chgMap[txSecid(r.code)]; if (m && m.prev) r.ztPrice = +(m.prev * 1.10).toFixed(2); else if (m && m.cur) r.ztPrice = m.cur; });
    themes.forEach(function (t) { t.plan = themePlan(t, { maxLbc: maxLbc }); });
    var actRank = { buy: 3, hold: 2, watch: 1 };
    themes.sort(function (a, b) {
      var ra = actRank[b.plan.actionable] - actRank[a.plan.actionable];
      if (ra) return ra;
      if (b.plan.star !== a.plan.star) return b.plan.star - a.plan.star;
      return b.count - a.count || b.amount - a.amount || b.maxLbc - a.maxLbc;
    });
    rows.forEach(function (r) { r.plan = stockPlan(r, { maxLbc: maxLbc }); });
    // 二板潜力榜
    var themeByName = {}; themes.forEach(function (t) { themeByName[t.name] = t; });
    var secBoardList = [];
    for (var j = 0; j < rows.length; j++) {
      var r3 = rows[j];
      if (r3.lbc === 1 && themeByName[r3.mainTheme]) {
        var sb = scoreSecondBoard(r3, themeByName[r3.mainTheme]); r3.secBoard = sb;
        if (sb.isCandidate) {
          var pre = r3.ztPrice ? r3.ztPrice / 1.10 : 0;
          secBoardList.push({ code: r3.code, name: r3.name, theme: r3.mainTheme, ztPrice: r3.ztPrice, firstTime: r3.firstTime, turnoverRate: r3.turnoverRate, fund: r3.fund, floatCap: r3.floatCap, score: sb.score, reason: sb.reason, warnPrice: pre ? +(pre * 1.03).toFixed(2) : 0, boardPrice: r3.ztPrice || 0, breakPrice: pre ? +(pre * 0.97).toFixed(2) : 0 });
        }
      }
    }
    secBoardList.sort(function (a, b) { return b.score - a.score; });
    var sbMap = {};
    rows.forEach(function (r) { if (r.secBoard) sbMap[r.code] = { score: r.secBoard.score, reason: r.secBoard.reason, isCandidate: r.secBoard.isCandidate }; });
    var klines = window.KL || {};
    var ladMap = {};
    for (var k = 0; k < rows.length; k++) { (ladMap[rows[k].lbc] || (ladMap[rows[k].lbc] = [])).push(rows[k]); }
    var ladder = Object.keys(ladMap).map(function (k) { return { lbc: +k, count: ladMap[k].length, stocks: ladMap[k].sort(function (a, b) { return b.score - a.score; }) }; }).sort(function (a, b) { return b.lbc - a.lbc; });
    var emo = emotion(rows, { down: dataDown, indexEnv: indexEnv, jiezhi: jiezhi, history: history, cycle: cycle, todaySnap: snapshotFromRows(rows, realDs) });
    // 精简决策引擎：①情绪6分类 → ②板块强度 → ③龙头核验 → ④龙虎榜 → ⑤交易计划
    var cycle6 = detectCycle6(history, emo);
    var lhbMap = {};
    if (!cycle6.ban) {
      var lhbDate = ySnap && ySnap.date ? (String(ySnap.date).slice(0, 4) + '-' + String(ySnap.date).slice(4, 6) + '-' + String(ySnap.date).slice(6, 8)) : null;
      if (lhbDate) {
        var allLHB = await b_fetchLHB(lhbDate);
        var candCodes = themes.map(function (t) { return t.stocks[0].code; });
        for (var ci = 0; ci < candCodes.length; ci++) {
          var cc = candCodes[ci];
          if (allLHB[cc]) { allLHB[cc].seats = await b_fetchLHSSeats(allLHB[cc].tradeId); lhbMap[cc] = allLHB[cc]; }
        }
      }
    }
    var emoBase = emo;
    var yCodes = ySnap && ySnap.codes ? ySnap.codes : [];
    var dctx = { cycle6: cycle6, emoBase: emoBase, history: history, maxLbc: maxLbc, lhbMap: lhbMap, prevThemes: {}, yCodes: yCodes, klines: window.KL || {} };
    var decision = buildRadar(themes, dctx);
    var now = new Date();
    var phase = (now.getHours() * 60 + now.getMinutes()) < 9 * 60 + 30 ? '盘前竞价' : (now.getHours() * 60 + now.getMinutes()) < 15 * 60 ? '盘中' : '盘后';
    var genTime = '' + now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    var data = { tradeDate: realDs.slice(0, 4) + '-' + realDs.slice(4, 6) + '-' + realDs.slice(6, 8), rows: rows, themes: themes, ladder: ladder, emotion: emo, downNote: downNote, phase: phase, genTime: genTime, klines: klines, secBoardList: secBoardList, sbMap: sbMap, decision: decision, cycle6: cycle6 };
    window.__ltGen = genTime;
    document.open(); document.write(renderHTML(data)); document.close();
    return genTime;
  }
  // 绑定刷新按钮
  var btn = document.getElementById('refreshBtn');
  if (!btn) return;
  function setGen() { var info = document.getElementById('refreshInfo'); if (info) { var m = /生成于 ([0-9:\- ]+)/.exec(info.textContent); window.__ltGen = m ? m[1] : ''; } }
  setGen();
  btn.addEventListener('click', function () {
    btn.disabled = true; var old = btn.textContent; btn.textContent = '实时拉取中…';
    runLive().then(function (genTime) {
      btn.disabled = false; btn.textContent = old;
      var i2 = document.getElementById('refreshInfo');
      if (i2) i2.textContent = '已刷新 · 实时拉取 · 生成于 ' + genTime;
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = old;
      alert('实时刷新失败：' + ((e && e.message) || e) + '\n\n仅公网URL（aurora-am.github.io）可跨域拉取真实行情；本地 file:// 双击打开会被浏览器禁止联网。可改用本地运行 node scripts/build_leader.cjs。');
    });
  });
})();