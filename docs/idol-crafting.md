# Crafting library

Open **Market → Craft guides** to browse 14 offline recipes. Choose **Idols**, **Equipment**, **Uniques & Vows** or **Runes & jewels**, then a crafting goal. Search within the selection by material, recipe name or desired result. For example, search for **Rough** under **All guides**. Open a card for ingredients and steps. **← Results** returns to the same search.

![Crafting library](guide-library.png)

Open **Market → Craft guides** and choose what you want to change. The guides work offline. Open **Settler Wagon → Cube** in the game and check the recipe preview before transmuting.

![Craft guides in the Market window](craft-guides.png)

| Goal | Recipe | Inputs and outcome |
| --- | --- | --- |
| Start over | Restring | Magic idol + any jewel. Replaces all mods. |
| Keep one good line | Family Infusing | One-line magic idol + two Rough jewels of one compatible family. Adds a family mod. |
| Upgrade rarity | Awakening | Magic idol + two Cut or better jewels. Keeps existing idol lines and adds new ones. |
| Improve rolls | Idol Tempering | Magic or rare idol + one T3 or T4 rune. All tiers and values reroll and may drop. |
| Add a donor line | Idol Binding | Insert the keeper first, then a same-size donor. Both must be magic or rare. Transfers the best compatible line with its roll and tier, excluding +1. Consumes the donor and charges per resulting line. |
| Fill space | Idol Filling | Rare idol with room + one T3 or T4 rune + two Cut or better jewels + four Core Embers from the Forge. Adds one random line and keeps existing mods. |

![Family Infusing showing an incompatible family on a Pebble Idol](../desktop/public/cube-infusing.png)

Recipe source: the game's shipped BrokenOath/Data/Items/cube_recipes.json, including the R85 idol exception for Awakening. The Cube screenshot is from Broken Oath gameplay.

Under **Uniques & Vows**, compare copying a rare modifier, transferring a Core Touched implicit and rerolling unique values. For sockets, open **Equipment → Target crafting**. Under **Runes & jewels**, choose whether to preserve a jewel family or convert spare runes into a random jewel.

Select the item and ingredients in the Practice Cube, configure its starting affixes, and simulate a result. For a Vow, choose the unique and a same-slot donor, then set the donor tiers and rolls. The unique must be able to roll the transferred line and must not already have it. The second Vow costs three red runes and counts at 85%. For random crafts, choose a target and optionally a minimum roll to estimate its frequency over 1,000 model trials. Equal-tier donor ties are reported separately.

![Practice Cube in the crafting library](practice-cube.png)

Open **Idols → Reroll mods → Restring** to simulate ordinary idol affixes. Select the base, level, target modifier and tier. Roll once to inspect the item or run 1,000 trials. The target is a single line ready for Family Infusing.

![Idol roll simulator](idol-simulator.png)

Choose **Whole-chain odds** to estimate the chance per starting Restring, including failures at every stage. Select the first modifier and minimum tier, the family and second modifier, and optionally a third modifier on the final rare. The counters show how many of 10,000 simulated attempts reached each stage. Zero observed successes can occur for a possible but rare outcome.

Family Infusing matches the primary jewel weapon stat and compatible tags, then looks for a compatible opposite-side modifier in up to 200 magic rolls. Ward can give cold resistance. Frost cannot. Expand the family catalogue to inspect every family for the selected base and item level.

Awakening generates a rare, then places the original lines into compatible slots. At item level 25 and above the target is four total lines (45%), five (40%) or six (15%), before pool limits. Below 25 the early-level cap applies. Rolls use the ordinary affix and tier tables. Special drop bonuses and the game's exact random sequence are outside this model.

Verified against the shipped Windows game executable (SHA-256 `92f192ff311f7bfe5beb4dc3ffeb23ecb4c3f7e9bdeecb471879c129e58c91e7`). Family matching starts at RVA `55256a0`, Family Infusing at `554da4e`, Awakening at `554dd2f`, line preservation at `55201f0` and magic/rare line counts at `624f84f`.

Open **Currencies** to find uses for each market currency. Follow a recipe into **Forge** for the material cost, Forge Potential and unlock condition. Search **T1 T0** for the Rivenstone upgrade.

![Rivenstone Forge recipe](forge-recipe.png)

In **Market → Currencies**, hover over a currency name or focus it with the keyboard. Select a recipe in the popup to open its guide directly.

Use **Database** to search the 54 Cube recipes, 67 Forge recipes and 20 currencies. Underlined names open their reference entry. Pick a starting base, enter its item level, affixes, tiers and Forge Potential, then apply a recipe. Change the recipe in the workbench to keep crafting the resulting item. Undo restores the previous item and costs. The 500-trial estimate measures the next operation from the current item. Material totals cover displayed ingredients. Generic Forge gold fees and unverified outcome weights are outside the estimate. Use **Database entry** to check ingredients and unlock requirements.

![Forge simulator in the packaged overlay](forge-simulator.png)
