package servlets;

import jakarta.servlet.http.HttpSession;
import java.lang.reflect.Proxy;
import java.util.Map;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PerfilAdministradorServletTest {

    @Test
    void readsTheProfileClientIdFromTheAuthenticatedAdminSession() {
        HttpSession session = session(Map.of("id_cliente", 24, "id_rol", 1));

        assertEquals(24, PerfilAdministradorServlet.clienteSesion(session));
        assertTrue(PerfilAdministradorServlet.esAdministrador(session));
    }

    @Test
    void rejectsSessionsWithoutAClientIdOrAdminRole() {
        HttpSession customer = session(Map.of("id_cliente", 24, "id_rol", 2));
        HttpSession withoutClient = session(Map.of("id_rol", 1));

        assertFalse(PerfilAdministradorServlet.esAdministrador(customer));
        assertNull(PerfilAdministradorServlet.clienteSesion(withoutClient));
    }

    private HttpSession session(Map<String, Object> attributes) {
        return (HttpSession) Proxy.newProxyInstance(
                HttpSession.class.getClassLoader(),
                new Class<?>[]{HttpSession.class},
                (proxy, method, arguments) -> {
                    if ("getAttribute".equals(method.getName())) {
                        return attributes.get(arguments[0]);
                    }
                    return null;
                }
        );
    }
}
