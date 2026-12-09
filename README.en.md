<div align="center">

<img src="icons/icon-512.png" width="112" alt="">

<h1>Color Difference (ΔE) Calculator (deltae-calc)</h1>

<p><b>A web tool that charts the color difference of each step, and the cumulative color difference from the first color, when a color is passed on in several steps, such as color standard → approved panel → product.</b></p>

<p>
<a href="https://kotaooka.github.io/deltae-calc/en/"><b>Open the web app</b></a> ·
<a href="https://kotaooka.github.io/qc-workbench/en/"><b>QC Workbench</b></a> ·
<a href="#features"><b>Features</b></a> ·
<a href="#verification"><b>Verification</b></a> ·
<a href="README.md" lang="ja"><b>日本語</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/deltae-calc/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kotaooka/deltae-calc/test.yml?branch=main&style=flat&label=tests" alt="tests"></a>
<img src="https://img.shields.io/badge/PWA-offline-1d5c96?style=flat" alt="PWA offline">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/deltae-calc?style=flat&color=1d5c96" alt="License"></a>
</p>

<p>
<img src="docs/screenshots/en-mobile.png" width="300" alt="Phone screen (result)">
</p>

</div>

- No installation needed: open it in your browser.
- **Your data and files never leave this device.** All calculations run in your browser.
- The fonts (BIZ UDPGothic, IBM Plex Mono) are loaded from Google Fonts, so opening the page connects to Google's servers.
- Your inputs are saved in this browser and restored the next time you open it.
- Once opened, it **works offline**. You can also add it to your phone or PC as an app.

## Features

When a color is passed on through several steps, the small deviation at each step can add up, and the color difference from the first color can grow.
Enter colorimeter readings and this tool shows how far the last sample is from the first color, whether the deviations build up or cancel out, and how much margin is left to the tolerance.
It can also find the color exactly between two colors (for example, the center of an upper and a lower limit standard).

### Screen layout

![Whole screen](docs/screenshots/en-overview.png)

Switch the type of calculation with the tabs at the top.

| Tab | What it does |
|---|---|
| Cumulative color difference | Judges the color difference of each step and from A when a color is passed on from sample A → B → C … |
| Midpoint color | Finds the color M between color A and color B |

The calculation settings below the tabs are shared by both tabs.

![Calculation settings](docs/screenshots/en-conditions.png)

| Setting | Choices |
|---|---|
| Color difference formula | CIE76 (ΔE\*ab) / CIE94 / CMC(l:c) / CIEDE2000 (ΔE00). Choose the formula specified by your customer's standard |
| Measurement condition | **Single condition**: values measured under one condition such as SCI or SCE (you can rename it)<br>**5 angles**: values from a multi-angle colorimeter for metallic and pearl paints (15°, 25°, 45°, 75°, 110°) |

Samples are labeled A, B, C …. Read them as the color standard, approved panel, product and so on in your own process.

### Cumulative color difference

#### 1. Enter the measured values

![Entering measured values](docs/screenshots/en-input-diff.png)

- **Number of samples**: change it from 2 to 6 (A to F) with "−" and "+"
- **Data you have**: choose the form of the measured values you have

| Choice | What you enter | What you get |
|---|---|---|
| Differences only | ΔL\* Δa\* Δb\* of each step (B − A, C − B …) | Judgment with CIE76, direction of the deviations |
| Differences + 1 absolute | The difference of each step and the L\* a\* b\* of one sample (choose which under "Sample with absolute values") | All formulas, flop index, color swatches |
| All absolute | The L\* a\* b\* of every sample | All formulas, flop index, color swatches (differences are calculated) |

"Differences only" allows only CIE76 because CIE94, CMC and CIEDE2000 change their weights depending on how saturated and how light the original color is, which differences alone cannot tell.

![Entering all absolute values](docs/screenshots/en-input-abs.png)

When you switch the choice, the values you entered are carried over so that they describe the same colors (after switching from "Differences only", enter the absolute values again).

