import { useState, useRef } from 'react';

import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    StyleSheet
} from 'react-native';

import Boton from '../components/Boton';
import CampoTexto from '../components/CampoTexto';
import Mensaje from '../components/Mensaje';

import {
    esAdministrador,
    obtenerSucursalesPermitidas,
    puedeGestionarSucursal
} from '../utils/permisos';

import { registrarMaterialFirebase } from '../utils/serviciosFirebase';

import { colores } from '../styles/colores';

const RegistrarMaterial = ({
    usuarioActual,
    sucursales,
    materiales
}) => {

    const administrador = esAdministrador(usuarioActual);

    const [idSucursal, setIdSucursal] = useState(
        administrador ? null : usuarioActual.idSucursal
    );

    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");
    const [cantidad, setCantidad] = useState("");

    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const ocupado = useRef(false);

    // Obtener únicamente las sucursales autorizadas
    const sucursalesPermitidas = obtenerSucursalesPermitidas(
        usuarioActual,
        sucursales
    );

    const sucursalSeleccionada = administrador
        ? idSucursal
        : usuarioActual.idSucursal;

    const registrarMaterial = async () => {

        if (ocupado.current) {
            return;
        }

        setError(true);
        setMensaje("");

        const sucursal = sucursalesPermitidas.find(
            item => item.id === sucursalSeleccionada
        );

        if (!sucursal) {

            setMensaje("Seleccione sucursal");
            return;
        }

        // Verificar el permiso de registro
        if (!puedeGestionarSucursal(usuarioActual, sucursal.id)) {

            setMensaje("Acceso no autorizado");
            return;
        }

        const nombreMaterial = nombre.trim();
        const descripcionMaterial = descripcion.trim();

        if (
            !nombreMaterial ||
            !descripcionMaterial ||
            cantidad.trim() === ""
        ) {

            setMensaje("Complete todos los campos");
            return;
        }

        const unidades = Number(cantidad);

        if (!Number.isSafeInteger(unidades) || unidades < 0) {

            setMensaje("Cantidad inválida");
            return;
        }

        // Evitar materiales repetidos en la misma sucursal
        const existeMaterial = materiales.some(item =>
            item.idSucursal === sucursal.id &&
            item.nombre.trim().toLowerCase() ===
                nombreMaterial.toLowerCase()
        );

        if (existeMaterial) {

            setMensaje("El material ya existe en esta sucursal");
            return;
        }

        ocupado.current = true;
        setProcesando(true);

        try {

            // Registrar el material y su historial en Firebase
            const resultado = await registrarMaterialFirebase(
                sucursal.id,
                nombreMaterial,
                descripcionMaterial,
                unidades
            );

            setNombre("");
            setDescripcion("");
            setCantidad("");

            setError(false);
            setMensaje(resultado.mensaje);

        } catch (error) {

            console.log("Error al registrar material:", error);

            setError(true);

            if (error.code === "permission-denied") {

                setMensaje("Acceso no autorizado");

            } else if (error.code === "unavailable") {

                setMensaje("Error de conexión");

            } else if (error.code) {

                setMensaje("Error al registrar material");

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
            keyboardShouldPersistTaps="handled"
        >

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    Registrar material
                </Text>

                <Text style={styles.subtitulo}>
                    Agregar materiales al inventario
                </Text>

            </View>

            <View style={styles.contenido}>

                <View style={styles.tarjeta}>

                    <Text style={styles.tituloFormulario}>
                        Datos del material
                    </Text>

                    <Text style={styles.label}>

                        {administrador
                            ? "Seleccione sucursal"
                            : "Sucursal asignada"}

                    </Text>

                    {sucursalesPermitidas.map(item => (

                        <TouchableOpacity
                            key={item.id}
                            disabled={!administrador}

                            style={[
                                styles.sucursal,
                                sucursalSeleccionada === item.id &&
                                styles.seleccionada
                            ]}

                            onPress={() => {

                                if (
                                    administrador &&
                                    !ocupado.current
                                ) {

                                    setIdSucursal(item.id);
                                    setMensaje("");
                                }
                            }}
                        >

                            <View style={styles.informacion}>

                                <Text style={styles.nombreSucursal}>
                                    {item.nombre}
                                </Text>

                                <Text style={styles.ubicacion}>
                                    {item.ubicacion}
                                </Text>

                            </View>

                            <Text style={styles.indicador}>

                                {sucursalSeleccionada === item.id
                                    ? "✓"
                                    : "○"}

                            </Text>

                        </TouchableOpacity>

                    ))}

                    {!administrador && (

                        <Text style={styles.aviso}>
                            Registro exclusivo de su sucursal
                        </Text>

                    )}

                    {sucursalesPermitidas.length === 0 && (

                        <Mensaje
                            texto="Sin sucursales disponibles"
                            error
                        />

                    )}

                    <Text style={styles.labelCampo}>
                        Nombre del material
                    </Text>

                    <CampoTexto
                        placeholder="Nombre del material"
                        value={nombre}

                        onChangeText={texto => {

                            if (!ocupado.current) {

                                setNombre(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <Text style={styles.labelCampo}>
                        Descripción
                    </Text>

                    <CampoTexto
                        placeholder="Descripción del material"
                        value={descripcion}
                        multiline={true}

                        onChangeText={texto => {

                            if (!ocupado.current) {

                                setDescripcion(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <Text style={styles.labelCampo}>
                        Cantidad inicial
                    </Text>

                    <CampoTexto
                        placeholder="Cantidad"
                        keyboardType="numeric"
                        value={cantidad}

                        onChangeText={texto => {

                            if (!ocupado.current) {

                                setCantidad(texto);
                                setMensaje("");
                            }
                        }}
                    />

                    <View style={styles.boton}>

                        <Boton
                            titulo={procesando
                                ? "Registrando..."
                                : "Registrar material"}
                            onPress={registrarMaterial}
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

export default RegistrarMaterial;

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
        padding: 20,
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
        fontWeight: 'bold',
        color: colores.oscuro,
        marginBottom: 20
    },

    label: {
        fontSize: 15,
        fontWeight: 'bold',
        color: colores.oscuro,
        marginBottom: 12
    },

    sucursal: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colores.fondo,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: colores.fondo,
        padding: 15,
        marginBottom: 12
    },

    seleccionada: {
        backgroundColor: colores.seleccionado,
        borderColor: colores.primario
    },

    informacion: {
        flex: 1
    },

    nombreSucursal: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colores.oscuro
    },

    ubicacion: {
        fontSize: 13,
        color: colores.secundario,
        marginTop: 5
    },

    indicador: {
        fontSize: 23,
        fontWeight: 'bold',
        color: colores.primario,
        marginLeft: 10
    },

    aviso: {
        color: colores.primario,
        fontSize: 13,
        fontWeight: 'bold',
        marginBottom: 10
    },

    labelCampo: {
        fontSize: 15,
        fontWeight: 'bold',
        color: colores.oscuro,
        marginTop: 12,
        marginBottom: 8
    },

    boton: {
        marginTop: 15
    }
});