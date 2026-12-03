package com.campusbridge.common;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/** Enables {@code @Scheduled} jobs, such as the expired-attempt sweep. */
@Configuration
@EnableScheduling
public class SchedulingConfig {
}
