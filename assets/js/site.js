/* VinceVision SMC — shared header, case-study menu and lightbox.
 *
 * TO ADD A NEW CASE STUDY:
 *   1. Put the screenshots in assets/img/<slug>/
 *   2. Copy cases/usdjpy-confirmation-entry.html to cases/<slug>.html and edit it
 *   3. Add one entry to CASES below — the menu and the home page update themselves.
 */
const CASES = [
  {
    pair: "USD/JPY",
    title: "Confirmation Entry",
    href: "cases/usdjpy-confirmation-entry.html",
    thumb: "assets/img/usdjpy-confirmation-entry/00-cover.png",
    direction: "Long",
    model: "4H demand → 30m MSS → 15m OB",
    result: "TP hit · ≈ 1:3",
    summary:
      "Price returns to a 4H demand zone, sweeps the last low, shifts structure on the 30m, and offers a 15m order-block entry targeting the opposing 30m supply."
  },
  {
    pair: "USD/JPY",
    title: "Case Study Breakdown",
    href: "cases/usdjpy-case-study-breakdown.html",
    thumb: "assets/img/usdjpy-case-study-breakdown/00-cover.png",
    direction: "Long",
    model: "1H MSS → 30m demand → 15m demand",
    result: "TP hit · ≈ 1:3.3",
    summary:
      "The 1H sweeps a low and shifts bullish. Price returns to the 30m demand through the inducement low. The 15m sweeps and shifts at the zone, and the long is taken at the 15m demand toward the high above."
  },
  {
    pair: "USD/JPY",
    title: "Weekly, Daily and 4H Swing Long",
    href: "cases/usdjpy-weekly-daily-4h.html",
    own: true,
    thumb: "assets/img/usdjpy-weekly-daily-4h/09-result.png",
    direction: "Long",
    model: "Weekly BoS → Daily demand → 4H demand",
    result: "TP hit · ≈ 1:2.25",
    summary:
      "The weekly breaks a two-year high. The daily returns to demand and shifts up. On the 4H a range low is swept into the zone, structure shifts, and the long is taken at the 4H demand toward the daily supply above."
  },
  {
    pair: "XAU/USD",
    title: "Textbook Institutional Flow",
    href: "cases/xauusd-institutional-flow.html",
    thumb: "assets/img/xauusd-institutional-flow/00-cover.png",
    direction: "Short",
    model: "4H sweep + MSS → 1H sweep → 15m OB",
    result: "TP hit · ≈ 1:3.8",
    summary:
      "The 4H sweeps a high and shifts bearish. The pullback runs the 1H internal highs, the 15m shifts down, and the short is taken from the order block to the demand zone below."
  },
  {
    pair: "XAU/USD",
    title: "Two Sweeps Into 5m Demand",
    href: "cases/xauusd-5m-demand-double-sweep.html",
    own: true,
    thumb: "assets/img/xauusd-5m-demand-double-sweep/02-run.png",
    direction: "Long",
    model: "5m sweep, sweep, MSS → 5m demand",
    result: "Zone held · targets taken · ≈ 1:2.1",
    summary:
      "Gold falls, breaks a low and sweeps it, then shifts up. The pullback builds a double bottom, that is swept too, and the 5m shifts a second time. The demand left by the second shift is marked to the cent and bought from its top edge; the rally takes the marked $$$ high and closes through the supply above it. A replay on the FOREX.com feed."
  },
  {
    pair: "XAU/USD",
    title: "Two Swept Highs, One Supply Short",
    href: "cases/xauusd-15m-supply-retest.html",
    own: true,
    thumb: "assets/img/xauusd-15m-supply-retest/04-run.png",
    direction: "Short",
    model: "15m swept highs → MSS down → supply retest",
    result: "Targets hit · wick to 3,847.5 · ≈ 1:2.4",
    summary:
      "The 15m falls, then a deep retracement sweeps two marked highs before shifting down again. The supply left by that fall is drawn before price returns to it, and a sell limit at its near edge fills on the way up. The fall runs down a drawn corridor into the demand below. A replay on the FOREX.com feed."
  },
  {
    pair: "XAU/USD",
    title: "Sweep, MSS, FVG and OB",
    href: "cases/xauusd-sweep-mss-fvg-ob.html",
    thumb: "assets/img/xauusd-sweep-mss-fvg-ob/01-cover.png",
    direction: "Short",
    model: "4H bearish → 15m sweep + MSS → OB/FVG",
    result: "SSL broken · no axis, no R:R quoted",
    summary:
      "A posted breakdown in four slides: the 4H is bearish with liquidity taken above, the 15m sweeps its swing high and shifts down, leaving an FVG and a bearish order block. Mitigation taps the block about halfway and price delivers lower, breaking the session lows. The slides carry no price axis."
  },
  {
    pair: "XAU/USD",
    title: "The Inducement Pays First (15m)",
    href: "cases/xauusd-inducement-sweep-supply.html",
    own: true,
    thumb: "assets/img/xauusd-inducement-sweep-supply/03-delivery-to-pool.png",
    direction: "Short",
    model: "Supply staircase → inducement swept → band tapped → $$$ pool",
    result: "Pool paid · ≈ 1:4 · printed through",
    summary:
      "A three-step staircase of 15m supplies ends in the lowest untouched band at 3,788-3,792, with an INDUCEMENT line drawn just under it at 3,787.5. A crash leaves a $$$ pool at 3,743.48; then a V-spike sweeps the inducement and taps the band in one move. The sell limit at the band's bottom edge delivers to the pool and prints through to 3,737.38."
  },
  {
    pair: "XAU/USD",
    title: "Stopped by the Inducement Above (5m, loss)",
    href: "cases/xauusd-inducement-stopout.html",
    own: true,
    thumb: "assets/img/xauusd-inducement-stopout/01-stopout.png",
    direction: "Short",
    model: "Zone entered with unswept inducement above → stop run",
    result: "Stopped · lesson: wait for confirmation",
    summary:
      "A losing trade kept on purpose. A 5m short entered at the supply band 3,7480-3,7520 while its inducement at 3,7520 still rested above, unswept. The rally swept that line, ran the stop at about 3,7640, and only then dropped to 3,6970 without the trade. The rule it bought: if there is inducement, always wait for confirmation."
  },
  {
    pair: "XAU/USD",
    title: "Confirmation Pays (1h → 15m → 5m)",
    href: "cases/xauusd-confirmation-pays.html",
    own: true,
    thumb: "assets/img/xauusd-confirmation-pays/04-delivery.png",
    direction: "Short",
    model: "1h bearish → 15m sweep and bos → sell the supply",
    result: "Target paid · R:R 4.23 on the ticket",
    summary:
      "The winning twin of the stopped inducement case. The 1h staircase forbids longs, the 5m labels the fuel, and the 15m enters only after the rally's high is swept into the supply at 3,7350-3,7450 and structure shifts: entry 3,733.89, stop 3,743.22, target the 1h pool at 3,694.42 - R:R 4.23 on the ticket. The target is paid and printed through to about 3,6870."
  },
  {
    pair: "XAU/USD",
    title: "The Tap After the Shift (1h → 30m)",
    href: "cases/xauusd-tap-after-shift.html",
    own: true,
    thumb: "assets/img/xauusd-tap-after-shift/03-ticket.png",
    direction: "Short",
    model: "1h supply → 30m sweep and MSS → sell the tap",
    result: "Target paid · ≈ 4.2 R, printed through",
    summary:
      "Your own gold replay, 19 into 23 Nov. The 1h supply 3,584-3,626 keeps the ceiling; the 30m sweeps the pullback's high about 3,590 into its floor and shifts at 3,572; the sell limit sits at the tap of the 30m OB the shift left, 3,584.00, stop 3,595.95 above the protected high, target 3,533.78 at the SSL cluster below. About 4.2 R, paid and printed through to 3,523.46."
  },
  {
    pair: "GBP/JPY",
    title: "Strong Structure Starts With a Sweep",
    href: "cases/gbpjpy-sweep-before-structure.html",
    thumb: "assets/img/gbpjpy-sweep-before-structure/00-cover.png",
    direction: "Long",
    model: "HTF sweep → 15m MSS → 15m OB",
    result: "TP hit · ≈ 1:3.8",
    summary:
      "The higher timeframe sweeps its low and recovers. The 15m then breaks structure up, and the long is taken from the order block, after the lows above it are cleared, to the buy-side liquidity overhead."
  },
  {
    pair: "GBP/JPY",
    title: "Three Timeframes: 1H, 15m, 5m",
    href: "cases/gbpjpy-1h-15m-5m.html",
    thumb: "assets/img/gbpjpy-1h-15m-5m/00-cover.png",
    direction: "Long",
    model: "1H OB → 15m OB → 5m OB",
    result: "TP hit · ≈ 1:2.5",
    summary:
      "The 1H uptrend pulls back into its order block with a sweep. The 15m shifts up and leaves an order block. Price returns, the 5m sweeps and shifts inside it, and the long is taken at the 5m order block toward the high above."
  },
  {
    pair: "BTC/USD",
    title: "What Happens After the Sweep",
    href: "cases/btcusd-after-the-sweep.html",
    thumb: "assets/img/btcusd-after-the-sweep/00-cover.png",
    direction: "Long",
    model: "Sweep → 15m MSS → wait for OB",
    result: "TP hit · ≈ 1:3.5",
    summary:
      "Price sweeps a low and shifts up on the 15m, then rallies without filling the order. About nine hours later it returns deep into the order block, fills the long and runs to the highs."
  },
  {
    pair: "BTC/USD",
    title: "Sweep, Shift and Zone",
    href: "cases/btcusd-sweep-shift-zone.html",
    thumb: "assets/img/btcusd-sweep-shift-zone/00-cover.png",
    direction: "Long",
    model: "4H sweep + MSS → 1H MSS → 1H demand",
    result: "TP hit · ≈ 1:3.4",
    summary:
      "The 4H sweeps its range lows and shifts up. On the 1H, equal lows are run into demand, structure shifts, and the long is taken from the 1H demand the shift leaves behind."
  },
  {
    pair: "AUD/USD",
    title: "Waiting for the Real Zone",
    href: "cases/audusd-real-zone.html",
    thumb: "assets/img/audusd-real-zone/04-result.png",
    direction: "Long",
    model: "H4 demand → M15 MSS → M15 demand",
    result: "TP hit · ≈ 1:3.2",
    summary:
      "H4 is bullish and price reaches demand. The M15 shifts up, then offers two entries that are early. The long is taken at the M15 demand at the origin of the shift, after the inducement and the lows above the zone are cleared."
  },
  {
    pair: "AUD/USD",
    title: "Short From the 1H Order Block",
    href: "cases/audusd-1h-ob-short.html",
    thumb: "assets/img/audusd-1h-ob-short/00-cover.png",
    direction: "Short",
    model: "1H MSS → 1H OB → 15m OB",
    result: "TP hit · ≈ 1:2.5",
    summary:
      "The 1H takes an old high and shifts down. Price returns to the 1H order block, the 15m sweeps and shifts there, and the short is taken at the 15m order block after the inducement high is cleared, targeting the low."
  },
  {
    pair: "GBP/AUD",
    title: "Trade Breakdown",
    href: "cases/gbpaud-trade-breakdown.html",
    thumb: "assets/img/gbpaud-trade-breakdown/00-cover.png",
    direction: "Long",
    model: "1H demand → 15m MSS → 15m demand",
    result: "TP hit · ≈ 1:2.9",
    summary:
      "A 1H demand that broke structure is tapped. The 15m ranges, sweeps the range low and shifts on one candle. The long is taken at the 15m demand after the inducement low is cleared, targeting the high above."
  },
  {
    pair: "GBP/USD",
    title: "Simple Confirmation Entry",
    href: "cases/gbpusd-simple-confirmation-entry.html",
    thumb: "assets/img/gbpusd-simple-confirmation-entry/00-cover.png",
    direction: "Short",
    model: "1H BoS → 15m supply → 15m MSS",
    result: "TP hit · ≈ 1:3.8",
    summary:
      "The 1H breaks structure down and bounces. The 15m rallies into supply, takes two highs and shifts down. The short is taken at the new supply the shift leaves, targeting the low."
  },
  {
    pair: "EUR/CAD",
    title: "15m: The Missed Short and the Second Chance",
    href: "cases/eurcad-15m-second-chance-short.html",
    own: true,
    thumb: "assets/img/eurcad-15m-second-chance-short/06-result.png",
    direction: "Short",
    model: "HTF supply → missed fill → sweep and shift → re-entry supply",
    result: "Target reached · ≈ 1:5.9 from the re-entry",
    summary:
      "A sweep into a higher-timeframe supply sets up the short toward the demand below — and the entry is missed. Nothing is chased. The supply is tapped again, a fresh sweep and shift follow, and the re-entry sells the ratcheted supply at 1.57457–1.57557. The lower demand is reached at 1.56915. The missed trade is the case study."
  },
  {
    pair: "EUR/USD",
    title: "The Two-Minute Supply (2m → 5m)",
    href: "cases/eurusd-2m-supply-sweep-shift.html",
    own: true,
    thumb: "assets/img/eurusd-2m-supply-sweep-shift/03-trade-open.png",
    direction: "Short",
    model: "2m supply → 5m sweep and shift → $$$ pool",
    result: "Target paid · ≈ 1:3.6 · open at replay close",
    summary:
      "A supply zone built on the 2-minute chart is carried up to the 5-minute and labelled 2MIN SUPPLY. The 5m rallies into it, sweeps its high at 1.09777, shifts down, and a sell limit at the zone's bottom edge rides the break of the $$$ pool at 1.09597 to about 1.09540. The replay ends with the short still open."
  },
  {
    pair: "EUR/USD",
    title: "The Same Tap, Nine R (2h → 15m)",
    href: "cases/eurusd-tap-after-shift.html",
    own: true,
    thumb: "assets/img/eurusd-tap-after-shift/04-15m-ticket.png",
    direction: "Short",
    model: "2h supply → 15m sweep and MSS → sell the tap",
    result: "Target paid · ≈ 9.1 R, printed through",
    summary:
      "Your own euro replay, 13 into 23 Nov. Two swept highs (1.1028, 1.1020) into a 2h supply 1.1008-1.1024, MSS at 1.0969; the $$$ pool booked at 1.09538 with 1.09376 marked below. On the 15m the 19th's rally sweeps into the floor and shifts below 1.0989, and the sell limit waits at the red block's near edge 1.10055, stop 1.10112. The 23rd's tap fills to the pip and prints through the target to 1.09365 - about 9.1 R."
  },
  {
    pair: "Volatility 75 (1s)",
    title: "1H Supply Short",
    href: "cases/v75-1h-supply-short.html",
    own: true,
    thumb: "assets/img/v75-1h-supply-short/01-1h.png",
    direction: "Short",
    model: "1H sweep → BoS → 1H supply",
    result: "Target reached · ≈ 1:4.9",
    summary:
      "Price sweeps a high and breaks two 1H lows. Two days later it returns to the supply that caused the break, taking a lower high on the way. The short is taken at the zone edge toward the demand below. A synthetic index, kept separate from the other cases."
  },
  {
    pair: "Volatility 75 (1s)",
    title: "15m Supply Short, Two Entries",
    href: "cases/v75-15m-supply-two-entries.html",
    own: true,
    thumb: "assets/img/v75-15m-supply-two-entries/05-result.png",
    direction: "Short",
    model: "15m BoS → supply → sweep and MSS",
    result: "Targets reached · ≈ 1:3.8 and 1:3.2",
    summary:
      "A 15m low breaks and the protected swing and supply are marked. Price returns and a first short is placed at the zone edge. A high is then swept, structure shifts down and a second short is added. Both reach the low. A replay on a synthetic index."
  },  {
    pair: "XAU/USD",
    title: "The Sequence in Three Frames",
    href: "cases/xauusd-30m-supply-replay.html",
    thumb: "assets/img/xauusd-30m-supply-replay/02-ticket.png",
    direction: "Short",
    model: "30m sweep → 30m shift → 30m supply tap",
    result: "TP hit · ≈ 3 R",
    summary:
      "One gold replay in three frames: the 3,690 spike sweeps the equal highs at 3,675, the bos down at 3,617 shifts structure, the supply the shift left (3,645.12–3,661.87) is tapped once at 3,648 — and the short runs to the demand top 3,595.31, printing through to 3,562."
  },
  {
    pair: "TrendForge deck",
    title: "One Short, Four Rungs",
    href: "cases/tf-top-down-deck.html",
    thumb: "assets/img/tf-top-down-deck/03-m10-mss-fvg.png",
    direction: "Short",
    model: "H4 structure → M30 liquidity → M10 MSS+FVG",
    result: "Target hit at the equal lows",
    summary:
      "A TrendForge carousel read rung by rung: H4 sweep, MSS and BoS set the bias; M30 names the swept high, the equal-low pool and the shift line; M10 waits for the tap of the OB and stamps it with MSS and FVG; the delivery runs the column into the equal lows."
  },
  {
    pair: "XAU/USD",
    title: "The Tap That Paid the External Low",
    href: "cases/xauusd-10m-external-low.html",
    thumb: "assets/img/xauusd-10m-external-low/04-ticket.png",
    direction: "Short",
    model: "10m sweep → 10m shift → supply tap → pool book",
    result: "External low paid · printed to 3,500.55",
    summary:
      "Equal highs at 3,566.5 swept by the 3,575 spike, MSS at 3,545.5, supply refined to 3,556.12-3,562.02, one tap fills a paper short at 3,560.10 - and the column runs through the teal demand to the external low 3,503.00938, printing to 3,500.55. Two targets, one decision, priced honestly."
  },
  {
    pair: "GBP/CHF",
    title: "The Tap That Paid the Teal",
    href: "cases/gbpchf-15m-teal-tap.html",
    thumb: "assets/img/gbpchf-15m-teal-tap/03-ticket.png",
    direction: "Short",
    model: "15m supply drawn once → 14h wait → sweep B at the floor → BoS",
    result: "TP tagged · ≈ 2.3 R",
    summary:
      "Equal highs at 1.10160, leg two's supply drawn on the 23rd, and a fourteen-hour grind bounce that sweeps the second X at the box's floor, shifts at 1.09850 and pays 1.09953 to 1.09596 - the teal's top edge. One zone, two paid sweeps."
  },
  {
    pair: "AUD/USD",
    title: "The Box That Waited Four Days",
    href: "cases/audusd-5m-four-day-wait.html",
    thumb: "assets/img/audusd-5m-four-day-wait/02-tap-ticket.png",
    direction: "Short",
    model: "5m supply drawn on the 20th → 4-day wait → tap at the floor → shift",
    result: "TP tagged · ≈ 6.2 R",
    summary:
      "A supply box drawn on the 20th at leg two's displacement (0.66625-0.66725) survives a two-pip near miss on the 23rd, gets tapped on the 24th at 18:00, shifts within the hour and pays 0.66626 to 0.65982 - the sss pool line. 10.4 pips risked against 64.4."
  },
  {
    pair: "XAU/USD",
    title: "One Wick In, Forty Handles Out",
    href: "cases/xauusd-5m-pool-paid.html",
    thumb: "assets/img/xauusd-5m-pool-paid/03-delivery.png",
    direction: "Short",
    model: "5m fall leaves box + sss pool → bounce taps → fill at floor → shift",
    result: "Pool crossed · ≈ 7.2 R",
    summary:
      "A lower high and an X sweep fuel an MSS-and-BoS fall that leaves a supply at 3,525.5-3,530.5 and an sss pool at 3,485. The bounce taps the box at 07:30, the limit fills at 3,525.54 on the second push, the shift closes below 3,521.5, and the fall pays 40.5 handles against 5.6 of risk."
  },
  {
    pair: "USD/JPY",
    title: "Four Rungs, One Supply, One Ticket",
    href: "cases/usdjpy-four-rung-cascade.html",
    thumb: "assets/img/usdjpy-four-rung-cascade/05-delivery.png",
    direction: "Short",
    model: "2h supply cascaded 4 rungs → three taps → shift on the third → ticket",
    result: "Area swept · ≈ 3.0 R",
    summary:
      "One 2h supply (approx 159.50-159.90) cascades down 45m, 15m and 5m. Three taps arrive at the 15m stack; the first two bring no shift and no trade. The third sweeps the internal X at 159.42, the shift closes below 159.28, and the ticket 159.350/159.466/158.997 pays about 1:3.0 before sweeping the demand area to 158.733."
  },
  {
    pair: "TrendForge.FX",
    title: "The Mirror Deck: Long Off the Tapped Demand",
    href: "cases/tf-mirror-long-deck.html",
    thumb: "assets/img/tf-mirror-long-deck/03-m15-entry.png",
    direction: "Long",
    model: "H4 sweep at the low → M15 demand tap → MSS+BoS → OB entry to supply",
    result: "Deck read · mirror of case 26",
    summary:
      "Three TrendForge slides as the long twin of case 26: H4 BoS high, lower high, X sweep at the wick low; M15 supply tapped on the way down, demand tapped at 19:30 and answered by MSS and BoS; then SSS of the pullback low, the OB and blue zone the final push leaves, and a pullback entry aimed at the supply above."
  },
  {
    pair: "EUR/USD",
    title: "Drawn on the 15m, Paid on the 4H",
    href: "cases/eurusd-15m-supply-4h-entry.html",
    thumb: "assets/img/eurusd-15m-supply-4h-entry/03-4h-delivery.png",
    direction: "Short",
    model: "15m ladder of supplies: sweep+shift x3 → 4H refined ticket → pool",
    result: "TP paid · ≈ 4.9 R",
    summary:
      "The sweeps and shifts came from stacked 15m supplies (three Xs swept, three shifts answering); the 4H hosted the order - refined red 1.09893-1.10112, target 1.08816 under the crash wick. 21.9 pips against 107.7, about 1:4.9, paid around Dec 1 before the fall ran on to 1.08321."
  },
  {
    pair: "USD/JPY",
    title: "Right Idea, Wrong Order",
    href: "cases/usdjpy-unconfirmed-short.html",
    thumb: "assets/img/usdjpy-unconfirmed-short/01-paper-stop.png",
    direction: "Short",
    model: "30m supply entered with no LTF shift and inducement unswept above",
    result: "Stopped · ≈ -1 R · idea paid without the ticket",
    summary:
      "Paper short at the lowest of three 30m supplies (about 160.80) with the X and its inducement still unswept above the stop box: the Dec 4 wick swept both in one move and ran the stop, then fell through the entry toward the target without the ticket. Case 33's December twin - location right, order of operations wrong."
  },
  {
    pair: "AUD/USD",
    title: "Three Sweeps, One Staircase, One Ticket",
    href: "cases/audusd-2h-supply-staircase.html",
    thumb: "assets/img/audusd-2h-supply-staircase/01-ticket-paid.png",
    direction: "Short",
    model: "2h supply staircase: X ladder + trendline sweep -> tap of the lowest floor",
    result: "Target paid · printed 0.65855 · ≈ 1:7",
    summary:
      "Three stepped 2h supplies, each floor's X swept by the next rally and answered by an MSS, a rising support trendline swept as the last door - then the Dec 4 sell at the lowest tap about 0.66300, six-pip grey stop, target 0.65900 above the crash demand: crossed in body, printed 0.65855."
  },
  {
    pair: "GBP/JPY",
    title: "The Replay Pays the Grammar",
    href: "cases/gbpjpy-4h-replay-long.html",
    thumb: "assets/img/gbpjpy-4h-replay-long/02-tap-and-tag.png",
    direction: "Long",
    model: "4h bar replay: two swept lows, two MSS, demand block, tap at the top edge",
    result: "Target tagged · ≈ 1:4.2",
    summary:
      "GBP/JPY 4h replay on The Free Chart: Sep and Oct lows swept (protected), two MSS shifts, red demand 208.853-209.421 at the rally's origin, limit filled at the top edge on the 23-24 Oct tap, target 211.832 tagged on the rally to 31 Oct. The OB-quality grammar executed line by line, about 1:4.2."
  },
  {
    pair: "XAU/USD",
    title: "The Spine on Gold",
    href: "cases/xauusd-10m-replay-short.html",
    thumb: "assets/img/xauusd-10m-replay-short/03-delivery-open.png",
    direction: "Short",
    model: "Narrative -> sweep -> expectation -> confirmation -> execution (1h sweep, 10m shift, supply-floor entry)",
    result: "Open at capture · ≈ 1:5.2 ticket",
    summary:
      "Bar replay on OANDA gold, told in the house five beats. Narrative: three weeks failing under a 3,810 ceiling. Sweep: the 1h takes it with the Dec 5 wick and closes back below, and the 10m sweeps 3,788.5 twice at the supply floor. Expectation: written before the market agrees - supply 3,789.96-3,796.10, sell the floor, stop above the top, book the pool at 3,758.09, about 1:5.2. Confirmation: the body close at about 3,778 after the sweep, then the tap. Execution: eight hours of chop survived with the stop untouched, the fall seven points from the book at the capture."
  },
  {
    pair: "GBP/JPY",
    title: "Swept Lows, Tapped Demand, Pool Paid",
    href: "cases/gbpjpy-30m-replay-long.html",
    thumb: "assets/img/gbpjpy-30m-replay-long/03-delivery.png",
    direction: "Long",
    model: "30m sweep of two low rows -> shift leaves demand -> tap fills, shift defends -> pool above booked",
    result: "Paid · ≈ 1:3.9 · printed through",
    summary:
      "Bar replay on the yen cross, five stations: the wick to about 207.85 sweeps both rows of lows, the shift at about 208.60 leaves demand 208.40-208.55, the 8th's tap wick fills 208.510 and the body closes above 208.62 defend it, the book sits at the 209.189 pool under the second supply, and the rally pays it - alert on the cross, wick to about 209.28 printing through."
  },
  {
    pair: "EUR/USD",
    title: "Four Steps, One Confirmation Shift",
    own: true,
    href: "cases/eurusd-10m-replay-long.html",
    thumb: "assets/img/eurusd-10m-replay-long/09-delivery-strong-high.png",
    direction: "Long",
    model: "10m trend and leg as range -> sweep of the internal low leaves demand -> tap, then the 5m shift after it -> entry on the confirmation block",
    result: "Paid · ≈ 1:2.5 · wick through the strong high",
    summary:
      "Bar replay on the euro, the owner's four steps verbatim: trend in three bos lines, the leg 1.16779-1.17002 marked as the trading range, the internal low at about 1.16790 swept by the wick that prints the strong low leaving demand 1.16779-1.16842, the tap of the zone top and the 5m MSS after it at about 1.16865, entry on the confirmation shift order block at 1.16842 with stop 1.16779 and book 1.17002 - paid, wick to 1.17016 through the tag."
  },
  {
    pair: "AUD/USD",
    title: "One Swept Row, Two Rungs, One Ceiling",
    own: true,
    href: "cases/audusd-1h-15m-replay-long.html",
    thumb: "assets/img/audusd-1h-15m-replay-long/04-delivery-15m.png",
    direction: "Long",
    model: "1h sweep of the low row -> 1h BOS -> 15m supply ceiling and green demand -> tap, shift, brown confirmation block -> pool at the supply floor",
    result: "Paid · ≈ 1:5.3 · printed through the band",
    summary:
      "Bar replay on the aussie: the 1h wick to about 0.65505 sweeps the X row at about 0.65530, the 1h body close at about 0.65820 shifts after it; on the 15m the supply at about 0.66020-0.66060 caps the book, the green demand at about 0.65740-0.65780 is tapped at X about 0.65750, the shift after the tap leaves the brown block 0.65723-0.65771, and the ticket 0.65771 / 0.65723 / 0.66023 pays at about 1:5.3 with a wick to 0.66122 through the band."
  },
  {
    pair: "TrendForge deck",
    title: "The Confirmation-Entry Deck, Target Hit",
    href: "cases/tf-xauusd-confirmation-deck.html",
    thumb: "assets/img/tf-xauusd-confirmation-deck/05-target-hit.png",
    direction: "Long",
    model: "HTF sweep of the X row -> BoS shift leaves the band -> tap with its SSL -> LTF MSS and FVG leave the block -> column top taken",
    result: "Target hit · no tags drawn",
    summary:
      "TrendForge.FX deck on gold, five of six slides: the bigger picture sweeps the X row and shifts with the BoS, leaving a demand band; the return taps the band and marks the tap's SSL; one rung down the MSS and an FVG answer the tap and leave the confirmation block; the rally runs the column and the wick prints through its top - target hit, structure proven, ratio unread."
  },
  {
    pair: "USD/JPY",
    title: "Every Rule Kept but One",
    own: true,
    href: "cases/usdjpy-1h-15m-replay-long.html",
    thumb: "assets/img/usdjpy-1h-15m-replay-long/03-ticket-delivery-15m.png",
    direction: "Long",
    model: "1h sweep of the 160.800 row -> MSS 161.18 -> 15m green demand tapped -> brown confirmation block -> book under the $$$ pool",
    result: "Paid · ≈ 1:1.8 on the tags - under the house floor, flagged on the page",
    summary:
      "Bar replay on the yen: the 1h wick to about 160.73-160.77 sweeps the X row at about 160.800, the MSS at about 161.18 shifts after it; on the 15m the green demand about 161.005-161.080 is tapped at about 161.03-161.05 and the shift leaves the brown block 160.992-161.075; the ticket 161.075 / 160.992 / 161.227 pays on a wick to 161.238 - every line in its house place, the ratio about 1:1.8 under the floor, and the page leads with that fact."
  },
  {
    pair: "EUR/CAD",
    title: "The Draw Below, Paid From Above",
    own: true,
    href: "cases/eurcad-4h-1h-supply-reentries.html",
    thumb: "assets/img/eurcad-4h-1h-supply-reentries/02-1h-shift-entries-and-books.png",
    direction: "Short",
    model: "4H supplies on the retrace → protected highs swept → 1H shift → entries at the zones",
    result: "Low paid · re-entries below · ≈ 1:6.8 last tool",
    summary:
      "The December low at ≈ 1.53693 is the draw below. The 4H supplies stack above the retrace between ≈ 1.5480 and ≈ 1.5572, each sweeping its protected high before the 1H shifts off it. Four shorts ride the fall from the zones the shifts left, the books at 1.53702–1.53696 are the low itself, and the re-entry at the last supply keeps running as price prints 1.53483 at the pause."
  },
  {
    pair: "Flipping Markets deck",
    title: "The Sweep, Both Ways",
    href: "cases/flipping-sweep-deck.html",
    thumb: "assets/img/flipping-sweep-deck/06-fib-071-ob.png",
    direction: "Long and short",
    model: "sweep → body close → protected point → 0.71 inside the OB → resting limit",
    result: "Playbook, not a journaled ticket",
    summary:
      "Twelve slides from Flipping Markets, the liquidity sweep worked in both directions. A bullish trend is refused because none of its lows swept the low before it; the sweep that finally happens plus a body close above the high makes that low protected; the tidy higher low that swept nothing is fuel, not a floor; the retracement is anchored 1 on the protected point and 0 on the extreme, and the 0.71 is only traded where it lands inside the order block. Their 2.5R is exact with the stop on the protected low — 0.71 ÷ 0.29 — and this site's floor of 1:2 is what a buffer does to it."
  },
  {
    pair: "EUR/USD",
    title: "One Fall, Drawn in Two Pans",
    href: "cases/eurusd-1h-supply-reentries.html",
    thumb: "assets/img/eurusd-1h-supply-reentries/01-1h-upper-stack-and-shifts.png",
    direction: "Short",
    model: "1h supply \u2192 protected high \u2192 x \u2192 bos / MSS \u2192 SSS \u2192 inducement, shelf after shelf",
    result: "Playbook, not a journaled ticket",
    summary:
      "Two pans of one 1h EUR/USD board, photographed eleven seconds apart; the printed scales run from 1.09100 down to the live print at 1.06373. Nine words do the talking: SUPPLY, protected high, x, bos, MSS, mitigated zone, STRONG HIGH, SSS and inducement, repeated down the length of one decline, each zone sold only after its protected high was taken and a body close answered. No position tool appears on either capture, so the case is filed as a map and kept off the results wall. The trap it records: the upper pan's status line reads about 1.068 while nothing on that pan trades there, because that readout is the crosshair bar at Mon 21 Dec '26 00:00 and not the market."
  }
];

