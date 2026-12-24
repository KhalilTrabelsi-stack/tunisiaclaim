package tn.tunisiaclaim;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.scheduling.annotation.EnableAsync;
import tn.tunisiaclaim.config.DatabaseUrlNormalizer;

@SpringBootApplication
@EnableJpaAuditing
@EnableAsync
@ConfigurationPropertiesScan
public class TunisiaClaimApplication {

    public static void main(String[] args) {
        SpringApplication application = new SpringApplication(TunisiaClaimApplication.class);
        // Avant tout le reste : convertit DB_URL/DATABASE_URL (format URI Supabase) en JDBC.
        application.addInitializers(new DatabaseUrlNormalizer());
        application.run(args);
    }
}
