/*
 * Click nbfs://nbhost/SystemFileSystem/Templates/Licenses/license-default.txt to change this license
 * Click nbfs://nbhost/SystemFileSystem/Templates/Classes/Class.java to edit this template
 */

package validaciones;

import java.math.BigDecimal;

public class ValidarDatos {

    public static boolean campoVacio(String dato) {
        return dato == null || dato.trim().isEmpty();
    }

    public static boolean validarNombre(String nombre) {
        return nombre != null &&
               nombre.matches("[\\p{L} ]+");
    }

    public static boolean validarTelefono(String telefono) {
        return telefono != null &&
               telefono.matches("[0-9]{10}");
    }

    public static boolean validarCodigoPostal(String codigoPostal) {
        return codigoPostal != null &&
               codigoPostal.matches("[0-9]{5}");
    }

    public static boolean validarCorreo(String correo) {
        return correo != null &&
               correo.matches("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    }

    public static boolean validarContrasena(String contrasena) {
        return contrasena != null &&
               contrasena.length() >= 8;
    }

    public static boolean validarCantidad(int cantidad) {
        return cantidad > 0;
    }

    public static boolean validarMonto(BigDecimal monto) {
        return monto != null &&
               monto.compareTo(BigDecimal.ZERO) >= 0;
    }
}

