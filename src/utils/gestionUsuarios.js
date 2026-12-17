import {
    initializeApp,
    deleteApp
} from 'firebase/app';

import {
    initializeAuth,
    inMemoryPersistence,
    createUserWithEmailAndPassword,
    deleteUser,
    signOut
} from 'firebase/auth';

import {
    collection,
    doc,
    getDocsFromServer,
    getDocFromServer,
    onSnapshot,
    runTransaction
} from 'firebase/firestore';

import app, { db, auth } from '../config/firebase';

// Consultar los usuarios en tiempo real
export const escucharUsuarios = (actualizar, manejarError) => {

    return onSnapshot(
        collection(db, "usuarios"),

        consulta => {

            const usuarios = consulta.docs.map(documento => ({
                ...documento.data(),
                id: documento.id
            }));

            usuarios.sort((a, b) => {

                if (a.rol !== b.rol) {

                    return a.rol === "administrador"
                        ? -1
                        : 1;
                }

                return a.usuario.localeCompare(b.usuario);
            });

            actualizar(usuarios);
        },

        manejarError
    );
};

// Registrar un nuevo usuario con Firebase Authentication
export const registrarUsuarioFirebase = async (
    nombre,
    contrasena,
    idSucursal
) => {

    const administrador = auth.currentUser;

    if (!administrador) {
        throw new Error("Debe iniciar sesión");
    }

    const nombreUsuario = nombre.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,40}$/.test(nombreUsuario)) {

        throw new Error(
            "Usuario inválido. Utilice letras, números o guion bajo"
        );
    }

    if (contrasena.length < 8) {
        throw new Error("La contraseña debe tener mínimo 8 caracteres");
    }

    if (!Number.isSafeInteger(idSucursal) || idSucursal <= 0) {
        throw new Error("Seleccione sucursal");
    }

    const referenciaAdministrador = doc(
        db, "usuarios", administrador.uid
    );

    const referenciaSucursal = doc(
        db, "sucursales", String(idSucursal)
    );

    const documentoAdministrador = await getDocFromServer(
        referenciaAdministrador
    );

    // Comprobar los permisos antes de crear la cuenta
    if (
        !documentoAdministrador.exists() ||
        documentoAdministrador.data().rol !== "administrador" ||
        documentoAdministrador.data().activo !== true
    ) {
        throw new Error("Acceso no autorizado");
    }

    const documentoSucursal = await getDocFromServer(
        referenciaSucursal
    );

    if (
        !documentoSucursal.exists() ||
        documentoSucursal.data().activo !== true
    ) {
        throw new Error("Sucursal no disponible");
    }

    const consultaUsuarios = await getDocsFromServer(
        collection(db, "usuarios")
    );

    // Evitar usuarios duplicados, incluyendo los inactivos
    const existeUsuario = consultaUsuarios.docs.some(documento =>
        documento.data().usuario.trim().toLowerCase() ===
        nombreUsuario
    );

    if (existeUsuario) {
        throw new Error("El usuario ya existe");
    }

    // Convertir el nombre de usuario en un correo interno
    const correo = nombreUsuario + "@bluezone.com";

    let appSecundaria = null;
    let authSecundario = null;
    let nuevoUsuario = null;

    let guardado = false;
    let intentoGuardar = false;

    try {

        // Crear una instancia independiente de Firebase
        appSecundaria = initializeApp(
            app.options,
            "RegistroUsuario_" + Date.now()
        );

        authSecundario = initializeAuth(
            appSecundaria,
            {
                persistence: inMemoryPersistence
            }
        );

        // Crear la cuenta sin cerrar la sesión del administrador
        const credenciales = await createUserWithEmailAndPassword(
            authSecundario,
            correo,
            contrasena
        );

        nuevoUsuario = credenciales.user;

        if (auth.currentUser?.uid !== administrador.uid) {
            throw new Error("La sesión del administrador cambió");
        }

        const referenciaUsuario = doc(
            db, "usuarios", nuevoUsuario.uid
        );

        intentoGuardar = true;

        await runTransaction(db, async transaccion => {

            const perfilAdministrador = await transaccion.get(
                referenciaAdministrador
            );

            const sucursal = await transaccion.get(
                referenciaSucursal
            );

            if (
                !perfilAdministrador.exists() ||
                perfilAdministrador.data().rol !== "administrador" ||
                perfilAdministrador.data().activo !== true
            ) {
                throw new Error("Acceso no autorizado");
            }

            if (
                !sucursal.exists() ||
                sucursal.data().activo !== true
            ) {
                throw new Error("Sucursal no disponible");
            }

            // Guardar únicamente los datos del perfil
            transaccion.set(referenciaUsuario, {

                usuario: nombreUsuario,

                rol: "usuario",

                idSucursal,

                activo: true
            });
        });

        guardado = true;

        return {
            id: nuevoUsuario.uid,
            mensaje: "Usuario registrado correctamente"
        };

    } catch (error) {

        // Intentar eliminar una cuenta que no pudo registrarse
        if (nuevoUsuario && !guardado) {

            let perfilAusente = !intentoGuardar;

            if (intentoGuardar) {

                try {

                    const perfil = await getDocFromServer(
                        doc(db, "usuarios", nuevoUsuario.uid)
                    );

                    if (perfil.exists()) {

                        guardado = true;

                        return {
                            id: nuevoUsuario.uid,
                            mensaje: "Usuario registrado correctamente"
                        };
                    }

                    perfilAusente = true;

                } catch {

                    throw new Error(
                        "No se pudo verificar el registro. Revise Firebase antes de reintentar"
                    );
                }
            }

            if (perfilAusente) {

                try {

                    await deleteUser(nuevoUsuario);

                } catch (errorEliminar) {

                    console.log(
                        "Error al eliminar cuenta incompleta:",
                        errorEliminar.code
                    );

                    throw new Error(
                        "Registro incompleto. Revise Authentication"
                    );
                }
            }
        }

        throw error;

    } finally {

        // Finalizar únicamente la autenticación secundaria
        if (authSecundario) {

            try {

                await signOut(authSecundario);

            } catch (error) {

                console.log(
                    "Error al cerrar sesión secundaria:",
                    error.code
                );
            }
        }

        if (appSecundaria) {

            try {

                await deleteApp(appSecundaria);

            } catch (error) {

                console.log(
                    "Error al liberar instancia:",
                    error.code
                );
            }
        }
    }
};