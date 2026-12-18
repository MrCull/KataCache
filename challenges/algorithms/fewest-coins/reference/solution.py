def fewest_coins(coins: list[int], amount: int) -> int:
    never = amount + 1
    fewest = [0] + [never] * amount
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a and fewest[a - c] + 1 < fewest[a]:
                fewest[a] = fewest[a - c] + 1
    return -1 if fewest[amount] == never else fewest[amount]
