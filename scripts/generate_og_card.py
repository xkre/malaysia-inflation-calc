"""Generate dark-mode scripts/og-card.html from official DOSM CPI data and public/logo.svg."""

import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main() -> None:
    cpi_text = (ROOT / "src" / "assets" / "data" / "cpiMalaysia.ts").read_text(encoding="utf-8")
    pairs = [
        (int(y), float(v))
        for y, v in re.findall(r"(\d{4}):\s*\{\s*total:\s*([0-9.]+)", cpi_text)
    ]
    pairs.sort()
    cpi_map = dict(pairs)

    min_y, max_y = pairs[0][0], pairs[-1][0]
    latest_cpi = cpi_map[max_y]
    c1960 = cpi_map[1960]
    c1980 = cpi_map[1980]
    c2000 = cpi_map[2000]
    c2010 = cpi_map[2010]

    eq1960 = 100.0 * latest_cpi / c1960
    pct1960 = (latest_cpi / c1960 - 1.0) * 100.0
    eq1980 = 100.0 * latest_cpi / c1980
    pct1980 = (latest_cpi / c1980 - 1.0) * 100.0
    eq2000 = 100.0 * latest_cpi / c2000
    pct2000 = (latest_cpi / c2000 - 1.0) * 100.0
    eq2010 = 100.0 * latest_cpi / c2010
    pct2010 = (latest_cpi / c2010 - 1.0) * 100.0

    # Chart SVG geometry (442 x 186 viewBox)
    W, H = 442, 186
    ML, MR, MT, MB = 38, 18, 16, 26
    PW = W - ML - MR
    PH = H - MT - MB
    y_min_val, y_max_val = 0.0, 150.0

    def sx(year: int) -> float:
        return ML + (year - min_y) / (max_y - min_y) * PW

    def sy(val: float) -> float:
        return MT + (1.0 - (val - y_min_val) / (y_max_val - y_min_val)) * PH

    pts = [(sx(y), sy(v), y, v) for y, v in pairs]
    poly_str = " ".join(f"{x:.1f},{y:.1f}" for x, y, _, _ in pts)
    area_d = (
        f"M {pts[0][0]:.1f} {pts[0][1]:.1f} "
        + " ".join(f"L {x:.1f} {y:.1f}" for x, y, _, _ in pts[1:])
        + f" L {pts[-1][0]:.1f} {MT + PH:.1f} L {pts[0][0]:.1f} {MT + PH:.1f} Z"
    )

    # Subtle decade vertical bars behind the progression line (echoing the logo)
    bar_years = [1960, 1970, 1980, 1990, 2000, 2010, 2020, max_y]
    bars_svg = []
    for by in bar_years:
        bx = sx(by)
        by_top = sy(cpi_map[by])
        bh = (MT + PH) - by_top
        bw = 10
        fill = "url(#chartBarHighlight)" if by == max_y else "url(#chartBarGrad)"
        bars_svg.append(
            f'<rect x="{bx - bw / 2:.1f}" y="{by_top:.1f}" width="{bw}" height="{bh:.1f}" rx="3" fill="{fill}" />'
        )

    grid_vals = [0, 50, 100, 150]
    grid_svg = []
    for gv in grid_vals:
        gy = sy(gv)
        dash = "" if gv == 0 else ' stroke-dasharray="3.5 3.5"'
        stroke = "#334155" if gv == 0 else "#1E293B"
        grid_svg.append(
            f'<line x1="{ML}" x2="{W - MR}" y1="{gy:.1f}" y2="{gy:.1f}" stroke="{stroke}" stroke-width="1"{dash} />'
        )
        grid_svg.append(
            f'<text x="{ML - 8}" y="{gy + 4:.1f}" text-anchor="end" fill="#94A3B8" font-size="11.5" font-weight="600" font-variant-numeric="tabular-nums">{gv}</text>'
        )

    x_ticks = [1960, 1980, 2000, 2010, max_y]
    xticks_svg = []
    for xt in x_ticks:
        xx = sx(xt)
        anchor = "start" if xt == 1960 else ("end" if xt == max_y else "middle")
        color = "#7DA0FF" if xt == max_y else "#94A3B8"
        weight = "700" if xt == max_y else "600"
        xticks_svg.append(
            f'<text x="{xx:.1f}" y="{H - 5}" text-anchor="{anchor}" fill="{color}" font-size="11.5" font-weight="{weight}" font-variant-numeric="tabular-nums">{xt}</text>'
        )

    milestone_dots = []
    for my in [1960, 1980, 2000, 2010]:
        mx, my_pos = sx(my), sy(cpi_map[my])
        milestone_dots.append(
            f'<circle cx="{mx:.1f}" cy="{my_pos:.1f}" r="3.4" fill="#0D1526" stroke="#7DA0FF" stroke-width="2.2" />'
        )

    end_x, end_y = pts[-1][0], pts[-1][1]

    logo_svg = (ROOT / "public" / "logo.svg").read_text(encoding="utf-8").strip()
    logo_svg_inline = re.sub(r'width="\d+"\s+height="\d+"', 'width="68" height="68"', logo_svg, count=1)

    grid_markup = "\n            ".join(grid_svg)
    bars_markup = "\n            ".join(bars_svg)
    dots_markup = "\n            ".join(milestone_dots)
    xticks_markup = "\n            ".join(xticks_svg)

    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Malaysia Inflation Calculator OG Card (Dark Mode)</title>
