# Heading scale, part 2: the places #349 didn't reach

**Found by:** design audit of build d5446a6, 360 px light. The probe measured every h2 and h3 on 30 screens and sheets.

#349 set two tiers: section **1.3rem/800** (20.8 px) and group **1.1rem/800** (17.6 px). Most headings now sit on them. These don't:

| Where | Now | Should be |
|---|---|---|
| Coffee sheet: "The coffee" and "More" (`h3.bd-sh`) | 13.1 px, muted grey | group tier, ink: same as their sibling "Your cups vs the bag" |
| Coffee sheet: "Your cups vs the bag" | 18.4 px | group tier 17.6 |
| History: "The coffee family tree", "The coffee species" (`#history>h3`) | 18.4 px | group tier |
| Processes: "The process map" (`.pmapcard>h3`) | 16.8 px | group tier |
| Beans brew log: day headings "Today", "This week" (`li.lg-day>h3`) | 15.2 px | group tier |
| Beans: "Your year in coffee" (`.yic-h>h3`) | 16 px / **700** | group tier |
| Guide: "Ratio calculator", "What does it taste like?" (`#guide .panel>h2`) | 20.8 px / **700** | section tier, 800 |

**Card titles** have no tier yet and come in five sizes: 15.0 (process cards), 16.3 (flavour wheel info), 16.8 (Guide lever cards) and 17.6 at **600** (variety cards). Proposed third tier: **card title 1rem/800, line-height 1.2**.

**Text floor:** the champions countdown units ("hours", "min") are 10.9 px, under #354's 0.7rem floor. Set them to .7rem.

## Result with the mock
Headings fall on exactly three sizes (16 / 17.6 / 20.8, all 800), plus the page titles and the display numbers. At 320 px light and dark, nothing clips or overflows, and no contrast drops.

![1](hs1.jpg)
![2](hs2.jpg)

`mock.css` is the exact CSS used. Build it as tier classes or tokens, not overrides.
