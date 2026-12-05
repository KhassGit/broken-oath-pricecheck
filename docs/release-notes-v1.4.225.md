# oath.tools 1.4.225

- Market keeps a saved quote snapshot for the selected league when the live scanner has no usable data. The rows, timestamp and API cap come from the same snapshot. A successfully loaded empty live snapshot is not replaced with older offers.
- An exact catalog match stays visible without a price. It now distinguishes unavailable offer data from no offers found in a complete snapshot or capped sample.
