import java.util.*;

class TimestampedStore {
    // For each key, the time of each value, in the order they were set.
    private final Map<String, TreeMap<Integer, String>> history = new HashMap<>();

    public void set(String key, String value, int time) {
        history.computeIfAbsent(key, k -> new TreeMap<>()).put(time, value);
    }

    public String get(String key, int time) {
        TreeMap<Integer, String> values = history.get(key);
        Integer at = values == null ? null : values.floorKey(time);
        return at == null ? "" : values.get(at);
    }
}