<style>
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1200px;
    height: 630px;
    overflow: hidden;
    font-family: "Segoe UI Variable Display", "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
    background: #0B1120;
  }}

  .card {{
    position: relative;
    width: 1200px;
    height: 630px;
    background:
      radial-gradient(620px 420px at 88% 16%, rgba(239, 68, 68, 0.12), transparent 68%),
      radial-gradient(580px 420px at 14% 86%, rgba(16, 185, 129, 0.12), transparent 68%),
      radial-gradient(540px 380px at 56% 10%, rgba(39, 87, 255, 0.14), transparent 70%),
      radial-gradient(460px 340px at 78% 88%, rgba(244, 63, 94, 0.07), transparent 70%),
      linear-gradient(135deg, #090F1D 0%, #101829 55%, #0D1424 100%);
    padding: 40px 52px 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}

  /* Atmospheric blurred green & red glowing lines */
  .glow-lines {{
    position: absolute;
    inset: 0;
    width: 1200px;
    height: 630px;
    pointer-events: none;
    z-index: 0;
  }}

  /* Top brand accent bar bridging app blue + logo amber & coral */
  .top-bar {{
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 6px;
    background: linear-gradient(90deg, #2757FF 0%, #5D84FF 52%, #F5B332 82%, #FF6B8B 100%);
  }}

  /* Delicate architectural dot grid */
  .grid-overlay {{
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px);
    background-size: 26px 26px;
    mask-image: linear-gradient(120deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.18) 65%, transparent 100%);
    -webkit-mask-image: linear-gradient(120deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.18) 65%, transparent 100%);
    pointer-events: none;
  }}

  .content {{
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 36px;
    flex: 1;
  }}

  /* LEFT COLUMN */
  .left {{
    width: 570px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }}

  .brand-row {{
    display: flex;
    align-items: center;
    gap: 18px;
  }}

  .logo-wrap {{
    width: 84px;
    height: 84px;
    border-radius: 20px;
    background: rgba(30, 41, 59, 0.86);
    border: 1px solid rgba(148, 163, 184, 0.24);
    box-shadow: 0 12px 26px -8px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}

  .brand-meta {{
    display: flex;
    flex-direction: column;
    gap: 8px;
  }}

  .domain-pill {{
    display: inline-flex;
    align-items: center;
    gap: 9px;
    font-size: 16.5px;
    font-weight: 700;
    color: #F1F5F9;
    letter-spacing: -0.01em;
  }}

  .live-dot {{
    width: 9px;
    height: 9px;
    border-radius: 999px;
    background: #5D84FF;
    box-shadow: 0 0 0 3.5px rgba(93, 132, 255, 0.25);
  }}

  .span-tag {{
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    font-weight: 650;
    color: #A8C1FF;
    background: rgba(39, 87, 255, 0.18);
    border: 1px solid rgba(93, 132, 255, 0.36);
    padding: 4px 12px;
    border-radius: 999px;
    width: fit-content;
    letter-spacing: 0.01em;
  }}

  h1 {{
    font-size: 60px;
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.032em;
    color: #FFFFFF;
  }}

  h1 .accent {{
    color: #6B92FF;
  }}

  .subtitle {{
    font-family: "Segoe UI Variable Text", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
    font-size: 21px;
    line-height: 1.44;
    color: #CBD5E1;
    font-weight: 450;
    max-width: 556px;
  }}

  .chips {{
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 2px;
  }}

  .chip {{
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    border-radius: 10px;
    background: rgba(30, 41, 59, 0.8);
    border: 1px solid rgba(148, 163, 184, 0.22);
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
    font-size: 15px;
    font-weight: 650;
    color: #F1F5F9;
  }}

  .chip-dot {{
    width: 8px;
    height: 8px;
    border-radius: 999px;
  }}

  /* RIGHT COLUMN: DARK DATA PREVIEW CARD */
  .preview-card {{
    width: 490px;
    background: linear-gradient(180deg, rgba(24, 35, 58, 0.90) 0%, rgba(15, 24, 43, 0.92) 100%);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-radius: 22px;
    border: 1px solid rgba(148, 163, 184, 0.22);
    box-shadow:
      0 26px 54px -14px rgba(0, 0, 0, 0.62),
      0 0 38px -14px rgba(239, 68, 68, 0.09),
      0 0 0 1px rgba(255, 255, 255, 0.05) inset;
    padding: 20px 22px 18px;
    display: flex;
    flex-direction: column;
    gap: 13px;
  }}

  .card-top {{
    display: flex;
    align-items: center;
    justify-content: space-between;
  }}

  .card-kicker {{
    font-size: 12.5px;
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #94A3B8;
  }}

  .base-badge {{
    font-size: 12.5px;
    font-weight: 700;
    color: #A8C1FF;
    background: rgba(39, 87, 255, 0.2);
    border: 1px solid rgba(93, 132, 255, 0.35);
    padding: 3px 10px;
    border-radius: 999px;
    font-variant-numeric: tabular-nums;
  }}

  .hero-metric {{
    background: linear-gradient(180deg, rgba(39, 87, 255, 0.16) 0%, rgba(39, 87, 255, 0.07) 100%);
    border: 1px solid rgba(93, 132, 255, 0.30);
    border-radius: 14px;
    padding: 13px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }}

  .metric-left {{
    display: flex;
    flex-direction: column;
    gap: 3px;
  }}

  .metric-eq-label {{
    font-size: 14px;
    font-weight: 550;
    color: #CBD5E1;
    font-variant-numeric: tabular-nums;
  }}

  .metric-eq-label strong {{
    color: #FFFFFF;
    font-weight: 750;
  }}

  .metric-value {{
    font-size: 39px;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #7DA0FF;
    line-height: 1.08;
    font-variant-numeric: tabular-nums;
  }}

  .delta-pill {{
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }}

  .delta-badge {{
    display: inline-flex;
    align-items: center;
    gap: 4px;
    background: rgba(244, 91, 125, 0.16);
    border: 1px solid rgba(255, 116, 146, 0.38);
    color: #FF85A1;
    font-size: 16px;
    font-weight: 800;
    padding: 5px 11px;
    border-radius: 999px;
    font-variant-numeric: tabular-nums;
  }}

  .delta-sub {{
    font-size: 12px;
    font-weight: 600;
    color: #94A3B8;
  }}

  .chart-box {{
    background: #0D1526;
    border: 1px solid rgba(148, 163, 184, 0.16);
    border-radius: 14px;
    padding: 10px 10px 6px;
  }}

  .chart-header {{
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 6px 4px;
    font-size: 12.5px;
    font-weight: 700;
    color: #94A3B8;
  }}

  .chart-latest {{
    color: #E2E8F0;
    font-variant-numeric: tabular-nums;
  }}

  .chart-latest span {{
    color: #7DA0FF;
    font-weight: 800;
  }}

  .bench-row {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 9px;
  }}

  .bench-item {{
    background: #0F182B;
    border: 1px solid rgba(148, 163, 184, 0.16);
    border-radius: 11px;
    padding: 9px 11px;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }}

  .bench-yr {{
    font-size: 12px;
    font-weight: 650;
    color: #94A3B8;
    font-variant-numeric: tabular-nums;
  }}

  .bench-rm {{
    font-size: 16.5px;
    font-weight: 800;
    color: #F8FAFC;
    font-variant-numeric: tabular-nums;
  }}

  .bench-pct {{
    font-size: 12.5px;
    font-weight: 750;
    color: #FF85A1;
    font-variant-numeric: tabular-nums;
  }}

  /* BOTTOM FOOTER */
  .footer {{
    position: relative;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 13px;
    border-top: 1px solid rgba(148, 163, 184, 0.16);
    font-size: 14.5px;
    font-weight: 600;
    color: #94A3B8;
  }}

  .footer strong {{
    color: #E2E8F0;
    font-weight: 700;
  }}

  .lang-badge {{
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13.5px;
    font-weight: 700;
    color: #94A3B8;
  }}

  .lang-pill {{
    padding: 2px 8px;
    border-radius: 6px;
    background: #1E293B;
    border: 1px solid rgba(148, 163, 184, 0.25);
    color: #F1F5F9;
  }}
