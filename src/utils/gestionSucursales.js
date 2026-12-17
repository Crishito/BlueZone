import {
    collection,
    doc,
    getDocsFromServer,
    runTransaction
} from 'firebase/firestore';

import { db, auth } from '../config/firebase';

// Registrar una nueva sucursal en Firebase
export const registrarSucursalFirebase = async (
    nombre,
    ubicacion
) => {

    const usuario = auth.currentUser;

    if (!usuario) {
        throw new Error("Debe iniciar sesión");
    }

    const nombreSucursal = nombre.trim();
    const ubicacionSucursal = ubicacion.trim();

    if (!nombreSucursal || !ubicacionSucursal) {
        throw new Error("Complete todos los campos");
    }

    if (
        nombreSucursal.length > 100 ||
        ubicacionSucursal.length > 200
    ) {
        throw new Error("Nombre o ubicación demasiado largos");
    }

    // Consultar las sucursales registradas en Firebase
    const consulta = await getDocsFromServer(
        collection(db, "sucursales")
    );

    const sucursales = consulta.docs.map(
        documento => documento.data()
    );

    // Validar nombres repetidos, incluyendo sucursales inactivas
    const existeSucursal = sucursales.some(item =>
        item.nombre.trim().toLowerCase() ===
        nombreSucursal.toLowerCase()
    );

    if (existeSucursal) {
        throw new Error("La sucursal ya existe");
    }

    // Obtener el identificador más alto
    const ultimoId = sucursales.reduce(
        (mayor, item) => Math.max(mayor, item.id),
        0
    );

    const referenciaUsuario = doc(
        db, "usuarios", usuario.uid
    );

    const referenciaContador = doc(
        db, "configuracion", "sucursales"
    );

    return await runTransaction(db, async transaccion => {

        const documentoUsuario = await transaccion.get(
            referenciaUsuario
        );

        const documentoContador = await transaccion.get(
            referenciaContador
        );

        if (!documentoUsuario.exists()) {
            throw new Error("Usuario no registrado");
        }

        const datosUsuario = documentoUsuario.data();

        // Solamente el administrador puede registrar sucursales
        if (
            datosUsuario.activo !== true ||
            datosUsuario.rol !== "administrador"
        ) {
            throw new Error("Acceso no autorizado");
        }

        const contadorActual = documentoContador.exists()
            ? documentoContador.data().ultimoId
            : ultimoId;

        // Evitar conflictos entre registros simultáneos
        if (contadorActual !== ultimoId) {
            throw new Error(
                "Los datos cambiaron. Intente nuevamente"
            );
        }

        const nuevoId = contadorActual + 1;

        if (!Number.isSafeInteger(nuevoId)) {
            throw new Error("Identificador inválido");
        }

        const referenciaSucursal = doc(
            db, "sucursales", String(nuevoId)
        );

        const documentoSucursal = await transaccion.get(
            referenciaSucursal
        );

        if (documentoSucursal.exists()) {
            throw new Error("Intente nuevamente");
        }

        const nuevaSucursal = {

            id: nuevoId,

            nombre: nombreSucursal,

            ubicacion: ubicacionSucursal,

            activo: true
        };

        // Guardar la sucursal y actualizar el contador
        transaccion.set(
            referenciaSucursal,
            nuevaSucursal
        );

        transaccion.set(referenciaContador, {
            ultimoId: nuevoId
        });

        return {
            id: nuevoId,
            mensaje: "Sucursal registrada correctamente"
        };
    });
};