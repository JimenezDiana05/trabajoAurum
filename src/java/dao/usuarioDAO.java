
package dao;

import conexion.conexion;
import modelo.usuario;
import modelo.cliente;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;

public class usuarioDAO {

    // REGISTRAR CLIENTE Y USUARIO EN UNA SOLA TRANSACCIÓN
    public boolean registrarClienteYUsuario(cliente c, usuario u) {

        String sqlCliente = "INSERT INTO cliente "
                + "(nombre, apellido_paterno, apellido_materno, telefono, correo) "
                + "VALUES (?, ?, ?, ?, ?) RETURNING id_cliente";

        String sqlUsuario = "INSERT INTO usuario "
                + "(fecha_creacion, contrasena, id_rol, id_cliente, estado) "
                + "VALUES (?, ?, ?, ?, ?)";

        try (Connection con = conexion.conectar()) {

            if (con == null) {
                return false;
            }

            con.setAutoCommit(false);

            try {
                int idCliente;

                // 1. Insertar cliente y recuperar su ID
                try (PreparedStatement ps = con.prepareStatement(sqlCliente)) {

                    ps.setString(1, c.getNombre());
                    ps.setString(2, c.getApellido_paterno());
                    ps.setString(3, c.getApellido_materno());
                    ps.setString(4, c.getTelefono());
                    ps.setString(5, c.getCorreo());

                    try (ResultSet rs = ps.executeQuery()) {
                        if (!rs.next()) {
                            throw new SQLException("No se pudo obtener el ID del cliente.");
                        }

                        idCliente = rs.getInt("id_cliente");
                    }
                }

                // 2. Relacionar el usuario con el cliente
                u.setId_cliente(idCliente);

                try (PreparedStatement ps = con.prepareStatement(sqlUsuario)) {

                    ps.setTimestamp(1, Timestamp.valueOf(u.getFecha_creacion()));
                    ps.setString(2, u.getContrasena());
                    ps.setInt(3, u.getId_rol());
                    ps.setInt(4, u.getId_cliente());
                    ps.setString(5, u.getEstado());

                    ps.executeUpdate();
                }

                // 3. Confirmar ambas inserciones
                con.commit();

                System.out.println("Cliente y usuario registrados correctamente.");
                return true;

            } catch (Exception e) {

                // Si algo falla, deshacer ambas inserciones
                con.rollback();

                System.out.println("Error al registrar cliente y usuario: "
                        + e.getMessage());

                return false;
            }

        } catch (SQLException e) {

            System.out.println("Error en la transacción: " + e.getMessage());
            return false;
        }
    }

    // INSERTAR UN USUARIO
    public boolean insertar(usuario objeto) {

        String sql = "INSERT INTO usuario "
                + "(fecha_creacion, contrasena, id_rol, id_cliente, estado) "
                + "VALUES (?, ?, ?, ?, ?)";

        try (Connection con = conexion.conectar()) {

            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {

                ps.setTimestamp(1, Timestamp.valueOf(objeto.getFecha_creacion()));
                ps.setString(2, objeto.getContrasena());
                ps.setInt(3, objeto.getId_rol());
                ps.setInt(4, objeto.getId_cliente());
                ps.setString(5, objeto.getEstado());

                return ps.executeUpdate() > 0;
            }

        } catch (SQLException e) {
            System.out.println("Error al insertar en usuario: " + e.getMessage());
            return false;
        }
    }

    // LISTAR TODOS LOS USUARIOS
    public List<usuario> listar() {

        List<usuario> lista = new ArrayList<>();
        String sql = "SELECT * FROM usuario ORDER BY id_usuario";

        try (Connection con = conexion.conectar()) {

            if (con == null) return lista;

            try (PreparedStatement ps = con.prepareStatement(sql);
                 ResultSet rs = ps.executeQuery()) {

                while (rs.next()) {
                    lista.add(mapear(rs));
                }
            }

        } catch (SQLException e) {
            System.out.println("Error al listar usuario: " + e.getMessage());
        }

        return lista;
    }

    // BUSCAR USUARIO POR ID
    public usuario buscarPorId(int id) {

        String sql = "SELECT * FROM usuario WHERE id_usuario = ?";

        try (Connection con = conexion.conectar()) {

            if (con == null) return null;

            try (PreparedStatement ps = con.prepareStatement(sql)) {

                ps.setInt(1, id);

                try (ResultSet rs = ps.executeQuery()) {

                    if (rs.next()) return mapear(rs);
                }
            }

        } catch (SQLException e) {
            System.out.println("Error al buscar en usuario: " + e.getMessage());
        }

        return null;
    }

    // ACTUALIZAR USUARIO
    public boolean actualizar(usuario objeto) {

        String sql = "UPDATE usuario SET fecha_creacion = ?, "
                + "contrasena = ?, id_rol = ?, id_cliente = ?, estado = ? "
                + "WHERE id_usuario = ?";

        try (Connection con = conexion.conectar()) {

            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {

                ps.setTimestamp(1, Timestamp.valueOf(objeto.getFecha_creacion()));
                ps.setString(2, objeto.getContrasena());
                ps.setInt(3, objeto.getId_rol());
                ps.setInt(4, objeto.getId_cliente());
                ps.setString(5, objeto.getEstado());
                ps.setInt(6, objeto.getId_usuario());

                return ps.executeUpdate() > 0;
            }

        } catch (SQLException e) {
            System.out.println("Error al actualizar usuario: " + e.getMessage());
            return false;
        }
    }

    // ELIMINAR USUARIO
    public boolean eliminar(int id) {

        String sql = "DELETE FROM usuario WHERE id_usuario = ?";

        try (Connection con = conexion.conectar()) {

            if (con == null) return false;

            try (PreparedStatement ps = con.prepareStatement(sql)) {

                ps.setInt(1, id);

                return ps.executeUpdate() > 0;
            }

        } catch (SQLException e) {
            System.out.println("Error al eliminar de usuario: " + e.getMessage());
            return false;
        }
    }

    // BUSCAR USUARIO POR CORREO ELECTRÓNICO
    public usuario buscarPorCorreo(String correo) {

        String sql = "SELECT u.* "
                + "FROM usuario u "
                + "INNER JOIN cliente c ON u.id_cliente = c.id_cliente "
                + "WHERE LOWER(TRIM(c.correo)) = LOWER(TRIM(?))";

        try (Connection con = conexion.conectar()) {

            if (con == null) return null;

            try (PreparedStatement ps = con.prepareStatement(sql)) {

                ps.setString(1, correo);

                try (ResultSet rs = ps.executeQuery()) {

                    if (rs.next()) {
                        return mapear(rs);
                    }
                }
            }

        } catch (SQLException e) {
            System.out.println("Error al buscar usuario por correo: " + e.getMessage());
        }

        return null;
    }

    // CONVERTIR RESULTADO A OBJETO USUARIO
    private usuario mapear(ResultSet rs) throws SQLException {

        usuario objeto = new usuario();

        objeto.setId_usuario(rs.getInt("id_usuario"));

        Timestamp ts_fecha_creacion = rs.getTimestamp("fecha_creacion");

        objeto.setFecha_creacion(
                ts_fecha_creacion == null
                        ? null
                        : ts_fecha_creacion.toLocalDateTime()
        );

        objeto.setContrasena(rs.getString("contrasena"));
        objeto.setId_rol(rs.getInt("id_rol"));
        objeto.setId_cliente(rs.getInt("id_cliente"));
        objeto.setEstado(rs.getString("estado"));

        return objeto;
    }
}
