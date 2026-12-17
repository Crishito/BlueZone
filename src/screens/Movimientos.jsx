import { useState } from 'react';
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    StyleSheet
} from 'react-native';

import BotonExcel from '../components/BotonExcel';

import {
    esAdministrador,
    obtenerMovimientosPermitidos
} from '../utils/permisos';

import { exportarMovimientos } from '../utils/reportes';
import { colores } from '../styles/colores';

const Movimientos = ({
    usuarioActual,
    movimientos,
    sucursales
}) => {

    const administrador = esAdministrador(usuarioActual);

    const [sucursalSeleccionada, setSucursalSeleccionada] = useState(null);

    const sucursalActual = sucursales.find(
        item => item.id === usuarioActual.idSucursal
    );

    const movimientosPermitidos = obtenerMovimientosPermitidos(
        usuarioActual,
        movimientos
    );

    // Filtrar los movimientos por sucursal
    const movimientosFiltrados = movimientosPermitidos.filter(item => {

        if (!administrador || sucursalSeleccionada === null) {
            return true;
        }

        return item.idOrigen === sucursalSeleccionada ||
            item.idDestino === sucursalSeleccionada;
    });

    // Generar el reporte Excel con los datos de Firebase
    const generarExcel = async () => {

        const idSucursal = administrador
            ? sucursalSeleccionada
            : usuarioActual.idSucursal;

        await exportarMovimientos(
            usuarioActual,
            movimientosFiltrados,
            sucursales,
            idSucursal
        );
    };

    // Identificar el tipo de movimiento
    const obtenerTipoMovimiento = item => {

        if (item.detalle === "Registro de material") {
            return "Registro de material";
        }

        if (item.tipo === "Transferencia" && !administrador) {

            return item.idDestino === usuarioActual.idSucursal
                ? "Transferencia recibida"
                : "Transferencia enviada";
        }

        return item.tipo;
    };

    const obtenerColorMovimiento = item => {

        if (item.tipo === "Entrada") {
            return colores.correcto;
        }

        if (item.tipo === "Consumo") {
            return colores.error;
        }

        if (
            !administrador &&
            item.tipo === "Transferencia" &&
            item.idDestino === usuarioActual.idSucursal
        ) {
            return colores.correcto;
        }

        return colores.primario;
    };

    // Mostrar las cantidades anteriores y actualizadas
    const mostrarStock = (titulo, anterior, actual) => {

        if (
            !Number.isSafeInteger(anterior) ||
            !Number.isSafeInteger(actual)
        ) {
            return null;
        }

        return (
            <View style={styles.stock}>

                <Text style={styles.labelStock}>
                    {titulo}
                </Text>

                <View style={styles.comparacion}>

                    <View style={styles.stockColumna}>

                        <Text style={styles.labelCantidad}>
                            Anterior
                        </Text>

                        <Text style={styles.valorStock}>
                            {anterior}
                        </Text>

                    </View>

                    <Text style={styles.flecha}>→</Text>

                    <View style={styles.stockColumna}>

                        <Text style={styles.labelCantidad}>
                            Actualizado
                        </Text>

                        <Text style={styles.valorStock}>
                            {actual}
                        </Text>

                    </View>

                </View>

            </View>
        );
    };

    return (
        <View style={styles.container}>

            <View style={styles.cabecera}>

                <Text style={styles.titulo}>
                    Historial de movimientos
                </Text>

                <Text style={styles.subtitulo}>
                    {administrador
                        ? sucursales.find(
                            item => item.id === sucursalSeleccionada
                        )?.nombre || "Historial general"
                        : sucursalActual?.nombre || "Sin sucursal"}
                </Text>

                <View style={styles.resumen}>

                    <Text style={styles.labelTotal}>
                        Total de movimientos
                    </Text>

                    <Text style={styles.total}>
                        {movimientosFiltrados.length}
                    </Text>

                </View>

            </View>

            <FlatList
                contentContainerStyle={styles.lista}
                data={movimientosFiltrados}
                keyExtractor={item => item.id.toString()}

                ListHeaderComponent={
                    <>

                        {administrador && (
                            <View style={styles.filtros}>

                                <Text style={styles.tituloFiltro}>
                                    Filtrar por sucursal
                                </Text>

                                <TouchableOpacity
                                    style={[
                                        styles.filtro,
                                        sucursalSeleccionada === null &&
                                        styles.seleccionado
                                    ]}
                                    onPress={() =>
                                        setSucursalSeleccionada(null)
                                    }
                                >

                                    <Text style={styles.textoFiltro}>
                                        Todas las sucursales
                                    </Text>

                                    <Text style={styles.indicador}>
                                        {sucursalSeleccionada === null
                                            ? "✓"
                                            : "○"}
                                    </Text>

                                </TouchableOpacity>

                                {sucursales.map(item => (

                                    <TouchableOpacity
                                        key={item.id}
                                        style={[
                                            styles.filtro,
                                            sucursalSeleccionada === item.id &&
                                            styles.seleccionado
                                        ]}
                                        onPress={() =>
                                            setSucursalSeleccionada(item.id)
                                        }
                                    >

                                        <Text style={styles.textoFiltro}>
                                            {item.nombre}
                                            {!item.activo ? " (Inactiva)" : ""}
                                        </Text>

                                        <Text style={styles.indicador}>
                                            {sucursalSeleccionada === item.id
                                                ? "✓"
                                                : "○"}
                                        </Text>

                                    </TouchableOpacity>

                                ))}

                            </View>
                        )}

                        <BotonExcel
                            titulo="Exportar historial"
                            onPress={generarExcel}
                        />

                    </>
                }

                ListEmptyComponent={
                    <Text style={styles.vacio}>
                        Sin movimientos registrados
                    </Text>
                }

                renderItem={({ item }) => {

                    const colorMovimiento = obtenerColorMovimiento(item);

                    return (

                        <View style={[
                            styles.tarjeta,
                            { borderLeftColor: colorMovimiento }
                        ]}>

                            <View style={styles.encabezado}>

                                <Text style={[
                                    styles.tipo,
                                    { color: colorMovimiento }
                                ]}>
                                    {obtenerTipoMovimiento(item)}
                                </Text>

                                <Text style={[
                                    styles.cantidad,
                                    { color: colorMovimiento }
                                ]}>
                                    {item.cantidad}
                                </Text>

                            </View>

                            <Text style={styles.material}>
                                {item.material}
                            </Text>

                            <View style={styles.division} />

                            <Text style={styles.texto}>
                                <Text style={styles.label}>Origen: </Text>
                                {item.origen}
                            </Text>

                            <Text style={styles.texto}>
                                <Text style={styles.label}>Destino: </Text>
                                {item.destino}
                            </Text>

                            <Text style={styles.texto}>
                                <Text style={styles.label}>
                                    Responsable:
                                </Text> {item.usuario}
                            </Text>

                            <Text style={styles.texto}>
                                <Text style={styles.label}>Rol: </Text>
                                {item.rolUsuario === "administrador"
                                    ? "Administrador"
                                    : "Usuario de sucursal"}
                            </Text>

                            <Text style={styles.texto}>
                                <Text style={styles.label}>Detalle: </Text>
                                {item.detalle || item.tipo}
                            </Text>

                            {/* Mostrar existencias según los permisos */}
                            {item.tipo === "Transferencia" ? (

                                <>

                                    {(administrador ||
                                        item.idOrigen === usuarioActual.idSucursal) &&
                                        mostrarStock(
                                            "Stock del origen",
                                            item.stockAnteriorOrigen,
                                            item.stockActualOrigen
                                        )}

                                    {(administrador ||
                                        item.idDestino === usuarioActual.idSucursal) &&
                                        mostrarStock(
                                            "Stock del destino",
                                            item.stockAnteriorDestino,
                                            item.stockActualDestino
                                        )}

                                </>

                            ) : (

                                mostrarStock(
                                    "Stock de la sucursal",
                                    item.stockAnterior,
                                    item.stockActual
                                )

                            )}

                            <Text style={styles.fecha}>
                                Fecha: {item.fecha}
                            </Text>

                        </View>
                    );
                }}
            />

        </View>
    );
};

