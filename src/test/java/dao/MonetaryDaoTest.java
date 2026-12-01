package dao;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.Statement;
import org.junit.jupiter.api.Test;

class MonetaryDaoTest {

    @Test
    void mapsNumericOrderTotalsWithoutEncryptionConfiguration() throws Exception {
        try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:pedido-total");
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE pedido ("
                    + "id_pedido INT, id_cliente INT, id_direccion INT, "
                    + "fecha_pedido TIMESTAMP, total NUMERIC(12,2))");
            statement.execute("INSERT INTO pedido VALUES "
                    + "(7, 3, 5, TIMESTAMP '2026-12-01 10:00:00', 2499.50)");

            try (ResultSet result = statement.executeQuery("SELECT * FROM pedido")) {
                result.next();
                assertEquals(new BigDecimal("2499.50"), new pedidoDAO().mapear(result).getTotal());
            }
        }
    }

    @Test
    void mapsNumericStringOrderTotalsWithoutEncryptionConfiguration() throws Exception {
        try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:pedido-total-string");
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE pedido ("
                    + "id_pedido INT, id_cliente INT, id_direccion INT, "
                    + "fecha_pedido TIMESTAMP, total VARCHAR(40))");
            statement.execute("INSERT INTO pedido VALUES "
                    + "(8, 3, 5, TIMESTAMP '2026-12-01 10:00:00', '2499.50')");

            try (ResultSet result = statement.executeQuery("SELECT * FROM pedido")) {
                result.next();
                assertEquals(new BigDecimal("2499.50"), new pedidoDAO().mapear(result).getTotal());
            }
        }
    }

    @Test
    void mapsNumericPaymentAmountsWithoutEncryptionConfiguration() throws Exception {
        try (Connection connection = DriverManager.getConnection("jdbc:h2:mem:pago-monto");
                Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE pago ("
                    + "id_pago INT, id_pedido INT, fecha_pago TIMESTAMP, "
                    + "monto NUMERIC(12,2), tipo VARCHAR(30))");
            statement.execute("INSERT INTO pago VALUES "
                    + "(2, 7, TIMESTAMP '2026-12-01 10:05:00', 2499.50, 'Tarjeta')");

            try (ResultSet result = statement.executeQuery("SELECT * FROM pago")) {
                result.next();
                assertEquals(new BigDecimal("2499.50"), new pagoDAO().mapear(result).getMonto());
            }
        }
    }
}
