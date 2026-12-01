package validaciones;

import modelo.cliente;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class ValidarPerfilAdministradorTest {

    @Test
    void acceptsValidNamesAndOptionalPhone() {
        assertNull(ValidarPerfilAdministrador.validar(perfilValido()));

        cliente perfil = perfilValido();
        perfil.setTelefono("");
        assertNull(ValidarPerfilAdministrador.validar(perfil));
    }

    @Test
    void rejectsMissingOrInvalidNames() {
        cliente perfil = perfilValido();
        perfil.setNombre(" ");
        assertEquals("El nombre es obligatorio.", ValidarPerfilAdministrador.validar(perfil));

        perfil = perfilValido();
        perfil.setApellido_paterno("López2");
        assertEquals(
                "El apellido paterno solo puede contener letras y espacios.",
                ValidarPerfilAdministrador.validar(perfil)
        );
    }

    @Test
    void rejectsInvalidOptionalSurnameAndPhone() {
        cliente perfil = perfilValido();
        perfil.setApellido_materno("García!");
        assertEquals(
                "El apellido materno solo puede contener letras y espacios.",
                ValidarPerfilAdministrador.validar(perfil)
        );

        perfil = perfilValido();
        perfil.setTelefono("12345678901");
        assertEquals(
                "El teléfono debe contener hasta 10 números.",
                ValidarPerfilAdministrador.validar(perfil)
        );
    }

    @Test
    void preservesTheStoredEmailAndClientIdWhenPreparingAnUpdate() {
        cliente existente = perfilValido();
        cliente propuesta = perfilValido();
        propuesta.setId_cliente(999);
        propuesta.setCorreo("nuevo@aurum.test");
        propuesta.setNombre(" Mariana Elena ");

        cliente actualizada = ValidarPerfilAdministrador.normalizarActualizacion(propuesta, existente);

        assertEquals(existente.getId_cliente(), actualizada.getId_cliente());
        assertEquals(existente.getCorreo(), actualizada.getCorreo());
        assertEquals("Mariana Elena", actualizada.getNombre());
    }

    private cliente perfilValido() {
        return new cliente(7, "Mariana Elena", "López", "García", "5551234567", "mariana@aurum.test");
    }
}
