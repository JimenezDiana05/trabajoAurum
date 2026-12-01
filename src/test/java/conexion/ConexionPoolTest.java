package conexion;

import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.UUID;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ConexionPoolTest {

    @Test
    void obtainsAndReleasesConnectionsThroughHikari() throws Exception {
        String database = "aurum_" + UUID.randomUUID().toString().replace("-", "");

        try (HikariDataSource pool = conexion.crearDataSource(
                "jdbc:h2:mem:" + database + ";DB_CLOSE_DELAY=-1",
                "sa",
                "test",
                "org.h2.Driver"
        )) {
            assertFalse(pool.isClosed());

            try (Connection connection = pool.getConnection();
                    Statement statement = connection.createStatement();
                    ResultSet result = statement.executeQuery("SELECT 1")) {
                assertTrue(connection.isValid(2));
                assertTrue(result.next());
                assertEquals(1, result.getInt(1));
            }

            assertEquals(0, pool.getHikariPoolMXBean().getActiveConnections());
        }
    }

    @Test
    void rejectsMissingPoolConfiguration() {
        assertThrows(IllegalArgumentException.class, () ->
                conexion.crearDataSource("", "sa", "test", "org.h2.Driver")
        );
    }
}
