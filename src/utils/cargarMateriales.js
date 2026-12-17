import {
    collection,
    getDocsFromServer,
    doc,
    getDoc,
    writeBatch
} from "firebase/firestore";

import { db, auth } from "../config/firebase";
import { materialesIniciales } from "./materiales";

export const cargarMateriales = async () => {

    // Verificar que exista una sesión en Firebase
    const usuario = auth.currentUser;

    if (!usuario) {
        throw new Error("Debe iniciar sesión");
    }

    // Comprobar los permisos del administrador
    const referenciaUsuario = doc(db, "usuarios", usuario.uid);

    const documentoUsuario = await getDoc(referenciaUsuario);

    if (!documentoUsuario.exists()) {
        throw new Error("Usuario no registrado");
    }

    const datosUsuario = documentoUsuario.data();

    if (
        datosUsuario.rol !== "administrador" ||
        datosUsuario.activo !== true
    ) {
        throw new Error("Acceso no autorizado");
    }

    // Consultar los materiales existentes en Firebase
    const consulta = await getDocsFromServer(
        collection(db, "materiales")
    );

    const idsExistentes = consulta.docs.map(item => item.id);

    // Evitar que se vuelvan a registrar materiales existentes
    const materialesPendientes = materialesIniciales.filter(
        item => !idsExistentes.includes(String(item.id))
    );

    if (materialesPendientes.length === 0) {

        return {
            registrados: 0,
            existentes: consulta.size,
            mensaje: "Los materiales ya están registrados"
        };
    }

    // Preparar la escritura de los materiales
    const lote = writeBatch(db);

    materialesPendientes.forEach(material => {

        const referencia = doc(
            db,
            "materiales",
            String(material.id)
        );

        lote.set(referencia, material);
    });

    // Guardar todos los materiales pendientes
    await lote.commit();

    console.log(
        "Materiales registrados:",
        materialesPendientes.length
    );

    return {
        registrados: materialesPendientes.length,
        existentes: consulta.size,
        mensaje: "Materiales registrados correctamente"
    };
};