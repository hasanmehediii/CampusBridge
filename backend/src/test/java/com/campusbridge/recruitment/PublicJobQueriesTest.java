package com.campusbridge.recruitment;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PublicJobQueriesTest {

    @Test
    void escapesLikeWildcardsSoSearchTextIsLiteral() {
        assertThat(PublicJobQueries.escapeLike("100%")).isEqualTo("100\\%");
        assertThat(PublicJobQueries.escapeLike("a_b")).isEqualTo("a\\_b");
        assertThat(PublicJobQueries.escapeLike("c:\\path")).isEqualTo("c:\\\\path");
        assertThat(PublicJobQueries.escapeLike("Backend \u09A2\u09BE\u0995\u09BE")).isEqualTo("Backend \u09A2\u09BE\u0995\u09BE");
    }
}
