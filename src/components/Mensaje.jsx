import { Text, StyleSheet } from 'react-native';
import { colores } from '../styles/colores';

const Mensaje = ({ texto, error = false }) => {

    // Mostrar únicamente cuando existe un mensaje
    if (!texto) {
        return null;
    }

    return (
        <Text style={[
            styles.mensaje,
            error ? styles.error : styles.correcto
        ]}>
            {texto}
        </Text>
    );
};

export default Mensaje;

const styles = StyleSheet.create({
    mensaje: {
        fontSize: 15,
        fontWeight: 'bold',
        textAlign: 'center',
        marginTop: 15
    },
    error: {
        color: colores.error
    },
    correcto: {
        color: colores.correcto
    }
});