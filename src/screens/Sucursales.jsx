import { useState, useRef } from 'react';

import {
    View,
    Text,
    ScrollView,
    StyleSheet,
    TouchableOpacity
} from 'react-native';

import Boton from '../components/Boton';
import BotonExcel from '../components/BotonExcel';
import Mensaje from '../components/Mensaje';

import { esAdministrador } from '../utils/permisos';
import { exportarInventario } from '../utils/reportes';

import {
    eliminarSucursalFirebase
} from '../utils/eliminaciones';

import { colores } from '../styles/colores';

const Sucursales = ({
    navigation,
    usuarioActual,
    sucursales,
    materiales,
    soloLectura = false
}) => {

    const administrador = esAdministrador(usuarioActual);

    const [sucursalSeleccionada, setSucursalSeleccionada] = useState(null);
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const ocupado = useRef(false);

    // Exportar el inventario general
    const generarExcel = async () => {

        if (!administrador) {
            throw new Error("Acceso no autorizado");
        }

        await exportarInventario(
            usuarioActual,
            materiales,
            sucursales
        );
    };

    // Eliminar lógicamente una sucursal
    const confirmarEliminacion = async id => {

        if (ocupado.current) {
            return;
        }

        setError(true);
        setMensaje("");

        if (!administrador || soloLectura) {
            setMensaje("Acceso no autorizado");
            return;
        }

        const sucursal = sucursales.find(
            item => item.id === id
        );

        if (!sucursal || sucursal.activo !== true) {
            setMensaje("Sucursal no disponible");
            return;
        }

        // Impedir la eliminación si existen materiales disponibles
        const tieneStock = materiales.some(item =>
            item.idSucursal === id &&
            item.cantidad !== 0
        );

        if (tieneStock) {

            setMensaje(
                "No puede eliminar una sucursal con stock disponible"
            );

            setSucursalSeleccionada(null);

            return;
        }

        ocupado.current = true;
        setProcesando(true);

        try {

            const resultado = await eliminarSucursalFirebase(id);

            setSucursalSeleccionada(null);
            setError(false);

            setMensaje(
                resultado.mensaje +
                "\nUsuarios desactivados: " +
                resultado.usuariosDesactivados
            );

        } catch (error) {

            console.log("Error al eliminar sucursal:", error);

            setError(true);

            if (error.code === "permission-denied") {
                setMensaje("Acceso no autorizado");
            } else if (error.code === "unavailable") {
                setMensaje("Error de conexión");
            } else if (error.code) {
                setMensaje("Error al eliminar sucursal");
            } else {
                setMensaje(error.message);
            }

        } finally {

            ocupado.current = false;
            setProcesando(false);
        }
    };

    return (

        <ScrollView
            contentContainerStyle={styles.container}
        >

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    Nuestras sucursales
                </Text>

                <Text style={styles.total}>
                    Sucursales registradas: {sucursales.length}
                </Text>

            </View>

            <View style={styles.contenido}>

                {administrador && (

                    <BotonExcel
                        titulo="Exportar inventario general"
                        onPress={generarExcel}
                    />

                )}

                <Mensaje
                    texto={mensaje}
                    error={error}
                />

                {sucursales.length === 0 && (

                    <Text style={styles.vacio}>
                        Sin sucursales registradas
                    </Text>

                )}

                {sucursales.map(sucursal => (

                    <View
                        key={sucursal.id}
                        style={styles.tarjeta}
                    >

                        <TouchableOpacity
                            style={styles.encabezado}
                            onPress={() => {

                                if (!ocupado.current) {

                                    navigation.navigate("Inventario", {
                                        sucursal
                                    });
                                }
                            }}
                        >

                            <View style={styles.identificador}>

                                <Text style={styles.textoId}>
                                    {sucursal.id}
                                </Text>

                            </View>

                            <View style={styles.informacion}>

                                <Text style={styles.nombre}>
                                    {sucursal.nombre}
                                </Text>

                                <Text style={styles.ubicacion}>
                                    {sucursal.ubicacion}
                                </Text>

                            </View>

                            <Text style={styles.flecha}>
                                ›
                            </Text>

                        </TouchableOpacity>

                        {/* Opción exclusiva del administrador */}
                        {administrador && !soloLectura && (

                            <View style={styles.acciones}>

                                {sucursalSeleccionada === sucursal.id ? (

                                    <>

                                        <Text style={styles.confirmacion}>
                                            ¿Eliminar esta sucursal?
                                        </Text>

                                        <Text style={styles.aviso}>
                                            Sus usuarios serán desactivados.
                                            El historial se conservará.
                                        </Text>

                                        <View style={styles.botones}>

                                            <View style={styles.boton}>

                                                <Boton
                                                    titulo="Cancelar"
                                                    color={colores.secundario}
                                                    onPress={() => {

                                                        if (!ocupado.current) {
                                                            setSucursalSeleccionada(null);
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
                                                        confirmarEliminacion(
                                                            sucursal.id
                                                        )
                                                    }
                                                />

                                            </View>

                                        </View>

                                    </>

                                ) : (

                                    <Boton
                                        titulo="Eliminar sucursal"
                                        color={colores.error}
                                        onPress={() => {

                                            if (!ocupado.current) {

                                                setSucursalSeleccionada(
                                                    sucursal.id
                                                );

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

export default Sucursales;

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
        fontSize: 25,
        fontWeight: 'bold',
        color: colores.blanco
    },

    total: {
        color: colores.seleccionado,
        fontSize: 14,
        marginTop: 15
    },

    contenido: {
        padding: 20
    },

    tarjeta: {
        backgroundColor: colores.blanco,
        borderRadius: 16,
        padding: 18,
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

    identificador: {
        width: 45,
        height: 45,
        borderRadius: 12,
        backgroundColor: colores.seleccionado,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15
    },

    textoId: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colores.primario
    },

    informacion: {
        flex: 1
    },

    nombre: {
        fontSize: 17,
        fontWeight: 'bold',
        color: colores.oscuro
    },

    ubicacion: {
        fontSize: 14,
        color: colores.texto,
        marginTop: 5
    },

    flecha: {
        fontSize: 30,
        color: colores.primario
    },

    acciones: {
        marginTop: 18
    },

    confirmacion: {
        fontSize: 15,
        color: colores.error,
        fontWeight: 'bold',
        textAlign: 'center'
    },

    aviso: {
        color: colores.secundario,
        fontSize: 13,
        textAlign: 'center',
        marginVertical: 10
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