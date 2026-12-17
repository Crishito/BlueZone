import { useEffect } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colores } from '../styles/colores';

const Splash = ({ finalizarSplash }) => {

    // Mostrar la bienvenida durante dos segundos
    useEffect(() => {
        const tiempo = setTimeout(() => {
            finalizarSplash(false);
        }, 2000);

        return () => clearTimeout(tiempo);
    }, [finalizarSplash]);

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.contenido}>
                <Image
                    source={require('../../assets/logo.png')}
                    style={styles.logo}
                    resizeMode="contain"
                />

                <Text style={styles.titulo}>BLUE ZONE</Text>

                <Text style={styles.subtitulo}>
                    Gestión y Control de Inventario
                </Text>

                <View style={styles.decoracion}>
                    <View style={styles.lineaCorta} />
                    <View style={styles.lineaLarga} />
                </View>
            </View>
        </SafeAreaView>
    );
};

export default Splash;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colores.oscuro,
        padding: 25
    },
    contenido: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },
    logo: {
        width: 200,
        height: 200,
        marginBottom: 15
    },
    titulo: {
        fontSize: 32,
        fontWeight: 'bold',
        color: colores.celeste,
        letterSpacing: 4,
        textAlign: 'center'
    },
    subtitulo: {
        fontSize: 14,
        color: colores.seleccionado,
        textAlign: 'center',
        marginTop: 10
    },
    decoracion: {
        flexDirection: 'row',
        width: 180,
        marginTop: 35
    },
    lineaCorta: {
        width: 45,
        height: 5,
        backgroundColor: colores.celeste,
        borderRadius: 5,
        marginRight: 6
    },
    lineaLarga: {
        flex: 1,
        height: 5,
        backgroundColor: colores.primario,
        borderRadius: 5
    }
});