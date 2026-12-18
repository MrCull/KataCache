from bisect import bisect_right

class TimestampedStore:
    def __init__(self):
        self.history = {}

    def set(self, key: str, value: str, time: int) -> None:
        self.history.setdefault(key, []).append((time, value))

    def get(self, key: str, time: int) -> str:
        rows = self.history.get(key, [])
        i = bisect_right(rows, time, key=lambda row: row[0])
        return rows[i - 1][1] if i else ''