/*
 * Videos. To add a video to a page, paste its link between the quotes.
 * YouTube, Vimeo and Google Drive links are accepted as they appear in the
 * address bar or the Share button. Instagram reel and post links are accepted
 * too (instagram.com/reel/…); a reel appears in a tall frame of its own.
 * Leave the quotes empty for no video.
 * For several videos on one page, use a list: ["link 1", "link 2"].
 * A YouTube playlist link shows the whole playlist in one player.
 * For a case study use its path, for example "cases/usdjpy-confirmation-entry.html".
 */
const VIDEOS = {
  "mastery.html": ["videos/mastery.mp4", "videos/INTERNAL AND SWING STRUCTURE.mp4",
    "videos/top down.mp4", "videos/setup tf.mp4", "videos/4hr setup.mp4",
    "videos/trendforge.mp4", "videos/Video by flipping markets.mp4",
    "videos/step by step.mp4", "videos/eurusd.mp4", "videos/guide.mp4",
    // the wall's one card that is not a file here: the EUR/USD case study, on the owner's Drive.
    // Not a videos/ path because 53.9 MB does not belong in a repository of text — videos/readme.md
    // records the id, the sharing mode and what it would take to commit the bytes.
    "https://drive.google.com/file/d/1OC2QT4Tcb2h65SraVBPxdw3247XD0iBb/view"],
  "structure-entries.html": [
    "https://youtu.be/Pd9ASRCHWmQ",
    "https://youtu.be/ygleB1CLhUE",
    "https://youtube.com/playlist?list=PLguWwLNVYKWeGlaKrhB3Tp9MfMmj7BlQg"
  ],
  "internal-external.html": "",
  "liquidity.html": [
    "https://youtu.be/YUUefUXeZwI",
    "https://youtu.be/JhBX0TQ41H8",
    "https://youtube.com/playlist?list=PLguWwLNVYKWdw0qsZWLLzwJlw6sWKUsjI"
  ],
  "inducement.html": [
    "https://youtu.be/9nRFcetXqkA",
    "https://youtu.be/nudje7WT-Vs"
  ],
  "bos-quality.html": "",
  "supply-demand.html": [
    "https://youtu.be/yaCM_cr5BXo",
    "https://youtu.be/vCh4so18bDg",
    "https://youtu.be/91-eWDvL-No"
  ],
  "entry-models.html": [
    "https://youtu.be/4VzzxGte9sc",
    "https://youtu.be/iu3FkHjeMOA",
    "https://youtu.be/pyTw-c64eFA",
    "https://youtu.be/9nRFcetXqkA",
    "https://www.instagram.com/reel/DfdNEBBpp_W/"
  ],
  "top-down.html": [
    "https://youtu.be/GKN-iVjJpyA",
    "https://youtu.be/8DQL0VTkZmw",
    "https://youtu.be/UjEC2uxVi1E",
    "https://youtu.be/csZXLLu0KzU",
    "https://youtu.be/defSZjhGq9s",
    "https://youtu.be/8-p5kR290x4",
    "https://youtu.be/iYbevTXtejc",
    "https://www.instagram.com/reel/DfiefJWSTkc/",
    "https://youtu.be/mmv5I_4dx0g"
  ],
  "full-sequence.html": [
    "https://youtu.be/fg-kBYiChK4",
    "https://www.instagram.com/reel/DfmbC0eJNYF/"
  ],
  "failed-trade.html": "https://www.instagram.com/reel/Dfs6fKfyCIb/",
  "scaling-reentry.html": "https://youtu.be/qgoxRH057cw",
  "notes.html": "",
  "key-points.html": "https://youtu.be/mmv5I_4dx0g",
  "confirmation-model.html": "",
  "strategy.html": [
    "https://youtu.be/8-p5kR290x4",
    "https://youtu.be/iYbevTXtejc",
    "videos/ig_240330.mp4",
    "videos/ig_893675.mp4",
    "videos/ssss.mp4"
  ],
  "sweep-model.html": "",
  "playbook.html": "",
  "checklist.html": [
    "https://www.instagram.com/reel/DfTCopEyIMP/",
    "https://www.instagram.com/reel/Dff4yOWpaTn/"
  ],
  "guide.html": "https://www.instagram.com/reel/DfawXkcvfR-/",
};

