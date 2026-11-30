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

Each article includes an offline Practice Cube. Select any illustrated slot, choose its ingredient, then check the preview and transmute. For the first Vow on Dreadcrown, search for a modifier on the Runed Circlet donor or fill its empty affixes. Edit each tier and roll to compare eligible lines. Undo restores the inputs. The exercise shows recipe outcomes and material grades. Random modifier rolls are described qualitatively.

![Practice Cube in the crafting library](practice-cube.png)

Open **Idols → Reroll mods → Restring** to simulate ordinary idol affixes. Select the base, level, target modifier and tier. Roll once to inspect the item or run 1,000 trials. The target is a single line ready for Family Infusing.

![Idol roll simulator](idol-simulator.png)

Choose **Whole-chain odds** to estimate the chance per starting Restring, including failures at every stage. Select the first modifier and minimum tier, the family and second modifier, and optionally a third modifier on the final rare. The counters show how many of 10,000 simulated attempts reached each stage. Zero observed successes can occur for a possible but rare outcome.

Family Infusing matches the primary jewel weapon stat and compatible tags, then looks for a compatible opposite-side modifier in up to 200 magic rolls. Ward can give cold resistance. Frost cannot. Expand the family catalogue to inspect every family for the selected base and item level.

Awakening generates a rare, then places the original lines into compatible slots. At item level 25 and above the target is four total lines (45%), five (40%) or six (15%), before pool limits. Below 25 the early-level cap applies. Rolls use the ordinary affix and tier tables. Special drop bonuses and the game's exact random sequence are outside this model.

Verified against the shipped Windows game executable (SHA-256 `92f192ff311f7bfe5beb4dc3ffeb23ecb4c3f7e9bdeecb471879c129e58c91e7`). Family matching starts at RVA `55256a0`, Family Infusing at `554da4e`, Awakening at `554dd2f`, line preservation at `55201f0` and magic/rare line counts at `624f84f`.
