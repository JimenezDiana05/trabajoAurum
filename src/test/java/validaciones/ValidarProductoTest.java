package validaciones;

import java.math.BigDecimal;
import modelo.producto;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class ValidarProductoTest {

    @Test
    void acceptsACompleteProduct() {
        assertNull(ValidarProducto.validar(productoValido()));
    }

    @Test
    void rejectsNumbersInProductName() {
        producto producto = productoValido();
        producto.setNombre("Anillo 2");

        assertEquals(
                "El nombre del producto no puede contener números.",
                ValidarProducto.validar(producto)
        );
    }

    @Test
    void requiresPositivePriceAndWeight() {
        producto producto = productoValido();
        producto.setPrecio(BigDecimal.ZERO);
        assertEquals("El precio debe ser mayor que cero.", ValidarProducto.validar(producto));

        producto = productoValido();
        producto.setPeso(null);
        assertEquals("El peso debe ser mayor que cero.", ValidarProducto.validar(producto));

        producto.setPeso(BigDecimal.ZERO);
        assertEquals("El peso debe ser mayor que cero.", ValidarProducto.validar(producto));
    }

    @Test
    void rejectsNullRequiredProductFields() {
        producto producto = productoValido();
        producto.setNombre(null);
        assertEquals("El nombre del producto es obligatorio.", ValidarProducto.validar(producto));

        producto = productoValido();
        producto.setDescripcion(null);
        assertEquals("La descripción del producto es obligatoria.", ValidarProducto.validar(producto));

        producto = productoValido();
        producto.setPrecio(null);
        assertEquals("El precio debe ser mayor que cero.", ValidarProducto.validar(producto));

        producto = productoValido();
        producto.setPeso(null);
        assertEquals("El peso debe ser mayor que cero.", ValidarProducto.validar(producto));

        producto = productoValido();
        producto.setMaterial(null);
        assertEquals("El material es obligatorio.", ValidarProducto.validar(producto));
    }

    @Test
    void requiresCreatePriceAboveTwoHundredAndPositiveStock() {
        producto producto = productoValido();
        producto.setPrecio(new BigDecimal("200.00"));
        assertEquals(
                "El precio debe ser mayor a 200.",
                ValidarProducto.validarNuevoProducto(producto)
        );

        producto = productoValido();
        producto.setPrecio(new BigDecimal("200.01"));
        producto.setPeso(BigDecimal.ZERO);
        assertEquals(
                "El peso debe ser mayor que cero.",
                ValidarProducto.validarNuevoProducto(producto)
        );

        producto = productoValido();
        producto.setPrecio(new BigDecimal("200.01"));
        producto.setStock(0);
        assertEquals(
                "Las existencias deben ser mayores que cero.",
                ValidarProducto.validarNuevoProducto(producto)
        );

        producto.setStock(1);
        assertNull(ValidarProducto.validarNuevoProducto(producto));
    }

    @Test
    void requiresMaterialAndNonNegativeStock() {
        producto producto = productoValido();
        producto.setMaterial("  ");
        assertEquals("El material es obligatorio.", ValidarProducto.validar(producto));

        producto = productoValido();
        producto.setStock(-1);
        assertEquals("Las existencias no pueden ser negativas.", ValidarProducto.validar(producto));
    }

    private producto productoValido() {
        return new producto(
                0,
                1,
                "Anillo de plata",
                "Anillo de plata esterlina",
                new BigDecimal("1250.00"),
                new BigDecimal("4.500"),
                "Plata",
                null,
                3,
                ""
        );
    }
}
