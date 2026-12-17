import { useState, useRef } from 'react';

import {
    View,
    Text,
    ScrollView,
    StyleSheet
} from 'react-native';

import Boton from '../components/Boton';
import Mensaje from '../components/Mensaje';

import { esAdministrador } from '../utils/permisos';

import {
    eliminarUsuarioFirebase
} from '../utils/eliminaciones';

import { colores } from '../styles/colores';

const Usuarios = ({
    navigation,
    usuarioActual,
    usuarios,
    sucursales
}) => {

    const [usuarioSeleccionado, setUsuarioSeleccionado] = useState(null);
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const ocupado = useRef(false);

    const administrador = esAdministrador(usuarioActual);

    const usuariosActivos = usuarios.filter(
        item => item.activo === true
    );

    const obtenerSucursal = idSucursal => {

        const sucursal = sucursales.find(
            item => item.id === idSucursal
        );

        return sucursal
            ? sucursal.nombre
            : "Sin sucursal asignada";
    };

    // Confirmar la eliminación lógica del usuario
    const confirmarEliminacion = async id => {

        if (ocupado.current) {
            return;
        }

        setMensaje("");
        setError(true);

        if (!administrador) {
            setMensaje("Acceso no autorizado");
            return;
        }

        const usuario = usuarios.find(
            item => item.id === id
        );

        if (!usuario || usuario.activo !== true) {
            setMensaje("Usuario no disponible");
            return;
        }

        if (
            usuario.rol === "administrador" ||
            usuario.id === usuarioActual.id
        ) {
            setMensaje("Cuenta administrativa protegida");
            return;
        }

        ocupado.current = true;
        setProcesando(true);

        try {

            const resultado = await eliminarUsuarioFirebase(id);

            setUsuarioSeleccionado(null);
            setError(false);
            setMensaje(resultado.mensaje);

        } catch (error) {

            console.log("Error al eliminar usuario:", error);

            setError(true);

            if (error.code === "permission-denied") {
                setMensaje("Acceso no autorizado");
            } else if (error.code === "unavailable") {
                setMensaje("Error de conexión");
            } else if (error.code) {
                setMensaje("Error al eliminar usuario");
            } else {
                setMensaje(error.message);
            }

        } finally {

            ocupado.current = false;
            setProcesando(false);
        }
    };

    if (!administrador) {

        return (
            <View style={styles.container}>
                <Mensaje
                    texto="Acceso no autorizado"
                    error
                />
            </View>
        );
    }

    return (

        <ScrollView
            contentContainerStyle={styles.container}
        >

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    Gestión de usuarios
                </Text>

                <Text style={styles.subtitulo}>
                    Administración de cuentas de acceso
                </Text>

                <View style={styles.resumen}>

                    <Text style={styles.labelTotal}>
                        Usuarios activos
                    </Text>

                    <Text style={styles.total}>
                        {usuariosActivos.length}
                    </Text>

                </View>

            </View>

            <View style={styles.contenido}>

                <View style={styles.botonRegistrar}>

                    <Boton
                        titulo="Registrar nuevo usuario"
                        onPress={() => {

                            if (!ocupado.current) {
                                navigation.navigate("RegistrarUsuario");
                            }
                        }}
                    />

                </View>

                <Mensaje
                    texto={mensaje}
                    error={error}
                />

                <Text style={styles.tituloLista}>
                    Usuarios registrados
                </Text>

                {usuarios.length === 0 && (

                    <Text style={styles.vacio}>
                        Sin usuarios registrados
                    </Text>

                )}

                {usuarios.map(item => (

                    <View
                        key={item.id}
                        style={styles.tarjeta}
                    >

                        <View style={styles.encabezado}>

                            <View style={styles.avatar}>

                                <Text style={styles.inicial}>
                                    {item.usuario.charAt(0).toUpperCase()}
                                </Text>

                            </View>

                            <View style={styles.informacion}>

                                <Text style={styles.nombre}>
                                    {item.usuario}
                                </Text>

                                <Text style={styles.rol}>

                                    {item.rol === "administrador"
                                        ? "Administrador"
                                        : "Usuario de sucursal"}

                                </Text>

                            </View>

                        </View>

                        <View style={styles.division} />

                        <Text style={styles.texto}>

                            <Text style={styles.label}>
                                Sucursal:
                            </Text>

                            {" "}

                            {item.rol === "administrador"
                                ? "Todas las sucursales"
                                : obtenerSucursal(item.idSucursal)}

                        </Text>

                        <View style={styles.estado}>

                            <Text style={styles.label}>
                                Estado:
                            </Text>

                            <Text style={[
                                styles.valorEstado,
                                {
                                    color: item.activo
                                        ? colores.correcto
                                        : colores.error
                                }
                            ]}>

                                {item.activo
                                    ? "Activo"
                                    : "Inactivo"}

                            </Text>

                        </View>

                        {/* Proteger la cuenta del administrador */}
                        {item.rol === "administrador" && (

                            <View style={styles.protegido}>

                                <Text style={styles.textoProtegido}>
                                    Cuenta administrativa protegida
                                </Text>

                            </View>

                        )}

                        {/* Eliminar únicamente usuarios activos */}
                        {item.rol === "usuario" &&
                            item.activo === true && (

                                <View style={styles.acciones}>

                                    {usuarioSeleccionado === item.id ? (

                                        <>

                                            <Text style={styles.confirmacion}>
                                                ¿Eliminar este usuario?
                                            </Text>

                                            <Text style={styles.aviso}>
                                                Perderá el acceso al sistema,
                                                pero se conservará su historial.
                                            </Text>

                                            <View style={styles.botones}>

                                                <View style={styles.boton}>

                                                    <Boton
                                                        titulo="Cancelar"
                                                        color={colores.secundario}
                                                        onPress={() => {

                                                            if (!ocupado.current) {
                                                                setUsuarioSeleccionado(null);
                                                            }
                                                        }}
                                                    />

                                                </View>

                                                <View style={styles.boton}>

                                                    <Boton
                                                        titulo={procesando
                                                            ? "Eliminando..."
                                                            : "Confirmar"}
                                                        color={colores.error}
                                                        onPress={() =>
                                                            confirmarEliminacion(item.id)
                                                        }
                                                    />

                                                </View>

                                            </View>

                                        </>

                                    ) : (

                                        <Boton
                                            titulo="Eliminar usuario"
                                            color={colores.error}
                                            onPress={() => {

                                                if (!ocupado.current) {

                                                    setUsuarioSeleccionado(item.id);
                                                    setMensaje("");
                                                }
                                            }}
                                        />

                                    )}

                                </View>

                            )}

                    </View>

                ))}

            </View>

        </ScrollView>
    );
};

