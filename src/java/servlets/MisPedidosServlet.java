package servlets;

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
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@WebServlet(name = "MisPedidosServlet", urlPatterns = {"/api/mis-pedidos"})
public class MisPedidosServlet extends HttpServlet {

    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("id_cliente");
        if (!(value instanceof Number) || ((Number) value).intValue() <= 0) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Inicia sesión para consultar tus pedidos."));
            return;
        }
        int clientId = ((Number) value).intValue();

        String sql = "SELECT p.id_pedido, p.fecha_pedido, p.total, "
                + "EXISTS (SELECT 1 FROM pago pg WHERE pg.id_pedido = p.id_pedido) AS pago_confirmado, "
                + "dp.id_producto, "
                + "pr.nombre AS producto, pr.imagen, dp.precio "
                + "FROM pedido p LEFT JOIN detalle_pedido dp ON dp.id_pedido = p.id_pedido "
                + "LEFT JOIN producto pr ON pr.id_producto = dp.id_producto "
                + "WHERE p.id_cliente = ? ORDER BY p.fecha_pedido DESC, p.id_pedido DESC";
        Connection connection;
        try {
            connection = conexion.conectar();
        } catch (SQLException error) {
            System.err.println("Error al obtener la conexión del pool: " + error.getMessage());
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No fue posible consultar la base de datos."));
            return;
        }

        Map<Integer, Map<String, Object>> orders = new LinkedHashMap<>();
        try (connection; PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setInt(1, clientId);
            try (ResultSet result = statement.executeQuery()) {
                while (result.next()) {
                    int orderId = result.getInt("id_pedido");
                    Map<String, Object> order = orders.computeIfAbsent(orderId, id -> {
                        try {
                            Timestamp created = result.getTimestamp("fecha_pedido");
                            Map<String, Object> valueMap = new LinkedHashMap<>();
                            valueMap.put("id_pedido", id);
                            valueMap.put("fecha_pedido", created == null ? null : created.toLocalDateTime().toString());
                            valueMap.put("total", result.getBigDecimal("total"));
                            valueMap.put("pagoConfirmado", result.getBoolean("pago_confirmado"));
                            valueMap.put("productos", new ArrayList<Map<String, Object>>());
                            return valueMap;
                        } catch (SQLException error) {
                            throw new IllegalStateException(error);
                        }
                    });
                    int productId = result.getInt("id_producto");
                    if (!result.wasNull()) {
                        @SuppressWarnings("unchecked")
                        List<Map<String, Object>> products = (List<Map<String, Object>>) order.get("productos");
                        Map<String, Object> product = new LinkedHashMap<>();
                        product.put("id_producto", productId);
                        product.put("nombre", result.getString("producto"));
                        product.put("imagen", result.getString("imagen"));
                        product.put("precio", result.getBigDecimal("precio"));
                        products.add(product);
                    }
                }
            }
            mapper.writeValue(response.getWriter(), orders.values());
        } catch (SQLException | IllegalStateException error) {
            System.err.println("Error al consultar pedidos del cliente: " + error.getMessage());
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudieron consultar tus pedidos."));
        }
    }
}
