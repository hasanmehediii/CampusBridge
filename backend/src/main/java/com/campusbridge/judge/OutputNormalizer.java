package com.campusbridge.judge;

/**
 * Deterministic output comparison for coding test cases.
 *
 * <p>Default rule for every problem: line endings become {@code \n}, trailing whitespace is removed
 * from each line, and trailing empty lines are ignored. Leading whitespace and blank lines between
 * content are significant.
 */
public final class OutputNormalizer {

    private OutputNormalizer() {
    }

    public static String normalize(String output) {
        if (output == null) {
            return "";
        }
        String[] lines = output.replace("\r\n", "\n").replace('\r', '\n').split("\n", -1);
        int end = lines.length;
        while (end > 0 && lines[end - 1].isBlank()) {
            end--;
        }
        StringBuilder normalized = new StringBuilder();
        for (int i = 0; i < end; i++) {
            if (i > 0) {
                normalized.append('\n');
            }
            normalized.append(lines[i].stripTrailing());
        }
        return normalized.toString();
    }

    public static boolean matches(String expected, String actual) {
        return normalize(expected).equals(normalize(actual));
    }
}
