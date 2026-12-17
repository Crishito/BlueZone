// Comprobar si el usuario es administrador
export const esAdministrador = (usuario) => {
    return usuario?.activo === true &&
        usuario.rol === "administrador";
};

// Comprobar si puede gestionar una sucursal
export const puedeGestionarSucursal = (usuario, idSucursal) => {

    if (!usuario || !usuario.activo) {
        return false;
    }

    return esAdministrador(usuario) ||
        (
            usuario.rol === "usuario" &&
            usuario.idSucursal === idSucursal
        );
};

// Obtener las sucursales activas
export const obtenerSucursalesActivas = (sucursales) => {

    return sucursales.filter(item =>
        item.activo === true
    );
};

// Filtrar las sucursales que puede administrar
export const obtenerSucursalesPermitidas = (usuario, sucursales) => {

    return sucursales.filter(item =>
        item.activo === true &&
        puedeGestionarSucursal(usuario, item.id)
    );
};

// Filtrar los movimientos relacionados con el usuario
export const obtenerMovimientosPermitidos = (usuario, movimientos) => {

    if (!usuario || !usuario.activo) {
        return [];
    }

    if (esAdministrador(usuario)) {
        return movimientos;
    }

    return movimientos.filter(item =>
        usuario.rol === "usuario" &&
        (
            item.idOrigen === usuario.idSucursal ||
            item.idDestino === usuario.idSucursal
        )
    );
};