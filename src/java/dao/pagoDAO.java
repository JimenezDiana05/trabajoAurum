
package dao;

import conexion.conexion;
import modelo.pago;
import Componentes.Encriptacion;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;

public class pagoDAO {

    public boolean insertar(pago objeto) {
        String sql = "INSERT INTO pago (id_pedido, fecha_pago, monto, tipo) VALUES (?, ?, ?, ?)";

        try (Connection con = conexion.conectar()) {
            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, objeto.getId_pedido());
                ps.setTimestamp(2, Timestamp.valueOf(objeto.getFecha_pago()));
                ps.setString(3, Encriptacion.encriptar(objeto.getMonto()));
                ps.setString(4, objeto.getTipo());

                return ps.executeUpdate() > 0;
            }

        } catch (Exception e) {
            System.out.println("Error al insertar pago: " + e.getMessage());
            return false;
        }
    }

    public List<pago> listar() {
        List<pago> lista = new ArrayList<>();
        String sql = "SELECT * FROM pago ORDER BY id_pago";

        try (Connection con = conexion.conectar()) {
            if (con == null) return lista;

            try (PreparedStatement ps = con.prepareStatement(sql);
                 ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {
                    lista.add(mapear(rs));
                }
            }

        } catch (Exception e) {
            System.out.println("Error al listar pago: " + e.getMessage());
            e.printStackTrace();
        }

        return lista;
    }

    public pago buscarPorId(int id) {
        String sql = "SELECT * FROM pago WHERE id_pago = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) return null;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, id);

                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next()) return mapear(rs);
                }
            }

        } catch (Exception e) {
            System.out.println("Error al buscar pago: " + e.getMessage());
        }

        return null;
    }

    public boolean actualizar(pago objeto) {
        String sql = "UPDATE pago SET id_pedido = ?, fecha_pago = ?, monto = ?, tipo = ? WHERE id_pago = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, objeto.getId_pedido());
                ps.setTimestamp(2, Timestamp.valueOf(objeto.getFecha_pago()));
                ps.setString(3, Encriptacion.encriptar(objeto.getMonto()));
                ps.setString(4, objeto.getTipo());
                ps.setInt(5, objeto.getId_pago());

                return ps.executeUpdate() > 0;
            }

        } catch (Exception e) {
            System.out.println("Error al actualizar pago: " + e.getMessage());
            return false;
        }
    }

    public boolean eliminar(int id) {
        String sql = "DELETE FROM pago WHERE id_pago = ?";

        try (Connection con = conexion.conectar()) {
            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {
                ps.setInt(1, id);
                return ps.executeUpdate() > 0;
            }

        } catch (SQLException e) {
            System.out.println("Error al eliminar pago: " + e.getMessage());
            return false;
        }
    }

    private BigDecimal obtenerMonto(String monto) throws Exception {
        if (monto == null || monto.isBlank()) {
            return BigDecimal.ZERO;
        }

        // Si es un monto normal, convertirlo directamente.
        if (monto.trim().matches("-?\\d+(\\.\\d+)?")) {
            return new BigDecimal(monto.trim());
        }

        // Si está cifrado, desencriptarlo.
        return Encriptacion.desencriptar(monto);
    }

    private pago mapear(ResultSet rs) throws Exception {
        pago objeto = new pago();

        objeto.setId_pago(rs.getInt("id_pago"));
        objeto.setId_pedido(rs.getInt("id_pedido"));

        Timestamp ts = rs.getTimestamp("fecha_pago");

        objeto.setFecha_pago(
            ts == null ? null : ts.toLocalDateTime()
        );

        objeto.setMonto(obtenerMonto(rs.getString("monto")));
        objeto.setTipo(rs.getString("tipo"));

        return objeto;
    }
}
