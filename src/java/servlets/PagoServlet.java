
package servlets;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import dao.pagoDAO;
import dao.pedidoDAO;
import modelo.pago;
import modelo.pedido;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.time.LocalDateTime;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

@WebServlet(name = "PagoServlet", urlPatterns = {"/api/pagos"})
public class PagoServlet extends HttpServlet {

    private final pagoDAO dao = new pagoDAO();
    private final pedidoDAO pedidoDao = new pedidoDAO();

    private final ObjectMapper mapper = new ObjectMapper()
            .registerModule(new JavaTimeModule());

    private void configurarRespuesta(HttpServletResponse response) {
        response.setContentType("application/json;charset=UTF-8");
    }

    private int obtenerId(HttpServletRequest request) {
        String id = request.getParameter("id");

        if (id == null || id.isEmpty()) {
            return -1;
        }

        try {
            return Integer.parseInt(id);
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    // Validar las reglas de negocio del pago.
    // idPagoExcluir permite actualizar un pago sin detectarlo como duplicado.
    private String validarPago(pago p, int idPagoExcluir) throws SQLException {

        if (p.getId_pedido() <= 0) {
            return "Debes proporcionar un ID de pedido válido.";
        }

        if (p.getFecha_pago() == null) {
            return "La fecha de pago es obligatoria.";
        }

        if (p.getMonto() == null || p.getMonto().signum() <= 0) {
            return "El monto debe ser mayor que cero.";
        }

        if (p.getTipo() == null || p.getTipo().trim().isEmpty()) {
            return "El tipo de pago es obligatorio.";
        }

        // Comprobar que el pedido exista.
        pedido pedidoEncontrado = pedidoDao.buscarPorId(p.getId_pedido());

        if (pedidoEncontrado == null) {
            return "El pedido indicado no existe.";
        }

        if (pedidoEncontrado.getTotal() == null) {
            return "El pedido no tiene un total válido.";
        }

        // El pago debe cubrir el total completo.
        if (p.getMonto().compareTo(pedidoEncontrado.getTotal()) != 0) {
            return "El monto del pago debe ser igual al total del pedido: "
                    + pedidoEncontrado.getTotal();
        }

        // Comprobar que no exista otro pago para el mismo pedido.
        List<pago> pagos = dao.listar();

        for (pago existente : pagos) {
            if (existente.getId_pedido() == p.getId_pedido()
                    && existente.getId_pago() != idPagoExcluir) {
                return "Este pedido ya tiene un pago registrado.";
            }
        }

        return null;
    }

    // GET: consultar todos los pagos o buscar uno por ID.
    @Override
    protected void doGet(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        configurarRespuesta(response);
        int id = obtenerId(request);

        if (request.getParameter("id") != null) {

            if (id <= 0) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "El ID proporcionado no es válido."));
                return;
            }

            pago p = dao.buscarPorId(id);

            if (p != null) {
                mapper.writeValue(response.getWriter(), p);
            } else {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Pago no encontrado."));
            }

        } else {
            try {
                List<pago> pagos = dao.listar();
                mapper.writeValue(response.getWriter(), pagos);

            } catch (Exception error) {
                System.err.println("Error al listar pagos: " + error.getMessage());
                error.printStackTrace();

                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudieron cargar los pagos."));
            }
        }
    }

    // POST: registrar un pago.
    @Override
    protected void doPost(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        configurarRespuesta(response);

        try {
            pago p = mapper.readValue(request.getInputStream(), pago.class);
            HttpSession session = request.getSession(false);
            Object clientValue = session == null ? null : session.getAttribute("id_cliente");
            if (!(clientValue instanceof Number) || ((Number) clientValue).intValue() <= 0) {
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Inicia sesión para confirmar el pago."));
                return;
            }
            if (p == null || p.getId_pedido() <= 0) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Debes proporcionar un ID de pedido válido."));
                return;
            }
            if (!pedidoDao.perteneceACliente(p.getId_pedido(), ((Number) clientValue).intValue())) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se encontró el pedido en tu cuenta."));
                return;
            }

            p.setFecha_pago(LocalDateTime.now());

            String error = validarPago(p, 0);

            if (error != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", error));
                return;
            }

            if (dao.insertar(p)) {
                response.setStatus(HttpServletResponse.SC_CREATED);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Pago registrado y confirmado correctamente."));
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo registrar el pago."));
            }

        } catch (SQLException error) {
            System.err.println("Error al validar el pago: " + error.getMessage());
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo validar el pago."));

        } catch (Exception e) {
            System.err.println("Error al registrar el pago: " + e.getMessage());

            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Error al registrar el pago: " + e.getMessage()));
        }
    }

    // PATCH: modificar solamente los datos enviados.
    protected void doPatch(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        configurarRespuesta(response);
        int id = obtenerId(request);

        if (id <= 0) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Debes proporcionar un ID válido."));
            return;
        }

        try {
            pago existente = dao.buscarPorId(id);

            if (existente == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Pago no encontrado."));
                return;
            }

            pago actualizado = mapper.readerForUpdating(existente)
                    .readValue(request.getInputStream());

            actualizado.setId_pago(id);

            String error = validarPago(actualizado, id);

            if (error != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", error));
                return;
            }

            if (dao.actualizar(actualizado)) {
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Pago modificado correctamente."));
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo modificar el pago."));
            }

        } catch (SQLException error) {
            System.err.println("Error al validar el pago: " + error.getMessage());
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo validar el pago."));

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudieron procesar los datos enviados."));
        }
    }

    // PUT: reemplazar los datos del pago.
    @Override
    protected void doPut(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        configurarRespuesta(response);
        int id = obtenerId(request);

        if (id <= 0) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Debes proporcionar un ID válido."));
            return;
        }

        try {
            pago existente = dao.buscarPorId(id);

            if (existente == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Pago no encontrado."));
                return;
            }

            pago p = mapper.readValue(request.getInputStream(), pago.class);
            p.setId_pago(id);

            String error = validarPago(p, id);

            if (error != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", error));
                return;
            }

            if (dao.actualizar(p)) {
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Pago actualizado correctamente."));
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo actualizar el pago."));
            }

        } catch (SQLException error) {
            System.err.println("Error al validar el pago: " + error.getMessage());
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudo validar el pago."));

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Los datos enviados no tienen un formato válido."));
        }
    }

    // DELETE: eliminar un pago.
    @Override
    protected void doDelete(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        configurarRespuesta(response);
        int id = obtenerId(request);

        if (id <= 0) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Debes proporcionar un ID válido."));
            return;
        }

        if (dao.eliminar(id)) {
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Pago eliminado correctamente."));
        } else {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se encontró el pago o no pudo eliminarse."));
        }
    }

    // Habilitar PATCH.
    @Override
    protected void service(HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        if ("PATCH".equalsIgnoreCase(request.getMethod())) {
            doPatch(request, response);
        } else {
            super.service(request, response);
        }
    }
}
