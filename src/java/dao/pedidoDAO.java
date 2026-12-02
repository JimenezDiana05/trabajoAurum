
package dao;

import conexion.conexion;
import modelo.pedido;
import Componentes.Encriptacion;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;

public class pedidoDAO {

    // INSERTAR PEDIDO
    public boolean insertar(pedido objeto) {
        String sql = "INSERT INTO pedido "
                + "(id_cliente, id_direccion, fecha_pedido, total) "
                + "VALUES (?, ?, ?, ?)";

        try (Connection con = conexion.conectar()) {
            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, objeto.getId_cliente());
                ps.setInt(2, objeto.getId_direccion());
                ps.setTimestamp(3,
                        Timestamp.valueOf(objeto.getFecha_pedido()));

                // Guardar el total cifrado.
                ps.setString(4,
                        Encriptacion.encriptar(objeto.getTotal()));

                return ps.executeUpdate() > 0;
            }

        } catch (Exception e) {
            System.out.println("Error al insertar pedido: " + e.getMessage());
            return false;
        }
    }

    // LISTAR PEDIDOS
    public List<pedido> listar() throws SQLException {
        List<pedido> lista = new ArrayList<>();

        String sql = "SELECT * FROM pedido ORDER BY id_pedido";

        try (Connection con = conexion.conectar()) {

            if (con == null) {
                throw new SQLException("No se pudo conectar a la base de datos.");
            }

            try (PreparedStatement ps = con.prepareStatement(sql);
                 ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {
                    lista.add(mapear(rs));
                }
            }
        }

        return lista;
    }

    // BUSCAR PEDIDO POR ID
    public pedido buscarPorId(int id) {
        String sql = "SELECT * FROM pedido WHERE id_pedido = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) return null;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, id);

                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) return mapear(rs);
                }
            }

        } catch (Exception e) {
            System.out.println("Error al buscar pedido: " + e.getMessage());
        }

        return null;
    }

    public boolean perteneceACliente(int idPedido, int idCliente) throws SQLException {
        String sql = "SELECT 1 FROM pedido WHERE id_pedido = ? AND id_cliente = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) {
                throw new SQLException("No se pudo conectar a la base de datos.");
            }

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, idPedido);
                ps.setInt(2, idCliente);

                try (ResultSet rs = ps.executeQuery()) {
                    return rs.next();
                }
            }
        }
    }

    // ACTUALIZAR PEDIDO
    public boolean actualizar(pedido objeto) {
        String sql = "UPDATE pedido SET id_cliente = ?, "
                + "id_direccion = ?, fecha_pedido = ?, total = ? "
                + "WHERE id_pedido = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, objeto.getId_cliente());
                ps.setInt(2, objeto.getId_direccion());
                ps.setTimestamp(3,
                        Timestamp.valueOf(objeto.getFecha_pedido()));

                // Actualizar el total cifrado.
                ps.setString(4,
                        Encriptacion.encriptar(objeto.getTotal()));

                ps.setInt(5, objeto.getId_pedido());

                return ps.executeUpdate() > 0;
            }

        } catch (Exception e) {
            System.out.println("Error al actualizar pedido: " + e.getMessage());
            return false;
        }
    }

    // ELIMINAR PEDIDO
    public boolean eliminar(int id) {
        String sql = "DELETE FROM pedido WHERE id_pedido = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, id);
                return ps.executeUpdate() > 0;
            }

        } catch (SQLException e) {
            System.out.println("Error al eliminar pedido: " + e.getMessage());
            return false;
        }
    }

    // RECONOCER MONTOS CIFRADOS Y MONTOS ANTIGUOS
    private BigDecimal obtenerTotal(String total) {

        if (total == null || total.isBlank()) {
            return null;
        }

        // Si es un número normal, recuperarlo directamente.
        if (total.matches("-?\\d+(\\.\\d+)?")) {
            return new BigDecimal(total);
        }

        // Si está cifrado, descifrarlo.
        return Encriptacion.desencriptar(total);
    }

    // MAPEAR PEDIDO
    public pedido mapear(ResultSet rs) throws SQLException {
        pedido objeto = new pedido();

        objeto.setId_pedido(rs.getInt("id_pedido"));
        objeto.setId_cliente(rs.getInt("id_cliente"));
        objeto.setId_direccion(rs.getInt("id_direccion"));

        Timestamp fecha = rs.getTimestamp("fecha_pedido");

        objeto.setFecha_pedido(
                fecha == null ? null : fecha.toLocalDateTime()
        );

        objeto.setTotal(
                obtenerTotal(rs.getString("total"))
        );

        return objeto;
    }
}
