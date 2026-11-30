# Market and currencies

[Project overview](../README.md)

Open **Market** from the title bar. Browse by category, search by name and compare the median asking price with the lowest offer. The count beneath the minimum includes listings within 10% of that price. Gloomsilver and Rivenstone appear side by side at the current quoted rate. Low-confidence prices are visible by default.

![Market categories and prices](market.png)

Hover an item for a sample listing, then move onto the tooltip to scroll. Click the item to see its art and median and minimum asking-price chart above the listings. The chart spans the available observations in the selected period. Hover to see both asking prices and the listing count at that observation. A single dot represents one snapshot. Each listing has its own price, seller, stack size and item level. Hover a listing to inspect its exact rolls and affix tiers. Market opens on **24 h**. Move across a trend graph to inspect the nearest snapshot’s UTC time and median asking price. The collector runs hourly and keeps one snapshot per API hour. The overlay loads the last 48 hours in hourly detail and older daily observations for longer periods. Change compares the current median asking price with the earliest comparable snapshot median in the selected period. A dash means fewer than two comparable observations, while 0% means the medians are equal. [Shared market history](https://github.com/KhassGit/broken-oath-pricecheck/tree/market-history)

Hover a unique to see its known drop sources. A global drop can have a favoured zone. The multiplier applies to its selection weight within a unique roll. Special sources appear by name. An unconfirmed source means the game tables did not identify a location.

![A unique item preview](market-item.png)

![Individual listings and rolled modifiers](market-lots.png)

## Find uniques by effect

Choose **Market → Uniques** and enter `Cold` in **Modifier text**. The filter checks unique effects and base implicits independently of the item name. Hover a result to see the matching words highlighted. Open the item to compare individual listings and their rolls.

![Cold highlighted in a matching unique modifier](market-modifiers.png)

## Currency exchange

**Market → Currencies** shows the best buy and sell offers in Gloomsilver, with listing and seller counts. Conversions use the lowest direct Gloomsilver ask, or the highest reverse bid when no ask is available. With no direct quote the native amount stays visible. The 24-hour currency chart tracks the quoted market estimate in Gloomsilver per unit. It starts with the first recorded exchange quote.

![Direct currency exchange offers](currencies.png)

Hover a unique to see its item art, rolls, rarity flags and relative drop weight. Known Guardian and chase sources include their recorded requirements. A weight is relative within a loot pool. The card uses the available window height and scrolls for longer items.

**Gold per unit** shows the lowest direct gold asking price per unit in the snapshot. A dash means no direct gold listing was observed.

Personal stats and the HUD value positive pouch receipts in Rivenstones using the latest available Market quotes. The hourly figure divides priced receipts by elapsed game-log time within the selected sessions. The curve accumulates receipts in one-minute buckets and is repriced at the same rates as the total. Unquoted currencies are listed separately. Older sessions keep their balances; their timeline is reconstructed when the original game log is still available.

**HUD** in the top bar controls the persistent, click-through in-game panel. Ctrl+Shift+H toggles it without opening Market or taking keyboard focus. Change the binding in Settings. The HUD uses confirmed currency pickups in Rift maps. Its hourly rate uses time spent in those maps. The wallet view includes all recorded credits, including sales. Income from sources that only produce a wallet change cannot be attributed to map loot. [HUD settings](hud-settings.png).
