import { useState, useRef } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';

import Boton from '../components/Boton';
import BotonExcel from '../components/BotonExcel';
import CampoTexto from '../components/CampoTexto';
import Mensaje from '../components/Mensaje';

import { puedeGestionarSucursal } from '../utils/permisos';
import { exportarInventario } from '../utils/reportes';
import { registrarMovimientoFirebase } from '../utils/serviciosFirebase';

import { colores } from '../styles/colores';

const Inventario = ({
    navigation,
    route,
    usuarioActual,
    materiales,
    soloLectura = false
}) => {

    const { sucursal } = route.params;

    const [cantidades, setCantidades] = useState({});
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);
    const [materialMensaje, setMaterialMensaje] = useState(null);
    const [procesando, setProcesando] = useState(null);

    const ocupado = useRef(false);

    const tienePermiso = puedeGestionarSucursal(
        usuarioActual,
        sucursal.id
    );

    const puedeGestionar = tienePermiso && !soloLectura;

    // Obtener los materiales de la sucursal seleccionada
    const materialesFiltrados = materiales.filter(
        item => item.idSucursal === sucursal.id
    );

    const generarExcel = async () => {

        await exportarInventario(
            usuarioActual,
            materialesFiltrados,
            [sucursal],
            sucursal.id
        );
    };

    // Registrar una entrada o consumo en Firebase
    const registrarMovimiento = async (id, tipo) => {

        if (ocupado.current) {
            return;
        }

        setMaterialMensaje(id);
        setError(true);
        setMensaje("");

        if (!puedeGestionar) {
            setMensaje("Acceso no autorizado");
            return;
        }

        const cantidad = Number(cantidades[id]);

        const material = materialesFiltrados.find(
            item => item.id === id
        );

        if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
            setMensaje("Cantidad inválida");
            return;
        }

        if (!material) {
            setMensaje("Material no encontrado");
            return;
        }

        if (tipo === "consumo" && cantidad > material.cantidad) {
            setMensaje("Stock insuficiente");
            return;
        }

        ocupado.current = true;
        setProcesando(id);

        try {

            const resultado = await registrarMovimientoFirebase(
                id,
                sucursal.id,
                cantidad,
                tipo
            );

            setCantidades(anteriores => ({
                ...anteriores,
                [id]: ""
            }));

            setError(false);
            setMensaje(resultado.mensaje);

        } catch (error) {

            console.log("Error del movimiento:", error);

            setError(true);

            if (error.code === "permission-denied") {
                setMensaje("Acceso no autorizado");
            } else if (error.code === "unavailable") {
                setMensaje("Error de conexión");
            } else if (error.code) {
                setMensaje("Error al registrar movimiento");
            } else {
                setMensaje(error.message);
            }

        } finally {

            ocupado.current = false;
            setProcesando(null);
        }
    };

    const cambiarCantidad = (id, texto) => {

        if (ocupado.current) {
            return;
        }

        setCantidades(anteriores => ({
            ...anteriores,
            [id]: texto
        }));

        setMaterialMensaje(id);

        const valor = Number(texto);

        if (
            texto !== "" &&
            (!Number.isSafeInteger(valor) || valor <= 0)
        ) {
            setError(true);
            setMensaje("Cantidad inválida");
        } else {
            setMensaje("");
            setError(false);
        }
    };

    // Navegar a la pantalla de transferencia
    const abrirTransferencia = id => {

        if (!puedeGestionar || ocupado.current) {
            return;
        }

        navigation.navigate("Transferencia", {
            sucursal,
            idMaterial: id
        });
    };

    return (
        <View style={styles.container}>

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    {sucursal.nombre}
                </Text>

                <Text style={styles.subtitulo}>
                    {sucursal.ubicacion}
                </Text>

                <Text style={styles.total}>
                    Materiales registrados: {materialesFiltrados.length}
                </Text>

                {!puedeGestionar && (
                    <Text style={styles.consulta}>
                        Solo consulta
                    </Text>
                )}

            </View>

            <FlatList
                contentContainerStyle={styles.lista}
                data={materialesFiltrados}
                keyExtractor={item => item.id.toString()}

                ListHeaderComponent={
                    tienePermiso ? (
                        <BotonExcel
                            titulo="Exportar inventario"
                            onPress={generarExcel}
                        />
                    ) : null
                }

                ListEmptyComponent={
                    <Text style={styles.vacio}>
                        Sin materiales registrados
                    </Text>
                }

                renderItem={({ item }) => (

                    <View style={styles.tarjeta}>

                        <Text style={styles.nombre}>
                            {item.nombre}
                        </Text>

                        <Text style={styles.descripcion}>
                            {item.descripcion}
                        </Text>

                        <View style={styles.stock}>

                            <Text style={styles.labelStock}>
                                Stock disponible
                            </Text>

                            <Text style={styles.cantidad}>
                                {item.cantidad}
                            </Text>

                        </View>

                        {/* Operaciones permitidas para el usuario */}
                        {puedeGestionar && (
                            <>

                                <CampoTexto
                                    placeholder="Cantidad"
                                    keyboardType="numeric"
                                    value={cantidades[item.id] || ""}
                                    onChangeText={texto =>
                                        cambiarCantidad(item.id, texto)
                                    }
                                />

                                <View style={styles.botones}>

                                    <View style={styles.botonOperacion}>
                                        <Boton
                                            titulo="Entrada"
                                            color={colores.correcto}
                                            onPress={() =>
                                                registrarMovimiento(
                                                    item.id,
                                                    "entrada"
                                                )
                                            }
                                        />
                                    </View>

                                    <View style={styles.botonOperacion}>
                                        <Boton
                                            titulo="Consumo"
                                            color={colores.error}
                                            onPress={() =>
                                                registrarMovimiento(
                                                    item.id,
                                                    "consumo"
                                                )
                                            }
                                        />
                                    </View>

                                </View>

                                <View style={styles.botonTransferir}>
                                    <Boton
                                        titulo="Transferir"
                                        onPress={() =>
                                            abrirTransferencia(item.id)
                                        }
                                    />
                                </View>

                                {procesando === item.id && (
                                    <Text style={styles.procesando}>
                                        Registrando movimiento...
                                    </Text>
                                )}

                                {materialMensaje === item.id && (
                                    <Mensaje
                                        texto={mensaje}
                                        error={error}
                                    />
                                )}

                            </>
                        )}

                    </View>

                )}
            />

        </View>
    );
};

