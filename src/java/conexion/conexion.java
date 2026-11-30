package conexion;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;

public class conexion {

    private static final HikariDataSource DATA_SOURCE = crearDataSource();

    private static HikariDataSource crearDataSource() {

        HikariConfig config = new HikariConfig();

        // Aquí SOLO van los nombres de las variables, NO los datos reales
        String url = System.getenv("DB_URL");
        String usuario = System.getenv("DB_USER");
        String password = System.getenv("DB_PASSWORD");

        if (url == null || usuario == null || password == null) {
            throw new IllegalStateException(
                "Faltan las variables de entorno DB_URL, DB_USER o DB_PASSWORD"
            );
        }

        config.setJdbcUrl(url);
        config.setUsername(usuario);
        config.setPassword(password);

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

    public static void main(String[] args) {
        try (Connection conn = conectar()) {
            if (conn != null) {
                System.out.println("¡Prueba superada! Conectado a Render.");
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}