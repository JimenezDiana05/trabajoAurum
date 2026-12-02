/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/JSP_Servlet/Servlet.java to edit this template
 */


package servlets;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import dao.productoDAO;
import modelo.producto;
import validaciones.ValidarProducto;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

@WebServlet(name = "ProductoServlet", urlPatterns = {"/api/productos"})
public class ProductoServlet extends HttpServlet {

    private final productoDAO dao = new productoDAO();
    private final ObjectMapper mapper = new ObjectMapper();

    private void configurarRespuesta(HttpServletResponse response) {
        response.setContentType("application/json;charset=UTF-8");
    }

    private int obtenerId(HttpServletRequest request) {
        String id = request.getParameter("id");
        if (id == null || id.isEmpty()) return -1;

        try {
            return Integer.parseInt(id);
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    // GET: consultar productos
    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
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

            producto p = dao.buscarPorId(id);

            if (p != null) {
                mapper.writeValue(response.getWriter(), p);
            } else {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Producto no encontrado."));
            }
        } else {
            try {
                List<producto> productos = dao.listar();
                mapper.writeValue(response.getWriter(), productos);
            } catch (SQLException error) {
                System.err.println("Error al listar productos: " + error.getMessage());
                response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudieron cargar los productos."));
            }
        }
    }

    // POST: registrar producto
    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        configurarRespuesta(response);

        try {
            JsonNode cuerpo = mapper.readTree(request.getInputStream());
            String errorExistencias = validarExistencias(cuerpo, true);
            if (errorExistencias != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(), Map.of("mensaje", errorExistencias));
                return;
            }

            producto p = mapper.treeToValue(cuerpo, producto.class);

            String error = ValidarProducto.validarNuevoProducto(p);

            if (error != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", error));
                return;
            }

            if (dao.insertar(p)) {
                response.setStatus(HttpServletResponse.SC_CREATED);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Producto registrado correctamente."));
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo registrar el producto."));
            }

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Los datos enviados no tienen un formato válido."));
        }
    }

    // PATCH: modificar solamente precio y existencias
    protected void doPatch(HttpServletRequest request, HttpServletResponse response)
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
            producto existente = dao.buscarPorId(id);

            if (existente == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Producto no encontrado."));
                return;
            }

            JsonNode cuerpo = mapper.readTree(request.getInputStream());
            String errorCamposEditables = validarCamposEditables(cuerpo);
            if (errorCamposEditables != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(), Map.of("mensaje", errorCamposEditables));
                return;
            }

            String errorExistencias = validarExistencias(cuerpo, false);
            if (errorExistencias != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(), Map.of("mensaje", errorExistencias));
                return;
            }

            producto actualizado = mapper.readerForUpdating(existente)
                    .readValue(cuerpo);

            actualizado.setId_producto(id);

            String error = ValidarProducto.validar(actualizado);

            if (error != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", error));
                return;
            }

            if (dao.actualizarPrecioYStock(id, actualizado.getPrecio(), actualizado.getStock())) {
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Producto modificado parcialmente."));
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo modificar el producto."));
            }

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se pudieron procesar los datos enviados."));
        }
    }

    // PUT: reemplazar los datos del producto
    @Override
    protected void doPut(HttpServletRequest request, HttpServletResponse response)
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
            producto existente = dao.buscarPorId(id);

            if (existente == null) {
                response.setStatus(HttpServletResponse.SC_NOT_FOUND);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Producto no encontrado."));
                return;
            }

            JsonNode cuerpo = mapper.readTree(request.getInputStream());
            String errorExistencias = validarExistencias(cuerpo, true);
            if (errorExistencias != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(), Map.of("mensaje", errorExistencias));
                return;
            }

            producto p = mapper.treeToValue(cuerpo, producto.class);
            p.setId_producto(id);

            String error = ValidarProducto.validar(p);

            if (error != null) {
                response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", error));
                return;
            }

            if (dao.actualizar(p)) {
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "Producto actualizado correctamente."));
            } else {
                response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
                mapper.writeValue(response.getWriter(),
                        Map.of("mensaje", "No se pudo actualizar el producto."));
            }

        } catch (Exception e) {
            response.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "Los datos enviados no tienen un formato válido."));
        }
    }

    // DELETE: eliminar producto
    @Override
    protected void doDelete(HttpServletRequest request, HttpServletResponse response)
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
                    Map.of("mensaje", "Producto eliminado correctamente."));
        } else {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            mapper.writeValue(response.getWriter(),
                    Map.of("mensaje", "No se encontró el producto o no pudo eliminarse."));
        }
    }

    // Habilitar PATCH
    @Override
    protected void service(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        if ("PATCH".equalsIgnoreCase(request.getMethod())) {
            doPatch(request, response);
        } else {
            super.service(request, response);
        }
    }

    static String validarExistencias(JsonNode cuerpo, boolean obligatorias) {
        if (cuerpo == null || !cuerpo.isObject()) {
            return "Los datos del producto son obligatorios.";
        }

        JsonNode stock = cuerpo.get("stock");
        if (stock == null) {
            return obligatorias ? "Las existencias son obligatorias." : null;
        }
        if (stock.isNull()) {
            return "Las existencias son obligatorias.";
        }
        if (!stock.isIntegralNumber() || !stock.canConvertToInt()) {
            return "Las existencias deben ser un número entero.";
        }
        if (stock.intValue() < 0) {
            return "Las existencias no pueden ser negativas.";
        }
        return null;
    }

    static String validarCamposEditables(JsonNode cuerpo) {
        if (cuerpo == null || !cuerpo.isObject() || cuerpo.isEmpty()) {
            return "Debes enviar el precio o las existencias que deseas modificar.";
        }

        var campos = cuerpo.fieldNames();
        while (campos.hasNext()) {
            String campo = campos.next();
            if (!"precio".equals(campo) && !"stock".equals(campo)) {
                return "Solo se permite modificar el precio y las existencias.";
            }
        }
        return null;
    }
}

