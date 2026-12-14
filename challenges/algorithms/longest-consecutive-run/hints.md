1. Put the numbers in a set, so you can ask "is `x` there?" in constant time.
2. Which numbers can be the start of a run? A number is a start only if the number one below it is missing.
3. For each start, count upwards while the next number is in the set. Every number is counted at most once as part of a run, so the total work is linear.