#### 2. Enter the tolerances

Enter a tolerance for each pair.

- **Steps**: A → B, B → C … (the color difference of the next sample from the previous one)
- **Cumulative**: A → C, A → D … (the color difference from the first sample A)

With 5 angles, you can also enter a tolerance for the flop index difference (|ΔFI|).

#### 3. Read the result

![Result](docs/screenshots/en-judge.png)

- The top shows **Pass / Fail** and the pairs and angles that failed
- Each card is the color difference of one pair. With 5 angles, the card shows the angle that is strictest relative to the tolerance in large type, with all angles listed below
- Above 80 % of the tolerance, the card shows "Marginal"

Adding samples adds step and cumulative cards (below is an example with 4 samples).

![Result with 4 samples](docs/screenshots/en-judge4.png)

#### 4. Color difference by angle and flop index (5 angles)

![Color difference by angle and flop index](docs/screenshots/en-angles.png)

- **Color difference by angle**: shows the color difference of every pair at each angle. The black dashed lines are the tolerances. Click a bar to switch the "Details" below to that angle
- **Flop index (FI)**: how much the lightness changes with the viewing angle (the strength of the metallic effect). It is 0 for solid paints and about 10 to 17 for metallic and pearl paints. A positive ΔFI means the later sample has a stronger metallic effect

#### 5. Read the details

![Details](docs/screenshots/en-detail.png)

- **Color swatches**: an approximation of the entered values on screen (metallic effects cannot be shown)
- **Color map (a\*b\* plane)**: colors to the right are redder and colors toward the top are yellower. The arrows show the order in which the color was passed on, and the dashed outlines are the tolerance regions. If the last sample falls outside the outline around A, it fails against A
- **Lightness (L\*)**: the vertical bar on the right compares the lightness of each sample
- **How the color difference builds up**: compares the sum of the step color differences (the worst case) with the actual color difference from A to the last sample, and says whether the deviations build up or cancel out
- **Tolerance allocation**: warns when the step tolerances add up to more than the tolerance from A to the last sample. In that case the final result can fail even though every step passes
- **What is off**: shows with bars and words ("somewhat darker", "slightly yellower" and so on) whether lightness, chroma or hue causes the color difference

### Midpoint color

![Entering the midpoint color](docs/screenshots/en-mid-input.png)

1. **Data you have**: enter the L\* a\* b\* of both A and B, or the L\* a\* b\* of A and the difference (B − A)
2. **Position of M**: 50 % finds the color exactly in the middle, with equal color differences from A and B. For example, 30 % gives a color closer to A (the color difference M → A equals 30 % of A → B)
3. Enter the measured values and the result appears right away

![Midpoint color result](docs/screenshots/en-mid.png)

- **Midpoint color M**: the L\* a\* b\*, chroma C\* and hue angle h of M
- **M → A, M → B**: the color differences from M to A and B with the selected formula
- **Gradient**: the change of color from A to B and the position of M
- **Color map**: the positions of A, B and M and the outline of equal color difference from M
- **Midpoint color by angle**: with 5 angles, a table of M found at each angle, with the flop index

With CIE76, M is the simple average of the L\*a\*b\* of A and B. CIE94, CMC and CIEDE2000 change their weights with the color, so M is slightly off the simple average (the screen shows the difference).

### Tips

- **Paste from Excel**: select a range in Excel, copy it, and paste it into the top-left cell of the input table to fill it at once. The layout is the same as the table on screen (angles in rows, L\* a\* b\* in columns). You can also paste into the tolerance table
- **Results to Excel**: "Copy results as TSV" copies the results for all angles and pairs, ready to paste into Excel
- **Inputs are saved**: the values you enter are saved in the browser and are still there the next time you open the page. Press "Reset to sample values" to go back to the sample
- **Open a tab directly**: add `#mid` to the end of the address to open the midpoint color tab, or `#acc` for the cumulative color difference tab

### Install as an app (works offline)

