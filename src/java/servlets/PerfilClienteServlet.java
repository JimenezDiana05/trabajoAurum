package servlets;

import com.fasterxml.jackson.databind.ObjectMapper;
import dao.clienteDAO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.util.Map;
import modelo.cliente;

@WebServlet(name = "PerfilClienteServlet", urlPatterns = {"/api/perfil"})
public class PerfilClienteServlet extends HttpServlet {

    private final clienteDAO dao = new clienteDAO();
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        Integer clientId = clientId(request, response);
        if (clientId == null) return;

        cliente client = dao.buscarPorId(clientId);
        if (client == null) {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            mapper.writeValue(response.getWriter(), Map.of("mensaje", "No se encontró el perfil."));
            return;
        }
        mapper.writeValue(response.getWriter(), client);
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        request.setCharacterEncoding("UTF-8");
        Integer clientId = clientId(request, response);
        if (clientId == null) return;

        cliente client = mapper.readValue(request.getInputStream(), cliente.class);
        if (client.getNombre() == null || client.getNombre().isBlank()
                || client.getApellido_paterno() == null || client.getApellido_paterno().isBlank()
                || client.getCorreo() == null || client.getCorreo().isBlank()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Nombre, apellido y correo son obligatorios."));
            return;
        }

        client.setId_cliente(clientId);
        if (!dao.actualizar(client)) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo guardar el perfil."));
            return;
        }
        mapper.writeValue(response.getWriter(), client);
    }

    private Integer clientId(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("id_cliente");
        if (!(value instanceof Number) || ((Number) value).intValue() <= 0) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Inicia sesión para continuar."));
            return null;
        }
        return ((Number) value).intValue();
    }
}
