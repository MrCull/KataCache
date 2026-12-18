import java.util.*;

class WildcardDictionary {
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

    public boolean matches(String pattern) {
        return search(root, pattern, 0);
    }

    private boolean search(Node node, String pattern, int i) {
        if (i == pattern.length()) return node.word;
        char letter = pattern.charAt(i);
        if (letter != '.') {
            Node child = node.children.get(letter);
            return child != null && search(child, pattern, i + 1);
        }
        for (Node child : node.children.values()) {
            if (search(child, pattern, i + 1)) return true;
        }
        return false;
    }
}