</style>
</head>
<body>
  <div class="card">
    <div class="top-bar"></div>
    <div class="grid-overlay"></div>

    <!-- Ambient green & red glowing blurred trend lines -->
    <svg class="glow-lines" viewBox="0 0 1200 630" width="1200" height="630" fill="none" aria-hidden="true">
      <defs>
        <filter id="glowWide" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="28" />
        </filter>
        <filter id="glowMed" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="11" />
        </filter>
        <filter id="glowSoft" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="4.5" />
        </filter>
        <linearGradient id="greenLineGrad" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#10B981" stop-opacity="0.04" />
          <stop offset="22%" stop-color="#34D399" stop-opacity="0.88" />
          <stop offset="68%" stop-color="#10B981" stop-opacity="0.65" />
          <stop offset="100%" stop-color="#059669" stop-opacity="0.06" />
        </linearGradient>
        <linearGradient id="redLineGrad" x1="0" y1="630" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#EF4444" stop-opacity="0.05" />
          <stop offset="30%" stop-color="#F43F5E" stop-opacity="0.76" />
          <stop offset="76%" stop-color="#FB7185" stop-opacity="0.90" />
          <stop offset="100%" stop-color="#EF4444" stop-opacity="0.10" />
        </linearGradient>
      </defs>

      <!-- Green blurred glowing curve (purchasing power / baseline wave) -->
      <path
        d="M -40 250 C 160 275, 250 385, 430 420 C 600 452, 740 390, 910 470 C 1030 525, 1120 555, 1240 575"
        stroke="url(#greenLineGrad)"
        stroke-width="26"
        stroke-linecap="round"
        opacity="0.15"
        filter="url(#glowWide)"
      />
      <path
        d="M -40 250 C 160 275, 250 385, 430 420 C 600 452, 740 390, 910 470 C 1030 525, 1120 555, 1240 575"
        stroke="url(#greenLineGrad)"
        stroke-width="7.5"
        stroke-linecap="round"
        opacity="0.26"
        filter="url(#glowMed)"
      />
      <path
        d="M -40 250 C 160 275, 250 385, 430 420 C 600 452, 740 390, 910 470 C 1030 525, 1120 555, 1240 575"
        stroke="#6EE7B7"
        stroke-width="2.4"
        stroke-linecap="round"
        opacity="0.18"
        filter="url(#glowSoft)"
      />

      <!-- Red blurred glowing curve (rising inflation surge) -->
      <path
        d="M -40 560 C 150 530, 290 480, 455 395 C 625 308, 760 270, 930 165 C 1055 88, 1135 58, 1240 28"
        stroke="url(#redLineGrad)"
        stroke-width="28"
        stroke-linecap="round"
        opacity="0.16"
        filter="url(#glowWide)"
      />
      <path
        d="M -40 560 C 150 530, 290 480, 455 395 C 625 308, 760 270, 930 165 C 1055 88, 1135 58, 1240 28"
        stroke="url(#redLineGrad)"
        stroke-width="8"
        stroke-linecap="round"
        opacity="0.28"
        filter="url(#glowMed)"
      />
      <path
        d="M -40 560 C 150 530, 290 480, 455 395 C 625 308, 760 270, 930 165 C 1055 88, 1135 58, 1240 28"
        stroke="#FDA4AF"
        stroke-width="2.4"
        stroke-linecap="round"
        opacity="0.20"
        filter="url(#glowSoft)"
      />
    </svg>

    <div class="content">
      <!-- LEFT: Brand & Value Prop -->
      <div class="left">
        <div class="brand-row">
          <div class="logo-wrap">
            {logo_svg_inline}
          </div>
          <div class="brand-meta">
            <div class="domain-pill">
              <span class="live-dot"></span>
              <span>inflation-calc.xkre.me</span>
            </div>
            <div class="span-tag">Official DOSM CPI &middot; 1960&ndash;{max_y}</div>
          </div>
        </div>

        <h1>
          Malaysia <span class="accent">Inflation</span><br />
          Calculator
        </h1>

        <p class="subtitle">
          Compare Malaysian Ringgit (MYR) purchasing power across decades with official DOSM CPI, state &amp; retail data.
        </p>

        <div class="chips">
          <div class="chip"><span class="chip-dot" style="background:#5D84FF;"></span>16 States, Strata &amp; Core CPI</div>
          <div class="chip"><span class="chip-dot" style="background:#F8BF3D;"></span>329 MCOICOP Categories</div>
          <div class="chip"><span class="chip-dot" style="background:#FF7492;"></span>Custom Basket &amp; PriceCatcher</div>
          <div class="chip"><span class="chip-dot" style="background:#94A3B8;"></span>Yearly, Monthly &amp; Big Mac</div>
        </div>
      </div>

      <!-- RIGHT: Real Official Data Preview Card (Dark Mode) -->
      <div class="preview-card">
        <div class="card-top">
          <span class="card-kicker">National Overall CPI</span>
          <span class="base-badge">Base 2010 = 100</span>
        </div>

        <div class="hero-metric">
          <div class="metric-left">
            <div class="metric-eq-label"><strong>RM 100</strong> in 1960 equals in {max_y}</div>
            <div class="metric-value">RM {eq1960:,.2f}</div>
          </div>
          <div class="delta-pill">
            <span class="delta-badge">&uarr; +{pct1960:.1f}%</span>
            <span class="delta-sub">{max_y - 1960}-year cumulative</span>
          </div>
        </div>

        <div class="chart-box">
          <div class="chart-header">
            <span>CPI Index Progression (1960&ndash;{max_y})</span>
            <span class="chart-latest">{max_y}: <span>{latest_cpi:.1f}</span></span>
          </div>
          <svg viewBox="0 0 {W} {H}" width="100%" height="auto" style="display:block;">
            <defs>
              <linearGradient id="chartAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#5D84FF" stop-opacity="0.28" />
                <stop offset="100%" stop-color="#5D84FF" stop-opacity="0.01" />
              </linearGradient>
              <linearGradient id="chartBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#F8BF3D" stop-opacity="0.45" />
                <stop offset="100%" stop-color="#F8BF3D" stop-opacity="0.06" />
              </linearGradient>
              <linearGradient id="chartBarHighlight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#FF7492" stop-opacity="0.54" />
                <stop offset="100%" stop-color="#FF7492" stop-opacity="0.08" />
              </linearGradient>
            </defs>
            {grid_markup}
            <path d="{area_d}" fill="url(#chartAreaGrad)" />
            {bars_markup}
            <polyline points="{poly_str}" fill="none" stroke="#5D84FF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
            {dots_markup}
            <circle cx="{end_x:.1f}" cy="{end_y:.1f}" r="10.5" fill="#FF7492" fill-opacity="0.28" />
            <circle cx="{end_x:.1f}" cy="{end_y:.1f}" r="5" fill="#FF7492" stroke="#FFFFFF" stroke-width="2" />
            {xticks_markup}
          </svg>
        </div>

        <div class="bench-row">
          <div class="bench-item">
            <span class="bench-yr">RM 100 (1980)</span>
            <span class="bench-rm">RM {eq1980:,.2f}</span>
            <span class="bench-pct">+{pct1980:.1f}%</span>
          </div>
          <div class="bench-item">
            <span class="bench-yr">RM 100 (2000)</span>
            <span class="bench-rm">RM {eq2000:,.2f}</span>
            <span class="bench-pct">+{pct2000:.1f}%</span>
          </div>
          <div class="bench-item">
            <span class="bench-yr">RM 100 (2010)</span>
            <span class="bench-rm">RM {eq2010:,.2f}</span>
            <span class="bench-pct">+{pct2010:.1f}%</span>
          </div>
        </div>
      </div>
    </div>

    <div class="footer">
      <div>Data sources: <strong>DOSM (OpenDOSM)</strong> &middot; <strong>KPDN PriceCatcher</strong> &middot; World Bank &middot; Big Mac Index</div>
      <div class="lang-badge">
        <span>Available in</span>
        <span class="lang-pill">EN</span>
        <span class="lang-pill">BM</span>
      </div>
    </div>
  </div>
</body>
</html>
"""

    out_path = ROOT / "scripts" / "og-card.html"
    out_path.write_text(html, encoding="utf-8")
    print(f"Wrote {out_path}")


if __name__ == "__main__":
    main()
