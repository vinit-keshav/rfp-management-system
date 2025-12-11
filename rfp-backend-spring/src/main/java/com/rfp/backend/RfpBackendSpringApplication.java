package com.rfp.backend;

import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class RfpBackendSpringApplication {
  public static void main(String[] args) {
    // Load .env locally into System properties (won't override real env vars)
    Dotenv dotenv = Dotenv.configure().ignoreIfMissing().load();
    dotenv.entries().forEach(e -> {
      if (System.getenv(e.getKey()) == null && System.getProperty(e.getKey()) == null) {
        System.setProperty(e.getKey(), e.getValue());
      }
    });

    SpringApplication.run(RfpBackendSpringApplication.class, args);
  }
}
