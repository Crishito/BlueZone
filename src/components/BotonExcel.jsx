import { useState, useRef } from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';

import Mensaje from './Mensaje';
import { colores } from '../styles/colores';

const BotonExcel = ({ titulo, onPress }) => {

    const [generando, setGenerando] = useState(false);
    const [mensaje, setMensaje] = useState("");
    const [error, setError] = useState(false);

    const ocupado = useRef(false);

    // Controlar la generación del reporte
    const generarReporte = async () => {

        if (ocupado.current) {
            return;
        }

        ocupado.current = true;

        setGenerando(true);
        setMensaje("");
        setError(false);

        try {

            await onPress();

            setMensaje("Reporte generado");

        } catch (error) {

            console.log("Error al generar Excel:", error);

            setError(true);
            setMensaje("Error al generar reporte");

        } finally {

            ocupado.current = false;
            setGenerando(false);
        }
    };

    return (
        <View style={styles.container}>

            <Pressable
                disabled={generando}
                onPress={generarReporte}
                style={({ pressed }) => [
                    styles.boton,
                    pressed && styles.presionado,
                    generando && styles.presionado
                ]}
            >

                <View style={styles.icono}>
                    <Text style={styles.textoIcono}>
                        XLS
                    </Text>
                </View>

                <Text style={styles.texto}>
                    {generando
                        ? "Generando reporte..."
                        : titulo}
                </Text>

            </Pressable>

            <Mensaje
                texto={mensaje}
                error={error}
            />

        </View>
    );
};

export default BotonExcel;

const styles = StyleSheet.create({
    container: {
        marginBottom: 15
    },
    boton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#217346',
        minHeight: 50,
        padding: 14,
        borderRadius: 12,
        elevation: 3
    },
    icono: {
        backgroundColor: colores.blanco,
        borderRadius: 5,
        padding: 6,
        marginRight: 10
    },
    textoIcono: {
        color: '#217346',
        fontSize: 11,
        fontWeight: 'bold'
    },
    texto: {
        color: colores.blanco,
        fontSize: 15,
        fontWeight: 'bold'
    },
    presionado: {
        opacity: 0.75
    }
});