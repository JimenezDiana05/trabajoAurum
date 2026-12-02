package servlets;

import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class CheckoutAddressValidationTest {

    private final CheckoutServlet servlet = new CheckoutServlet();
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void acceptsAnAddressWithoutAStreetNumber() throws Exception {
        JsonNode address = mapper.readTree("{"
                + "\"calle\":\"Avenida Central\","
                + "\"numero\":\"\","
                + "\"colonia\":\"Centro 2\","
                + "\"cp\":\"01234\","
                + "\"ciudad\":\"Ciudad de México\","
                + "\"estado\":\"Ciudad de México\"}");

        assertNull(servlet.validarDireccion(address));
    }

    @Test
    void rejectsPostalCodesThatContainLetters() throws Exception {
        JsonNode address = mapper.readTree(validAddress("12A45", "Ciudad de México", "Centro 2"));

        assertTrue(servlet.validarDireccion(address).contains("código postal"));
    }

    @Test
    void rejectsNumbersInTheState() throws Exception {
        JsonNode address = mapper.readTree(validAddress("01234", "Estado 2", "Centro 2"));

        assertTrue(servlet.validarDireccion(address).contains("estado"));
    }

    @Test
    void rejectsNumbersInTheCity() throws Exception {
        JsonNode address = mapper.readTree(validAddress(
                "01234", "Ciudad 2", "Ciudad de México", "Centro 2"));

        assertTrue(servlet.validarDireccion(address).contains("ciudad"));
    }

    @Test
    void rejectsUnsupportedStreetCharacters() throws Exception {
        JsonNode address = mapper.readTree(validAddress(
                "01234", "Ciudad de México", "Ciudad de México", "Centro 2")
                .replace("Avenida Central", "Calle @"));

        assertTrue(servlet.validarDireccion(address).contains("calle"));
    }

    @Test
    void rejectsSymbolsInTheNeighborhood() throws Exception {
        JsonNode address = mapper.readTree(validAddress("01234", "Ciudad de México", "Centro @"));

        assertTrue(servlet.validarDireccion(address).contains("colonia"));
    }

    private String validAddress(String postalCode, String state, String neighborhood) {
        return validAddress(postalCode, "Ciudad de México", state, neighborhood);
    }

    private String validAddress(String postalCode, String city, String state, String neighborhood) {
        return String.format(
                "{\"calle\":\"Avenida Central\",\"numero\":\"10\","
                        + "\"colonia\":\"%s\",\"cp\":\"%s\","
                        + "\"ciudad\":\"%s\",\"estado\":\"%s\"}",
                neighborhood, postalCode, city, state);
    }
}
