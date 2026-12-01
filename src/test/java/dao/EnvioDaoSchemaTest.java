package dao;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import org.junit.jupiter.api.Test;

class EnvioDaoSchemaTest {

    @Test
    void derivesShipmentStateWhenLegacyTableHasNoStateColumn() throws Exception {
        try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:envio-legacy");
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE envio ("
                    + "id_envio INT, id_pedido INT, id_direccion INT, "
                    + "fecha_envio TIMESTAMP, empresa VARCHAR(100), "
                    + "num_pedido VARCHAR(100), fecha_entrega TIMESTAMP)");
            statement.execute("INSERT INTO envio VALUES "
                    + "(1, 21, 9, TIMESTAMP '2026-12-01 10:00:00', NULL, NULL, NULL)");

            try (ResultSet result = statement.executeQuery("SELECT * FROM envio")) {
                result.next();
                assertEquals("EN_TRANSITO", new envioDAO().mapear(result).getEstado());
            }
        }
    }

    @Test
    void usesPersistedStateWhenMigrationHasBeenApplied() throws Exception {
        try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:envio-with-state");
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE envio ("
                    + "id_envio INT, id_pedido INT, id_direccion INT, "
                    + "fecha_envio TIMESTAMP, empresa VARCHAR(100), "
                    + "num_pedido VARCHAR(100), fecha_entrega TIMESTAMP, estado VARCHAR(20))");
            statement.execute("INSERT INTO envio VALUES "
                    + "(1, 21, 9, TIMESTAMP '2026-12-01 10:00:00', NULL, NULL, NULL, 'EN_REPARTO')");

            try (ResultSet result = statement.executeQuery("SELECT * FROM envio")) {
                result.next();
                assertEquals("EN_REPARTO", new envioDAO().mapear(result).getEstado());
            }
        }
    }
}
