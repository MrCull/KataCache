import java.util.*;

class PrefixDictionary {
    private static class Node {
        final Map<Character, Node> children = new HashMap<>();
        boolean word;
    }

    private final Node root = new Node();

    public void add(String word) {
        Node node = root;
        for (char c : word.toCharArray()) node = node.children.computeIfAbsent(c, key -> new Node());
        node.word = true;
    }

    public boolean contains(String word) {
        Node node = find(word);
        return node != null && node.word;
    }

    public boolean hasPrefix(String prefix) {
        Node node = find(prefix);
        // The empty prefix only counts once a word has been added.
        return node != null && (node.word || !node.children.isEmpty());
    }

    private Node find(String text) {
        Node node = root;
        for (char c : text.toCharArray()) {
            node = node.children.get(c);
            if (node == null) return null;
        }
        return node;
    }
}
