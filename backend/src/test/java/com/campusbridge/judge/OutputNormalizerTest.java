package com.campusbridge.judge;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class OutputNormalizerTest {

    @Test
    void ignoresLineEndingStyleTrailingSpacesAndTrailingBlankLines() {
        assertThat(OutputNormalizer.matches("1 2\n3\n", "1 2  \r\n3\r\n\r\n")).isTrue();
        assertThat(OutputNormalizer.matches("a\nb", "a\rb")).isTrue();
        assertThat(OutputNormalizer.matches("", null)).isTrue();
    }

    @Test
    void keepsLeadingWhitespaceInnerBlankLinesAndContent() {
        assertThat(OutputNormalizer.matches("a", " a")).isFalse();
        assertThat(OutputNormalizer.matches("a\nb", "a\n\nb")).isFalse();
        assertThat(OutputNormalizer.matches("12", "21")).isFalse();
    }

    @Test
    void normalizesToNewlineSeparatedLines() {
        assertThat(OutputNormalizer.normalize("x \t\r\ny\r\n")).isEqualTo("x\ny");
    }
}
