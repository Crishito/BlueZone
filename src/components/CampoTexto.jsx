import { useState } from 'react';
import { TextInput, StyleSheet } from 'react-native';
import { colores } from '../styles/colores';

const CampoTexto = ({
    placeholder,
    value,
    onChangeText,
    keyboardType = "default",
    autoCapitalize = "sentences",
    secureTextEntry = false,
    multiline = false
}) => {

    // Controlar el enfoque del campo
    const [activo, setActivo] = useState(false);

    return (
        <TextInput
            style={[
                styles.input,
                multiline && styles.multiline,
                activo && styles.activo
            ]}
            placeholder={placeholder}
            placeholderTextColor={colores.secundario}
            value={value}
            onChangeText={onChangeText}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            secureTextEntry={secureTextEntry}
            multiline={multiline}
            onFocus={() => setActivo(true)}
            onBlur={() => setActivo(false)}
        />
    );
};

export default CampoTexto;

const styles = StyleSheet.create({
    input: {
        backgroundColor: colores.blanco,
        color: colores.oscuro,
        fontSize: 15,
        borderWidth: 1,
        borderColor: colores.borde,
        borderRadius: 12,
        padding: 14,
        minHeight: 50,
        marginBottom: 18
    },
    activo: {
        borderColor: colores.primario
    },
    multiline: {
        height: 90,
        textAlignVertical: 'top'
    }
});