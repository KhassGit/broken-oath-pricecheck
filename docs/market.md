# Market and currencies

[Project overview](../README.md)

Open **Market** from the title bar. Browse by category, search by name and compare the median asking price with the lowest offer. The count beneath the minimum includes listings within 10% of that price. Gloomsilver and Rivenstone appear side by side at 60:1. Low-confidence prices are visible by default.

![Market categories and prices](market.png)

Hover an item for a sample listing, then move onto the tooltip to scroll. Click the item to browse all matching listings in the current snapshot. Each listing has its own price, seller, stack size and item level. Hover a listing to inspect its exact rolls and affix tiers. A daily median series supports 7- and 30-day trends as observations accumulate. [Shared market history](https://github.com/KhassGit/broken-oath-pricecheck/tree/market-history)

![A unique item preview](market-item.png)

![Individual listings and rolled modifiers](market-lots.png)

## Find uniques by effect

Choose **Market → Uniques** and enter `Cold` in **Modifier text**. The filter checks unique effects and base implicits independently of the item name. Hover a result to see the matching words highlighted. Open the item to compare individual listings and their rolls.

![Cold highlighted in a matching unique modifier](market-modifiers.png)

## Currency exchange

**Market → Currencies** shows the best buy and sell offers in Gloomsilver, with listing and seller counts. The basket estimate compares stackable goods priced in both currencies by at least three sellers on each side. It takes the median per seller, then the median across sellers and finally across goods. These are asking prices. Ctrl+D prices and listing order use **1 Rivenstone = 60 Gloomsilver**. The statistical market estimate appears alongside the fixed conversion. The currency table shows how many listings ask for each currency and can reveal currencies without quotes. A two-sided spread needs two sellers on each side and a spread no wider than 2×. Otherwise the app uses at least three comparable goods, then the median of at least three sellers on one side. Unrated currencies retain their native prices. Historical aggregates and ladder valuation totals still use their original 60:1 convention.

![Currency exchange offers and basket estimates](currencies.png)
