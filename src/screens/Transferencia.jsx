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

import { puedeGestionarSucursal } from '../utils/permisos';
import { transferirMaterialFirebase } from '../utils/serviciosFirebase';

import { colores } from '../styles/colores';

const Transferencia = ({
    route,
    usuarioActual,
    sucursales,
    materiales
}) => {

    const { sucursal, idMaterial } = route.params;

    const [destino, setDestino] = useState(null);
    const [cantidad, setCantidad] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [procesando, setProcesando] = useState(false);

    const ocupado = useRef(false);

    const puedeGestionar = puedeGestionarSucursal(
        usuarioActual,
        sucursal.id
    );

    // Encontrar el material que vamos a transferir
    const material = materiales.find(item =>
        item.id === idMaterial &&
        item.idSucursal === sucursal.id
    );

    // Excluir la sucursal de origen
    const sucursalesDestino = sucursales.filter(item =>
        item.id !== sucursal.id &&
        item.activo === true
    );

    const confirmarTransferencia = async () => {

        if (ocupado.current) {
            return;
        }

        setError(true);
        setMensaje("");

        if (!puedeGestionar) {
            setMensaje("Acceso no autorizado");
            return;
        }

        if (!material) {
            setMensaje("Material no encontrado");
            return;
        }

        const sucursalDestino = sucursalesDestino.find(
            item => item.id === destino
        );

        if (!sucursalDestino) {
            setMensaje("Seleccione sucursal");
            return;
        }

        const unidades = Number(cantidad);

        if (!Number.isSafeInteger(unidades) || unidades <= 0) {
            setMensaje("Cantidad inválida");
            return;
        }

        if (unidades > material.cantidad) {
            setMensaje("Stock insuficiente");
            return;
        }

        ocupado.current = true;
        setProcesando(true);

        try {

            // Guardar la transferencia directamente en Firebase
            const resultado = await transferirMaterialFirebase(
                material.id,
                sucursal.id,
                sucursalDestino.id,
                unidades
            );

            setCantidad("");
            setDestino(null);

            setError(false);
            setMensaje(resultado.mensaje);

        } catch (error) {

            console.log("Error de transferencia:", error);

            setError(true);

            if (error.code === "permission-denied") {
                setMensaje("Acceso no autorizado");
            } else if (error.code === "unavailable") {
                setMensaje("Error de conexión");
            } else if (error.code) {
                setMensaje("Error de transferencia");
            } else {
                setMensaje(error.message);
            }

        } finally {

            ocupado.current = false;
            setProcesando(false);
        }
    };

    // Validar la cantidad mientras se escribe
    const cambiarCantidad = texto => {

        if (ocupado.current) {
            return;
        }

        setCantidad(texto);
        setMensaje("");

        const valor = Number(texto);

        if (
            texto !== "" &&
            (!Number.isSafeInteger(valor) || valor <= 0)
        ) {
            setError(true);
            setMensaje("Cantidad inválida");
        } else if (material && valor > material.cantidad) {
            setError(true);
            setMensaje("Stock insuficiente");
        } else {
            setError(false);
        }
    };

    if (!puedeGestionar || !material) {
        return (
            <View style={styles.container}>
                <Mensaje
                    texto={!puedeGestionar
                        ? "Acceso no autorizado"
                        : "Material no encontrado"}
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
                    Transferir materiales
                </Text>

                <Text style={styles.subtitulo}>
                    Traslado entre sucursales
                </Text>

            </View>

            <View style={styles.contenido}>

                <View style={styles.tarjetaOrigen}>

                    <Text style={styles.labelOrigen}>
                        Sucursal de origen
                    </Text>

                    <Text style={styles.nombreOrigen}>
                        {sucursal.nombre}
                    </Text>

                    <Text style={styles.material}>
                        {material.nombre}
                    </Text>

                    <View style={styles.stock}>

                        <Text style={styles.labelStock}>
                            Stock disponible
                        </Text>

                        <Text style={styles.cantidadStock}>
                            {material.cantidad}
                        </Text>

                    </View>

                </View>

                <View style={styles.tarjeta}>

                    <Text style={styles.tituloFormulario}>
                        Datos de transferencia
                    </Text>

                    <Text style={styles.label}>
                        Sucursal de destino
                    </Text>

                    {sucursalesDestino.map(item => (

                        <TouchableOpacity
                            key={item.id}
                            style={[
                                styles.sucursal,
                                destino === item.id &&
                                styles.seleccionada
                            ]}
                            onPress={() => {

                                if (!ocupado.current) {
                                    setDestino(item.id);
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
                                {destino === item.id ? "✓" : "○"}
                            </Text>

                        </TouchableOpacity>

                    ))}

                    {sucursalesDestino.length === 0 && (
                        <Mensaje
                            texto="Sin sucursales disponibles"
                            error
                        />
                    )}

                    <Text style={styles.labelCantidad}>
                        Cantidad a transferir
                    </Text>

                    <CampoTexto
                        placeholder="Cantidad"
                        keyboardType="numeric"
                        value={cantidad}
                        onChangeText={cambiarCantidad}
                    />

                    <Boton
                        titulo={procesando
                            ? "Transfiriendo..."
                            : "Confirmar transferencia"}
                        onPress={confirmarTransferencia}
                    />

                    <Mensaje
                        texto={mensaje}
                        error={error}
                    />

                </View>

            </View>

        </ScrollView>
    );
};

export default Transferencia;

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
    tarjetaOrigen: {
        backgroundColor: colores.primario,
        borderRadius: 18,
        padding: 20,
        marginBottom: 20,
        elevation: 3
    },
    labelOrigen: {
        fontSize: 14,
        color: colores.seleccionado
    },
    nombreOrigen: {
        fontSize: 23,
        color: colores.blanco,
        fontWeight: 'bold',
        marginTop: 8
    },
    material: {
        fontSize: 17,
        color: colores.blanco,
        marginTop: 12
    },
    stock: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colores.blanco,
        padding: 15,
        borderRadius: 12,
        marginTop: 20
    },
    labelStock: {
        fontSize: 15,
        color: colores.primario,
        fontWeight: 'bold'
    },
    cantidadStock: {
        fontSize: 26,
        color: colores.oscuro,
        fontWeight: 'bold'
    },
    tarjeta: {
        backgroundColor: colores.blanco,
        borderRadius: 18,
        padding: 20,
        elevation: 3
    },
    tituloFormulario: {
        fontSize: 21,
        color: colores.oscuro,
        fontWeight: 'bold',
        marginBottom: 20
    },
    label: {
        fontSize: 15,
        color: colores.oscuro,
        fontWeight: 'bold',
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
        color: colores.oscuro,
        fontWeight: 'bold'
    },
    ubicacion: {
        fontSize: 13,
        color: colores.secundario,
        marginTop: 5
    },
    indicador: {
        fontSize: 23,
        color: colores.primario,
        fontWeight: 'bold',
        marginLeft: 10
    },
    labelCantidad: {
        fontSize: 15,
        color: colores.oscuro,
        fontWeight: 'bold',
        marginTop: 15,
        marginBottom: 10
    }
});