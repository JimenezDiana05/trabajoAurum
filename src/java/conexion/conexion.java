package conexion;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;

public class conexion {

    private static final HikariDataSource DATA_SOURCE = crearDataSource();

    private static HikariDataSource crearDataSource() {

        HikariConfig config = new HikariConfig();

        config.setJdbcUrl(System.getenv("DB_URL"));
        config.setUsername(System.getenv("jdbc:postgresql://dpg-dc2vs6t9el5s73d0v9r0-a.oregon-postgres.render.com:5432/pwjoyeriaaurum?sslmode=require"));
        config.setPassword(System.getenv("5002arbol.play"));

        config.setDriverClassName("org.postgresql.Driver");
        config.setMaximumPoolSize(10);
        config.setMinimumIdle(2);
        config.setConnectionTimeout(30000);
        config.setPoolName("AurumPool");

        return new HikariDataSource(config);
    }

    public static Connection conectar() {

        try {
            Connection conexion = DATA_SOURCE.getConnection();

            System.out.println("Conexion exitosa mediante HikariCP");

            return conexion;

        } catch (SQLException e) {

            System.out.println("Error al conectar con PostgreSQL");
            System.out.println("DETALLE: " + e.getMessage());

            e.printStackTrace();

            return null;
        }
    }
}