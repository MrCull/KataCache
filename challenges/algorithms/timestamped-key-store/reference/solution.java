import java.util.*;

class TimestampedStore {
    private static class Entry {
        final int time;
        final String value;

        Entry(int time, String value) {
            this.time = time;
            this.value = value;
        }
    }

    private final Map<String, List<Entry>> history = new HashMap<>();

    public void set(String key, String value, int time) {
        history.computeIfAbsent(key, k -> new ArrayList<>()).add(new Entry(time, value));
    }

    public String get(String key, int time) {
        List<Entry> entries = history.get(key);
        if (entries == null) return "";

        // Find the first entry later than time. The one before it is the answer.
        int low = 0, high = entries.size();
        while (low < high) {
            int mid = (low + high) / 2;
            if (entries.get(mid).time <= time) low = mid + 1;
            else high = mid;
        }
        return low == 0 ? "" : entries.get(low - 1).value;
    }
}
