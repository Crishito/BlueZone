import {
    collection,
    onSnapshot,
    doc,
    getDocsFromServer,
    query,
    where,
    runTransaction,
    serverTimestamp
} from 'firebase/firestore';

import { db, auth } from '../config/firebase';

import {
    puedeGestionarSucursal
} from './permisos';

// Consultar las sucursales en tiempo real
export const escucharSucursales = (actualizar, manejarError) => {

    return onSnapshot(
        collection(db, "sucursales"),

        consulta => {

            const sucursales = consulta.docs.map(
                documento => documento.data()
            );

            sucursales.sort((a, b) => a.id - b.id);

            actualizar(sucursales);
        },

        manejarError
    );
};

// Consultar los materiales en tiempo real
export const escucharMateriales = (actualizar, manejarError) => {

    return onSnapshot(
        collection(db, "materiales"),

        consulta => {

            const materiales = consulta.docs.map(
                documento => documento.data()
            );

            materiales.sort((a, b) =>
                String(a.id).localeCompare(
                    String(b.id),
                    undefined,
                    { numeric: true }
                )
            );

            actualizar(materiales);
        },

        manejarError
    );
};

// Consultar el historial general en tiempo real
export const escucharMovimientos = (actualizar, manejarError) => {

    return onSnapshot(
        collection(db, "movimientos"),

        consulta => {

            const movimientos = consulta.docs.map(documento => {

                const datos = documento.data();

                const fecha = datos.fecha?.toDate?.();

                return {
                    ...datos,
                    id: documento.id,

                    fecha: fecha
                        ? fecha.toLocaleString("es-EC", {
                            timeZone: "America/Guayaquil"
                        })
                        : "Pendiente",

                    fechaOrden: fecha
                        ? fecha.getTime()
                        : 0
                };
            });

            movimientos.sort(
                (a, b) => b.fechaOrden - a.fechaOrden
            );

            actualizar(movimientos);
        },

        manejarError
    );
};

// Validar cantidades enteras y no negativas
const stockValido = valor => {

    return Number.isSafeInteger(valor) &&
        valor >= 0;
};

// Validar los permisos según la sucursal
const validarPermiso = (documentoUsuario, idSucursal) => {

    if (!documentoUsuario.exists()) {
        throw new Error("Usuario no registrado");
    }

    const usuario = documentoUsuario.data();

    if (!puedeGestionarSucursal(usuario, idSucursal)) {
        throw new Error("Acceso no autorizado");
    }

    return usuario;
};