export default Inventario;

const styles = StyleSheet.create({
    container: {
        flex: 1,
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
        fontSize: 16,
        color: colores.seleccionado,
        marginTop: 6
    },
    total: {
        fontSize: 14,
        color: colores.blanco,
        marginTop: 18
    },
    consulta: {
        fontSize: 14,
        fontWeight: 'bold',
        color: colores.celeste,
        marginTop: 10
    },
    lista: {
        padding: 20
    },
    tarjeta: {
        backgroundColor: colores.blanco,
        padding: 20,
        borderRadius: 18,
        marginBottom: 18,
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.10,
        shadowRadius: 5
    },
    nombre: {
        fontSize: 21,
        fontWeight: 'bold',
        color: colores.oscuro
    },
    descripcion: {
        fontSize: 14,
        color: colores.secundario,
        marginTop: 6
    },
    stock: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: colores.fondo,
        padding: 15,
        borderRadius: 12,
        marginVertical: 18
    },
    labelStock: {
        fontSize: 15,
        color: colores.primario,
        fontWeight: 'bold'
    },
    cantidad: {
        fontSize: 27,
        fontWeight: 'bold',
        color: colores.oscuro
    },
    botones: {
        flexDirection: 'row'
    },
    botonOperacion: {
        flex: 1,
        marginHorizontal: 4
    },
    botonTransferir: {
        marginTop: 12
    },
    procesando: {
        fontSize: 14,
        color: colores.primario,
        textAlign: 'center',
        marginTop: 15
    },
    vacio: {
        textAlign: 'center',
        color: colores.secundario,
        marginTop: 20
    }
});