Add it to your home screen or desktop to start it like an app. Once opened, it works without a connection.

| Device | How |
|---|---|
| Android (Chrome) | Menu (︙) → "Install app" or "Add to Home screen" |
| iPhone, iPad (Safari) | Share button → "Add to Home Screen" |
| Windows, Mac (Chrome / Edge) | The install button at the right end of the address bar |

New versions are downloaded the next time you open the page. If the page says "Reopen the page to use it", close it once and open it again.

## Calculation definitions

The color difference formulas, and how the midpoint color and the flop index are found.

| Formula | Definition |
|---|---|
| CIE76 | ΔE\*ab = √(ΔL\*² + Δa\*² + Δb\*²) |
| CIE94 | √((ΔL\*/kL·SL)² + (ΔC\*/SC)² + (ΔH\*/SH)²), SC = 1 + K1·C\*, SH = 1 + K2·C\* (C\* of the reference). Graphic arts / general: kL=1, K1=0.045, K2=0.015; textiles: kL=2, K1=0.048, K2=0.014 |
| CMC(l:c) | SL, SC and SH are set from the L\*, C\* and h of the reference ([HunterLab document](https://support.hunterlab.com/hc/en-us/article_attachments/201440465)) |
| CIEDE2000 | CIE 142-2001 (ISO/CIE 11664-6). kL, kC and kH can be changed |
| Midpoint color | On the segment M(s) = A + s(B − A), find s with ΔE(M→A) / (ΔE(M→A) + ΔE(M→B)) = t by bisection (60 iterations), with M as the reference. With CIE76, s = t (simple interpolation) |
| Flop index | FI = 2.69 (L\*15° − L\*110°)^1.11 / L\*45°^0.86 ([definition used by the X-Rite MA series](https://www.xrite.com/service-support/Definition_of_Flop_Index)). ΔFI is sample − reference |

## Notes on use

- **Direction of differences**: enter differences as later sample − earlier sample (B − A, C − B …), the same direction as most colorimeter readouts. If you enter them the other way round, "builds up" and "cancels out" are reversed
- **Use the same measurement conditions**: when you use absolute values, use values measured with the same colorimeter, illuminant and observer. If you mix in one value from another instrument (such as the value on a color standard's certificate), the instrument difference becomes part of the color difference
- **Do not mix formulas**: the same numbers give very different color differences with different formulas (1.0 in CIEDE2000 is not 1.0 in CIE76). Judge with the same formula that the tolerance was set for
- **On-screen swatches are approximate**: how they look depends on the monitor settings. Use the real samples for visual judgment

## Verification

On every push, GitHub Actions runs `node tests/test.js` and compares the results with the following external values (all 8,181 tests match).

- **CIEDE2000**: the 34 official test pairs published by Sharma et al. (for checking implementations of CIE 142-2001). The published values have 4 decimals, so a match means within the rounding range (±0.00005). Swapping reference and sample gives the same value too (68 tests)
- **CIE76, CIE94 (graphic arts / textiles), CMC (2:1 / 1:1), CIEDE2000 (kL = 1 / 2)**: compared with values from the Python package colour-science for 300 random pairs × 7 formulas (2,100 tests, largest difference 4.6×10⁻¹⁴)
- **Flop index**: 3 representative points that can be checked by hand
- **Midpoint color**: checks that the ratio of ΔE at the found point equals the given ratio, for 500 random pairs × 4 formulas × 3 ratios (largest difference 6.9×10⁻¹⁵, excluding 1 case that hit a point where the CMC formula is discontinuous)
- **English version**: every Japanese string on the page and in the script has a translation, the generated English page is in sync with the Japanese page, no Japanese is left in the English page, the placeholders ({0} and so on) match, and the English app manifest is in English (10 tests)

The reference values can be regenerated with `python tests/make_reference.py` (requires colour-science).

## For developers

File structure, tests and publishing steps are in [docs/development.md](docs/development.md) (in Japanese).

## License

[MIT License](LICENSE)