// Registrar entradas y consumos
export const registrarMovimientoFirebase = async (
    idMaterial,
    idSucursal,
    cantidad,
    tipo
) => {

    const usuario = auth.currentUser;

    if (!usuario) {
        throw new Error("Debe iniciar sesión");
    }

    if (!stockValido(cantidad) || cantidad === 0) {
        throw new Error("Cantidad inválida");
    }

    if (tipo !== "entrada" && tipo !== "consumo") {
        throw new Error("Operación inválida");
    }

    const referenciaUsuario = doc(
        db, "usuarios", usuario.uid
    );

    const referenciaMaterial = doc(
        db, "materiales", String(idMaterial)
    );

    const referenciaSucursal = doc(
        db, "sucursales", String(idSucursal)
    );

    const referenciaMovimiento = doc(
        collection(db, "movimientos")
    );

    return await runTransaction(db, async transaccion => {

        const documentoUsuario = await transaccion.get(
            referenciaUsuario
        );

        const documentoMaterial = await transaccion.get(
            referenciaMaterial
        );

        const documentoSucursal = await transaccion.get(
            referenciaSucursal
        );

        // Administrador o usuario de la sucursal correspondiente
        const datosUsuario = validarPermiso(
            documentoUsuario,
            idSucursal
        );

        if (
            !documentoSucursal.exists() ||
            documentoSucursal.data().activo !== true
        ) {
            throw new Error("Sucursal no disponible");
        }

        if (!documentoMaterial.exists()) {
            throw new Error("Material no encontrado");
        }

        const sucursal = documentoSucursal.data();
        const material = documentoMaterial.data();

        if (material.idSucursal !== idSucursal) {
            throw new Error("Material no autorizado");
        }

        const stockAnterior = material.cantidad;

        if (!stockValido(stockAnterior)) {
            throw new Error("Stock inválido");
        }

        if (
            tipo === "consumo" &&
            cantidad > stockAnterior
        ) {
            throw new Error("Stock insuficiente");
        }

        const stockActual = tipo === "entrada"
            ? stockAnterior + cantidad
            : stockAnterior - cantidad;

        if (!stockValido(stockActual)) {
            throw new Error("Cantidad inválida");
        }

        const nuevoMovimiento = {

            id: referenciaMovimiento.id,

            tipo: tipo === "entrada"
                ? "Entrada"
                : "Consumo",

            detalle: tipo === "entrada"
                ? "Entrada de material"
                : "Consumo de material",

            idMaterial: material.id,

            material: material.nombre,

            cantidad,

            idOrigen: tipo === "entrada"
                ? null
                : sucursal.id,

            idDestino: tipo === "entrada"
                ? sucursal.id
                : null,

            origen: tipo === "entrada"
                ? "Externo"
                : sucursal.nombre,

            destino: tipo === "entrada"
                ? sucursal.nombre
                : "Consumo interno",

            stockAnterior,

            stockActual,

            idUsuario: usuario.uid,

            usuario: datosUsuario.usuario,

            rolUsuario: datosUsuario.rol,

            fecha: serverTimestamp()
        };

        // Relacionar la actualización con su historial
        transaccion.update(referenciaMaterial, {

            cantidad: stockActual,

            ultimoMovimiento: referenciaMovimiento.id
        });

        transaccion.set(
            referenciaMovimiento,
            nuevoMovimiento
        );

        return {

            stockAnterior,

            stockActual,

            mensaje: "Movimiento correcto"
        };
    });
};

