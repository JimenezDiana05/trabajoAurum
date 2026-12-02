package servlets;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class ProductoServletTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void requiresStockForCreateAndRejectsNullStock() throws Exception {
        JsonNode missingStock = mapper.readTree("{}");
        JsonNode nullStock = mapper.readTree("{\"stock\":null}");

        assertEquals(
                "Las existencias son obligatorias.",
                ProductoServlet.validarExistencias(missingStock, true)
        );
        assertEquals(
                "Las existencias son obligatorias.",
                ProductoServlet.validarExistencias(nullStock, true)
        );
    }

    @Test
    void rejectsFractionalAndNegativeStock() throws Exception {
        assertEquals(
                "Las existencias deben ser un número entero.",
                ProductoServlet.validarExistencias(mapper.readTree("{\"stock\":1.5}"), true)
        );
        assertEquals(
                "Las existencias no pueden ser negativas.",
                ProductoServlet.validarExistencias(mapper.readTree("{\"stock\":-1}"), true)
        );
    }

    @Test
    void allowsZeroStockAndMissingStockInPartialUpdates() throws Exception {
        assertNull(ProductoServlet.validarExistencias(mapper.readTree("{\"stock\":0}"), true));
        assertNull(ProductoServlet.validarExistencias(mapper.readTree("{}"), false));
    }

    @Test
    void allowsOnlyPriceAndStockInProductEdits() throws Exception {
        assertNull(ProductoServlet.validarCamposEditables(
                mapper.readTree("{\"precio\":1250,\"stock\":3}")
        ));
        assertEquals(
                "Solo se permite modificar el precio y las existencias.",
                ProductoServlet.validarCamposEditables(mapper.readTree("{\"nombre\":\"Collar\"}"))
        );
        assertEquals(
                "Debes enviar el precio o las existencias que deseas modificar.",
                ProductoServlet.validarCamposEditables(mapper.readTree("{}"))
        );
    }
}
