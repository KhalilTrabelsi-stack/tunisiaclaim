package tn.tunisiaclaim;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.context.ApplicationContextInitializer;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import tn.tunisiaclaim.config.DatabaseUrlNormalizer;

@SpringBootApplication
@EnableJpaAuditing
@EnableAsync
@ConfigurationPropertiesScan
public class TunisiaClaimApplication {

    /** Convertit DB_URL/DATABASE_URL au format URI (Supabase) en JDBC avant le démarrage. */
    @Bean
    public static ApplicationContextInitializer<ConfigurableApplicationContext> databaseUrlNormalizer() {
        return new DatabaseUrlNormalizer();
    }

    public static void main(String[] args) {
        SpringApplication.run(TunisiaClaimApplication.class, args);
    }
}