export default Movimientos;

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
        fontSize: 24,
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
        backgroundColor: colores.primario,
        borderRadius: 14,
        padding: 15,
        marginTop: 20
    },
    labelTotal: {
        fontSize: 15,
        color: colores.blanco
    },
    total: {
        fontSize: 30,
        color: colores.blanco,
        fontWeight: 'bold'
    },
    lista: {
        padding: 20
    },
    filtros: {
        backgroundColor: colores.blanco,
        padding: 18,
        borderRadius: 16,
        marginBottom: 20,
        elevation: 3
    },
    tituloFiltro: {
        color: colores.oscuro,
        fontSize: 17,
        fontWeight: 'bold',
        marginBottom: 15
    },
    filtro: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colores.fondo,
        borderWidth: 2,
        borderColor: colores.fondo,
        borderRadius: 10,
        padding: 12,
        marginBottom: 8
    },
    seleccionado: {
        borderColor: colores.primario,
        backgroundColor: colores.seleccionado
    },
    textoFiltro: {
        flex: 1,
        fontSize: 14,
        fontWeight: 'bold',
        color: colores.oscuro
    },
    indicador: {
        color: colores.primario,
        fontSize: 20,
        fontWeight: 'bold',
        marginLeft: 8
    },
    tarjeta: {
        backgroundColor: colores.blanco,
        padding: 18,
        borderRadius: 14,
        borderLeftWidth: 5,
        marginBottom: 16,
        elevation: 3
    },
    encabezado: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    tipo: {
        flex: 1,
        fontSize: 17,
        fontWeight: 'bold',
        marginRight: 10
    },
    cantidad: {
        fontSize: 25,
        fontWeight: 'bold'
    },
    material: {
        color: colores.oscuro,
        fontSize: 20,
        fontWeight: 'bold',
        marginTop: 10
    },
    division: {
        height: 1,
        backgroundColor: colores.borde,
        marginVertical: 12
    },
    texto: {
        fontSize: 14,
        color: colores.texto,
        marginBottom: 7
    },
    label: {
        fontWeight: 'bold',
        color: colores.oscuro
    },
    stock: {
        backgroundColor: colores.fondo,
        borderRadius: 12,
        padding: 15,
        marginTop: 12
    },
    labelStock: {
        color: colores.primario,
        fontWeight: 'bold',
        fontSize: 14,
        marginBottom: 12
    },
    comparacion: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between'
    },
    stockColumna: {
        flex: 1,
        alignItems: 'center'
    },
    labelCantidad: {
        color: colores.secundario,
        fontSize: 12
    },
    valorStock: {
        color: colores.oscuro,
        fontSize: 25,
        fontWeight: 'bold',
        marginTop: 5
    },
    flecha: {
        color: colores.primario,
        fontSize: 25
    },
    fecha: {
        fontSize: 12,
        color: colores.secundario,
        marginTop: 15
    },
    vacio: {
        color: colores.secundario,
        textAlign: 'center',
        marginTop: 30
    }
});