package servlets;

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
import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@WebServlet(name = "CheckoutServlet", urlPatterns = {"/api/checkout"})
public class CheckoutServlet extends HttpServlet {

    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        request.setCharacterEncoding("UTF-8");
        HttpSession session = request.getSession(false);
        Object sessionValue = session == null ? null : session.getAttribute("id_cliente");
        if (!(sessionValue instanceof Number) || ((Number) sessionValue).intValue() <= 0) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Inicia sesión para confirmar tu pedido."));
            return;
        }
        int clientId = ((Number) sessionValue).intValue();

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
        JsonNode address = data.path("direccion");
        JsonNode lines = data.path("items");
        Map<Integer, Integer> quantities = new LinkedHashMap<>();
        if (!lines.isArray() || lines.isEmpty() || lines.size() > 50) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Agrega al menos un producto al carrito."));
            return;
        }
        for (JsonNode line : lines) {
            int productId = line.path("id_producto").asInt(-1);
            int quantity = line.path("cantidad").asInt(-1);
            if (productId <= 0 || quantity <= 0 || quantity > 20) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "El carrito contiene un producto o cantidad inválidos."));
                return;
            }
            quantities.merge(productId, quantity, Integer::sum);
        }
        String addressError = validarDireccion(address);
        if (addressError != null) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(), Map.of("mensaje", addressError));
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
                int addressId = insertAddress(connection, clientId, address);
                Map<Integer, BigDecimal> prices = new LinkedHashMap<>();
                BigDecimal total = BigDecimal.ZERO;
                for (Map.Entry<Integer, Integer> line : quantities.entrySet()) {
                    BigDecimal price = lockPriceAndCheckStock(connection, line.getKey(), line.getValue());
                    prices.put(line.getKey(), price);
                    total = total.add(price.multiply(BigDecimal.valueOf(line.getValue())));
                }
                int orderId = insertOrder(connection, clientId, addressId, total);
                insertarEnvioInicial(connection, orderId, addressId);
                for (Map.Entry<Integer, Integer> line : quantities.entrySet()) {
                    updateStock(connection, line.getKey(), line.getValue());
                    insertDetails(connection, orderId, line.getKey(), line.getValue(),
                            prices.get(line.getKey()));
                }
                connection.commit();
                response.setStatus(HttpServletResponse.SC_CREATED);
                mapper.writeValue(response.getWriter(),
                        Map.of("id_pedido", orderId, "total", total,
                                "mensaje", "Pedido registrado; el pago queda pendiente."));
            } catch (OutOfStockException error) {
                rollback(connection, error);
                response.setStatus(HttpServletResponse.SC_CONFLICT);
                mapper.writeValue(response.getWriter(), Map.of("mensaje", error.getMessage()));
            } catch (SQLException error) {
                rollback(connection, error);
                System.err.println("Error al registrar pedido: " + error.getMessage());
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo registrar el pedido."));
            }
        } catch (SQLException closeError) {
            System.err.println("Error al cerrar la conexión del pedido: " + closeError.getMessage());
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo registrar el pedido."));
        }
    }

    private int insertAddress(Connection connection, int clientId, JsonNode address)
            throws SQLException {
        String sql = "INSERT INTO direccion (id_cliente, calle, numero, colonia, cp, ciudad, estado, referencias) "
                + "VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setInt(1, clientId);
            statement.setString(2, value(address, "calle"));
            statement.setString(3, value(address, "numero"));
            statement.setString(4, value(address, "colonia"));
            statement.setString(5, value(address, "cp"));
            statement.setString(6, value(address, "ciudad"));
            statement.setString(7, value(address, "estado"));
            statement.setString(8, value(address, "referencias"));
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("No se recibió el ID de la dirección.");
                return keys.getInt(1);
            }
        }
    }

    private BigDecimal lockPriceAndCheckStock(Connection connection, int productId, int quantity)
            throws SQLException, OutOfStockException {
        try (PreparedStatement statement = connection.prepareStatement(
                "SELECT precio, stock FROM producto WHERE id_producto = ? AND activo = TRUE FOR UPDATE")) {
            statement.setInt(1, productId);
            try (ResultSet result = statement.executeQuery()) {
                if (!result.next() || result.getInt("stock") < quantity) {
                    throw new OutOfStockException("Un producto ya no tiene existencias suficientes.");
                }
                return result.getBigDecimal("precio");
            }
        }
    }

    private int insertOrder(Connection connection, int clientId, int addressId, BigDecimal total)
            throws SQLException {
        String sql = "INSERT INTO pedido (id_cliente, id_direccion, fecha_pedido, total) VALUES (?, ?, ?, ?)";
        try (PreparedStatement statement = connection.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            statement.setInt(1, clientId);
            statement.setInt(2, addressId);
            statement.setTimestamp(3, Timestamp.valueOf(LocalDateTime.now()));
            statement.setBigDecimal(4, total);
            statement.executeUpdate();
            try (ResultSet keys = statement.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("No se recibió el ID del pedido.");
                return keys.getInt(1);
            }
        }
    }

    static void insertarEnvioInicial(Connection connection, int orderId, int addressId)
            throws SQLException {
        String sql = "INSERT INTO envio "
                + "(id_pedido, id_direccion, fecha_envio, empresa, num_pedido, fecha_entrega) "
                + "VALUES (?, ?, NULL, ?, ?, NULL)";
        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, orderId);
            statement.setInt(2, addressId);
            statement.setString(3, "Aurum Express");
            statement.setString(4, "AURUM-" + orderId);
            statement.executeUpdate();
        }
    }

    private void updateStock(Connection connection, int productId, int quantity) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "UPDATE producto SET stock = stock - ? WHERE id_producto = ? AND stock >= ?")) {
            statement.setInt(1, quantity);
            statement.setInt(2, productId);
            statement.setInt(3, quantity);
            if (statement.executeUpdate() != 1) {
                throw new SQLException("No se pudo actualizar el inventario.");
            }
        }
    }

    private void insertDetails(Connection connection, int orderId, int productId, int quantity,
            BigDecimal unitPrice) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(
                "INSERT INTO detalle_pedido (id_pedido, id_producto, precio) VALUES (?, ?, ?)")) {
            for (int unit = 0; unit < quantity; unit++) {
                statement.setInt(1, orderId);
                statement.setInt(2, productId);
                statement.setBigDecimal(3, unitPrice);
                statement.addBatch();
            }
            statement.executeBatch();
        }
    }

    String validarDireccion(JsonNode address) {
        String calle = value(address, "calle");
        if (calle.length() < 2 || !calle.matches("[\\p{L}\\p{N} .,'#/-]+")) {
            return "La calle debe tener al menos dos caracteres y solo puede contener letras, números y signos comunes.";
        }
        String numero = value(address, "numero");
        if (numero.length() > 20 || !numero.isEmpty() && !numero.matches("[\\p{L}\\p{N} .#/-]+")) {
            return "El número solo puede contener letras, números, espacios, puntos, # y guiones (máximo 20 caracteres).";
        }
        String colonia = value(address, "colonia");
        if (colonia.length() < 2 || !colonia.matches("[\\p{L}\\p{N} .'-]+")) {
            return "La colonia solo puede contener letras, números, espacios, puntos y guiones.";
        }
        if (!value(address, "cp").matches("[0-9]{5}")) {
            return "El código postal debe contener cinco números.";
        }
        String ciudad = value(address, "ciudad");
        if (ciudad.length() < 2 || !ciudad.matches("[\\p{L} .'-]+")) {
            return "La ciudad solo puede contener letras, espacios, puntos y guiones.";
        }
        String estado = value(address, "estado");
        if (estado.length() < 2 || !estado.matches("[\\p{L} .'-]+")) {
            return "El estado solo puede contener letras, espacios y guiones.";
        }
        String referencias = value(address, "referencias");
        if (referencias.length() > 250 || !referencias.matches("[\\p{L}\\p{N} ,.;:#/-]*")) {
            return "Las referencias permiten letras, números y signos comunes (máximo 250 caracteres).";
        }
        return null;
    }

    private String value(JsonNode object, String field) {
        return object.hasNonNull(field) ? object.get(field).asText().trim() : "";
    }

    private void rollback(Connection connection, Exception cause) {
        try {
            connection.rollback();
        } catch (SQLException rollbackError) {
            cause.addSuppressed(rollbackError);
        }
    }

    private static final class OutOfStockException extends Exception {
        private OutOfStockException(String message) {
            super(message);
        }
    }
}
