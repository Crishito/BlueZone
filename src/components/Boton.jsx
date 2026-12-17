import { Pressable, Text, StyleSheet } from 'react-native';
import { colores } from '../styles/colores';

const Boton = ({ titulo, onPress, color = colores.primario }) => {
    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [
                styles.boton,
                { backgroundColor: color },
                pressed && styles.presionado
            ]}
        >
            <Text style={styles.texto}>{titulo}</Text>
        </Pressable>
    );
};

export default Boton;

const styles = StyleSheet.create({
    boton: {
        minHeight: 48,
        padding: 14,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: colores.oscuro,
        shadowOffset: {
            width: 0,
            height: 2
        },
        shadowOpacity: 0.15,
        shadowRadius: 4
    },
    presionado: {
        opacity: 0.75
    },
    texto: {
        color: colores.blanco,
        fontSize: 15,
        fontWeight: 'bold',
        textAlign: 'center'
    }
});