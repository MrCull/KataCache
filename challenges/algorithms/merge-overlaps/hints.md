1. Ranges that should merge can be far apart in the input. What order would put them next to each other?
2. Sort by `start`. Then a range can only merge with the last range you've built so far.
3. Walk the sorted ranges. If one starts at or before the end of the last merged range, extend that end to the larger of the two ends; otherwise start a new merged range.
