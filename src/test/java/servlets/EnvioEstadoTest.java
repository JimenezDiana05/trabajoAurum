package servlets;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import modelo.envio;
import org.junit.jupiter.api.Test;

class EnvioEstadoTest {

    private final EnvioServlet servlet = new EnvioServlet();

    @Test
    void enRepartoRetainsDispatchDateAndHasNoDeliveryDate() {
        envio envio = new envio();
        envio.setEstado("EN_REPARTO");

        assertTrue(servlet.prepararEstado(envio));
        assertNotNull(envio.getFecha_envio());
        assertNull(envio.getFecha_entrega());
    }

    @Test
    void rejectsUnknownStates() {
        envio envio = new envio();
        envio.setEstado("ESTADO_DESCONOCIDO");

        assertFalse(servlet.prepararEstado(envio));
    }
}
