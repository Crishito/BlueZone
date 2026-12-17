import { useState, useRef } from 'react';

import {
    View,
    Text,
    ScrollView,
    StyleSheet
} from 'react-native';

import Boton from '../components/Boton';
import CampoTexto from '../components/CampoTexto';
import Mensaje from '../components/Mensaje';

import { esAdministrador } from '../utils/permisos';

import {
    registrarSucursalFirebase
} from '../utils/gestionSucursales';

import { colores } from '../styles/colores';

const RegistrarSucursal = ({
    usuarioActual,
    sucursales
}) => {

    const [nombre, setNombre] = useState("");
    const [ubicacion, setUbicacion] = useState("");

    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const ocupado = useRef(false);

    const administrador = esAdministrador(usuarioActual);

    const registrarSucursal = async () => {

        if (ocupado.current) {
            return;
        }

        setError(true);
        setMensaje("");

        // Verificar los permisos del usuario
        if (!administrador) {
            setMensaje("Acceso no autorizado");
            return;
        }

        const nombreSucursal = nombre.trim();
        const ubicacionSucursal = ubicacion.trim();

        if (!nombreSucursal || !ubicacionSucursal) {
            setMensaje("Complete todos los campos");
            return;
        }

        // Validar que no exista una sucursal con el mismo nombre
        const existeSucursal = sucursales.some(item =>
            item.nombre.trim().toLowerCase() ===
            nombreSucursal.toLowerCase()
        );

        if (existeSucursal) {
            setMensaje("La sucursal ya existe");
            return;
        }

        ocupado.current = true;
        setProcesando(true);

        try {

            // Registrar la sucursal directamente en Firebase
            const resultado = await registrarSucursalFirebase(
                nombreSucursal,
                ubicacionSucursal
            );

            setNombre("");
            setUbicacion("");

            setError(false);
            setMensaje(resultado.mensaje);

        } catch (error) {

            console.log("Error al registrar sucursal:", error);

            setError(true);

            if (error.code === "permission-denied") {
                setMensaje("Acceso no autorizado");
            } else if (error.code === "unavailable") {
                setMensaje("Error de conexión");
            } else if (error.code) {
                setMensaje("Error al registrar sucursal");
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
            keyboardShouldPersistTaps="handled"
        >

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    Nueva sucursal
                </Text>

                <Text style={styles.subtitulo}>
                    Registrar un nuevo establecimiento
                </Text>

            </View>

            <View style={styles.contenido}>

                <View style={styles.tarjeta}>

                    <Text style={styles.tituloFormulario}>
                        Datos de la sucursal
                    </Text>

                    <Text style={styles.label}>
                        Nombre de la sucursal
                    </Text>

                    <CampoTexto
                        placeholder="Nombre de la sucursal"
                        value={nombre}
                        onChangeText={texto => {

                            if (!ocupado.current) {
                                setNombre(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <Text style={styles.label}>
                        Ubicación
                    </Text>

                    <CampoTexto
                        placeholder="Ubicación de la sucursal"
                        value={ubicacion}
                        onChangeText={texto => {

                            if (!ocupado.current) {
                                setUbicacion(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <View style={styles.estado}>

                        <Text style={styles.labelEstado}>
                            Estado
                        </Text>

                        <Text style={styles.activo}>
                            Activo
                        </Text>

                    </View>

                    <View style={styles.boton}>

                        <Boton
                            titulo={procesando
                                ? "Registrando..."
                                : "Registrar sucursal"}
                            onPress={registrarSucursal}
                        />

                    </View>

                    <Mensaje
                        texto={mensaje}
                        error={error}
                    />

                </View>

            </View>

        </ScrollView>
    );
};

export default RegistrarSucursal;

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

    contenido: {
        padding: 20
    },

    tarjeta: {
        backgroundColor: colores.blanco,
        padding: 25,
        borderRadius: 18,
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.10,
        shadowRadius: 5
    },

    tituloFormulario: {
        fontSize: 21,
        color: colores.oscuro,
        fontWeight: 'bold',
        marginBottom: 25
    },

    label: {
        fontSize: 15,
        color: colores.oscuro,
        fontWeight: 'bold',
        marginBottom: 8,
        marginTop: 8
    },

    estado: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colores.fondo,
        borderRadius: 12,
        padding: 15,
        marginVertical: 15
    },

    labelEstado: {
        fontSize: 15,
        color: colores.oscuro,
        fontWeight: 'bold'
    },

    activo: {
        fontSize: 15,
        color: colores.correcto,
        fontWeight: 'bold'
    },

    boton: {
        marginTop: 10
    }
});