from bisect import bisect_right


class TimestampedStore:
    def __init__(self):
        # Times only increase, so each key's times stay sorted.
        self.times = {}
        self.values = {}

    def set(self, key: str, value: str, time: int) -> None:
        self.times.setdefault(key, []).append(time)
        self.values.setdefault(key, []).append(value)

    def get(self, key: str, time: int) -> str:
        # The first entry later than `time`; the one before it is the answer.
        later = bisect_right(self.times.get(key, []), time)
        return self.values[key][later - 1] if later else ""
