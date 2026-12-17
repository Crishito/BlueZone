import { useState, useRef } from 'react';

import {
    View,
    Text,
    Image,
    ScrollView,
    StyleSheet
} from 'react-native';

import {
    SafeAreaView
} from 'react-native-safe-area-context';

import {
    signInWithEmailAndPassword,
    signOut
} from 'firebase/auth';

import {
    doc,
    getDocFromServer
} from 'firebase/firestore';

import { auth, db } from '../config/firebase';

import Boton from '../components/Boton';
import CampoTexto from '../components/CampoTexto';
import Mensaje from '../components/Mensaje';

import { colores } from '../styles/colores';

const Login = ({ iniciarSesion }) => {

    const [usuario, setUsuario] = useState("");
    const [contrasena, setContrasena] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [cargando, setCargando] = useState(false);

    const ocupado = useRef(false);

    const validarLogin = async () => {

        if (ocupado.current) {
            return;
        }

        const nombreUsuario = usuario.trim().toLowerCase();

        if (!nombreUsuario || !contrasena.trim()) {

            setMensaje("Complete los campos");
            return;
        }

        ocupado.current = true;

        setCargando(true);
        setMensaje("");

        try {

            // Convertir el usuario en nuestro correo interno
            const correo = nombreUsuario + "@bluezone.com";

            const credenciales = await signInWithEmailAndPassword(
                auth,
                correo,
                contrasena
            );

            const uid = credenciales.user.uid;

            // Consultar el perfil del usuario autenticado
            const documento = await getDocFromServer(
                doc(db, "usuarios", uid)
            );

            if (!documento.exists()) {

                throw new Error("Usuario no registrado");
            }

            const datosUsuario = documento.data();

            // Impedir el ingreso de usuarios eliminados
            if (datosUsuario.activo !== true) {

                throw new Error("Usuario inactivo");
            }

            // Permitir únicamente los roles definidos
            if (
                datosUsuario.rol !== "administrador" &&
                datosUsuario.rol !== "usuario"
            ) {

                throw new Error("Rol no autorizado");
            }

            // Comprobar la sucursal asignada al trabajador
            if (datosUsuario.rol === "usuario") {

                if (
                    !Number.isSafeInteger(datosUsuario.idSucursal) ||
                    datosUsuario.idSucursal <= 0
                ) {

                    throw new Error("Usuario sin sucursal asignada");
                }

                const documentoSucursal = await getDocFromServer(
                    doc(
                        db,
                        "sucursales",
                        String(datosUsuario.idSucursal)
                    )
                );

                if (
                    !documentoSucursal.exists() ||
                    documentoSucursal.data().activo !== true
                ) {

                    throw new Error("Sucursal no disponible");
                }
            }

            // Enviar los datos del usuario a la navegación
            iniciarSesion({

                id: uid,

                usuario: datosUsuario.usuario,

                rol: datosUsuario.rol,

                idSucursal: datosUsuario.idSucursal,

                activo: datosUsuario.activo
            });

            setContrasena("");

        } catch (error) {

            console.log(
                "Error de inicio de sesión:",
                error.code || error.message
            );

            try {

                await signOut(auth);

            } catch (errorSesion) {

                console.log(
                    "Error al cerrar sesión:",
                    errorSesion.code
                );
            }

            if (
                error.code === "auth/network-request-failed" ||
                error.code === "unavailable"
            ) {

                setMensaje("Error de conexión");

            } else if (error.code === "permission-denied") {

                setMensaje("Acceso no autorizado");

            } else if (error.code === "auth/too-many-requests") {

                setMensaje("Demasiados intentos");

            } else if (error.code) {

                setMensaje("Credenciales incorrectas");

            } else {

                setMensaje(error.message);
            }

        } finally {

            ocupado.current = false;
            setCargando(false);
        }
    };

    return (

        <SafeAreaView style={styles.areaSegura}>

            <ScrollView
                contentContainerStyle={styles.container}
                keyboardShouldPersistTaps="handled"
            >

                <View style={styles.cabecera}>

                    <Image
                        source={require('../../assets/logo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />

                    <Text style={styles.marca}>
                        BLUE ZONE
                    </Text>

                    <Text style={styles.subtitulo}>
                        Gestión y Control de Inventario
                    </Text>

                </View>

                <View style={styles.contenido}>

                    <View style={styles.tarjeta}>

                        <Text style={styles.titulo}>
                            Iniciar sesión
                        </Text>

                        <Text style={styles.label}>
                            Usuario
                        </Text>

                        <CampoTexto
                            placeholder="Usuario"
                            value={usuario}
                            autoCapitalize="none"
                            onChangeText={texto => {

                                if (!ocupado.current) {

                                    setUsuario(texto);
                                    setMensaje("");
                                }
                            }}
                        />

                        <Text style={styles.label}>
                            Contraseña
                        </Text>

                        <CampoTexto
                            placeholder="Contraseña"
                            value={contrasena}
                            autoCapitalize="none"
                            secureTextEntry={true}
                            onChangeText={texto => {

                                if (!ocupado.current) {

                                    setContrasena(texto);
                                    setMensaje("");
                                }
                            }}
                        />

                        <Boton
                            titulo={cargando
                                ? "Iniciando sesión..."
                                : "Iniciar sesión"}
                            onPress={validarLogin}
                        />

                        <Mensaje
                            texto={mensaje}
                            error={true}
                        />

                    </View>

                </View>

            </ScrollView>

        </SafeAreaView>
    );
};

export default Login;

const styles = StyleSheet.create({

    areaSegura: {
        flex: 1,
        backgroundColor: colores.oscuro
    },

    container: {
        flexGrow: 1,
        backgroundColor: colores.oscuro
    },

    cabecera: {
        flex: 4,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20
    },

    logo: {
        width: 200,
        height: 200
    },

    marca: {
        color: colores.celeste,
        fontSize: 32,
        fontWeight: 'bold',
        letterSpacing: 4,
        textAlign: 'center'
    },

    subtitulo: {
        color: colores.seleccionado,
        fontSize: 14,
        textAlign: 'center',
        marginTop: 10
    },

    contenido: {
        flex: 6,
        backgroundColor: colores.fondo,
        borderTopLeftRadius: 30,
        borderTopRightRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 25
    },

    tarjeta: {
        width: '100%',
        maxWidth: 400,
        backgroundColor: colores.blanco,
        borderRadius: 20,
        padding: 25,
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.15,
        shadowRadius: 5
    },

    titulo: {
        fontSize: 24,
        fontWeight: 'bold',
        color: colores.oscuro,
        textAlign: 'center',
        marginBottom: 25
    },

    label: {
        fontSize: 15,
        fontWeight: 'bold',
        color: colores.oscuro,
        marginBottom: 8
    }
});