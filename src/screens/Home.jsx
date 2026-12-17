import {
    View,
    Text,
    Image,
    ScrollView,
    StyleSheet,
    Pressable
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import Boton from '../components/Boton';

import { esAdministrador } from '../utils/permisos';
import { colores } from '../styles/colores';

const Home = ({
    navigation,
    usuarioActual,
    sucursales,
    cerrarSesion
}) => {

    const administrador = esAdministrador(usuarioActual);

    const sucursalActual = sucursales.find(
        item => item.id === usuarioActual.idSucursal
    );

    const opciones = [
        {
            id: 1,
            titulo: "Ver sucursales",
            pantalla: "Sucursales"
        }
    ];

    // Registrar sucursales solamente como administrador
    if (administrador) {

        opciones.push({
            id: 4,
            titulo: "Registrar sucursal",
            pantalla: "RegistrarSucursal"
        });
    }

    // Opciones habilitadas para ambos roles
    opciones.push({
        id: 2,
        titulo: "Registrar material",
        pantalla: "RegistrarMaterial"
    });

    opciones.push({
        id: 3,
        titulo: "Historial de movimientos",
        pantalla: "Movimientos"
    });

    if (administrador) {

        opciones.push({
            id: 6,
            titulo: "Gestionar usuarios",
            pantalla: "Usuarios"
        });
    }

    // Acceso directo al inventario del trabajador
    if (!administrador && sucursalActual) {

        opciones.unshift({
            id: 5,
            titulo: "Mi inventario",
            pantalla: "Inventario",
            parametros: {
                sucursal: sucursalActual
            }
        });
    }

    return (

        <SafeAreaView
            style={styles.areaSegura}
            edges={['top']}
        >

            <ScrollView
                contentContainerStyle={styles.container}
            >

                <View style={styles.cabecera}>

                    <Image
                        source={require('../../assets/logo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />

                    <Text style={styles.nombreMarca}>
                        BLUE ZONE
                    </Text>

                    <Text style={styles.titulo}>
                        Bienvenido, {usuarioActual.usuario}
                    </Text>

                    <Text style={styles.subtitulo}>

                        {administrador
                            ? "Administrador"
                            : sucursalActual?.nombre || "Sin sucursal"}

                    </Text>

                    <Text style={styles.descripcion}>
                        Gestión y Control de Inventario
                    </Text>

                    <View style={styles.decoracion}>

                        <View style={styles.lineaCorta} />
                        <View style={styles.lineaLarga} />

                    </View>

                </View>

                <View style={styles.contenido}>

                    <Text style={styles.tituloMenu}>
                        Menú principal
                    </Text>

                    {opciones.map((item, index) => (

                        <Pressable
                            key={item.id}

                            onPress={() => navigation.navigate(
                                item.pantalla,
                                item.parametros
                            )}

                            style={({ pressed }) => [
                                styles.tarjeta,
                                pressed && styles.presionado
                            ]}
                        >

                            <View style={styles.numero}>

                                <Text style={styles.textoNumero}>

                                    {String(index + 1).padStart(2, "0")}

                                </Text>

                            </View>

                            <Text style={styles.nombre}>
                                {item.titulo}
                            </Text>

                            <Text style={styles.flecha}>
                                ›
                            </Text>

                        </Pressable>

                    ))}

                    <View style={styles.botonSalir}>

                        <Boton
                            titulo="Cerrar sesión"
                            color={colores.oscuro}
                            onPress={cerrarSesion}
                        />

                    </View>

                </View>

                <Text style={styles.pie}>
                    Blue Zone | Sistema de Inventario
                </Text>

            </ScrollView>

        </SafeAreaView>
    );
};

export default Home;

const styles = StyleSheet.create({

    areaSegura: {
        flex: 1,
        backgroundColor: colores.oscuro
    },

    container: {
        flexGrow: 1,
        backgroundColor: colores.fondo
    },

    cabecera: {
        backgroundColor: colores.oscuro,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 25,
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30
    },

    logo: {
        width: 180,
        height: 180
    },

    nombreMarca: {
        color: colores.celeste,
        fontSize: 32,
        fontWeight: 'bold',
        letterSpacing: 4,
        textAlign: 'center',
        marginBottom: 12
    },

    titulo: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colores.blanco,
        textAlign: 'center'
    },

    subtitulo: {
        fontSize: 15,
        color: colores.seleccionado,
        textAlign: 'center',
        marginTop: 8
    },

    descripcion: {
        fontSize: 13,
        color: colores.seleccionado,
        textAlign: 'center',
        marginTop: 5
    },

    decoracion: {
        flexDirection: 'row',
        width: '90%',
        marginTop: 22
    },

    lineaCorta: {
        width: 40,
        height: 5,
        backgroundColor: colores.celeste,
        borderRadius: 5,
        marginRight: 8
    },

    lineaLarga: {
        flex: 1,
        height: 5,
        backgroundColor: colores.primario,
        borderRadius: 5
    },

    contenido: {
        padding: 20,
        width: '100%',
        maxWidth: 550,
        alignSelf: 'center'
    },

    tituloMenu: {
        color: colores.oscuro,
        fontSize: 21,
        fontWeight: 'bold',
        marginBottom: 18
    },

    tarjeta: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colores.blanco,
        borderRadius: 16,
        padding: 16,
        marginBottom: 14,
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.10,
        shadowRadius: 5
    },

    numero: {
        width: 46,
        height: 46,
        borderRadius: 12,
        backgroundColor: colores.seleccionado,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 14
    },

    textoNumero: {
        color: colores.primario,
        fontSize: 18,
        fontWeight: 'bold'
    },

    nombre: {
        flex: 1,
        color: colores.oscuro,
        fontSize: 16,
        fontWeight: 'bold'
    },

    flecha: {
        fontSize: 30,
        color: colores.primario,
        marginLeft: 8
    },

    presionado: {
        opacity: 0.75
    },

    botonSalir: {
        marginTop: 15
    },

    pie: {
        color: colores.secundario,
        textAlign: 'center',
        fontSize: 12,
        padding: 20
    }
});