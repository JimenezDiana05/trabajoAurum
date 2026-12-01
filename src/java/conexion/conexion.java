package conexion;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.sql.Connection;
import java.sql.SQLException;

public class conexion {

    private static final System.Logger LOGGER = System.getLogger(conexion.class.getName());
    private static volatile HikariDataSource dataSource;

    private static HikariDataSource crearDataSource() {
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

        return crearDataSource(url, usuario, password, "org.postgresql.Driver");
    }

    static HikariDataSource crearDataSource(
            String url, String usuario, String password, String driverClassName) {
        if (url == null || url.isBlank()
                || usuario == null || usuario.isBlank()
                || password == null || password.isBlank()
                || driverClassName == null || driverClassName.isBlank()) {
            throw new IllegalArgumentException(
                    "La URL, el usuario, la contraseña y el driver son obligatorios."
            );
        }

        HikariConfig config = new HikariConfig();
        config.setJdbcUrl(url);
        config.setUsername(usuario);
        config.setPassword(password);
        config.setDriverClassName(driverClassName);

        config.setMaximumPoolSize(10);
        config.setMinimumIdle(2);
        config.setConnectionTimeout(30000);
        config.setPoolName("AurumPool");

        return new HikariDataSource(config);
    }

    private static HikariDataSource obtenerDataSource() {
        HikariDataSource pool = dataSource;
        if (pool == null || pool.isClosed()) {
            synchronized (conexion.class) {
                pool = dataSource;
                if (pool == null || pool.isClosed()) {
                    pool = crearDataSource();
                    dataSource = pool;
                }
            }
        }
        return pool;
    }

    public static Connection conectar() throws SQLException {
        try {
            return obtenerDataSource().getConnection();
        } catch (SQLException e) {
            LOGGER.log(System.Logger.Level.ERROR, "No fue posible obtener una conexión del pool PostgreSQL.", e);
            throw e;
        }
    }

    public static synchronized void cerrarPool() {
        if (dataSource != null) {
            dataSource.close();
            dataSource = null;
        }
    }

    public static void main(String[] args) throws SQLException {
        try (Connection conn = conectar()) {
            System.out.println("Conexión de prueba exitosa mediante HikariCP.");
        } finally {
            cerrarPool();
        }
    }
}