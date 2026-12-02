package validaciones;

import java.math.BigDecimal;
import modelo.producto;

public final class ValidarProducto {

    private ValidarProducto() {
    }

    public static String validar(producto producto) {
        if (producto == null) {
            return "Los datos del producto son obligatorios.";
        }

        if (ValidarDatos.campoVacio(producto.getNombre())) {
            return "El nombre del producto es obligatorio.";
        }

        if (producto.getNombre().chars().anyMatch(Character::isDigit)) {
            return "El nombre del producto no puede contener números.";
        }

        if (producto.getId_categoria() <= 0) {
            return "Debes proporcionar una categoría válida.";
        }

        if (ValidarDatos.campoVacio(producto.getDescripcion())) {
            return "La descripción del producto es obligatoria.";
        }

        if (!mayorQueCero(producto.getPrecio())) {
            return "El precio debe ser mayor que cero.";
        }

        if (!mayorQueCero(producto.getPeso())) {
            return "El peso debe ser mayor que cero.";
        }

        if (ValidarDatos.campoVacio(producto.getMaterial())) {
            return "El material es obligatorio.";
        }

        if (producto.getKilates() != null
                && producto.getKilates().compareTo(BigDecimal.ZERO) < 0) {
            return "Los kilates no pueden ser negativos.";
        }

        if (producto.getStock() < 0) {
            return "Las existencias no pueden ser negativas.";
        }

        return null;
    }

    public static String validarNuevoProducto(producto producto) {
        if (producto == null) {
            return "Los datos del producto son obligatorios.";
        }
        if (producto.getPrecio() != null
                && producto.getPrecio().compareTo(new BigDecimal("200")) <= 0) {
            return "El precio debe ser mayor a 200.";
        }

        String error = validar(producto);
        if (error != null) {
            return error;
        }
        if (producto.getStock() <= 0) {
            return "Las existencias deben ser mayores que cero.";
        }
        return null;
    }

    private static boolean mayorQueCero(BigDecimal valor) {
        return valor != null && valor.compareTo(BigDecimal.ZERO) > 0;
    }
}
