import { useState, useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';

import TabNavigator from './TabNavigator';

import Splash from '../screens/Splash';
import Login from '../screens/Login';
import Inventario from '../screens/Inventario';
import Transferencia from '../screens/Transferencia';
import RegistrarSucursal from '../screens/RegistrarSucursal';
import RegistrarUsuario from '../screens/RegistrarUsuario';

import Boton from '../components/Boton';
import Mensaje from '../components/Mensaje';

import { auth, db } from '../config/firebase';

import {
    escucharSucursales,
    escucharMateriales,
    escucharMovimientos
} from '../utils/serviciosFirebase';

import { escucharUsuarios } from '../utils/gestionUsuarios';
import { escucharMovimientosSucursal } from '../utils/consultasUsuario';

import {
    esAdministrador,
    obtenerSucursalesActivas,
    puedeGestionarSucursal
} from '../utils/permisos';

import { colores } from '../styles/colores';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {

    const [mostrarSplash, setMostrarSplash] = useState(true);
    const [usuarioActual, setUsuarioActual] = useState(null);

    const [usuarios, setUsuarios] = useState([]);
    const [sucursales, setSucursales] = useState([]);
    const [materiales, setMateriales] = useState([]);
    const [movimientos, setMovimientos] = useState([]);

    const [usuariosCargados, setUsuariosCargados] = useState(false);
    const [sucursalesCargadas, setSucursalesCargadas] = useState(false);
    const [materialesCargados, setMaterialesCargados] = useState(false);
    const [movimientosCargados, setMovimientosCargados] = useState(false);

    const [mensaje, setMensaje] = useState("");

    const cerrandoSesion = useRef(false);

    const administrador = esAdministrador(usuarioActual);

    const sucursalesActivas = obtenerSucursalesActivas(sucursales);

    const limpiarDatos = () => {

        setUsuarios([]);
        setSucursales([]);
        setMateriales([]);
        setMovimientos([]);

        setUsuariosCargados(false);
        setSucursalesCargadas(false);
        setMaterialesCargados(false);
        setMovimientosCargados(false);

        setMensaje("");
    };

    const iniciarSesion = usuario => {

        limpiarDatos();
        setUsuarioActual(usuario);
    };

    // Cerrar la sesión de Firebase
    const cerrarSesion = async () => {

        if (cerrandoSesion.current) {
            return;
        }

        cerrandoSesion.current = true;

        try {

            await signOut(auth);

            setUsuarioActual(null);
            limpiarDatos();

        } catch (error) {

            console.log("Error al cerrar sesión:", error.code);
            setMensaje("Error al cerrar sesión");

        } finally {

            cerrandoSesion.current = false;
        }
    };

    // Detectar cambios en la autenticación
    useEffect(() => {

        const cancelar = onAuthStateChanged(auth, usuario => {

            if (!usuario) {

                setUsuarioActual(null);
                limpiarDatos();
            }
        });

        return cancelar;

    }, []);

    // Comprobar que el perfil continúe autorizado
    useEffect(() => {

        if (!usuarioActual) {
            return;
        }

        const referencia = doc(
            db, "usuarios", usuarioActual.id
        );

        const cancelarPerfil = onSnapshot(
            referencia,
            { includeMetadataChanges: true },

            documento => {

                if (documento.metadata.fromCache) {
                    return;
                }

                if (!documento.exists()) {

                    cerrarSesion();
                    return;
                }

                const datos = documento.data();

                if (
                    datos.activo !== true ||
                    datos.rol !== usuarioActual.rol ||
                    datos.idSucursal !== usuarioActual.idSucursal
                ) {

                    cerrarSesion();
                }
            },

            error => {

                console.log("Error de perfil:", error.code);
                setMensaje("No se pudo comprobar el acceso");
            }
        );

        return cancelarPerfil;

    }, [usuarioActual]);

    // Consultar las colecciones según los permisos
    useEffect(() => {

        if (!usuarioActual) {
            return;
        }

        let vigente = true;

        setMensaje("");

        setUsuariosCargados(false);
        setSucursalesCargadas(false);
        setMaterialesCargados(false);
        setMovimientosCargados(false);

        const manejarError = error => {

            if (!vigente) {
                return;
            }

            console.log("Error de Firebase:", error.code);
            setMensaje("Error al consultar Firebase");
        };

        const cancelarSucursales = escucharSucursales(

            datos => {

                if (!vigente) {
                    return;
                }

                if (!administrador) {

                    const sucursalAsignada = datos.find(item =>
                        item.id === usuarioActual.idSucursal &&
                        item.activo === true
                    );

                    if (!sucursalAsignada) {

                        cerrarSesion();
                        return;
                    }
                }

                setSucursales(datos);
                setSucursalesCargadas(true);
            },

            manejarError
        );

        const cancelarMateriales = escucharMateriales(

            datos => {

                if (vigente) {

                    setMateriales(datos);
                    setMaterialesCargados(true);
                }
            },

            manejarError
        );

        let cancelarUsuarios = () => {};

        // Solamente el administrador consulta todos los usuarios
        if (administrador) {

            cancelarUsuarios = escucharUsuarios(

                datos => {

                    if (vigente) {

                        setUsuarios(datos);
                        setUsuariosCargados(true);
                    }
                },

                manejarError
            );

        } else {

            setUsuarios([]);
            setUsuariosCargados(true);
        }

        const actualizarMovimientos = datos => {

            if (vigente) {

                setMovimientos(datos);
                setMovimientosCargados(true);
            }
        };

        // Consultar el historial general o por sucursal
        const cancelarMovimientos = administrador

            ? escucharMovimientos(
                actualizarMovimientos,
                manejarError
            )

            : escucharMovimientosSucursal(
                usuarioActual.idSucursal,
                actualizarMovimientos,
                manejarError
            );

        return () => {

            vigente = false;

            cancelarSucursales();
            cancelarMateriales();
            cancelarUsuarios();
            cancelarMovimientos();
        };

    }, [usuarioActual, administrador]);

    const datosCargados =
        usuariosCargados &&
        sucursalesCargadas &&
        materialesCargados &&
        movimientosCargados;

    return (

        <Stack.Navigator
            screenOptions={{
                headerStyle: {
                    backgroundColor: colores.oscuro
                },
                headerTintColor: colores.blanco,
                headerTitleStyle: {
                    fontWeight: 'bold'
                },
                headerTitleAlign: 'center',
                headerShadowVisible: false,
                contentStyle: {
                    backgroundColor: colores.fondo
                }
            }}
        >

            {mostrarSplash ? (

                <Stack.Screen
                    name="Splash"
                    options={{ headerShown: false }}
                >
                    {props => (
                        <Splash
                            {...props}
                            finalizarSplash={setMostrarSplash}
                        />
                    )}
                </Stack.Screen>

            ) : !usuarioActual ? (

                <Stack.Screen
                    name="Login"
                    options={{ headerShown: false }}
                >
                    {props => (
                        <Login
                            {...props}
                            iniciarSesion={iniciarSesion}
                        />
                    )}
                </Stack.Screen>

            ) : !datosCargados || mensaje ? (

                <Stack.Screen
                    name="CargandoDatos"
                    options={{ headerShown: false }}
                >
                    {() => (

                        <View style={styles.container}>

                            {!mensaje && (

                                <>

                                    <ActivityIndicator
                                        size="large"
                                        color={colores.primario}
                                    />

                                    <Text style={styles.texto}>
                                        Cargando información...
                                    </Text>

                                </>

                            )}

                            <Mensaje texto={mensaje} error />

                            <View style={styles.botonSalir}>

                                <Boton
                                    titulo="Cerrar sesión"
                                    color={colores.oscuro}
                                    onPress={cerrarSesion}
                                />

                            </View>

                        </View>

                    )}
                </Stack.Screen>

            ) : (

                <>

                    <Stack.Screen
                        name="Principal"
                        options={{ headerShown: false }}
                    >
                        {() => (

                            <TabNavigator
                                usuarioActual={usuarioActual}
                                usuarios={usuarios}
                                sucursales={sucursales}
                                materiales={materiales}
                                movimientos={movimientos}
                                cerrarSesion={cerrarSesion}
                            />

                        )}
                    </Stack.Screen>

                    <Stack.Screen
                        name="Inventario"
                        options={{ title: "Inventario" }}
                    >
                        {props => {

                            const sucursal = sucursalesActivas.find(
                                item => item.id ===
                                    props.route.params?.sucursal?.id
                            );

                            if (!sucursal) {

                                return (
                                    <View>
                                        <Mensaje
                                            texto="Sucursal no disponible"
                                            error
                                        />
                                    </View>
                                );
                            }

                            return (

                                <Inventario
                                    {...props}
                                    route={{
                                        ...props.route,
                                        params: {
                                            ...props.route.params,
                                            sucursal
                                        }
                                    }}
                                    usuarioActual={usuarioActual}
                                    materiales={materiales}
                                    soloLectura={
                                        !puedeGestionarSucursal(
                                            usuarioActual,
                                            sucursal.id
                                        )
                                    }
                                />

                            );
                        }}
                    </Stack.Screen>

                    {/* Transferencias autorizadas para ambos roles */}
                    <Stack.Screen
                        name="Transferencia"
                        options={{ title: "Transferencia" }}
                    >
                        {props => {

                            const sucursal = sucursalesActivas.find(
                                item => item.id ===
                                    props.route.params?.sucursal?.id
                            );

                            if (
                                !sucursal ||
                                !puedeGestionarSucursal(
                                    usuarioActual,
                                    sucursal.id
                                )
                            ) {

                                return (
                                    <View>
                                        <Mensaje
                                            texto="Acceso no autorizado"
                                            error
                                        />
                                    </View>
                                );
                            }

                            return (

                                <Transferencia
                                    {...props}
                                    route={{
                                        ...props.route,
                                        params: {
                                            ...props.route.params,
                                            sucursal
                                        }
                                    }}
                                    usuarioActual={usuarioActual}
                                    sucursales={sucursalesActivas}
                                    materiales={materiales}
                                />

                            );
                        }}
                    </Stack.Screen>

                    {/* Pantallas exclusivas del administrador */}
                    {administrador && (

                        <>

                            <Stack.Screen
                                name="RegistrarSucursal"
                                options={{
                                    title: "Registrar sucursal"
                                }}
                            >
                                {props => (

                                    <RegistrarSucursal
                                        {...props}
                                        usuarioActual={usuarioActual}
                                        sucursales={sucursales}
                                    />

                                )}
                            </Stack.Screen>

                            <Stack.Screen
                                name="RegistrarUsuario"
                                options={{
                                    title: "Registrar usuario"
                                }}
                            >
                                {props => (

                                    <RegistrarUsuario
                                        {...props}
                                        usuarioActual={usuarioActual}
                                        usuarios={usuarios}
                                        sucursales={sucursalesActivas}
                                    />

                                )}
                            </Stack.Screen>

                        </>

                    )}

                </>

            )}

        </Stack.Navigator>
    );
};

export default AppNavigator;

const styles = StyleSheet.create({

    container: {
        flex: 1,
        backgroundColor: colores.fondo,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 25
    },

    texto: {
        fontSize: 16,
        color: colores.oscuro,
        fontWeight: 'bold',
        marginTop: 20
    },

    botonSalir: {
        width: '100%',
        maxWidth: 350,
        marginTop: 25
    }
});