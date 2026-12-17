import {
    collection,
    doc,
    query,
    where,
    getDocsFromServer,
    runTransaction
} from 'firebase/firestore';

import { db, auth } from '../config/firebase';

// Desactivar un usuario sin eliminar su historial
export const eliminarUsuarioFirebase = async (idUsuario) => {

    const administrador = auth.currentUser;

    if (!administrador) {
        throw new Error("Debe iniciar sesión");
    }

    if (administrador.uid === idUsuario) {
        throw new Error("No puede eliminar su propia cuenta");
    }

    const referenciaAdministrador = doc(
        db, "usuarios", administrador.uid
    );

    const referenciaUsuario = doc(
        db, "usuarios", idUsuario
    );

    return await runTransaction(db, async transaccion => {

        const documentoAdministrador = await transaccion.get(
            referenciaAdministrador
        );

        const documentoUsuario = await transaccion.get(
            referenciaUsuario
        );

        if (
            !documentoAdministrador.exists() ||
            documentoAdministrador.data().rol !== "administrador" ||
            documentoAdministrador.data().activo !== true
        ) {
            throw new Error("Acceso no autorizado");
        }

        if (!documentoUsuario.exists()) {
            throw new Error("Usuario no encontrado");
        }

        const usuario = documentoUsuario.data();

        // Proteger las cuentas administrativas
        if (usuario.rol !== "usuario") {
            throw new Error("No puede eliminar al administrador");
        }

        if (usuario.activo !== true) {
            throw new Error("El usuario ya está inactivo");
        }

        // Eliminación lógica
        transaccion.update(referenciaUsuario, {
            activo: false
        });

        return {
            correcto: true,
            mensaje: "Usuario eliminado correctamente"
        };
    });
};

// Desactivar una sucursal y sus usuarios
export const eliminarSucursalFirebase = async (idSucursal) => {

    const administrador = auth.currentUser;

    if (!administrador) {
        throw new Error("Debe iniciar sesión");
    }

    if (!Number.isSafeInteger(idSucursal) || idSucursal <= 0) {
        throw new Error("Sucursal inválida");
    }

    const referenciaAdministrador = doc(
        db, "usuarios", administrador.uid
    );

    const referenciaSucursal = doc(
        db, "sucursales", String(idSucursal)
    );

    // Consultar los materiales de la sucursal
    const consultaMateriales = await getDocsFromServer(
        query(
            collection(db, "materiales"),
            where("idSucursal", "==", idSucursal)
        )
    );

    const tieneStock = consultaMateriales.docs.some(
        documento => documento.data().cantidad !== 0
    );

    if (tieneStock) {
        throw new Error(
            "No puede eliminar una sucursal con stock disponible"
        );
    }

    // Consultar los usuarios asignados a la sucursal
    const consultaUsuarios = await getDocsFromServer(
        query(
            collection(db, "usuarios"),
            where("idSucursal", "==", idSucursal)
        )
    );

    return await runTransaction(db, async transaccion => {

        const documentoAdministrador = await transaccion.get(
            referenciaAdministrador
        );

        const documentoSucursal = await transaccion.get(
            referenciaSucursal
        );

        if (
            !documentoAdministrador.exists() ||
            documentoAdministrador.data().rol !== "administrador" ||
            documentoAdministrador.data().activo !== true
        ) {
            throw new Error("Acceso no autorizado");
        }

        if (!documentoSucursal.exists()) {
            throw new Error("Sucursal no encontrada");
        }

        if (documentoSucursal.data().activo !== true) {
            throw new Error("La sucursal ya está inactiva");
        }

        // Comprobar nuevamente las cantidades conocidas
        for (const documento of consultaMateriales.docs) {

            const material = await transaccion.get(
                documento.ref
            );

            if (
                material.exists() &&
                material.data().cantidad !== 0
            ) {
                throw new Error(
                    "La sucursal tiene stock disponible"
                );
            }
        }

        const usuariosParaDesactivar = [];

        // Verificar los usuarios antes de realizar escrituras
        for (const documento of consultaUsuarios.docs) {

            const usuario = await transaccion.get(
                documento.ref
            );

            if (
                usuario.exists() &&
                usuario.data().rol === "usuario" &&
                usuario.data().idSucursal === idSucursal &&
                usuario.data().activo === true
            ) {
                usuariosParaDesactivar.push(usuario.ref);
            }
        }

        // Desactivar la sucursal
        transaccion.update(referenciaSucursal, {
            activo: false
        });

        // Desactivar los usuarios relacionados
        usuariosParaDesactivar.forEach(referencia => {

            transaccion.update(referencia, {
                activo: false
            });
        });

        return {
            correcto: true,
            usuariosDesactivados: usuariosParaDesactivar.length,
            mensaje: "Sucursal eliminada correctamente"
        };
    });
};