const STUDY_PATH = [
 {
  "href": "mastery.html",
  "title": "Mastery: the main strategy",
  "part": "Part 1 · Mastery",
  "q": "Say the five steps in order, and name the timeframe that owns each one."
 },
 {
  "href": "mastery-charts.html",
  "title": "Mastery on the charts",
  "part": "Part 1 · Mastery",
  "q": "Which timeframe owns each of the three steps, and what must each one leave on the chart?"
 },
 {
  "href": "structure-entries.html",
  "title": "Structure and entry models",
  "part": "Part 2 · Concepts",
  "q": "Which low is strong, which high is weak, and why?"
 },
 {
  "href": "internal-external.html",
  "title": "Internal and external structure",
  "part": "Part 2 · Concepts",
  "q": "Is a break of a small low inside a pullback a trend change?"
 },
 {
  "href": "liquidity.html",
  "title": "Types of liquidity",
  "part": "Part 2 · Concepts",
  "q": "Name three places where stops collect."
 },
 {
  "href": "inducement.html",
  "title": "Inducement",
  "part": "Part 2 · Concepts",
  "q": "Why is the first zone price reaches often not the one to trade?"
 },
 {
  "href": "bos-quality.html",
  "title": "Good and bad break of structure",
  "part": "Part 2 · Concepts",
  "q": "What makes a low protected?"
 },
 {
  "href": "supply-demand.html",
  "title": "Imbalance, supply and demand",
  "part": "Part 2 · Concepts",
  "q": "What three things must a zone have?"
 },
 {
  "href": "entry-models.html",
  "title": "Entry models",
  "part": "Part 2 · Concepts",
  "q": "What do you wait for in a confirmation entry?"
 },
 {
  "href": "top-down.html",
  "title": "Top-down analysis",
  "part": "Part 2 · Concepts",
  "q": "Which timeframe gives the direction and which gives the entry?"
 },
 {
  "href": "full-sequence.html",
  "title": "The full sequence",
  "part": "Part 2 · Concepts",
  "q": "Put these in order: zone, sweep, shift."
 },
 {
  "href": "failed-trade.html",
  "title": "Why a trade failed: context before the signal",
  "part": "Part 2 · Concepts",
  "q": "Name two things that were wrong with the long before the entry."
 },
 {
  "href": "notes.html",
  "title": "Trading notes: the routine in order",
  "part": "Part 3 · The method",
  "q": "Can you say the thirteen notes from memory?"
 },
 {
  "href": "strategy.html",
  "title": "The zone model, step by step",
  "part": "Part 3 · The method",
  "q": "Where does the stop go, and what is the minimum reward to risk?"
 },
 {
  "href": "sweep-model.html",
  "title": "The sweep model, step by step",
  "part": "Part 3 · The method",
  "q": "When do you use the sweep model and not the zone model?"
 },
 {
  "href": "confirmation-model.html",
  "title": "The confirmation model, in his frames",
  "part": "Part 3 · The method",
  "q": "What must happen between the sweep and the entry?"
 },
 {
  "href": "playbook.html",
  "title": "The playbook",
  "part": "Part 3 · The method",
  "q": "How much of the account do you risk on one trade?"
 },
 {
  "href": "scaling-reentry.html",
  "title": "Scaling in and re-entering",
  "part": "Part 3 · The method",
  "q": "What must happen to the first stop before you add a second position?"
 },
 {
  "href": "everyday.html",
  "title": "How to trade everyday",
  "part": "Part 3 · The method",
  "q": "What are the three things done before the bell, and which station writes the ticket?"
 },
 {
  "href": "rule-of-three.html",
  "title": "The rule of three",
  "part": "Part 3 · The method",
  "q": "Which three marks does the chart need, which three beats does the write-up need, and why are they not pairs?"
 },
 {
  "href": "cases/usdjpy-confirmation-entry.html",
  "title": "USD/JPY: Confirmation Entry",
  "part": "Part 4 · Case studies",
  "q": "Where was the stop and why there?"
 },
 {
  "href": "cases/gbpjpy-sweep-before-structure.html",
  "title": "GBP/JPY: Strong Structure Starts With a Sweep",
  "part": "Part 4 · Case studies",
  "q": "Which low was swept before the shift?"
 },
 {
  "href": "cases/btcusd-after-the-sweep.html",
  "title": "BTC/USD: What Happens After the Sweep",
  "part": "Part 4 · Case studies",
  "q": "How deep did price go into the zone before turning?"
 },
 {
  "href": "cases/audusd-real-zone.html",
  "title": "AUD/USD: Waiting for the Real Zone",
  "part": "Part 4 · Case studies",
  "q": "What told you the first reaction was not the entry?"
 },
 {
  "href": "cases/btcusd-sweep-shift-zone.html",
  "title": "BTC/USD: Sweep, Shift and Zone",
  "part": "Part 4 · Case studies",
  "q": "What is the order of the three events?"
 },
 {
  "href": "cases/gbpaud-trade-breakdown.html",
  "title": "GBP/AUD: Trade Breakdown",
  "part": "Part 4 · Case studies",
  "q": "Which level was the inducement?"
 },
 {
  "href": "cases/usdjpy-case-study-breakdown.html",
  "title": "USD/JPY: Case Study Breakdown",
  "part": "Part 4 · Case studies",
  "q": "What did each timeframe add?"
 },
 {
  "href": "cases/gbpjpy-1h-15m-5m.html",
  "title": "GBP/JPY: Three Timeframes",
  "part": "Part 4 · Case studies",
  "q": "Why did the 5m entry allow a smaller stop?"
 },
 {
  "href": "cases/xauusd-institutional-flow.html",
  "title": "XAU/USD: Textbook Institutional Flow",
  "part": "Part 4 · Case studies",
  "q": "Which edge of a supply zone takes the sell limit?"
 },
 {
  "href": "cases/gbpusd-simple-confirmation-entry.html",
  "title": "GBP/USD: Simple Confirmation Entry",
  "part": "Part 4 · Case studies",
  "q": "Where does the stop go on a short, and what is added to it?"
 },
 {
  "href": "cases/audusd-1h-ob-short.html",
  "title": "AUD/USD: Short From the 1H Order Block",
  "part": "Part 4 · Case studies",
  "q": "Would a deeper order have been filled?"
 },
 {
  "href": "cases/usdjpy-weekly-daily-4h.html",
  "title": "USD/JPY: Weekly, Daily and 4H Swing Long",
  "part": "Part 4 · Case studies",
  "q": "How does a wide stop change the position size?"
 },
 {
  "href": "cases/v75-1h-supply-short.html",
  "title": "Volatility 75 (1s): 1H Supply Short",
  "part": "Part 4 · Case studies",
  "q": "Why is this case kept apart from the others?"
 },
 {
  "href": "cases/v75-15m-supply-two-entries.html",
  "title": "Volatility 75 (1s): 15m Supply Short, Two Entries",
  "part": "Part 4 · Case studies",
  "q": "Which of the two entries had confirmation, and what was it?"
 },
 {
  "href": "cases/xauusd-5m-demand-double-sweep.html",
  "title": "XAU/USD: Two Sweeps Into 5m Demand",
  "part": "Part 4 · Case studies",
  "q": "Why does the stop sit below the zone and not below the sweep wick?"
 },
 {
  "href": "cases/xauusd-15m-supply-retest.html",
  "title": "XAU/USD: Two Swept Highs, One Supply Short",
  "part": "Part 4 · Case studies",
  "q": "Why does the stop sit above the zone top and not above the internal high?"
 },
 {
  "href": "cases/xauusd-sweep-mss-fvg-ob.html",
  "title": "XAU/USD: Sweep, MSS, FVG and OB",
  "part": "Part 4 · Case studies",
  "q": "Which timeframe gave the direction, and which gave the entry?"
 },
 {
  "href": "cases/eurcad-15m-second-chance-short.html",
  "title": "EUR/CAD: The Missed Short and the Second Chance",
  "part": "Part 4 · Case studies",
  "q": "What has to appear before a missed trade earns a re-entry?"
 },
 {
  "href": "cases/eurusd-2m-supply-sweep-shift.html",
  "title": "EUR/USD: The Two-Minute Supply",
  "part": "Part 4 · Case studies",
  "q": "Why can a zone drawn on the 2-minute be traded from the 5-minute?"
 },
 {
  "href": "cases/xauusd-inducement-sweep-supply.html",
  "title": "XAU/USD: The Inducement Pays First",
  "part": "Part 4 · Case studies",
  "q": "What line has to be swept before the supply band above it can be sold?"
 },
 {
  "href": "cases/xauusd-inducement-stopout.html",
  "title": "XAU/USD: Stopped by the Inducement Above",
  "part": "Part 4 · Case studies",
  "q": "Which line had to be swept before this short could be entered safely?"
 },
 {
  "href": "cases/xauusd-confirmation-pays.html",
  "title": "XAU/USD: Confirmation Pays",
  "part": "Part 4 · Case studies",
  "q": "Which two marks had to print before this short was allowed?"
 },
 {
  "href": "cases/xauusd-tap-after-shift.html",
  "title": "XAU/USD: The Tap After the Shift",
  "part": "Part 4 · Case studies",
  "q": "Which two marks had to print before the tap earned an order?"
 },
 {
  "href": "cases/eurusd-tap-after-shift.html",
  "title": "EUR/USD: The Same Tap, Nine R",
  "part": "Part 4 · Case studies",
  "q": "Which two sweeps had to print on the 2h before the box was drawn?"
 },
 {
  "href": "cases/xauusd-30m-supply-replay.html",
  "title": "XAU/USD: The Sequence in Three Frames",
  "part": "Part 4 · Case studies",
  "q": "Which sweep fuelled the move, and which sweep triggered the entry?"
 },
 {
  "href": "cases/tf-top-down-deck.html",
  "title": "One Short, Four Rungs",
  "part": "Part 4 · Case studies",
  "q": "Which sweep was the fuel and which was the trigger - and where does the stop go that the deck forgot?"
 },
 {
  "href": "cases/flipping-sweep-deck.html",
  "title": "The Sweep, Both Ways",
  "part": "Part 4 · Case studies",
  "q": "Why does their 2.5R fall below the 1:2 floor once the stop goes beyond the protected low - and which entry model is a limit resting before the second sweep?"
 },
 {
  "href": "cases/xauusd-10m-external-low.html",
  "title": "XAU/USD: The Tap That Paid the External Low",
  "part": "Part 4 · Case studies",
  "q": "Two targets sat below the supply - which one does the checklist default to, and what did the pool book need to be true?"
 },
 {
  "href": "cases/gbpchf-15m-teal-tap.html",
  "title": "GBP/CHF: The Tap That Paid the Teal",
  "part": "Part 4 · Case studies",
  "q": "How long did the box wait for its tap, and which two sweeps did the same supply pay?"
 },
 {
  "href": "cases/audusd-5m-four-day-wait.html",
  "title": "AUD/USD: The Box That Waited Four Days",
  "part": "Part 4 · Case studies",
  "q": "What stopped the 23rd's spike wick two pips short of being a tap, and where was the target booked?"
 },
 {
  "href": "cases/xauusd-5m-pool-paid.html",
  "title": "XAU/USD: One Wick In, Forty Handles Out",
  "part": "Part 4 · Case studies",
  "q": "Where was the target drawn, how long before the tap, and what sealed the fill?"
 },
 {
  "href": "cases/usdjpy-four-rung-cascade.html",
  "title": "USD/JPY: Four Rungs, One Supply, One Ticket",
  "part": "Part 4 · Case studies",
  "q": "Why did the first two taps produce no trade, and where was the target booked?"
 },
 {
  "href": "cases/tf-mirror-long-deck.html",
  "title": "TrendForge's Mirror Deck: Long Off the Tapped Demand",
  "part": "Part 4 · Case studies",
  "q": "Which two taps appear on the M15 context slide, and why did only one of them become a trade?"
 },
 {
  "href": "cases/eurusd-15m-supply-4h-entry.html",
  "title": "EUR/USD: Drawn on the 15m, Paid on the 4H",
  "part": "Part 4 · Case studies",
  "q": "Which rung produced the sweeps and shifts, which hosted the order, and why was that allowed?"
 },
 {
  "href": "cases/usdjpy-unconfirmed-short.html",
  "title": "USD/JPY: right idea, wrong order",
  "part": "Part 4 · Case studies",
  "q": "Which two gates did the ticket skip, and where should the stop have sat?"
 },
 {
  "href": "cases/audusd-2h-supply-staircase.html",
  "title": "AUD/USD: three sweeps, one staircase, one ticket",
  "part": "Part 4 · Case studies",
  "q": "Which four takes graded as fuel here, and which one timed the entry?"
 },
 {
  "href": "cases/gbpjpy-4h-replay-long.html",
  "title": "GBP/JPY: the replay pays the grammar",
  "part": "Part 4 · Case studies",
  "q": "Which two sweeps made the block high-probability, and where does the ticket's stop differ from house default?"
 },
 {
  "href": "cases/xauusd-10m-replay-short.html",
  "title": "XAU/USD: the spine on gold",
  "part": "Part 4 · Case studies",
  "q": "Which beat wrote the ticket before the market agreed, and what confirmed it afterwards?"
 },
 {
  "href": "cases/gbpjpy-30m-replay-long.html",
  "title": "GBP/JPY: swept lows, tapped demand, pool paid",
  "part": "Part 4 · Case studies",
  "q": "Which pool funded the long, which tap filled it, and why does the book sit under the ceiling rather than above it?"
 },
 {
  "href": "cases/eurusd-10m-replay-long.html",
  "title": "EUR/USD: four steps, one confirmation shift",
  "part": "Part 4 · Case studies",
  "q": "Which two marks come before the sweep, and which rung hosts the confirmation shift the entry sits on?"
 },
 {
  "href": "cases/audusd-1h-15m-replay-long.html",
  "title": "AUD/USD: one swept row, two rungs, one ceiling",
  "part": "Part 4 · Case studies",
  "q": "Which rung collected the fuel, which rung drew the addresses, and why does the book sit at the supply's floor?"
 },
 {
  "href": "cases/tf-xauusd-confirmation-deck.html",
  "title": "XAU/USD: the confirmation-entry deck",
  "part": "Part 4 · Case studies",
  "q": "Which rung hosts the tap and which hosts the confirmation, and what does the deck refuse to draw?"
 },
 {
  "href": "cases/usdjpy-1h-15m-replay-long.html",
  "title": "USD/JPY: every rule kept but one",
  "part": "Part 4 · Case studies",
  "q": "Which station should have refused this order, and what three doors would have kept the floor?"
 },
 {
  "href": "cases/eurcad-4h-1h-supply-reentries.html",
  "title": "EUR/CAD: the draw below, paid from above",
  "part": "Part 4 · Case studies",
  "q": "Which rung held the zones and which held the shift, and what made the fourth ticket a new setup rather than a chase?"
 },
 {
  "href": "cases/eurusd-1h-supply-reentries.html",
  "title": "EUR/USD: One Fall, Drawn in Two Pans",
  "part": "Part 4 · Case studies",
  "q": "Which bar does the upper pan's 1.068 status line belong to, and why is an inducement label not an entry?"
 },
 {
  "href": "results.html",
  "title": "The results wall",
  "part": "Part 5 · Practice",
  "q": "Name three things every paid shot on the wall shares."
 },
 {
  "href": "checklist.html",
  "title": "Live checklist",
  "part": "Part 5 · Practice",
  "q": "Did every step pass before you placed the order?"
 },
 {
  "href": "reels.html",
  "title": "The reels wall",
  "part": "Part 5 · Practice",
  "q": "How does a new reel join the wall without touching a page?"
 },
 {
  "href": "key-points.html",
  "title": "Key points: the method in one page",
  "part": "Part 5 · Practice",
  "q": "Can you say the skips from memory, in order?"
 }
];