// Transferir materiales entre sucursales
export const transferirMaterialFirebase = async (
    idMaterial,
    idOrigen,
    idDestino,
    cantidad
) => {

    const usuario = auth.currentUser;

    if (!usuario) {
        throw new Error("Debe iniciar sesión");
    }

    if (idOrigen === idDestino) {
        throw new Error("Seleccione otra sucursal");
    }

    if (!stockValido(cantidad) || cantidad === 0) {
        throw new Error("Cantidad inválida");
    }

    const referenciaUsuario = doc(
        db, "usuarios", usuario.uid
    );

    const referenciaOrigen = doc(
        db, "sucursales", String(idOrigen)
    );

    const referenciaDestino = doc(
        db, "sucursales", String(idDestino)
    );

    const referenciaMaterialOrigen = doc(
        db, "materiales", String(idMaterial)
    );

    const referenciaMovimiento = doc(
        collection(db, "movimientos")
    );

    const consultaOrigen = await getDocsFromServer(
        query(
            collection(db, "materiales"),
            where("idSucursal", "==", idOrigen)
        )
    );

    const materialSeleccionado = consultaOrigen.docs.find(
        documento => documento.id === String(idMaterial)
    );

    if (!materialSeleccionado) {
        throw new Error("Material no encontrado");
    }

    const nombreNormalizado = materialSeleccionado
        .data()
        .nombre
        .trim()
        .toLowerCase();

    // Buscar el material en la sucursal receptora
    const consultaDestino = await getDocsFromServer(
        query(
            collection(db, "materiales"),
            where("idSucursal", "==", idDestino)
        )
    );

    const coincidencias = consultaDestino.docs.filter(
        documento =>
            documento.data().nombre.trim().toLowerCase() ===
            nombreNormalizado
    );

    if (coincidencias.length > 1) {
        throw new Error("Material duplicado en destino");
    }

    const materialEncontrado = coincidencias[0];

    const nuevoId =
        `${idDestino}_${encodeURIComponent(nombreNormalizado)}`;

    const referenciaMaterialDestino = materialEncontrado
        ? materialEncontrado.ref
        : doc(db, "materiales", nuevoId);

    return await runTransaction(db, async transaccion => {

        const documentoUsuario = await transaccion.get(
            referenciaUsuario
        );

        const documentoOrigen = await transaccion.get(
            referenciaOrigen
        );

        const documentoDestino = await transaccion.get(
            referenciaDestino
        );

        const documentoMaterialOrigen = await transaccion.get(
            referenciaMaterialOrigen
        );

        const documentoMaterialDestino = await transaccion.get(
            referenciaMaterialDestino
        );

        // El trabajador solamente transfiere desde su sucursal
        const datosUsuario = validarPermiso(
            documentoUsuario,
            idOrigen
        );

        if (
            !documentoOrigen.exists() ||
            !documentoDestino.exists()
        ) {
            throw new Error("Sucursal no encontrada");
        }

        const sucursalOrigen = documentoOrigen.data();
        const sucursalDestino = documentoDestino.data();

        if (
            sucursalOrigen.activo !== true ||
            sucursalDestino.activo !== true
        ) {
            throw new Error("Sucursal no disponible");
        }

        if (!documentoMaterialOrigen.exists()) {
            throw new Error("Material no encontrado");
        }

        const materialOrigen = documentoMaterialOrigen.data();

        if (
            materialOrigen.idSucursal !== idOrigen ||
            materialOrigen.nombre.trim().toLowerCase() !==
                nombreNormalizado
        ) {
            throw new Error("Material no autorizado");
        }

        const stockAnteriorOrigen = materialOrigen.cantidad;

        if (!stockValido(stockAnteriorOrigen)) {
            throw new Error("Stock inválido");
        }

        if (cantidad > stockAnteriorOrigen) {
            throw new Error("Stock insuficiente");
        }

        const materialDestino = documentoMaterialDestino.exists()
            ? documentoMaterialDestino.data()
            : null;

        if (
            materialDestino &&
            (
                materialDestino.idSucursal !== idDestino ||
                materialDestino.nombre.trim().toLowerCase() !==
                    nombreNormalizado
            )
        ) {
            throw new Error("Material de destino inválido");
        }

        const stockAnteriorDestino = materialDestino
            ? materialDestino.cantidad
            : 0;

        if (!stockValido(stockAnteriorDestino)) {
            throw new Error("Stock inválido");
        }

        const stockActualOrigen =
            stockAnteriorOrigen - cantidad;

        const stockActualDestino =
            stockAnteriorDestino + cantidad;

        if (!stockValido(stockActualDestino)) {
            throw new Error("Cantidad inválida");
        }

        // Descontar las unidades del inventario de origen
        transaccion.update(referenciaMaterialOrigen, {

            cantidad: stockActualOrigen,

            ultimoMovimiento: referenciaMovimiento.id
        });

        // Aumentar el stock del destino
        if (materialDestino) {

            transaccion.update(referenciaMaterialDestino, {

                cantidad: stockActualDestino,

                ultimoMovimiento: referenciaMovimiento.id
            });

        } else {

            transaccion.set(referenciaMaterialDestino, {

                id: referenciaMaterialDestino.id,

                idSucursal: idDestino,

                nombre: materialOrigen.nombre,

                descripcion: materialOrigen.descripcion,

                cantidad: stockActualDestino,

                ultimoMovimiento: referenciaMovimiento.id
            });
        }

        // Guardar el historial de ambas sucursales
        transaccion.set(referenciaMovimiento, {

            id: referenciaMovimiento.id,

            tipo: "Transferencia",

            detalle: "Transferencia entre sucursales",

            idMaterial: materialOrigen.id,

            idMaterialDestino: materialDestino
                ? materialDestino.id
                : referenciaMaterialDestino.id,

            material: materialOrigen.nombre,

            cantidad,

            idOrigen,

            idDestino,

            origen: sucursalOrigen.nombre,

            destino: sucursalDestino.nombre,

            stockAnteriorOrigen,

            stockActualOrigen,

            stockAnteriorDestino,

            stockActualDestino,

            idUsuario: usuario.uid,

            usuario: datosUsuario.usuario,

            rolUsuario: datosUsuario.rol,

            fecha: serverTimestamp()
        });

        return {

            stockActualOrigen,

            stockActualDestino,

            mensaje: "Transferencia correcta"
        };
    });
};

