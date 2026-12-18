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
        List<Node> nodes = new ArrayList<>();
        nodes.add(root);
        for (char c : pattern.toCharArray()) {
            List<Node> next = new ArrayList<>();
            for (Node node : nodes) {
                if (c == '.') next.addAll(node.children.values());
                else if (node.children.containsKey(c)) next.add(node.children.get(c));
            }
            nodes = next;
        }
        for (Node node : nodes) if (node.word) return true;
        return false;
    }
}
