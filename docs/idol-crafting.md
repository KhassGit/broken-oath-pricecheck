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

Each article includes an offline Practice Cube. Choose example ingredients in order, check the preview, then practice the transmute. Undo restores the inputs. The exercise shows recipe outcomes and material grades. Random modifier rolls are described qualitatively.

![Practice Cube in the crafting library](practice-cube.png)

Open **Idols → Reroll mods → Restring** to simulate ordinary idol affixes. Select the base, level, target modifier and tier. Roll once to inspect the item or run 1,000 trials. Odds are conditional on the selected affix slots.

![Idol roll simulator](idol-simulator.png)

Roll a single line until the target, then continue on the same idol. Family Infusing adds a compatible opposite-side line. Awakening keeps the rolls and upgrades the idol to rare. Inspect conditional odds before crafting, or undo the last craft. Jewel-family matches use a stat/tag model; the number of additional Awakening lines is selectable because its distribution is unknown.