// Registrar materiales según la sucursal autorizada
export const registrarMaterialFirebase = async (
    idSucursal,
    nombre,
    descripcion,
    cantidad
) => {

    const usuario = auth.currentUser;

    if (!usuario) {
        throw new Error("Debe iniciar sesión");
    }

    const nombreMaterial = nombre.trim();
    const descripcionMaterial = descripcion.trim();

    if (!nombreMaterial || !descripcionMaterial) {
        throw new Error("Complete todos los campos");
    }

    if (
        nombreMaterial.length > 100 ||
        descripcionMaterial.length > 500
    ) {
        throw new Error("Nombre o descripción demasiado largos");
    }

    if (!Number.isSafeInteger(idSucursal) || idSucursal <= 0) {
        throw new Error("Sucursal inválida");
    }

    if (!stockValido(cantidad)) {
        throw new Error("Cantidad inválida");
    }

    const nombreNormalizado =
        nombreMaterial.toLowerCase();

    const consulta = await getDocsFromServer(
        query(
            collection(db, "materiales"),
            where("idSucursal", "==", idSucursal)
        )
    );

    const existeMaterial = consulta.docs.some(
        documento =>
            documento.data().nombre.trim().toLowerCase() ===
            nombreNormalizado
    );

    if (existeMaterial) {
        throw new Error(
            "El material ya existe en esta sucursal"
        );
    }

    const referenciaUsuario = doc(
        db, "usuarios", usuario.uid
    );

    const referenciaSucursal = doc(
        db, "sucursales", String(idSucursal)
    );

    const nuevoId =
        `${idSucursal}_${encodeURIComponent(nombreNormalizado)}`;

    const referenciaMaterial = doc(
        db, "materiales", nuevoId
    );

    const referenciaMovimiento = doc(
        collection(db, "movimientos")
    );

    return await runTransaction(db, async transaccion => {

        const documentoUsuario = await transaccion.get(
            referenciaUsuario
        );

        const documentoSucursal = await transaccion.get(
            referenciaSucursal
        );

        const documentoMaterial = await transaccion.get(
            referenciaMaterial
        );

        // Validar la sucursal que puede gestionar el usuario
        const datosUsuario = validarPermiso(
            documentoUsuario,
            idSucursal
        );

        if (
            !documentoSucursal.exists() ||
            documentoSucursal.data().activo !== true
        ) {
            throw new Error("Sucursal no disponible");
        }

        const sucursal = documentoSucursal.data();

        if (documentoMaterial.exists()) {

            throw new Error(
                "El material ya existe en esta sucursal"
            );
        }

        transaccion.set(referenciaMaterial, {

            id: referenciaMaterial.id,

            idSucursal,

            nombre: nombreMaterial,

            descripcion: descripcionMaterial,

            cantidad,

            ultimoMovimiento: referenciaMovimiento.id
        });

        transaccion.set(referenciaMovimiento, {

            id: referenciaMovimiento.id,

            tipo: "Entrada",

            detalle: "Registro de material",

            idMaterial: referenciaMaterial.id,

            material: nombreMaterial,

            cantidad,

            idOrigen: null,

            idDestino: idSucursal,

            origen: "Registro inicial",

            destino: sucursal.nombre,

            stockAnterior: 0,

            stockActual: cantidad,

            idUsuario: usuario.uid,

            usuario: datosUsuario.usuario,

            rolUsuario: datosUsuario.rol,

            fecha: serverTimestamp()
        });

        return {

            id: referenciaMaterial.id,

            mensaje: "Material registrado correctamente"
        };
    });
};