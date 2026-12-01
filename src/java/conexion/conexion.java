package conexion;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;

public class conexion {

    private static final System.Logger LOGGER = System.getLogger(conexion.class.getName());
    private static final HikariDataSource DATA_SOURCE = crearDataSource();

    private static HikariDataSource crearDataSource() {

        HikariConfig config = new HikariConfig();

        // Aquí SOLO van los nombres de las variables, NO los datos reales
        String url = System.getenv("DB_URL");
        String usuario = System.getenv("DB_USER");
        String password = System.getenv("DB_PASSWORD");

        if (url == null || url.isBlank()
                || usuario == null || usuario.isBlank()
                || password == null || password.isBlank()) {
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
            return DATA_SOURCE.getConnection();
        } catch (SQLException e) {
            LOGGER.log(System.Logger.Level.ERROR, "No fue posible obtener una conexión del pool PostgreSQL.", e);
            return null;
        }
    }

    public static void cerrarPool() {
        if (!DATA_SOURCE.isClosed()) {
            DATA_SOURCE.close();
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection conn = conectar()) {
            if (conn == null) {
                throw new IllegalStateException("No se pudo obtener una conexión del pool.");
            }
            System.out.println("Conexión de prueba exitosa mediante HikariCP.");
        } finally {
            cerrarPool();
        }
    }
}