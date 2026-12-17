package com.ledgerflow;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

@Import(TestcontainersConfiguration.class)
@SpringBootTest(properties = "spring.flyway.locations=classpath:db/migration,classpath:db/smoke")
class BackendApplicationIT {

	@Test
	void startupMigratesPostgresAndRepeatMigrationIsANoOp(@Autowired Flyway flyway, @Autowired JdbcTemplate jdbc) {
		assertThat(jdbc.queryForObject("SHOW server_version_num", Integer.class)).isBetween(170000, 179999);
		assertThat(jdbc.queryForObject("SELECT count(*) FROM migration_probe", Long.class)).isEqualTo(1L);
		flyway.validate();
		assertThat(flyway.migrate().migrationsExecuted).isZero();
	}

}
