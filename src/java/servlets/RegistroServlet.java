package servlets;

import Componentes.Password;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import conexion.conexion;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.regex.Pattern;

@WebServlet(name = "RegistroServlet", urlPatterns = {"/api/registro"})
public class RegistroServlet extends HttpServlet {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern PASSWORD = Pattern.compile(
            "^(?=.*[A-ZÁÉÍÓÚÑ])(?=.*[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]).{8,}$");
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        request.setCharacterEncoding("UTF-8");

        JsonNode data;
        try {
            data = mapper.readTree(request.getInputStream());
        } catch (IOException error) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(), Map.of("mensaje", "El cuerpo de la solicitud no es válido."));
            return;
        }
        if (data == null || !data.isObject()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(), Map.of("mensaje", "El cuerpo de la solicitud no es válido."));
            return;
        }
        String nombre = text(data, "nombre");
        String apellido = text(data, "apellido_paterno");
        String apellidoMaterno = text(data, "apellido_materno");
        String telefono = text(data, "telefono");
        String correo = text(data, "correo").toLowerCase(java.util.Locale.ROOT);
        String contrasena = text(data, "contrasena");

        if (nombre.isBlank() || apellido.isBlank() || telefono.isBlank()
                || !EMAIL.matcher(correo).matches() || !PASSWORD.matcher(contrasena).matches()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Completa los datos obligatorios y usa una contraseña segura."));
            return;
        }

        Connection connection;
        try {
            connection = conexion.conectar();
        } catch (SQLException error) {
            System.err.println("Error al obtener la conexión del pool: " + error.getMessage());
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No fue posible conectar con la base de datos."));
            return;
        }

        try (connection) {
            try {
                connection.setAutoCommit(false);
                int clientId;
                int roleId;

            try (PreparedStatement duplicate = connection.prepareStatement(
                    "SELECT 1 FROM cliente WHERE LOWER(TRIM(correo)) = LOWER(TRIM(?))")) {
                duplicate.setString(1, correo);
                try (ResultSet result = duplicate.executeQuery()) {
                    if (result.next()) {
                        connection.rollback();
                        response.setStatus(HttpServletResponse.SC_CONFLICT);
                        mapper.writeValue(response.getWriter(),
                                Map.of("mensaje", "Ya existe una cuenta con ese correo."));
                        return;
                    }
                }
            }

            try (PreparedStatement role = connection.prepareStatement(
                    "SELECT id_rol FROM rol WHERE LOWER(TRIM(tipo)) = 'cliente'")) {
                try (ResultSet result = role.executeQuery()) {
                    if (!result.next()) {
                        throw new SQLException("No existe el rol Cliente.");
                    }
                    roleId = result.getInt("id_rol");
                }
            }

            try (PreparedStatement insertClient = connection.prepareStatement(
                    "INSERT INTO cliente (nombre, apellido_paterno, apellido_materno, telefono, correo) "
                    + "VALUES (?, ?, ?, ?, ?)", Statement.RETURN_GENERATED_KEYS)) {
                insertClient.setString(1, nombre);
                insertClient.setString(2, apellido);
                insertClient.setString(3, apellidoMaterno);
                insertClient.setString(4, telefono);
                insertClient.setString(5, correo);
                if (insertClient.executeUpdate() != 1) {
                    throw new SQLException("No fue posible crear el cliente.");
                }
                try (ResultSet keys = insertClient.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new SQLException("No se recibió el ID del cliente creado.");
                    }
                    clientId = keys.getInt(1);
                }
            }

            try (PreparedStatement insertUser = connection.prepareStatement(
                    "INSERT INTO usuario (fecha_creacion, contrasena, id_rol, id_cliente, estado) "
                    + "VALUES (?, ?, ?, ?, ?)")) {
                insertUser.setTimestamp(1, Timestamp.valueOf(LocalDateTime.now()));
                insertUser.setString(2, Password.encriptar(contrasena));
                insertUser.setInt(3, roleId);
                insertUser.setInt(4, clientId);
                insertUser.setString(5, "Activo");
                if (insertUser.executeUpdate() != 1) {
                    throw new SQLException("No fue posible crear el usuario.");
                }
            }

                connection.commit();
                HttpSession session = request.getSession(true);
                session.setAttribute("id_cliente", clientId);
                session.setAttribute("id_rol", roleId);
                response.setStatus(HttpServletResponse.SC_CREATED);
                mapper.writeValue(response.getWriter(),
                        Map.of("id_cliente", clientId, "mensaje", "Cuenta creada correctamente."));
            } catch (SQLException | IllegalArgumentException error) {
                try {
                    connection.rollback();
                } catch (SQLException rollbackError) {
                    error.addSuppressed(rollbackError);
                }
                System.err.println("Error al registrar cliente: " + error.getMessage());
                if (error instanceof SQLException
                        && "23505".equals(((SQLException) error).getSQLState())) {
                    response.setStatus(HttpServletResponse.SC_CONFLICT);
                    mapper.writeValue(response.getWriter(),
                            Map.of("mensaje", "Ya existe una cuenta con esos datos."));
                    return;
                }
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo completar el registro."));
            }
        } catch (SQLException closeError) {
            System.err.println("Error al cerrar la conexión de registro: " + closeError.getMessage());
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo completar el registro."));
        }
    }

    private String text(JsonNode data, String field) {
        return data.hasNonNull(field) ? data.get(field).asText().trim() : "";
    }
}