window.SMC_SITE = { k: "VERiQm1vQ2Uzbm16S1Q=" };
window.SMC_CHAT = window.SMC_CHAT || { v: "177" };

(function () {
  const root = document.documentElement.dataset.root || "";
  const here = location.pathname.split("/").pop() || "index.html";
  const isCurrent = (href) => href.split("/").pop() === here;

  // Group cases by pair, keeping first-seen order.
  const byPair = [];
  CASES.forEach((c) => {
    let g = byPair.find((x) => x.pair === c.pair);
    if (!g) byPair.push((g = { pair: c.pair, items: [] }));
    g.items.push(c);
  });

  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const cur = (href) => (isCurrent(href) ? ' aria-current="page"' : "");

  // ----- Preloader: the markup is in each page; this removes it once the page has loaded -----
  (function () {
    // Keep it on screen long enough to be seen: longer on the first page of a visit.
    let first = true;
    try { first = !sessionStorage.getItem("smc-seen"); sessionStorage.setItem("smc-seen", "1"); } catch (e) {}
    const MIN = first ? 2600 : 1300;
    const MAX = 5000; // never hold the page longer than this for slow images or videos
    const since = () => (window.performance && performance.now ? performance.now() : MIN);
    let hidden = false;
    const hide = () => { if (!hidden) { hidden = true; document.documentElement.classList.add("loaded"); } };
    const ready = () => setTimeout(hide, Math.max(0, MIN - since()));
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready);
    setTimeout(hide, Math.max(0, MAX - since()));
  })();

  // ----- Contact line in the footer of every page -----
  (function () {
    const wrap = document.querySelector("footer.site-footer .wrap");
    if (wrap && !wrap.querySelector(".contact")) wrap.insertAdjacentHTML("beforeend", '<p class="contact">Contact: <a href="tel:+254742850266">+254 742 850 266</a> · <a href="https://wa.me/254742850266" target="_blank" rel="noopener">WhatsApp</a></p>');
  })();

  // ----- Header -----
  const header = document.getElementById("site-header");
  if (header) {
    const menu = byPair
      .map(
        (g) =>
          `<div class="pair">${esc(g.pair)}</div>` +
          g.items
            .map((c) => `<a href="${root}${c.href}"${cur(c.href)} class="${c.own ? "own" : "tf"}" title="${c.own ? "Your own capture — chart and marks are yours" : "TrendForge.FX breakdown — slides credited to him"}"><i class="src ${c.own ? "own" : "tf"}" aria-hidden="true"></i>${esc(c.title)}<small>${esc(c.model)}</small></a>`)
            .join("")
      )
      .join("");
    header.className = "site-header";
    header.innerHTML = `
      <div class="wrap">
        <a class="brand" href="${root}index.html">VinceVision <span>SMC</span></a>
        <nav class="nav" aria-label="Main">
          <a class="hide-sm" href="${root}index.html"${cur("index.html")}>Home</a>
          <a class="mastery" href="${root}mastery.html"${cur("mastery.html")} title="The main strategy in five steps: the magnet, the trend, the shift, the entry, the target">Mastery</a>
          <a class="mastery alt" href="${root}mastery-charts.html"${cur("mastery-charts.html")} title="The same method walked out on the site's own charts: three steps, the rungs, and the cases that prove them">Mastery · charts</a>
          <details>
            <summary>Start</summary>
            <div class="menu">
              <a href="${root}guide.html"${cur("guide.html")}>Start here<small>How to use this site, step by step</small></a>
              <a href="${root}everyday.html"${cur("everyday.html")}>How to Trade Everyday<small>The daily nine steps, from model to journal</small></a>
              <a href="${root}rule-of-three.html"${cur("rule-of-three.html")}>Rule of Three<small>Three marks on the chart, three beats in the telling</small></a>
              <a href="${root}key-points.html"${cur("key-points.html")}>Key points<small>The method in one page, with the clips</small></a>
            </div>
          </details>
          <details>
            <summary>Strategy</summary>
            <div class="menu">
              <a href="${root}notes.html"${cur("notes.html")}>Notes<small>The routine in thirteen short notes</small></a>
              <a href="${root}strategy.html"${cur("strategy.html")}>Zone model<small>Step by step: from a demand or supply zone</small></a>
              <a href="${root}sweep-model.html"${cur("sweep-model.html")}>Sweep model<small>Step by step: a swept low or high, then a shift</small></a>
              <a href="${root}index.html#models">Both models &amp; their cases<small>Zone and sweep side by side, every case filed under the model that led</small></a>
              <a href="${root}assets/docs/trading-model-setup.pdf">Trading model setup<small>The owner’s document, exported as PDF</small></a>
            </div>
          </details>
          <details>
            <summary>Practice</summary>
            <div class="menu">
              <a href="${root}checklist.html"${cur("checklist.html")}>Checklist<small>Ten steps, live, with the optional AI check</small></a>
              <a href="${root}playbook.html"${cur("playbook.html")}>Playbook<small>The house rules in one document</small></a>
              <a href="${root}results.html"${cur("results.html")}>Results<small>The wall: what paid, what stopped, what it taught</small></a>
              <a href="${root}reels.html"${cur("reels.html")}>Reels<small>Clips wired to the pages that teach them</small></a>
            </div>
          </details>
          <details>
            <summary>Concepts</summary>
            <div class="menu">
              <a href="${root}entry-models.html"${cur("entry-models.html")}>Entry models<small>Aggressive vs confirmation entry</small></a>
              <a href="${root}confirmation-model.html"${cur("confirmation-model.html")}>Confirmation model<small>His five frames: sweep, shift, entry, target</small></a>
              <a href="${root}structure-entries.html"${cur("structure-entries.html")}>Structure &amp; entry models<small>Strong and weak points, four ways to enter</small></a>
              <a href="${root}internal-external.html"${cur("internal-external.html")}>Internal &amp; external structure<small>Two structures, two kinds of liquidity, four sweeps</small></a>
              <a href="${root}supply-demand.html"${cur("supply-demand.html")}>Imbalance, supply &amp; demand<small>How zones form and which ones to trade</small></a>
              <a href="${root}top-down.html"${cur("top-down.html")}>Top-down analysis<small>4H, 1H, 30m and 5m on one trade</small></a>
              <a href="${root}scaling-reentry.html"${cur("scaling-reentry.html")}>Scaling in &amp; re-entering<small>Adding to winners, second attempts, total risk</small></a>
              <a href="${root}failed-trade.html"${cur("failed-trade.html")}>Why a trade failed<small>A 5m signal against a bearish 1H</small></a>
              <a href="${root}full-sequence.html"${cur("full-sequence.html")}>The full sequence<small>Structure, sweep, MSS, IMB and OB in one trade</small></a>
              <a href="${root}bos-quality.html"${cur("bos-quality.html")}>Good vs bad BoS<small>Protected and unprotected lows</small></a>
              <a href="${root}liquidity.html"${cur("liquidity.html")}>Types of liquidity<small>Swings, equal highs and lows, trendlines, ranges, sessions</small></a>
              <a href="${root}inducement.html"${cur("inducement.html")}>Inducement<small>The liquidity trap before the real zone</small></a>
            </div>
          </details>
          <details>
            <summary>Case studies</summary>
            <div class="menu"><p class="menu-key"><span><i class="src own" aria-hidden="true"></i>Your captures</span><span><i class="src tf" aria-hidden="true"></i>TrendForge.FX</span></p>${menu}</div>
          </details>
        </nav>
        <form class="nav-search" action="${root}search.html" method="get" role="search">
          <input type="search" name="q" placeholder="Search" aria-label="Search the site" autocomplete="off">
          <button type="submit" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 3a7.5 7.5 0 1 0 4.55 13.46l4.02 4.02 1.42-1.42-4.02-4.02A7.5 7.5 0 0 0 10.5 3zm0 2a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z" fill="currentColor"/></svg></button>
        </form>
        <button class="theme-toggle" type="button" aria-pressed="false" title="Switch theme">
          <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M20.5 14.2A8.7 8.7 0 1 1 9.8 3.5a7.2 7.2 0 0 0 10.7 10.7z" fill="currentColor"/></svg>
          <span class="tt-label">Dark</span>
        </button>
      </div>`;
    // ----- Theme toggle. gate.js already applied the theme before paint; this only lets
    // the visitor change their mind, and remembers it for the next page and the next visit.
    const tt = header.querySelector(".theme-toggle");
    const paintToggle = () => {
      const dark = window.VVTheme && VVTheme.get() === "dark";
      tt.setAttribute("aria-pressed", dark ? "true" : "false");
      tt.title = dark ? "Switch to the light theme" : "Switch to the dark theme";
      tt.querySelector(".tt-label").textContent = dark ? "Light" : "Dark";
    };
    if (tt) {
      tt.addEventListener("click", () => { if (window.VVTheme) { VVTheme.toggle(); paintToggle(); } });
      paintToggle();
    }
    const allDetails = header.querySelectorAll("details");
    document.addEventListener("click", (e) => {
      allDetails.forEach((d) => {
        if (!d.contains(e.target)) d.removeAttribute("open");
      });
    });
    // Only one dropdown open at a time; show the current page when a menu opens.
    allDetails.forEach((d) => {
      d.addEventListener("toggle", () => {
        if (!d.open) return;
        allDetails.forEach((o) => { if (o !== d) o.removeAttribute("open"); });
        const m = d.querySelector(".menu");
        const active = m && m.querySelector('[aria-current="page"]');
        if (m) m.scrollTop = active ? Math.max(0, active.offsetTop - m.clientHeight / 2) : 0;
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") allDetails.forEach((d) => d.removeAttribute("open"));
    });
  }

  // ----- The owner's pinned rule, on every case study -----
  if (location.pathname.indexOf("/cases/") >= 0) {
    const hero = document.querySelector("main .hero");
    if (hero) {
      const note = document.createElement("aside");
      note.className = "sticky-note";
      note.setAttribute("aria-label", "Pinned rule: trends");
      note.innerHTML =
        '<span class="sn-title">Pinned rule · trends</span>' +
        "In a trend, liquidity keeps getting swept as the trend continues — each sweep is fuel for the next leg. When it happens, enter on the zone that carries the protected low (long) or protected high (short). New sweep + protected line intact = entry. Protected line closes = stop.";
      hero.insertAdjacentElement("afterend", note);
    }
  }

  // ----- Home page case list -----
  const list = document.getElementById("case-list");
  if (list) {
    list.innerHTML = byPair
      .map(
        (g) => `
        <div class="pair-heading"><h3>${esc(g.pair)}</h3><span>${g.items.length} case ${g.items.length === 1 ? "study" : "studies"}</span></div>
        <div class="grid c2">
          ${g.items
            .map(
              (c) => `
            <a class="card case-card" href="${root}${c.href}">
              <div class="thumb"><img src="${root}${c.thumb}" alt="" loading="lazy"></div>
              <div>
                <h3>${esc(c.pair)} — ${esc(c.title)}</h3>
                <p>${esc(c.summary)}</p>
                <ul class="chips">
                  <li class="chip ${c.direction === "Short" ? "supply" : "demand"}">${esc(c.direction)}</li>
                  <li class="chip">${esc(c.model)}</li>
                  <li class="chip target">${esc(c.result)}</li>
                </ul>
              </div>
            </a>`
            )
            .join("")}
        </div>`
      )
      .join("");
  }

  // ----- Video for this page -----
  (function () {
    const toEmbed = (u) => {
      u = String(u || "").trim();
      if (/^videos\/[\w.-]+\.(?:mp4|webm|ogg|mov|m4v)$/i.test(u)) return u;
      if (!/^https:\/\//i.test(u)) return "";
      let m;
      if ((m = u.match(/youtube\.com\/playlist\?(?:.*&)?list=([\w-]{10,})/i))) return "https://www.youtube-nocookie.com/embed/videoseries?list=" + m[1] + "&rel=0";
      if ((m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{6,})/i))) {
        const t = u.match(/[?&](?:t|start)=(\d+)/);
        return "https://www.youtube-nocookie.com/embed/" + m[1] + "?rel=0" + (t ? "&start=" + t[1] : "");
      }
      if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/i))) return "https://player.vimeo.com/video/" + m[1];
      if ((m = u.match(/(?:instagram\.com|instagr\.am)\/(reel|reels|p|tv)\/([\w-]+)/i))) return "https://www.instagram.com/" + (m[1] === "reels" ? "reel" : m[1]) + "/" + m[2] + "/embed/";
      if ((m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/i))) return "https://drive.google.com/file/d/" + m[1] + "/preview";
      return u;
    };
    const inCases = /\/cases\/[^/]*$/.test(location.pathname);
    const key = (inCases ? "cases/" : "") + here;
    const raw = VIDEOS[key];
    const srcs = (Array.isArray(raw) ? raw : [raw]).map(toEmbed).filter(Boolean);
    const hero = document.querySelector("main .hero");
    if (!srcs.length || !hero) return;
    const h1 = document.querySelector("main h1");
    const name = h1 ? h1.textContent.trim() : "this page";
    const many = srcs.length > 1;
    const allReels = srcs.length > 0 && srcs.every((s) => s.indexOf("instagram.com") >= 0);
    const noun = allReels ? (many ? "Reels" : "Reel") : many ? "Videos" : "Video";
    const sec = document.createElement("section");
    sec.id = "video";
    sec.className = "video-section";
    sec.innerHTML = `
      <div class="wrap narrow">
        <p class="eyebrow">Watch first</p>
        <h2>${noun}: ${esc(name)}</h2>
        ${srcs
          .map((src, n) => {
            const list = src.indexOf("videoseries") >= 0;
            const reel = src.indexOf("instagram.com") >= 0;
            const label = (list ? "Playlist" : reel ? "Reel" : "Video") + (many ? " " + (n + 1) + " of " + srcs.length : "");
            if (reel) {
              const permalink = src.replace("/embed/", "/");
              return `${many ? `<p class="video-label">${label}</p>` : ""}
        <div class="reel-slot">
          <blockquote class="instagram-media" data-instgrm-permalink="${esc(permalink)}" data-instgrm-version="14"></blockquote>
          <p class="small muted reel-fallback"><a href="${esc(permalink)}" target="_blank" rel="noopener">If the reel does not play here, open it on Instagram.</a></p>
        </div>`;
            }
            if (!/^https:\/\//i.test(src)) {
              return `${many ? `<p class="video-label">${label}</p>` : ""}
        <div class="video-frame">
          <video controls preload="metadata" src="${esc(root + src)}" title="${esc(label + ": " + name)}"></video>
        </div>`;
            }
            return `${many ? `<p class="video-label">${label}</p>` : ""}
        <div class="video-frame">
          <iframe src="${esc(src)}" title="${esc(label + ": " + name)}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
        </div>`;
          })
          .map((html, n, all) => {
            // With three or more, keep the first open and fold the rest away.
            if (all.length < 3) return html;
            if (n === 1) return `<details class="video-more"><summary>Show ${all.length - 1} more videos</summary>` + html;
            if (n === all.length - 1) return html + "</details>";
            return html;
          })
          .join("")}
        <p class="small muted">${many ? "Watch these in order" : "Watch the " + noun.toLowerCase()}, then read the page below. The written steps are the reference. The videos and reels are by their own creators on YouTube and Instagram and may use slightly different terms from this site.</p>
      </div>`;
    hero.insertAdjacentElement("afterend", sec);
    if (srcs.some((s) => s.indexOf("instagram.com") >= 0)) {
      // Instagram's own embed script turns the blockquotes above into players.
      const ig = document.createElement("script");
      ig.src = "https://www.instagram.com/embed.js";
      ig.async = true;
      ig.onload = () => { if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process(); };
      document.body.appendChild(ig);
    }
    const toc = hero.querySelector(".toc");
    if (toc) toc.insertAdjacentHTML("afterbegin", '<li><a href="#video">' + noun + '</a></li>');
  })();

  // ----- Study path: next / previous bar on every page, progress on the guide -----
  (function () {
    const KEY = "smc-path-v1";
    let done = [];
    try { done = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { done = []; }
    if (!Array.isArray(done)) done = [];
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };
    const total = STUDY_PATH.length;
    const firstOpen = () => STUDY_PATH.findIndex((s) => done.indexOf(s.href) < 0);
    const inCases = /\/cases\/[^/]*$/.test(location.pathname);
    const idx = STUDY_PATH.findIndex((s) => isCurrent(s.href) && (s.href.indexOf("cases/") === 0) === inCases);

    // Guide page
    const cont = document.getElementById("path-continue");
    if (cont) {
      document.querySelectorAll(".path-list li[data-step]").forEach((li) => {
        if (done.indexOf(li.dataset.step) >= 0) {
          li.classList.add("done");
          const st = li.querySelector(".path-state");
          if (st) st.textContent = "Studied";
        }
      });
      const f = firstOpen();
      const prog = document.getElementById("path-progress");
      if (prog) prog.textContent = done.length ? Math.min(done.length, total) + " of " + total + " studied" : "";
      if (f < 0) { cont.textContent = "All steps studied: what to do next"; cont.setAttribute("href", "#after"); }
      else if (f > 0 || done.length) { cont.textContent = "Continue with step " + (f + 1) + ": " + STUDY_PATH[f].title; cont.setAttribute("href", root + STUDY_PATH[f].href); }
    }

    if (idx < 0) return;
    const step = STUDY_PATH[idx];
    const prev = STUDY_PATH[idx - 1];
    const next = STUDY_PATH[idx + 1];
    const bar = document.createElement("aside");
    bar.className = "path-bar";
    bar.setAttribute("aria-label", "Study path");
    const render = () => {
      const f = firstOpen();
      const isDone = done.indexOf(step.href) >= 0;
      const behind = f >= 0 && f < idx;
      bar.innerHTML = `
        <div class="wrap">
          <p class="path-where"><a href="${root}guide.html">Study path</a> · Step ${idx + 1} of ${total} · ${esc(step.part)}</p>
          ${behind ? `<p class="path-warn">You have not ticked step ${f + 1} yet: <a href="${root}${STUDY_PATH[f].href}">${esc(STUDY_PATH[f].title)}</a>. The pages build on each other, so it is best to go back to it first.</p>` : ""}
          <p class="path-q"><strong>Before you go on:</strong> ${esc(step.q)}</p>
          <label class="path-tick"><input type="checkbox" id="path-done"${isDone ? " checked" : ""}> I have studied this page</label>
          <div class="path-links">
            ${prev ? `<a class="btn ghost" href="${root}${prev.href}">← Step ${idx}: ${esc(prev.title)}</a>` : `<a class="btn ghost" href="${root}guide.html">← Start here</a>`}
            ${next ? `<a class="btn" href="${root}${next.href}">Next, step ${idx + 2}: ${esc(next.title)} →</a>` : `<a class="btn" href="${root}guide.html#after">Finished: what to do next →</a>`}
          </div>
        </div>`;
      bar.querySelector("#path-done").addEventListener("change", (e) => {
        done = done.filter((h) => h !== step.href);
        if (e.target.checked) done.push(step.href);
        save();
        render();
      });
    };
    render();
    const footer = document.querySelector("footer.site-footer");
    if (footer && footer.parentNode) footer.parentNode.insertBefore(bar, footer);
    else document.body.appendChild(bar);
  })();

  // ----- Lightbox for screenshots -----
  const shots = document.querySelectorAll(".shot, figure > img");
  if (shots.length) {
    const box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Enlarged chart");
    box.innerHTML = "<img alt=''>";
    document.body.appendChild(box);
    const close = () => box.classList.remove("open");
    shots.forEach((s) =>
      s.addEventListener("click", () => {
        const img = s.tagName === "IMG" ? s : s.querySelector("img");
        box.firstChild.src = img.src;
        box.firstChild.alt = img.alt;
        box.classList.add("open");
      })
    );
    box.addEventListener("click", close);
    document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  }

  // ----- Site assistant (loaded after the page so it never blocks reading) -----
  const chat = document.createElement("script");
  chat.src = root + "assets/js/chat.js?v=" + window.SMC_CHAT.v;
  chat.defer = true;
  document.body.appendChild(chat);
})();
