package servlets;

import com.fasterxml.jackson.databind.ObjectMapper;
import dao.clienteDAO;
import dao.usuarioDAO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.util.Map;
import modelo.cliente;
import modelo.usuario;

@WebServlet(name = "PerfilAdministradorServlet", urlPatterns = {"/api/admin/perfil"})
public class PerfilAdministradorServlet extends HttpServlet {

    private final clienteDAO clientes = new clienteDAO();
    private final usuarioDAO usuarios = new usuarioDAO();
    private final ObjectMapper mapper = new ObjectMapper();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        usuario administrador = administradorActual(request, response);
        if (administrador == null) return;

        cliente perfil = clientes.buscarPorId(administrador.getId_cliente());
        if (perfil == null) {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se encontró el perfil del administrador."));
            return;
        }
        mapper.writeValue(response.getWriter(), perfil);
    }

    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setContentType("application/json;charset=UTF-8");
        request.setCharacterEncoding("UTF-8");
        usuario administrador = administradorActual(request, response);
        if (administrador == null) return;

        cliente perfil = mapper.readValue(request.getInputStream(), cliente.class);
        if (perfil.getNombre() == null || perfil.getNombre().isBlank()
                || perfil.getApellido_paterno() == null || perfil.getApellido_paterno().isBlank()
                || perfil.getCorreo() == null || perfil.getCorreo().isBlank()) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Nombre, apellido y correo son obligatorios."));
            return;
        }

        perfil.setId_cliente(administrador.getId_cliente());
        if (!clientes.actualizar(perfil)) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo guardar el perfil del administrador."));
            return;
        }
        mapper.writeValue(response.getWriter(), perfil);
    }

    private usuario administradorActual(HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("id_usuario");
        if (!(value instanceof Number) || ((Number) value).intValue() <= 0) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Inicia sesión como administrador para continuar."));
            return null;
        }

        usuario currentUser = usuarios.buscarPorId(((Number) value).intValue());
        if (currentUser == null || currentUser.getId_rol() != 1) {
            response.setStatus(HttpServletResponse.SC_FORBIDDEN);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Esta función está disponible solo para administradores."));
            return null;
        }
        return currentUser;
    }
}
