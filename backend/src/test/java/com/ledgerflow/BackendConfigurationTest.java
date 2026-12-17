package com.ledgerflow;

import java.io.IOException;

import org.junit.jupiter.api.Test;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.io.ClassPathResource;

import static org.assertj.core.api.Assertions.assertThat;

class BackendConfigurationTest {

	@Test
	void defaultsRequireExternalCredentialsAndFlywayManagedSchema() throws IOException {
		var config = new YamlPropertySourceLoader().load("defaults", new ClassPathResource("application.yaml")).getFirst();

		assertThat(config.getProperty("spring.datasource.password")).isEqualTo("${POSTGRES_PASSWORD}");
		assertThat(config.getProperty("spring.flyway.enabled")).isEqualTo(true);
		assertThat(config.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("validate");
	}

}
