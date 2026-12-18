import java.util.*;

class LruCache {
    private final int capacity;
    // Least recently used first: access order, so get and put move a key to the end.
    private final LinkedHashMap<Integer, Integer> entries = new LinkedHashMap<>(16, 0.75f, true);

    public LruCache(int capacity) {
        this.capacity = capacity;
    }

    public int get(int key) {
        Integer value = entries.get(key);
        return value == null ? -1 : value;
    }

    public void put(int key, int value) {
        if (!entries.containsKey(key) && entries.size() == capacity) entries.remove(entries.keySet().iterator().next());
        entries.put(key, value);
    }
}
