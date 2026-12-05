package com.campusbridge;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.mongo.MongoAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

@SpringBootApplication(exclude = {UserDetailsServiceAutoConfiguration.class, MongoAutoConfiguration.class})
public class CampusBridgeApplication {

    public static void main(String[] args) {
        var context = SpringApplication.run(CampusBridgeApplication.class, args);
        if (context.getEnvironment().matchesProfiles("cloud-seed")) {
            System.exit(SpringApplication.exit(context));
        }
    }
}