export default Usuarios;

const styles = StyleSheet.create({

    container: {
        flexGrow: 1,
        backgroundColor: colores.fondo
    },

    cabecera: {
        backgroundColor: colores.oscuro,
        padding: 25,
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25
    },

    titulo: {
        fontSize: 26,
        fontWeight: 'bold',
        color: colores.blanco
    },

    subtitulo: {
        fontSize: 15,
        color: colores.seleccionado,
        marginTop: 8
    },

    resumen: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderRadius: 14,
        backgroundColor: colores.primario,
        marginTop: 20,
        padding: 15
    },

    labelTotal: {
        color: colores.blanco,
        fontSize: 15
    },

    total: {
        color: colores.blanco,
        fontSize: 30,
        fontWeight: 'bold'
    },

    contenido: {
        padding: 20
    },

    botonRegistrar: {
        marginBottom: 20
    },

    tituloLista: {
        fontSize: 20,
        color: colores.oscuro,
        fontWeight: 'bold',
        marginBottom: 15
    },

    tarjeta: {
        backgroundColor: colores.blanco,
        borderRadius: 18,
        padding: 20,
        marginBottom: 15,
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.10,
        shadowRadius: 5
    },

    encabezado: {
        flexDirection: 'row',
        alignItems: 'center'
    },

    avatar: {
        width: 55,
        height: 55,
        borderRadius: 30,
        backgroundColor: colores.seleccionado,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15
    },

    inicial: {
        color: colores.primario,
        fontSize: 25,
        fontWeight: 'bold'
    },

    informacion: {
        flex: 1
    },

    nombre: {
        color: colores.oscuro,
        fontSize: 17,
        fontWeight: 'bold'
    },

    rol: {
        color: colores.secundario,
        fontSize: 14,
        marginTop: 5
    },

    division: {
        height: 1,
        backgroundColor: colores.borde,
        marginVertical: 15
    },

    texto: {
        fontSize: 14,
        color: colores.texto
    },

    label: {
        fontWeight: 'bold',
        color: colores.oscuro,
        fontSize: 14
    },

    estado: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12
    },

    valorEstado: {
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 14
    },

    protegido: {
        padding: 12,
        borderRadius: 10,
        backgroundColor: colores.fondo,
        marginTop: 15
    },

    textoProtegido: {
        color: colores.primario,
        fontSize: 13,
        textAlign: 'center',
        fontWeight: 'bold'
    },

    acciones: {
        marginTop: 18
    },

    confirmacion: {
        color: colores.error,
        fontSize: 15,
        fontWeight: 'bold',
        textAlign: 'center'
    },

    aviso: {
        color: colores.secundario,
        fontSize: 13,
        textAlign: 'center',
        marginVertical: 12
    },

    botones: {
        flexDirection: 'row'
    },

    boton: {
        flex: 1,
        marginHorizontal: 4
    },

    vacio: {
        textAlign: 'center',
        color: colores.secundario,
        marginTop: 20
    }
});