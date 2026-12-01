package validaciones;

import java.util.regex.Pattern;
import modelo.cliente;

public final class ValidarPerfilAdministrador {

    private static final Pattern NOMBRE = Pattern.compile(
            "[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+(?: [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*"
    );
    private static final Pattern TELEFONO = Pattern.compile("[0-9]{1,10}");

    private ValidarPerfilAdministrador() {
    }

    public static String validar(cliente perfil) {
        if (perfil == null || perfil.getNombre() == null || perfil.getNombre().isBlank()) {
            return "El nombre es obligatorio.";
        }
        if (!nombreValido(perfil.getNombre().trim())) {
            return "El nombre solo puede contener letras y espacios.";
        }
        if (perfil.getApellido_paterno() == null || perfil.getApellido_paterno().isBlank()) {
            return "El apellido paterno es obligatorio.";
        }
        if (!nombreValido(perfil.getApellido_paterno().trim())) {
            return "El apellido paterno solo puede contener letras y espacios.";
        }
        if (perfil.getApellido_materno() != null
                && !perfil.getApellido_materno().isBlank()
                && !nombreValido(perfil.getApellido_materno().trim())) {
            return "El apellido materno solo puede contener letras y espacios.";
        }
        if (perfil.getTelefono() != null && !perfil.getTelefono().isBlank()
                && !TELEFONO.matcher(perfil.getTelefono().trim()).matches()) {
            return "El teléfono debe contener hasta 10 números.";
        }
        return null;
    }

    public static cliente normalizarActualizacion(cliente propuesta, cliente existente) {
        propuesta.setId_cliente(existente.getId_cliente());
        propuesta.setNombre(propuesta.getNombre().trim());
        propuesta.setApellido_paterno(propuesta.getApellido_paterno().trim());
        propuesta.setApellido_materno(
                propuesta.getApellido_materno() == null ? "" : propuesta.getApellido_materno().trim()
        );
        propuesta.setTelefono(propuesta.getTelefono() == null ? "" : propuesta.getTelefono().trim());
        propuesta.setCorreo(existente.getCorreo());
        return propuesta;
    }

    private static boolean nombreValido(String nombre) {
        return nombre.length() <= 60 && NOMBRE.matcher(nombre).matches();
    }
}
